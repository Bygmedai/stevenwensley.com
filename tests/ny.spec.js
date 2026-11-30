// @ts-check
// Design B v2 "Nordisk lys" (BYG-991), i produktion fra 14/11 2026 (S647): siderne ved 390/768/1440.
const { test, expect } = require('@playwright/test');
const BASE = process.env.BASE_URL || 'http://localhost:8080';
// Analyserne kom med 20/11 2026: «ledelsesbeslutninger» i overskriften på /analyser/ gav vandret scroll på telefonen.
const PAGES = ['/', '/programledelse/', '/saadan-kan-jeg-hjaelpe/', '/oplaeg/', '/spoergsmaal/', '/om-mig/', '/kontakt/', '/analyser/', '/analyser/gevinsten-staar-i-budgettet/'];
// 320 px kom med 20/11 2026: «Gevinstgennemgangen» var 2 px for bred ved den bredde.
const WIDTHS = [320, 390, 768, 1440];

for (const p of PAGES) {
  for (const w of WIDTHS) {
    test(`${p} @${w}px: ingen vandret scroll, én h1, ingen noindex`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
      const page = await ctx.newPage();
      const fejl = [];
      page.on('pageerror', (e) => fejl.push(e.message));
      const res = await page.goto(BASE + p);
      expect(res && res.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://stevenwensley.com' + p);
      // Under 371 px er knappen i toppen skjult med vilje (QA #109), så toppen ikke klemmes; Kontakt står i telefonmenuen.
      if (w <= 370) {
        await expect(page.locator('header a.btn')).toBeHidden();
        await expect(page.locator('details.mnav nav a[href="/kontakt/"]')).toHaveCount(1);
      } else {
        await expect(page.locator('header a.btn')).toBeVisible();
      }
      expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/Inter/);
      expect(fejl).toEqual([]);
      await ctx.close();
    });
  }
  test(`${p}: alle interne links svarer 200`, async ({ page, request }) => {
    await page.goto(BASE + p);
    const hrefs = await page.$$eval('a[href^="/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href').split('#')[0]))]);
    for (const h of hrefs) {
      const r = await request.get(BASE + h);
      expect(r.status(), h).toBe(200);
    }
  });
}

test('ingen pladsholdere tilbage, og portrætter og illustration indlæses', async ({ page }) => {
  for (const p of PAGES) {
    await page.goto(BASE + p);
    await expect(page.locator('.ph, .phbox')).toHaveCount(0);
    for (const img of await page.locator('main img').all()) {
      await img.scrollIntoViewIfNeeded();
      // Billederne er lazy: et billede langt nede hentes først, når det rulles frem. Vent på det, som smoke.spec.js gør (BYG-1406).
      await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0), { message: p }).toBe(true);
    }
  }
});

test('mobilmenu ved 375px: menupunkter kan nås uden JS', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 800 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE + '/');
  const menu = page.locator('details.mnav');
  await expect(menu.locator('summary')).toBeVisible();
  await expect(page.locator('nav.dnav')).toBeHidden();
  await menu.locator('summary').click();
  // BYG-1406: menuen er Programledelse & PMO, AI & ledelse, Analyser og Om Steven; Oplæg og Spørgsmål og svar står i foden.
  for (const t of ['Programledelse & PMO', 'AI & ledelse', 'Analyser', 'Om Steven', 'Kontakt']) await expect(menu.getByRole('link', { name: t, exact: true })).toBeVisible();
  await expect(page.locator('footer').getByRole('link', { name: 'Spørgsmål og svar' })).toBeVisible();
  await expect(page.locator('footer').getByRole('link', { name: 'Oplæg' })).toBeVisible();
  await menu.getByRole('link', { name: 'Om Steven' }).click();
  await expect(page).toHaveURL(/\/om-mig\/$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await ctx.close();
});

test('desktop: hovedmenu synlig, mobilmenu skjult', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + '/');
  await expect(page.locator('nav.dnav a', { hasText: 'Om Steven' })).toBeVisible();
  await expect(page.locator('details.mnav')).toBeHidden();
});

test('#kontakt lander under sticky header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + '/#kontakt');
  const top = await page.locator('#kontakt').evaluate((e) => e.getBoundingClientRect().top);
  const hdr = await page.locator('header').evaluate((e) => e.getBoundingClientRect().bottom);
  expect(top).toBeGreaterThanOrEqual(hdr - 1);
});

test('figuren på forsiden: fire søjler, læselig på mobil, tabel uden JS', async ({ browser }) => {
  for (const w of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    const svg = page.locator('figure.fig svg');
    await svg.scrollIntoViewIfNeeded();
    await expect(svg.locator('path.fig-b')).toHaveCount(4);
    const box = await svg.boundingBox();
    expect(box && box.width).toBeGreaterThanOrEqual(300);
    // Mindste tekst i figuren skal stadig være mindst 10 px på skærmen.
    const mindst = await svg.evaluate((el) => Math.min(...[...el.querySelectorAll('text')].map((t) => t.getBoundingClientRect().height)));
    expect(mindst).toBeGreaterThanOrEqual(10);
    await page.locator('details.fig-d summary').click();
    await expect(page.locator('details.fig-d table tbody tr')).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    await ctx.close();
  }
});

