import { cp, access, readFile, mkdir, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { build } from "vite";

// Keep the source masters local. Only omit a project PNG if it has a WebP replacement.
const source = resolve("public");
const output = resolve("dist");
await build({build:{copyPublicDir:false}});
const excluded = new Set(["reel-1080.mp4","reel-desktop.mp4","bo-desktop.mp4","bo-mobile.mp4","storytelling","thumbnails/nav",
  "fonts/tt-mussels-trial-demibold.otf","brands/sources.json","brands/additional-sources.json"]);
await cp(source, output, {
  recursive:true,
  filter:async file=>{
    const name=relative(source,file).replaceAll("\\","/");
    if (name.endsWith("/doraemon-animation-fanmade.jpg")) return false;
    if (name.endsWith(".DS_Store") || excluded.has(name)) return false;
    if (name.startsWith("projects/") && name.endsWith(".png")) {
      return access(file.slice(0,-4)+".webp").then(()=>false,()=>true);
    }
    return true;
  }
});

// Serve deep links even on static hosts without rewrite support.
const pages = [
  "naked-eye-3d-display-design",
  "prudential-wealth-hnw-launch-event",
  "bosideng-50th-anniversary-exhibition", "hahalulu-mgm-macau", "mplus-gala",
  "dj-snake-live-in-hong-kong", "french-may-monalisa-merch", "3d-animation",
  "vividly-hong-kong", "buccellati-hj-vip-dinner", "poly-mgm-museum-luminous-brilliance",
  "tiffany-macau-2027", "social-media-post-design",
  "the-darkroom", "the-liberation", "modify-him", "billies-escape-airpod",
  "fragments-of-memory"
];
const html=await readFile("dist/index.html","utf8");
for(const route of ["about",...pages.map(slug=>"projects/"+slug)]){
  const dir=resolve(output,route);
  await mkdir(dir,{recursive:true});
  await writeFile(resolve(dir,"index.html"),html);
}
