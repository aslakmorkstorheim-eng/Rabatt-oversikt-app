import { expect, test } from 'vitest';
import { datafil, lesFil } from '../src/filer.ts';
import { finnKategori, kategorier } from '../src/kategori.ts';
import { Butikk } from '../src/typer.ts';

const kategori = (tittel: string, beskrivelse = '', url = 'https://eksempel.no/x', programId = 'obos') =>
  finnKategori({ tittel, beskrivelse, url }, programId);

test.each([
  ['Sola Strand Hotel', 'hotell'],
  ['Bjørnfjell Mountain Lodge', 'hotell'],
  ['Drammen Padel', 'trening'],
  ['10% studentrabatt på ekte sushi hos Punk Sushi', 'mat'],
  ['Nidarø Treningssenter', 'trening'],
  ['Hansker fra Mechanix', 'klaer'],
  ['Color Line', 'reise'],
  // Ordet må stå for seg selv: «sport» er ikke «transport», og «spar» er ikke butikken SPAR.
  ['Hasselberg Transport', 'bolig'],
  ['Spar 70% på NordVPN', 'elektronikk'],
  ['Lillestrøm Kultursenter', 'opplevelser'],
  // Det første ordet avgjør, og det lengste når to begynner på samme sted.
  ['Bilforsikring fra Gjensidige', 'bank'],
  ['Fjordkraft Bergen City Marathon 2027', 'sport'],
  ['Fjordkraft strømavtale', 'strom'],
  ['Noe helt annet', 'annet'],
])('%s → %s', (tittel, ventet) => {
  expect(kategori(tittel)).toBe(ventet);
});

test('leser tittelen, så adressen, så teksten, så det som er vanligst i programmet', () => {
  const adresse = 'https://www.studentkortet.no/rabatter/mote/klaer/x';
  expect(kategori('Junkyard', 'Rabatt på hotell', adresse)).toBe('klaer');
  expect(kategori('Junkyard Hotell', '', adresse)).toBe('hotell');
  expect(kategori('Guni', '10% rabatt på alt undertøy')).toBe('klaer');
  expect(kategori('Bendik', 'Spar 100 kr', 'https://eksempel.no/x', 'bergens-tidende')).toBe('opplevelser');
  expect(finnKategori({ tittel: 'Hotell', beskrivelse: '', url: '' }, 'obos', 'bil')).toBe('bil');
});

test('alle butikker har en kategori som finnes', async () => {
  const kjente = kategorier.map((k) => k.id);
  expect(new Set(kjente).size).toBe(kjente.length);
  const butikker = (await lesFil(datafil('butikker.json'), Butikk.array())) ?? [];
  expect(butikker.length).toBeGreaterThan(100);
  expect(butikker.filter((b) => !kjente.includes(b.kategori ?? '')).map((b) => b.navn)).toEqual([]);
});
