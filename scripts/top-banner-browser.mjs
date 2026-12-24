// With the local build: MENU_TEST_CHROMIUM=/tmp/chromium node --test scripts/top-banner-browser.mjs
import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright';
const origin = new URL(process.env.MENU_TEST_URL ?? 'http://127.0.0.1:8123');
assert.ok(['localhost','127.0.0.1'].includes(origin.hostname));
const pt = 'Este super kebab tem o poder de te salvar da fome.';
const en = 'This super kebab has the power to save you from hunger.';
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.MENU_TEST_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});});
after(async()=>{await browser?.close();});
async function using(width, fn, settings={}, reducedMotion='reduce') {
 const context=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,reducedMotion,serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin.origin&&r.request().method()==='GET'&&!/\/api\/|\/collect|\/track|\/log|\/event|\/pixel/i.test(new URL(r.request().url()).pathname)?r.continue():r.abort());
 await context.addInitScript(s=>localStorage.setItem('bk_settings_v2',JSON.stringify(s)),settings);
 const page=await context.newPage();
 try { await page.goto(new URL('/?contar=nao&analytics=exclude',origin).href); await page.locator('header').waitFor(); await fn(page); } finally {await context.close();}
}
for(const width of [320,390,1280]) test(`permanent slogan without a promotion at ${width}px`,()=>using(width,async page=>{
 const banner=page.locator('header [data-house-banner]');
 assert.ok(await banner.count(),'permanent strip must exist without promotions');
 assert.ok((await banner.innerText()).includes(pt),'PT slogan visible');
 assert.doesNotMatch(await banner.innerText(),/30%|Bolt Food/i,'no inactive promotional claims');
 assert.ok((await banner.boundingBox()).height<=64,'compact strip');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal page overflow');
 await page.getByRole('button',{name:'EN',exact:true}).click();
 assert.ok((await banner.innerText()).includes(en),'EN slogan visible');
}));
test('honors owner disabled switch',()=>using(390,async page=>{assert.equal(await page.locator('header [data-house-banner]').count(),0);},{tickerActive:false}));
test('paused ordering shows notice instead of advertising',()=>using(390,async page=>{const banner=page.locator('header [data-house-banner]');assert.ok(await banner.count());assert.match(await banner.innerText(),/Pedidos temporariamente pausados/);assert.doesNotMatch(await banner.innerText(),/super kebab/i);},{isOnlineOrderingPaused:true,pausedNoticePt:'Pedidos temporariamente pausados'}));
test('normal movement can be paused',()=>using(390,async page=>{const banner=page.locator('header [data-house-banner]');const pause=banner.getByRole('button',{name:'Pausar faixa'});await pause.click();assert.equal(await banner.getByRole('button',{name:'Retomar faixa'}).count(),1);assert.equal(await banner.locator('[data-banner-track]').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');}, {}, 'no-preference'));
