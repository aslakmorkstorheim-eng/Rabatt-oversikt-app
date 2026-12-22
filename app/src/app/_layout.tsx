import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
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
        <Tabs
          screenOptions={{
            tabBarIconStyle: { display: 'none' },
            tabBarLabelPosition: 'beside-icon',
            tabBarLabelStyle: stil.fane,
            tabBarInactiveTintColor: f.dempet,
          }}
        >
          <Tabs.Screen name="index" options={{ title: 'Nær deg' }} />
          <Tabs.Screen name="endringer" options={{ title: 'Endringer' }} />
          <Tabs.Screen name="mine" options={{ title: 'Mine fordeler' }} />
        </Tabs>
      </Tilstandsgiver>
    </ThemeProvider>
  );
}

const stil = StyleSheet.create({ fane: { fontSize: 15, fontWeight: '600', marginLeft: 0 } });
