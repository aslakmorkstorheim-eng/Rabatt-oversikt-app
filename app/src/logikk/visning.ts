import type { Verdi } from '../typer';

/** Tittelen når den sier mer enn navnet på butikken. «Sport 1 Narvik» gjelder ikke de andre butikkene i kjeden. */
export function visTittel(tittel: string, butikk: string): string | null {
  const resten = tittel.slice(butikk.length);
  return tittel.toLowerCase().startsWith(butikk.toLowerCase()) && /^ [a-zæøå]/i.test(resten) ? tittel : null;
}

export function visAvstand(meter: number): string {
  if (meter < 1000) return `${Math.max(10, Math.round(meter / 10) * 10)} m`;
  const km = meter / 1000;
  return `${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km`;
}

const ENHET = { prosent: ' %', kroner: ' kr', 'øre/liter': ' øre/l', 'øre/kWh': ' øre/kWh' };

export const visVerdi = (verdi: Verdi) =>
  `${verdi.opptil ? 'Opptil ' : ''}${String(verdi.tall).replace('.', ',')}${ENHET[verdi.enhet]}${verdi.bonus ? ' bonus' : ''}`;

export function listeOpp(navn: string[]): string {
  if (navn.length > 3) return `${navn.slice(0, 2).join(', ')} og ${navn.length - 2} til`;
  return navn.length > 1 ? `${navn.slice(0, -1).join(', ')} og ${navn[navn.length - 1]}` : (navn[0] ?? '');
}

const MÅNEDER = ['jan.', 'feb.', 'mars', 'april', 'mai', 'juni', 'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'des.'];
export function visDato(iso: string): string {
  const [, måned, dag] = iso.slice(0, 10).split('-').map(Number);
  return `${dag}. ${MÅNEDER[måned! - 1]}`;
}
