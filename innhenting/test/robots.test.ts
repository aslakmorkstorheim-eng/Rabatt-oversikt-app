import { expect, test } from 'vitest';
import { erTillatt, lesRobots } from '../src/robots.ts';

const tekst = `
User-agent: GPTBot
User-agent: CCBot
Disallow: /

User-agent: *
Disallow: /min-side
Disallow: /*?sok=
Disallow: /api/*.json$
Allow: /min-side/hjelp
`;

test('følger reglene for alle roboter', () => {
  const regler = lesRobots(tekst, 'RabattoversiktBot');
  expect(erTillatt(regler, '/medlemsfordeler')).toBe(true);
  expect(erTillatt(regler, '/min-side/kort')).toBe(false);
  expect(erTillatt(regler, '/min-side/hjelp')).toBe(true);
  expect(erTillatt(regler, '/fordeler?sok=h')).toBe(false);
  expect(erTillatt(regler, '/api/a.json')).toBe(false);
  expect(erTillatt(regler, '/api/a.jsonp')).toBe(true);
});

test('en egen gruppe går foran *', () => {
  expect(erTillatt(lesRobots(tekst, 'ccbot'), '/medlemsfordeler')).toBe(false);
});
