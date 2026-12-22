import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet } from 'react-native';
import { useFarger } from '../../tema';

export default function Faner() {
  const f = useFarger();
  return (
    <Tabs
      screenOptions={{
        tabBarIconStyle: { display: 'none' },
        tabBarLabelPosition: 'beside-icon',
        tabBarLabelStyle: stil.fane,
        tabBarInactiveTintColor: f.dempet,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Rabatter' }} />
      <Tabs.Screen name="endringer" options={{ title: 'Endringer' }} />
      <Tabs.Screen name="mine" options={{ title: 'Mine fordeler' }} />
    </Tabs>
  );
}

const stil = StyleSheet.create({ fane: { fontSize: 15, fontWeight: '600', marginLeft: 0 } });
