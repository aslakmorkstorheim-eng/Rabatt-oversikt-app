import { z } from 'zod';

// Formatet på filene i data/. Appen har de samme typene i app/src/typer.ts.

export const Program = z.object({
  id: z.string(),
  navn: z.string(),
  type: z.enum(['fagforening', 'kredittkort', 'medlemskap', 'kundeklubb']),
  url: z.url(),
});
export type Program = z.infer<typeof Program>;

export const Verdi = z.object({
  enhet: z.enum(['prosent', 'kroner', 'øre/liter', 'øre/kWh']),
  tall: z.number().positive(),
  /** Sant når kilden sier «opptil», eller oppgir flere satser. */
  opptil: z.boolean(),
  /** Sant når verdien gis som bonus til senere kjøp, ikke som avslag i prisen. */
  bonus: z.boolean(),
});
export type Verdi = z.infer<typeof Verdi>;

/** Det en kilde leverer, før historikk og butikkobling er lagt på. */
export type RåRabatt = {
  url: string;
  tittel: string;
  beskrivelse: string;
  verdi: Verdi | null;
};

export const Rabatt = z.object({
  id: z.string(),
  programId: z.string(),
  /** Null når rabatten ikke gjelder en kjede vi har posisjoner for. */
  butikkId: z.string().nullable(),
  tittel: z.string().min(1),
  beskrivelse: z.string(),
  verdi: Verdi.nullable(),
  url: z.url(),
  førstSett: z.iso.date(),
  sistEndret: z.iso.date(),
});
export type Rabatt = z.infer<typeof Rabatt>;

export const Endring = z.object({
  dato: z.iso.date(),
  type: z.enum(['ny', 'endret', 'fjernet']),
  rabattId: z.string(),
  programId: z.string(),
  tittel: z.string(),
  før: z.string().nullable(),
  etter: z.string().nullable(),
});
export type Endring = z.infer<typeof Endring>;

export const KildeStatus = z.object({
  programId: z.string(),
  /** Siste gang kilden ble hentet uten feil. */
  sistHentet: z.iso.datetime().nullable(),
  feil: z.string().nullable(),
});
export type KildeStatus = z.infer<typeof KildeStatus>;

export const Rabattfil = z.object({
  oppdatert: z.iso.datetime(),
  programmer: z.array(Program),
  kilder: z.array(KildeStatus),
  rabatter: z.array(Rabatt),
  endringer: z.array(Endring),
});
export type Rabattfil = z.infer<typeof Rabattfil>;

export const Butikk = z.object({
  id: z.string(),
  navn: z.string(),
  /** Andre skrivemåter som brukes når rabatter kobles til butikken. */
  alias: z.array(z.string()).default([]),
  /** Ord som viser at et sted med samme navn er noe annet. Brukes bare for posisjoner. */
  ikke: z.array(z.string()).default([]),
  /** Punkter for steder som mangler i kartdataene. */
  fast: z.array(z.tuple([z.number(), z.number()])).default([]),
});
export type Butikk = z.infer<typeof Butikk>;
