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
  assert.match(await carousel.locator('[data-review-active]').innerText(),/The best durum in the city!/);
  assert.match(await carousel.locator('[data-review-active]').innerText(),/Andrii Veremiienko/);
  assert.match(await page.locator('.hero-rating').innerText(),/185/);
  const surface=await carousel.evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundColor,border:s.borderLeftWidth,shadow:s.boxShadow};});
  assert.equal(surface.background,'rgba(0, 0, 0, 0)','no opaque card behind review');
  assert.equal(surface.border,'0px','no painted card edge');
  assert.equal(surface.shadow,'none','no floating card shadow');
  const next=carousel.getByRole('button',{name:'Próxima avaliação'}), prev=carousel.getByRole('button',{name:'Avaliação anterior'});
  for(const button of [next,prev]) assert.ok(await button.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
  const price=page.locator('.hero-quick-price');
  if(width<500) assert.ok(await price.evaluate(e=>{const r=e.getBoundingClientRect();return r.bottom<=(document.querySelector('.action-calha')?.getBoundingClientRect().top??innerHeight)+1;}));
  if(width===390) assert.ok(await carousel.locator('[data-review-active]').evaluate(e=>e.getBoundingClientRect().bottom<=(document.querySelector('.action-calha')?.getBoundingClientRect().top??innerHeight)+1),'first quotation visible before fixed order bar');
  const before=await carousel.boundingBox();
  await next.click(); await page.waitForFunction(()=>document.querySelector('[data-review-active]')?.innerText.includes('Cho정현')); assert.match(await carousel.locator('[data-review-active]').innerText(),/Cho정현/);
  assert.equal((await carousel.boundingBox()).height,before.height,'review changes do not move page layout');
  assert.equal(await carousel.locator('[data-review-active]').count(),1);
  await prev.click(); await page.waitForFunction(()=>document.querySelector('[data-review-active]')?.innerText.includes('Andrii Veremiienko')); assert.match(await carousel.locator('[data-review-active]').innerText(),/Andrii Veremiienko/);
  await prev.click(); await page.waitForFunction(()=>document.querySelector('.hero-review-carousel')?.innerText.includes('Tetyana Bilyachenko')); assert.match(await carousel.innerText(),/Tetyana Bilyachenko/);
  assert.equal((await carousel.boundingBox()).height,before.height,'long review reserves same height');
  assert.equal(await carousel.locator('[data-review-active]').evaluate(e=>getComputedStyle(e).animationName),'none','reduced motion is static');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.match(await carousel.getByRole('link',{name:/Google/}).getAttribute('href'),/ChIJZwseeQBlJA0RFqu3nPEOAvg/);
  await page.goto(new URL('/?lang=en&contar=nao&analytics=exclude',origin).href);
  const english=page.getByRole('region',{name:'Featured reviews'}); await english.waitFor(); assert.match(await english.locator('[data-review-active]').innerText(),/The best durum in the city!/);
  await english.getByRole('button',{name:'Next review'}).click(); await page.waitForFunction(()=>document.querySelector('[data-review-active]')?.innerText.includes('Cho정현')); assert.match(await english.locator('[data-review-active]').innerText(),/ate until we were satisfied/i);
  const source=english.getByRole('link',{name:/Google/});
  await source.scrollIntoViewIfNeeded();
  assert.ok(await source.evaluate(e=>{const r=e.getBoundingClientRect();const hit=(y)=>{const a=document.elementFromPoint(r.left+r.width/2,y);return a===e||e.contains(a)};return hit(r.top+r.height/2-20)&&hit(r.top+r.height/2+20);}), 'attribution has a full finger target without enlarging its lettering');
  const wall=page.locator('#avaliacoes'); await wall.scrollIntoViewIfNeeded();
  for(const button of await wall.locator('.av-dot').all()) assert.ok(await button.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
  assert.match(await wall.locator('.av-slide.is-active').innerText(),/The best durum in the city! Full of meat, veggies and taste!/);
  await wall.getByRole('button',{name:'Review 3 of 6'}).click();await page.waitForFunction(()=>document.querySelector('#avaliacoes .av-slide.is-active')?.innerText.includes('Hugo Nicha'));
  assert.deepEqual(errors,[]);
 } finally {await ctx.close();}
});

test('normal movement dissolves the new review in place',async()=>{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin.origin&&r.request().method()==='GET'&&!/\/api\/|\/collect|\/track|\/log|\/event|\/pixel/i.test(new URL(r.request().url()).pathname)?r.continue():r.abort());
 try {
  const page=await ctx.newPage();await page.goto(new URL('/?contar=nao&analytics=exclude',origin).href);
  const c=page.getByRole('region',{name:'Avaliações em destaque'});await c.waitFor();
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(500);
  const h=(await c.boundingBox()).height;
  await c.getByRole('button',{name:'Próxima avaliação'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-review-active]')?.innerText.includes('Cho정현'));
  assert.equal(await c.locator('[data-review-active]').evaluate(e=>getComputedStyle(e).animationName),'review-dissolve');
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-review-active]')).opacity==='1');
  assert.equal((await c.boundingBox()).height,h);
 } finally {await ctx.close();}
});
