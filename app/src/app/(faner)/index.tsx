import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { Advarsel, Knapp, Melding } from '../../deler';
import { kanLeggesPåHjemskjermen } from '../../deling';
import { visDato } from '../../logikk/visning';
import { måLastesNed, NEDLASTING } from '../../oppdatering';
import { Rabattliste } from '../../Rabattliste';
import { useFarger } from '../../tema';
import { useTilstand } from '../../tilstand';

export default function Rabatter() {
  const f = useFarger();
  const { data, hentingFeilet, henter, oppdater, valgte, mine, klar } = useTilstand();
  const [utdatert, settUtdatert] = useState(false);
  useEffect(() => void måLastesNed().then(settUtdatert), []);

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
        {kanLeggesPåHjemskjermen && (
          <Melding
            tittel="Legg appen på Hjem-skjermen først"
            tekst="Trykk på Del i Safari. På nyere iPhoner ligger Del under de tre prikkene. Velg «Legg til på Hjem-skjermen», og åpne appen derfra. Det du velger her i Safari, blir ikke med over."
          />
        )}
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
    <Rabattliste
      data={data}
      fra={mine}
      topp={
        <>
          {utdatert && (
            <Melding
              tittel="Ny versjon av appen"
              tekst="Vanligvis oppdaterer appen seg selv, men denne må du laste ned og installere. Valgene dine blir med videre."
            >
              <Knapp tekst="Last ned" onPress={() => void Linking.openURL(NEDLASTING)} />
            </Melding>
          )}
          {hentingFeilet && (
            <Advarsel tekst={`Fikk ikke hentet nye rabatter. Du ser dem fra ${visDato(data.rabatter.oppdatert)}`} />
          )}
        </>
      }
      ingenTreff="Prøv et annet ord, eller sjekk om du mangler noe under «Mine fordeler»."
      tom="Det du har valgt under «Mine fordeler», har ingen registrerte rabatter akkurat nå."
    />
  );
}

const stil = StyleSheet.create({
  midt: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 12 },
});
