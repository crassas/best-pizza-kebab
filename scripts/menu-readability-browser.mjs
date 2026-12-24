// Local production build only; no external orders or analytics.
import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright';
const origin = new URL(process.env.MENU_TEST_URL ?? 'http://127.0.0.1:8123');
assert.ok(['localhost','127.0.0.1'].includes(origin.hostname));
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.MENU_TEST_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});});
after(async()=>{await browser?.close();});
for(const width of [320,390,1280]) test(`menu product reading and touch at ${width}px`, async()=>{
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin.origin&&r.request().method()==='GET'&&!/\/api\/|\/collect|\/track|\/log|\/event|\/pixel/i.test(new URL(r.request().url()).pathname)?r.continue():r.abort());
 try {
  const page=await ctx.newPage(); await page.goto(new URL('/?contar=nao&analytics=exclude#dish-durum',origin).href);
  const dish=page.locator('#dish-durum'); await dish.waitFor();
  const values=await dish.evaluate(e=>{ const h=e.querySelector('h4'),p=e.querySelector('p'),price=e.querySelector('.price-num'),button=e.querySelector('button'); return {title:getComputedStyle(h).textTransform, font:getComputedStyle(h).fontFamily, size:parseFloat(getComputedStyle(p).fontSize), price:getComputedStyle(price).color, priceShadow:getComputedStyle(price).textShadow, height:button.getBoundingClientRect().height, width:e.getBoundingClientRect().width, scrollWidth:e.scrollWidth}; });
  assert.equal(values.title,'none','natural product name'); assert.match(values.font,/Figtree/i); assert.ok(values.size>=14,'description at least 14 CSS px'); assert.equal(values.price,'rgb(38, 24, 13)','plain dark price ink'); assert.equal(values.priceShadow,'none'); assert.ok(values.height>=44,'touch target at least 44 CSS px'); assert.ok(values.scrollWidth<=values.width+2,'no card text overflow');
 } finally {await ctx.close();}
});
