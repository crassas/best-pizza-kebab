// Run against the local production build: MENU_TEST_URL=http://127.0.0.1:8123 node --test scripts/menu-dish-browser.mjs
// No outgoing orders or analytics: only same-origin static GET requests allowed.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const origin = new URL(process.env.MENU_TEST_URL ?? "http://127.0.0.1:8123");
assert.ok(["localhost", "127.0.0.1"].includes(origin.hostname), "Local test origin required");
const url = (hash = "") => new URL("/?contar=nao&analytics=exclude" + hash, origin).href;
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.MENU_TEST_CHROMIUM, args: ["--no-sandbox","--disable-dev-shm-usage"] }); });
after(async () => { await browser?.close(); });
const packs = [
  ["family-kebab", "Family Kebab Menu", "14,50"],
  ["family-durum", "Family Durum Kebab", "16,00"],
  ["chicken-mix-box", "Chicken Mix Box", "10,00"],
  ["doner-mix-box", "Doner Mix Box", "7,50"],
];

async function withPage(width, fn, height = 844) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500, reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", async (route) => {
    const req = route.request(), target = new URL(req.url());
    if (target.origin === origin.origin && req.method() === "GET" &&
      ["document","script","stylesheet","image","font","media"].includes(req.resourceType()) &&
      !/\/api\/|\/collect|\/track|\/log|\/event|\/pixel/i.test(target.pathname)) {
      return route.continue();
    }
    await route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await fn(page);
    assert.deepEqual(errors, [], "uncaught page errors");
  } finally { await context.close(); }
}

async function assertDish(page, id, label, price) {
  const card = page.locator("#dish-" + id);
  await card.waitFor({ state: "attached", timeout: 5000 });
  await page.waitForFunction((id) => {
    const card = document.getElementById("dish-" + id);
    const heading = card?.querySelector("h4");
    if (!card || !heading) return false;
    const rect = card.getBoundingClientRect();
    const h = heading.getBoundingClientRect();
    const rail = card.closest(".dish-rail");
    const bounds = rail?.getBoundingClientRect();
    const railLeft = Math.max(bounds?.left ?? 0, 0), railRight = Math.min(bounds?.right ?? innerWidth, innerWidth);
    const header = document.querySelector("header");
    const strip = document.querySelector(".menu-strip.on");
    const obstruction = Math.max(0, header?.getBoundingClientRect().bottom ?? 0, strip?.getBoundingClientRect().bottom ?? 0);
    return document.activeElement === heading && h.top >= obstruction - 2 && h.bottom <= innerHeight &&
      rect.left >= railLeft - 3 && rect.right <= railRight + 3;
  }, id, { timeout: 5000 });
  assert.match(await card.innerText(), new RegExp(label, "i"));
  assert.ok((await card.innerText()).includes(price), "price preserved");
}

for (const width of [390, 1280]) {
  for (const [id,label,price] of packs) {
    test(`cold exact dish ${id} at ${width}px`, async () => withPage(width, async page => {
      await page.goto(url("#dish-" + id));
      await assertDish(page,id,label,price);
    }));
  }
  test(`category anchor still works at ${width}px`, async () => withPage(width, async page => {
    await page.goto(url("#menu-pizzas"));
    await page.locator("#menu-pizzas h3").waitFor();
    assert.ok(await page.locator("#menu-pizzas [id^=dish-]").count() > 0);
  }));
  test(`unknown dish does not select a random category at ${width}px`, async () => withPage(width, async page => {
    await page.goto(url("#dish-not-a-real-item"));
    await page.locator("#menu-selection [data-menu-category]").first().waitFor();
    assert.equal(await page.locator("[id^=dish-]").count(), 0);
  }));
}
test("a dish hash clears existing search and vegetarian filters", async () => withPage(390, async page => {
  await page.goto(url("#menu-quick"));
  await page.getByRole("searchbox").fill("falafel");
  await page.getByRole("button", { name: /Veg/i }).first().click();
  await page.evaluate(() => { location.hash = "dish-family-kebab"; });
  await assertDish(page,...packs[0]);
  assert.equal(await page.getByRole("searchbox").inputValue(), "");
}));
test("family promotion uses the same exact-card navigation", async () => withPage(390, async page => {
  await page.goto(url());
  await page.getByRole("button", { name: /Family Kebab Menu.*Family Kebab Menu/i }).click();
  await assertDish(page,...packs[0]);
}));

