// Prøver den ferdige appen på en Android-emulator: velger et kort, ser på fordelene det gir, sjekker at nærmeste
// butikk ligger øverst, fordeler etter verdi og kategori, slår på varsler og går til neste butikk. Med en mappe fra
// lag-oppdatering.mjs prøves det også at appen oppdaterer seg selv. Kjøres fra roten: node app/test/emulator.mjs <fil.apk> [oppdatering]
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as vent } from 'node:timers/promises';

const APP = 'no.rabattoversikt.app';
const VALGET = /^Se fordelene med Trumf Kredittkort/;
const VED_KIWI = [62.1466, 6.0713]; // Volda sentrum
const adb = (...ord) => execFileSync('adb', ord, { maxBuffer: 1 << 26 });
const skall = (...ord) => adb('shell', ...ord).toString();

mkdirSync('skjermbilder', { recursive: true });
const bilde = (navn) => writeFileSync(`skjermbilder/${navn}.png`, adb('exec-out', 'screencap', '-p'));

/** Alt som står på skjermen, med midtpunktet til hvert element. */
function skjerm() {
  const xml = adb('exec-out', 'uiautomator', 'dump', '/dev/tty').toString();
  return [...xml.matchAll(/<node [^>]*>/g)].map(([node]) => {
    const felt = (navn) =>
      (node.match(new RegExp(` ${navn}="([^"]*)"`))?.[1] ?? '').replaceAll('&amp;', '&').replaceAll('&#10;', '\n');
    const [x1, y1, x2, y2] = felt('bounds').match(/\d+/g).map(Number);
    return { tekst: felt('text') || felt('content-desc') || felt('hint'), klasse: felt('class'), x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  });
}

/** Meldinger som kom før de ble slått av, blir liggende. En feil i appen selv skal derimot stoppe prøven. */
function lukkMelding() {
  const alt = skjerm();
  const melding = alt.find((n) => /isn.t responding$/.test(n.tekst) && !n.tekst.startsWith('Rabattoversikt'));
  if (!melding) return;
  console.log(`lukker: ${melding.tekst}`);
  trykk(alt.find((n) => n.tekst === 'Wait'));
}

async function til(hva, sjekk, sekunder = 40) {
  for (const slutt = Date.now() + sekunder * 1000; Date.now() < slutt; await vent(1500)) {
    try {
      const svar = sjekk();
      if (svar) {
        console.log(`ok: ${hva}`);
        return svar;
      }
      lukkMelding();
    } catch {
      // Skjermen kan ikke leses midt i en overgang. Prøv igjen.
    }
  }
  bilde('feil');
  console.log(skjerm().map((n) => n.tekst).filter(Boolean).join(' | '));
  console.log(skall('logcat', '-d', '-t', '150', 'ReactNativeJS:V', 'AndroidRuntime:E', '*:S'));
  throw new Error(`Kom ikke så langt som til: ${hva}`);
}

const finn = (mønster, klasse = '') => () => skjerm().find((n) => mønster.test(n.tekst) && n.klasse.includes(klasse));
const trykk = ({ x, y }) => skall('input', 'tap', String(x), String(y));
const åpne = (side) => skall('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', `rabattoversikt:///${side}`, APP);
const gåTil = ([bredde, lengde]) => adb('emu', 'geo', 'fix', String(lengde), String(bredde));
const varsler = () => [...skall('dumpsys', 'notification', '--noredact').matchAll(/android\.title=String \((Du har rabatt[^\n]*)\)/g)].map((t) => t[1]);

// Emulatoren er treg rett etter oppstart, og meldinger om det legger seg over appen.
skall('settings', 'put', 'global', 'hide_error_dialogs', '1');
adb('install', '-r', process.argv[2]);
for (const lov of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'POST_NOTIFICATIONS']) {
  skall('pm', 'grant', APP, `android.permission.${lov}`);
}
gåTil(VED_KIWI);

