# Rabattoversikt

App som samler rabattene du har gjennom fagforening, boligbyggelag, foreninger, kundeklubber og kort, og viser dem for butikkene
nærmest deg først. Står du ved Vianor, ligger Vianor øverst. Rabattene kan også fordeles etter verdi eller kategori, og under
«Mine fordeler» ser du alt hvert kort og medlemskap gir.

## Installere på Android

1. Åpne [rabattoversikt.apk](https://github.com/aslakmorkstorheim-eng/rabatt-oversikt-app/releases/download/android/rabattoversikt.apk)
   på telefonen. Filen legges ut når appen er bygget fra `main`.
2. Android spør om nettleseren får installere apper. Godta det, gå tilbake og velg «Installer».
3. Velg medlemskapene og kortene dine under «Mine fordeler», og slå på posisjon. For varsler må posisjon stå på «Tillat hele tiden».

Rabattene oppdateres av seg selv hver dag, og nye versjoner av appen hentes når du åpner den. En sjelden gang ber appen
deg laste den ned på nytt. Da installeres den fra samme lenke, oppå den gamle.

## Bruke appen på iPhone

Apple lar ikke apper installeres fra en fil. På iPhone brukes derfor nettversjonen, som legges på Hjem-skjermen og åpnes som en app:

1. Åpne [aslakmorkstorheim-eng.github.io/Rabatt-oversikt-app](https://aslakmorkstorheim-eng.github.io/Rabatt-oversikt-app/) i Safari.
2. Trykk på Del (på nyere iPhoner under de tre prikkene), og velg «Legg til på Hjem-skjermen».
3. Åpne appen fra Hjem-skjermen før du velger kort og medlemskap. Det som velges i Safari, blir ikke med over.

Den viser det samme som Android-appen og kan åpnes uten nett, men kan ikke varsle når du går forbi en butikk. Det får bare apper
fra App Store lov til. Lenken deles fra «Del appen med andre» under «Mine fordeler».

## Slik henger det sammen

| Mappe | Innhold |
| --- | --- |
| `innhenting/` | Henter rabattene fra kildene, finner endringer og skriver til `data/` |
| `data/` | Rabatter, butikker og butikkposisjoner. Appen laster ned filene herfra |
| `app/` | Mobilappen (Expo) for Android, og nettversjonen for iPhone |

GitHub Actions kjører innhentingen hver natt (`.github/workflows/daglig-innhenting.yml`) og lagrer
resultatet på `main`. Det koster ingenting og krever ingen server. Posisjonen til brukeren blir på
telefonen: appen laster ned alle butikkene og regner ut avstanden selv.

## Kilder

Brukeren velger kort og medlemskap. Hvert valg gir rabattene fra én eller flere kilder:

| Valg i appen | Rabattene hentes fra |
| --- | --- |
| LO-forbundene (Fagforbundet, Fellesforbundet, Handel og Kontor, NTL m.fl.) | LOfavør |
| YS-forbundene (Delta, Parat, Negotia m.fl.) | YS |
| Unio-forbundene (Bibliotekarforbundet, Spir m.fl.) | Unio |
| Utdanningsforbundet, Sykepleierforbundet, Fysioterapeutforbundet, Forskerforbundet, Politiets Fellesforbund | Unio og forbundets egne sider |
| Legeforeningen, Samfunnsviterne, Psykologforeningen, Lektorlaget m.fl. | Akademikerne Pluss |
| Tekna, NITO, Econa, Juristforbundet, Finansforbundet | Forbundets egne sider |
| Lederne, Farmaceutene, Norsk Journalistlag, Jordmorforeningen, Filmforbundet, Skuespillerforbundet, Norske Dansekunstnere | Forbundets egne sider |
| NOF, Flygerforbundet, Manuellterapeutforeningen, YTF, SAFE, BFO, Ergoterapeutforbundet, Logopedforbundet, Arkitektenes fagforbund | Forbundets egne sider i tillegg til LOfavør, YS, Unio eller Akademikerne Pluss |
| Equinor, Aker Solutions (Stord og Verdal), Oslo og Stavanger kommune, Sykehuset Innlandet, Helse Stavanger, St. Olavs hospital, UiB, UiO, NTNU, OsloMet, Norconsult | Åpne sider hos arbeidsgiveren, velferdsforeningen, bedriftsidrettslaget eller butikken |
| KLP, Helse Bergen, Helse Stavanger, St. Olavs hospital | Medlemsfordelene til KLP |
| Bedriftsidrettslag i Vestland | Bedriftsidretten Vestland |
| OBOS, Vebl, Usbl, TOBB, Bate, BORI, NBBO, BONORD, ABBL, LABO | Lagets egne sider |
| 18 andre boligbyggelag, fra Bosør til Rjukan og Tinn | Fordeler for medlemmer (fordelerformedlemmer.no) |
| Huseierne, Norges Hytteforbund | Egne sider |
| NAF, KNA, Redningsselskapet, Kongelig Norsk Båtforbund, LMK, AMCAR, Norges Taxiforbund | Egne sider |
| Norges Jeger- og Fiskerforbund, Skiforeningen, Syklistforeningen, golfklubb, rideklubb | Egne sider |
| Studentkortet, ANSA, Pensjonistforbundet | Egne sider |
| 20 pasientforeninger, og «Annen forening i FFO» | Hotellavtalene til FFO, og foreningens egne sider når den har flere avtaler |
| Norges Bondelag, Bygdekvinnelaget, Bygdeungdomslaget, Felleskjøpet Agri | Agrol, og Bondelagets egne sider |
| Småbrukarlaget, Norsk Kennel Klub, Husflidslaget, Hageselskapet, Sanitetskvinnene, Fortidsminneforeningen, Musikkorps Forbund, Korforbundet, NROF, NRRL | Egne sider |
| Trumf, Coop, REMA 1000, Circle K EXTRA, Strawberry, Vy Grønn Reise | Kundeklubbens egne sider |
| Talkmore, ice, NTE, Haugaland Kraft, Ishavskraft | Selskapets sider om kundefordeler |
| Aftenposten, Bergens Tidende, Stavanger Aftenblad, Fædrelandsvennen, Agderposten | Avisens fordelssider for abonnenter |
| Gjensidige, If, SpareBank 1 Forsikring (Fremtind), Tryg, Storebrand, Frende, Agria | Selskapets sider om kundefordeler |
| Trumf Kredittkort, Coop Mastercard, Circle K EXTRA Mastercard, Esso Mastercard, Nordea Mastercard, Bank Norwegian, re:member, Instabank, Handelsbanken, SpareBank 1 Ung, LOfavør Ung | Kortets egne sider |

Hele listen ligger i `innhenting/src/kort.ts`. Forbundene er sortert etter medlemstall per 31.12.2025 fra
[SSB, tabell 03546](https://www.ssb.no/statbank/table/03546), og boligbyggelagene etter årsstatistikken til NBBL.
Gruppene på «Mine fordeler» ligger i samme fil og følger med dataene, så nye grupper og valg vises uten at appen
må installeres på nytt.

Kategoriene rabattene fordeles på, ligger i `innhenting/src/kategori.ts`. Kategorien finnes ut fra ordene i tittelen, adressen
og teksten. Butikkene har sin i `data/butikker.json`. Havner en rabatt feil, legg til et ord i listen der.

Dette er ikke med:

- **DNB (også forsikring) og SAS EuroBonus Mastercard:** DNB slipper ikke innhentingen til på sidene sine. EuroBonus gir dessuten
  poeng, ikke rabatt.
- **Rabatter på forsikring gjennom arbeidsgiver eller forening:** Forsikringsvalgene viser fordelene alle kunder får.
  Noen krever en bestemt forsikring, og da står det i teksten.
- **DNT og Norsk elbilforening:** Nettstedene avviser automatiske besøk.
- **Kundeklubber med skiftende tilbud:** Bare de faste fordelene er med, ikke ukens tilbud.
- **Bedriftsavtaler, hotell- og flybonus:** Fordeler for bedriftsmedlemmer (NHO, Virke, SMB Norge) og poengprogrammer er
  holdt utenfor.
- **Rabatter bak innlogging:** Finansforbundet og Politiets Fellesforbund har egne rabattportaler i tillegg til det
  som står åpent.
- **Forbund uten åpne rabatter:** Norsk Flygelederforening har fordelene bak innlogging. Norsk Flytekniker
  Organisasjon, Norsk Helikopteransattes Forbund, Folkehøgskoleforbundet, Noregs Kristelege Folkehøgskolelag og
  Regiforbundet har ingen rabatter på de åpne sidene sine.
- **Foreninger uten åpne rabatter:** Blant annet Naturvernforbundet, BirdLife Norge, Seilforbundet, Klatreforbundet,
  Padleforbundet, Dykkeforbundet, Friidrettsforbundet, caravan- og motorsykkelforbundene, Elevorganisasjonen og Seniornett.
- **Lokale avtaler** i fylkeslag og klubber, med mindre de står på forbundets nasjonale sider.

Butikkposisjonene kommer fra [Overture Maps](https://overturemaps.org) (CDLA Permissive 2.0 og Apache 2.0),
med enkelte punkter fra [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).

**Ny rabattkilde:** legg den til i `innhenting/src/kilder.ts`, og la et valg i `innhenting/src/kort.ts` peke på
den. Kjør `npm run hent` og se over resultatet. Boligbyggelag, foreninger, kundeklubber og aviser står i
`innhenting/src/medlemskap.ts`, og arbeidsgivere i `innhenting/src/arbeidsgivere.ts`. En kilde beskrives på én av fire måter:

- `start` og `lenke`: en oversikt som lenker til én side per fordel.
- `sider`: alle fordelene står på samme side, delt med overskrifter.
- `boligbyggelag`: koden til et lag på fordelerformedlemmer.no.
- `utdrag`: enkeltsetninger på navngitte sider. Kilden melder feil hvis setningen forsvinner.

Arbeidsgivere er bare med når rabattene står på åpne sider. Innhold fra et intranett skal ikke legges inn, siden både
koden og datafilen er offentlige.

Med de tre første kommer nye fordeler hos kilden med av seg selv neste natt, og fjernede forsvinner. `utdrag` følger bare
fordelene som er lagt inn, og brukes der siden ikke lar seg dele opp.

Innhentingen følger robots.txt og venter ett sekund mellom hver side på samme nettsted.

**Ny butikk:** legg den til i `data/butikker.json`, og kjør `npm run posisjoner` og `npm run hent`. Er navnet også
et vanlig ord, som SPAR, settes `vanligOrd`. Da kobles butikken bare til rabatter der kilden oppgir den.

### Vurderingen

Med «Vis vurdering» under «Mine fordeler» får hvert valg poeng fra 1 til 100. For hver kjede teller den høyeste rabatten,
vektet med antall butikker kjeden har i Norge (`data/posisjoner.json`). Det beste valget får 100, og de andre måles mot det.
Satser over 30 % teller som 30 %, «opptil» teller halvt, og en lokal avtale teller som én butikk. Rabatter uten oppgitt sats,
kronebeløp og butikker som ikke står i `data/butikker.json`, teller ikke. Utregningen ligger i `app/src/logikk/vurdering.ts`.

### Hvor sikre er tallene?

- Tallene leses ut av teksten på kildens side. Er teksten uklar, vises den uten tall. Har siden flere
  satser, vises den høyeste som «opptil». Vilkårene står alltid hos kilden, ett trykk unna.
- Gjelder rabatten bare enkelte butikker i kjeden, står det i teksten når kilden oppgir det. Posisjonene dekker
  likevel hele kjeden.
- Feiler en kilde, eller forsvinner over halvparten av rabattene på én gang, beholdes forrige versjon.
  Appen viser da når kilden sist ble oppdatert, og kjøringen i GitHub Actions får en advarsel. Er det fortsatt få
  rabatter etter tre dager, godtas den korte listen.

## Kjøre lokalt

```bash
cd innhenting
npm ci && pip install -r posisjoner/requirements.txt
npm test
npm run hent         # oppdaterer data/rabatter.json, tar rundt sju minutter
npm run posisjoner   # oppdaterer data/posisjoner.json

cd ../app
npm ci
npm test && npm run typecheck
npx expo start
```

`.github/workflows/android.yml` bygger Android-appen når noe i `app/` endres, og prøver den på en emulator
(`app/test/emulator.mjs`). Bygg fra `main` legges ut på lenken øverst. Appen er signert med standardnøkkelen fra
Expo-malen. Det holder for å installere den selv, men Google Play krever en egen nøkkel.

Samme jobb legger ut en oppdatering som installerte apper henter når de åpnes (`expo-updates`). Filene lages av
`app/skript/lag-oppdatering.mjs` og ligger i utgivelsen `oppdatering`, så det trengs ingen konto hos Expo. GitHub sender
ikke hodet `expo-protocol-version`, og derfor er `expo-updates` endret i `app/patches/` til å klare seg uten. Endres
Android-delen, for eksempel med en ny Expo-pakke eller tillatelse, får appen en ny `runtimeVersion`. Da passer ikke
oppdateringen til installerte apper, og «Rabatter» ber brukeren laste ned appen på nytt.

`.github/workflows/nett.yml` bygger nettversjonen, prøver den i motoren til Safari (`app/test/iphone.mjs`) og legger den ut på
GitHub Pages fra `main`. Pages må være slått på under Settings → Pages, med «GitHub Actions» som kilde.
`app/skript/lag-nettsted.mjs` lager filen som gjør at appen kan åpnes uten nett.

Varsler i bakgrunnen virker ikke i Expo Go. Under utvikling trengs en egen utviklingsversjon på telefonen:

```bash
npx eas-cli@latest build --profile development --platform android   # eller ios
```

Appen henter data fra `main` på GitHub. Sett `EXPO_PUBLIC_DATA_URL` for å bruke en annen adresse.

## Varsler

Telefonen overvåker de 19 nærmeste stedene der du har rabatt, siden iOS tillater 20 områder per app. Det
siste området ligger rundt deg selv. Når du går ut av det, velges de nærmeste stedene på nytt. Hver butikk
varsles høyst én gang i døgnet.

Emulatorprøven dekker varsler med appen åpen. Varsler med appen i bakgrunnen må prøves på en ekte telefon, fordi
emulatoren ikke har posisjon fra mobilmaster og wifi.
