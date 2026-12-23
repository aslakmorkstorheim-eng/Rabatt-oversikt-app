import type { Kategori, RåRabatt } from './typer.ts';

/**
 * Ordene som viser hva en rabatt gjelder, delt med «|» eller linjeskift. «hotell» treffer starten av et ord,
 * «*hotell» treffer også inni («fjellhotell»), og «spa!» må stå til slutt i ordet.
 */
const REGLER: (Kategori & { ord: string })[] = [
  {
    id: 'klaer',
    navn: 'Klær og sko',
    ord: `klær|*klær!|sko!|sko-|skobutikk|skotøy|sneaker|mote!|motebutikk|motekjede|dress!|dresser|undertøy|ulltøy
      sokker|strømpe!|regntøy|vernesenter|bekledning|feltklær|hansker|korsett|fretex|uff!|rens!|renseri|bubbleroom
      bik bok|cubus|dressmann|lindex|zalando|boozt|kappahl|volt!|carlings|follestad|ferner|eurosko|zizzi|ellos
      gina tricot|miinto|janusfabrikken|janus!|devold|dale of norway|brynje|northern playground|swims|brudekjole
      bunad|veske|smykke|gullsmed|klokker|urmaker|ur-optikk|gullfunn|mestergull|thune!|bjørklund|safira
      david-andersen|bagorama|kofferter|koffert!|morris!|kari traa|helly hansen|holzweiler|name it|polarn|nilson
      skoringen|ecco!|crocs|vero moda|jack & jones|hugo boss|gant!|nelly|na-kd|stayhard|asos|careofcarl
      care of carl`,
  },
  {
    id: 'sport',
    navn: 'Sport og friluft',
    ord: `sport!|sport-|sports!|sportsutstyr|sportsbutikk|sportsklær|*fiske!|friluft|sykkel|sykler|*sykkel!|*sykler!
      bike|skiutstyr|ski!|langrennsski|skiglede|skiskole|langrennskurs|skiutleie|skismøring|vinterutstyr|jakt|fiske
      sportfiske|telt!|sovepose|turutstyr|turglede|tursekk|turistforening|dnt!|våpen|ammunisjon|golf|treningstøy
      kniver|*kniver!|multiverktøy|termos|drikkeflaske|brodder|løpsfest|maraton|marathon|*løpet!|*marsjen!
      surfekurs|surf|racket|merida|xxl|anton sport|milrab|løplabbet|fjellsport|sportmann|sportsman|framsport
      topsports|skogstad|norrøna|bergans|haglöfs|swix|madshus|alpina|outnorth|addnature|evo elsykler|kajakk|kano!
      dykk|klatreutstyr|rideutstyr|horze|hööks|hodelykt|lommelykt|silva!|garmin|suunto|kikkert|stadium!
      klattermusen|stormberg|hestra|houdini|odlo|bliz|under armour|adidas|nike!|puma!|canadian outdoor|leatherman
      camelbak|hekta på tur|crispi|høyfjellsutstyr|naturkompaniet|sikringsradio|feltutstyr|fuel of norway
      fjordkraft bergen city|halite`,
  },
  {
    id: 'trening',
    navn: 'Trening',
    ord: `trening|treningssenter|*trening!|gym!|gym-|gymgrossisten|gymshark|fitnes|sky fitnes|*fitness!|friskis|bruce studios|squash|spinneriet|yoga|*yoga!|pilates|sats!|evo!|evo-
      fresh fitness|family sports|crossfit|personlig trener|svømmehall|svømming|svømmekurs|actic|3t!|spenst|sprek!
      mudo|kampsport|treningsutstyr|padel|*padel!|hitpadel|avancia|puls!|naardic|house of movement|gymo!
      proteinfabrikken|frontline academy|kraft sportssenter|aktiv365`,
  },
  {
    id: 'mat',
    navn: 'Restaurant og kafé',
    ord: `restaurant|*restaurant!|kafé|kafe!|café|cafe|caffè|pizza|*pizza!|sushi|sushibuffet|burger|*burger!|bakeri
      *bakeri!|baker!|bakevarer|konditori|kaffe!|morgenkaffe|spisested|bistro|brasseri|*brasseri!|pub!|bar!
      gastropub|diner!|kake!|kaker|catering|foodzone|middag|lunsj|festaften|kebab|gyros|taco|jafs|dolly dimple
      domino|starbucks|espresso house|kaffebrenneriet|mcdonald|big horn|dinner|mat og drikke|bevertning
      delicatessen|villa paradiso|olivia|hard rock|tgi|burger king|max burger|subway|wayne|dealpass|vinskole
      fiskeriet|fisketorg|fiskesuppe|signaturrett|crudo|lutefisk|cyclo|lervig|de bergenske|matbit|afternoon tea
      slabberas|takeaway|foodora|wolt|jacob aall|heidi’s|heidi's|førjulstid|zachariasbryggen|konditor|mat og folk`,
  },
  {
    id: 'dagligvarer',
    navn: 'Mat og dagligvarer',
    ord: `dagligvare|matkasse|*matkasse!|hellofresh|adams matkasse|godtlevert|kolonial|oda!|matvarer|matbutikk|frukt
      bleier|melk|kjøtt|sjømat|fisk!|fiskesalg|vin!|vinklubb|øl!|brus!|sjokolade|godteri|kiwi!|rema|coop!|coop-
      hverdagsvarer|medlemsbonus når du bruker handlenett|bunnpris|gårdsmat|morgenlevering|linas|marley spoon
      too good|glutenfri|diggbox|minmat|sopperi|wild fire foods|oluf lorentzen|funksjonell mat|pølsemaker|cc mat
      lerøy mat|gigaboks|kaffebox|nespresso|jacob's`,
  },
  {
    id: 'hotell',
    navn: 'Hotell og overnatting',
    ord: `hotel|*hotel!|hotell|*hotell!|*hotellet!|*hoteller!|overnatting|camping|*camping!|hytte!|hytter|*hytter!
      hytteutleie|hytteleie|feriehus|feriehjem|ferieleilighet|ferieboliger|leilighetshotell|fjellstue|motell
      signature stay|kikutstua|gjestegård|gjestehus|vandrerhjem|strawberry|scandic|thon!|radisson|citybox|clarion
      best western|de historiske|smarthotel|airbnb|booking.com|norgesbooking|hotels.com|dansommer|novasol|interhome
      feriesenter|feriepark|resort!|first camp|topcamp|hvilepust|lodge|glamping|rorbu|liseberg grand`,
  },
  {
    id: 'reise',
    navn: 'Reise og leiebil',
    ord: `reise|*reiser!|fly!|flybillett|flyreise|flytog|leiebil|bilutleie|bilferie|charter|cruise|ferje|ferge
      hurtigrut|nordkapplinje|svalbardlinje|tog!|toget!|togreise|togbillett|togstrekning|buss!|bussbillett
      bussekspress|*bussen!|parkering|kollektiv|flyplassparkering|bysykkel|overfarter|havila|color line|dfds
      fjord line|fjordline|stena line|avis!|hertz|europcar|sixt|budget!|enterprise|vy!|ticket!|ving!|tui!|apollo!
      taxi|bobil|safari|storbyferie|ferie!|feriereise|rolfs|escape travel|berg-hansen|pilegrim|fjordtours|lounge
      esim|visum|norwegian!|sas!|widerøe|hvitserk|sj nord|sembo|nazar|omio|bilkollektiv|bildeling|hyre!|getaround
      nabobil|otto!|sparksykkel|fjordcruise|temareiser|solgården|syden|go nordic`,
  },
  {
    id: 'bil',
    navn: 'Bil, båt og drivstoff',
    ord: `bil!|bil-|*bil!|biler|bilen|bilrabatt|bilpleie|bilvask|bilverksted|verksted|*verksted!|bildeler|bilglass
      bilskade|bilsikring|karosseri|servicebil|carwash|vaskegate|dekk!|dekk-|dekkservice|*megavask|dekkhotell|dekkspesialist|ringdekk
      vinterdekk|sommerdekk|felger|hjulskift|drivstoff|bensin|diesel|lading!|*lading!|hurtiglading|ladebrikke|elbil
      motorsykkel|mc!|mc-|moped|atv!|trafikkskole|kjøreopplæring|kjøreskole|kjørebok|førerkort|teoriprøve
      bestått.no|øvingsbane|glattkjøring|trackday|veihjelp|viking kontroll|bilberging|skiltsøknad|frontrute|båt
      *båt!|kalesje|sbr!|redningsselskapet|maritime|marina!|motorolje|tilhenger|henger!|takboks|skistativ|circle k
      esso!|shell!|yx!|uno-x|st1|vianor|bestdrive|euromaster|dekkmann|dekk1|first stop|dekkteam|mekonomen|meca!
      snap drive|snapdrive|autodude|autoxo|bilxtra|biltema|thule|skruvat|carglass|riis bilglass|ryds!|vibb|elton
      poleringskongen|sønnak|aviloo|bilia|watski|volvo|toyota|bertel|møller bil|jeep|smart!|ford!|peugeot|kia!
      hyundai|nissan|mazda|polestar|tesla|bmw|mini!|mercedes|citroën|opel|fiat!|alfa romeo|xpeng|can-am|würth
      bileier|eu-kontroll|speedtest|bompenge|autopuls|gjermundsen auto`,
  },
  {
    id: 'opplevelser',
    navn: 'Opplevelser og kultur',
    ord: `opplevelse|*opplevelse!|kino|*kino!|film!|filmweb|filmfestival|*filmer!|teater|teatret|teateret|*teater!
      *teatret!|konsert|*konsert!|konserthus|festival|*festival!|*festivalen!|jazz|*jazz!|museum|*museum!|*museet!
      museet|folkemuseum|musikal|opera|ballett|ballet|forestilling|show!|revy|utstilling|galleri|kunst|*kunst!
      billett|inngang!|inngangsbillett|fornøyelsespark|badeland|badeanlegg|*badet!|klatrepark|klatring|alpinsenter
      *alpinsenter!|skisenter|*skisenter!|heiskort|skipass|skitrekk|håndball|fotball|ishockey|hockey!|kamp!|kamper
      hjemmekamp|sesongkort|supporter|vitensenter|science center|akvari|aquarium|akvariet|legoland|tusenfryd
      kongeparken|liseberg|tivoli|hunderfossen|bowling|minigolf|escape room|go-kart|gokart|trampoline|flipzone
      skyland|hopping|lekeland|høyt og|badstu|sauna|booksauna|båttur|by boat|elvepadling|rafting|omvisning|slott!
      *slottet!|zoo!|sommarland|sommerland|adventure|outdoor activity|kulturtilbud|vindtunnel|megazone
      fangene på fortet|kollensvevet|vilvite|kaninlandet|ulriken643|stand up|standup|humor|kulturhus|kultursenter
      litteraturhus|litfest|rock club|scene!|scener!|*scenen!|scenesamtale|arena!|maihaugen|holmenkolldag
      bislett games|damer!|*damer!|fk!|ballklubb|eliteserien|toppserien|obos-ligaen|e-sport|aktivitetspark|skileik
      fredssenter|munch|norsk luftfartsmuseum|playground|the magic of|book of mormon|psykodrama|dnb arena
      grieghallen|stavangeren!|usf verftet|ole bull|domkirke|korskirken|premiere:|oktoberfest|juledans|langfredag
      viaplay|sf anytime|strim!|strømmetjeneste|netflix|aqualan|sommerkonsert|beck live|musikk-miljø|mineralpark
      fjellheisen|strykekvartett|musikkopplevelse|lykkeland`,
  },
  {
    id: 'hjem',
    navn: 'Hjem, hage og gaver',
    ord: `møbel|møbler|*møbler!|møbelring|interiør|*interiør!|seng!|senger|madrass|sofa|dyner|puter|sengetøy|tekstil
      gardin|tepper|teppe!|belysning|*belysning!|lampe|glassverk|glass!|porselen|porselæn|servise|bestikk
      kjøkkenutstyr|hvitevare|oppvaskmaskin|støvsuger|matlagingsutstyr|blomst|*blomster!|hage|*hage!|kastanjehagen
      gardenbox|plante|dyrkeutstyr|frø!|georginer|gressklipper|robotklipper|gave!|gaver|gavekort|gaveartikler
      julegave|bilder!|ramme!|rammer|lerret|bohus|skeidar|fagmøbler|jysk|princess|kid!|kitchn|tilbords
      christiania glas|hadeland|høie|jotex|nordic nest|homeroom|royal design|newport|lunehjem|home and cottage
      home & cottage|slettvoll|bolia|ekornes|stressless|wonderland|hødnebø|interflora|mester grønn|plantasjen
      floriss|euroflorist|lampemesteren|lampehuset|elon!|skousen|kärcher|karcher|dyson|electrolux|aeg!|lyreco
      kontorutstyr|kontorrekvisita|kontormøbler|utstyr til kontor|beredskap|krisesikker|espegard|brusletto
      husqvarna|panduro|søstrene|flying tiger|nille|clas ohlson|designtorget|enklere liv|smartasaker|coolstuff
      smartphoto|japan photo|fotobok|fotoknudsen|garn!|strikke|håndarbeid|husfliden|husflid|broderi|ullvare
      spinneri|sømsenter|symaskin|kremmerhuset|kunsthåndverk|hobby|grill!`,
  },
  {
    id: 'bolig',
    navn: 'Bolig og håndverkere',
    ord: `bygg!|byggevare|byggeren|byggmester|byggmakker|byggtorget|bygger'n|byggservice|byggvask|bygg-|monter!|montér
      maxbo|xl-bygg|xl bygg|optimera|obs bygg|elektriker|elektriske|elektro|elektroinstallasjon|elektromateriell
      elinstallasjon|installasjonsmateriell|installasjon!|elkontroll|el-sjekk|elsjekk|el-proffen|el-team
      el sikkerhet|el. materiell|elfag|rørlegger|*rør!|rør!|rørservice|rørkjøp|røropplegg|vvs|varme!|varmefag
      varmepumpe|ventilasjon|maling|maler!|malermester|malerservice|malerbua|fargehandel|farvehandel|*farvehandel!
      fargerike|happy homes|nordsjø!|jotun!|beis|tapet|flis|*flis!|modena|parkett|gulv|*gulv!|belegg|baderom|bad og
      kjøkken|*kjøkken!|garderobe|strai|sigdal|kvik!|hth|norema|ikea!|vindu|*vinduet!|dør!|dører|garasje|*garasjen!
      industriport|assa abloy|markise|*markiser!|solskjerming|persienne|vindux|fasade|tak!|taktekk|takstein
      blikkenslager|isolasjon|solcelle|solenergi|peis|*peis!|ildsted|vedovn|ovner!|varmtvann|verktøy!|verktøy.no
      maskinutleie|personløftere|liftutleie|cramo|ramirent|utleie as|håndverk!|håndverkere|snekker|tømrer|oppussing
      arkitekt|boligstyling|flytte|flytting|transport!|transport as|samlesentral|lager!|lagring|mellomlagring
      minilager|lagerboks|container|avfall|recycling|miljøpark|miljøservice|renhold|vaskehjelp|rengjøring|rundvask
      vaktmester|vaktselskap|citymaid|renovering|innglassing|lås!|låse|låssenter|certego|alarm|*alarm!|boligalarm
      sikkerhet!|verisure|sector alarm|homely|brannvern|brannsikring|brannutstyr|røykvarsler|radon|luftkvalitet
      muggsopp|taksering|takst!|boligsalg|energirådgiv|energimerk|strømspar|skadedyr|anticimex|snømåking|comfort!
      bademiljø|flisekompaniet|right price|flügger|jernia|luxaflex|kjells|glassmester|bravida|caverion
      scandic markiser|depositumskonto|utleie!|timepris|timeprisen|vann og avløp|avløp|hytteforbund|cordwood
      ladeskap|jm hansen|gass!|polygon|kanalrens|pust ren luft|renovasjon|sig. halvorsen|pr. time|extralageret
      proserve|keo!|kvikk|østbø`,
  },
  {
    id: 'elektronikk',
    navn: 'Elektronikk og mobil',
    ord: `elektronikk|*elektronikk!|data!|datamaskin|dataredning|dataservice|pc!|pc-|laptop|macbook|ipad|iphone|samsung
      lenovo|hp!|dell!|asus!|acer!|skjermer|myscreens|hodetelefon|headset|høyttaler|tv!|kamera|foto!|foto.no|mobil!
      mobil-|*mobil!|mobilrabatt|mobilabonnement|mobiltelefon|mobildeksel|telefon!|bredbånd|*bredbånd!|internett
      fiber!|telenor|telia|ice!|talkmore|chilimobil|onecall|elkjøp|power!|komplett.no|netonnet|dustin|multicom
      eplehuset|printer|blekk|skriver!|programvare|software|antivirus|*vpn!|f-secure|norton|kaspersky|avast
      microsoft|adobe|vpn|close up|sonos|bose!|webhosting|razer|signal!|signal/altibox|altibox|warnme|ki-journal
      ki-plattform|tale-til-tekst|ai-assistent|batteributikk|id-tyveri|spill!|gaming|playstation|humac
      lofotkraft bredbånd|trøndelagkraft mobil|fjordkraft mobil`,
  },
  {
    id: 'helse',
    navn: 'Helse og velvære',
    ord: `helse|*helse!|lege!|legetime|legevakt|legekonsult|legehjelp|videolege|tannlege|tann|oris!|colosseum|briller!
      *briller!|smartbriller|brille!|brilleland|optiker|optikk!|optik!|optiske!|optical|synsenter|synsprøve
      synstest|synshjelp|*linser!|linsebyt|specsavers|synsam|interoptik|c-optikk|krogh optikk|apotek|*apotek!
      e-apotek|hudpleie|hud!|hudlege|hudklinikk|kosmetikk|sminke|makeup|parfyme|skjønnhet|velvære|spa!|massasje
      fysioterap|fysiopartner|kiropraktor|kiropraktikk|naprapat|osteopat|akupunktur|manuellterap|psykolog
      onlinepsykolog|terapi|frisør|*frisør!|klipp!|hårpleie|hårklipp|hårstudio|hair!|fotpleie|vita!|kicks!|lyko
      blivakker|cocopanda|kondomeriet|kosttilskudd|kosthold|vitamin|omega|farmasiet|skincare|*såpen!|lysbehandling
      infrarød|gynekolog|sårklinikk|kry!|høreapparat|hørsel|audiograf|hjertestarter|førstehjelp|vaksine|øyelaser
      memira|bedriftshelse|dr.dropin|dr. dropin|volvat|aleris|mindfulness|roede|rehabilitering|helsesjekk|blodprøve
      hudlaser|kurbad|hjelpemid|støttestrømper|tannbørste|legionella|askin|engangskjøp|clinique`,
  },
  {
    id: 'boker',
    navn: 'Bøker, aviser og kurs',
    ord: `bok!|bøker|*bøker!|bokhandel|bokklubb|lydbok|lydbøker|lydboktjeneste|e-bok|storytel|nextory|bookbeat|fabel!
      norli|ark!|akademika|notabene|libris|*håndbok!|*håndboka!|aviser|avisabonnement|magasin|blad!|blader!|bladet
      tidsskrift|ukeblad|nyheter|publikasjoner|podkast|podcast|noter!|notemapper|kurs|*kurs!|*kurset!|utdanning
      studie|studier|nettstudie|nki!|nettskole|fagskole|høyskole|høgskole|handelshøyskole|eksamen|enkeleksamen
      enkeltemner|executive|skolepenger|sertifisering|webinar|seminar|mentor|coaching|karriere|jobbsøk|språkkurs
      lær språk|privatist|sonans|bjørknes|noroff|duolingo|leksehjelp|foredrag|faglitteratur|forlag|*forlaget!
      morgenbladet|kompetanse!|digital læring|faglig påfyll|akademi|aftenposten!|dn!|dagens næringsliv
      dagens perspektiv|klassekampen|dagsavisen|vg!|dagbladet|bibliotek|leksikon|hefter|heftene|vårt land
      tu og digi|shifter|ledernytt|lederunivers|juridika|kristiania!|lexia education|utdannet.no|nhh|videocation
      medeasy|neak|gymglish|seniorun|raulandsakademiet|førerutvikling|norsk elektronisk legehåndbok|kartlegging
      *magasin!|cvapp`,
  },
  {
    id: 'barn',
    navn: 'Barn og familie',
    ord: `barnevogn|barneutstyr|babyutstyr|baby!|barnehage|leker|*leker!|lekia|ringo!|brio!|barneklær|babyshop
      barnas hus|gravid|barsel|lekebutikk|barnebursdag|barnesete|bilstol|uppababy|owlet`,
  },
  {
    id: 'dyr',
    navn: 'Dyr og landbruk',
    ord: `hund!|hunde|hunden|valp|katt!|katte|kjæledyr|dyre|dyreforsikring|veterinær|dyrlege|musti|buddy!|felleskjøpet
      fôr!|hest!|hester|landbruk|bonde|traktor|husdyr|birøkt|saueh|øremerke|såvare|gjødsel|skogbruk|motorsag|geno!
      nortura|id-merk|dogwear|petxl|din beste venn`,
  },
  {
    id: 'bank',
    navn: 'Bank og forsikring',
    ord: `bank|*bank!|*banken!|boliglån|billån|lån!|lånerente|rente!|sparing|sparekonto|pensjon!|pensjons|fond!|aksje
      kredittkort|valuta|forsikring|*forsikring!|*forsikringer!|reiseforsikring|helseforsikring
      bobil- og caravanforsikring|mc-forsikring|båtforsikring|bilforsikring|advokatforsikring|skade- og|forsikre
      gjensidige|tryg!|if!|storebrand|fremtind|frende|codan|kron!|nordnet|sbanken|dnb!|nordea|sparebank|sparbank
      eika!|watercircles|agria|gouda|europeiske|cashback|kjøpeutbytte|kundeutbytte|regnskap|*regnskap!|fiken|conta!
      visma!|skatt!|inkasso|refinansiering|livsforsikring|uføre|egenandel|løyvegaranti|alle kjøp|miniforetak`,
  },
  {
    id: 'strom',
    navn: 'Strøm og energi',
    ord: `strøm!|strøm-|strøm:|strømavtale|medlemsstrøm|spotpris|kraft!|*kraft!|kraftriket|fjordkraft|tibber
      norgesenergi|fortum|energi!|ladeboks|hjemmelade|ladestasjon|zaptec|easee|elbillader|slipper!|nte!|neas!|lyse!
      propan|lpg|flogas|nippon|strømforbruk`,
  },
  {
    id: 'jus',
    navn: 'Advokat og eiendomsmegler',
    ord: `advokat|*advokat!|juridisk|jurist|juss|jus!|privatrettslig|legal24|testament|arv!|samboerkontrakt|ektepakt
      legalis|eurojuris|help forsikring|codex|eiendomsmegl|eiendom!|megler|*megler!|*megling!|megling|krogsveen
      proffoppgjør|salgsoppdrag|selgvia|deleie|leie til eie|forkjøpsrett|rekve pleym|gravferd|begravelse|gravstein
      fonus|jølstad|fremtidsfullmakt|rettshjelp|livets hus|dnb eiendom`,
  },
];

