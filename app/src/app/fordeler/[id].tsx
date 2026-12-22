import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Boks, Bryter, Melding } from '../../deler';
import { lagStatus } from '../../logikk/kort';
import { listeOpp } from '../../logikk/visning';
import { Rabattliste } from '../../Rabattliste';
import { useTilstand } from '../../tilstand';

/** Alt ett kort eller medlemskap gir, også når brukeren ikke har valgt det. */
export default function Fordeler() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, henter, valgte, velg, vurderinger } = useTilstand();
  const { bottom } = useSafeAreaInsets();
  const kort = data?.rabatter.kort.find((k) => k.id === id);
  const fra = useMemo(() => new Set(kort?.programmer), [kort]);
  const vurdering = kort && vurderinger.get(kort.id);
  const status = useMemo(() => data && lagStatus(data.rabatter), [data]);

  if (!data || !kort || !status) {
    return (
      <View style={stil.innhold}>
        {!henter && <Melding tittel="Fant ikke fordelene" tekst="Gå tilbake og velg på nytt fra «Alle valg»." />}
      </View>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: kort.navn }} />
      <Rabattliste
        data={data}
        fra={fra}
        bunn={bottom}
        topp={
          <Boks>
            <Bryter
              navn="Dette har jeg"
              tekst={vurdering ? `${status(kort)}. Vurderingen kommer mest fra ${listeOpp(vurdering.mest)}.` : status(kort)}
              poeng={vurdering?.poeng}
              på={valgte.has(kort.id)}
              endre={(på) => velg(kort.id, på)}
            />
          </Boks>
        }
        ingenTreff="Prøv et annet ord."
        tom="Kilden har ingen rabatter akkurat nå, eller så er de ikke hentet ennå. Appen sjekker hver dag."
      />
    </>
  );
}

const stil = StyleSheet.create({ innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16 } });
