import { ArrowLeft, TrainFront } from "lucide-react";
import Logo from "./Logo";

export default function NotFoundView() {
  return (
    <div className="page">
      <header className="page-head page-head--compact">
        <div className="page-head__top">
          <Logo light />
        </div>
        <span className="eyebrow eyebrow--light">Binario sbagliato</span>
        <h1>Treno non trovato</h1>
        <p>Questo treno non è più nel tabellone.</p>
      </header>

      <main className="page-content">
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <TrainFront size={26} />
          </span>
          <h2>Riprova dal tabellone</h2>
          <p>Gli aggiornamenti della community sono nei thread dei treni.</p>
          <a className="btn btn--primary" href="#/">
            <ArrowLeft size={17} /> Torna ai treni
          </a>
        </div>
      </main>
    </div>
  );
}
