import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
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

export function Boks({ children }: { children: ReactNode }) {
  const f = useFarger();
  return <View style={[stil.boks, { backgroundColor: f.flate, borderColor: f.strek }]}>{children}</View>;
}

type Brytervalg = {
  navn: string;
  tekst?: string;
  /** Vurderingen fra 1 til 100. Vises ved siden av navnet. */
  poeng?: number;
  på: boolean;
  endre: (på: boolean) => void;
  åpne?: () => void;
};

/** Et navn med en bryter. Med `åpne` kan også teksten trykkes på, og fører til en egen side. */
export function Bryter({ navn, tekst, poeng, på, endre, åpne }: Brytervalg) {
  const f = useFarger();
  return (
    <View style={stil.rad}>
      <Pressable
        disabled={!åpne}
        accessibilityRole={åpne ? 'link' : undefined}
        accessibilityLabel={åpne && `Se fordelene med ${navn}, ${tekst}${poeng ? `, vurdering ${poeng} av 100` : ''}`}
        onPress={åpne}
        style={({ pressed }) => [stil.radtekst, { opacity: pressed ? 0.6 : 1 }]}
      >
        <View style={stil.navnelinje}>
          <Text style={[stil.radnavn, { color: f.tekst }]}>{navn}</Text>
          {poeng !== undefined && (
            <Text
              accessibilityLabel={`Vurdering ${poeng} av 100`}
              style={[stil.poeng, poeng >= 50 ? { backgroundColor: f.aksentFlate, color: f.aksent } : { backgroundColor: f.strek, color: f.tekst }]}
            >
              {poeng}/100
            </Text>
          )}
        </View>
        {tekst && <Text style={[stil.liten, { color: åpne ? f.aksent : f.dempet }]}>{åpne ? `${tekst}  ›` : tekst}</Text>}
      </Pressable>
      <Switch accessibilityLabel={navn} value={på} onValueChange={endre} trackColor={{ true: f.aksent, false: f.strek }} />
    </View>
  );
}

type Velgervalg<T extends string> = { valg: readonly (readonly [id: T, navn: string])[]; valgt: T; velg: (id: T) => void };

/** Knapper side om side, der én er valgt. */
export function Velger<T extends string>({ valg, valgt, velg }: Velgervalg<T>) {
  const f = useFarger();
  return (
    <View accessibilityRole="tablist" style={[stil.velger, { backgroundColor: f.strek }]}>
      {valg.map(([id, navn]) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          aria-selected={id === valgt}
          onPress={() => velg(id)}
          style={({ pressed }) => [stil.velgerknapp, id === valgt && { backgroundColor: f.flate }, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text style={[stil.velgertekst, { color: id === valgt ? f.aksent : f.tekst }]}>{navn}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Søkefelt({ hva, søk, settSøk }: { hva: string; søk: string; settSøk: (søk: string) => void }) {
  const f = useFarger();
  return (
    <TextInput
      value={søk}
      onChangeText={settSøk}
      placeholder={hva}
      placeholderTextColor={f.dempet}
      accessibilityLabel={hva}
      autoCorrect={false}
      clearButtonMode="while-editing"
      style={[stil.søk, { backgroundColor: f.flate, borderColor: f.strek, color: f.tekst }]}
    />
  );
}

const stil = StyleSheet.create({
  knapp: { borderRadius: 12, minHeight: 48, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  knappetekst: { fontSize: 16, fontWeight: '600' },
  melding: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 10 },
  tittel: { fontSize: 18, fontWeight: '700' },
  tekst: { fontSize: 15, lineHeight: 21 },
  advarsel: { borderRadius: 12, padding: 12, fontSize: 14, lineHeight: 20, overflow: 'hidden' },
  boks: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 4 },
  rad: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  radtekst: { flex: 1, gap: 2, minHeight: 60, justifyContent: 'center', paddingVertical: 8 },
  navnelinje: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radnavn: { flexShrink: 1, fontSize: 16, fontWeight: '600' },
  poeng: { flexShrink: 0, borderRadius: 7, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 2, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  liten: { fontSize: 14 },
  velger: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 3 },
  velgerknapp: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  velgertekst: { fontSize: 15, fontWeight: '600' },
  søk: { borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 16 },
});
