import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Advarsel, Knapp, Melding } from '../deler';
import { lesVarslerPå } from '../lager';
import { finnGrupper, finnKort } from '../logikk/kort';
import { visDato } from '../logikk/visning';
import { versjonsdato } from '../oppdatering';
import { useFarger } from '../tema';
import { useTilstand } from '../tilstand';
import type { Kort } from '../typer';
import { kanVarsle, slåAvVarsler, slåPåVarsler } from '../varsler';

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

/** Alt brukeren har huket av, samlet øverst. Et trykk fjerner valget. */
function Valgte({ kort, fjern }: { kort: Kort[]; fjern: (id: string) => void }) {
  const f = useFarger();
  return (
    <View style={stil.del}>
      <Text accessibilityRole="header" style={[stil.overskrift, { color: f.dempet }]}>
        {kort.length > 0 ? `Du har valgt ${kort.length}` : 'Du har ikke valgt noe ennå'}
      </Text>
      {kort.length > 0 && (
        <View style={stil.brikker}>
          {kort.map((k) => (
            <Pressable
              key={k.id}
              accessibilityRole="button"
              accessibilityLabel={`Fjern ${k.navn}`}
              onPress={() => fjern(k.id)}
              style={({ pressed }) => [stil.brikke, { backgroundColor: f.aksentFlate, opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={[stil.brikketekst, { color: f.aksent }]}>{k.navn}</Text>
              <Text style={[stil.kryss, { color: f.aksent }]}>✕</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function Varselvalg() {
  const { her, valgte, slåPåPosisjon } = useTilstand();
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
    const feil = await slåPåVarsler(her, valgte).catch(() => 'Fikk ikke slått på varsler. Prøv igjen.');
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
  const { data, hentingFeilet, oppdater, valgte, velg } = useTilstand();
  const [søk, settSøk] = useState('');
  // Gruppene brukeren har bedt om å se hele av.
  const [åpne, settÅpne] = useState<ReadonlySet<string>>(new Set());
  const { kort = [], grupper, kilder = [], rabatter = [] } = data?.rabatter ?? {};

  const status = ({ programmer }: Kort) => {
    const antall = rabatter.filter((r) => programmer.includes(r.programId)).length;
    const feilet = kilder.filter((k) => k.feil && programmer.includes(k.programId));
    if (feilet.length === 0) return antall === 1 ? '1 rabatt' : `${antall} rabatter`;
    const sist = feilet.map((k) => k.sistHentet).sort()[0];
    if (antall === 0 || !sist) return antall === 0 ? 'Rabattene er ikke hentet ennå' : `${antall} rabatter, noen mangler`;
    return `${antall} rabatter, sist oppdatert ${visDato(sist)}`;
  };

  const deler = finnGrupper(kort, grupper).map((gruppe) => ({
    ...gruppe,
    ...finnKort(kort, gruppe.id, valgte, { søk, visAlle: åpne.has(gruppe.id) }),
  }));

  const valgteKort = deler.flatMap(({ id }) => finnKort(kort, id, valgte, { visAlle: true }).kort).filter((k) => valgte.has(k.id));

  return (
    <ScrollView
      contentContainerStyle={stil.innhold}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      // Ellers hopper listen under fingeren når boksen øverst vokser.
      maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
    >
      {kort.length > 0 && <Valgte kort={valgteKort} fjern={(id) => velg(id, false)} />}
      {kanVarsle && (
        <View style={[stil.boks, { backgroundColor: f.flate, borderColor: f.strek }]}>
          <Varselvalg />
        </View>
      )}
      {!data && hentingFeilet ? (
        <Melding tittel="Fikk ikke hentet listen" tekst="Sjekk at telefonen har nett, og prøv igjen.">
          <Knapp tekst="Prøv igjen" onPress={() => void oppdater()} />
        </Melding>
      ) : kort.length === 0 ? (
        <Melding tittel="Ingenting å velge ennå" tekst="Listen vises så snart appen har fått hentet rabattene." />
      ) : (
        <TextInput
          value={søk}
          onChangeText={settSøk}
          placeholder="Søk etter forening, forbund eller kort"
          placeholderTextColor={f.dempet}
          accessibilityLabel="Søk etter forening, forbund eller kort"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[stil.søk, { backgroundColor: f.flate, borderColor: f.strek, color: f.tekst }]}
        />
      )}
      {deler.map(({ id, navn, kort: treff, skjult }) => {
        if (treff.length === 0) return null;
        return (
          <View key={id} style={stil.del}>
            <Text accessibilityRole="header" style={[stil.overskrift, { color: f.dempet }]}>
              {navn}
            </Text>
            <View style={[stil.boks, { backgroundColor: f.flate, borderColor: f.strek }]}>
              {treff.map((k) => (
                <Bryter key={k.id} navn={k.navn} tekst={status(k)} på={valgte.has(k.id)} endre={(v) => velg(k.id, v)} />
              ))}
              {skjult > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Vis ${skjult} til under ${navn}`}
                  onPress={() => settÅpne(new Set([...åpne, id]))}
                  style={({ pressed }) => [stil.visAlle, { opacity: pressed ? 0.6 : 1 }]}
                >
                  <Text style={[stil.navn, { color: f.aksent }]}>Vis {skjult} til</Text>
                </Pressable>
              )}
            </View>
          </View>
        );
      })}
      {kort.length > 0 && deler.every((d) => d.kort.length === 0) && (
        <Melding
          tittel={`Ingen treff på «${søk.trim()}»`}
          tekst="Prøv forkortelsen eller hele navnet. Får du ingen treff, er ikke rabattene lagt inn i appen ennå."
        />
      )}
      {versjonsdato && (
        <Text style={[stil.liten, stil.versjon, { color: f.dempet }]}>
          Appen er fra {visDato(versjonsdato)} og oppdaterer seg selv.
        </Text>
      )}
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
  versjon: { textAlign: 'center' },
  brikker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  brikke: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 22, paddingHorizontal: 16, maxWidth: '100%' },
  brikketekst: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  kryss: { fontSize: 13, fontWeight: '700' },
  søk: { borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 16 },
  visAlle: { minHeight: 52, justifyContent: 'center' },
});
