// The emoji shown next to an item. It is worked out from the name and never saved: the name stays as it
// was written, so the search and the check for doubles know nothing about it.
//
// To give a product its emoji, add its word after the emoji, as it is written in departments.js. The same
// emoji can have more than one line. A product without one gets the emoji of its department.
import { DEPTS, deptOf, recognise } from './departments.js';

const LINES = `
🥬 rahmspinat crauti sauerkraut
🍏 frutta obst macedonia melograno melagrana granatapfel fico fichi feige litchi maracuja passion-fruit
🍎 mela apfel
🍐 pera birne
🍌 banana platano
🍇 uva traube uvetta rosinen
🍓 fragola erdbeere
🫐 lampone mirtillo more ribes bosco beere
🍒 ciliegia kirsche
🍑 pesca pesche nettarina albicocca nespole susina prugna aprikose pfirsich pflaume zwetschge
🍊 arancia mandarino clementina pompelmo cachi kaki orange grapefruit spremuta aranciata orangina
🍋 limone lime zitrone limette limonata limoncello
🥝 kiwi
🍍 ananas
🥭 mango papaya
🍈 melone
🍉 anguria cocomero
🥥 cocco noce-di-cocco latte-di-cocco kokosmilch raffaello
🥑 avocado
🍅 pomodoro pomodorini ciliegini datterini tomate passata polpa pelati sugo ragu concentrato salsa ketchup
🍅 tomatenmark passierte-tomaten gehackte-tomaten geschalte-tomaten
🥕 carota karotte mohre suppengrun
🥔 patata kartoffel topinambur puree fecola crocchette kroketten
🍆 melanzana aubergine caponata
🫑 peperone friggitelli paprikaschote spitzpaprika rote-paprika gelbe-paprika grune-paprika paprika-rot
🫑 paprika-gelb
🌶️ peperoncino paprika
🥒 zucchina cetriolo zucchini gurke cetriolini sottaceti essiggurken gewurzgurken
🎃 zucca kurbis
🥦 broccoli cavolfiore friarielli brokkoli blumenkohl
🥗 insalata insalatina misticanza salat
🧅 cipolla cipollotto scalogno zwiebel
🧄 aglio knoblauch
🍄 fungo funghi porcini pilze champignon
🌽 pannocchia mais polenta maizena
🫛 fagiolini grune-bohnen bohnen-grun piselli pisellini edamame erbsen
🫚 zenzero ingwer curcuma
🌿 basilico prezzemolo erbe rosmarino salvia menta timo coriandolo erba-cipollina basilikum petersilie salbei
🌿 minze thymian schnittlauch koriander krauter origano alloro pesto
🌱 germogli kresse sprossen sesamo sesam
🌼 fiori-di-zucca vaniglia vanillina

🥖 baguette ciabatta
🥐 cornetto croissant brioche pasta-sfoglia blatterteig
🥨 brezel laugenstange laugengeback salzstangen cracker crackers grissini taralli tarallucci salatini
🥪 tramezzini
🫓 piadina focaccia schiacciata pita
🌯 tortilla wrap
🌮 tacos nachos
🍗 pollo tacchino petto cosce alette hahnchen huhn huhner pute brust schenkel
🦆 anatra ente
🍖 agnello lamm costine costoletta braciola arrosto ossobuco cotechino zampone leberkase
🥓 speck pancetta guanciale prosciutto salame mortadella bresaola coppa lonza affettati nduja schinken salami
🥓 aufschnitt
🌭 salsiccia wurstel wurst wurstchen hot-dog
🍔 hamburger
🧆 polpette frikadelle falafel
🍢 spiedini arrosticini
🥙 kebab gyros
🐟 pesce pesci salmone merluzzo nasello orata branzino sogliola platessa trota baccala tonno-fresco fisch lachs
🐟 forelle kabeljau matjes hering dorade tonno acciughe alici sardine sgombro thunfisch sardellen sardinen
🐟 bastoncini fischstabchen
🍣 sushi
🦐 gamberi gamberetti garnele frutti-di-mare
🦞 scampi
🦪 cozze vongole
🦑 calamari totani seppia
🐙 polpo
🦀 surimi krabbe

🥛 latte kefir panna besciamella actimel ovomaltina bevanda-di-soia bevanda-di-avena bevanda-di-mandorla
🥛 bevanda-di-riso milch haferdrink sojadrink mandeldrink sahne rahm schmand creme-fraiche
🥣 yogurt jogurt skyr joghurt quark cereali muesli granola avena fiocchi-di-mais musli cornflakes flocken
🧈 burro margarina butter margarine
🥚 uovo ei eier
🫘 tofu hummus fagioli borlotti cannellini ceci lenticchie legumi kichererbsen linsen bohnen
🥧 pasta-frolla pasta-brise murbeteig crostata crostatina
🍕 pizza pasta-per-pizza pasta-per-la-pizza impasto-pizza pizzateig

🍝 pasta spaghetti penne fusilli rigatoni farfalle linguine tagliatelle lasagne maccheroni bucatini orecchiette
🍝 conchiglie paccheri ditalini pastina gnocchi risoni barilla nudeln
🥟 tortellini ravioli sofficini
🍜 noodles ramen
🍚 riso risotto reis
🍙 arancini
🌾 farro grano orzo quinoa couscous cous-cous cuscus bulgur farina semola amido mehl starke griess
🍲 dado brodo zuppa minestrone bruhe suppe bruhwurfel
🧂 sale pepe salz pfeffer
🫒 olio ol olive olivenol oliven
🌻 semi olio-di-semi olio-di-girasole kerne samen sonnenblumenol rapsol pflanzenol
🍶 aceto balsamico essig salsa-di-soia sojasauce sojasosse
🫙 maionese senape tahina capperi carciofini spezie cannella noce-moscata zafferano chiodi-di-garofano mostarda
🫙 mayonnaise mayo senf kapern gewurz zimt marmellata confettura marmelade konfiture
🍛 curry
🍞 lievito hefe fette-biscottate zwieback pangrattato pan-grattato pane-grattugiato semmelbrosel
🧁 backpulver merendine plumcake muffin
🍩 donut bombolone krapfen berliner
🥞 pancake pfannkuchen
🥄 bicarbonato natron
🥜 arachidi anacardi pistacchi cashews burro-di-arachidi burro-d-arachidi erdnussbutter croccante flips
🌰 castagne marroni maronen pinoli pinienkerne mandorle noci nocciole mandeln nuss nusse frutta-secca nutella
🌰 crema-di nusscreme
🌴 datteri
🍼 omogeneizzati

☕ caffe cialde capsule orzo-solubile lavazza illy kaffee kaffeebohnen kaffeepads kaffeekapseln kaffeefilter
☕ espresso espressobohnen
🍵 te the tisana camomilla infuso tee teebeutel
🍯 miele honig
🍫 cioccolato cioccolatini cacao crema-spalmabile barrette kinder rocher duplo hanuta kakao schokolade schoko
🍫 schokocreme riegel
🍬 caramelle gomme chewing-gum liquirizia marzapane haribo tic-tac zucchero dolcificante zucker gummibarchen
🍬 bonbon kaugummi
🍿 popcorn pop-corn snack
🍘 gallette reiswaffel
🍰 torta dolci panettone pandoro tiramisu cannoli kuchen torte stollen
🕊️ colomba
🍮 budino gelatina panna-cotta pudding
🧇 waffel
🍟 patatine patatine-fritte patate-fritte pringles chips pommes
🍦 gelato ghiaccioli sorbetto eis eiscreme
🍧 granita

💧 acqua wasser sprudel
🧃 succo sciroppo saft schorle sirup
🧋 te-freddo the-freddo estathe eistee
🍺 birra bier radler
🍷 vino lambrusco wein
🍾 prosecco spumante champagne franciacorta sekt
🍹 aperol campari spritz hugo
🍸 gin vodka vermouth
🥃 rum whisky grappa amaro amaretto liquore schnaps likor

🫧 detersivo mittel
🧺 ammorbidente smacchiatore weichspuler waschmittel waschpulver lavatrice bucato
🍽️ brillantante pastiglie piatti klarspuler tabs spulmaschinensalz tovaglia tovagliette lavastoviglie
🧽 spugna spugnette panno panni straccio sgrassatore anticalcare detergente candeggina schwamm lappen tucher
🧽 reiniger entkalker
🪟 vetri
🚽 wc
🧻 scottex carta carta-assorbente tovaglioli salviette salviettine papier kuchenrolle serviette feuchttucher
🥡 pellicola alluminio stagnola folie
🗑️ sacchi mullsacke spazzatura immondizia umido mull
🛍️ sacchetti buste bustine beutel tuten
🥤 bicchieri cannucce
🧊 gelo freezer
🍴 posate
🕯️ candele kerze teelicht teelichter
🎂 candeline
🔋 batterie pile
💡 lampadina gluhbirne
🧤 guanti handschuhe
🔥 fiammiferi accendino accendigas carbonella streichholzer holzkohle
🦟 insetticida zanzare repellente
🐱 lettiera katzenstreu gatto gatti
🐶 cane cani
🐾 croccantini futter
🪴 terriccio pianta pflanze
📦 nastro
📎 colla

🧼 sapone saponetta seife
🪥 dentifricio spazzolino collutorio colluttorio zahnpasta zahnburste mundwasser
🦷 filo-interdentale stuzzicadenti zahnseide zahnstocher
🪒 rasoio lamette gillette rasierer rasierschaum rasierklingen rasiergel
🌸 assorbenti tamponi salvaslip tampons binden slipeinlagen
☁️ cotone dischetti cotton-fioc watte wattepads wattestabchen
🤧 fazzoletti taschentucher
👶 pannolini windel
🩹 cerotti garze pflaster
🌡️ termometro
💊 aspirina tachipirina moment oki ibuprofene medicine farmaci vitamine integratori sciroppo-per-la-tosse
💊 sciroppo-tosse aspirin ibuprofen paracetamol hustensaft
💄 trucco burrocacao rossetto mascara labello lippenstift lippenbalsam
💅 smalto acetone nagellack
🌹 profumo
👁️ lenti-a-contatto
❤️ preservativi kondome

🎁 regalo geschenk
💐 fiori blumen
🎈 palloncini luftballon
📰 giornale rivista zeitung
📖 libro quaderno buch heft
🖍️ matite pennarelli stifte
✉️ francobolli briefmarken
🧸 giocattolo spielzeug
🧦 calze calzini socken
👟 scarpe schuhe
`;

// [word, emoji]
export const WORDS = LINES.split('\n').flatMap((line) => {
  const [emoji, ...words] = line.trim().split(/\s+/);
  return words.map((word) => [word, emoji]);
});
const EMOJI = new Map(WORDS);

// Cuts, shapes and wrappings: the emoji comes from the other word, if the name has one. Filetto di
// salmone and Lachsfilet are fish, carta da regalo is for a present.
const FORMS = new Set(`carne filetto fettine bistecca cotoletta spezzatino macinato macinata trita tagliata frutta carta
  pastiglie sacchetti buste bustine fleisch filet schnitzel steak kotelett braten hack gulasch sosse sauce papier
  beutel tuten`.split(/\s+/));

export function emojiOf(item) {
  if (/\p{Extended_Pictographic}/u.test(item.name)) return ''; // somebody has written one in the name: that is the one
  const { sign, found } = recognise(item.name);
  const word = found.find((f) => !FORMS.has(f.word)) ?? found[0];
  return EMOJI.get(sign) ?? EMOJI.get(word?.word) ?? DEPTS[word?.dept ?? deptOf(item)].emoji;
}
