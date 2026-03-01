const http = require('http');
const PORT = 3471;

// ─── Recommendation Logic ───────────────────────────────────────────────────

function recommend(data) {
  const { founders, revenue, capital, liability, experience } = data;
  let scores = { ef: 0, ab: 0, hb: 0 };

  // Founders
  if (founders === '1') { scores.ef += 3; scores.ab += 1; }
  if (founders === '2-4') { scores.hb += 3; scores.ab += 2; }
  if (founders === '5+') { scores.ab += 3; }

  // Revenue
  if (revenue === 'under80') { scores.ef += 3; }
  if (revenue === '80-500') { scores.ef += 2; scores.ab += 1; }
  if (revenue === '500-3m') { scores.ab += 2; scores.ef += 1; }
  if (revenue === 'over3m') { scores.ab += 4; }

  // Capital
  if (capital === 'none' || capital === 'little') { scores.ef += 2; scores.hb += 1; }
  if (capital === 'yes50') { scores.ab += 1; scores.ef += 1; }
  if (capital === 'over25k') { scores.ab += 3; }

  // Liability
  if (liability === 'yes') { scores.ab += 4; }
  if (liability === 'no') { scores.ef += 2; scores.hb += 1; }

  // Experience
  if (experience === 'none') { scores.ef += 1; }
  if (experience === '10plus') { scores.ab += 1; }

  // HB only valid for 2+ founders
  if (founders === '1') { scores.hb = -100; }

  // AB needs capital
  if (capital === 'none' || capital === 'little') { scores.ab -= 2; }

  let best = 'ef';
  if (scores.ab > scores[best]) best = 'ab';
  if (scores.hb > scores[best]) best = 'hb';

  return { recommended: best, scores };
}

// ─── Data: Registration guides ──────────────────────────────────────────────

const regGuides = {
  ef: [
    { step: 'Anmal till Skatteverket', desc: 'Ansok om F-skatt och momsregistrering via verksamt.se. Helt gratis.', time: '1-2 dagar', cost: '0 kr' },
    { step: 'Valj och skydda foretagsnamn (frivilligt)', desc: 'Registrera firmanamn hos Bolagsverket for att skydda det.', time: '1-2 veckor', cost: '1 100 kr (frivilligt)' },
    { step: 'Oppna foretagskonto', desc: 'Oppna ett separat bankkonto for foretaget. Manga banker erbjuder kostnadsfria foretagskonton.', time: '1-3 dagar', cost: '0-200 kr/man' },
    { step: 'Ordna bokforing', desc: 'Valj bokforingsprogram (Fortnox, Visma, etc.) eller anlita redovisningskonsult.', time: '1 dag', cost: '0-500 kr/man' },
    { step: 'Teckna forsakring', desc: 'Foretagsforsakring, ansvarsforsakring och ev. branschspecifik forsakring.', time: '1-2 dagar', cost: '500-2000 kr/man' },
    { step: 'Borja fakturera!', desc: 'Du ar nu redo att starta din verksamhet och skicka din forsta faktura.', time: '-', cost: '-' }
  ],
  ab: [
    { step: 'Upprata stiftelseurkund', desc: 'Formellt dokument som beskriver bolagsbildningen. Maste skrivas under av alla stiftare.', time: '1 dag', cost: '0 kr' },
    { step: 'Upprata bolagsordning', desc: 'Reglerar bolagets verksamhet, aktiekapital, styrelse m.m.', time: '1 dag', cost: '0 kr' },
    { step: 'Satt in aktiekapital', desc: 'Minst 25 000 kr satt in pa ett nyoppnat bankkonto. Banken utfardar intyg.', time: '1-5 dagar', cost: '25 000 kr (kapital)' },
    { step: 'Registrera hos Bolagsverket', desc: 'Anmal via verksamt.se (e-anmalan). Bifoga stiftelseurkund och bankintyg.', time: '1-3 veckor', cost: '2 200 kr' },
    { step: 'Registrera hos Skatteverket', desc: 'Ansok om F-skatt, momsregistrering och arbetsgivarregistrering.', time: '1-2 veckor', cost: '0 kr' },
    { step: 'Teckna forsakringar', desc: 'Foretagsforsakring, styrelseansvarsforsakring, ev. tjanstepension.', time: '1-2 dagar', cost: '1000-3000 kr/man' },
    { step: 'Ordna bokforing och revision', desc: 'AB har bokforingsskyldighet. Storre AB maste ha revisor.', time: '1 dag', cost: '1000-5000 kr/man' },
    { step: 'Oppna foretagskonto', desc: 'Foretagskonto i bolagets namn efter registrering.', time: '1-3 dagar', cost: '0-300 kr/man' }
  ],
  hb: [
    { step: 'Upprata bolagsavtal', desc: 'Skriftligt avtal mellan alla bolagsman. Reglerar insatser, vinst/forlust, ansvar.', time: '1-3 dagar', cost: '0 kr' },
    { step: 'Registrera hos Bolagsverket', desc: 'Obligatorisk registrering for handelsbolag.', time: '1-3 veckor', cost: '1 100 kr' },
    { step: 'Registrera hos Skatteverket', desc: 'Ansok om F-skatt och momsregistrering via verksamt.se.', time: '1-2 veckor', cost: '0 kr' },
    { step: 'Oppna foretagskonto', desc: 'Bankkonto i handelsbolagets namn.', time: '1-3 dagar', cost: '0-200 kr/man' },
    { step: 'Ordna bokforing', desc: 'Handelsbolag har bokforingsskyldighet.', time: '1 dag', cost: '500-2000 kr/man' },
    { step: 'Teckna forsakringar', desc: 'Foretagsforsakring och ansvarsforsakring for alla bolagsman.', time: '1-2 dagar', cost: '500-2000 kr/man' }
  ]
};

// ─── Data: Documents ────────────────────────────────────────────────────────

