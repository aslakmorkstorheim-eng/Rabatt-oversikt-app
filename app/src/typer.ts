// Formatet på filene i data/. Kilden er innhenting/src/typer.ts; hold de to like.

/** En samling rabatter som hentes fra ett sted. */
export type Program = { id: string; navn: string; url: string };

export type Korttype = 'fagforening' | 'kredittkort' | 'medlemskap' | 'forsikring';
/** Det brukeren velger. Medlemmer av Fagforbundet får for eksempel rabattene i LOfavør. */
export type Kort = {
  id: string;
  navn: string;
  type: Korttype;
  programmer: string[];
  alias: string[];
  /** Overskriften valget står under på «Mine fordeler». Uten den brukes typen. */
  gruppe?: string;
};
/** En overskrift på «Mine fordeler». Ligger i datafilen, så nye grupper vises uten at appen må oppdateres. */
export type Gruppe = { id: string; navn: string };

/** Hva en rabatt gjelder, som «Klær og sko». Ligger i datafilen av samme grunn som gruppene. */
export type Kategori = { id: string; navn: string };

export type Verdi = {
  enhet: 'prosent' | 'kroner' | 'øre/liter' | 'øre/kWh';
  tall: number;
  opptil: boolean;
  /** Sant når verdien gis som bonus til senere kjøp, ikke som avslag i prisen. */
  bonus: boolean;
};

export type Rabatt = {
  id: string;
  programId: string;
  /** Butikkene rabatten gjelder i. Tom når den ikke hører til et sted. */
  butikker: string[];
  tittel: string;
  beskrivelse: string;
  verdi: Verdi | null;
  /** Medlemsprisen eller tilbudet når kilden ikke oppgir hvor stor rabatten er: «Fra 415 kr», «2 for 1». */
  pris?: string | null;
  /** Id-en til en kategori. Mangler i data som ble lagret på telefonen før kategoriene kom. */
  kategori?: string;
  url: string;
  førstSett: string;
  sistEndret: string;
};

export type Endring = {
  dato: string;
  type: 'ny' | 'endret' | 'fjernet';
  rabattId: string;
  programId: string;
  tittel: string;
  før: string | null;
  etter: string | null;
};

export type Rabattfil = {
  oppdatert: string;
  /** Mangler i data som ble lagret på telefonen før gruppene kom. */
  grupper?: Gruppe[];
  kategorier?: Kategori[];
  kort: Kort[];
  programmer: Program[];
  kilder: { programId: string; sistHentet: string | null; feil: string | null }[];
  rabatter: Rabatt[];
  endringer: Endring[];
};

export type Butikk = { id: string; navn: string; kategori?: string };
export type Punkt = [bredde: number, lengde: number];
export type Posisjoner = Record<string, Punkt[]>;

export type Data = {
  rabatter: Rabattfil;
  butikker: Butikk[];
  posisjoner: Posisjoner;
  /** Versjonen av hver fil, slik tjeneren oppgir den. Er den uendret, trengs ikke filen å lastes ned igjen. */
  versjoner?: Partial<Record<Datafil, string>>;
};
export type Datafil = 'rabatter' | 'butikker' | 'posisjoner';