test('menuen ved 800px: foldet menu, og knappen er på skærmen', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE + '/');
  await expect(page.locator('nav.dnav')).toBeHidden();
  await expect(page.locator('details.mnav summary')).toBeVisible();
  const btn = await page.locator('header a.btn').boundingBox();
  expect(btn && btn.x + btn.width).toBeLessThanOrEqual(800);
  await ctx.close();
});

// BYG-1405: toppen med portræt og to døre (Sirius' designnote v1.0, afsnit 2 og 7).
test('forsiden på telefon: begge døre står i første skærmbillede, før portrættet', async ({ browser }) => {
  for (const [w, h] of [[390, 844], [360, 740]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    await page.evaluate(() => document.fonts.ready);
    const doere = page.locator('.top .dor');
    await expect(doere).toHaveCount(2);
    for (const d of await doere.all()) {
      const b = await d.boundingBox();
      expect(b && b.y + b.height, `${w}x${h}`).toBeLessThanOrEqual(h);
    }
    const sidste = await doere.nth(1).boundingBox();
    const pt = await page.locator('.top-pt').boundingBox();
    expect(pt && sidste && pt.y).toBeGreaterThan(sidste.y + sidste.height);
    await ctx.close();
  }
});

test('forsiden på skærm: portrættet står i toppens højre halvdel, og bevisbjælken lige under', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/');
  const pt = await page.locator('.top-pt img').boundingBox();
  const h1 = await page.locator('h1').boundingBox();
  expect(pt && pt.x).toBeGreaterThan(720);
  expect(pt && h1 && pt.y).toBeLessThan(h1.y + h1.height);
  // Overskriften fylder mere end portrættet, så den er LCP-elementet.
  expect(pt && h1 && pt.width * pt.height).toBeLessThan(h1.width * h1.height);
  const bevis = await page.locator('.bevis').boundingBox();
  expect(bevis && bevis.y + bevis.height).toBeLessThanOrEqual(900);
  await expect(page.locator('.bevis li')).toHaveCount(4);
});

test('spørgsmålskortene har ingen blå kantstreg', async ({ page }) => {
  for (const p of ['/', '/saadan-kan-jeg-hjaelpe/', '/analyser/gevinsten-staar-i-budgettet/']) {
    await page.goto(BASE + p);
    const kanter = await page.locator('ul.qs li').evaluateAll((li) => li.map((e) => { const s = getComputedStyle(e); return [s.borderLeftColor, s.borderLeftWidth]; }));
    expect(kanter.length, p).toBeGreaterThan(0);
    for (const [farve, bredde] of kanter) {
      expect(farve, p).not.toBe('rgb(29, 78, 216)');
      expect(parseFloat(bredde), p).toBeLessThanOrEqual(1);
    }
  }
});

test('tastatur: fra «Spring til indhold» når man de to døre i rækkefølge, med synligt fokus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/');
  const naaet = [];
  for (let i = 0; i < 15 && naaet.length < 2; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => { const a = document.activeElement; return a && a.classList.contains('dor') ? [a.querySelector('strong').textContent, getComputedStyle(a).outlineStyle] : null; });
    if (f) naaet.push(f);
  }
  expect(naaet.map((x) => x[0])).toEqual(['Programledelse og PMO', 'AI og ledelse']);
  for (const [, outline] of naaet) expect(outline).not.toBe('none');
});

// BYG-1407: arbejdsformen kan læses på telefonen uden vandret scroll, og trinene står i én kolonne.
test('arbejdsformen på telefon: én kolonne, ingen vandret scroll, fire nummererede trin i hvert spor', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  for (const [p, antal] of [['/', 2], ['/programledelse/', 1]]) {
    await page.goto(BASE + p);
    await page.evaluate(() => document.fonts.ready);
    const spor = page.locator('#arbejdsform .spor');
    await expect(spor).toHaveCount(antal);
    const sektion = page.locator('#arbejdsform');
    expect(await sektion.evaluate((e) => e.scrollWidth <= e.clientWidth), p).toBe(true);
    for (const s of await spor.all()) {
      const li = s.locator('ol.trin4 > li');
      await expect(li).toHaveCount(4);
      // Numrene er en CSS-tæller; browseren oplyser udtrykket, ikke tallet. Hvert trin tæller op fra en nulstillet liste (01–04 ses på billederne i PR'en).
      expect(await s.locator('ol.trin4').evaluate((o) => getComputedStyle(o).counterReset)).toMatch(/^t\b/);
      const numre = await li.evaluateAll((l) => l.map((x) => [getComputedStyle(x).counterIncrement, getComputedStyle(x, '::before').content]));
      for (const [inc, indhold] of numre) { expect(inc).toMatch(/^t\b/); expect(indhold).toBe('counter(t, decimal-leading-zero)'); }
      const x = await li.evaluateAll((l) => [...new Set(l.map((e) => Math.round(e.getBoundingClientRect().x)))]);
      expect(x.length, `${p}: trinene står i én kolonne`).toBe(1);
      const skrift = await li.first().locator('p').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(skrift).toBeGreaterThanOrEqual(15);
    }
  }
  await ctx.close();
});
