// Minimal robots.txt-tolk (RFC 9309): lengste treff vinner, Allow vinner ved likhet.

type Regel = { tillat: boolean; mønster: string };

export function lesRobots(tekst: string, agent: string): Regel[] {
  const grupper: { agenter: string[]; regler: Regel[] }[] = [];
  let forrigeVarAgent = false;
  for (const linje of tekst.split(/\r?\n/)) {
    const treff = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(linje.replace(/#.*/, ''));
    if (!treff) continue;
    const felt = treff[1]!.toLowerCase();
    const verdi = treff[2]!;
    if (felt === 'user-agent') {
      if (!forrigeVarAgent) grupper.push({ agenter: [], regler: [] });
      grupper.at(-1)!.agenter.push(verdi.toLowerCase());
      forrigeVarAgent = true;
    } else if (felt === 'allow' || felt === 'disallow') {
      forrigeVarAgent = false;
      if (verdi) grupper.at(-1)?.regler.push({ tillat: felt === 'allow', mønster: verdi });
    }
  }
  const navn = agent.toLowerCase();
  const egne = grupper.filter((g) => g.agenter.includes(navn));
  const valgt = egne.length > 0 ? egne : grupper.filter((g) => g.agenter.includes('*'));
  return valgt.flatMap((g) => g.regler);
}

export function erTillatt(regler: Regel[], sti: string): boolean {
  let best: Regel | null = null;
  for (const regel of regler) {
    const slutt = regel.mønster.endsWith('$');
    const kropp = (slutt ? regel.mønster.slice(0, -1) : regel.mønster)
      .split('*')
      .map((del) => del.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*');
    if (!new RegExp(`^${kropp}${slutt ? '$' : ''}`).test(sti)) continue;
    const lengre = !best || regel.mønster.length > best.mønster.length;
    const likMenTillatt = best?.mønster.length === regel.mønster.length && regel.tillat;
    if (lengre || likMenTillatt) best = regel;
  }
  return best?.tillat ?? true;
}