const ANNET: Kategori = { id: 'annet', navn: 'Annet' };

/** Overskriftene når appen sorterer etter kategori. */
export const kategorier: Kategori[] = [...REGLER.map(({ id, navn }) => ({ id, navn })), ANNET];

/** Noen kilder oppgir kategorien i adressen. */
const ADRESSER: [RegExp, string][] = [
  [/\/boeker\//, 'boker'],
  [/\/(elektronikk|tjenester\/(internett|mobilabonnement))\//, 'elektronikk'],
  [/\/tjenester\/strom\//, 'strom'],
  [/\/hybelen\//, 'hjem'],
  [/\/mat\/dyremat\//, 'dyr'],
  [/\/mat\/takeaway\//, 'mat'],
  [/\/mote\//, 'klaer'],
  [/\/velvaere\/trening-friluft\//, 'sport'],
  [/\/(velvaere|mat\/helsekost|medlemsfordel\/helse)\//, 'helse'],
  [/\/(reise|leiebil)\//, 'reise'],
];

/** Hva en rabatt trolig gjelder når verken tittel eller tekst røper det. */
const VANLIGST: Record<string, string> = {
  njff: 'sport',
  skiforeningen: 'sport',
  syklistforeningen: 'sport',
  knbf: 'bil',
  kna: 'bil',
  redningsselskapet: 'bil',
  amcar: 'bil',
  hageselskapet: 'hjem',
  husflidslaget: 'hjem',
  nkk: 'dyr',
  aftenposten: 'opplevelser',
  'bergens-tidende': 'opplevelser',
  'stavanger-aftenblad': 'opplevelser',
  fedrelandsvennen: 'opplevelser',
  agderposten: 'opplevelser',
  'haugaland-kraft': 'opplevelser',
};

const tilRegel = (ord: string) =>
  new RegExp(
    ord
      .split(/[|\n]/)
      .map((o) => {
        const [, inni, kjerne, slutt] = o.trim().match(/^(\*?)(.*?)(!?)$/)!;
        const tekst = kjerne!.replace(/[.*+?^${}()[\]\\]/g, '\\$&');
        return `${inni ? '' : '(?<![\\p{L}\\d])'}${tekst}${slutt ? '(?![\\p{L}\\d])' : ''}`;
      })
      .join('|'),
    'giu',
  );
const regler = REGLER.map(({ id, ord }) => ({ id, regel: tilRegel(ord) }));

/** Kategorien til det første ordet som røper hva teksten handler om. Starter to på samme sted, vinner det lengste. */
function førsteTreff(tekst: string): string | null {
  let beste = { id: null as string | null, sted: Infinity, lengde: 0 };
  for (const { id, regel } of regler) {
    for (const { index: sted, 0: treff } of tekst.matchAll(regel)) {
      if (sted > beste.sted) break;
      if (sted < beste.sted || treff.length > beste.lengde) beste = { id, sted, lengde: treff.length };
    }
  }
  return beste.id;
}

/** Hva rabatten gjelder. Kategorien til butikken går foran det teksten tyder på. */
export function finnKategori(
  { tittel, beskrivelse, url }: Pick<RåRabatt, 'tittel' | 'beskrivelse' | 'url'>,
  programId: string,
  avButikken?: string,
): string {
  return (
    avButikken ??
    førsteTreff(tittel) ??
    ADRESSER.find(([adresse]) => adresse.test(url))?.[1] ??
    førsteTreff(beskrivelse) ??
    VANLIGST[programId] ??
    ANNET.id
  );
}
