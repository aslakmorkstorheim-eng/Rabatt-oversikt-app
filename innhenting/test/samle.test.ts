import { expect, test } from 'vitest';
import { Utilgjengelig } from '../src/nett.ts';
import { finnLenker, lesFordel, samle, type Kilde } from '../src/samle.ts';

const kilde: Kilde = {
  program: { id: 'test', navn: 'Test', type: 'medlemskap', url: 'https://eksempel.no' },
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