const documents = {
  ef: [
    {
      title: 'Verksamhetsbeskrivning',
      content: `VERKSAMHETSBESKRIVNING

Foretagets namn: [FORETAGSNAMN]
Innehavare: [DITT NAMN]
Personnummer: [PERSONNUMMER]
Adress: [ADRESS]

Verksamhetsbeskrivning:
[BESKRIV DIN VERKSAMHETSIDEE HAR - VAD DU SHALL GORA, VILKA TJANSTER/PRODUKTER DU ERBJUDER]

Malgrupp:
[VILKA AR DINA KUNDER? PRIVATPERSONER, FORETAG, BADA?]

Planerad start: [DATUM]
Forvantat forsta aret:
- Beraknad omsattning: [BELOPP] kr
- Beraknade kostnader: [BELOPP] kr

Undertecknat:
[DITT NAMN]
[DATUM]`
    },
    {
      title: 'F-skatt motivering',
      content: `MOTIVERING FOR F-SKATTSEDEL

Till Skatteverket

Undertecknad, [DITT NAMN], personnummer [PERSONNUMMER], ansker harmed om godkannande for F-skatt.

Jag avser att bedriva naringsverksamhet i form av enskild firma med foljande inriktning:
[VERKSAMHETSBESKRIVNING]

Verksamheten uppfyller kriterierna for naringsverksamhet:
- Sjalvstandighet: Jag utfor arbete sjalvstandigt och bestammer sjalv over mitt arbete
- Varaktighet: Verksamheten ar tankad att bedrivas lopande
- Vinstsyfte: Verksamheten bedrivs i syfte att generera vinst

Jag planerar att ha flera uppdragsgivare och bade marknadsfor mig och star for egna verktyg/material.

Forvantat antal uppdragsgivare forsta aret: [ANTAL]
Beraknad omsattning: [BELOPP] kr

Med vanlig halsning,
[DITT NAMN]
[DATUM]`
    }
  ],
  ab: [
    {
      title: 'Bolagsordning (mall)',
      content: `BOLAGSORDNING FOR [BOLAGSNAMN] AB

1. Firma
Bolagets firma ar [BOLAGSNAMN] AB.

2. Sate
Styrelsen har sitt sate i [KOMMUN] kommun.

3. Verksamhet
Bolaget ska bedriva [VERKSAMHETSBESKRIVNING] samt darmed forenlig verksamhet.

4. Aktiekapital
Aktiekapitalet ska vara lagst 25 000 kronor och hogst 100 000 kronor.

5. Antal aktier
Antalet aktier ska vara lagst 250 och hogst 1 000.

6. Styrelse
Styrelsen ska besta av 1-3 ledamoter med 0-1 suppleanter.

7. Revisor
Bolaget ska inte ha nagon revisor.
(Obs: Storre bolag kan behova revisor enligt lag)

8. Rakenskap
Bolagets rakenskapsar ska vara kalenderaret.

9. Arsstamma
Ordinarie bolagsstamma ska hallas inom sex manader efter rakenskapsarets utgong.

Pa arsstamman ska foljande arenden behandlas:
a) Val av ordforande vid stamman
b) Uppratande av rostlangd
c) Godkannande av dagordning
d) Val av en eller tva justeringspersoner
e) Frage om stamman blivit behorigen sammankallad
f) Framlaggande av arsredovisning
g) Beslut om faststallelse av resultatrakning och balansrakning
h) Beslut om dispositioner av bolagets vinst eller forlust
i) Beslut om ansvarsfrihet for styrelseledamoter
j) Val av styrelse och eventuell revisor
k) Annat arende som ankommer pa stamman enligt aktiebolagslagen

Antagen den [DATUM]`
    },
    {
      title: 'Stiftelseurkund (mall)',
      content: `STIFTELSEURKUND

Undertecknade stiftare beslutar harmed att bilda ett aktiebolag enligt foljande:

1. Firma: [BOLAGSNAMN] AB
2. Sate: [KOMMUN] kommun

3. Stiftare och aktieteckning:
[NAMN 1], personnummer [PERSONNUMMER], tecknar [ANTAL] aktier till kurs [BELOPP] kr/st
[NAMN 2], personnummer [PERSONNUMMER], tecknar [ANTAL] aktier till kurs [BELOPP] kr/st

4. Totalt aktiekapital: [BELOPP] kr
   Antal aktier: [ANTAL]
   Kvotvarde per aktie: [BELOPP] kr

5. Aktierna ska betalas kontant senast [DATUM]

6. Styrelse:
   Ordinarie ledamot: [NAMN], personnummer [PERSONNUMMER]
   (lagg till fler vid behov)

7. Bolagsordning:
   Bolagsordningen bifogas som bilaga 1.

8. Beraknade kostnader for bolagsbildningen:
   - Registreringsavgift Bolagsverket: 2 200 kr
   - Ovriga kostnader: [BELOPP] kr

9. Bolaget ska erlagna kostnader for bolagsbildningen upp till [BELOPP] kr.

Ort: [ORT]
Datum: [DATUM]

Stiftarnas underskrifter:

____________________      ____________________
[NAMN 1]                  [NAMN 2]`
    },
    {
      title: 'Aktieagaravtal (mall)',
      content: `AKTIEAGARAVTAL

Parter:
1. [NAMN 1], personnummer [PERSONNUMMER] ("Part 1")
2. [NAMN 2], personnummer [PERSONNUMMER] ("Part 2")

gemensamt kallade "Agarna" och var for sig "Agare"

avseende [BOLAGSNAMN] AB, org.nr [ORG.NR] ("Bolaget")

1. BAKGRUND
Agarna ager samtliga aktier i Bolaget fordelat enligt foljande:
- Part 1: [ANTAL] aktier ([XX]%)
- Part 2: [ANTAL] aktier ([XX]%)

2. VERKSAMHET
Bolaget ska bedriva [VERKSAMHETSBESKRIVNING].

3. STYRELSE OCH LEDNING
Styrelsen ska besta av [ANTAL] ledamoter.
Part 1 har ratt att utse [ANTAL] ledamot/er.
Part 2 har ratt att utse [ANTAL] ledamot/er.

4. ARBETSINSATS
Samtliga Agare forväntas arbeta heltid i Bolaget om inte annat overenskoms.

5. LON OCH UTDELNING
Lon till Agarna ska beslutas av styrelsen.
Utdelning ska ske pro rata i forhallande till aktieinnehav.

6. HEMBUDSSKYLDIGHET
Om en Agare vill salja sina aktier ska dessa forst erbjudas ovriga Agare till marknadsvarde.
Ovriga Agare har [30] dagar pa sig att svara.

7. KONKURRENSKLAUSUL
Agare far inte bedriva konkurrerande verksamhet under tiden som aktieagare och [12] manader darefter.

8. TVISTELÖSNING
Tvist i anledning av detta avtal ska slutligt avgoras genom skiljedom / allmän domstol.

Ort: [ORT]
Datum: [DATUM]

____________________      ____________________
[NAMN 1]                  [NAMN 2]`
    }
  ],
  hb: [
    {
      title: 'Bolagsavtal (mall)',
      content: `BOLAGSAVTAL FOR HANDELSBOLAG

1. PARTER OCH BOLAG
Foljande personer bildar harmed ett handelsbolag:

Bolagsman 1: [NAMN], personnummer [PERSONNUMMER], adress [ADRESS]
Bolagsman 2: [NAMN], personnummer [PERSONNUMMER], adress [ADRESS]

Bolagets firma: [FORETAGSNAMN] HB
Satetort: [KOMMUN]

2. VERKSAMHET
Bolaget ska bedriva [VERKSAMHETSBESKRIVNING].

3. INSATSER
Bolagsman 1 satter in [BELOPP] kr kontant samt [EVENTUELL ARBETINSATS]
Bolagsman 2 satter in [BELOPP] kr kontant samt [EVENTUELL ARBETINSATS]

4. VINST- OCH FORLUSTFORDELNING
Vinst och forlust fordelas enligt foljande:
- Bolagsman 1: [XX]%
- Bolagsman 2: [XX]%

5. ARBETSFORDELNING
[BESKRIV VEM SOM GOR VAD I BOLAGET]

6. FIRMATECKNING
Bolaget firmatecknas av bolagsmännen var for sig / gemensamt.

7. UTTAG OCH LON
Bolagsmännen har ratt att gora manatliga uttag om hogst [BELOPP] kr vardera.

8. RAKENSKAP
Bolaget ska ha kalenderaret som rakenskapsar.
[NAMN] ansvarar for att lopande bokforing sker.

9. UPPSAGNING
Bolagsmannen har ratt att saga upp avtalet med [6] manaders uppsagningstid.
Vid uppsagning har ovriga bolagsman ratt att overtaga den avgaendes andel till bokfort varde.

10. TVIST
Tvist angaende detta avtal ska losas genom forhandling i forsta hand, och genom allmän domstol i andra hand.

Ort: [ORT]
Datum: [DATUM]

____________________      ____________________
[BOLAGSMAN 1]             [BOLAGSMAN 2]`
    }
  ]
};

