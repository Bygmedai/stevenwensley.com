// @ts-check
// Design B v2 "Nordisk lys" (BYG-991), i produktion fra 14/11 2026 (S647): siderne ved 390/768/1440.
const { test, expect } = require('@playwright/test');
const BASE = process.env.BASE_URL || 'http://localhost:8080';
// Analyserne kom med 20/11 2026: «ledelsesbeslutninger» i overskriften på /analyser/ gav vandret scroll på telefonen.
// Artiklerne kom med 7/12 2026: «hændelsesrapporten?» i en overskrift gjorde siden 399 px bred ved 375 px (Haruki).
const ARTIKLER = require('fs').readdirSync('src/artikler').filter((f) => f.endsWith('.njk') && f !== 'index.njk').map((f) => `/artikler/${f.replace(/\.njk$/, '')}/`);
const PAGES = ['/', '/programledelse/', '/saadan-kan-jeg-hjaelpe/', '/oplaeg/', '/spoergsmaal/', '/om-mig/', '/kontakt/', '/analyser/', '/analyser/gevinsten-staar-i-budgettet/', '/artikler/', ...ARTIKLER];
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

// Underskriften (22/12 2026): den anden dør stak ud over kanten på computer, uden at siden altid kunne rulles sidelæns.
// Derfor måles hvert element mod sin egen sektions indhold, ikke kun sidens bredde.
test('forsiden: intet stikker ud over indholdets højre kant, fra telefon til bred skærm', async ({ browser }) => {
  for (const w of [320, 360, 390, 600, 768, 861, 961, 1024, 1180, 1280, 1440, 1920]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    const ude = await page.locator('.us .w').evaluateAll((alle) => alle.flatMap((v) => {
      const kant = v.getBoundingClientRect().right - parseFloat(getComputedStyle(v).paddingRight);
      return [...v.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > kant + 1).map((e) => `${e.tagName}.${e.className}`);
    }));
    expect(ude, `@${w}`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `@${w}`).toBeLessThanOrEqual(w);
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
// Retning A (godkendt af Steven 25/12 2026): på telefon står det store portræt med byline før brødteksten og dørene.
// Første skærm skal vise «Hvem skriver under?», portrættet med byline og begyndelsen af «Gevinsten står i budgettet».
test('forsiden på telefon: spørgsmål, portræt med byline og begyndelsen af brødteksten står i første skærmbillede', async ({ browser }) => {
  for (const [w, h] of [[390, 844], [360, 740]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.us-top .dor')).toHaveCount(2);
    const spm = await page.locator('.us-kaempe').boundingBox();
    const pt = await page.locator('.top-pt').boundingBox();
    const byline = await page.locator('.top-pt figcaption').boundingBox();
    const broed = await page.locator('.us-top h1').boundingBox();
    expect(spm && spm.y + spm.height, `spørgsmålet @${w}x${h}`).toBeLessThanOrEqual(h);
    expect(byline && byline.y + byline.height, `bylinen @${w}x${h}`).toBeLessThanOrEqual(h);
    expect(broed && broed.y, `brødteksten begynder @${w}x${h}`).toBeLessThan(h);
    expect(pt && broed && pt.y + pt.height).toBeLessThanOrEqual(broed.y + 1);
    await ctx.close();
  }
});

// Haruki 26/12 2026 (Napoleons fund på PR 196): «margin:0 auto» på portrættet skubbede det til højre for kortet under det.
test('/kontakt/: portrættet og kortet flugter i venstre side', async ({ page }) => {
  for (const w of [390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width: w, height: 1000 });
    await page.goto(BASE + '/kontakt/');
    const foto = await page.locator('.kontakt-h figure').boundingBox();
    const kort = await page.locator('.kontakt-h .card').boundingBox();
    expect(Math.abs(foto.x - kort.x), `portræt og kort @${w}`).toBeLessThanOrEqual(1);
  }
});

// Haruki 26/12 2026: mellem 421 og 860 px stod den lille linje til højre, og på telefon brød den over to linjer.
test('forsiden på telefon og tablet: den lille linje, spørgsmålet og underskriftslinjen flugter i venstre side', async ({ page }) => {
  for (const w of [360, 390, 600, 768, 820]) {
    await page.setViewportSize({ width: w, height: 1000 });
    await page.goto(BASE + '/');
    await page.evaluate(() => document.fonts.ready);
    const [lille, spm, linje] = await page.evaluate(() => ['.us-top > .eyebrow', '.us-kaempe', '.us-linje'].map((s) => { const e = document.querySelector(s); const t = e.getBoundingClientRect(); return { x: t.x, linjer: Math.round(t.height / parseFloat(getComputedStyle(e).lineHeight)) }; }));
    expect(Math.abs(lille.x - spm.x), `den lille linje @${w}`).toBeLessThanOrEqual(2);
    expect(Math.abs(linje.x - spm.x), `underskriftslinjen @${w}`).toBeLessThanOrEqual(2);
    expect(lille.linjer, `den lille linje på én linje @${w}`).toBe(1);
  }
});

// Retning A (godkendt af Steven 25/12 2026): det store redaktionelle portræt står til højre. «01 AI og ledelse» skal stå helt i første skærm, og «02 Programledelse og PMO» skal begynde i den.
test('forsiden på skærm: portrættet står i toppens højre halvdel, og dørene ses i første skærmbillede', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/');
  await page.evaluate(() => document.fonts.ready);
  const pt = await page.locator('.top-pt img').boundingBox();
  const spm = await page.locator('.us-kaempe').boundingBox();
  expect(pt && pt.x).toBeGreaterThan(720);
  expect(spm && spm.width).toBeGreaterThan(0);
  const doere = page.locator('.us-top .dor');
  await expect(doere).toHaveCount(2);
  const d1 = await doere.nth(0).boundingBox();
  const d2 = await doere.nth(1).boundingBox();
  expect(d1 && d1.y + d1.height, '01 AI og ledelse').toBeLessThanOrEqual(900);
  expect(d2 && d2.y, 'starten af 02 Programledelse og PMO').toBeLessThan(900);
  await expect(page.locator('.bevis li')).toHaveCount(4);
});

test('forsidens spørgsmål står på to linjer, fra telefon til bred skærm', async ({ browser }) => {
  for (const [w, h] of [[360, 740], [390, 844], [861, 900], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    await page.evaluate(() => document.fonts.ready);
    const linjer = await page.locator('.us-kaempe').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
    // Retning A: på smalle telefoner står «Hvem skriver under?» på tre linjer, som i det godkendte udkast.
    expect(linjer, `@${w}`).toBe(w <= 390 ? 3 : 2);
    const doer = await page.locator('.us-top .dor').nth(1).boundingBox();
    if (w > 860) {
      const foerste = await page.locator('.us-top .dor').nth(0).boundingBox();
      expect(foerste && foerste.y + foerste.height, `01 i første skærmbillede @${w}x${h}`).toBeLessThanOrEqual(h);
      expect(doer && doer.y, `starten af 02 i første skærmbillede @${w}x${h}`).toBeLessThan(h);
    }
    await ctx.close();
  }
});

test('spørgsmålskortene har ingen blå kantstreg', async ({ page }) => {
  for (const p of ['/saadan-kan-jeg-hjaelpe/', '/analyser/gevinsten-staar-i-budgettet/']) {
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
  expect(naaet.map((x) => x[0])).toEqual(['AI og ledelse', 'Programledelse og PMO']);
  for (const [, outline] of naaet) expect(outline).not.toBe('none');
});

// BYG-1407: arbejdsformen kan læses på telefonen uden vandret scroll, og trinene står i én kolonne.
test('arbejdsformen på telefon: én kolonne, ingen vandret scroll, fire nummererede trin i hvert spor', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  for (const [p, antal] of [['/programledelse/', 1], ['/saadan-kan-jeg-hjaelpe/', 1]]) {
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

// QA 6/12 2026: på telefon er beslutningskortet skjult, og toppen stod i to kolonner, så teksten fik 181 af 342 px og den højre kolonne var tom.
test('Rådgivningens top på telefon: overskrift og tekst bruger hele bredden', async ({ browser }) => {
  for (const w of [320, 390, 640]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/saadan-kan-jeg-hjaelpe/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.hero figure.bk')).toBeHidden();
    const [tekst, ramme] = await page.locator('.hero .top-r').evaluate((g) => [g.firstElementChild.getBoundingClientRect().width, g.clientWidth - parseFloat(getComputedStyle(g).paddingLeft) - parseFloat(getComputedStyle(g).paddingRight)]);
    expect(tekst, `${w}px`).toBeGreaterThanOrEqual(ramme - 1);
    await ctx.close();
  }
});

// BYG-1408, Sirius' gennemgang 30/11: ankre under den faste top, synligt fokus på mørk bund, trinnene på tværs og rækkernes læsbarhed.
test('ankrene til casene og arbejdsformen lander under den faste top, på telefon og skærm', async ({ browser }) => {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    for (const adr of ['/programledelse/#bec', '/programledelse/#nuuday', '/programledelse/#arbejdsform', '/programledelse/#karriere', '/saadan-kan-jeg-hjaelpe/#arbejdsform', '/saadan-kan-jeg-hjaelpe/#gevinstgennemgang']) {
      await page.goto(BASE + adr);
      await page.evaluate(() => document.fonts.ready);
      const id = adr.split('#')[1];
      // Siden ruller kun, hvis der er plads under målet; et mål nær bunden må stå længere nede, men aldrig under toppen.
      const top = await page.locator('#' + id).evaluate((e) => e.getBoundingClientRect().top);
      const hdr = await page.locator('header').evaluate((e) => e.getBoundingClientRect().bottom);
      expect(top, `${adr} @${w}`).toBeGreaterThanOrEqual(hdr - 1);
      expect(top, `${adr} @${w}: målet står i skærmbilledet`).toBeLessThan(h);
    }
    await ctx.close();
  }
});

test('casenes links ligner links: synlig etiket, understreget, og et fokus, man kan se', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/programledelse/');
  const etiketter = page.locator('.maal-a .maal-l');
  await expect(etiketter).toHaveCount(3);
  for (const e of await etiketter.all()) {
    await expect(e).toBeVisible();
    await expect(e).toHaveText('Se casen');
    expect(await e.evaluate((x) => getComputedStyle(x).textDecorationLine)).toBe('underline');
  }
  await expect(page.locator('.k-l')).toHaveCount(6);
  await page.locator('.maal-a').first().focus();
  expect(await page.locator('.maal-a').first().evaluate((a) => getComputedStyle(a).outlineStyle)).not.toBe('none');
});

// Relativ luminans og kontrast efter WCAG 2.1.
const kontrast = (a, b) => {
  const l = (s) => { const [r, g, bl] = s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [l(a), l(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

test('fokus på mørk bund: omridset står mindst 3:1 mod blækket', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [side, sel] of [['/', '.us-bc .bc a'], ['/', '.us-bc .btn'], ['/saadan-kan-jeg-hjaelpe/', '#kontakt .btn, .band .btn'], ['/programledelse/', '.band .btn']]) {
    await page.goto(BASE + side);
    const el = page.locator(sel).first();
    await el.focus();
    // Tastaturfokus: Playwrights focus() udløser :focus-visible på links og knapper i Chromium.
    const [stil, farve] = await el.evaluate((e) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineColor]; });
    expect(stil, `${side} ${sel}`).not.toBe('none');
    expect(kontrast(farve, 'rgb(25, 33, 43)'), `${side} ${sel}: ${farve}`).toBeGreaterThanOrEqual(3);
  }
});

test('fokus på den mørke hero: omridset om dørene og knappen står mindst 3:1 mod fladen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/');
  for (const sel of ['.us-top .dor-p', '.us-top .dor-a', '.us-top .btn', '.us-top .top-tel']) {
    await page.locator(sel).focus();
    const [stil, farve] = await page.locator(sel).evaluate((e) => { const c = getComputedStyle(e); return [c.outlineStyle, c.outlineColor]; });
    expect(stil, sel).not.toBe('none');
    // Retning A: heroens flade er den dybe blækflade #11171F, ikke bronze.
    expect(kontrast(farve, 'rgb(17, 23, 31)'), `${sel}: ${farve}`).toBeGreaterThanOrEqual(3);
  }
});

test('arbejdsformen på tværs: fire i én række på skærm, to gange to ved 800 px, én kolonne på telefon', async ({ browser }) => {
  for (const [w, kolonner] of [[1440, 4], [1100, 4], [800, 2], [390, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const page = await ctx.newPage();
    for (const side of ['/programledelse/', '/saadan-kan-jeg-hjaelpe/']) {
      await page.goto(BASE + side);
      await page.evaluate(() => document.fonts.ready);
      const li = page.locator('#arbejdsform ol.tvaers > li');
      await expect(li).toHaveCount(4);
      const x = await li.evaluateAll((l) => [...new Set(l.map((e) => Math.round(e.getBoundingClientRect().x)))]);
      expect(x.length, `${side} @${w}`).toBe(kolonner);
      // Pennens spids står efter fjerde trin og ingen streg løber ud over kanten.
      expect(await page.locator('#arbejdsform').evaluate((e) => e.scrollWidth <= e.clientWidth), `${side} @${w}`).toBe(true);
    }
    await ctx.close();
  }
});

test('caserækkerne kan læses ved 961–1440 px: ansvaret har mest plads, og linjerne er ikke for korte eller lange', async ({ browser }) => {
  for (const w of [961, 1100, 1200, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/programledelse/');
    await page.evaluate(() => document.fonts.ready);
    for (const id of ['banedanmark', 'nne', 'nnit', 'bec', 'jndata']) {
      const [ans, omf, tegn] = await page.locator(`#${id}`).evaluate((a) => {
        const dd = (sel) => a.querySelector(`${sel} dd`);
        const b = (e) => e.getBoundingClientRect().width;
        // Tegn pr. linje målt med sidens egen skrift: bredden af ansvarets kolonne delt med bredden af et gennemsnitligt tegn.
        const m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; m.textContent = 'abcdefghijklmnopqrstuvwxyzæøå ABCDE 0123456789,.';
        dd('.ans').appendChild(m); const pr = b(m) / m.textContent.length; m.remove();
        return [b(dd('.ans')), b(dd('.omf')), Math.round(b(dd('.ans')) / pr)];
      });
      expect(ans, `${id} @${w}: ansvaret er bredere end omfanget`).toBeGreaterThan(omf);
      expect(tegn, `${id} @${w}: tegn pr. linje i ansvaret`).toBeGreaterThanOrEqual(35);
      expect(tegn, `${id} @${w}: tegn pr. linje i ansvaret`).toBeLessThanOrEqual(80);
      expect(omf, `${id} @${w}: omfanget er ikke en smal stribe`).toBeGreaterThanOrEqual(180);
    }
    await ctx.close();
  }
});
