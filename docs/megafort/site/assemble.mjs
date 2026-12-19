import { cp, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = dirname(fileURLToPath(import.meta.url));
const outArg = process.argv[2];
if (!outArg) throw new Error('Provide a new output directory');
const out = resolve(outArg);
const review = resolve(source, '../../../dist-review');
await mkdir(out);
await mkdir(join(out, 'documents'));
for (const file of ['index.html', 'site.css', 'theme.js']) {
  await cp(join(source, file), join(out, file));
}
await cp(join(source, 'fonts'), join(out, 'fonts'), { recursive: true, errorOnExist: true });
await cp(review, join(out, 'review'), { recursive: true, errorOnExist: true });
await rename(join(out, 'review/review.html'), join(out, 'review/index.html'));

const documents = {
  offer: { title: 'публичная оферта', revised: '2026-12-08' },
  privacy: { title: 'политика конфиденциальности', revised: '2026-12-08' },
  rules: { title: 'правила сервиса', revised: '2026-12-04' },
};
const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'long',
  timeZone: 'UTC',
});
const notice = {
  offer:
    'Управление подпиской и оплата доступны в боте Megafort. На сайте открыт демонстрационный кабинет с тестовыми данными',
  privacy:
    'Эта политика описывает обработку данных в боте Megafort. Демонстрационный кабинет на сайте использует тестовый аккаунт без подключения к базе клиентов и кассе',
};

function paragraph(block) {
  const heading = block.match(/^<b>([^<]*)<\/b>$/);
  if (heading) return `<h2>${heading[1]}</h2>`;
  const lines = block.split('\n');
  if (lines.every((line) => line.startsWith('• '))) {
    return `<ul>${lines.map((line) => `<li>${line.slice(2)}</li>`).join('')}</ul>`;
  }
  return `<p>${block}</p>`;
}

for (const [doc, { title, revised }] of Object.entries(documents)) {
  const raw = await readFile(join(source, '..', `${doc}.html`), 'utf8');
  const blocks = raw.trim().split(/\n\s*\n/);
  if (doc === 'offer') {
    blocks[0] = `Megafort предоставляет доступ к защищённому подключению к интернету по подписке. ${notice.offer}. <a href="https://t.me/megafort_vpn_bot">открыть бота</a>`;
  } else if (doc === 'privacy') {
    blocks[0] = notice.privacy;
  }
  await writeFile(
    join(out, 'documents', `${doc}.html`),
    `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Megafort</title>
  <script src="/theme.js" defer></script>
  <link rel="stylesheet" href="/site.css">
</head>
<body>
  <header class="shell site-head">
    <a class="brand" href="/"><span aria-hidden="true">M</span> Megafort VPN</a>
    <nav aria-label="разделы сайта">
      <a href="/#plans">тарифы</a>
      <a href="/review/">кабинет</a>
      <button class="theme-toggle" type="button" data-theme-toggle aria-label="переключить тему">светлая тема</button>
    </nav>
  </header>
  <main class="shell legal">
    <h1>${title}</h1>
    <p class="small">редакция от <time datetime="${revised}">${dateFormat.format(new Date(revised))}</time></p>
    ${blocks.map(paragraph).join('\n    ')}
  </main>
</body>
</html>
`,
  );
}
