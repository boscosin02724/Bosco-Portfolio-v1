import { projects, mplusCaseStudy, animationProjects } from "../data/portfolio";


const films = animationProjects.map(film => ({ name: film.title, slug: film.slug, image: film.image }));
export const filmFor = (slug: string) => animationProjects.find(film => film.slug === slug);
export const dinnerPhoto=(id:string)=>new URL(`../media/dinner/AND_${id}.jpg`,import.meta.url).href;
export const dinner={name:"Buccellati HJ VIP Dinner",slug:"buccellati-hj-vip-dinner",image:dinnerPhoto("5490-2")};
export const prudential={name:"Prudential Wealth HNW Launch Event (In progress)",slug:"prudential-wealth-hnw-launch-event",image:"/projects/prudential/hero.jpg"};
export const facade={name:"Naked Eye 3D Display Design (Concept)",slug:"naked-eye-3d-display-design",image:"/projects/facade/poster.jpg"};
const poly={name:"Poly MGM Museum Luminous Brilliance",slug:"poly-mgm-museum-luminous-brilliance",image:""};
const [bosideng,hahalulu,mplus,...remaining] = projects.filter(p => "slug" in p);
export const work = [bosideng,prudential,facade,mplus,dinner,hahalulu,...remaining, {name:"Vividly Hong Kong by Hong Kong Design Centre",slug:"vividly-hong-kong",image:""},poly,{name:"TIFFANY & CO. MACAU 2027 EXHIBITION Concept Design",slug:"tiffany-macau-2027",image:"/projects/tiffany/1.webp"},{name:"Social Media Post Design",slug:"social-media-post-design",image:""}, ...films];
export const vividMedia="/projects/vividly/";
export const motionKV=vividMedia+"motion-kv.mp4";
export const previews:Record<string,string>={[facade.slug]:"/projects/facade/display.mp4","social-media-post-design":new URL("../media/hkdi-igshowreel.mp4",import.meta.url).href,"3d-animation":"/thumbs/animation-crt.mp4","vividly-hong-kong":motionKV,[poly.slug]:new URL("../media/poly-mgm.mp4",import.meta.url).href};
export const photo = "https://bc813323.boscography.pages.dev/";
export const number=(i:number)=>String(i+1).padStart(2,"0");
const frenchMay=new URL("../media/french-may-merch.png",import.meta.url).href;
export function cover(p:typeof work[number]){
  if(p.slug==="french-may-monalisa-merch")return frenchMay;
  if(p.slug.startsWith("bosideng"))return "/projects/bosideng/runway-preview.jpg";
  if(p.slug===mplusCaseStudy.slug)return mplusCaseStudy.cover;
  return p.image;
}
export const photographicArt = { name: "Photographic Art", slug: "photographic-art", image: new URL("../media/photographic-art.jpg", import.meta.url).href };
const posters: Record<string,string> = {
  "mplus-gala":"mplus-gala",
  "bosideng-50th-anniversary-exhibition":"runway-preview",
  "hahalulu-mgm-macau":"hahalulu",
  "dj-snake-live-in-hong-kong":"dj-snake",
  "french-may-monalisa-merch":"french-may-merch",
  "3d-animation":"animation-crt",
  "vividly-hong-kong":"vividly-thumbnail",
  [dinner.slug]:"buccellati-index",
  [poly.slug]:"poly-logo",
  "tiffany-macau-2027":"1",
  "social-media-post-design":"hkdi-igshowreel",
  [photographicArt.slug]:"photographic-art"
};
export function posterFor(p:typeof work[number]){
  if(p.slug===prudential.slug)return "/projects/prudential/preview.jpg";
  if (filmFor(p.slug)) return "/thumbnails/3d-home/"+p.slug+".jpg";
  return posters[p.slug] ? "/thumbs/"+posters[p.slug]+".jpg" : cover(p);
}
export const thumbnailFor=(p:typeof work[number])=>p.slug===prudential.slug ? "/projects/prudential/thumb.jpg" : posters[p.slug] ? "/thumbs/strip/"+posters[p.slug]+".jpg" : posterFor(p);
// For the projected glass use artwork without a second title behind
// the new lettering. The index and case studies keep the original covers.
const plates: Record<string,string> = {
  "dj-snake-live-in-hong-kong":"/projects/dj-snake/stage-aerial.webp",
  "mplus-gala":"/projects/mplus/gallery-dinner.webp",
  "hahalulu-mgm-macau":hahalulu.image
};
export const plateFor=(item:Exhibit)=>plates[item.slug]??posterFor(item);

