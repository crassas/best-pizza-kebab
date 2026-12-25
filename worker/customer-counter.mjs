import { timingSafeEqual, createHash, randomUUID } from 'node:crypto';

const PATH = '/gestao/clientes';
const CHANNELS = {counter:'Balcão', whatsapp:'WhatsApp', phone:'Telefone', delivery:'Entrega ao domicílio', other:'Outro'};
const SOURCES = {unknown:'Não sabemos', google:'Google / Maps', website:'Site', instagram:'Instagram', whatsapp:'WhatsApp', referral:'Recomendação', walk_by:'Passou na rua'};
const headers = {'Cache-Control':'no-store, private', 'X-Robots-Tag':'noindex, nofollow', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer', 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const response = (body,status=200,extra={}) => new Response(body,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8',...extra}});
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digest = value => createHash('sha256').update(value).digest();
function authorized(request,secret) {
  const h=request.headers.get('authorization') || '';
  if(!h.startsWith('Basic ') || h.length>1024) return false;
  try { return timingSafeEqual(digest(atob(h.slice(6))),digest('gestao:'+secret)); } catch {return false;}
}
const uuid = v => typeof v==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
function parseVisit(form) {
  const id=form.get('id'), channel=form.get('channel'), source=form.get('source');
  const p=form.get('people'), a=form.get('amount');
  if(!uuid(id) || !Object.hasOwn(CHANNELS,channel) || !Object.hasOwn(SOURCES,source) || form.get('paid')!=='yes') throw new Error('Dados inválidos ou venda não confirmada.');
  let people=null, cents=null;
  if(p!=='' && p!==null) {if(!/^\d{1,3}$/.test(p)||+p<1||+p>100||channel==='delivery') throw new Error('Número de pessoas inválido. Em entregas ao domicílio, deixa vazio.'); people=+p;}
  if(a!=='' && a!==null) {if(!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(a)) throw new Error('Valor inválido.'); const [whole,fraction='']=a.replace(',','.').split('.'); cents=Number(whole)*100+Number(fraction.padEnd(2,'0')); if(cents>10000000) throw new Error('Valor inválido.');}
  return [id,channel,source,people,cents];
}
const options = choices => Object.entries(choices).map(([v,label])=>`<option value="${v}">${esc(label)}</option>`).join('');
const eur = v => new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(Number(v)/100);
function page(rows,recent,notice='') {
  const sum=(field)=>rows.reduce((n,r)=>n+Number(r[field]||0),0);
  const credits=rows.filter(r=>r.source==='google'||r.source==='website').reduce((n,r)=>n+Number(r.people_reported||0),0);
  return `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Atendimentos — Best Kebab</title><style>
*{box-sizing:border-box}body{margin:0;background:#f5f2eb;color:#2d261e;font:16px/1.5 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:20px}h1{font-size:clamp(24px,5vw,36px);line-height:1.15;margin:6px 0 10px}h2{font-size:19px;margin:0 0 14px}p{margin:0 0 16px}.muted{color:#655e54;font-size:14px}.card{background:white;border:1px solid #dcd5c7;border-radius:16px;padding:18px;margin:16px 0}.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.stat{background:#fff;border:1px solid #dcd5c7;border-radius:12px;padding:14px}.stat strong{display:block;font-size:26px;line-height:1.2}.stat span{font-size:13px;color:#625b52}label{display:block;font-weight:650;margin:12px 0 4px}select,input:not([type=checkbox]){width:100%;padding:12px;border:1px solid #a9a092;border-radius:8px;font:inherit;background:white;color:#2d261e}button{font:inherit;font-weight:700;border-radius:10px;border:0;background:#442d1c;color:white;width:100%;min-height:48px;padding:10px;cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #b86f17;outline-offset:3px}.check{display:flex;align-items:center;gap:8px;margin:16px 0}.check input{width:20px;height:20px;flex-shrink:0}.notice{padding:10px;background:#dceddb;border-radius:8px}.entry{border-top:1px solid #e1ddd5;padding:12px 0}.entry form{margin-top:8px;display:flex;align-items:center;gap:8px}.entry form label{margin:0;font-size:13px;font-weight:500;flex:1}.entry button{width:auto;background:#fff;color:#8b2f24;border:1px solid #bd8f88;font-size:14px}.entry time{font-size:13px}.small{font-size:13px}ul{padding:0;list-style:none}li{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #e1ddd5}@media(max-width:350px){main{padding:12px}.card{padding:12px}.stat{padding:10px}}
</style></head><body><main><p class="muted">Best Pizza &amp; Kebab · Gestão privada</p><h1>Contagem de clientes</h1><p>Últimos 7 dias · vendas confirmadas</p>${notice?`<p class="notice" role="status">${esc(notice)}</p>`:''}<div class="stats"><div class="stat"><strong>${sum('people_reported')}</strong><span>Pessoas atendidas na loja (registadas)</span></div><div class="stat"><strong>${sum('paid_orders')}</strong><span>Vendas confirmadas</span></div><div class="stat"><strong>${credits}</strong><span>Pessoas que indicaram Google ou site</span></div><div class="stat"><strong>${eur(sum('recorded_revenue_cents'))}</strong><span>Valor registado · ${sum('orders_with_amount')} vendas com valor</span></div></div><p class="muted" style="margin-top:10px">Não são pessoas únicas. Origem declarada pelo cliente, não prova de causalidade. O total monetário inclui apenas vendas com valor informado.</p><section class="card"><h2>Registar venda paga</h2><form method="post" action="${PATH}"><input type="hidden" name="action" value="add"><input type="hidden" name="id" value="${randomUUID()}"><label for="channel">Como fez o pedido?</label><select id="channel" name="channel">${options(CHANNELS)}</select><label for="source">Como conheceu o restaurante?</label><select id="source" name="source">${options(SOURCES)}</select><label for="people">Pessoas atendidas na loja (opcional)</label><input id="people" name="people" type="number" min="1" max="100" inputmode="numeric" placeholder="Ex.: 2" aria-describedby="people-help"><p class="muted" id="people-help">Conta apenas pessoas que vieram à loja; deixa vazio se não souberes ou se for entrega ao domicílio.</p><label for="amount">Valor total pago, em euros (opcional)</label><input id="amount" name="amount" type="text" inputmode="decimal" placeholder="Ex.: 4,99" maxlength="9"><label class="check"><input type="checkbox" name="paid" value="yes" required>Confirmo que a venda foi paga.</label><button>Registar venda</button></form></section><section class="card"><h2>Origem declarada</h2><ul>${Object.entries(SOURCES).map(([key,label])=>`<li><span>${esc(label)}</span><strong>${rows.filter(r=>r.source===key).reduce((n,r)=>n+Number(r.paid_orders),0)} vendas</strong></li>`).join('')}</ul></section><section class="card"><h2>Últimos registos (até 20)</h2>${recent.length?recent.map(r=>`<div class="entry"><strong>${esc(CHANNELS[r.channel])} · ${esc(SOURCES[r.source])}</strong><div><time>${esc(r.local_time)}</time> · ${r.people==null?'Pessoas não registadas':esc(r.people)+' pessoas'} · ${r.amount_cents==null?'Sem valor':eur(r.amount_cents)}</div><form method="post" action="${PATH}"><input type="hidden" name="action" value="void"><input type="hidden" name="id" value="${esc(r.id)}"><label><input required type="checkbox" name="confirm" value="yes">Confirmar anulação</label><button>Anular</button></form></div>`).join(''):'<p class="muted">Ainda não existem vendas registadas.</p>'}</section></main></body></html>`;
}
async function execute(env,query,params=[]) {
  const {Client}=await import('pg');
  const connection=new URL(env.CUSTOMER_DATABASE_URL);
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert']) connection.searchParams.delete(key);
  const client=new Client({connectionString:connection.toString(),connectionTimeoutMillis:10000,query_timeout:10000,ssl:{rejectUnauthorized:true}});
  try{await client.connect();return (await client.query(query,params)).rows;} finally{await client.end().catch(()=>{});}
}
export function createHandler(db=execute) {return {async fetch(request,env) {
  const url=new URL(request.url);
  if(url.pathname!==PATH && url.pathname!==PATH+'/') return env.ASSETS.fetch(request);
  if(url.protocol!=='https:') return response('HTTPS obrigatório.',403);
  if(!env.CUSTOMER_COUNTER_PASSWORD || env.CUSTOMER_COUNTER_PASSWORD.length<24 || !env.CUSTOMER_DATABASE_URL) return response('Gestão ainda não configurada.',503);
  if(!authorized(request,env.CUSTOMER_COUNTER_PASSWORD)) return response('Acesso reservado.',401,{'WWW-Authenticate':'Basic realm="Gestao Best Kebab", charset="UTF-8"'});
  if(!['GET','POST'].includes(request.method)) return response('Método não permitido.',405,{'Allow':'GET, POST'});
  try {
    if(request.method==='POST'){
      if(request.headers.get('origin')!==url.origin || !request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return response('Pedido não autorizado.',403);
      if(Number(request.headers.get('content-length')||0)>4096) return response('Pedido demasiado grande.',413);
      const body=await request.text(); if(body.length>4096) return response('Pedido demasiado grande.',413);
      const form=new URLSearchParams(body); const action=form.get('action');
      if(action==='add') {
        let values; try { values=parseVisit(form); } catch(e){return response(esc(e.message)+' <a href="'+PATH+'">Voltar</a>',400);}
        await db(env,'INSERT INTO customer_visits(id,channel,source,people,amount_cents) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING',values);
      } else if(action==='void' && uuid(form.get('id')) && form.get('confirm')==='yes') {
        await db(env,'UPDATE customer_visits SET voided_at=now() WHERE id=$1 AND voided_at IS NULL',[form.get('id')]);
      } else return response('Ação inválida.',400);
      return response('',303,{'Location':PATH+'?ok='+(action==='add'?'add':'void')});
    }
    const rows=await db(env,"SELECT local_date,channel,source,paid_orders,people_reported,recorded_revenue_cents,orders_with_amount FROM customer_visits_daily WHERE local_date >= (now() AT TIME ZONE 'Europe/Lisbon')::date - 6 AND local_date <= (now() AT TIME ZONE 'Europe/Lisbon')::date");
    const recent=await db(env,"SELECT id,channel,source,people,amount_cents,to_char(served_at AT TIME ZONE 'Europe/Lisbon','DD/MM/YYYY HH24:MI') AS local_time FROM customer_visits WHERE voided_at IS NULL ORDER BY served_at DESC LIMIT 20");
    return response(page(rows,recent,url.searchParams.get('ok')==='add'?'Venda registada.':url.searchParams.get('ok')==='void'?'Registo anulado.':''));
  } catch {return response('Não foi possível aceder aos registos. Tenta novamente. Se tinhas enviado uma venda, verifica os últimos registos antes de repetir.',503);}
}};}
export default createHandler();
