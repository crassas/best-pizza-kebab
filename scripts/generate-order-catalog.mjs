import {stripTypeScriptTypes} from 'node:module';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url)));const tmp=await mkdtemp(join(tmpdir(),'bpk-catalog-'));
try {
 for(const name of ['restaurant-base','menu-expansion','restaurant']){
  const source=await readFile(join(root,'src/lib',name+'.ts'),'utf8');
  const js=stripTypeScriptTypes(source,{mode:'transform'}).replace(/(from\s*["']\.\/(?:restaurant-base|menu-expansion))(["'])/g,'$1.mjs$2');
  await writeFile(join(tmp,name+'.mjs'),js);
 }
 const {menu}=await import(pathToFileURL(join(tmp,'restaurant.mjs')).href);
 const ids=new Set();const catalog=menu.flatMap(cat=>cat.items.flatMap(item=>{
  const variants=item.sizes?.length?item.sizes:[{id:'',label:{pt:''},price:item.price}];
  return variants.map(v=>{const key=item.id+'|'+v.id;if(ids.has(key))throw Error('Duplicate '+key);ids.add(key);return {productId:item.id,variantId:v.id,categoryId:cat.id,name:item.name.pt,variant:v.label.pt,priceCents:v.price==null?null:Math.round(v.price*100)};});
 }));
 const result='// Generated from src/lib/restaurant.ts; do not edit by hand.\nexport default '+JSON.stringify(catalog,null,2)+';\n';
 const out=join(root,'worker/order-catalog.mjs');
 if(process.argv.includes('--check')){if(await readFile(out,'utf8')!==result)throw Error('Order catalog is out of sync');}else await writeFile(out,result);
 console.log(`${new Set(catalog.map(x=>x.productId)).size} products, ${catalog.length} variants`);
}finally{await rm(tmp,{recursive:true,force:true});}
