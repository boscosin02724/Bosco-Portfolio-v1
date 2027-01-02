import { CaseStory } from "./CaseStory";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { mplusCaseStudy } from "../data/portfolio";
import { CaseNav } from "./CaseNav";

const caseStudy = mplusCaseStudy;

export function MplusProjectPage() {
  return (
    <div className="case-page mplus-case bg-paper text-ink selection:bg-accent selection:text-white">
      <CaseNav />

      <main>
        <section className="case-hero case-hero-clean">
          <img src={caseStudy.cover} alt={caseStudy.title} />
          <div className="case-hero-overlay">
            <a className="case-back-link" href="/#work">
              <ArrowLeft size={16} /> Back to Work
            </a>
            <div className="case-hero-copy">
              <p>{caseStudy.category}</p>
              <h1>{caseStudy.title}</h1>
              <div>
                <span>{caseStudy.year}</span>
                <span>Role: {caseStudy.role}</span>
              </div>
            </div>
          </div>
        </section>

        <CaseStory story={caseStudy}/>

        <section className="case-section case-concept">
          <div>
            <p className="case-eyebrow">Design Direction</p>
            <h2>A contemporary cultural gala shaped through light, flow and hospitality.</h2>
          </div>
          <div className="case-narrative-grid hahalulu-focus-grid">
            {caseStudy.focus.map((item, index) => (
              <div key={item.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{item.title}</p>
                <small>{item.text}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="case-section case-gallery-section">
          <div className="case-section-heading">
            <p className="case-eyebrow">Image Gallery</p>
            <h2>Event zones composed as a cinematic guest journey.</h2>
          </div>
          <div className="case-gallery">
            {caseStudy.gallery.map((item) => (
              <figure key={item.image} className={`case-gallery-item case-gallery-${item.layout}`}>
                <img loading="lazy" decoding="async" src={item.image} alt={item.caption} />
                <figcaption>{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="case-section mplus-film">
          <div className="case-section-heading">
            <p className="case-eyebrow">On the night</p>
            <h2>From the cocktail reception to the dinner table.</h2>
          </div>
          <video
            aria-label="M+ Gala highlights showing the reception screens, dinner hall and printed menu"
            src="/projects/mplus/gala-details.mp4"
            poster="/projects/mplus/gala-details.jpg"
            width="1920" height="1080"
            muted loop playsInline controls preload="metadata"
            autoPlay={!window.matchMedia("(prefers-reduced-motion: reduce)").matches}
          />
        </section>

        <section className="case-section case-contribution">
          <div>
            <p className="case-eyebrow">My Contribution</p>
            <h2>
              I developed the spatial concept and presentation visuals for the tender, planned the guest journey and helped design the printed dinner menu.
            </h2>
          </div>
          <div className="contribution-grid">
            {caseStudy.contributions.map((item, index) => (
              <div key={item}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="case-closing">
          <p>{caseStudy.closing}</p>
          <div>
            <a href="/#work">
              Back to Selected Projects <ArrowUpRight size={16} />
            </a>
            <a href="/#contact">
              Contact <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
