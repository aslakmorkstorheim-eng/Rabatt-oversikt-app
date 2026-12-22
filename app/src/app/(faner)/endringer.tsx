import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Melding } from '../../deler';
import { visDato } from '../../logikk/visning';
import { useFarger } from '../../tema';
import { useTilstand } from '../../tilstand';
import type { Endring } from '../../typer';

const MERKE = { ny: 'Ny', endret: 'Endret', fjernet: 'Utgått' };

function Rad({ endring, program }: { endring: Endring; program: string }) {
  const f = useFarger();
  const utgått = endring.type === 'fjernet';
  return (
    <View style={[stil.rad, { backgroundColor: f.flate, borderColor: f.strek }]}>
      <Text style={[stil.liten, { color: utgått ? f.advarsel : f.aksent }]}>
        {MERKE[endring.type]} · {visDato(endring.dato)}
      </Text>
      <Text style={[stil.tittel, { color: f.tekst }]}>{endring.tittel}</Text>
      <Text style={[stil.tekst, { color: f.tekst }]}>
        {endring.type === 'endret' && endring.før !== endring.etter
          ? `Fra ${endring.før} til ${endring.etter}`
          : (endring.etter ?? endring.før)}
      </Text>
      <Text style={[stil.liten, { color: f.dempet }]}>{program}</Text>
    </View>
  );
}

export default function Endringer() {
  const { data, mine } = useTilstand();
  const navn = new Map(data?.rabatter.programmer.map((p) => [p.id, p.navn]));
  const mineEndringer = (data?.rabatter.endringer ?? []).filter((e) => mine.has(e.programId));
  return (
    <FlatList
      data={mineEndringer}
      keyExtractor={(e) => `${e.dato}-${e.type}-${e.rabattId}`}
      renderItem={({ item }) => <Rad endring={item} program={navn.get(item.programId) ?? ''} />}
      contentContainerStyle={stil.innhold}
      ListEmptyComponent={
        <Melding
          tittel="Ingen endringer"
          tekst="Rabattene sjekkes hver dag. Nye, endrede og utgåtte rabatter i fordelene dine vises her."
        />
      }
    />
  );
}

const stil = StyleSheet.create({
  innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 10 },
  rad: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 4 },
  tittel: { fontSize: 17, fontWeight: '700' },
  tekst: { fontSize: 15, lineHeight: 21 },
  liten: { fontSize: 13, fontWeight: '600' },
});
