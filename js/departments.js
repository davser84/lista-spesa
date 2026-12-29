// The departments of the supermarket, and how an item finds its own from its name.
//
// To teach the app a new product, add its word to the right list, without capitals and accents.
// One form is enough (mela also finds mele). A hyphen joins words that count only together
// (latte-di-cocco). The words in `de` also recognise longer ones that end with them:
// brot finds Vollkornbrot, saft finds Apfelsaft.
import { itemId } from './logic.js';

export const DEPTS = {
  produce: {
    name: 'Ortofrutta',
    it: `frutta verdura ortaggi insalata lattuga rucola songino valeriana radicchio spinaci bietola cavolo cavolfiore
      broccoli cavoletti verza finocchio sedano carota patata zucchina zucca melanzana peperone friggitelli pomodoro
      pomodorini ciliegini datterini cetriolo cipolla cipollotto scalogno aglio porro asparagi carciofo fagiolini fungo
      funghi porcini pannocchia avocado limone lime arancia mandarino clementina pompelmo mela pera banana uva fragola
      lampone mirtillo more ribes ciliegia albicocca pesca pesche nettarina susina prugna kiwi ananas mango papaya melone
      anguria cocomero melograno fico fichi cachi kaki cocco basilico prezzemolo erbe rosmarino salvia menta timo coriandolo
      erba-cipollina zenzero germogli barbabietola rapa ravanello indivia cicoria catalogna friarielli agretti
      topinambur macedonia fiori-di-zucca puntarelle erbette insalatina noce-di-cocco`,
    de: `obst gemuse salat spinat mangold kohl kohlrabi brokkoli wirsing fenchel sellerie karotte mohre kartoffel
      zucchini kurbis aubergine paprikaschote tomate gurke zwiebel knoblauch lauch spargel artischocke grune-bohnen
      pilze champignon zitrone limette orange grapefruit apfel birne traube beere kirsche aprikose pfirsich pflaume
      zwetschge granatapfel feige basilikum petersilie salbei minze thymian schnittlauch koriander ingwer radieschen
      rettich rote-bete rote-beete kresse sprossen krauter suppengrun spitzpaprika rote-paprika gelbe-paprika
      grune-paprika paprika-rot paprika-gelb bohnen-grun`
  },
  bakery: {
    name: 'Pane e forno',
    it: `pane panino piadina focaccia ciabatta baguette toast pancarre pan-carre pan-bauletto tramezzini cornetto
      croissant brioche pita tortilla wrap friselle schiacciata`,
    de: 'brot brotchen semmel brezel laugenstange laugengeback zopf'
  },
  meat: {
    name: 'Carne, pesce e salumi',
    it: `carne manzo bovino vitello maiale suino pollo tacchino coniglio agnello anatra ente macinato macinata trita
      hamburger bistecca cotoletta tagliata fettine braciola costine arrosto salsiccia wurstel speck pancetta guanciale prosciutto
      salame mortadella bresaola coppa lonza affettati nduja cotechino zampone polpette spezzatino ossobuco petto cosce
      alette spiedini fegato filetto kebab pesce pesci salmone merluzzo nasello orata branzino sogliola platessa trota
      gamberi gamberetti scampi cozze vongole calamari totani polpo seppia baccala surimi frutti-di-mare arrosticini costoletta tonno-fresco`,
    de: `fleisch rind schwein hahnchen huhn pute lamm kalb gulasch schnitzel steak braten kotelett hack brust filet wurst
      wurstchen schinken salami aufschnitt leberkase frikadelle fisch lachs forelle kabeljau garnele krabbe matjes
      hering dorade schenkel gyros`
  },
  dairy: {
    name: 'Latticini e uova',
    it: `latte yogurt jogurt skyr kefir burro margarina panna formaggio formaggini mozzarella bufala burrata ricotta
      mascarpone parmigiano grana pecorino gorgonzola provola provolone scamorza stracchino crescenza robiola caprino feta
      emmental brie camembert philadelphia sottilette asiago fontina taleggio halloumi tofu hummus uovo pasta-sfoglia
      pasta-frolla pasta-brise pasta-per-pizza pasta-per-la-pizza impasto-pizza certosa babybel actimel ei`,
    de: `milch joghurt quark sahne schmand creme-fraiche butter margarine kase gouda emmentaler parmesan eier
      blatterteig pizzateig murbeteig`
  },
  pantry: {
    name: 'Dispensa',
    it: `pasta spaghetti penne fusilli rigatoni farfalle linguine tagliatelle lasagne maccheroni bucatini orecchiette
      conchiglie paccheri ditalini pastina gnocchi tortellini ravioli riso risotto farro grano orzo quinoa couscous
      cous-cous cuscus bulgur polenta farina semola amido fecola maizena lievito bicarbonato zucchero sale pepe olio ol
      aceto passata polpa pelati sugo ragu pesto concentrato salsa ketchup maionese senape dado brodo spezie origano
      alloro curry curcuma cannella paprika peperoncino noce-moscata zafferano vaniglia vanillina fagioli borlotti
      cannellini ceci lenticchie legumi mais tonno acciughe alici sardine sgombro olive capperi sottaceti cetriolini
      carciofini pangrattato pan-grattato pane-grattugiato uvetta pinoli mandorle noci nocciole arachidi anacardi
      pistacchi datteri semi latte-di-cocco besciamella gelatina zuppa noodles ramen tahina conserve omogeneizzati
      balsamico dolcificante risoni sesamo barilla`,
    de: `nudeln reis mehl zucker salz pfeffer olivenol rapsol sonnenblumenol essig tomatenmark passierte-tomaten
      gehackte-tomaten geschalte-tomaten sosse sauce mayonnaise mayo senf bruhe gewurz zimt hefe backpulver natron
      starke kichererbsen linsen bohnen thunfisch sardellen sardinen oliven kapern essiggurken gewurzgurken
      semmelbrosel rosinen mandeln nuss nusse cashews kerne samen kokosmilch konserven suppe griess puree bruhwurfel sesam`
  },
  sweets: {
    name: 'Colazione e dolci',
    it: `caffe cialde capsule te the tisana camomilla infuso cacao cereali muesli granola avena biscotto
      fette-biscottate marmellata confettura miele nutella crema-di crema-spalmabile cioccolato cioccolatini caramelle
      gomme chewing-gum merendine snack patatine popcorn pop-corn cracker crackers grissini taralli gallette salatini
      torta dolci crostata panettone pandoro colomba budino tiramisu wafer barrette liquirizia marzapane savoiardi
      burro-di-arachidi burro-d-arachidi lingue-di-gatto orzo-solubile crostatina plumcake croccante tarallucci
      ovomaltina kinder rocher raffaello oreo haribo lavazza illy`,
    de: `kaffee kaffeebohnen kaffeepads kaffeekapseln kaffeefilter tee teebeutel kakao musli cornflakes flocken marmelade konfiture
      honig schokolade schoko schokocreme nusscreme keks kekse kuchen torte chips flips salzstangen gummibarchen bonbon
      kaugummi riegel zwieback waffel stollen platzchen erdnussbutter espresso espressobohnen nussecken`
  },
  frozen: {
    name: 'Surgelati',
    it: `gelato ghiaccioli ghiaccio pizza piselli pisellini minestrone patatine-fritte patate-fritte bastoncini
      crocchette sofficini edamame sorbetto`,
    de: 'eis eiscreme eiswurfel pommes fischstabchen erbsen rahmspinat kroketten'
  },
  drinks: {
    name: 'Bevande',
    it: `acqua succo spremuta aranciata cola coca pepsi fanta sprite schweppes gassosa limonata chinotto te-freddo
      the-freddo estathe birra vino prosecco spumante champagne lambrusco aperol campari spritz gin vodka rum whisky
      grappa amaro limoncello liquore vermouth tonica sciroppo bibite energy-drink red-bull crodino sanbitter smoothie
      ginger kombucha franciacorta orangina`,
    de: 'wasser sprudel saft schorle limo limonade bier wein sekt schnaps likor eistee sirup getranke radler hugo'
  },
  home: {
    name: 'Casa e pulizia',
    it: `detersivo ammorbidente candeggina sgrassatore anticalcare brillantante detergente pastiglie spugna spugnette
      panno panni straccio scottex carta pellicola alluminio stagnola sacchetti sacchi tovaglioli piatti bicchieri posate
      candele batterie pile lampadina guanti fiammiferi accendino insetticida scopa mocio stuzzicadenti lettiera
      croccantini terriccio smacchiatore candeline nastro colla buste bustine carbonella`,
    de: `mittel weichspuler klarspuler tabs spulmaschinensalz reiniger entkalker schwamm papier kuchenrolle folie beutel
      mullsacke tuten serviette kerze gluhbirne streichholzer lappen tucher handschuhe zahnstocher futter katzenstreu teelicht teelichter holzkohle`
  },
  care: {
    name: 'Cura della persona',
    it: `shampoo balsamo bagnoschiuma docciaschiuma gel sapone saponetta deodorante dentifricio spazzolino collutorio
      filo-interdentale crema schiuma rasoio lamette assorbenti tamponi salvaslip cotone dischetti cotton-fioc fazzoletti
      salviette salviettine pannolini cerotti aspirina tachipirina ibuprofene medicine farmaci vitamine integratori
      struccante trucco smalto acetone lacca burrocacao disinfettante acqua-ossigenata acqua-micellare preservativi
      profumo dopobarba lenti-a-contatto`,
    de: `seife duschgel spulung deo zahnpasta zahnburste mundwasser zahnseide creme sonnenmilch rasierer rasierschaum
      rasierklingen tampons binden slipeinlagen watte wattepads wattestabchen taschentucher feuchttucher windel pflaster
      ibuprofen paracetamol kondome haarspray lippenstift nagellack hustensaft`
  },
  other: { name: 'Altro', it: '', de: '' }
};

