import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Platform, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { Butikkort } from '../Butikkort';
import { Advarsel, Knapp, Melding } from '../deler';
import { grupper } from '../logikk/naerhet';
import { visDato } from '../logikk/visning';
import { måLastesNed, NEDLASTING } from '../oppdatering';
import { useFarger } from '../tema';
import { useTilstand } from '../tilstand';

export default function NærDeg() {
  const f = useFarger();
  const { data, hentingFeilet, henter, oppdater, valgte, mine, klar, her, posisjonsstatus, slåPåPosisjon } = useTilstand();
  const [søk, settSøk] = useState('');
  const [utdatert, settUtdatert] = useState(false);
  useEffect(() => void måLastesNed().then(settUtdatert), []);
  const liste = useMemo(() => (data ? grupper(data, mine, her, søk) : []), [data, mine, her, søk]);
  const programmer = useMemo(() => new Map(data?.rabatter.programmer.map((p) => [p.id, p])), [data]);

  if (!klar || (!data && henter)) {
    return (
      <View style={stil.midt}>
        <ActivityIndicator color={f.aksent} accessibilityLabel="Henter rabatter" />
      </View>
    );
  }
  if (!data) {
    return (
      <View style={stil.innhold}>
        <Melding tittel="Fikk ikke hentet rabattene" tekst="Sjekk at du har nett, og prøv igjen.">
          <Knapp tekst="Prøv igjen" onPress={() => void oppdater()} />
        </Melding>
      </View>
    );
  }
  if (valgte.size === 0) {
    return (
      <View style={stil.innhold}>
        <Melding
          tittel="Hvilke kort og medlemskap har du?"
          tekst="Velg fagforening, foreninger og kredittkort, så samler appen rabattene og viser butikkene nærmest deg først."
        >
          <Knapp tekst="Velg mine fordeler" onPress={() => router.navigate('/mine')} />
        </Melding>
      </View>
    );
  }

  return (
    <FlatList
      data={liste}
      keyExtractor={(g) => g.nøkkel}
      renderItem={({ item }) => <Butikkort gruppe={item} programmer={programmer} />}
      contentContainerStyle={stil.innhold}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={henter} onRefresh={() => void oppdater()} tintColor={f.aksent} />}
      ListHeaderComponent={
        <View style={stil.topp}>
          {utdatert && (
            <Melding
              tittel="Ny versjon av appen"
              tekst="Vanligvis oppdaterer appen seg selv, men denne må du laste ned og installere. Valgene dine blir med videre."
            >
              <Knapp tekst="Last ned" onPress={() => void Linking.openURL(NEDLASTING)} />
            </Melding>
          )}
          <TextInput
            value={søk}
            onChangeText={settSøk}
            placeholder="Søk etter butikk eller vare"
            placeholderTextColor={f.dempet}
            accessibilityLabel="Søk i rabattene"
            autoCorrect={false}
            clearButtonMode="while-editing"
            style={[stil.søk, { backgroundColor: f.flate, borderColor: f.strek, color: f.tekst }]}
          />
          {hentingFeilet && (
            <Advarsel tekst={`Fikk ikke hentet nye rabatter. Du ser dem fra ${visDato(data.rabatter.oppdatert)}`} />
          )}
          {posisjonsstatus === 'ukjent' && (
            <Melding tittel="Se butikkene nærmest deg først" tekst="Posisjonen brukes bare på telefonen og sendes ikke videre.">
              <Knapp tekst="Bruk posisjonen min" onPress={() => void slåPåPosisjon()} />
            </Melding>
          )}
          {posisjonsstatus === 'nektet' && (
            <Melding
              tittel="Posisjon er slått av"
              tekst="Rabattene står i alfabetisk rekkefølge. Slå på posisjon for å se de nærmeste butikkene først."
            >
              {Platform.OS !== 'web' && (
                <Knapp tekst="Åpne innstillinger" onPress={() => void Linking.openSettings()} />
              )}
            </Melding>
          )}
        </View>
      }
      ListEmptyComponent={
        søk ? (
          <Melding tittel={`Ingen treff på «${søk.trim()}»`} tekst="Prøv et annet ord, eller sjekk om du mangler noe under «Mine fordeler»." />
        ) : (
          <Melding tittel="Ingen rabatter ennå" tekst="Det du har valgt under «Mine fordeler», har ingen registrerte rabatter akkurat nå." />
        )
      }
    />
  );
}

const stil = StyleSheet.create({
  midt: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 12 },
  topp: { gap: 12 },
  søk: { borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 16 },
});
