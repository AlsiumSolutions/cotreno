# CoTreno

**Il Waze dei treni.** Un'app mobile-first per seguire i treni, condividere
quick report e aggiornamenti, guadagnare XP e crescere di livello.

**Online:** <https://alsiumsolutions.github.io/cotreno/>  
**Repository:** <https://github.com/AlsiumSolutions/cotreno>

![CoTreno — home](docs/preview-home.png)

## Funzionalità

- **Tabellone treni**: 16 treni su 8 tratte, con ricerca per numero, stazione o
  fermata, filtri, preferiti e stato del viaggio. La community iniziale include
  52 commenti e 172 quick report.
- **Quick report a conteggio**: *Affollato*, *Ritardo*, *Soppresso*, *In orario*,
  *Posti liberi* e *Binario cambiato*. Il numero di segnalazioni è visibile sul
  pulsante stesso: un tap aggiunge la tua segnalazione. I quick report non
  finiscono nel thread dei commenti e non hanno frecce su/giù. Lo stesso tipo
  nella stessa sezione non è ripetibile per 10 minuti.
- **Thread del treno e della tratta**: puoi commentare il singolo treno oppure
  l'intera tratta. Gli aggiornamenti di tratta valgono per tutti i treni del
  collegamento.
- **Voti e priorità**: upvote e downvote sono reversibili. La priorità nel
  thread è `punteggio + livello`; i capotreno restano sempre in cima.
- **Capotreno autenticato**: per pubblicare come capotreno serve un codice.
  L'accesso resta attivo per la sessione del browser e si può disattivare dal
  profilo.
- **Profilo, XP e livelli**: commenti, quick report e upvote fanno crescere il
  livello e sbloccano nuovi titoli. Il profilo mostra anche upvote ricevuti e
  dati.
- **Commenti progressivi**: prima del livello 4 si pubblicano solo quick report
  e messaggi rapidi preimpostati (6). Dal livello 4 si sbloccano i commenti
  liberi. I capotreno autenticati possono scrivere subito.
- **Tema scuro e tema chiaro**: il tema scuro è quello predefinito; dal profilo
  si passa al tema chiaro con un interruttore.
- **Multilingua (i18n)**: interfaccia in italiano e inglese, con selettore nel
  profilo. Le stringhe sono estratte in `src/i18n/locales/it.json` e
  `en.json` e caricate con `i18next` + `react-i18next`; anche date e orari
  seguono la lingua attiva.
- **Moderazione**: parolacce e insulti bloccano il commento, che non viene
  censurato ma deve essere modificato. Lo stesso vale per link, linguaggio
  promozionale, testo quasi tutto in maiuscolo, ripetizioni e punteggiatura
  eccessiva.
- **Anti-spam**: cooldown tra invii (8 secondi per i commenti, 4 secondi per i
  quick report), blocco dei commenti duplicati per 15 minuti e 3 segnalazioni
  spam per nascondere un commento.
- **Altro**: nickname, link condivisibili, copia del link e aggiornamenti con
  orari e fermate.

## Avvio

```bash
npm install
npm run dev
```

Apri l'URL mostrato da Vite (di default `http://localhost:5173`).

```bash
npm run build     # build di produzione in dist/
npm run preview   # anteprima della build
npm test          # test di moderazione, antispam, livelli, ordinamento e i18n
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
| Commento pubblicato | +10 |
| Quick report pubblicato | +20 |
| Upvote ricevuto su un proprio commento | +5 |
| Upvote dato a un altro commento | +2 |

L'XP per un upvote dato viene riconosciuto una sola volta per commento.
Le soglie dei livelli partono da 100 XP per il livello 2, 250 per il livello 3,
450 per il livello 4 e proseguono con 50 XP in più per ogni livello.

Nel thread, dopo i capotreno, i commenti sono ordinati per
`(upvote - downvote) + livello`; a parità contano punteggio, livello e recenza.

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
`gh-pages`. Per aggiornarla dopo una modifica:

```bash
npm run build
```

Poi pubblica il contenuto di `dist/` sul branch `gh-pages`.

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
  App.jsx                  # routing, stato, XP, voti, accesso capotreno e tema
  components/              # viste, card, composer, thread, sheet e profilo
  i18n/
    index.js               # configurazione i18next e lingue supportate
    locales/
      it.json              # stringhe italiane
      en.json              # stringhe inglesi
  lib/
    seed.js                # treni, tratte e community iniziale
    quickReports.js        # quick report e icone
    presetMessages.js      # messaggi rapidi per i livelli bassi
    levels.js              # XP, soglie e titoli dei livelli
    moderation.js          # rilevamento linguaggio non consentito
    spam.js                # filtri anti-spam, cooldown e soglia segnalazioni
    profile.js             # statistiche del profilo
    thread.js              # priorità commenti, ricerca e ordinamento treni
    format.js              # date, orari, avatar
  styles.css
tests/
  logic.test.mjs
docs/
  preview-home.png
  preview-thread.png
  preview-light.png
  preview-auth.png
  preview-language.png
```

![CoTreno — profilo in modalità chiara](docs/preview-light.png)
