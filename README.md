# CoTreno

**Il Waze dei treni.** Un'app mobile-first per seguire la **FL5 Lazio** e le
linee regionali che passano per Ladispoli-Cerveteri in tempo reale,
condividere quick report e aggiornamenti, guadagnare XP e crescere di livello.

**Online:** <https://alsiumsolutions.github.io/cotreno/>  
**Repository:** <https://github.com/AlsiumSolutions/cotreno>

![CoTreno — home FL5 e regionali](docs/preview-home.png)

## Funzionalità

- **FL5 e regionali in tempo reale**: tabellone con FL5, regionali
  Roma–Pisa e Roma–Grosseto (incluse le corse FL5 che terminano a Tiburtina o
  partono da Tuscolana), 16 stazioni selezionabili con combobox **Partenza**.
  Il combobox **Arrivo** include capolinea e fermate intermedie e mostra i
  treni che vi si fermano; l'orario di arrivo visualizzato è quello della
  fermata scelta, non del capolinea. Ci sono anche ricerca, filtri per ritardo/
  soppressione/preferiti e aggiornamento manuale. Su mobile il primo tocco sul
  combobox apre la tendina senza far comparire la tastiera e passa al
  placeholder «Digita per filtrare…»; la tastiera si apre al secondo tocco.
  Sul mobile il placeholder resta finché il campo è aperto o ha il focus;
  quando il focus esce ricompare l'opzione selezionata. Su desktop il campo
  mostra sempre l'opzione selezionata.
- **Data, ora e paginazione**: è possibile impostare data e ora di partenza
  con un selettore calendario/orario personalizzato (default **adesso**, con
  pulsante *Adesso* interno) e scorrere i treni successivi con i pulsanti
  **Pagina precedente** e **Pagina successiva** oppure con i numeri di pagina e
  l'icona per tornare subito a **pagina 1**.
- **Treni in viaggio e precedenti**: il tabellone mostra anche i treni già
  partiti dalla stazione selezionata ma non ancora arrivati a destinazione
  (ultime 6 ore). Sopra la lista, il tasto **Mostra 10 treni precedenti** carica
  a ogni pressione altri 10 treni già arrivati, andando via via più indietro.
  I treni sono sempre ordinati per orario di partenza. Per i treni arrivati il
  ritardo mostrato è quello di arrivo alla fermata scelta nel filtro **Arrivo**
  o, senza filtro, al capolinea. Se l'API non fornisce un orario reale di
  arrivo, la scheda resta su «Orario programmato».
- **Orari sempre in ora italiana**: anche se il dispositivo è in un altro fuso,
  le partenze e gli arrivi restano quelli italiani. Il giorno relativo appare
  per le corse oltre la mezzanotte e il countdown usa ore e minuti.
- **Quick report per tipo, scorrevoli**: 16 azioni in 5 tipi
  (*Affollamento*, *Puntualità*, *Binario*, *Annunci*, *Servizi essenziali*),
  con etichette, icone e contatori. Il tipo si sceglie con schede e
  le azioni restano pulsanti scorrevoli, senza pagine. Il ritardo è un unico
  pulsante generico; meteo, bar, Wi-Fi e display sono stati rimossi.
- **Sostituzione con storico**: se scegli un'altra azione dello stesso tipo
  per lo stesso treno o tratta, la tua precedente viene sostituita. Le azioni
  sostituite restano nello storico del profilo, insieme a quelle attive.
- **XP mirato**: guadagni XP solo per il primo commento e per la prima azione
  rapida di ogni tipo su un treno o una tratta. Le azioni successive restano
  pubblicabili ma senza XP.
- **Thread del treno e della tratta**: commenti sul singolo treno o sull'intera
  linea, con 15 messaggi rapidi selezionabili da un combobox e accesso ai
  profili pubblici. Dalla home i commenti della tratta si aprono direttamente
  dalla sezione **Commenti sulla tratta**, senza dover scegliere prima un treno.
- **Profili pubblici**: da ogni commento apri il profilo dell'autore. Il
  profilo mostra livello, statistiche e le ultime segnalazioni, comprese quelle
  sostituite.
- **Community di esempio**: 38 utenti di esempio (di cui 6 capotreno) con
  commenti e quick report collegati ai treni reali delle linee coperte. I
  profili di esempio sotto il livello 4 usano solo messaggi rapidi
  preimpostati.
- **Voti e cronologia**: upvote e downvote sono reversibili. I messaggi del
  thread restano in ordine di invio, dal più vecchio al più recente; ruolo,
  punteggio e livello non cambiano l'ordine.
- **Capotreno autenticato**: per pubblicare come capotreno serve un codice.
  L'accesso resta attivo per la sessione del browser e si può disattivare dal
  profilo.