// Pair a short label with the full, unchanged project name and route.
const captions:Record<string,[string,string,string,string]>={
  [bosideng.slug]:["Bosideng","50th Anniversary Exhibition","Exhibition design","142 135 255"],
  [facade.slug]:["Naked Eye 3D","Display Design · Concept","3D motion design","137 178 255"],
  [prudential.slug]:["Prudential Wealth","HNW Launch Event · In progress","Event visualisation","220 49 74"],
  [mplus.slug]:["M+ Gala","5th Anniversary Gala Dinner","Visual identity","238 121 208"],
  [dinner.slug]:["Buccellati","High Jewellery VIP Dinner","Event design","235 171 96"],
  [hahalulu.slug]:["HAHALULU","MGM Macau","Spatial design","247 130 110"],
  "dj-snake-live-in-hong-kong":["DJ Snake","Live in Hong Kong","AI motion","85 153 255"],
  "french-may-monalisa-merch":["French May","Monalisa merchandise","Brand identity","245 185 107"],
  "3d-animation":["3D Animation","Selected films","Motion design","110 193 230"],
  "vividly-hong-kong":["Vividly Hong Kong","Hong Kong Design Centre","Motion design","255 120 157"],
  [poly.slug]:["Poly MGM Museum","Luminous Brilliance","Motion design","125 149 255"],
  "tiffany-macau-2027":["Tiffany & Co.","Macau 2027 Exhibition · Concept","Spatial design","83 226 213"],
  "social-media-post-design":["Social Media","Selected post designs","Visual identity","180 172 235"],
  [photographicArt.slug]:["Photographic Art","Boscography","Photography","169 194 200"]
};
// Keep the original 3D overview URL for bookmarks. Each film has its
// own first-level card, detail route and entry in the project index.
export const collection=[...work.filter(p=>p.slug!=="3d-animation"),photographicArt].map(p=>{
  const film = filmFor(p.slug);
  const [title,subtitle,discipline,accent] = film
    ? [film.title, film.animationType + " · " + film.duration, film.discipline, "186 207 183"]
    : captions[p.slug];
  return {...p,title,subtitle,discipline,accent,external:p===photographicArt};
});
export type Exhibit=typeof collection[number];
export const linkTo=(p:typeof work[number])=>p.slug===photographicArt.slug ? photo : "/projects/"+p.slug;

// A work has one home, even when it spans several disciplines. The
// external photography site lives in the index and the main menu.
const sections = [
  { name: "Exhibitions & Events", pieces: [
    bosideng.slug, prudential.slug, poly.slug, "tiffany-macau-2027", mplus.slug, dinner.slug, hahalulu.slug
  ] },
  { name: "Brand & Motion", pieces: [
    "french-may-monalisa-merch", "vividly-hong-kong", "social-media-post-design", "dj-snake-live-in-hong-kong"
  ] },
  { name: "3D Animation", pieces: [facade.slug,...films.map(f => f.slug)] }
];
const bySlug = new Map(collection.map(p => [p.slug, p]));
export const groups = ["All projects", ...sections.map(s => s.name)];
export const rows = [collection, ...sections.map(s => s.pieces.map(slug => bySlug.get(slug)!))];
export function rowFor(slug: string) {
  if (slug === "3d-animation") return 3;
  return sections.findIndex(section => section.pieces.includes(slug)) + 1 || 1;
}
