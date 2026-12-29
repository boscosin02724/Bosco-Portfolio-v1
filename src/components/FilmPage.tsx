import { CaseStory } from "./CaseStory";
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
      <CaseStory story={{
        overview:film.summary.split(". ")[0]+".",
        role:film.discipline,
        description:film.summary.split(". ").slice(1).join(". "),
        process:film.note,
        info:[["Format",film.animationType],["Duration",film.duration],["Visual style",film.aesthetic],["Year",film.year]]
      }}/>
    </main>
  </div>;
}