test("mobile contact controls lead to correct phone and menu, not a partner", async () => withPage(390, async page => {
  await page.goto(url());
  const bar = page.locator(".action-calha");
  await bar.waitFor({state:"visible"});
  const call = bar.getByRole("link", { name: "Ligar" });
  assert.equal(await call.getAttribute("href"), "tel:+351920163613");
  assert.equal(await bar.getByRole("link", { name: /Menu/i }).getAttribute("href"), "#menu-quick");
  assert.match(await bar.getByRole("link", {name:/WhatsApp/i}).getAttribute("href"), /^https:\/\/wa\.me\/351920163613/);
  const c = await page.getByRole("link", {name:"Ver o menu e pedir"}).getAttribute("href");
  assert.equal(c,"#menu-quick");
  await bar.getByRole("link",{name:/Menu/i}).click();
  await page.locator("#menu-selection [data-menu-category]").first().waitFor({state:"visible"});
  assert.equal(new URL(page.url()).origin, origin.origin);
}));

test("family SEO landing opens exact card, with no external send", async () => withPage(390, async page => {
  await page.goto(new URL("/menus-family-campanha/?contar=nao&analytics=exclude",origin).href);
  await page.locator('a[href="/#dish-family-kebab"]').click();
  await assertDish(page,...packs[0]);
  assert.equal(new URL(page.url()).origin,origin.origin);
}));

test("order review gives a correct, explicit WhatsApp draft and editable quantity, without sending", async () => withPage(390, async page => {
  await page.goto(url("#dish-family-kebab"));
  await assertDish(page,...packs[0]);
  await page.locator("#dish-family-kebab").getByRole("button",{name:/Adicionar/i}).click();
  const dialog=page.getByRole("dialog",{name:/O meu pedido/i});
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /14,50/);
  const link=dialog.getByRole("link",{name:/Continuar no WhatsApp/i});
  const first=new URL(await link.getAttribute("href"));
  assert.equal(first.origin,"https://wa.me");
  assert.equal(first.pathname,"/351920163613");
  assert.match(first.searchParams.get("text"), /1x Family Kebab Menu.*14\.50€/i);
  await dialog.getByRole("button",{name:/Aumentar quantidade/i}).click();
  const next = new URL(await link.getAttribute("href"));
  assert.match(next.searchParams.get("text"), /2x Family Kebab Menu.*29\.00€/i);
  assert.match(await dialog.innerText(), /29,00/);
  assert.match(await dialog.innerText(), /mensagem|WhatsApp/i);
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"detached"});
  assert.ok(await page.locator("#dish-family-kebab").getByRole("button",{name:/Adicion/i}).evaluate(e=>e===document.activeElement));
}));

test("empty tray gives a route back to the menu", async () => withPage(390, async page => {
  await page.goto(url());
  await page.getByRole("button",{name:"Abrir pedido"}).click();
  const dialog=page.getByRole("dialog",{name:/O meu pedido/i});
  await dialog.waitFor();
  await dialog.getByRole("button",{name:/Ver menu/i}).click();
  await dialog.waitFor({state:"detached"});
  await page.locator("#menu-selection [data-menu-category]").first().waitFor({state:"visible"});
}));

