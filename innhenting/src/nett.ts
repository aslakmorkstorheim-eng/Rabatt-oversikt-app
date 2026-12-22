import { erTillatt, lesRobots } from './robots.ts';

const AGENT = 'RabattoversiktBot';
const PAUSE_MS = 1000;

/** Siden finnes ikke, eller robots.txt ber oss la den være. Resten av kilden er like god. */
export class Utilgjengelig extends Error {}

export type Henter = (url: string) => Promise<string>;

const vent = (ms: number) => new Promise((ferdig) => setTimeout(ferdig, ms));

async function hentRå(url: string): Promise<Response> {
  for (let forsøk = 1; ; forsøk++) {
    try {
      const svar = await fetch(url, {
        headers: { 'user-agent': `${AGENT}/1.0`, 'accept-language': 'nb-NO,nb;q=0.9' },
        signal: AbortSignal.timeout(20_000),
      });
      if (svar.status < 500 || forsøk === 3) return svar;
    } catch (feil) {
      if (forsøk === 3) throw feil;
    }
    await vent(forsøk * 2000);
  }
}

/** Lager en henter som følger robots.txt og tar én side om gangen per nettsted. */
export function lagHenter(): Henter {
  const robots = new Map<string, Promise<ReturnType<typeof lesRobots>>>();
  const kø = new Map<string, Promise<unknown>>();

  const robotsFor = (opphav: string) => {
    let regler = robots.get(opphav);
    if (!regler) {
      regler = hentRå(`${opphav}/robots.txt`).then(async (svar) => {
        if (svar.ok) return lesRobots(await svar.text(), AGENT);
        // 4xx betyr at nettstedet ikke har regler. Ved 5xx vet vi det ikke, og lar være.
        if (svar.status < 500) return [];
        throw new Error(`robots.txt svarte ${svar.status}`);
      });
      robots.set(opphav, regler);
    }
    return regler;
  };

  return (url) => {
    const { origin, pathname, search } = new URL(url);
    const oppgave = (kø.get(origin) ?? Promise.resolve())
      .catch(() => {})
      .then(async () => {
        if (!erTillatt(await robotsFor(origin), pathname + search)) {
          throw new Utilgjengelig(`robots.txt tillater ikke ${url}`);
        }
        await vent(PAUSE_MS);
        const svar = await hentRå(url);
        if (svar.status === 404 || svar.status === 410) throw new Utilgjengelig(`${url} finnes ikke`);
        if (svar.redirected && pathname !== '/' && new URL(svar.url).pathname === '/') {
          throw new Utilgjengelig(`${url} sender videre til forsiden`);
        }
        if (!svar.ok) throw new Error(`${url} svarte ${svar.status}`);
        return svar.text();
      });
    kø.set(origin, oppgave);
    return oppgave;
  };
}