// ─── Data: Cost calculations ────────────────────────────────────────────────

function getCosts(form, revenue, founders) {
  const costs = { registration: [], firstYear: [], monthly: [], tax: [] };

  if (form === 'ef') {
    costs.registration = [
      { item: 'Registrering Skatteverket (F-skatt, moms)', amount: '0 kr' },
      { item: 'Firmanamn Bolagsverket (frivilligt)', amount: '1 100 kr' },
      { item: 'Foretagskonto (oppning)', amount: '0 kr' }
    ];
    costs.firstYear = [
      { item: 'Bokforingsprogram', amount: '0 - 2 000 kr' },
      { item: 'Foretagsforsakring', amount: '3 000 - 15 000 kr' },
      { item: 'Redovisningskonsult (valfritt)', amount: '5 000 - 20 000 kr' },
      { item: 'Hemsida/domän', amount: '500 - 3 000 kr' },
      { item: 'Marknadsföring', amount: '0 - 10 000 kr' }
    ];
    costs.monthly = [
      { item: 'Bokforingsprogram', amount: '0 - 200 kr' },
      { item: 'Foretagsforsakring', amount: '250 - 1 250 kr' },
      { item: 'Bankkonto', amount: '0 - 200 kr' },
      { item: 'Telefon/internet', amount: '300 - 800 kr' }
    ];
    costs.tax = [
      { item: 'Egenavgifter', rate: '28,97%', note: 'Pa overskottet i verksamheten' },
      { item: 'Kommunalskatt', rate: '~32%', note: 'Pa beskattninsbar inkomst' },
      { item: 'Statlig skatt', rate: '20%', note: 'Pa inkomst over 598 500 kr (2025)' },
      { item: 'Moms (vanlig)', rate: '25%', note: 'Vissa varor/tjanster 12% eller 6%' },
      { item: 'Momsgrans', rate: '-', note: 'Under 80 000 kr omsattning kan du valja bort moms' }
    ];
  } else if (form === 'ab') {
    costs.registration = [
      { item: 'Registrering Bolagsverket (e-anmalan)', amount: '2 200 kr' },
      { item: 'Aktiekapital (minimum)', amount: '25 000 kr' },
      { item: 'Registrering Skatteverket', amount: '0 kr' },
      { item: 'Bankkonto och bankintyg', amount: '0 - 500 kr' }
    ];
    costs.firstYear = [
      { item: 'Bokforing och redovisning', amount: '10 000 - 50 000 kr' },
      { item: 'Foretagsforsakring', amount: '5 000 - 20 000 kr' },
      { item: 'Revision (om krav)', amount: '10 000 - 30 000 kr' },
      { item: 'Hemsida/doman', amount: '500 - 5 000 kr' },
      { item: 'Marknadsföring', amount: '0 - 20 000 kr' }
    ];
    costs.monthly = [
      { item: 'Bokforing/redovisning', amount: '1 000 - 5 000 kr' },
      { item: 'Foretagsforsakring', amount: '400 - 1 700 kr' },
      { item: 'Bankkonto', amount: '100 - 300 kr' },
      { item: 'Telefon/internet', amount: '300 - 800 kr' },
      { item: 'Kontorsplats (valfritt)', amount: '2 000 - 8 000 kr' }
    ];
    costs.tax = [
      { item: 'Bolagsskatt', rate: '20,6%', note: 'Pa bolagets vinst' },
      { item: 'Arbetsgivaravgift', rate: '31,42%', note: 'Pa loner (inkl. din egen)' },
      { item: 'Kapitalskatt pa utdelning', rate: '20%', note: 'K10-regler for fagamansbolag' },
      { item: 'Moms (vanlig)', rate: '25%', note: 'Vissa varor/tjanster 12% eller 6%' }
    ];
  } else {
    costs.registration = [
      { item: 'Registrering Bolagsverket', amount: '1 100 kr' },
      { item: 'Registrering Skatteverket', amount: '0 kr' }
    ];
    costs.firstYear = [
      { item: 'Bokforingsprogram/redovisning', amount: '5 000 - 30 000 kr' },
      { item: 'Foretagsforsakring', amount: '4 000 - 18 000 kr' },
      { item: 'Hemsida/doman', amount: '500 - 3 000 kr' },
      { item: 'Marknadsföring', amount: '0 - 10 000 kr' }
    ];
    costs.monthly = [
      { item: 'Bokforing', amount: '500 - 2 000 kr' },
      { item: 'Foretagsforsakring', amount: '350 - 1 500 kr' },
      { item: 'Bankkonto', amount: '0 - 200 kr' },
      { item: 'Telefon/internet', amount: '300 - 800 kr' }
    ];
    costs.tax = [
      { item: 'Egenavgifter (per bolagsman)', rate: '28,97%', note: 'Pa varje bolagsmans andel' },
      { item: 'Kommunalskatt', rate: '~32%', note: 'Pa beskattninsbar inkomst' },
      { item: 'Statlig skatt', rate: '20%', note: 'Pa inkomst over 598 500 kr' },
      { item: 'Moms (vanlig)', rate: '25%', note: 'Vissa varor/tjanster 12% eller 6%' }
    ];
  }
  return costs;
}

// ─── Data: F-skatt & Moms ───────────────────────────────────────────────────