test("every featured product exposes its own exact card link", async () => withPage(390, async page => {
  await page.goto(url());
  const expected=["special-kebab","doner-kebab-menu","durum","durum-falafel-menu"];
  const links=page.locator("#destaques a");
  assert.deepEqual(await links.evaluateAll(xs=>xs.map(e=>e.getAttribute("href"))), expected.map(x=>"#dish-"+x));
  await links.nth(1).click();
  await assertDish(page,"doner-kebab-menu","Doner Kebab Menu","7,99");
}));

test("pizza explorer sees different prices and chosen size survives into draft", async () => withPage(390, async page => {
  await page.goto(url("#dish-margherita"));
  await assertDish(page,"margherita","Pizza Margherita","6,00");
  const card=page.locator("#dish-margherita");
  await card.getByRole("button",{name:/Grande.*8,99/i}).click();
  await card.getByRole("button",{name:/Adicionar/i}).click();
  const dialog=page.getByRole("dialog",{name:/O meu pedido/i});
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /Grande/);
  const draft=new URL(await dialog.getByRole("link",{name:/Continuar no WhatsApp/i}).getAttribute("href"));
  assert.match(draft.searchParams.get("text"), /Pizza Margherita \(Grande\).*8\.99€/i);
  await dialog.getByRole("button",{name:/Remover/i}).click();
  assert.equal(await dialog.getByRole("link",{name:/Continuar no WhatsApp/i}).count(),0);
  await page.waitForFunction(()=>document.querySelector('[role="dialog"]')?.contains(document.activeElement),undefined,{timeout:3000});
}));

test("English route and handoff remain understandable", async () => withPage(390, async page => {
  await page.goto(url("#dish-family-kebab"));
  await assertDish(page,...packs[0]);
  // The language switch remains in the header; use keyboard activation if the header is retracted on mobile.
  await page.getByRole("button",{name:"EN",exact:true}).focus();
  await page.getByRole("button",{name:"EN",exact:true}).press("Enter");
  await page.locator("#dish-family-kebab").getByRole("button",{name:/Add/i}).click();
  const dialog=page.getByRole("dialog",{name:"My order"});
  await dialog.waitFor();
  const draft=new URL(await dialog.getByRole("link",{name:/Continue in WhatsApp/i}).getAttribute("href"));
  assert.match(draft.searchParams.get("text"), /Hello!.*for confirmation/);
  assert.match(await dialog.innerText(), /only confirmed when the restaurant replies/);
}));

test("mobile first screen shows an actual priced dish and an exact link", async () => withPage(390, async page => {
  await page.goto(url());
  const offer = page.locator('#topo .hero-shortcuts a[href="#dish-durum"]');
  await offer.waitFor({timeout:3000});
  assert.match(await offer.innerText(), /Durum.*4,99/i);
  assert.ok(await offer.evaluate(e=>{const r=e.getBoundingClientRect();const bar=document.querySelector(".action-calha")?.getBoundingClientRect();return r.top>=0&&r.bottom<=(bar?.top??innerHeight);}),"price is above bottom call/menu bar");
  await offer.click();
  await assertDish(page,"durum","Durum","4,99");
}));

test("320×568: phone, menu and draft stay reachable", async () => withPage(320, async page => {
  await page.goto(url());
  const bar=page.locator(".action-calha");
  const call=bar.getByRole("link",{name:"Ligar"});
  await page.waitForFunction(()=>{const e=document.querySelector(".action-calha a[href^='tel:']");if(!e)return false;const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1;},undefined,{timeout:5000});
  assert.equal(await call.getAttribute("href"),"tel:+351920163613");
  await page.goto(url("#dish-family-kebab"));
  await assertDish(page,...packs[0]);
  await page.locator("#dish-family-kebab").getByRole("button",{name:/Adicionar/i}).click();
  const dialog=page.getByRole("dialog",{name:/O meu pedido/i});
  await dialog.waitFor();
  const send=dialog.getByRole("link",{name:/Continuar no WhatsApp/i});
  assert.ok(await send.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1;}));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
},568));
