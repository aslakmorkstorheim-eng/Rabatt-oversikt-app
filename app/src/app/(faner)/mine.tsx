import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Advarsel, Boks, Bryter, Knapp, Melding, Søkefelt, Velger } from '../../deler';
import { delAppen, kanDele } from '../../deling';
import { lesVarslerPå } from '../../lager';
import { finnGrupper, finnKort, lagStatus } from '../../logikk/kort';
import { visDato } from '../../logikk/visning';
import { versjonsdato } from '../../oppdatering';
import { useFarger } from '../../tema';
import { usePosisjon, useTilstand } from '../../tilstand';
import type { Kort, Rabattfil } from '../../typer';
import { kanVarsle, slåAvVarsler, slåPåVarsler } from '../../varsler';

const SIDER = [
  ['mine', 'Mine valg'],
  ['alle', 'Alle valg'],
] as const;
type Side = (typeof SIDER)[number][0];

function Varselvalg() {
  const { data, valgte } = useTilstand();
  const { her, slåPåPosisjon } = usePosisjon();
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
    if (!data) return;
    settPå(true);
    const feil = await slåPåVarsler(her, valgte, data).catch(() => 'Fikk ikke slått på varsler. Prøv igjen.');
    if (feil) {
      settProblem(feil);
      settPå(false);
      await slåAvVarsler();
    }
  };

  return (
    <Boks>
      <Bryter
        navn="Varsle meg ved butikker"
        tekst="Høyst ett varsel i døgnet per butikk"
        på={på}
        endre={(v) => void endre(v)}
      />
      {problem && <Advarsel tekst={problem} />}
    </Boks>
  );
}

type Rad = { kort: Kort; tekst: string; poeng?: number | null; på: boolean; velg: (id: string, valgt: boolean) => void };

/** Trykk på navnet viser fordelene, og bryteren velger det. Uten `memo` tegnes alle radene på nytt når én slås på. */
const Valgrad = memo(function Valgrad({ kort, tekst, poeng, på, velg }: Rad) {
  return (
    <Bryter
      navn={kort.navn}
      tekst={tekst}
      poeng={poeng}
      på={på}
      endre={(v) => velg(kort.id, v)}
      åpne={() => router.navigate(`/fordeler/${kort.id}`)}
    />
  );
});

type Del = { navn: string; kort: Kort[]; status: (kort: Kort) => string; children?: ReactNode };

/** Valgene under en overskrift. */
function Valgliste({ navn, kort, status, children }: Del) {
  const f = useFarger();
  const { valgte, velg, vurderinger, vurderingPå } = useTilstand();
  return (
    <View style={stil.del}>
      <Text accessibilityRole="header" style={[stil.overskrift, { color: f.dempet }]}>
        {navn}
      </Text>
      <Boks>
        {kort.map((k) => (
          <Valgrad
            key={k.id}
            kort={k}
            tekst={status(k)}
            poeng={vurderingPå ? (vurderinger.get(k.id)?.poeng ?? null) : undefined}
            på={valgte.has(k.id)}
            velg={velg}
          />
        ))}
        {children}
      </Boks>
    </View>
  );
}

function Vurderingsvalg() {
  const { vurderingPå, slåVurdering } = useTilstand();
  return (
    <Boks>
      <Bryter
        navn="Vis vurdering"
        tekst="Poeng for hvor høye rabattene er hos de største kjedene. Best får 100."
        på={vurderingPå}
        endre={slåVurdering}
      />
    </Boks>
  );
}

function MineValg({ fil, seAlle }: { fil: Rabattfil; seAlle: () => void }) {
  const { valgte } = useTilstand();
  const status = useMemo(() => lagStatus(fil), [fil]);
  const deler = finnGrupper(fil.kort, fil.grupper)
    .map(({ id, navn }) => ({ id, navn, kort: finnKort(fil.kort, id, valgte, { visAlle: true }).kort.filter((k) => valgte.has(k.id)) }))
    .filter((d) => d.kort.length > 0);

  if (deler.length === 0) {
    return (
      <Melding tittel="Du har ikke valgt noe ennå" tekst="Finn kortene og medlemskapene dine under «Alle valg», og slå dem på.">
        <Knapp tekst="Se alle valg" onPress={seAlle} />
      </Melding>
    );
  }
  return (
    <>
      {kanVarsle && <Varselvalg />}
      <Vurderingsvalg />
      {deler.map((d) => (
        <Valgliste key={d.id} {...d} status={status} />
      ))}
    </>
  );
}