function getFskattMoms(form, branch) {
  const info = {};
  info.fskatt = {
    title: 'F-skatt (Foretagarskatt)',
    items: [
      'F-skatt innebar att du sjalv ansvarar for att betala skatter och avgifter pa dina inkomster.',
      'Du ansker om F-skatt hos Skatteverket via verksamt.se.',
      'Med F-skatt slipper dina kunder dra skatt pa betalningen till dig.',
      'Utan F-skatt maste kunden gora skatteavdrag - manga foretag vill inte anlita nagon utan F-skatt.',
      'Godkannande kraver att du bedriver (eller ska bedriva) naringsverksamhet med sjalvstandighet, varaktighet och vinstsyfte.'
    ]
  };
  info.moms = {
    title: 'Momsregistrering',
    items: [
      'Moms (mervardeskatt) ar en skatt pa varor och tjanster. Normalt 25%, reducerad 12% (livsmedel, hotell) eller 6% (bocker, kultur).',
      'Om din omsattning understiger 80 000 kr per ar kan du valja att INTE momsregistrera dig.',
      'Over 80 000 kr ar momsregistrering obligatorisk.',
      'Momsperioder: arsmoms (under 1 mkr), kvartalsmoms (1-40 mkr), manadsmoms (over 40 mkr).',
      'Du deklarerar moms i momsdeklarationen och betalar mellanskillnaden mellan utaende och ingaende moms.',
      'Du far dra av moms pa inkop till verksamheten (ingaende moms).'
    ]
  };
  info.prelskatt = {
    title: 'Preliminarskatt',
    items: [
      'Du betalar preliminar skatt baserat pa din forventade vinst (debiterad preliminarskatt).',
      'Skatteverket skickar ett beslut nar du registrerar dig - kontrollera att beloppet ar rimligt.',
      'Du kan jamka (andra) din preliminarskatt via Mina sidor pa skatteverket.se.',
      form === 'ab' ? 'For AB: Bolaget betalar preliminar skatt pa beraknad vinst. Du betalar skatt pa din lon.' : 'Betalas manadsvis via skattekontot.',
      'Om du betalar for lite far du kvarskatt. For mycket ger skatteaterbarning.'
    ]
  };

  // Branch-specific tips
  const branchTips = {
    'bygg': ['ROT-avdrag: Dina kunder kan fa 30% skattereduktion pa arbetskostnaden (max 50 000 kr/person/ar). Du ansker om utbetalning fran Skatteverket.', 'Omvand skattskyldighet galler for byggtjanster - kolla om det galler dig.'],
    'it': ['Manga IT-tjanster ar momsfria vid export till EU/utlandet. Kolla reglerna for elektroniska tjanster.', 'Hemmakontor: Du kan dra av en del av bostadskostnaden om du har ett dedikerat arbetsrum.'],
    'restaurang': ['Moms pa livsmedel ar 12%, moms pa alkohol ar 25%. Haill koll pa skillnaden.', 'Personalmatförmaner har sarsilda regler for beskattning.'],
    'halsa': ['Sjukvardande behandlingar ar momsfria. Friskvard och skenhet ar momspliktig (25%).', 'RUT-avdrag kan galla for vissa hemmatjanster (stadning, personlig traning i hemmet).'],
    'ehandel': ['Moms pa e-handel: svenska kunder = svensk moms. EU-kunder: kolla OSS-reglerna.', 'Laig pa distansavtalslagen - konsumenter har 14 dagars ongeratt.'],
    'konsult': ['Konsulttjanster: 25% moms i Sverige. Momsfritt vid forsaljning till foretag utanfor EU.', 'F-skatt ar extra viktigt for konsulter - utan den ser Skatteverket dig som anstallningsliknande.'],
    'utbildning': ['Utbildningstjanster kan vara momsfria om de uppfyller vissa villkor (erkand utbildning).', 'Kolla om din utbildning kan godkannas av CSN eller branschorganisationer.'],
    'transport': ['Persontransporter har 6% moms. Godstransporter har 25% moms.', 'Fordon i foretaget: kolla avdragsratter for drivmedel, trängselskatt och parkering.'],
    'kreativa': ['Upphovsratt: Inkomster fran upphovsrattligt verk kan beskattas som hobbyinkomst eller naringsverksamhet.', 'Kulturstipendier ar normalt skattefria. Kulturmoms ar 6% pa bocker, konserter m.m.'],
    'fastighet': ['Fastighetsforsaljning: kolla reavinsteregler. Foretag kan gora vinstupplag.', 'Uthyrning av bostad ar momsfri. Uthyrning av lokal kan vara frivilligt momspliktig.']
  };

  const branchKey = {
    'Bygg & Hantverk': 'bygg', 'IT & Tech': 'it', 'Restaurang & Cafe': 'restaurang',
    'Halsa & Skonhet': 'halsa', 'E-handel': 'ehandel', 'Konsult & Radgivning': 'konsult',
    'Utbildning': 'utbildning', 'Transport & Logistik': 'transport',
    'Kreativa tjanster': 'kreativa', 'Fastighet': 'fastighet'
  }[branch] || 'konsult';

  info.branchTips = {
    title: 'Branschtips: ' + (branch || 'Allmant'),
    items: branchTips[branchKey] || ['Kontakta Skatteverket eller en redovisningskonsult for branschspecifika fragor.']
  };

  return info;
}

// ─── Data: Checklist ────────────────────────────────────────────────────────

function getChecklist(form) {
  const items = [];
  // Juridiskt
  items.push({ category: 'Juridiskt', text: 'Registrera foretagsform hos Bolagsverket', id: 'j1' });
  items.push({ category: 'Juridiskt', text: 'Ansok om F-skattsedel hos Skatteverket', id: 'j2' });
  items.push({ category: 'Juridiskt', text: 'Momsregistrera dig (om omsattning over 80 000 kr)', id: 'j3' });
  items.push({ category: 'Juridiskt', text: 'Teckna foretagsforsakring', id: 'j4' });
  items.push({ category: 'Juridiskt', text: 'Teckna ansvarsforsakring', id: 'j5' });
  if (form === 'ab') {
    items.push({ category: 'Juridiskt', text: 'Upprata stiftelseurkund', id: 'j6' });
    items.push({ category: 'Juridiskt', text: 'Upprata bolagsordning', id: 'j7' });
    items.push({ category: 'Juridiskt', text: 'Satt in aktiekapital pa bankkonto', id: 'j8' });
  }
  if (form === 'hb') {
    items.push({ category: 'Juridiskt', text: 'Upprata och underteckna bolagsavtal', id: 'j9' });
  }

  // Praktiskt
  items.push({ category: 'Praktiskt', text: 'Oppna foretagsbankkonto', id: 'p1' });
  items.push({ category: 'Praktiskt', text: 'Valj och satt upp bokforingsprogram', id: 'p2' });
  items.push({ category: 'Praktiskt', text: 'Skaffa faktureringsprogram eller mall', id: 'p3' });
  items.push({ category: 'Praktiskt', text: 'Bestall foretagsstampel (valfritt)', id: 'p4' });
  items.push({ category: 'Praktiskt', text: 'Ordna arbetsplats (hemma, kontor, coworking)', id: 'p5' });
  items.push({ category: 'Praktiskt', text: 'Bestall visitkort', id: 'p6' });

  // Marknadsforing
  items.push({ category: 'Marknadsforing', text: 'Registrera domannamn', id: 'm1' });
  items.push({ category: 'Marknadsforing', text: 'Skapa en enkel hemsida', id: 'm2' });
  items.push({ category: 'Marknadsforing', text: 'Skapa foretagsprofil pa Google', id: 'm3' });
  items.push({ category: 'Marknadsforing', text: 'Skapa sociala medier-konton (LinkedIn, Instagram, Facebook)', id: 'm4' });
  items.push({ category: 'Marknadsforing', text: 'Skriv en kort presentation av foretaget', id: 'm5' });
  items.push({ category: 'Marknadsforing', text: 'Fotografera produkter/tjanster for marknadsforing', id: 'm6' });

  return items;
}

// ─── Company form descriptions ──────────────────────────────────────────────

