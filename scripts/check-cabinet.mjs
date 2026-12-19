// Offline browser audit of the built public clients. No request reaches a live endpoint.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import {
  balance,
  guestCheckout,
  responses,
  subscription,
  transactions,
  user,
} from '../src/megafort/reviewData.ts';

const origin = 'https://cabinet.invalid';
const out = process.env.CABINET_SCREENSHOTS;
if (out) mkdirSync(out, { recursive: true });
const executablePath = [
  process.env.CHROME_PATH,
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  chromium.executablePath(),
].find((p) => p && existsSync(p));
assert(executablePath, 'Set CHROME_PATH to a Chromium browser');
const browser = await chromium.launch({ executablePath, headless: true });
const profile = { ...user, email: 'demo@example.org', email_verified: true };
const payload = {
  ...responses,
  '/cabinet/auth/me': profile,
  '/cabinet/landing/megafort': guestCheckout,
  '/cabinet/subscription': { subscription },
  '/cabinet/balance': balance,
  '/cabinet/balance/transactions': { items: transactions },
  '/cabinet/subscription/mobile-traffic': { available: false },
};
const issues = [];
let count = 0;
async function run(width, theme, area) {
  const review = area === 'review';
  const id = `${area}-${width}-${theme}`;
  const page = await browser.newPage({
    viewport: { width, height: width > 800 ? 900 : 844 },
    colorScheme: theme,
    locale: 'ru-RU',
    serviceWorkers: 'block',
  });
  const base = `${origin}/${area}`;
  page.setDefaultTimeout(5000);
  let signed = false,
    fail = false,
    badOrder = false,
    lastOrder = null;
  page.on('pageerror', (e) => issues.push([id, e.message]));
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    if (url.origin !== origin) {
      issues.push([id, 'external request']);
      return route.abort();
    }
    if (path.startsWith(`/${area}/`)) {
      const folder = review ? 'dist-review' : 'dist-moderation';
      const file = path.startsWith(`/${area}/assets/`)
        ? path.slice(area.length + 2)
        : review
          ? 'review.html'
          : 'moderation.html';
      return route.fulfill({
        path: join(folder, file),
        headers: {
          'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src ${review ? "'none'" : "'self'"}; form-action 'none'`,
        },
      });
    }
    if (!review && path.startsWith('/api/cabinet/')) {
      if (path.endsWith('/auth/email/login')) {
        signed = req.postDataJSON().password === 'example';
        return route.fulfill({ status: signed ? 200 : 401, json: signed ? { user: profile } : {} });
      }
      if (!signed) return route.fulfill({ status: 401, json: {} });
      if (path.endsWith('/auth/logout')) {
        signed = false;
        return route.fulfill({ json: { ok: true } });
      }
      if (path.endsWith('/landing/megafort/purchase')) {
        lastOrder = req.postDataJSON();
        return route.fulfill({
          json: { payment_url: badOrder ? 'https://example.invalid/' : `${base}/payment-example` },
        });
      }
      if (req.method() === 'GET' && Object.hasOwn(payload, path.slice(4)))
        return route.fulfill({
          status: fail && path.endsWith('/subscription') ? 503 : 200,
          json: payload[path.slice(4)],
        });
    }
    issues.push([id, req.method(), path]);
    return route.abort();
  });
  const go = async (path) => {
    await page.goto(base + path);
    await page.locator('h1').first().waitFor();
  };
  const scan = async (name, logged = true) => {
    await page.evaluate(() => document.fonts.ready);
    const problems = await page.evaluate(
      ({ logged }) => {
        const bad = [];
        const visible = (e) =>
          e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
        const menus = Array.from(document.querySelectorAll('nav,[role="navigation"]')).filter(
          visible,
        );
        if (menus.length !== Number(logged)) bad.push('navigation count');
        if (document.querySelectorAll('h1').length !== 1) bad.push('heading count');
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('overflow');
        function green(value) {
          return Array.from(value.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)).some(
            ([, r, g, b]) => +g > +r + 10 && +g > +b + 4,
          );
        }
        function copy(str) {
          const t = str.trim();
          if (
            /^[А-ЯЁ][а-яё]/u.test(t) &&
            !/^((Россия|Швеция|Казахстан|Финляндия|Стандарт|Мобильный)( |$))/.test(t)
          )
            bad.push(`case ${t.slice(0, 38)}`);
          if (
            /ГБ/u.test(t) ||
            /[—–―]|\d\s+₽|\d+,\d+\s*гб|бел[а-яё]*\s+спис|триал|техподдержк|vswl|(?<![а-яё])(вы|ваш[а-яё]*|введите|выберите|проверьте|попробуйте|управляйте)(?![а-яё])/iu.test(
              t,
            )
          )
            bad.push(`copy ${t.slice(0, 38)}`);
        }
        if (/\d[ \u00a0]+₽|\d+,\d+\s*гб/u.test(document.body.innerText)) bad.push('units');
        const links = menus.flatMap((menu) =>
          [...menu.querySelectorAll('a')].map((a) => a.pathname),
        );
        if (logged && (links.length !== 5 || new Set(links).size !== 5)) bad.push('duplicate menu');
        for (const el of document.body.querySelectorAll('*')) {
          if (!visible(el)) continue;
          const s = getComputedStyle(el);
          if (
            [
              s.backgroundColor,
              s.color,
              s.borderColor,
              s.accentColor,
              s.fill,
              s.stroke,
              s.backgroundImage,
              s.boxShadow,
            ].some(green)
          )
            bad.push(`green ${el.tagName}`);
          for (const attr of ['placeholder', 'aria-label', 'title', 'alt'])
            copy(el.getAttribute(attr) || '');
          for (const node of el.childNodes) if (node.nodeType === 3) copy(node.textContent);
          if (
            el.matches('input,button,a,label,h1,h2') &&
            el.scrollWidth > el.clientWidth + 2 &&
            el.clientWidth > 0 &&
            el.tagName !== 'INPUT'
          )
            bad.push(`clipped ${el.tagName}`);
        }
        return [...new Set(bad)];
      },
      { logged },
    );
    if (problems.length) issues.push([id, name, ...problems]);
    count++;
    if (out) {
      await page.screenshot({
        path: join(out, `${id}-${name}.png`),
        fullPage: true,
        animations: 'disabled',
      });
      if (await page.evaluate(() => document.body.scrollHeight > innerHeight + 48)) {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.screenshot({ path: join(out, `${id}-${name}-end.png`), animations: 'disabled' });
        await page.evaluate(() => window.scrollTo(0, 0));
      }
    }
  };
  try {
    if (!review) {
      await go('/login');
      await scan('login', false);
      await page.locator('input[name=email]').fill(profile.email);
      const password = page.locator('input[name=password]');
      await password.fill('wrong');
      await page.locator('form button[type=submit]').click();
      await page.locator('[role=alert]').waitFor();
      await scan('invalid', false);
      await password.fill('example');
      await page.locator('form button[type=submit]').click();
      await page.locator('nav').waitFor();
    }
    await go('/');
    await scan('main');
    await page.locator('.actions button').first().click();
    assert.notEqual(await page.locator('html').getAttribute('data-theme'), theme);
    await page.locator('.actions button').first().click();
    for (const [name, path] of Object.entries({
      subscription: '/subscriptions/1',
      renew: '/subscriptions/1/renew',
      profile: '/profile',
      help: '/support',
      info: '/info',
      balance: '/balance',
      topup: '/balance/top-up',
      missing: '/missing',
    })) {
      await go(path);
      await scan(name);
    }
    await go('/balance/top-up/platega');
    await page.locator('input').fill('1');
    await scan('minimum');
    assert(await page.locator('main button.primary').isDisabled());
    await page.locator('input').fill('300');
    await page.locator('main button.primary').click();
    await page.waitForURL('**/payment-example');
    await page.locator('main .result').waitFor();
    await scan('deposit');
    await go('/connection');
    for (const system of ['iOS', 'Android', 'macOS', 'Windows']) {
      const button = page.getByRole('button', { name: system, exact: true });
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      const destinations = new Set();
      for (const name of ['Happ', 'INCY', 'v2RayTun']) {
        const link = page.getByRole('link', { name: new RegExp(`^${name}\\b`) });
        assert.equal(await link.count(), 1, `${id} ${system} ${name}`);
        assert(await link.isVisible());
        const url = new URL(await link.getAttribute('href'));
        assert.equal(url.protocol, 'https:');
        destinations.add(url.href);
      }
      assert.equal(destinations.size, 3, `${id} ${system} install links`);
      assert(await page.getByText(/включи VPN/).isVisible());
      if (system === 'Windows') {
        for (const file of [
          'incy-windows-setup.exe',
          'incy-windows-arm64-setup.exe',
          'setup-Happ.x64.exe',
          'setup-Happ.arm64.exe',
          'v2RayTun_Setup.exe',
        ]) {
          assert(await page.locator(`a[href$="/${file}"]`).isVisible(), file);
        }
      }
      if (system === 'Android') {
        assert([...destinations].some((url) => url.endsWith('/Happ.apk')));
        assert(![...destinations].some((url) => url.includes('com.happproxy')));
      }
      if (system === 'macOS') {
        for (const arch of ['arm64', 'intel']) {
          assert(await page.locator(`a[href$="incy-macos-${arch}.dmg"]`).isVisible());
        }
      }
      if (system === 'iOS' || system === 'macOS') {
        assert(await page.getByText(/если v2RayTun уже установлен/).isVisible());
        assert(await page.getByText(/в российском App Store Happ и INCY недоступны/).isVisible());
      }
      await scan(system);
    }
    await go('/subscription/purchase');
    await page.waitForURL('**/buy/megafort');
    const submit = page.locator('form button[type=submit]');
    const consent = page.locator('input[type=checkbox]');
    assert(await submit.isDisabled());
    assert(!(await consent.isChecked()));
    await scan('tariffs');
    for (const button of await page.locator('.choices button').all()) {
      await button.click();
      for (const radio of await page.locator('input[name=tariff]').all()) {
        await radio.check();
        const selected = await page
          .locator('label:has(input[name=tariff]:checked) strong')
          .last()
          .innerText();
        assert.equal(await page.locator('.total strong').innerText(), selected);
      }
    }
    await consent.check();
    await page.locator('.choices button').first().click();
    assert(!(await consent.isChecked()));
    await consent.check();
    await page.locator('input[name=tariff]').first().check();
    assert(!(await consent.isChecked()));
    if (!review) {
      badOrder = true;
      await consent.check();
      await submit.click();
      await page.locator('[role=alert]').waitFor();
      await scan('rejected');
      badOrder = false;
      await consent.uncheck();
    }
    await consent.check();
    await submit.click();
    await page.waitForURL('**/payment-example');
    await page.locator('main .result').waitFor();
    await scan('single');
    if (!review) assert.equal(lastOrder.payment_mode, 'one_time');
    await page.locator('main a.primary').click();
    await consent.check();
    await page.locator('input[name=mode]').last().check();
    assert(!(await consent.isChecked()));
    await consent.check();
    await scan('auto');
    await submit.click();
    await page.waitForURL('**/payment-example');
    await page.locator('main .result').waitFor();
    await scan('autopay');
    if (!review) {
      assert.equal(lastOrder.payment_mode, 'balance_autopay');
      fail = true;
      await go('/');
      await page.getByText('не удалось загрузить данные').waitFor();
      await scan('error');
      fail = false;
      await page.getByText('повторить').click();
      await page.locator('.plan').waitFor();
      await page.getByLabel('выйти', { exact: true }).click();
      await page.waitForURL('**/login');
      await page.locator('input[name=password]').waitFor();
      assert(!signed);
    } else {
      await go('/subscriptions/1');
      await page.getByText('включить в демо').click();
      await page.getByText('выключить в демо').waitFor();
      await page.getByText('добавить в демо за', { exact: false }).click();
      await page.getByText('добавлено 20 гб в демо').waitFor();
      await scan('mobile');
      await page.getByText('продлить', { exact: true }).click();
      await page.getByText('продлить в демо за', { exact: false }).click();
      await page.getByText('подписка продлена в демо').waitFor();
      await scan('renewed');
    }
    console.log(id, 'ok');
  } catch (e) {
    issues.push([
      id,
      e.message.slice(0, 180),
      page.url(),
      (await page.locator('body').innerText()).slice(0, 96),
    ]);
  } finally {
    await page.close();
  }
}
try {
  for (const [width, theme] of [
    [1280, 'dark'],
    [390, 'light'],
    [1280, 'light'],
    [390, 'dark'],
    [320, 'dark'],
    [820, 'light'],
  ]) {
    await Promise.all(['cabinet', 'review'].map((area) => run(width, theme, area)));
  }
  console.log('screens checked', count, 'issues', issues.length);
  if (issues.length) {
    console.log(issues.slice(0, 10));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
