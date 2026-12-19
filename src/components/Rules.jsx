import {
  Gauge,
  Radio,
  Route,
  ShieldAlert,
  TrainFront,
  Zap,
} from "lucide-react";

export const RULES = [
  {
    icon: TrainFront,
    title: "Capotreno in cima",
    text: "Chi pubblica come capotreno, dopo aver inserito il codice, compare sempre in cima al thread.",
  },
  {
    icon: Gauge,
    title: "Punteggio e livello",
    text: "Tra gli altri commenti la priorità è punteggio (upvote meno downvote) più livello. A parità vince il più recente.",
  },
  {
    icon: Route,
    title: "Treno o tratta",
    text: "Puoi aggiornare il singolo treno oppure l'intera tratta: gli aggiornamenti di tratta valgono per tutti i treni del collegamento.",
  },
  {
    icon: Radio,
    title: "Quick report separati",
    text: "I quick report sono contatori nella sezione dedicata: il numero compare sul pulsante e cresce con ogni segnalazione. Non finiscono nel thread dei commenti.",
  },
  {
    icon: Zap,
    title: "XP, livelli e commenti",
    text: "Commenti, quick report e upvote fanno crescere il profilo. Prima del livello 4 si pubblicano messaggi rapidi e quick report; i commenti liberi si sbloccano dal livello 4. I capotreno autenticati possono scrivere subito.",
  },
  {
    icon: ShieldAlert,
    title: "Moderazione",
    text: "Parolacce e insulti bloccano il commento. Anche link, linguaggio promozionale, testo ripetuto, tutto maiuscolo e invii troppo frequenti vengono fermati. Con 3 segnalazioni spam un commento viene nascosto.",
  },
];

export function RulesList({ compact = false }) {
  return (
    <ul className={`rules-list ${compact ? "rules-list--compact" : ""}`}>
      {RULES.map(({ icon: Icon, title, text }) => (
        <li className="rule" key={title}>
          <span className="rule__icon" aria-hidden="true">
            <Icon size={18} strokeWidth={2} />
          </span>
          <div>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
