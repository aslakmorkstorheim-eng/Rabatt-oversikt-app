import { expect, test } from 'vitest';
import { Utilgjengelig } from '../src/nett.ts';
import { finnLenker, lesAvtaler, lesFordel, lesListe, lesUtdrag, samle } from '../src/samle.ts';

const kilde = {
  program: { id: 'test', navn: 'Test', url: 'https://eksempel.no' },
  start: ['https://eksempel.no/fordeler'],
  lenke: /^\/fordeler\/[^/]+$/,
  utelat: /\/om-kortet$/,
};
const oversikt = `<a href="/fordeler/maling/">Maling</a><a href="/fordeler/maling?utm=x">Maling</a>
  <a href="fordeler/bil">Bil</a><a href="/fordeler/om-kortet">Kort</a><a href="/kontakt">Kontakt</a>
  <a href="https://annet.no/fordeler/maling">Annet</a><a href="http://[">Ødelagt</a>`;
const side = (tittel: string, tekst: string) =>
  `<html><body><nav>90 % rabatt</nav><main><h1>${tittel}</h1><h2>Fordel</h2><p>${tekst}</p></main></body></html>`;

test('finner hver fordel én gang', () => {
  expect(finnLenker(oversikt, kilde.start[0]!, kilde)).toEqual([
    'https://eksempel.no/fordeler/maling',
    'https://eksempel.no/fordeler/bil',
  ]);
});

test('leser nettstedskart', () => {
  const kart = `<?xml version="1.0"?><urlset><url><loc>https://eksempel.no/fordeler/bil</loc></url><url><loc></loc></url></urlset>`;
  expect(finnLenker(kart, 'https://eksempel.no/sitemap.xml', kilde)).toEqual(['https://eksempel.no/fordeler/bil']);
});

test('ser bort fra kort for andre fordeler og sider uten rabatt', () => {
  const kort = 'Få 10 % rabatt.<a href="/fordeler/annet">50 % rabatt</a>';
  expect(lesFordel(side('Maling', kort), 'https://eksempel.no/maling')?.verdi?.tall).toBe(10);
  expect(lesFordel(side('Bladet vårt', 'Kommer seks ganger i året.'), 'https://eksempel.no/bladet')).toBeNull();
});

test('setter navnet foran et slagord', () => {
  const tittel = (t: string, slug: string) => lesFordel(side(t, '20 % rabatt'), `https://eksempel.no/${slug}`)?.tittel;
  expect(tittel('Ekte skiglede!', 'alpina')).toBe('Alpina: Ekte skiglede!');
  expect(tittel('Flügger farve', 'flugger-farve')).toBe('Flügger farve');
  // Adressen er feil, og tittelen sier nok.
  expect(tittel('Rabatt på Thon Hotels', 'interoptik')).toBe('Rabatt på Thon Hotels');
  const mat = side('Trippel bonus på torsdager', 'Få 3 % bonus hos Lerøy Mat.');
  expect(lesFordel(mat, 'https://eksempel.no/leroy-mat')?.tittel).toBe('Lerøy Mat: Trippel bonus på torsdager');
});

test('leser innholdet, men ikke menyen', () => {
  const fordel = lesFordel(side('Maling', 'Som medlem får du 15 % rabatt på all maling i butikk.'), 'https://eksempel.no/maling');
  expect(fordel).toMatchObject({ tittel: 'Maling', verdi: { tall: 15 } });
  expect(fordel?.beskrivelse).toBe('Som medlem får du 15 % rabatt på all maling i butikk.');
});

test('hopper over sider som er borte, men stopper ved andre feil', async () => {
  const hent = (feil: Error) => async (url: string) => {
    if (url.endsWith('/fordeler')) return oversikt;
    if (url.endsWith('/bil')) throw feil;
    return side('Maling', '15 % rabatt');
  };
  await expect(samle(kilde, hent(new Utilgjengelig('404')))).resolves.toHaveLength(1);
  await expect(samle(kilde, hent(new Error('503')))).rejects.toThrow('503');
});

