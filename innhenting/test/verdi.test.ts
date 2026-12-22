import { expect, test } from 'vitest';
import { finnVerdi, visVerdi } from '../src/verdi.ts';

test.each([
  ['Få 15 % rabatt på maling', { enhet: 'prosent', tall: 15, opptil: false, bonus: false }],
  ['Opptil 55 øre per liter i rabatt på drivstoff', { enhet: 'øre/liter', tall: 55, opptil: true, bonus: false }],
  ['Rabatt på 45 øre per kWh', { enhet: 'øre/kWh', tall: 45, opptil: false, bonus: false }],
  ['10–20 prosent rabatt på leiebil', { enhet: 'prosent', tall: 20, opptil: true, bonus: false }],
  ['Spar 1 500 kroner på alarm', { enhet: 'kroner', tall: 1500, opptil: false, bonus: false }],
  ['12,5 % rabatt', { enhet: 'prosent', tall: 12.5, opptil: false, bonus: false }],
  ['10 % rabatt på varer. 25 % rabatt på gardiner.', { enhet: 'prosent', tall: 25, opptil: true, bonus: false }],
  ['350-500 kr i rabatt per reisende', { enhet: 'kroner', tall: 500, opptil: true, bonus: false }],
  ['45 øre rabatt pr kWh på lading\n75 øre/l i rabatt på bensin', { enhet: 'øre/kWh', tall: 45, opptil: false, bonus: false }],
  ['Få 20 % bonus på ordinære priser', { enhet: 'prosent', tall: 20, opptil: false, bonus: true }],
  ['Minst 38 øre rabatt per liter', { enhet: 'øre/liter', tall: 38, opptil: false, bonus: false }],
  ['45 øre/kWt i rabatt på lading', { enhet: 'øre/kWh', tall: 45, opptil: false, bonus: false }],
])('leser «%s»', (tekst, ventet) => {
  expect(finnVerdi(tekst)).toEqual(ventet);
});

test.each([
  'Effektiv rente 24,4 % ved bruk av rabattkortet',
  'Prisene er inkludert 25 % mva. og rabatt',
  'Laget av 100 % resirkulert ull',
  'Rabatt på kjøp over 500 kroner',
  'Gode rabatter for medlemmer',
  'Spar mye: 389 kroner i måneden, ordinær pris 469 kr',
  'Medlemsrabatt på laderen, som koster 10 990,-',
  'Startbonus på 60 % og maks 10 % bonustap',
])('gjetter ikke på «%s»', (tekst) => {
  expect(finnVerdi(tekst)).toBeNull();
});

test('viser verdien på norsk', () => {
  expect(visVerdi({ enhet: 'prosent', tall: 12.5, opptil: true, bonus: false })).toBe('opptil 12,5 %');
});
