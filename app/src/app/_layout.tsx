import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFarger, useMørk } from '../tema';
import { Tilstandsgiver } from '../tilstand';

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
