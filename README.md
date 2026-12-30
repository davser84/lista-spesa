# Spesa

Lista della spesa condivisa tra due persone: una web app per iPhone, senza App Store.
Le voci da comprare sono divise per reparto. Quelle comprate scendono in fondo e restano lì; un tocco le rimette in lista. La stessa voce non può esistere due volte.

In questo repository c'è solo l'app. La lista sta in un database Firebase (Firestore) e la vedono solo i due account scritti nelle regole di accesso.

## Configurazione, una volta sola

Basta il piano gratuito di Firebase (Spark), che non chiede una carta.

1. **Progetto.** Su [console.firebase.google.com](https://console.firebase.google.com) crea un progetto. Gemini e Google Analytics non servono: lasciali spenti.
2. **I due account.** In *Security > Authentication*, scheda *Sign-in method*, attiva *Email/password*. Nella scheda *Users* crea i due account con *Add user*, con password lunghe e non usate altrove: sono la chiave della lista. Poi in *Settings > User actions* togli la spunta a *Enable create (sign-up)*, così nessun altro può registrarsi.
3. **Database e regole.** In *Databases & Storage > Firestore* scegli *Create database*: edizione *Standard* e ID `(default)`, se te li chiede, posizione `europe-west3` (Francoforte) e **Production mode**. Non *Test mode*: apre il database a chiunque. Poi, nella scheda *Rules*, sostituisci tutto con il contenuto di `firestore.rules`, metti al posto di `UID_1` e `UID_2` gli UID dei due account (li trovi in *Authentication > Users*) e pubblica con *Publish*.
4. **Collegamento.** Nella pagina iniziale del progetto aggiungi un'app web (icona `</>`), senza Firebase Hosting. Copia i valori di `firebaseConfig` in `js/firebase-config.js`.
5. **Pubblicazione.** Carica i file in un repository GitHub e attiva *Settings > Pages > Deploy from a branch > main, / (root)*.

## Controllare che la lista sia chiusa

Dopo il passo 3 apri questo indirizzo in una finestra privata, con l'ID del tuo progetto:

    https://firestore.googleapis.com/v1/projects/ID-PROGETTO/databases/(default)/documents/items

Deve rispondere con un errore 403, *Missing or insufficient permissions*. Se risponde `{}` o mostra delle voci, le regole pubblicate non sono quelle di `firestore.rules`.

Per controllare che non basti un account qualsiasi, a app pubblicata crea un terzo account di prova ed entra nell'app con quello: deve comparire *Account non autorizzato*. Poi eliminalo.

## Sugli iPhone

Apri l'indirizzo di GitHub Pages in Safari, poi *Condividi > Aggiungi alla schermata Home*. Apri Spesa dalla nuova icona ed entra con uno dei due account: l'accesso resta.

Per eliminare una voce, falla scorrere verso sinistra e tocca *Elimina*, oppure trascinala per almeno due terzi della riga. Per sei secondi *Annulla* la riporta indietro. La matita la modifica.

## Portare qui la lista di Note o Promemoria

Copia la lista, una voce per riga, e incollala nel campo *Cerca o aggiungi*. L'app chiede se metterla da comprare o tra i già comprati, e salta quello che c'è già.

## I reparti

L'app sceglie il reparto dal nome del prodotto, in italiano o in tedesco. Quello che non riconosce finisce in *Altro*: con la matita gli si dà il reparto giusto, e resta quello. L'ordine dei reparti si cambia nelle impostazioni, trascinandoli, e vale su tutti e due i telefoni.

Le parole riconosciute sono in `js/departments.js`: per aggiungerne una basta scriverla nell'elenco del suo reparto.

## Chi scrive e chi compra

A destra di ogni voce c'è l'iniziale di chi l'ha messa in lista; il pallino spuntato ha il colore di chi l'ha comprata. La matita lo dice a parole. Se una voce già comprata torna in lista, conta chi ce la rimette; se però era stata spuntata da meno di un'ora, l'app lo prende per un tocco sbagliato e l'iniziale, se c'era, non cambia.

Alla prima apertura l'app chiede a ciascuno il suo nome, che si cambia poi nelle impostazioni. Il primo che lo scrive prende l'arancione. I nomi stanno nel database, non in questo repo. Le voci salvate prima della versione 0.5.0 restano senza iniziale finché qualcuno non le tocca.

## I negozi

Se comprate cose diverse in negozi diversi, scrivi i loro nomi in *Impostazioni > Negozi*, a cominciare da quello principale: ognuno avrà la sua lista e il suo ordine dei reparti. Le voci che c'erano già restano in quello principale; per spostarne una, tocca la sua matita. Una voce già conosciuta torna da sola nella lista del suo negozio, anche se la scrivi da un'altra. I nomi dei negozi stanno nel database, non in questo repo.

## Le emoji

L'emoji accanto a ogni voce la sceglie l'app dal nome. Non viene salvata: nel database resta solo il nome. Se ne scrivi una tu nel nome, vale quella. L'elenco è in `js/emoji.js`; un prodotto che non c'è prende l'emoji del suo reparto.

## Aggiornare l'app

Dopo ogni modifica ai file, `js/firebase-config.js` compreso, aumenta `VERSION` in `sw.js`. I telefoni prendono la nuova versione alla prima apertura con la rete (a volte l'app va chiusa e riaperta).

L'icona fa eccezione: iOS non la cambia a un'app già installata. Quando l'app segna *Sincronizzata*, toglila dalla schermata Home, riaggiungila da Safari ed entra di nuovo. Il disegno è in `icons/icon.svg`; se lo cambi, aumenta anche il numero dopo `?v=` in `index.html` e `manifest.webmanifest`.

## Se serve

- **Telefono perso:** in *Authentication > Users* disattiva l'account o reimpostane la password. L'accesso di quel telefono cade entro un'ora.
- **Una terza persona:** crea un altro account e aggiungi il suo UID nelle regole.
- **Avviso di «chiave API pubblica»:** `apiKey` è fatta per stare nella pagina e non apre la lista. In questo repository non va mai messo invece un file di *service account*: quello scavalca le regole.

## Sviluppo

Nessuna compilazione: basta un server statico, per esempio `python3 -m http.server`. Test: `node --test tests/*.mjs`.

`js/vendor/firebase.js` contiene solo le parti di Firebase che l'app usa. Per aggiornarlo:

    npm install firebase esbuild
    npx esbuild js/vendor/firebase.entry.js --bundle --format=esm --minify --target=safari16 --legal-comments=eof --outfile=js/vendor/firebase.js

Librerie incluse, con le loro licenze in `js/vendor/` e `fonts/`: Firebase JS SDK (Apache 2.0), Preact (MIT), htm (Apache 2.0), carattere Atkinson Hyperlegible Next (OFL).
