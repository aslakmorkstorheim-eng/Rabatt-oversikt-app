// Gjør nettversjonen fra `expo export --platform web` klar til å legges ut under en adresse med undermappe.
// Bruk: node skript/lag-nettsted.mjs <mappe> <sti, f.eks. /rabatt-oversikt-app>
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [mappe, sti] = process.argv.slice(2);

// Expo setter stien foran sine egne filer, men ikke foran dem i public/index.html.
let html = readFileSync(join(mappe, 'index.html'), 'utf8').replace(/="\/(manifest\.json|ikon-)/g, `="${sti}/$1`);
html = html.replace(
  '</body>',
  `<script>navigator.serviceWorker?.register('${sti}/sw.js').catch(() => {});</script></body>`,
);
writeFileSync(join(mappe, 'index.html'), html);
// GitHub Pages viser denne når noen åpner en side inne i appen direkte.
writeFileSync(join(mappe, '404.html'), html);

const filer = readdirSync(mappe, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !['404.html', 'metadata.json', 'sw.js'].includes(f.name))
  .map((f) => join(f.parentPath, f.name).slice(join(mappe, '/').length))
  .sort();
const versjon = createHash('sha256');
for (const fil of filer) versjon.update(fil).update(readFileSync(join(mappe, fil)));

writeFileSync(
  join(mappe, 'sw.js'),
  `const LAGER = 'app-${versjon.digest('hex').slice(0, 16)}';
const FILER = ${JSON.stringify(filer.map((f) => `${sti}/${f}`))};
const FORSIDE = '${sti}/index.html';

// Hele appen lagres på telefonen, så den kan åpnes uten nett. Rabattene lagrer appen selv. En ny versjon tar over når
// appen er lukket, for en åpen app kan fortsatt trenge de gamle filene.
addEventListener('install', (e) => {
  // Uten «reload» kan nettleseren gi en gammel forside som viser til filer som ikke finnes lenger.
  e.waitUntil(caches.open(LAGER).then((lager) => lager.addAll(FILER.map((f) => new Request(f, { cache: 'reload' })))));
});
addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((navn) => Promise.all(navn.filter((n) => n.startsWith('app-') && n !== LAGER).map((n) => caches.delete(n)))),
  );
});

/** Nyeste forside, eller den lagrede når nettet er borte eller tregt. */
async function forside() {
  const lagret = await (await caches.open(LAGER)).match(FORSIDE);
  const ny = fetch(FORSIDE, { cache: 'no-cache' }).then((svar) => (svar.ok || !lagret ? svar : lagret));
  if (!lagret) return ny;
  const vent = new Promise((ferdig) => setTimeout(() => ferdig(lagret), 2000));
  return Promise.race([ny.catch(() => lagret), vent]);
}

addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.respondWith(forside());
  else if (FILER.includes(new URL(e.request.url).pathname)) e.respondWith(caches.match(e.request).then((svar) => svar ?? fetch(e.request)));
});
`,
);
console.log(`${filer.length} filer klare for ${sti}/`);