- **Profilo, XP e livelli**: commenti, quick report e upvote fanno crescere il
  livello e sbloccano nuovi titoli. Il profilo mostra anche upvote ricevuti e
  dati. Il profilo demo iniziale è al livello 3, a 9 XP dal livello 4.
- **Commenti progressivi**: prima del livello 4 si pubblicano solo quick report
  e messaggi rapidi preimpostati (15). Dal livello 4 si sbloccano i commenti
  liberi. I capotreno autenticati possono scrivere subito.
- **Tema scuro e tema chiaro**: il tema scuro è quello predefinito; dal profilo
  si passa al tema chiaro con un interruttore.
- **Animazioni leggere e spinner con logo**: la landing entra con una comparsa
  progressiva preceduta da un breve splash con il marchio, mentre caricamenti e
  cambi pagina del tabellone mostrano un unico spinner a tutta pagina, riusato
  in ogni contesto, con il logo. Il passaggio tra le sezioni e il dettaglio
  treno fa fade out della vecchia pagina, mostra lo spinner per un attimo e
  poi fa fade in della nuova; se i dati del dettaglio non sono pronti lo
  spinner prosegue. Le animazioni usano solo transform/opacity; con
  `prefers-reduced-motion` si fermano i movimenti ambientali, mentre ingresso e
  spinner restano visibili. Lo spinner del cambio pagina del tabellone resta
  visibile almeno 320 ms.
- **Multilingua (i18n)**: interfaccia in italiano e inglese, con selettore nel
  profilo. Le stringhe sono estratte in `src/i18n/locales/it.json` e
  `en.json` e caricate con `i18next` + `react-i18next`; anche date e orari
  seguono la lingua attiva.
- **Moderazione**: parolacce, insulti e bestemmie, anche in forme dialettali e
  abbreviate, bloccano il commento, che non viene censurato ma deve essere
  modificato. Lo stesso vale per link, linguaggio promozionale, testo quasi
  tutto in maiuscolo, ripetizioni e punteggiatura eccessiva.
- **Anti-spam**: cooldown tra invii (8 secondi per i commenti, 4 secondi per i
  quick report), blocco dei commenti duplicati per 15 minuti e 3 segnalazioni
  spam per nascondere un commento.
- **Altro**: nickname, link condivisibili, copia del link e aggiornamenti con
  orari e fermate.

![CoTreno — tabellone Ladispoli-Cerveteri con FL5, Roma–Pisa e Roma–Grosseto](docs/preview-ladispoli.png)

## Dati treni, fonti e limiti

I dati arrivano dall'API pubblica di [Transitous](https://transitous.org/),
che per l'Italia si appoggia a **BusOne** e **Trenitalia**. La ricerca usa gli
endpoint `/stoptimes` e `/trip`; i dettagli vengono scaricati solo per i treni
nuovi del tabellone.

- **Uso non commerciale**: il progetto è open source e non commerciale.
- **Attribuzione**: i crediti a Transitous, BusOne/Trenitalia e OpenStreetMap
  sono visibili nel footer della home e nella scheda informativa.
- **Contatto**: il link al repository GitHub è nel footer della home.
- **Stazioni coperte**: Roma Termini, Roma Tiburtina, Roma Tuscolana, Roma
  Ostiense, Roma Trastevere, Roma San Pietro, Roma Aurelia, Maccarese-Fregene,
  Torre in Pietra-Palidoro, Ladispoli-Cerveteri, Marina di Cerveteri, Santa
  Severa, Santa Marinella, Civitavecchia, Pisa Centrale e Grosseto.
- **Tempo reale**: in alcuni orari (soprattutto di notte o per corse lontane)
  Transitous restituisce solo l'orario programmato. In quel caso l'app mostra
  comunque **In orario**.
- **Linee coperte**: FL5 Lazio e tutte le linee regionali che passano per
  Ladispoli-Cerveteri: Roma–Pisa, Roma–Grosseto e le corse FL5 con capolinea
  Tiburtina/Tuscolana.
- **Limiti dei dati**: il binario non è sempre disponibile nei dati Transitous;
  Italo non è incluso. I treni mostrati sono corse regionali.