export const DEFAULT_ORDER = Object.keys(DEPTS);

// The order saved by the user, whatever it holds: known departments only, once each, none missing.
export const fullOrder = (saved) => [...new Set([...(saved ?? []), ...DEFAULT_ORDER])].filter((d) => d in DEPTS);

// Words that decide on their own, wherever they stand: piselli surgelati, sale per lavastoviglie, olio per capelli.
const DECISIVE = [
  [/^(surgelat|congelat|tiefkuhl|gefroren|tk$)/, 'frozen'],
  [/^(lavastoviglie|lavatrice|bucato|pavimenti|vetri|gatt[oi]|can[ei])$/, 'home'],
  [/^(capelli|viso|corpo|mani|denti|labbra|solare)$/, 'care'],
  [/^(scatola|pelati|sciroppate|secch[ie]|secca)$/, 'pantry']
];

// The word without its last letters, so that singular and plural meet: mela and mele, bistecca and
// bistecche, Tomate and Tomaten.
function stem(word) {
  const s = word.replace(/s$/, '').replace(/e?n$/, '').replace(/[aeiou]+$/, '').replace(/([cg])h$/, '$1');
  return s.length > 2 ? s : word;
}

const words = new Map();
const stems = new Map();
const phrases = [];
const endings = [];
for (const [dept, { it, de }] of Object.entries(DEPTS)) {
  for (const [list, german] of [[it, false], [de, true]]) {
    for (const word of list.split(/\s+/).filter(Boolean)) {
      if (word.includes('-')) phrases.push([word, dept]);
      else {
        words.set(word, dept);
        if (!stems.has(stem(word))) stems.set(stem(word), dept);
        if (german) endings.push([word, dept]);
      }
    }
  }
}
const longestFirst = (a, b) => b[0].length - a[0].length;
phrases.sort(longestFirst);
endings.sort(longestFirst);

