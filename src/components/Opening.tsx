export function Opening({loading}:{loading:boolean}) {
  return <div className="opening-readout" role="progressbar" aria-label="Loading showreel"
    aria-hidden={!loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
    <div className="load-percent"><span>00</span>%</div>
  </div>;
}
