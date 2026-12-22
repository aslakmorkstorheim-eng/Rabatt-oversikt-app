import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFarger, useMørk } from '../tema';
import { Tilstandsgiver } from '../tilstand';

/** Åpnes en side direkte, ligger fanene under, så det går an å gå tilbake. */
export const unstable_settings = { anchor: '(faner)' };

export default function Oppsett() {
  const f = useFarger();
  const grunn = useMørk() ? DarkTheme : DefaultTheme;
  const tema = {
    ...grunn,
    colors: { ...grunn.colors, primary: f.aksent, background: f.bakgrunn, card: f.flate, text: f.tekst, border: f.strek },
  };
  return (
    <ThemeProvider value={tema}>
      <Tilstandsgiver>
        <StatusBar style="auto" />
        <Stack>
          <Stack.Screen name="(faner)" options={{ headerShown: false, title: 'Tilbake' }} />
          <Stack.Screen name="fordeler/[id]" options={{ title: '' }} />
        </Stack>
      </Tilstandsgiver>
    </ThemeProvider>
  );
}