function AlleValg({ fil }: { fil: Rabattfil }) {
  const f = useFarger();
  const { valgte } = useTilstand();
  const [søk, settSøk] = useState('');
  // Gruppene brukeren har bedt om å se hele av.
  const [åpne, settÅpne] = useState<ReadonlySet<string>>(new Set());
  const status = useMemo(() => lagStatus(fil), [fil]);
  const deler = finnGrupper(fil.kort, fil.grupper)
    .map((gruppe) => ({ ...gruppe, ...finnKort(fil.kort, gruppe.id, valgte, { søk, visAlle: åpne.has(gruppe.id) }) }))
    .filter((d) => d.kort.length > 0);

  return (
    <>
      <Søkefelt hva="Søk etter forening, forbund eller kort" søk={søk} settSøk={settSøk} />
      <Vurderingsvalg />
      {deler.map(({ id, navn, kort, skjult }) => (
        <Valgliste key={id} navn={navn} kort={kort} status={status}>
          {skjult > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Vis ${skjult} til under ${navn}`}
              onPress={() => settÅpne(new Set([...åpne, id]))}
              style={({ pressed }) => [stil.visAlle, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={[stil.visTekst, { color: f.aksent }]}>Vis {skjult} til</Text>
            </Pressable>
          )}
        </Valgliste>
      ))}
      {deler.length === 0 && (
        <Melding
          tittel={`Ingen treff på «${søk.trim()}»`}
          tekst="Prøv forkortelsen eller hele navnet. Får du ingen treff, er ikke rabattene lagt inn i appen ennå."
        />
      )}
    </>
  );
}

function Innhold() {
  const f = useFarger();
  const { data, henter, hentingFeilet, oppdater, valgte } = useTilstand();
  const [side, settSide] = useState<Side>(valgte.size > 0 ? 'mine' : 'alle');
  const fil = data?.rabatter;

  return (
    <ScrollView
      contentContainerStyle={stil.innhold}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <Velger valg={SIDER} valgt={side} velg={settSide} />
      {!fil && hentingFeilet && !henter ? (
        <Melding tittel="Fikk ikke hentet listen" tekst="Sjekk at telefonen har nett, og prøv igjen.">
          <Knapp tekst="Prøv igjen" onPress={() => void oppdater()} />
        </Melding>
      ) : !fil ? (
        <Melding tittel="Henter valgene" tekst="Listen vises så snart appen har fått hentet rabattene." />
      ) : side === 'mine' ? (
        <MineValg fil={fil} seAlle={() => settSide('alle')} />
      ) : (
        <AlleValg fil={fil} />
      )}
      {kanDele && (
        <Boks>
          <Pressable
            accessibilityRole="button"
            onPress={() => void delAppen()}
            style={({ pressed }) => [stil.visAlle, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[stil.visTekst, { color: f.aksent }]}>Del appen med andre</Text>
          </Pressable>
        </Boks>
      )}
      {versjonsdato && (
        <Text style={[stil.versjon, { color: f.dempet }]}>Appen er fra {visDato(versjonsdato)} og oppdaterer seg selv.</Text>
      )}
    </ScrollView>
  );
}

export default function Mine() {
  // Siden som vises først, avhenger av valgene som er lagret på telefonen.
  return useTilstand().klar ? <Innhold /> : null;
}

const stil = StyleSheet.create({
  innhold: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, gap: 20 },
  del: { gap: 8 },
  overskrift: { fontSize: 14, fontWeight: '600', paddingHorizontal: 4 },
  versjon: { fontSize: 14, textAlign: 'center' },
  visAlle: { minHeight: 52, justifyContent: 'center' },
  visTekst: { fontSize: 16, fontWeight: '600' },
});
