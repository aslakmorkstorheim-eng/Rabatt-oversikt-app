import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFarger } from './tema';

export function Knapp({ tekst, onPress }: { tekst: string; onPress: () => void }) {
  const f = useFarger();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [stil.knapp, { backgroundColor: f.aksent, opacity: pressed ? 0.8 : 1 }]}
    >
      <Text style={[stil.knappetekst, { color: f.påAksent }]}>{tekst}</Text>
    </Pressable>
  );
}

export function Melding({ tittel, tekst, children }: { tittel: string; tekst: string; children?: ReactNode }) {
  const f = useFarger();
  return (
    <View style={[stil.melding, { backgroundColor: f.flate, borderColor: f.strek }]}>
      <Text style={[stil.tittel, { color: f.tekst }]}>{tittel}</Text>
      <Text style={[stil.tekst, { color: f.dempet }]}>{tekst}</Text>
      {children}
    </View>
  );
}

export function Advarsel({ tekst }: { tekst: string }) {
  const f = useFarger();
  return (
    <Text style={[stil.advarsel, { backgroundColor: f.advarselFlate, color: f.advarsel }]}>{tekst}</Text>
  );
}

const stil = StyleSheet.create({
  knapp: { borderRadius: 12, minHeight: 48, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  knappetekst: { fontSize: 16, fontWeight: '600' },
  melding: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 10 },
  tittel: { fontSize: 18, fontWeight: '700' },
  tekst: { fontSize: 15, lineHeight: 21 },
  advarsel: { borderRadius: 12, padding: 12, fontSize: 14, lineHeight: 20, overflow: 'hidden' },
});