åpne('mine');
// Emulatoren mangler ofte nett det første minuttet. Appen skal da prøve igjen av seg selv.
// En sjelden gang kommer nettet aldri. Da slås det av og på én gang.
let nyttNett = Date.now() + 75_000;
const søkefelt = () => {
  if (Date.now() > nyttNett && finn(/^Fikk ikke hentet listen$/)()) {
    nyttNett = Infinity;
    console.log('emulatoren mangler nett, slår det av og på');
    for (const hva of ['disable', 'enable']) for (const nett of ['wifi', 'data']) skall('svc', nett, hva);
  }
  return finn(/^Søk etter forening/, 'EditText')();
};
trykk(await til('viser søkefeltet', søkefelt, 240));
skall('input', 'text', 'trumf');
trykk(await til('finner Trumf-kortet', finn(/^Trumf Kredittkort$/, 'Switch')));
trykk(await til('har fanen «Mine valg»', finn(/^Mine valg$/)));
const valget = await til('viser valget under «Mine valg»', finn(VALGET));
bilde('1-mine-valg');
trykk(valget);
await til('viser fordelene når valget trykkes på', finn(/^Dette har jeg$/, 'Switch'));
bilde('2-fordelene');
skall('input', 'keyevent', 'BACK');
await til('går tilbake til «Mine valg»', finn(VALGET));

åpne('');
gåTil(VED_KIWI);
await til('viser butikkene med avstand', () => /^\d+ m$/.test(skjerm().map((n) => n.tekst).find((t) => /^\d+ m$|km$/.test(t)) ?? ''), 60);
await til('har KIWI øverst', () => skjerm().map((n) => n.tekst).find((t) => /^(KIWI|Norli|SPAR|MENY|Joker|Mester Grønn)$/.test(t)) === 'KIWI');
bilde('3-naermest');
trykk(await til('kan fordele etter verdi', finn(/^Mest verdi$/)));
await til('viser de største rabattene', finn(/^Mest i prosent$/));
bilde('4-mest-verdi');
trykk(await til('kan fordele etter kategori', finn(/^Kategori$/)));
trykk(await til('viser kategoriene', finn(/^Mat og dagligvarer/)));
await til('åpner kategorien', finn(/^KIWI$/));
bilde('5-kategori');

åpne('mine');
trykk(await til('viser varselbryteren', finn(/^Varsle meg ved butikker$/, 'Switch')));
await vent(3000);
bilde('6-varsler');

const { posisjoner } = JSON.parse(readFileSync('data/posisjoner.json', 'utf8'));
const avstand = ([bredde, lengde]) => Math.hypot(bredde - VED_KIWI[0], (lengde - VED_KIWI[1]) / 2);
// Prøves bare med appen åpen. I bakgrunnen får telefoner posisjon fra mobilmaster og wifi, men det har ikke emulatoren.
const spar = posisjoner.spar.reduce((a, b) => (avstand(a) < avstand(b) ? a : b));
await til('varsler ved SPAR', () => (gåTil(spar), varsler().some((v) => v.includes('SPAR'))), 120);
console.log(varsler());
skall('cmd', 'statusbar', 'expand-notifications');
await vent(1500);
bilde('7-varsel');

const oppdatering = process.argv[3];
if (oppdatering) {
  skall('cmd', 'statusbar', 'collapse');
  // Frem til nå har ikke appen fått svar når den ser etter oppdateringer. Nå ligger det en der, datert 1. januar.
  const tjener = spawn('python3', ['-m', 'http.server', '8099', '--directory', oppdatering], { stdio: 'inherit' });
  let oppdatert = false;
  // Er nettet tregt, åpner appen den gamle versjonen, henter ferdig og bytter neste gang den åpnes.
  for (let forsøk = 1; forsøk <= 4 && !oppdatert; forsøk++) {
    skall('am', 'force-stop', APP);
    åpne('mine');
    await til(`åpner appen på nytt (${forsøk})`, finn(VALGET), 90);
    const versjon = await til('viser versjonen nederst', () => {
      skall('input', 'swipe', '500', '1800', '500', '300', '100');
      return finn(/^Appen er fra /)();
    });
    console.log(versjon.tekst);
    oppdatert = versjon.tekst.startsWith('Appen er fra 1. jan.');
    if (!oppdatert) await vent(10_000);
  }
  bilde('8-oppdatert');
  tjener.kill();
  if (!oppdatert) {
    console.log(skall('logcat', '-d', '-t', '100', 'dev.expo.updates:V', 'ReactNativeJS:V', 'AndroidRuntime:E', '*:S'));
    throw new Error('Appen oppdaterte ikke seg selv.');
  }
}