Riferimenti: [fonti Transitous](https://transitous.org/sources/),
[OpenStreetMap](https://www.openstreetmap.org/copyright).

## Avvio

```bash
npm install
npm run dev
```

Apri l'URL mostrato da Vite (di default `http://localhost:5173`).

```bash
npm run build     # build di produzione in dist/
npm run preview   # anteprima della build
npm test          # test di moderazione, antispam, livelli, seed, linee e i18n
```

## Codice capotreno

Il codice predefinito è **`CREW-2026`**.

Per usare un codice diverso, imposta `VITE_CONDUCTOR_CODE`:

```bash
VITE_CONDUCTOR_CODE=IL-TUO-CODICE npm run dev
```

Su Vercel basta aggiungere la stessa variabile tra le Environment Variables del
progetto. L'accesso capotreno si richiede dal thread di un treno, scegliendo il
ruolo *Capotreno* o il pulsante *Pubblica come capotreno*. Oltre a fissare i
commenti in cima, l'accesso sblocca il testo libero anche sotto il livello 4.

## XP e livelli

| Azione | XP |
| --- | --- |
| Primo commento su un treno o una tratta | +10 |
| Prima azione rapida di ogni tipo | +20 |
| Upvote ricevuto su un proprio commento | +5 |
| Upvote dato a un altro commento | +2 |

Il commento dà XP solo la prima volta nello stesso thread; le azioni rapide
danno XP solo per il primo utilizzo di ogni tipo (affollamento, puntualità,
binario, annunci, servizi essenziali) su un treno o una tratta. Le azioni successive
sono pubblicabili ma senza XP.

L'XP per un upvote dato viene riconosciuto una sola volta per commento.
Le soglie dei livelli partono da 100 XP per il livello 2, 250 per il livello 3,
450 per il livello 4 e proseguono con 50 XP in più per ogni livello.

Nel thread i messaggi restano in ordine di invio, dal più vecchio al più
recente. Ruolo, punteggio e livello non cambiano l'ordine.

![CoTreno — thread del treno](docs/preview-thread.png)

## Multilingua

L'app usa **i18next** e **react-i18next**. La lingua predefinita è l'italiano;
dal profilo si sceglie *Italiano* o *English*. La preferenza viene salvata in
`localStorage` (`cotreno:language`) e la selezione aggiorna anche `<html lang>`,
il titolo della pagina e la meta description.

Tutte le stringhe dell'interfaccia sono nei file di traduzione:

- `src/i18n/locales/it.json`
- `src/i18n/locales/en.json`

Per aggiungere una lingua basta copiare un file di traduzione, tradurlo e
registrarlo in `src/i18n/index.js`.

I contenuti della community e i nomi propri (treni, stazioni, commenti
iniziali, nickname) restano dati e non vengono tradotti.

![CoTreno — selezione lingua](docs/preview-language.png)

## Build e deploy

La versione pubblica è pubblicata su GitHub Pages e viene servita dal branch
`gh-pages`. Il deploy è manuale: dopo `npm run build`, pubblica il contenuto di
`dist/` sul branch `gh-pages`. Il workflow GitHub Actions non viene usato.

Il progetto resta pronto anche per Vercel: framework Vite, build in `dist/` e
routing via hash, quindi non servono regole di rewrite. Da Vercel basta
importare la repository oppure eseguire:

```bash
npx vercel
```

La configurazione è in `vercel.json`.

## Struttura

```text
src/
  App.jsx                  # routing, stato, XP, voti, dati live, accesso capotreno e tema
  components/              # viste, card, composer, thread, profili, sheet e crediti
  i18n/
    index.js               # configurazione i18next e lingue supportate
    locales/
      it.json              # stringhe italiane
      en.json              # stringhe inglesi
  lib/
    fl5.js                 # stazioni, API Transitous e normalizzazione corse regionali
    seed.js                # community di esempio collegata ai treni reali
    quickReports.js        # 16 azioni in 5 tipi, conteggi e sostituzione
    presetMessages.js      # messaggi rapidi per i livelli bassi
    levels.js              # XP, soglie e titoli dei livelli
    moderation.js          # rilevamento linguaggio non consentito
    spam.js                # filtri anti-spam, cooldown e soglia segnalazioni
    profile.js             # statistiche, profili pubblici e storico segnalazioni
    thread.js              # ordinamento cronologico commenti, ricerca e treni
    format.js              # date, orari, avatar
  styles.css
tests/
  logic.test.mjs
docs/
  preview-home.png
  preview-ladispoli.png
  preview-thread.png
  preview-profile.png
  preview-light.png
  preview-auth.png
  preview-language.png
```

![CoTreno — profilo pubblico con storico segnalazioni](docs/preview-profile.png)

## Licenza

Il codice è distribuito con licenza **MIT**. Vedi [LICENSE](LICENSE).

I dati treni restano soggetti alle condizioni delle rispettive fonti;
Transitous e BusOne/Trenitalia vanno usati in modo non commerciale con
attribuzione. Vedi la sezione [Dati treni, fonti e limiti](#dati-treni-fonti-e-limiti).
