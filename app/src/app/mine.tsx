import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Advarsel, Melding } from '../deler';
import { lesVarslerPå } from '../lager';
import { visDato } from '../logikk/visning';
import { useFarger } from '../tema';
import { useTilstand } from '../tilstand';
import type { Programtype } from '../typer';
import { kanVarsle, slåAvVarsler, slåPåVarsler } from '../varsler';

const TYPER: [Programtype, string][] = [
  ['fagforening', 'Fagforeninger'],
  ['medlemskap', 'Foreninger og medlemskap'],
  ['kredittkort', 'Kredittkort'],
  ['kundeklubb', 'Kundeklubber'],
];

type Valg = { navn: string; tekst?: string; på: boolean; endre: (på: boolean) => void };

function Bryter({ navn, tekst, på, endre }: Valg) {
  const f = useFarger();
  return (
    <View style={[stil.rad, { borderColor: f.strek }]}>
      <View style={stil.radtekst}>
        <Text style={[stil.navn, { color: f.tekst }]}>{navn}</Text>
        {tekst && <Text style={[stil.liten, { color: f.dempet }]}>{tekst}</Text>}
      </View>
      <Switch accessibilityLabel={navn} value={på} onValueChange={endre} trackColor={{ true: f.aksent, false: f.strek }} />
    </View>
  );
}

function Varselvalg() {
  const { her, mine, slåPåPosisjon } = useTilstand();
  const [på, settPå] = useState(false);
  const [problem, settProblem] = useState<string | null>(null);
  useEffect(() => void lesVarslerPå().then(settPå), []);

  const endre = async (ønsket: boolean) => {
    settProblem(null);
    if (!ønsket) {
      settPå(false);
      return slåAvVarsler();
    }
    if (!her) {
      settProblem('Appen vet ikke hvor du er ennå. Slå på posisjon, og prøv igjen om et øyeblikk.');
      return slåPåPosisjon();
    }
    settPå(true);
    const feil = await slåPåVarsler(her, mine).catch(() => 'Fikk ikke slått på varsler. Prøv igjen.');
    if (feil) {
      settProblem(feil);
      settPå(false);
      await slåAvVarsler();
    }
  };

  return (
    <>
      <Bryter
        navn="Varsle meg ved butikker"
        tekst="Høyst ett varsel i døgnet per butikk"
        på={på}
        endre={(v) => void endre(v)}
      />
      {problem && <Advarsel tekst={problem} />}
    </>
  );
}

export default function Mine() {
  const f = useFarger();
  const { data, mine, velg } = useTilstand();
  const { programmer = [], kilder = [], rabatter = [] } = data?.rabatter ?? {};

  const status = (id: string) => {
    const antall = rabatter.filter((r) => r.programId === id).length;
    const kilde = kilder.find((k) => k.programId === id);
    if (!kilde?.feil) return `${antall} rabatter`;
    if (!kilde.sistHentet) return 'Rabattene er ikke hentet ennå';
    return `${antall} rabatter, sist oppdatert ${visDato(kilde.sistHentet)}`;
  };

  return (
    <ScrollView contentContainerStyle={stil.innhold}>
      {kanVarsle && (
        <View style={[stil.boks, { backgroundColor: f.flate, borderColor: f.strek }]}>
          <Varselvalg />
        </View>
      )}
      {programmer.length === 0 && (
        <Melding tittel="Ingen kort å velge ennå" tekst="Listen vises så snart appen har fått hentet rabattene." />
      )}
      {TYPER.map(([type, overskrift]) => {
        const valg = programmer.filter((p) => p.type === type);
        if (valg.length === 0) return null;
        return (
          <View key={type} style={stil.del}>
            <Text accessibilityRole="header" style={[stil.overskrift, { color: f.dempet }]}>
              {overskrift}
            </Text>
            <View style={[stil.boks, { backgroundColor: f.flate, borderColor: f.strek }]}>
              {valg.map((p) => (
                <Bryter key={p.id} navn={p.navn} tekst={status(p.id)} på={mine.has(p.id)} endre={(v) => velg(p.id, v)} />
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 20 },
  del: { gap: 8 },
  overskrift: { fontSize: 14, fontWeight: '600', paddingHorizontal: 4 },
  boks: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 4 },
  rad: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  radtekst: { flex: 1, gap: 2 },
  navn: { fontSize: 16, fontWeight: '600' },
  liten: { fontSize: 14 },
});
