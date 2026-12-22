import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { FlatList, Linking, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Butikkort } from './Butikkort';
import { Knapp, Melding, Søkefelt, Velger } from './deler';
import { fordel, type Måte, type Rad } from './logikk/fordeling';
import { grupper } from './logikk/naerhet';
import { useFarger } from './tema';
import { usePosisjon, useTilstand } from './tilstand';
import type { Data } from './typer';

const MÅTER = [
  ['nærmest', 'Nærmest'],
  ['verdi', 'Mest verdi'],
  ['kategori', 'Kategori'],
] as const;

type Props = {
  data: Data;
  /** Programmene listen skal vise rabattene fra. */
  fra: ReadonlySet<string>;
  topp?: ReactNode;
  ingenTreff: string;
  tom: string;
  /** Plass til knappene nederst på telefonen, når siden ikke har faner under seg. */
  bunn?: number;
};

/** Rabattene fra ett eller flere programmer, med søk og valg av rekkefølge. */
export function Rabattliste({ data, fra, topp, ingenTreff, tom, bunn = 0 }: Props) {
  const f = useFarger();
  const { oppdater } = useTilstand();
  const { her, posisjonsstatus, slåPåPosisjon } = usePosisjon();
  // Hjulet vises bare når brukeren selv drar i listen, ikke når appen ser etter nytt av seg selv.
  const [drar, settDrar] = useState(false);
  const [skrevet, settSkrevet] = useState('');
  // Listen får komme etter, så søkefeltet svarer med én gang.
  const søk = useDeferredValue(skrevet);
  const [måte, settMåte] = useState<Måte>('nærmest');
  const [åpne, settÅpne] = useState<ReadonlySet<string>>(new Set());
  const programmer = useMemo(() => new Map(data.rabatter.programmer.map((p) => [p.id, p])), [data]);
  const butikker = useMemo(() => grupper(data, fra, her, søk), [data, fra, her, søk]);
  const rader = useMemo(
    () => fordel(butikker, måte, { kategorier: data.rabatter.kategorier, åpne, søker: søk.trim() !== '' }),
    [butikker, måte, data, åpne, søk],
  );

  const dra = async () => {
    settDrar(true);
    await oppdater();
    settDrar(false);
  };

  const bytt = (nøkkel: string) => {
    const nye = new Set(åpne);
    if (!nye.delete(nøkkel)) nye.add(nøkkel);
    settÅpne(nye);
  };

  const tegn = (rad: Rad) => {
    if (rad.slag === 'butikk') return <Butikkort gruppe={rad.gruppe} programmer={programmer} />;
    if (rad.slag === 'overskrift') {
      return (
        <Text accessibilityRole="header" style={[stil.overskrift, { color: f.tekst }]}>
          {rad.navn}
        </Text>
      );
    }
    if (rad.slag === 'flere') return <Knapp tekst={`Vis ${rad.skjult} til`} onPress={() => bytt(rad.nøkkel)} />;
    return (
      <Pressable
        accessibilityRole="button"
        aria-expanded={rad.åpen}
        onPress={() => bytt(rad.nøkkel)}
        style={({ pressed }) => [
          stil.kategori,
          { backgroundColor: f.flate, borderColor: rad.åpen ? f.aksent : f.strek, opacity: pressed ? 0.6 : 1 },
        ]}
      >
        <Text style={[stil.kategorinavn, { color: f.tekst }]}>{rad.navn}</Text>
        <Text style={[stil.antall, { color: f.dempet }]}>{rad.antall}</Text>
        <Text style={[stil.pil, { color: f.aksent }]}>{rad.åpen ? '▾' : '▸'}</Text>
      </Pressable>
    );
  };

  return (
    <FlatList
      data={rader}
      keyExtractor={(rad) => `${rad.slag}-${rad.nøkkel}`}
      renderItem={({ item }) => tegn(item)}
      // Standard er ti skjermer med kort klare i hver retning. Det er mange kort å tegne hver gang listen endres.
      windowSize={9}
      initialNumToRender={6}
      contentContainerStyle={[stil.innhold, { paddingBottom: 16 + bunn }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={drar} onRefresh={() => void dra()} tintColor={f.aksent} />}
      ListHeaderComponent={
        <View style={stil.topp}>
          {topp}
          <Søkefelt hva="Søk etter butikk eller vare" søk={skrevet} settSøk={settSkrevet} />
          <Velger valg={MÅTER} valgt={måte} velg={settMåte} />
          {måte === 'nærmest' && posisjonsstatus === 'ukjent' && (
            <Melding tittel="Se butikkene nærmest deg først" tekst="Posisjonen brukes bare på telefonen og sendes ikke videre.">
              <Knapp tekst="Bruk posisjonen min" onPress={() => void slåPåPosisjon()} />
            </Melding>
          )}
          {måte === 'nærmest' && posisjonsstatus === 'nektet' && (
            <Melding
              tittel="Posisjon er slått av"
              tekst="Rabattene står i alfabetisk rekkefølge. Slå på posisjon for å se de nærmeste butikkene først."
            >
              {Platform.OS === 'web' ? (
                <Knapp tekst="Prøv igjen" onPress={() => void slåPåPosisjon()} />
              ) : (
                <Knapp tekst="Åpne innstillinger" onPress={() => void Linking.openSettings()} />
              )}
            </Melding>
          )}
        </View>
      }
      ListEmptyComponent={
        søk.trim() ? (
          <Melding tittel={`Ingen treff på «${søk.trim()}»`} tekst={ingenTreff} />
        ) : (
          <Melding tittel="Ingen rabatter ennå" tekst={tom} />
        )
      }
    />
  );
}

const stil = StyleSheet.create({
  innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 12 },
  topp: { gap: 12 },
  overskrift: { fontSize: 18, fontWeight: '700', paddingHorizontal: 4, paddingTop: 8 },
  kategori: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 16, borderWidth: 1, paddingHorizontal: 16 },
  kategorinavn: { flex: 1, fontSize: 17, fontWeight: '600' },
  antall: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pil: { fontSize: 16, width: 16, textAlign: 'center' },
});
