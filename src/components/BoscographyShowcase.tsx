import { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";

const archiveUrl = "https://bc813323.boscography.pages.dev/";

const archivePhotographs = [
  {
    index: "001",
    title: "微光",
    src: "https://bc813323.boscography.pages.dev/assets/thumbs/000018580022.jpg",
    className: "boscography-photo boscography-photo-one",
  },
  {
    index: "002",
    title: "留白",
    src: "https://bc813323.boscography.pages.dev/assets/thumbs/DSC02231-2.jpg",
    className: "boscography-photo boscography-photo-three",
  },
  {
    index: "007",
    title: "回聲",
    src: "https://bc813323.boscography.pages.dev/assets/thumbs/DSC01909-2.jpg",
    className: "boscography-photo boscography-photo-two",
  },
  {
    index: "012",
    title: "浮光",
    src: "https://bc813323.boscography.pages.dev/assets/thumbs/R0100120-2.jpg",
    className: "boscography-photo boscography-photo-four",
  },
  {
    index: "018",
    title: "暗房",
    src: "https://bc813323.boscography.pages.dev/assets/thumbs/R0103889.jpg",
    className: "boscography-photo boscography-photo-five",
  },
] as const;

export function BoscographyShowcase() {
  useEffect(() => {
    const warmedImages: HTMLImageElement[] = [];
    const warmArchiveImages = () => {
      archivePhotographs.forEach((photograph) => {
        const image = new Image();
        image.decoding = "async";
        image.fetchPriority = "low";
        image.src = photograph.src;
        void image.decode().catch(() => undefined);
        warmedImages.push(image);
      });
    };

    const timer = window.setTimeout(warmArchiveImages, 500);
    return () => {
      window.clearTimeout(timer);
      warmedImages.forEach((image) => {
        image.removeAttribute("src");
      });
    };
  }, []);

  return (
    <section id="photography" className="boscography-showcase" aria-labelledby="photography-title">
      <a
        className="boscography-archive"
        href={archiveUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Enter the Photography archive"
      >
        <div className="boscography-canvas">
          <div className="boscography-grid" aria-hidden="true" />
          <p className="boscography-meta boscography-meta-top">
            <span className="photography-status-dot" />
            Personal Practice / 2025—2026
          </p>
          <p className="boscography-meta boscography-meta-left">
            M / ISO 400 / 1—125
          </p>
          <p className="boscography-meta boscography-meta-right">
            Frame 004 / 053
          </p>
          <p className="boscography-meta boscography-meta-bottom">
            28 MM / F 2.0
          </p>

          <div className="photography-viewfinder" aria-hidden="true">
            <span className="photography-corner photography-corner-tl" />
            <span className="photography-corner photography-corner-tr" />
            <span className="photography-corner photography-corner-bl" />
            <span className="photography-corner photography-corner-br" />
          </div>

          <div className="boscography-wordmark">
            <h2 id="photography-title">Photography</h2>
            <span>Visual Diary</span>
          </div>

          {archivePhotographs.map((photograph) => (
            <figure key={photograph.index} className={photograph.className}>
              <img src={photograph.src} alt={photograph.title} loading="lazy" decoding="async" />
              <figcaption>
                <span>{photograph.index}</span>
                <span>{photograph.title}</span>
              </figcaption>
            </figure>
          ))}

          <div className="photography-meter" aria-hidden="true">
            <span>−2</span>
            <i />
            <span>−1</span>
            <i />
            <strong>0</strong>
            <i />
            <span>+1</span>
            <i />
            <span>+2</span>
          </div>

          <div className="boscography-enter">
            <span>Enter archive</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </div>
        </div>
      </a>
    </section>
  );
}
