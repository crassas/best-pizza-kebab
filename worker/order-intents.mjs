import catalog from './order-catalog.mjs';
export const CATALOG = catalog;
export const CATALOG_BY_KEY=new Map(catalog.map(p=>[p.productId+'|'+p.variantId,p]));
export const orderUuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const delays=new Set([15,30,45,60,90]);
export function validateLines(raw,allowEmpty=false){
 if(!Array.isArray(raw)||raw.length>100||(!allowEmpty&&!raw.length))throw Error('Artigos inválidos.');
 const merged=new Map();let total=0;
 for(const row of raw){if(!row||typeof row.productId!=='string'||typeof row.variantId!=='string'||!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>100)throw Error('Artigos inválidos.');
 const key=row.productId+'|'+row.variantId;if(!CATALOG_BY_KEY.has(key))throw Error('Artigo ou tamanho desconhecido.');
 const quantity=(merged.get(key)?.quantity||0)+row.quantity;total+=row.quantity;if(quantity>100||total>200)throw Error('Quantidade demasiado elevada.');merged.set(key,{productId:row.productId,variantId:row.variantId,quantity});}
 return [...merged.values()];
}
export function validateIntent(raw){if(!raw||!orderUuid(raw.id)||!(raw.pickupDelayMinutes===null||delays.has(raw.pickupDelayMinutes)))throw Error('Pedido inválido.');return [raw.id,raw.pickupDelayMinutes,JSON.stringify(validateLines(raw.items))];}
export async function readBounded(request,max){
 const size=Number(request.headers.get('content-length')||0);if(size>max)return null;
 const reader=request.body?.getReader();if(!reader)return '';let n=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(n);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return new TextDecoder().decode(bytes);
}
export async function receiveIntent(request,env,db){
 const res=(status)=>new Response(null,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 const url=new URL(request.url);if(request.method!=='POST')return res(405);
 if(url.protocol!=='https:'||request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return res(403);
 if(!env.CUSTOMER_DATABASE_URL||!env.CUSTOMER_INTENT_LIMITER)return res(503);
 try{
 const ip=request.headers.get('CF-Connecting-IP');if(!ip)return res(403);
 if(!(await env.CUSTOMER_INTENT_LIMITER.limit({key:'intent:'+ip})).success)return res(429);
 const body=await readBounded(request,16384);if(body===null)return res(413);
 let values;try{values=validateIntent(JSON.parse(body));}catch{return res(400);}
 await db(env,'INSERT INTO order_intents(id,pickup_delay_minutes,items) VALUES ($1,$2,$3::jsonb) ON CONFLICT(id) DO NOTHING',values);
 return res(202);
 }catch{return res(503);}
}
export const timingActions={
 confirm:'confirmed_at',ready:'ready_at',arrive:'arrived_at',handover:'handed_over_at',leave:'left_at',cancel:'cancelled_at'
};
export function timingUpdate(action){
 if(!Object.hasOwn(timingActions,action))return null;
 const col=timingActions[action];let guard='';
 if(['ready','arrive','handover'].includes(action))guard=' AND confirmed_at IS NOT NULL';
 if(action==='leave')guard=' AND arrived_at IS NOT NULL';
 if(action==='cancel')guard=' AND handed_over_at IS NULL AND NOT EXISTS (SELECT 1 FROM customer_visits WHERE order_intent_id=order_intents.id AND voided_at IS NULL)';
 return `UPDATE order_intents SET ${col}=now() WHERE id=$1 AND ${col} IS NULL AND cancelled_at IS NULL${guard} RETURNING id`;
}
