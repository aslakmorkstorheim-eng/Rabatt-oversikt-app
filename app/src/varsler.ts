import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { hentData, lesLagretData } from './data';
import { lagreVarslet, lagreVarslerPå, lesMine, lesVarslerPå, lesVarslet } from './lager';
import { mineProgrammer } from './logikk/kort';
import { butikkerInnen, mineButikker } from './logikk/naerhet';
import { FLYTTET, RADIUS_M, velgOmråder } from './logikk/regioner';
import { listeOpp } from './logikk/visning';
import type { Data, Punkt } from './typer';

const OPPGAVE = 'butikker-i-naerheten';
const KANAL = 'naerhet';
const TIME = 3_600_000;
/** Samme butikk varsles høyst én gang i døgnet. */
const PAUSE_PER_BUTIKK = 24 * TIME;

export const kanVarsle = Platform.OS === 'ios' || Platform.OS === 'android';

const punktFra = ({ coords }: Location.LocationObject): Punkt => [coords.latitude, coords.longitude];

/** Lagrede data, fornyet når de er over et døgn gamle. */
async function ferskeData(): Promise<Data | null> {
  const lagret = await lesLagretData();
  if (lagret && Date.now() - Date.parse(lagret.rabatter.oppdatert) < 24 * TIME) return lagret;
  return hentData(lagret).catch(() => lagret);
}

async function overvåk(her: Punkt, valgte: ReadonlySet<string>, data: Data): Promise<void> {
  const områder = velgOmråder(her, mineButikker(data, mineProgrammer(data.rabatter.kort, valgte)));
  if (områder.length === 0) return stopp();
  await Location.startGeofencingAsync(
    OPPGAVE,
    områder.map(({ id, punkt, radius }) => ({
      identifier: id,
      latitude: punkt[0],
      longitude: punkt[1],
      radius,
      notifyOnEnter: id !== FLYTTET,
      notifyOnExit: id === FLYTTET,
    })),
  );
}

async function varsleVed(punkt: Punkt): Promise<void> {
  const data = await lesLagretData();
  if (!data) return;
  const nå = Date.now();
  const varslet = await lesVarslet();
  const mine = mineProgrammer(data.rabatter.kort, new Set(await lesMine()));
  const nye = butikkerInnen(punkt, mineButikker(data, mine), RADIUS_M).filter(
    (id) => nå - (varslet[id] ?? 0) > PAUSE_PER_BUTIKK,
  );
  if (nye.length === 0) return;

  const navn = nye.map((id) => data.butikker.find((b) => b.id === id)?.navn ?? id);
  const programmer = data.rabatter.programmer
    .filter((p) => data.rabatter.rabatter.some((r) => r.programId === p.id && mine.has(p.id) && r.butikker.some((id) => nye.includes(id))))
    .map((p) => p.navn);

  // Lagres først: to områder kan utløses samtidig og ville ellers gitt to like varsler.
  await lagreVarslet({ ...varslet, ...Object.fromEntries(nye.map((id) => [id, nå])) });
  await Notifications.scheduleNotificationAsync({
    content: { title: `Du har rabatt hos ${listeOpp(navn)}`, body: `Gjennom ${listeOpp(programmer)}` },
    trigger: Platform.OS === 'android' ? { channelId: KANAL } : null,
  });
}

// Må registreres når modulen lastes: systemet kan starte appen i bakgrunnen uten skjermbilder.
if (kanVarsle) {
  TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(
    OPPGAVE,
    async ({ data, error }) => {
      if (error || !(await lesVarslerPå())) return;
      const { eventType, region } = data;
      if (region.identifier === FLYTTET) {
        if (eventType !== Location.GeofencingEventType.Exit) return;
        const posisjon = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const rabatter = await ferskeData();
        if (rabatter) await overvåk(punktFra(posisjon), new Set(await lesMine()), rabatter);
      } else if (eventType === Location.GeofencingEventType.Enter) {
        await varsleVed([region.latitude, region.longitude]);
      }
    },
  );
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function stopp(): Promise<void> {
  if (await Location.hasStartedGeofencingAsync(OPPGAVE)) await Location.stopGeofencingAsync(OPPGAVE);
}

/** Slår på varsler. Returnerer en forklaring når brukeren mangler en tillatelse. */
export async function slåPåVarsler(her: Punkt, valgte: ReadonlySet<string>, data: Data): Promise<string | null> {
  if (Platform.OS === 'android') {
    // Android 13 viser ikke spørsmålet om varsler før appen har en varselkanal.
    await Notifications.setNotificationChannelAsync(KANAL, {
      name: 'Butikker i nærheten',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  if (!(await Notifications.requestPermissionsAsync()).granted) {
    return 'Gi appen lov til å sende varsler i innstillingene på telefonen.';
  }
  if (!(await Location.requestBackgroundPermissionsAsync()).granted) {
    return 'Velg «Alltid» for posisjon i innstillingene på telefonen. Ellers kan ikke appen varsle når den er lukket.';
  }
  await lagreVarslerPå(true);
  await overvåk(her, valgte, data);
  return null;
}

export async function slåAvVarsler(): Promise<void> {
  await lagreVarslerPå(false);
  await stopp();
}

/** Velger områder på nytt når brukeren har flyttet seg eller endret medlemskapene sine. */
export async function oppdaterOvervåking(her: Punkt, valgte: ReadonlySet<string>, data: Data): Promise<void> {
  if (!kanVarsle || !(await lesVarslerPå())) return;
  if (!(await Location.getBackgroundPermissionsAsync()).granted) return;
  await overvåk(her, valgte, data);
}
