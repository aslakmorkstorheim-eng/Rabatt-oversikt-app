import { z } from 'zod';

// Formatet på filene i data/. Appen har de samme typene i app/src/typer.ts.

/** En samling rabatter som hentes fra ett sted. */
export const Program = z.object({
  id: z.string(),
  navn: z.string(),
  url: z.url(),
});
export type Program = z.infer<typeof Program>;

/** Det brukeren velger i appen. Medlemmer av Fagforbundet får for eksempel rabattene i LOfavør. */
export const Kort = z.object({
  id: z.string(),
  navn: z.string(),
  type: z.enum(['fagforening', 'kredittkort', 'medlemskap', 'forsikring']),
  programmer: z.array(z.string()).min(1),
  /** Forkortelser og tidligere navn som det går an å søke på. */
  alias: z.array(z.string()).default([]),
  /** Overskriften valget står under i appen. Uten den brukes typen. */
  gruppe: z.string().optional(),
});
export type Kort = z.infer<typeof Kort>;

/** En overskrift på «Mine fordeler». Ligger i datafilen, så nye grupper vises uten at appen må oppdateres. */
export const Gruppe = z.object({ id: z.string(), navn: z.string() });
export type Gruppe = z.infer<typeof Gruppe>;

/** Hva en rabatt gjelder, som «Klær og sko». Ligger i datafilen av samme grunn som gruppene. */
export const Kategori = z.object({ id: z.string(), navn: z.string() });
export type Kategori = z.infer<typeof Kategori>;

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
  /** Medlemsprisen eller tilbudet når kilden ikke oppgir hvor stor rabatten er: «Fra 415 kr», «2 for 1». */
  pris: string | null;
  /** Settes når kilden er lagt inn med butikker. Ellers finnes de ut fra teksten. */
  butikker?: string[];
};

export const Rabatt = z.object({
  id: z.string(),
  programId: z.string(),
  /** Id-ene til butikkene rabatten gjelder i. Tom når den ikke gjelder en kjede vi har posisjoner for. */
  butikker: z.array(z.string()),
  tittel: z.string().min(1),
  beskrivelse: z.string(),
  verdi: Verdi.nullable(),
  /** Mangler på rabatter som ble hentet før feltet kom. */
  pris: z.string().nullish(),
  /** Mangler på rabatter fra før kategoriene kom. */
  kategori: z.string().optional(),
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
  /** Mangler i filer fra før gruppene kom. */
  grupper: z.array(Gruppe).default([]),
  kategorier: z.array(Kategori).default([]),
  kort: z.array(Kort),
  programmer: z.array(Program),
  kilder: z.array(KildeStatus),
  rabatter: z.array(Rabatt),
  endringer: z.array(Endring),
});
export type Rabattfil = z.infer<typeof Rabattfil>;

export const Butikk = z.object({
  id: z.string(),
  navn: z.string(),
  /** Kategorien til rabattene i butikken. */
  kategori: z.string().optional(),
  /** Andre skrivemåter som brukes når rabatter kobles til butikken. */
  alias: z.array(z.string()).default([]),
  /** Sant når navnet også er et vanlig ord, som «Spar». Da kobles bare rabatter som er lagt inn med butikk. */
  vanligOrd: z.boolean().default(false),
  /** Ord som viser at et sted med samme navn er noe annet. Brukes bare for posisjoner. */
  ikke: z.array(z.string()).default([]),
  /** Punkter for steder som mangler i kartdataene. */
  fast: z.array(z.tuple([z.number(), z.number()])).default([]),
});
export type Butikk = z.infer<typeof Butikk>;
