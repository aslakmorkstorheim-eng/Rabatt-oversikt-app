// Prøver den ferdige appen på en Android-emulator: velger et kort, sjekker at nærmeste butikk ligger
// øverst, slår på varsler og går til neste butikk. Kjøres fra roten: node app/test/emulator.mjs <fil.apk>
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as vent } from 'node:timers/promises';

const APP = 'no.rabattoversikt.app';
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

async function til(hva, sjekk, sekunder = 40) {
  for (const slutt = Date.now() + sekunder * 1000; Date.now() < slutt; await vent(1500)) {
    try {
      const svar = sjekk();
      if (svar) {
        console.log(`ok: ${hva}`);
        return svar;
      }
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

adb('install', '-r', process.argv[2]);
for (const lov of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'POST_NOTIFICATIONS']) {
  skall('pm', 'grant', APP, `android.permission.${lov}`);
}
// Androids overvåking av områder krever Google-posisjonsnøyaktighet, som er av på en ny emulator.
skall('settings', 'put', 'secure', 'location_mode', '3');
skall('content', 'insert', '--uri', 'content://com.google.settings/partner', '--bind', 'name:s:network_location_opt_in', '--bind', 'value:s:1');
gåTil(VED_KIWI);
// Emulatoren er treg rett etter oppstart, og meldinger om det legger seg over appen.
skall('settings', 'put', 'global', 'hide_error_dialogs', '1');

åpne('mine');
// Emulatoren mangler ofte nett det første minuttet. Appen skal da prøve igjen av seg selv.
trykk(await til('viser søkefeltet', finn(/^Søk etter fagforening/, 'EditText'), 150));
skall('input', 'text', 'trumf');
trykk(await til('finner Trumf-kortet', finn(/^Trumf Kredittkort$/, 'Switch')));
bilde('1-mine-kort');

åpne('');
gåTil(VED_KIWI);
await til('viser butikkene med avstand', () => /^\d+ m$/.test(skjerm().map((n) => n.tekst).find((t) => /^\d+ m$|km$/.test(t)) ?? ''), 60);
await til('har KIWI øverst', () => skjerm().map((n) => n.tekst).find((t) => /^(KIWI|Norli|SPAR|MENY|Joker|Mester Grønn)$/.test(t)) === 'KIWI');
bilde('2-naer-deg');

åpne('mine');
trykk(await til('viser varselbryteren', finn(/^Varsle meg ved butikker$/, 'Switch')));
await vent(3000);
bilde('3-varsler');

const { posisjoner } = JSON.parse(readFileSync('data/posisjoner.json', 'utf8'));
const avstand = ([bredde, lengde]) => Math.hypot(bredde - VED_KIWI[0], (lengde - VED_KIWI[1]) / 2);
const nærmeste = (id) => posisjoner[id].reduce((a, b) => (avstand(a) < avstand(b) ? a : b));
const logg = () => {
  console.log(skall('logcat', '-d').split('\n').filter((l) => /geofenc|TaskService|TaskManager|ReactNativeJS/i.test(l)).slice(-40).join('\n'));
  console.log(skall('dumpsys', 'location').split('\n').filter((l) => /last location|rabatt|ProviderRequest/i.test(l)).slice(0, 30).join('\n'));
};

const spar = nærmeste('spar');
try {
  await til('varsler ved SPAR mens appen er åpen', () => (gåTil(spar), varsler().some((v) => v.includes('SPAR'))), 120);
} catch (feil) {
  logg();
  console.log(feil.message);
}
skall('input', 'keyevent', 'HOME');
const kiwi = nærmeste('kiwi');
await til('varsler ved KIWI med appen i bakgrunnen', () => (gåTil(kiwi), varsler().some((v) => v.includes('KIWI'))), 240).finally(logg);
console.log(varsler());
skall('cmd', 'statusbar', 'expand-notifications');
await vent(1500);
bilde('4-varsel');