test('følger oversiktssider', async () => {
  const sider: Record<string, string> = {
    '/fordeler': '<a href="/kategori/hus">Hus</a>',
    '/kategori/hus': '<a href="/fordeler/maling">Maling</a><a href="/kategori/hus">Hus</a><a href="/kategori/bil">Bil</a>',
    '/kategori/bil': '<a href="/fordeler/dekk">Dekk</a>',
    '/fordeler/maling': side('Maling', '15 % rabatt'),
    '/fordeler/dekk': side('Dekk', '10 % rabatt'),
  };
  const funnet = await samle({ ...kilde, oversikter: /^\/kategori\// }, async (url) => sider[new URL(url).pathname]!);
  expect(funnet.map((r) => r.tittel)).toEqual(['Maling', 'Dekk']);
});

test('bruker avsnittet på siden når sammendraget er utdatert', () => {
  const html = '<head><meta name="description" content="F&amp;aring; 30 % rabatt"></head><h1>Vindux</h1><p>Medlemmer får minst 40 % rabatt på vinduer og dører.</p>';
  const url = 'https://eksempel.no/vindux';
  expect(lesFordel(html, url)).toMatchObject({ beskrivelse: 'Få 30 % rabatt', verdi: { tall: 30 } });
  expect(lesFordel(html, url, { ingress: /^medlemmer får/i })?.verdi?.tall).toBe(40);
  expect(lesFordel(html, url, { seBortFra: /30 %/ })?.verdi?.tall).toBe(40);
});

test('tar ikke med tall fra andre fordeler nederst på siden', () => {
  const html = side('Bertel O. Steen', 'Medlemmer får rabatt på nye biler</p><h2>Flere fordeler</h2><p>20 % rabatt på leiebil');
  expect(lesFordel(html, 'https://eksempel.no/bertel-o-steen')?.verdi).toBeNull();
});

test('sier fra når rabatten bare gjelder enkelte butikker i kjeden', () => {
  const html = side('XL-BYGG', 'Medlemmer får opptil 30 % rabatt på byggevarer.</p><p>Rabatten gjelder i følgende butikker:</p><p>Lade');
  expect(lesFordel(html, 'https://eksempel.no/xl-bygg')?.beskrivelse).toBe(
    'Medlemmer får opptil 30 % rabatt på byggevarer. Gjelder bare enkelte butikker.',
  );
});

test('leser flere fordeler fra samme side', async () => {
  const html = `<main><h1>Rabatter</h1><p>Alle rabattene dine</p>
    <div class="kort"><h3><a href="/x">H&amp;M</a></h3><p>10 % rabatt på alle klær i butikk</p></div>
    <div class="kort"><h3>Bladet</h3><p>Kommer seks ganger i året</p></div>
    <div class="kort"><h3>Avis bilutleie</h3><p>Lei bil i hele Norge.</p><p>Du får inntil 25 % rabatt på leiebil</p></div>
    <h2>Andre tilbud</h2><p>50 % rabatt</p></main>`;
  const url = 'https://eksempel.no/rabatter';
  const les = (valg: object) => samle({ program: kilde.program, sider: [url], ...valg }, async () => html);
  expect((await les({ område: '.kort' })).map((r) => [r.url, r.tittel, r.verdi?.tall, r.beskrivelse])).toEqual([
    [`${url}#h-m`, 'H&M', 10, '10 % rabatt på alle klær i butikk'],
    [`${url}#avis-bilutleie`, 'Avis bilutleie', 25, 'Du får inntil 25 % rabatt på leiebil'],
  ]);
  expect((await les({ utelat: /^rabatter/i })).map((r) => r.tittel)).toEqual(['H&M', 'Avis bilutleie', 'Andre tilbud']);
});

test('viser medlemsprisen når rabatten ikke er oppgitt', () => {
  const html = side('Badeland', 'Medlemmer får rabatt på billetter.</p><p>OBOS-pris på datofestede billetter: fra 415 kroner per billett.');
  expect(lesFordel(html, 'https://eksempel.no/badeland')).toMatchObject({ verdi: null, pris: 'Fra 415 kr' });
});

test('leser innholdet, ikke menyen, når begge er merket som hovedinnhold', () => {
  const html = '<main><p>Meny</p></main><main><h1>Trening</h1><p>Medlemmer får 15 % rabatt på alle treningssentrene</p></main>';
  expect(lesFordel(html, 'https://eksempel.no/trening')?.verdi?.tall).toBe(15);
});

test('publiseringsdato klistret foran teksten blir ikke en del av rabatten', async () => {
  const html = '<main><h1>Avtaler</h1><h3>Maling</h3><p>16.01.202015 % rabatt på maling</p></main>';
  const [maling] = await samle({ program: kilde.program, sider: ['https://eksempel.no/avtaler'] }, async () => html);
  expect(maling).toMatchObject({ beskrivelse: '15 % rabatt på maling', verdi: { tall: 15 } });
});

test('leser utdrag, og feiler når teksten er borte', async () => {
  const url = 'https://eksempel.no/kort';
  const les = (html: string) =>
    samle(
      { program: kilde.program, utdrag: [{ url, tittel: 'Drivstoff', mønster: /øre i rabatt/, butikker: ['circle-k'] }] },
      async () => html,
    );
  expect(await les('<p>Effektiv rente 25 %</p><p>Du får 40 øre i rabatt/liter hos oss</p>')).toEqual([
    {
      url: `${url}#drivstoff`,
      tittel: 'Drivstoff',
      beskrivelse: 'Du får 40 øre i rabatt/liter hos oss',
      verdi: { enhet: 'øre/liter', tall: 40, opptil: false, bonus: false },
      pris: null,
      butikker: ['circle-k'],
    },
  ]);
  const vilkår = { url, tittel: 'Dekk', mønster: /rabatt på dekk/, butikker: [], gjelder: 'Gjelder deg med bilforsikring.' };
  const [dekk] = await samle({ program: kilde.program, utdrag: [vilkår] }, async () => '<li>10 % rabatt på dekk</li>');
  expect(dekk?.beskrivelse).toBe('10 % rabatt på dekk. Gjelder deg med bilforsikring.');
  const [mat] = await samle(
    { program: kilde.program, utdrag: [{ url, tittel: 'Mat', mønster: /rabatt på mat/, butikker: [] }] },
    async () => '<p>5 % rabatt på mat. Skriv til [email protected] for kode.</p>',
  );
  expect(mat?.beskrivelse).toBe('5 % rabatt på mat.');
  await expect(les('<p>Nytt design</p>')).rejects.toThrow('Drivstoff');
});

test('nye fordeler på siden kommer med, og fjernede forsvinner, uten at kilden endres', async () => {
  const program = { id: 'test', navn: 'Test', url: 'https://eksempel.no' };
  const liste = (...navn: string[]) => async () => `<main>${navn.map((n) => `<h3>${n}</h3><p>10 % rabatt til medlemmer.</p>`).join('')}</main>`;
  const titler = async (...navn: string[]) =>
    (await samle({ program, sider: ['https://eksempel.no/fordeler'] }, liste(...navn))).map((r) => r.tittel);
  expect(await titler('Hotell', 'Leiebil')).toEqual(['Hotell', 'Leiebil']);
  expect(await titler('Leiebil', 'Briller')).toEqual(['Leiebil', 'Briller']);
});

test('leser kort med egen lenke, og holder dato og sats fra hverandre', () => {
  const html = `<main>
    <a class="kort" href="/fordel/show"><small>20. jan</small><small>20 % rabatt</small><h2>🎄 Juleshow</h2><small>20. jan</small><small>20% rabatt</small></a>
    <a class="kort" href="https://annet.no/x"><h2>Museum</h2><p>15 % rabatt på billetter</p></a>
    <a class="kort" href="/nytt"><h2>Alle fordeler</h2><p>Spar penger</p></a></main>`;
  const valg = { område: 'a.kort', overskrift: 'h2', skill: 'a.kort small', lenker: true };
  expect(lesListe(html, 'https://eksempel.no/fordel', valg)).toMatchObject([
    { tittel: 'Juleshow', url: 'https://eksempel.no/fordel/show', verdi: { tall: 20 } },
    // Lenker ut av nettstedet kan være sporing eller skifte, så da brukes siden selv.
    { tittel: 'Museum', url: 'https://eksempel.no/fordel#museum', verdi: { tall: 15 } },
  ]);
});

test('ser bort fra tilfeldige andre fordeler, som ellers ville sett ut som en endring hver dag', () => {
  const html = side('Telt', 'Medlemmer får 20 % rabatt på telt.</p><div class="kort"><p>45 % rabatt på briller hos en annen.</p></div><p>');
  expect(lesFordel(html, 'https://eksempel.no/telt', { fjern: '.kort' })?.verdi).toMatchObject({ tall: 20, opptil: false });
});

test('leser tall og ord som står i hver sin blokk', () => {
  const html = '<main><h1>Byggevarer</h1><div>5 %</div><div>bonus</div><p>Handle hos en av butikkene deres.</p></main>';
  expect(lesFordel(html, 'https://eksempel.no/byggevarer')?.verdi).toMatchObject({ tall: 5, bonus: true });
});

test('bruker ikke sammendrag som er likt på alle sidene', async () => {
  const lenker = ['a', 'b', 'c'].map((x) => `<a href="/fordeler/${x}">${x}</a>`).join('');
  const hent = async (url: string) =>
    url.endsWith('/fordeler')
      ? lenker
      : `<meta name="description" content="Alt du trenger å vite om foreningen, og litt om rabatt."><main><h1>Fordel ${url.at(-1)}</h1><p>Medlemmer får 15 % rabatt på alle varer i butikken.</p></main>`;
  expect((await samle(kilde, hent)).map((r) => r.beskrivelse)).toEqual(Array(3).fill('Medlemmer får 15 % rabatt på alle varer i butikken.'));
});

const avtale = (mer: object) => ({
  contractNo: 1,
  contractType: 'National',
  partnerType: 'Physical',
  name: 'Butikken',
  benefit: '<ul><li>✔ 5 % bonus på alt</li><li>10 % rabatt på maling</li></ul>',
  ...mer,
});

test('leser avtalene til et boligbyggelag', () => {
  const les = (mer: object) => lesAvtaler([avtale(mer)], 'https://eksempel.no/lag', '2026-06-01')[0];
  expect(les({ bonusText: '5 % bonus', discountText: 'Rabatt' })).toEqual({
    url: 'https://eksempel.no/lag#1',
    tittel: 'Butikken',
    beskrivelse: '5 % bonus på alt. 10 % rabatt på maling',
    verdi: { enhet: 'prosent', tall: 10, opptil: true, bonus: false },
    pris: null,
  });
  expect(les({ discountText: '20 %' })?.verdi?.tall).toBe(20);
  expect(les({ contractType: 'Local' })?.beskrivelse).toMatch(/Lokal avtale\.$/);
  expect(les({ partnerType: 'Online' })?.butikker).toEqual([]);
  expect(les({ validTo: '2026-06-01T00:00:00' })).toBeDefined();
  expect(les({ validTo: '2026-05-31T00:00:00' })).toBeUndefined();
});

test('henter avtalene til et boligbyggelag også når siden er tom', async () => {
  const program = { id: 'lag', navn: 'Lag', url: 'https://eksempel.no' };
  const pageProps = { propsInitialBblContracts: { contracts: [avtale({})] } };
  const nesteside = (props: object) => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ buildId: 'v1', props })}</script>`;
  const les = (skall: object, data: object) =>
    samle({ program, boligbyggelag: 'lag' }, async (url) =>
      url.endsWith('/_next/data/v1/lag.json?subdomain=lag') ? JSON.stringify({ pageProps: data }) : nesteside({ pageProps: skall }),
    );
  await expect(les(pageProps, {})).resolves.toHaveLength(1);
  await expect(les({}, pageProps)).resolves.toHaveLength(1);
  await expect(les({}, {})).rejects.toThrow('Fant ikke avtalene');
});

test('tar med lokale avtaler uten sats, og kobler dem ikke til kjeder', () => {
  const html = `<main><article><h3>Intersport Verdal</h3><a href="/intersport">Les mer</a></article>
    <article><h3></h3><a href="/tom">les mer</a></article><article><h3>Bakeriet</h3><p>10 % rabatt på alt av brød</p></article></main>`;
  const valg = { område: 'article', overskrift: 'h3', lenker: true, lokal: 'Lokal avtale.' };
  expect(lesListe(html, 'https://eksempel.no/rabatter', valg)).toMatchObject([
    { tittel: 'Intersport Verdal', beskrivelse: 'Lokal avtale.', verdi: null, butikker: [], url: 'https://eksempel.no/intersport' },
    { tittel: 'Bakeriet', beskrivelse: '10 % rabatt på alt av brød. Lokal avtale.', verdi: { tall: 10 }, butikker: [] },
  ]);
});

test('viser månedsprisen når prosentene i teksten gjelder noe annet', () => {
  const html = '<main><p>Senteret tilbyr ansatte: Pris kr 308,- per mnd og 20 % rabatt på pt-timer.</p></main>';
  const utdrag = { url: 'https://eksempel.no', tittel: 'Senteret', mønster: /^Senteret tilbyr/, butikker: [] };
  expect(lesUtdrag(html, { ...utdrag, månedspris: /Pris kr (\d+),-/ })).toMatchObject({ verdi: null, pris: 'Pris 308 kr/md.' });
  expect(() => lesUtdrag(html, { ...utdrag, månedspris: /fra (\d+) euro/ })).toThrow('Fant ikke prisen');
});
