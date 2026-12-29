type Story = {
  overview:string;
  role:string;
  description?:string;
  workflow?:string;
  process?:string;
  info?:readonly (readonly string[])[];
};
export function CaseStory({story}:{story:Story}) {
  const facts=story.info?.filter(([key,value])=>key!=="Role"&&value!=="—");
  return <div className="case-story">
    <section>
      <header><span>[ 01 ]</span><span>[ Overview ]</span><span>[ The brief ]</span></header>
      <h2>{story.overview}</h2>
    </section>
    <section>
      <header><span>[ 02 ]</span><span>[ Contribution ]</span><span>[ My role ]</span></header>
      <div className="story-columns">
        <div><small>[ Discipline ]</small><h3>{story.role}</h3></div>
        <div><small>[ Approach ]</small>
          {[story.description,story.workflow,story.process].filter(Boolean).map(p=><p key={p}>{p}</p>)}
        </div>
      </div>
    </section>
    {facts?.length ? <section>
      <header><span>[ 03 ]</span><span>[ Project details ]</span><span>[ {String(facts.length).padStart(2,"0")} ]</span></header>
      <dl>{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>:null}
  </div>;
}
