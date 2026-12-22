import { z } from 'zod';
import { datafil, lesFil, skrivFil } from './filer.ts';
import { kilder } from './kilder.ts';
import { grupper, kort } from './kort.ts';
import { lagHenter } from './nett.ts';
import { samle } from './samle.ts';
import { sammenstill, type Kilderesultat } from './sammenstill.ts';
import { Butikk, Rabattfil } from './typer.ts';

const sti = datafil('rabatter.json');
const butikker = (await lesFil(datafil('butikker.json'), z.array(Butikk))) ?? [];
const forrige = await lesFil(sti, Rabattfil);
const hent = lagHenter();

const resultater = await Promise.all(
  kilder.map(async (kilde): Promise<Kilderesultat> => {
    try {
      const rabatter = await samle(kilde, hent);
      return { program: kilde.program, ok: true, rabatter, butikker: 'butikker' in kilde ? kilde.butikker : undefined };
    } catch (feil) {
      return { program: kilde.program, ok: false, feil: feil instanceof Error ? feil.message : String(feil) };
    }
  }),
);

const fil = Rabattfil.parse(sammenstill(forrige, resultater, butikker, { grupper, kort }, new Date()));
await skrivFil(sti, fil);

for (const { programId, feil } of fil.kilder) {
  const antall = fil.rabatter.filter((r) => r.programId === programId).length;
  // «::warning::» gjør at GitHub Actions viser advarselen øverst i kjøringen.
  console.log(feil ? `::warning::${programId}: ${feil} (beholder ${antall} fra før)` : `${programId}: ${antall} rabatter`);
}
if (fil.kilder.every((k) => k.feil)) {
  console.error('Ingen kilder kunne hentes.');
  process.exitCode = 1;
}
