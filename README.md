# Rabattoversikt

App som samler rabattene du har gjennom fagforening, foreninger og kort, og viser dem for butikkene
nærmest deg først. Står du ved Vianor, ligger Vianor øverst.

## Slik henger det sammen

| Mappe | Innhold |
| --- | --- |
| `innhenting/` | Henter rabattene fra kildene, finner endringer og skriver til `data/` |
| `data/` | Rabatter, butikker og butikkposisjoner. Appen laster ned filene herfra |
| `app/` | Mobilappen (Expo, iOS og Android) |

GitHub Actions kjører innhentingen hver natt (`.github/workflows/daglig-innhenting.yml`) og lagrer
resultatet på `main`. Det koster ingenting og krever ingen server. Posisjonen til brukeren blir på
telefonen: appen laster ned alle butikkene og regner ut avstanden selv.

## Kilder

| Kilde | Type |
| --- | --- |
| NAF | Medlemskap |
| OBOS | Medlemskap |
| LOfavør | Fagforening |

Butikkposisjonene kommer fra [Overture Maps](https://overturemaps.org) (CDLA Permissive 2.0 og Apache 2.0),
med enkelte punkter fra [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).

**Ny rabattkilde:** legg den til i `innhenting/src/kilder.ts`, kjør `npm run hent` og se over resultatet.
Innhentingen følger robots.txt og venter ett sekund mellom hver side.

**Ny butikk:** legg den til i `data/butikker.json`, og kjør `npm run posisjoner` og `npm run hent`.

### Hvor sikre er tallene?

- Tallene leses ut av teksten på kildens side. Er teksten uklar, vises den uten tall. Har siden flere
  satser, vises den høyeste som «opptil». Vilkårene står alltid hos kilden, ett trykk unna.
- Feiler en kilde, eller forsvinner over halvparten av rabattene på én gang, beholdes forrige versjon.
  Appen viser da når kilden sist ble oppdatert, og kjøringen i GitHub Actions får en advarsel.

## Kjøre lokalt

```bash
cd innhenting
npm ci && pip install -r posisjoner/requirements.txt
npm test
npm run hent         # oppdaterer data/rabatter.json, tar et par minutter
npm run posisjoner   # oppdaterer data/posisjoner.json

cd ../app
npm ci
npm test && npm run typecheck
npx expo start
```

Varsler i bakgrunnen virker ikke i Expo Go. De krever en egen utviklingsversjon på telefonen:

```bash
npx eas-cli@latest build --profile development --platform android   # eller ios
```

Appen henter data fra `main` på GitHub. Sett `EXPO_PUBLIC_DATA_URL` for å bruke en annen adresse.

## Varsler

Telefonen overvåker de 19 nærmeste stedene der du har rabatt, siden iOS tillater 20 områder per app. Det
siste området ligger rundt deg selv. Når du går ut av det, velges de nærmeste stedene på nytt. Hver butikk
varsles høyst én gang i døgnet.
