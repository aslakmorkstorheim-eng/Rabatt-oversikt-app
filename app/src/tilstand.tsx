import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { hentData, lesLagretData } from './data';
import { lagreMine, lesMine } from './lager';
import { mineProgrammer } from './logikk/kort';
import { avstandMeter } from './logikk/naerhet';
import type { Data, Punkt } from './typer';
import { oppdaterOvervåking } from './varsler';

type Posisjonsstatus = 'ukjent' | 'nektet' | 'på';

type Tilstand = {
  data: Data | null;
  /** Sant når siste forsøk på å hente ferske data feilet. */
  hentingFeilet: boolean;
  henter: boolean;
  oppdater: () => Promise<void>;
  /** Id-ene til kortene brukeren har valgt. */
  valgte: ReadonlySet<string>;
  /** Id-ene til programmene som kortene gir rabatter fra. */
  mine: ReadonlySet<string>;
  /** Falskt til valgene er lest fra telefonen. */
  klar: boolean;
  velg: (kortId: string, valgt: boolean) => void;
  her: Punkt | null;
  posisjonsstatus: Posisjonsstatus;
  slåPåPosisjon: () => Promise<void>;
};

const Kontekst = createContext<Tilstand | null>(null);

export function useTilstand(): Tilstand {
  const tilstand = useContext(Kontekst);
  if (!tilstand) throw new Error('useTilstand må brukes innenfor Tilstandsgiver');
  return tilstand;
}

export function Tilstandsgiver({ children }: { children: ReactNode }) {
  const [data, settData] = useState<Data | null>(null);
  const [hentingFeilet, settHentingFeilet] = useState(false);
  const [henter, settHenter] = useState(true);
  const [valgte, settValgte] = useState<ReadonlySet<string>>(new Set());
  const mine = useMemo(() => mineProgrammer(data?.rabatter.kort ?? [], valgte), [data, valgte]);
  // Peker på siste valg også før neste opptegning, så raske trykk ikke overskriver hverandre.
  const sisteValgte = useRef(valgte);
  const [klar, settKlar] = useState(false);
  const [her, settHer] = useState<Punkt | null>(null);
  const [posisjonsstatus, settPosisjonsstatus] = useState<Posisjonsstatus>('ukjent');

  const oppdater = useCallback(async () => {
    settHenter(true);
    try {
      settData(await hentData());
      settHentingFeilet(false);
    } catch (feil) {
      console.warn('Henting feilet:', feil);
      settHentingFeilet(true);
    } finally {
      settHenter(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const [lagret, ider] = await Promise.all([lesLagretData(), lesMine()]);
      settData((nå) => nå ?? lagret);
      sisteValgte.current = new Set(ider);
      settValgte(sisteValgte.current);
      settKlar(true);
      await oppdater();
    })();
    void Location.getForegroundPermissionsAsync().then((tillatelse) => {
      if (tillatelse.granted) settPosisjonsstatus('på');
      else if (!tillatelse.canAskAgain) settPosisjonsstatus('nektet');
    });
    // Appen kan ligge åpen i dagevis. Hent på nytt når brukeren kommer tilbake til den.
    const lytter = AppState.addEventListener('change', (status) => {
      if (status === 'active') void oppdater();
    });
    return () => lytter.remove();
  }, [oppdater]);

  // Uten lagrede rabatter er appen tom. Prøv igjen til telefonen får nett.
  useEffect(() => {
    if (data || henter || !hentingFeilet) return;
    const klokke = setTimeout(() => void oppdater(), 5000);
    return () => clearTimeout(klokke);
  }, [data, henter, hentingFeilet, oppdater]);

  const slåPåPosisjon = useCallback(async () => {
    const tillatelse = await Location.requestForegroundPermissionsAsync();
    settPosisjonsstatus(tillatelse.granted ? 'på' : 'nektet');
  }, []);

  useEffect(() => {
    if (posisjonsstatus !== 'på') return;
    let abonnement: Location.LocationSubscription | null = null;
    let avsluttet = false;
    const flytt = ({ coords }: Location.LocationObject) => settHer([coords.latitude, coords.longitude]);
    void (async () => {
      try {
        const sist = await Location.getLastKnownPositionAsync();
        if (sist && !avsluttet) flytt(sist);
        const nytt = await Location.watchPositionAsync(
          // Balanced treffer på rundt 100 meter. Det er for grovt til å skille butikker i samme gate.
          { accuracy: Location.Accuracy.High, distanceInterval: 25 },
          flytt,
        );
        if (avsluttet) nytt.remove();
        else abonnement = nytt;
      } catch {
        // Posisjon er slått av på telefonen. Listen vises da uten avstander.
      }
    })();
    return () => {
      avsluttet = true;
      abonnement?.remove();
    };
  }, [posisjonsstatus]);

  const sistOvervåket = useRef<{ her: Punkt; valgte: ReadonlySet<string>; data: Data } | null>(null);
  useEffect(() => {
    if (!her || !data || !klar) return;
    const sist = sistOvervåket.current;
    if (sist && sist.valgte === valgte && sist.data === data && avstandMeter(sist.her, her) < 200) return;
    sistOvervåket.current = { her, valgte, data };
    // Feiler dette, beholder telefonen områdene den alt overvåker.
    oppdaterOvervåking(her, valgte).catch(() => {});
  }, [her, valgte, data, klar]);

  const velg = useCallback((kortId: string, valgt: boolean) => {
    const nye = new Set(sisteValgte.current);
    if (valgt) nye.add(kortId);
    else nye.delete(kortId);
    sisteValgte.current = nye;
    settValgte(nye);
    void lagreMine([...nye]);
  }, []);

  const verdi = useMemo(
    () => ({ data, hentingFeilet, henter, oppdater, valgte, mine, klar, velg, her, posisjonsstatus, slåPåPosisjon }),
    [data, hentingFeilet, henter, oppdater, valgte, mine, klar, velg, her, posisjonsstatus, slåPåPosisjon],
  );
  return <Kontekst.Provider value={verdi}>{children}</Kontekst.Provider>;
}
