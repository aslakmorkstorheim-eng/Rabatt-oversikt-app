import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { z } from 'zod';
import { kilder } from '../src/kilder.ts';
import { grupper, kort } from '../src/kort.ts';
import { Butikk } from '../src/typer.ts';

const butikker = z.array(Butikk).parse(JSON.parse(readFileSync(new URL('../../data/butikker.json', import.meta.url), 'utf8')));
const unike = (ider: string[]) => expect(ider).toHaveLength(new Set(ider).size);

test('hvert valg i appen har en kilde, og hver kilde kan velges', () => {
  const valgbare = new Set(kort.flatMap((k) => k.programmer));
  expect([...valgbare].sort()).toEqual(kilder.map((k) => k.program.id).sort());
  unike(kort.map((k) => k.id));
  unike(kilder.map((k) => k.program.id));
  unike(butikker.map((b) => b.id));
});

test('hvert valg hører til en gruppe, og ingen gruppe er tom', () => {
  expect([...new Set(kort.map((k) => k.gruppe ?? k.type))].sort()).toEqual(grupper.map((g) => g.id).sort());
});

test('kildene peker bare på butikker som finnes', () => {
  const oppgitt = kilder.flatMap((k) => ('utdrag' in k ? (k.utdrag ?? []).flatMap((u) => u.butikker) : []));
  oppgitt.push(...kilder.flatMap((k) => ('butikker' in k ? (k.butikker ?? []) : [])));
  const kjente = new Set(butikker.map((b) => b.id));
  expect(oppgitt.filter((id) => !kjente.has(id))).toEqual([]);
});
