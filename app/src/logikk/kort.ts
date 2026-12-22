import type { Gruppe, Kort, Rabattfil } from '../typer';
import { visDato } from './visning';

const UTEN_GRUPPER: Gruppe[] = [
  { id: 'fagforening', navn: 'Fagforeninger' },
  { id: 'medlemskap', navn: 'Foreninger og medlemskap' },
  { id: 'forsikring', navn: 'Forsikring' },
  { id: 'kredittkort', navn: 'Kredittkort' },
];

const gruppen = (k: Kort) => k.gruppe ?? k.type;

/**
 * Overskriftene på «Mine fordeler». Et valg som ikke passer under noen av dem, får sin egen til slutt, så ingen valg
 * blir borte hvis dataene er nyere enn appen.
 */
export function finnGrupper(kort: Kort[], grupper: Gruppe[] | undefined): Gruppe[] {
  const alle = grupper?.length ? grupper : UTEN_GRUPPER;
  const kjente = new Set(alle.map((g) => g.id));
  const ukjente = new Set(kort.map(gruppen).filter((id) => !kjente.has(id)));
  return [...alle, ...[...ukjente].map((id) => ({ id, navn: UTEN_GRUPPER.find((g) => g.id === id)?.navn ?? 'Annet' }))];
}

/** Programmene kortene gir rabatter fra. Flere kort kan dele program: alle LO-forbund gir LOfavør. */
export function mineProgrammer(kort: Kort[], valgte: ReadonlySet<string>): Set<string> {
  return new Set(kort.filter((k) => valgte.has(k.id)).flatMap((k) => k.programmer));
}

/** Forteller hvor mange rabatter et valg gir, og om noen av dem ikke er ferske. */
export function lagStatus({ rabatter, kilder }: Pick<Rabattfil, 'rabatter' | 'kilder'>): (kort: Kort) => string {
  const antallFra = new Map<string, number>();
  for (const { programId } of rabatter) antallFra.set(programId, (antallFra.get(programId) ?? 0) + 1);
  return ({ programmer }) => {
    const antall = programmer.reduce((sum, id) => sum + (antallFra.get(id) ?? 0), 0);
    const feilet = kilder.filter((k) => k.feil && programmer.includes(k.programId));
    if (feilet.length === 0) return antall === 1 ? '1 rabatt' : `${antall} rabatter`;
    const sist = feilet.map((k) => k.sistHentet).sort()[0];
    if (antall === 0 || !sist) return antall === 0 ? 'Rabattene er ikke hentet ennå' : `${antall} rabatter, noen mangler`;
    return `${antall} rabatter, sist oppdatert ${visDato(sist)}`;
  };
}

/** Så mange valg vises per gruppe før brukeren ber om alle. */
export const VIS_FØRST = 5;

export type Korttreff = { kort: Kort[]; skjult: number };

/**
 * Valgene i én gruppe. Listen kommer med de vanligste først, og kortes ned når den er lang. Det brukeren
 * alt har valgt, vises alltid. Et søk leter i hele listen.
 */
export function finnKort(
  alle: Kort[],
  gruppe: string,
  valgte: ReadonlySet<string>,
  { søk = '', visAlle = false }: { søk?: string; visAlle?: boolean } = {},
): Korttreff {
  const iGruppen = alle.filter((k) => gruppen(k) === gruppe);
  const ord = søk.trim().toLowerCase();
  if (ord) {
    return { kort: iGruppen.filter((k) => [k.navn, ...k.alias].some((t) => t.toLowerCase().includes(ord))), skjult: 0 };
  }
  // Skjuler ikke én enkelt rad: knappen for å vise den ville tatt like mye plass.
  if (visAlle || iGruppen.length <= VIS_FØRST + 1) return { kort: iGruppen, skjult: 0 };
  const kort = iGruppen.filter((k, i) => i < VIS_FØRST || valgte.has(k.id));
  return { kort, skjult: iGruppen.length - kort.length };
}
