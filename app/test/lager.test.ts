import { beforeEach, expect, test, vi } from 'vitest';
import { lesStort, skrivStort } from '../src/storlager';

const lagret = vi.hoisted(() => new Map<string, string>());
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (nøkkel: string) => lagret.get(nøkkel) ?? null,
    multiSet: async (par: [string, string][]) => par.forEach(([nøkkel, verdi]) => lagret.set(nøkkel, verdi)),
  },
}));
beforeEach(() => lagret.clear());

test('deler opp store data, så Android klarer å lese dem', async () => {
  const stor = Array.from({ length: 200_000 }, (_, i) => `🫐🫐🫐 ${i}`);
  await skrivStort('x', stor);
  expect(lagret.size).toBeGreaterThan(5);
  for (const del of lagret.values()) {
    expect(new TextEncoder().encode(del).length).toBeLessThan(2_000_000);
    expect(del.isWellFormed()).toBe(true);
  }
  expect(await lesStort('x')).toEqual(stor);
  await skrivStort('x', ['liten']);
  expect(await lesStort('x')).toEqual(['liten']);
});

test('ødelagte data gir en ny henting, ikke en app som ikke starter', async () => {
  await skrivStort('x', 'a'.repeat(600_000));
  lagret.delete('x-1');
  expect(await lesStort('x')).toBeNull();
  expect(await lesStort('finnes-ikke')).toBeNull();
});
