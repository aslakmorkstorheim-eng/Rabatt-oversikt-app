import { memo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Gruppe } from './logikk/naerhet';
import { visAvstand, visTittel, visVerdi } from './logikk/visning';
import { useFarger } from './tema';
import type { Program } from './typer';

const VED_BUTIKKEN_M = 150;

type Props = { gruppe: Gruppe; programmer: Map<string, Program> };

const erVed = ({ avstand }: Gruppe) => avstand !== null && avstand <= VED_BUTIKKEN_M;
const stedstekst = (g: Gruppe) => (g.avstand === null ? null : erVed(g) ? 'Du er her' : visAvstand(g.avstand));

/** Gruppene lages på nytt hver gang brukeren flytter seg. Kortet tegnes bare når noe som vises, er endret. */
const likt = (a: Props, b: Props) =>
  a.programmer === b.programmer &&
  a.gruppe.navn === b.gruppe.navn &&
  stedstekst(a.gruppe) === stedstekst(b.gruppe) &&
  a.gruppe.rabatter.length === b.gruppe.rabatter.length &&
  a.gruppe.rabatter.every((r, i) => r === b.gruppe.rabatter[i]);

export const Butikkort = memo(function Butikkort({ gruppe, programmer }: Props) {
  const f = useFarger();
  const ved = erVed(gruppe);
  const sted = stedstekst(gruppe);
  return (
    <View style={[stil.kort, { backgroundColor: f.flate, borderColor: ved ? f.aksent : f.strek }, ved && stil.ved]}>
      <View style={stil.topp}>
        <Text accessibilityRole="header" style={[stil.navn, { color: f.tekst }]}>
          {gruppe.navn}
        </Text>
        {sted && (
          <Text style={[stil.avstand, { color: ved ? f.aksent : f.dempet }]}>
            {sted}
          </Text>
        )}
      </View>
      {gruppe.rabatter.map((rabatt) => (
        <Pressable
          key={rabatt.id}
          accessibilityRole="link"
          accessibilityHint="Åpner vilkårene hos kilden"
          onPress={() => void Linking.openURL(rabatt.url)}
          style={({ pressed }) => [stil.rabatt, { borderColor: f.strek, opacity: pressed ? 0.6 : 1 }]}
        >
          <View style={stil.linje}>
            <Text style={[stil.program, { color: f.dempet }]}>{programmer.get(rabatt.programId)?.navn}</Text>
            {rabatt.verdi || rabatt.pris ? (
              <Text style={[stil.verdi, { backgroundColor: f.aksentFlate, color: f.aksent }]}>
                {rabatt.verdi ? visVerdi(rabatt.verdi) : rabatt.pris}
              </Text>
            ) : (
              <Text style={[stil.ukjent, { color: f.dempet }]}>Sats ikke oppgitt</Text>
            )}
          </View>
          {rabatt.beskrivelse !== '' && visTittel(rabatt.tittel, gruppe.navn) !== null && (
            <Text style={[stil.tittel, { color: f.tekst }]}>{rabatt.tittel}</Text>
          )}
          <Text style={[stil.tekst, { color: f.tekst }]}>{rabatt.beskrivelse || rabatt.tittel}</Text>
        </Pressable>
      ))}
    </View>
  );
}, likt);

const stil = StyleSheet.create({
  kort: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  ved: { borderWidth: 2 },
  topp: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  navn: { flexShrink: 1, fontSize: 19, fontWeight: '700' },
  avstand: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  rabatt: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 12, gap: 6 },
  linje: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  program: { flexShrink: 1, fontSize: 14, fontWeight: '600' },
  ukjent: { fontSize: 13 },
  verdi: { borderRadius: 8, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3, fontSize: 15, fontWeight: '700' },
  tittel: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  tekst: { fontSize: 15, lineHeight: 21 },
});
