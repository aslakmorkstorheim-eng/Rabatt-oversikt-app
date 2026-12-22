import { createHash } from 'node:crypto';
import { finnKategori, kategorier } from './kategori.ts';
import { finnButikker } from './kobling.ts';
import type { Butikk, Endring, Gruppe, Kort, Program, Rabatt, Rabattfil, RåRabatt } from './typer.ts';
import { visVerdi } from './verdi.ts';

const DAG_MS = 86_400_000;
const BEHOLD_ENDRINGER_DAGER = 90;
/** Er det fortsatt få rabatter etter så mange dager, er de borte på ordentlig, for eksempel fordi julekampanjene er over. */
const TRO_PÅ_FALL_DAGER = 3;

export type Kilderesultat = { program: Program } & (
  | { ok: true; rabatter: RåRabatt[]; butikker?: string[] | undefined }
  | { ok: false; feil: string }
);

export const rabattId = (programId: string, url: string) =>
  `${programId}-${createHash('sha256').update(url).digest('hex').slice(0, 10)}`;

const oppsummer = (r: Pick<Rabatt, 'verdi' | 'pris' | 'beskrivelse'>) => visVerdi(r.verdi) ?? r.pris ?? r.beskrivelse;

/** Regnes ut på nytt hver dag, også for kilder som feilet. En ny kategori er ikke en endring i rabatten. */
export const medKategori = (rabatter: Rabatt[], butikker: Butikk[]): Rabatt[] =>
  rabatter.map((r) => ({
    ...r,
    kategori: finnKategori(r, r.programId, butikker.find((b) => b.id === r.butikker[0])?.kategori),
  }));

/**
 * Slår dagens innhenting sammen med forrige fil. En kilde som feiler, eller som plutselig
 * mangler over halvparten av rabattene, beholder gårsdagens data og merkes med feil. Ellers
 * ville en omlagt nettside sett ut som om alle rabattene var borte. Varer fallet i flere dager, godtas det.
 */
export function sammenstill(
  forrige: Rabattfil | null,
  resultater: Kilderesultat[],
  butikker: Butikk[],
  { grupper, kort }: { grupper: Gruppe[]; kort: Kort[] },
  nå: Date,
): Rabattfil {
  const dato = nå.toISOString().slice(0, 10);
  const rabatter: Rabatt[] = [];
  const nye: Endring[] = [];
  const kilder: Rabattfil['kilder'] = [];

  for (const resultat of resultater) {
    const { program } = resultat;
    const gamle = (forrige?.rabatter ?? []).filter((r) => r.programId === program.id);
    const unike = resultat.ok ? [...new Map(resultat.rabatter.map((r) => [r.url, r])).values()] : [];

    const sistHentet = forrige?.kilder.find((k) => k.programId === program.id)?.sistHentet ?? null;
    const nyligHentet = sistHentet !== null && nå.getTime() - Date.parse(sistHentet) < TRO_PÅ_FALL_DAGER * DAG_MS;

    let feil = resultat.ok ? null : resultat.feil;
    if (!feil && unike.length === 0) feil = 'Fant ingen rabatter';
    if (!feil && nyligHentet && gamle.length >= 4 && unike.length < gamle.length / 2) {
      feil = `Fant bare ${unike.length} rabatter, mot ${gamle.length} sist`;
    }
    if (feil) {
      kilder.push({ programId: program.id, sistHentet, feil });
      rabatter.push(...gamle);
      continue;
    }
    kilder.push({ programId: program.id, sistHentet: nå.toISOString(), feil: null });

    const fellesButikker = (resultat.ok && resultat.butikker) || [];
    const gamlePerId = new Map(gamle.map((r) => [r.id, r]));
    for (const rå of unike) {
      const id = rabattId(program.id, rå.url);
      const gammel = gamlePerId.get(id);
      gamlePerId.delete(id);
      const endret =
        !!gammel &&
        (gammel.beskrivelse !== rå.beskrivelse ||
          // Uten feltet ble rabatten hentet før vi leste priser. Da er ikke prisen en endring.
          (gammel.pris !== undefined && gammel.pris !== rå.pris) ||
          JSON.stringify(gammel.verdi) !== JSON.stringify(rå.verdi));
      const nevnt = finnButikker(rå, butikker);
      const rabatt: Rabatt = {
        id,
        programId: program.id,
        ...rå,
        butikker: rå.butikker ?? (nevnt.length > 0 ? nevnt : fellesButikker),
        førstSett: gammel?.førstSett ?? dato,
        sistEndret: gammel && !endret ? gammel.sistEndret : dato,
      };
      rabatter.push(rabatt);
      const felles = { dato, rabattId: id, programId: program.id, tittel: rå.tittel };
      if (endret) {
        nye.push({ ...felles, type: 'endret', før: oppsummer(gammel), etter: oppsummer(rabatt) });
      } else if (!gammel && gamle.length > 0) {
        // Første gang en kilde hentes er alt nytt. Det er ikke en endring å melde fra om.
        nye.push({ ...felles, type: 'ny', før: null, etter: oppsummer(rabatt) });
      }
    }
    for (const borte of gamlePerId.values()) {
      nye.push({
        dato,
        type: 'fjernet',
        rabattId: borte.id,
        programId: program.id,
        tittel: borte.tittel,
        før: oppsummer(borte),
        etter: null,
      });
    }
  }

  const grense = new Date(nå.getTime() - BEHOLD_ENDRINGER_DAGER * DAG_MS).toISOString().slice(0, 10);
  return {
    oppdatert: nå.toISOString(),
    grupper,
    kategorier,
    kort,
    programmer: resultater.map((r) => r.program),
    kilder,
    rabatter: medKategori(rabatter, butikker),
    endringer: [...nye, ...(forrige?.endringer ?? []).filter((e) => e.dato >= grense)],
  };
}
