// Gjør en eksport fra «expo export» om til en oppdatering som installerte apper henter selv.
// Alle filene ligger flatt, siden de legges ut som vedlegg til en utgivelse på GitHub.
// Kjøres fra app: node skript/lag-oppdatering.mjs <eksport> <ut> <kjøretidsversjon> [dato]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const [eksport, ut, runtimeVersion, dato] = process.argv.slice(2);
if (!runtimeVersion) throw new Error('Mangler kjøretidsversjonen til appen.');

const { bundle, assets } = JSON.parse(readFileSync(join(eksport, 'metadata.json'), 'utf8')).fileMetadata.android;
const expoClient = JSON.parse(execFileSync('npx', ['expo', 'config', '--json', '--type', 'public'], { encoding: 'utf8' }));

mkdirSync(ut, { recursive: true });
const fil = (sti, navn) => {
  copyFileSync(join(eksport, sti), join(ut, navn));
  return { url: navn, hash: createHash('sha256').update(readFileSync(join(eksport, sti))).digest('base64url') };
};

const innhold = {
  runtimeVersion,
  launchAsset: { ...fil(bundle, basename(bundle)), key: basename(bundle, '.hbc'), contentType: 'application/javascript', fileExtension: '.bundle' },
  assets: assets.map(({ path, ext }) => ({
    ...fil(path, `${basename(path)}.${ext}`),
    key: basename(path),
    contentType: ext === 'xml' ? 'application/xml' : `image/${ext}`,
    fileExtension: `.${ext}`,
  })),
  metadata: {},
  extra: { expoClient },
};
// Samme innhold gir samme id, så telefonen ikke henter det samme to ganger.
const id = createHash('sha256').update(JSON.stringify(innhold)).digest('hex');
writeFileSync(
  join(ut, 'android.json'),
  JSON.stringify({
    id: id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/, '$1-$2-$3-$4-$5'),
    createdAt: (dato ? new Date(dato) : new Date()).toISOString(),
    ...innhold,
  }),
);
console.log(`Oppdatering ${id.slice(0, 8)} med ${assets.length + 1} filer`);
