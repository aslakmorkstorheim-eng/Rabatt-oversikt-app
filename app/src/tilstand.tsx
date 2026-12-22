import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { hentData, lesLagretData } from './data';
import { lagreMine, lagrePosisjonPå, lagreVurderingPå, lesMine, lesPosisjonPå, lesVurderingPå } from './lager';
import { mineProgrammer } from './logikk/kort';
import { avstandMeter } from './logikk/naerhet';
import { lagVurderinger, type Vurdering } from './logikk/vurdering';
import { følgPosisjon } from './posisjon';
import type { Data, Punkt } from './typer';
import { oppdaterOvervåking } from './varsler';

/** Rabattene endres én gang i døgnet, så det holder å se etter nye en gang i blant. */
const HENT_IGJEN_MS = 30 * 60_000;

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
  /** Kort-id → vurderingen av rabattene. Tom når brukeren har slått den av. */
  vurderinger: ReadonlyMap<string, Vurdering>;
  vurderingPå: boolean;
  slåVurdering: (på: boolean) => void;
};

/** For seg selv, så bare det som viser avstander tegnes på nytt når brukeren flytter seg. */
type Posisjon = {
  her: Punkt | null;
  posisjonsstatus: Posisjonsstatus;
  slåPåPosisjon: () => Promise<void>;
};

const Kontekst = createContext<Tilstand | null>(null);
const Posisjonskontekst = createContext<Posisjon | null>(null);

export function useTilstand(): Tilstand {
  const tilstand = useContext(Kontekst);
  if (!tilstand) throw new Error('useTilstand må brukes innenfor Tilstandsgiver');
  return tilstand;
}

export function usePosisjon(): Posisjon {
  const posisjon = useContext(Posisjonskontekst);
  if (!posisjon) throw new Error('usePosisjon må brukes innenfor Tilstandsgiver');
  return posisjon;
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
  const [vurderingPå, settVurderingPå] = useState(true);
  const vurderinger = useMemo(() => (data && klar && vurderingPå ? lagVurderinger(data) : new Map()), [data, klar, vurderingPå]);
  const [her, settHer] = useState<Punkt | null>(null);
  const [posisjonsstatus, settPosisjonsstatus] = useState<Posisjonsstatus>('ukjent');

  const sisteData = useRef<Data | null>(null);
  const sistHentet = useRef(0);
  const lest = useRef(false);

  const pågår = useRef<Promise<void> | null>(null);
  const oppdater = useCallback(() => {
    pågår.current ??= (async () => {
      settHenter(true);
      try {
        sisteData.current = await hentData(sisteData.current);
        sistHentet.current = Date.now();
        settData(sisteData.current);
        settHentingFeilet(false);
      } catch (feil) {
        console.warn('Henting feilet:', feil);
        settHentingFeilet(true);
      } finally {
        pågår.current = null;
        settHenter(false);
      }
    })();
    return pågår.current;
  }, []);

  const slåPåPosisjon = useCallback(async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    settPosisjonsstatus(granted ? 'på' : 'nektet');
    if (Platform.OS === 'web') await lagrePosisjonPå(granted);
  }, []);

  useEffect(() => {
    void (async () => {
      const [lagret, ider, vurdering] = await Promise.all([lesLagretData(), lesMine(), lesVurderingPå()]);
      lest.current = true;
      sisteData.current ??= lagret;
      settData(sisteData.current);
      sisteValgte.current = new Set(ider);
      settValgte(sisteValgte.current);
      settVurderingPå(vurdering);
      settKlar(true);
      await oppdater();
    })();
    void (async () => {
      const tillatelse = await Location.getForegroundPermissionsAsync();
      if (tillatelse.granted) settPosisjonsstatus('på');
      else if (!tillatelse.canAskAgain) settPosisjonsstatus('nektet');
      // Safari svarer alltid at tillatelsen ikke er gitt. Da må det spørres på nytt.
      else if (Platform.OS === 'web' && (await lesPosisjonPå())) await slåPåPosisjon();
    })();
    // Appen kan ligge åpen i dagevis. Se etter nye rabatter når brukeren kommer tilbake til den.
    const lytter = AppState.addEventListener('change', (status) => {
      // Android melder fra også ved oppstart. Da er ikke de lagrede rabattene lest ennå, og alt ville blitt lastet ned.
      if (status === 'active' && lest.current && Date.now() - sistHentet.current > HENT_IGJEN_MS) void oppdater();
    });
    return () => lytter.remove();
  }, [oppdater, slåPåPosisjon]);

  // Uten lagrede rabatter er appen tom. Prøv igjen til telefonen får nett.
  useEffect(() => {
    if (data || henter || !hentingFeilet) return;
    const klokke = setTimeout(() => void oppdater(), 5000);
    return () => clearTimeout(klokke);
  }, [data, henter, hentingFeilet, oppdater]);

  useEffect(() => {
    if (posisjonsstatus !== 'på') return;
    let stopp: (() => void) | null = null;
    let avsluttet = false;
    følgPosisjon((punkt) => {
      if (!avsluttet) settHer(punkt);
    }).then(
      (stoppFølging) => {
        if (avsluttet) stoppFølging();
        else stopp = stoppFølging;
      },
      // Posisjon er slått av på telefonen. Listen vises da uten avstander.
      () => {},
    );
    return () => {
      avsluttet = true;
      stopp?.();
    };
  }, [posisjonsstatus]);

  const sistOvervåket = useRef<{ her: Punkt; valgte: ReadonlySet<string>; data: Data } | null>(null);
  useEffect(() => {
    if (!her || !data || !klar) return;
    const sist = sistOvervåket.current;
    if (sist && sist.valgte === valgte && sist.data === data && avstandMeter(sist.her, her) < 200) return;
    sistOvervåket.current = { her, valgte, data };
    // Feiler dette, beholder telefonen områdene den alt overvåker.
    oppdaterOvervåking(her, valgte, data).catch(() => {});
  }, [her, valgte, data, klar]);

  const velg = useCallback((kortId: string, valgt: boolean) => {
    const nye = new Set(sisteValgte.current);
    if (valgt) nye.add(kortId);
    else nye.delete(kortId);
    sisteValgte.current = nye;
    settValgte(nye);
    void lagreMine([...nye]);
  }, []);

  const slåVurdering = useCallback((på: boolean) => {
    settVurderingPå(på);
    void lagreVurderingPå(på);
  }, []);

  const verdi = useMemo(
    () => ({ data, hentingFeilet, henter, oppdater, valgte, mine, klar, velg, vurderinger, vurderingPå, slåVurdering }),
    [data, hentingFeilet, henter, oppdater, valgte, mine, klar, velg, vurderinger, vurderingPå, slåVurdering],
  );
  const posisjon = useMemo(() => ({ her, posisjonsstatus, slåPåPosisjon }), [her, posisjonsstatus, slåPåPosisjon]);
  return (
    <Kontekst.Provider value={verdi}>
      <Posisjonskontekst.Provider value={posisjon}>{children}</Posisjonskontekst.Provider>
    </Kontekst.Provider>
  );
}
