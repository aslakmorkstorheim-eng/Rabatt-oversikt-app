import { expect, test } from 'vitest';
import { Utilgjengelig } from '../src/nett.ts';
import { finnLenker, lesFordel, samle } from '../src/samle.ts';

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