const byEnding = (word) => endings.find(([end]) =>
  word.endsWith(end) || (stem(end).length > 3 && stem(word).endsWith(stem(end))))?.[1];

function lookUp(id) {
  const phrase = phrases.find(([p]) => `-${id}-`.includes(`-${p}-`));
  if (phrase) return phrase[1];
  const parts = id.split('-');
  for (const part of parts) {
    const decisive = DECISIVE.find(([pattern]) => pattern.test(part));
    if (decisive) return decisive[1];
  }
  // The first word says what it is, the others which kind: succo di mela is a juice.
  for (const part of parts) {
    // Short words must match in full: per is not a pera.
    const dept = words.get(part) ?? (part.length > 3 ? stems.get(stem(part)) ?? byEnding(part) : null);
    if (dept) return dept;
  }
  return null;
}

const guesses = new Map();
export function guessDept(name) {
  if (!guesses.has(name)) {
    const id = itemId(name);
    // Broetchen is Brötchen typed without umlauts.
    guesses.set(name, lookUp(id) ?? lookUp(id.replace(/([aou])e/g, '$1')) ?? 'other');
  }
  return guesses.get(name);
}

// `item.dept` is only filled in when somebody has chosen the department by hand.
export const deptOf = (item) => (item.dept in DEPTS ? item.dept : guessDept(item.name));

// The items department by department, in the given order; departments without items are left out.
export const byDept = (items, order) => order
  .map((dept) => ({ dept, items: items.filter((i) => deptOf(i) === dept) }))
  .filter((group) => group.items.length > 0);
