import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright';
const origin = new URL(process.env.MENU_TEST_URL ?? 'http://127.0.0.1:8123');
assert.ok(['localhost','127.0.0.1'].includes(origin.hostname));
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.MENU_TEST_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});});
after(async()=>{await browser?.close();});
for(const [width,height] of [[320,568],[390,844],[1280,844]]) test(`real first review and accessible controls ${width}×${height}`,async()=>{
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin.origin&&r.request().method()==='GET'&&!/\/api\/|\/collect|\/track|\/log|\/event|\/pixel/i.test(new URL(r.request().url()).pathname)?r.continue():r.abort());
 try {
  const page=await ctx.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('/?contar=nao&analytics=exclude',origin).href);
  const carousel=page.getByRole('region',{name:'Avaliações em destaque'}); await carousel.waitFor({timeout:3000});
  await page.evaluate(()=>document.fonts.ready); await page.waitForTimeout(300);
  assert.match(await carousel.innerText(),/comemos até ficarmos satisfeitos/i);
  assert.match(await carousel.innerText(),/Cho정현/);
  assert.match(await page.locator('.hero-rating').innerText(),/185/);
  const next=carousel.getByRole('button',{name:'Próxima avaliação'}), prev=carousel.getByRole('button',{name:'Avaliação anterior'});
  for(const button of [next,prev]) assert.ok(await button.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
  const price=page.locator('.hero-quick-price');
  if(width<500) assert.ok(await price.evaluate(e=>{const r=e.getBoundingClientRect();return r.bottom<=(document.querySelector('.action-calha')?.getBoundingClientRect().top??innerHeight)+1;}));
  if(width===390) assert.ok(await carousel.locator('[data-review-active]').evaluate(e=>e.getBoundingClientRect().bottom<=(document.querySelector('.action-calha')?.getBoundingClientRect().top??innerHeight)+1),'first quotation visible before fixed order bar');
  await next.click(); assert.match(await carousel.innerText(),/Hugo Nicha/);
  await prev.click(); assert.match(await carousel.innerText(),/Cho정현/);
  await prev.click(); assert.match(await carousel.innerText(),/Tetyana Bilyachenko/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.match(await carousel.getByRole('link',{name:/Google/}).getAttribute('href'),/ChIJZwseeQBlJA0RFqu3nPEOAvg/);
  await page.goto(new URL('/?lang=en&contar=nao&analytics=exclude',origin).href);
  const english=page.getByRole('region',{name:'Featured reviews'}); await english.waitFor(); assert.match(await english.innerText(),/ate until we were satisfied/i);
  await english.getByRole('button',{name:'Next review'}).click(); assert.match(await english.innerText(),/kind and friendly/i);
  assert.deepEqual(errors,[]);
 } finally {await ctx.close();}
});
