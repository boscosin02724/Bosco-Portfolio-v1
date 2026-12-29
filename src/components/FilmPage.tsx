import { ArrowUpRight } from "lucide-react";
import type { animationProjects } from "../data/portfolio";
import { rowFor } from "./catalog";
import { CaseNav } from "./CaseNav";

export function FilmPage({ film }: { film: (typeof animationProjects)[number] }) {
  return <div className="case-page film-page">
    <CaseNav filter={rowFor(film.slug)}/>
    <main>
      <section className="case-hero case-hero-clean">
        <img src={film.image} alt={film.title}/>
        <div className="case-hero-overlay"><div className="case-hero-copy">
          <h1>{film.title}</h1>
          {film.link && <a className="film-watch" href={film.link} target="_blank" rel="noreferrer">
            Watch full film <ArrowUpRight size={17}/>
          </a>}
        </div></div>
      </section>
      <section className="film-credit" aria-label="Film details">
        <h2>{film.discipline}</h2>
        <div>
          {film.link && <p>{film.summary}</p>}
          {film.note && <p>{film.note}</p>}
          <dl>
            <div><dt>Format</dt><dd>{film.animationType}</dd></div>
            <div><dt>Duration</dt><dd>{film.duration}</dd></div>
            <div><dt>Visual style</dt><dd>{film.aesthetic}</dd></div>
            {film.year !== "—" && <div><dt>Year</dt><dd>{film.year}</dd></div>}
          </dl>
        </div>
      </section>
    </main>
  </div>;
}