const formInfo = {
  ef: {
    name: 'Enskild firma',
    pros: ['Enklast och billigast att starta', 'Inga krav pa startkapital', 'Enkel bokforing (kan anvanda foretagande bokforing)', 'Du bestammer allt sjalv', 'La ga registreringskostnader'],
    cons: ['Personligt ansvar for alla skulder', 'Kan upplevas mindre serioost av storforetag', 'Svart att ta in externa investerare', 'Hogre skatt vid hog vinst (egenavgifter + inkomstskatt)']
  },
  ab: {
    name: 'Aktiebolag (AB)',
    pros: ['Begransat personligt ansvar', 'Serioost och professionellt intryck', 'Latt att ta in investerare/delagare', 'Skattefordelar vid hogre vinst (20.6% bolagsskatt)', 'Kan salja bolaget separat fran dig'],
    cons: ['Kraver 25 000 kr i aktiekapital', 'Hogre registreringskostnad (2 200 kr)', 'Mer administration och bokforing', 'Arsredovisning maste lamnas till Bolagsverket', 'Storre bolag maste ha revisor']
  },
  hb: {
    name: 'Handelsbolag (HB)',
    pros: ['Inga krav pa startkapital', 'Enklare an AB att starta', 'Tva eller fler kan driva tillsammans', 'Flexibel vinst- och forlustfordelning'],
    cons: ['Solidariskt personligt ansvar for alla bolagsman', 'Kan vara svart att losa upp', 'Mindre vanligt - kan upplevas osákert', 'Kraver bra avtal mellan bolagsman']
  }
};

// ─── HTML Generation ────────────────────────────────────────────────────────

