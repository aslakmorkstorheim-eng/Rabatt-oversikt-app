// Prøver nettversjonen slik en iPhone viser den, med motoren til Safari.
// Bruk: node test/iphone.mjs <mappe> <sti> [webkit|chromium]
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import playwright from 'playwright';

const [mappe, sti, motor = 'webkit'] = process.argv.slice(2);
const BILDER = 'skjermbilder-iphone';
const TYPER = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };

// Oppfører seg som GitHub Pages: ukjente adresser gir 404.html.
const tjener = createServer((spørsmål, svar) => {
  const adresse = new URL(spørsmål.url, 'http://x').pathname;
  let fil = join(mappe, adresse === `${sti}/` ? 'index.html' : adresse.slice(sti.length));
  const finnes = adresse.startsWith(`${sti}/`) && existsSync(fil) && statSync(fil).isFile();
  if (!finnes) fil = join(mappe, '404.html');
  svar.writeHead(finnes ? 200 : 404, { 'content-type': TYPER[extname(fil)] ?? 'application/octet-stream' });
  svar.end(readFileSync(fil));
});
await new Promise((klar) => tjener.listen(8092, klar));
const FORSIDE = `http://localhost:8092${sti}/`;

mkdirSync(BILDER, { recursive: true });
const nettleser = await playwright[motor].launch();
const telefon = await nettleser.newContext({
  ...playwright.devices['iPhone 15'],
  locale: 'nb-NO',
  // Karl Johans gate i Oslo.
  geolocation: { latitude: 59.9127, longitude: 10.7461 },
  permissions: ['geolocation'],
});
telefon.setDefaultTimeout(20_000);
await telefon.addInitScript(() => {
  // Bare Safari på iPhone har denne. Den er sann når appen er åpnet fra Hjem-skjermen.
  Object.defineProperty(navigator, 'standalone', { get: () => localStorage.getItem('prøve-hjemskjerm') === 'ja' });
  // Safari sier aldri fra om at posisjon er tillatt.
  navigator.permissions.query = async () => ({ state: 'prompt' });
  navigator.share = async (innhold) => void (window.delt = innhold.text);
});
const side = await telefon.newPage();
const feil = [];
side.on('pageerror', (e) => feil.push(e.message));
let nummer = 0;
const bilde = (navn) => side.screenshot({ path: `${BILDER}/${++nummer}-${navn}.png` });
const steg = async (hva, gjør) => {
  try {
    await gjør();
    console.log(`ok: ${hva}`);
  } catch (e) {
    await bilde('feil');
    throw new Error(`Kom ikke så langt som til: ${hva}\n${feil.join('\n')}`, { cause: e });
  }
};
const vis = (tekst) => side.getByText(tekst).filter({ visible: true }).first().waitFor();
const fane = (navn) => side.getByRole('tab', { name: navn, exact: true }).filter({ visible: true }).click();

await steg('viser hvordan appen legges på Hjem-skjermen', async () => {
  await side.goto(FORSIDE);
  await vis('Legg appen på Hjem-skjermen først');
  await bilde('foerste-gang');
});
await steg('har ikon og navn til Hjem-skjermen', async () => {
  for (const velger of ['link[rel=apple-touch-icon]', 'link[rel=manifest]']) {
    const svar = await side.request.get(new URL(await side.locator(velger).getAttribute('href'), FORSIDE).href);
    if (!svar.ok()) throw new Error(`${velger} svarte ${svar.status()}`);
  }
});
await steg('skjuler veiledningen når appen er åpnet fra Hjem-skjermen', async () => {
  await side.evaluate(() => localStorage.setItem('prøve-hjemskjerm', 'ja'));
  await side.reload();
  await vis('Hvilke kort og medlemskap har du?');
  if (await side.getByText('Legg appen på Hjem-skjermen først').isVisible()) throw new Error('Veiledningen vises fortsatt');
});
await steg('kan velge et kort', async () => {
  await side.getByText('Velg mine fordeler').click();
  await side.getByLabel('Søk etter forening, forbund eller kort').fill('trumf');
  await side.getByRole('switch', { name: 'Trumf Kredittkort' }).click();
  await fane('Mine valg');
  await vis('Trumf Kredittkort');
  await bilde('mine-valg');
});
await steg('viser vurderingen, og kan slå den av og på', async () => {
  const poeng = side.getByLabel(/^Vurdering \d+ av 100$/).filter({ visible: true }).first();
  const bryter = side.getByRole('switch', { name: 'Vis vurdering' });
  await poeng.waitFor();
  await bryter.click();
  await poeng.waitFor({ state: 'detached' });
  await bryter.click();
  await poeng.waitFor();
});
await steg('deler lenken til appen', async () => {
  await side.getByText('Del appen med andre').click();
  await side.waitForFunction(() => window.delt?.includes('https://'));
});
await steg('viser butikkene med avstand', async () => {
  await fane('Rabatter');
  await side.getByText('Bruk posisjonen min').click();
  await vis(/^\d+ m$/);
  await bilde('naermest');
});
await steg('husker posisjonen og valgene når appen åpnes på nytt', async () => {
  await side.goto(FORSIDE);
  await vis(/^\d+ m$/);
});
await steg('åpner en side inne i appen direkte', async () => {
  await side.goto(`${FORSIDE}fordeler/trumf-kredittkort`);
  await vis('Dette har jeg');
  await bilde('fordelene');
  await side.getByRole('link', { name: /tilbake/i }).filter({ visible: true }).click();
  await fane('Rabatter');
  await vis(/^\d+ m$/);
});
await steg('åpnes uten nett', async () => {
  await side.evaluate(() => navigator.serviceWorker.ready);
  tjener.closeAllConnections();
  await new Promise((ferdig) => tjener.close(ferdig));
  await side.goto(FORSIDE);
  await vis(/^\d+ m$/);
  await fane('Mine fordeler');
  await side.getByRole('link', { name: /^Se fordelene med Trumf Kredittkort/ }).click();
  await vis('Dette har jeg');
  await bilde('uten-nett');
});
if (feil.length > 0) throw new Error(`Feil i appen:\n${feil.join('\n')}`);
await nettleser.close();
