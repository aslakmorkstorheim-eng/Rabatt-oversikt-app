import type { Kort, Korttype } from '../typer';

/** Programmene kortene gir rabatter fra. Flere kort kan dele program: alle LO-forbund gir LOfavør. */
export function mineProgrammer(kort: Kort[], valgte: ReadonlySet<string>): Set<string> {
  return new Set(kort.filter((k) => valgte.has(k.id)).flatMap((k) => k.programmer));
}

/** Så mange kort vises per type før brukeren ber om alle. */
export const VIS_FØRST = 8;

export type Korttreff = { kort: Kort[]; skjult: number };

/**
 * Kortene av én type. Listen kommer med de vanligste først, og kortes ned når den er lang. Det brukeren
 * alt har valgt, vises alltid. Et søk leter i hele listen.
 */
export function finnKort(
  alle: Kort[],
  type: Korttype,
  valgte: ReadonlySet<string>,
  { søk = '', visAlle = false }: { søk?: string; visAlle?: boolean } = {},
): Korttreff {
  const avTypen = alle.filter((k) => k.type === type);
  const ord = søk.trim().toLowerCase();
  if (ord) {
    return { kort: avTypen.filter((k) => [k.navn, ...k.alias].some((t) => t.toLowerCase().includes(ord))), skjult: 0 };
  }
  // Skjuler ikke én enkelt rad: knappen for å vise den ville tatt like mye plass.
  if (visAlle || avTypen.length <= VIS_FØRST + 1) return { kort: avTypen, skjult: 0 };
  const kort = avTypen.filter((k, i) => i < VIS_FØRST || valgte.has(k.id));
  return { kort, skjult: avTypen.length - kort.length };
}