function getHTML() {
  return `<!DOCTYPE html>
<html lang="sv">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AI Foretagsregistrering-guide</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0a0a0a; color: #e0e0e0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; min-height: 100vh; }
.container { max-width: 800px; margin: 0 auto; padding: 24px 16px; }
h1 { font-size: 1.8rem; font-weight: 700; margin-bottom: 4px; color: #fff; }
.subtitle { color: #888; font-size: 0.95rem; margin-bottom: 32px; }

/* Progress */
.progress-bar { display: flex; gap: 8px; margin-bottom: 32px; }
.progress-step { flex: 1; height: 4px; border-radius: 2px; background: #222; transition: background 0.3s; }
.progress-step.active { background: #4ecdc4; }
.progress-step.done { background: #4ecdc4; opacity: 0.5; }
.step-label { text-align: center; font-size: 0.85rem; color: #666; margin-bottom: 24px; }
.step-label span { color: #4ecdc4; font-weight: 600; }

/* Cards */
.card { background: #141414; border: 1px solid #222; border-radius: 12px; padding: 28px; margin-bottom: 20px; }
.card h2 { font-size: 1.2rem; color: #fff; margin-bottom: 16px; }
.card h3 { font-size: 1rem; color: #4ecdc4; margin-bottom: 8px; margin-top: 16px; }

/* Form elements */
label { display: block; font-size: 0.9rem; color: #bbb; margin-bottom: 6px; font-weight: 500; }
textarea, select { width: 100%; padding: 12px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; color: #e0e0e0; font-size: 0.95rem; font-family: inherit; resize: vertical; }
textarea:focus, select:focus { outline: none; border-color: #4ecdc4; }
textarea { min-height: 80px; }
.field { margin-bottom: 20px; }

/* Radio groups */
.radio-group { display: flex; flex-wrap: wrap; gap: 8px; }
.radio-group label { display: flex; align-items: center; padding: 10px 16px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; cursor: pointer; transition: all 0.2s; font-weight: 400; margin-bottom: 0; }
.radio-group label:hover { border-color: #4ecdc4; }
.radio-group input[type="radio"] { margin-right: 8px; accent-color: #4ecdc4; }
.radio-group input[type="radio"]:checked + span { color: #4ecdc4; }
.radio-group label:has(input:checked) { border-color: #4ecdc4; background: #0d2b29; }

/* Buttons */
.btn-row { display: flex; gap: 12px; margin-top: 24px; }
.btn { padding: 12px 28px; border: none; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.btn-primary { background: #4ecdc4; color: #0a0a0a; }
.btn-primary:hover { background: #3db8b0; }
.btn-secondary { background: #222; color: #e0e0e0; border: 1px solid #333; }
.btn-secondary:hover { background: #2a2a2a; }
.btn-small { padding: 6px 16px; font-size: 0.85rem; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }

/* Recommendation cards */
.rec-card { background: #1a1a1a; border: 2px solid #222; border-radius: 12px; padding: 20px; margin-bottom: 16px; transition: all 0.3s; }
.rec-card.recommended { border-color: #4ecdc4; background: #0d1f1e; }
.rec-card .rec-badge { display: inline-block; background: #4ecdc4; color: #0a0a0a; padding: 2px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 700; margin-bottom: 8px; text-transform: uppercase; }
.rec-card h3 { font-size: 1.1rem; color: #fff; margin-bottom: 8px; }
.rec-card .pros-cons { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
.rec-card ul { list-style: none; padding: 0; }
.rec-card li { font-size: 0.85rem; padding: 3px 0; color: #bbb; }
.rec-card li::before { margin-right: 6px; }
.rec-card .pro li::before { content: "+"; color: #4ecdc4; font-weight: 700; }
.rec-card .con li::before { content: "-"; color: #e74c3c; font-weight: 700; }
.rec-card .btn { margin-top: 12px; }

/* Tabs */
.tabs { display: flex; gap: 4px; margin-bottom: 24px; overflow-x: auto; border-bottom: 1px solid #222; padding-bottom: 0; }
.tab { padding: 10px 18px; background: transparent; border: none; color: #888; font-size: 0.9rem; cursor: pointer; border-bottom: 2px solid transparent; white-space: nowrap; transition: all 0.2s; }
.tab:hover { color: #e0e0e0; }
.tab.active { color: #4ecdc4; border-bottom-color: #4ecdc4; }
.tab-content { display: none; }
.tab-content.active { display: block; }

/* Registration steps */
.reg-step { display: flex; gap: 16px; padding: 16px 0; border-bottom: 1px solid #1a1a1a; }
.reg-step:last-child { border-bottom: none; }
.reg-num { width: 32px; height: 32px; min-width: 32px; border-radius: 50%; background: #4ecdc4; color: #0a0a0a; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem; }
.reg-info h4 { color: #fff; font-size: 0.95rem; margin-bottom: 4px; }
.reg-info p { color: #999; font-size: 0.85rem; }
.reg-meta { display: flex; gap: 16px; margin-top: 6px; font-size: 0.8rem; color: #666; }
.reg-meta span { background: #1a1a1a; padding: 2px 8px; border-radius: 4px; }

/* Tables */
.cost-table { width: 100%; border-collapse: collapse; margin: 12px 0; }
.cost-table th { text-align: left; padding: 8px 12px; background: #1a1a1a; color: #4ecdc4; font-size: 0.85rem; font-weight: 600; }
.cost-table td { padding: 8px 12px; border-bottom: 1px solid #1a1a1a; font-size: 0.9rem; }
.cost-table tr:last-child td { border-bottom: none; }

/* Info sections */
.info-section { margin-bottom: 24px; }
.info-section h3 { color: #4ecdc4; font-size: 1rem; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #222; }
.info-list { list-style: none; padding: 0; }
.info-list li { padding: 8px 0; border-bottom: 1px solid #1a1a1a; font-size: 0.9rem; color: #ccc; }
.info-list li:last-child { border-bottom: none; }

/* Checklist */
.checklist-cat { margin-bottom: 20px; }
.checklist-cat h4 { color: #4ecdc4; font-size: 0.9rem; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
.check-item { display: flex; align-items: center; padding: 8px 0; }
.check-item input[type="checkbox"] { margin-right: 10px; accent-color: #4ecdc4; width: 18px; height: 18px; cursor: pointer; }
.check-item label { cursor: pointer; font-size: 0.9rem; }
.check-item input:checked + label { text-decoration: line-through; color: #666; }

/* Document */
.doc-block { margin-bottom: 24px; }
.doc-block h3 { color: #4ecdc4; font-size: 1rem; margin-bottom: 8px; }
.doc-content { background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 16px; font-family: 'Courier New', monospace; font-size: 0.85rem; white-space: pre-wrap; line-height: 1.5; color: #ccc; max-height: 400px; overflow-y: auto; }

/* Loading */
.loading { text-align: center; padding: 60px 0; }
.loading .spinner { width: 40px; height: 40px; border: 3px solid #222; border-top-color: #4ecdc4; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.loading p { color: #888; }

/* Copy feedback */
.copy-feedback { position: fixed; bottom: 24px; right: 24px; background: #4ecdc4; color: #0a0a0a; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; opacity: 0; transition: opacity 0.3s; pointer-events: none; z-index: 100; }
.copy-feedback.show { opacity: 1; }

/* Utility row */
.util-row { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }

/* Print */
@media print {
  body { background: #fff; color: #000; }
  .card { background: #fff; border: 1px solid #ddd; }
  .btn-row, .util-row, .tabs, .progress-bar, .step-label { display: none; }
  .tab-content { display: block !important; page-break-inside: avoid; margin-bottom: 24px; }
  .tab-content::before { content: attr(data-tab-title); display: block; font-size: 1.2rem; font-weight: 700; margin-bottom: 12px; border-bottom: 2px solid #000; padding-bottom: 4px; }
  .rec-card { border-color: #ccc; background: #fff; }
  .rec-card.recommended { border-color: #000; }
  .cost-table th { background: #eee; color: #000; }
  .doc-content { background: #f5f5f5; border-color: #ccc; color: #000; }
  .reg-num { background: #000; color: #fff; }
  h1, h2, h3, h4 { color: #000; }
  label, p, li, td { color: #333; }
}

@media (max-width: 600px) {
  .rec-card .pros-cons { grid-template-columns: 1fr; }
  .radio-group { flex-direction: column; }
  .btn-row { flex-direction: column; }
  .tabs { gap: 0; }
  .tab { padding: 10px 12px; font-size: 0.8rem; }
}
</style>
</head>
<body>
<div class="container">
  <h1>AI Foretagsregistrering-guide</h1>
  <p class="subtitle">Steg-for-steg-guide for att registrera ditt foretag i Sverige</p>

  <div class="progress-bar" id="progressBar">
    <div class="progress-step" id="ps1"></div>
    <div class="progress-step" id="ps2"></div>
    <div class="progress-step" id="ps3"></div>
  </div>
  <div class="step-label" id="stepLabel"></div>

  <!-- STEP 1 -->
  <div id="step1" class="wizard-step">
    <div class="card">
      <h2>Steg 1: Grundinfo</h2>
      <div class="field">
        <label for="idea">Vad vill du gora? Beskriv din verksamhetside</label>
        <textarea id="idea" placeholder="T.ex. Jag vill starta en webbyrå som bygger hemsidor åt småföretag..."></textarea>
      </div>
      <div class="field">
        <label for="branch">Bransch</label>
        <select id="branch">
          <option value="">Valj bransch...</option>
          <option value="Bygg & Hantverk">Bygg & Hantverk</option>
          <option value="IT & Tech">IT & Tech</option>
          <option value="Restaurang & Cafe">Restaurang & Cafe</option>
          <option value="Halsa & Skonhet">Halsa & Skonhet</option>
          <option value="E-handel">E-handel</option>
          <option value="Konsult & Radgivning">Konsult & Radgivning</option>
          <option value="Utbildning">Utbildning</option>
          <option value="Transport & Logistik">Transport & Logistik</option>
          <option value="Kreativa tjanster">Kreativa tjanster</option>
          <option value="Fastighet">Fastighet</option>
        </select>
      </div>
      <div class="field">
        <label>Antal grundare</label>
        <div class="radio-group">
          <label><input type="radio" name="founders" value="1"><span>1 person</span></label>
          <label><input type="radio" name="founders" value="2-4"><span>2-4 personer</span></label>
          <label><input type="radio" name="founders" value="5+"><span>5+ personer</span></label>
        </div>
      </div>
      <div class="field">
        <label>Forvantad arsomsattning</label>
        <div class="radio-group">
          <label><input type="radio" name="revenue" value="under80"><span>Under 80 000 kr</span></label>
          <label><input type="radio" name="revenue" value="80-500"><span>80 000 - 500 000 kr</span></label>
          <label><input type="radio" name="revenue" value="500-3m"><span>500 000 - 3 000 000 kr</span></label>
          <label><input type="radio" name="revenue" value="over3m"><span>Over 3 000 000 kr</span></label>
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" onclick="goStep(2)">Nasta</button>
      </div>
    </div>
  </div>

  <!-- STEP 2 -->
  <div id="step2" class="wizard-step" style="display:none;">
    <div class="card">
      <h2>Steg 2: Personligt</h2>
      <div class="field">
        <label>Erfarenhet i branschen</label>
        <div class="radio-group">
          <label><input type="radio" name="experience" value="none"><span>Ingen</span></label>
          <label><input type="radio" name="experience" value="1-3"><span>1-3 ar</span></label>
          <label><input type="radio" name="experience" value="3-10"><span>3-10 ar</span></label>
          <label><input type="radio" name="experience" value="10plus"><span>10+ ar</span></label>
        </div>
      </div>
      <div class="field">
        <label>Har du startkapital?</label>
        <div class="radio-group">
          <label><input type="radio" name="capital" value="none"><span>Nej (0 kr)</span></label>
          <label><input type="radio" name="capital" value="little"><span>Lite (under 50 000 kr)</span></label>
          <label><input type="radio" name="capital" value="yes50"><span>Ja (50 000+)</span></label>
          <label><input type="radio" name="capital" value="over25k"><span>Over 25 000 kr (krav for AB)</span></label>
        </div>
      </div>
      <div class="field">
        <label>Vill du begransa personligt ansvar?</label>
        <div class="radio-group">
          <label><input type="radio" name="liability" value="yes"><span>Ja (viktigt)</span></label>
          <label><input type="radio" name="liability" value="no"><span>Nej (inte nodvandigt)</span></label>
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-secondary" onclick="goStep(1)">Tillbaka</button>
        <button class="btn btn-primary" onclick="goStep(3)">Se rekommendation</button>
      </div>
    </div>
  </div>

  <!-- STEP 3: Recommendation -->
  <div id="step3" class="wizard-step" style="display:none;">
    <div class="card">
      <h2>Steg 3: Rekommendation</h2>
      <p style="color:#999;margin-bottom:20px;">Baserat pa dina svar rekommenderar vi foljande foretagsform:</p>
      <div id="recCards"></div>
    </div>
  </div>

  <!-- Loading -->
  <div id="loading" style="display:none;">
    <div class="loading">
      <div class="spinner"></div>
      <p>Genererar din guide...</p>
    </div>
  </div>

  <!-- RESULT -->
  <div id="result" style="display:none;">
    <div class="card" style="margin-bottom:8px;padding:16px 28px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <h2 id="resultTitle" style="margin:0;"></h2>
        <div class="util-row" style="margin:0;">
          <button class="btn btn-secondary btn-small" onclick="copyAll()">Kopiera allt</button>
          <button class="btn btn-secondary btn-small" onclick="window.print()">Skriv ut</button>
          <button class="btn btn-secondary btn-small" onclick="startOver()">Borja om</button>
        </div>
      </div>
    </div>

    <div class="tabs" id="tabs">
      <button class="tab active" data-tab="tab-guide">Registreringsguide</button>
      <button class="tab" data-tab="tab-docs">Dokument</button>
      <button class="tab" data-tab="tab-costs">Kostnadskalkyl</button>
      <button class="tab" data-tab="tab-tax">F-skatt & Moms</button>
      <button class="tab" data-tab="tab-checklist">Checklista</button>
    </div>

    <div id="tab-guide" class="tab-content active card" data-tab-title="Registreringsguide"></div>
    <div id="tab-docs" class="tab-content card" data-tab-title="Dokument"></div>
    <div id="tab-costs" class="tab-content card" data-tab-title="Kostnadskalkyl"></div>
    <div id="tab-tax" class="tab-content card" data-tab-title="F-skatt & Moms"></div>
    <div id="tab-checklist" class="tab-content card" data-tab-title="Checklista - Innan du startar"></div>
  </div>
</div>

<div class="copy-feedback" id="copyFeedback">Kopierat!</div>

<script>
let currentStep = 1;
let chosenForm = '';
let wizardData = {};

// Restore from localStorage
(function restore() {
  try {
    const saved = localStorage.getItem('af_wizard');
    if (saved) {
      const d = JSON.parse(saved);
      if (d.idea) document.getElementById('idea').value = d.idea;
      if (d.branch) document.getElementById('branch').value = d.branch;
      ['founders','revenue','experience','capital','liability'].forEach(function(name) {
        if (d[name]) {
          const el = document.querySelector('input[name="'+name+'"][value="'+d[name]+'"]');
          if (el) el.checked = true;
        }
      });
    }
  } catch(e) {}
})();

function getRadio(name) {
  const el = document.querySelector('input[name="'+name+'"]:checked');
  return el ? el.value : '';
}

function saveWizard() {
  const d = {
    idea: document.getElementById('idea').value,
    branch: document.getElementById('branch').value,
    founders: getRadio('founders'),
    revenue: getRadio('revenue'),
    experience: getRadio('experience'),
    capital: getRadio('capital'),
    liability: getRadio('liability')
  };
  try { localStorage.setItem('af_wizard', JSON.stringify(d)); } catch(e) {}
  return d;
}

function updateProgress(step) {
  for (let i = 1; i <= 3; i++) {
    const el = document.getElementById('ps'+i);
    el.className = 'progress-step';
    if (i < step) el.classList.add('done');
    if (i === step) el.classList.add('active');
  }
  const labels = ['', 'Steg 1 av 3: Grundinfo', 'Steg 2 av 3: Personligt', 'Steg 3 av 3: Rekommendation'];
  document.getElementById('stepLabel').innerHTML = step <= 3 ? '<span>'+labels[step]+'</span>' : '';
}

function goStep(step) {
  saveWizard();
  document.querySelectorAll('.wizard-step').forEach(function(el) { el.style.display = 'none'; });
  document.getElementById('loading').style.display = 'none';
  document.getElementById('result').style.display = 'none';
  document.getElementById('progressBar').style.display = 'flex';
  document.getElementById('stepLabel').style.display = 'block';

  if (step === 3) {
    wizardData = saveWizard();
    generateRecommendation();
  }

  const el = document.getElementById('step'+step);
  if (el) el.style.display = 'block';
  currentStep = step;
  updateProgress(step);
}

function generateRecommendation() {
  fetch('/api/recommend', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(wizardData)
  })
  .then(function(r) { return r.json(); })
  .then(function(data) {
    renderRecommendation(data);
  });
}

function renderRecommendation(data) {
  const container = document.getElementById('recCards');
  const order = [data.recommended];
  ['ef','ab','hb'].forEach(function(f) { if (f !== data.recommended) order.push(f); });

  let html = '';
  order.forEach(function(form) {
    const info = data.forms[form];
    const isRec = form === data.recommended;
    html += '<div class="rec-card'+(isRec?' recommended':'')+'">';
    if (isRec) html += '<span class="rec-badge">Rekommenderas</span>';
    html += '<h3>'+info.name+'</h3>';
    html += '<div class="pros-cons"><div class="pro"><strong style="color:#4ecdc4;font-size:0.85rem;">Fordelar</strong><ul>';
    info.pros.forEach(function(p) { html += '<li>'+p+'</li>'; });
    html += '</ul></div><div class="con"><strong style="color:#e74c3c;font-size:0.85rem;">Nackdelar</strong><ul>';
    info.cons.forEach(function(c) { html += '<li>'+c+'</li>'; });
    html += '</ul></div></div>';
    html += '<button class="btn '+(isRec?'btn-primary':'btn-secondary')+' btn-small" onclick="chooseForm(\''+form+'\')">Valj '+info.name+'</button>';
    html += '</div>';
  });
  container.innerHTML = html;
}

function chooseForm(form) {
  chosenForm = form;
  wizardData = saveWizard();
  document.querySelectorAll('.wizard-step').forEach(function(el) { el.style.display = 'none'; });
  document.getElementById('progressBar').style.display = 'none';
  document.getElementById('stepLabel').style.display = 'none';
  document.getElementById('loading').style.display = 'block';

  fetch('/api/generate', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(Object.assign({}, wizardData, {form: form}))
  })
  .then(function(r) { return r.json(); })
  .then(function(data) {
    setTimeout(function() {
      document.getElementById('loading').style.display = 'none';
      renderResult(data);
    }, 800);
  });
}

function renderResult(data) {
  document.getElementById('result').style.display = 'block';
  document.getElementById('resultTitle').textContent = data.formName + ' - Din guide';

  // Guide tab
  let guideHtml = '<div style="display:flex;justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-secondary btn-small" onclick="copyTab(\'tab-guide\')">Kopiera</button></div>';
  data.guide.forEach(function(s, i) {
    guideHtml += '<div class="reg-step"><div class="reg-num">'+(i+1)+'</div><div class="reg-info"><h4>'+s.step+'</h4><p>'+s.desc+'</p>';
    guideHtml += '<div class="reg-meta"><span>Tid: '+s.time+'</span><span>Kostnad: '+s.cost+'</span></div></div></div>';
  });
  document.getElementById('tab-guide').innerHTML = guideHtml;

  // Docs tab
  let docsHtml = '<div style="display:flex;justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-secondary btn-small" onclick="copyTab(\'tab-docs\')">Kopiera</button></div>';
  data.documents.forEach(function(doc) {
    docsHtml += '<div class="doc-block"><h3>'+doc.title+'</h3><div class="doc-content">'+escHtml(doc.content)+'</div>';
    docsHtml += '<button class="btn btn-secondary btn-small" style="margin-top:8px;" onclick="copyDoc(this)">Kopiera dokument</button></div>';
  });
  document.getElementById('tab-docs').innerHTML = docsHtml;

  // Costs tab
  let costsHtml = '<div style="display:flex;justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-secondary btn-small" onclick="copyTab(\'tab-costs\')">Kopiera</button></div>';
  costsHtml += '<h3>Registreringskostnader</h3>';
  costsHtml += renderCostTable(['Post', 'Kostnad'], data.costs.registration, ['item','amount']);
  costsHtml += '<h3>Forsta arets kostnader</h3>';
  costsHtml += renderCostTable(['Post', 'Uppskattat'], data.costs.firstYear, ['item','amount']);
  costsHtml += '<h3>Manatliga fasta kostnader</h3>';
  costsHtml += renderCostTable(['Post', 'Uppskattat/man'], data.costs.monthly, ['item','amount']);
  costsHtml += '<h3>Skatteoversikt (2025)</h3>';
  costsHtml += renderCostTable(['Skatt/avgift', 'Sats', 'Kommentar'], data.costs.tax, ['item','rate','note']);
  document.getElementById('tab-costs').innerHTML = costsHtml;

  // Tax tab
  let taxHtml = '<div style="display:flex;justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-secondary btn-small" onclick="copyTab(\'tab-tax\')">Kopiera</button></div>';
  ['fskatt','moms','prelskatt','branchTips'].forEach(function(key) {
    const section = data.fskattMoms[key];
    taxHtml += '<div class="info-section"><h3>'+section.title+'</h3><ul class="info-list">';
    section.items.forEach(function(item) { taxHtml += '<li>'+item+'</li>'; });
    taxHtml += '</ul></div>';
  });
  document.getElementById('tab-tax').innerHTML = taxHtml;

  // Checklist tab
  let checkHtml = '<div style="display:flex;justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-secondary btn-small" onclick="copyTab(\'tab-checklist\')">Kopiera</button></div>';
  let currentCat = '';
  const savedChecks = getSavedChecks();
  data.checklist.forEach(function(item) {
    if (item.category !== currentCat) {
      if (currentCat) checkHtml += '</div>';
      currentCat = item.category;
      checkHtml += '<div class="checklist-cat"><h4>'+item.category+'</h4>';
    }
    const checked = savedChecks[item.id] ? ' checked' : '';
    checkHtml += '<div class="check-item"><input type="checkbox" id="ck_'+item.id+'"'+checked+' onchange="saveCheck(\''+item.id+'\', this.checked)"><label for="ck_'+item.id+'">'+item.text+'</label></div>';
  });
  if (currentCat) checkHtml += '</div>';
  document.getElementById('tab-checklist').innerHTML = checkHtml;

  // Tab listeners
  document.querySelectorAll('.tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.tab').forEach(function(t) { t.classList.remove('active'); });
      document.querySelectorAll('.tab-content').forEach(function(tc) { tc.classList.remove('active'); });
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
    });
  });
}

function renderCostTable(headers, rows, keys) {
  let h = '<table class="cost-table"><tr>';
  headers.forEach(function(hd) { h += '<th>'+hd+'</th>'; });
  h += '</tr>';
  rows.forEach(function(row) {
    h += '<tr>';
    keys.forEach(function(k) { h += '<td>'+(row[k]||'-')+'</td>'; });
    h += '</tr>';
  });
  h += '</table>';
  return h;
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function getSavedChecks() {
  try { return JSON.parse(localStorage.getItem('af_checks') || '{}'); } catch(e) { return {}; }
}

function saveCheck(id, checked) {
  const c = getSavedChecks();
  c[id] = checked;
  try { localStorage.setItem('af_checks', JSON.stringify(c)); } catch(e) {}
}

function showFeedback(msg) {
  const el = document.getElementById('copyFeedback');
  el.textContent = msg || 'Kopierat!';
  el.classList.add('show');
  setTimeout(function() { el.classList.remove('show'); }, 2000);
}

function copyDoc(btn) {
  const pre = btn.previousElementSibling;
  navigator.clipboard.writeText(pre.textContent).then(function() { showFeedback(); });
}

function copyTab(tabId) {
  const el = document.getElementById(tabId);
  navigator.clipboard.writeText(el.innerText).then(function() { showFeedback(); });
}

function copyAll() {
  let text = '';
  document.querySelectorAll('.tab-content').forEach(function(tc) {
    text += tc.getAttribute('data-tab-title') + '\\n' + '='.repeat(40) + '\\n';
    text += tc.innerText + '\\n\\n';
  });
  navigator.clipboard.writeText(text).then(function() { showFeedback('Allt kopierat!'); });
}

function startOver() {
  try { localStorage.removeItem('af_wizard'); } catch(e) {}
  document.getElementById('result').style.display = 'none';
  goStep(1);
  document.getElementById('idea').value = '';
  document.getElementById('branch').value = '';
  document.querySelectorAll('input[type="radio"]').forEach(function(r) { r.checked = false; });
}

updateProgress(1);
</script>
</body>
</html>`;
}

// ─── Server ─────────────────────────────────────────────────────────────────

const server = http.createServer(function(req, res) {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(getHTML());
    return;
  }

  if (req.method === 'POST' && req.url === '/api/recommend') {
    let body = '';
    req.on('data', function(chunk) { body += chunk; });
    req.on('end', function() {
      try {
        const data = JSON.parse(body);
        const rec = recommend(data);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          recommended: rec.recommended,
          scores: rec.scores,
          forms: formInfo
        }));
      } catch(e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid request' }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/generate') {
    let body = '';
    req.on('data', function(chunk) { body += chunk; });
    req.on('end', function() {
      try {
        const data = JSON.parse(body);
        const form = data.form || 'ef';
        const guide = regGuides[form] || regGuides.ef;
        const docs = documents[form] || documents.ef;
        const costs = getCosts(form, data.revenue, data.founders);
        const fskattMoms = getFskattMoms(form, data.branch);
        const checklist = getChecklist(form);
        const formName = (formInfo[form] || formInfo.ef).name;

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ formName, guide, documents: docs, costs, fskattMoms, checklist }));
      } catch(e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid request' }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, function() {
  console.log('AI Foretagsregistrering-guide running on http://localhost:' + PORT);
});
