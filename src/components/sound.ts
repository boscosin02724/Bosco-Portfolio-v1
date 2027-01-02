import { landscape, portrait } from "./stage/panes";

let active = false;
let scene: ReturnType<typeof createScene> | undefined;
const listeners = new Set<() => void>();
export function gallerySound(track:number, previous:number, blend:number) {
  if(active) scene?.gallery(track,previous,blend);
}
export const soundEnabled = () => active;
export function subscribeSound(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn) };
}

export function setSound(on: boolean) {
  try {
    if (on) scene ??= createScene();
    active = on;
    scene?.sync();
  } catch (error) {
    active = false;
    console.warn("Sound unavailable", error);
  }
  listeners.forEach(fn => fn());
}

// Keep a single graph across gallery, project and dialog navigation.
function createScene() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  // A diffuse return made entirely from the playing score, without note triggers.
  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.6),ctx.sampleRate);
  for(let channel=0;channel<2;channel++){
    const data=impulse.getChannelData(channel);
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate;
      data[i]=(Math.random()*2-1)*Math.min(1,t*25)*Math.exp(-4*t);
    }
  }
  room.buffer=impulse;
  const colour=ctx.createBiquadFilter(), space=ctx.createGain(), position=ctx.createStereoPanner();
  colour.type="lowpass";
  colour.frequency.value=850;
  space.gain.value=.08;
  room.connect(colour).connect(position).connect(space).connect(master);

  // Constant, softly filtered stereo white noise. Gestures never change its level.
  const air=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate);
  for(let channel=0;channel<2;channel++){
    const samples=air.getChannelData(channel);
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*.008;
  }
  const breeze=ctx.createBufferSource(), soft=ctx.createBiquadFilter();
  breeze.buffer=air;
  breeze.loop=true;
  soft.type="lowpass";
  soft.frequency.value=2450;
  soft.Q.value=-4;
  breeze.connect(soft).connect(master);
  breeze.start();

  let music: AudioBufferSourceNode | undefined;
  let fetching = false;
  async function score() {
    if (music || fetching) return;
    fetching = true;
    try {
      const response = await fetch("/still-light.mp3");
      if (!response.ok) throw Error("Score unavailable");
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      music = ctx.createBufferSource();
      music.buffer = buffer;
      music.loop = true;
      const bed = ctx.createGain();
      bed.gain.value = 0;
      bed.gain.setTargetAtTime(.63,ctx.currentTime,.85);
      music.connect(bed).connect(master);
      bed.connect(room);
      music.start();
    } catch(error) {
      console.warn("Could not play ambient track",error);
    } finally { fetching = false }
  }

  let audible = false;
  let timer = 0;
  const mediaWatch = new MutationObserver(records => {
    if (records.some(record => record.removedNodes.length)) sync();
  });
  function sync() {
    const film = Array.from(document.querySelectorAll("video,audio"))
      .some(v => v instanceof HTMLMediaElement && !v.paused && !v.ended && !v.muted && v.volume > 0);
    mediaWatch.disconnect();
    if (film) mediaWatch.observe(document.body,{childList:true,subtree:true});
    audible = active && !document.hidden && !film;
    clearTimeout(timer);
    master.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, audible ? .42 : .023);
    if (audible) {
      void ctx.resume().catch(() => setSound(false));
      void score();
    } else {
      timer = window.setTimeout(() => void ctx.suspend(), 180);
    }
  }
  for (const event of ["play","playing","pause","ended","volumechange","emptied","visibilitychange"])
    document.addEventListener(event,sync,true);
  window.addEventListener("pageshow",sync);
  window.addEventListener("online",sync);

  // Treat glass as a brighter reflection of the same space. Ease back
  // from the current level even when crossing several panes in one stroke.
  function drift(param:AudioParam, value:number, rest:number) {
    const now=ctx.currentTime;
    const current=param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current,now);
    param.setTargetAtTime(value,now,.24);
    param.setTargetAtTime(rest,now+.35,.85);
  }
  // Shape the existing air bed into soft leaf and particle textures.
  // Each has its own envelope so one gesture cannot cut another off.
  function texture(frequency:number,q:number) {
    const band=ctx.createBiquadFilter(), gain=ctx.createGain(), pan=ctx.createStereoPanner();
    band.type="bandpass";
    band.frequency.value=frequency;
    band.Q.value=q;
    gain.gain.value=0;
    breeze.connect(band).connect(gain).connect(pan).connect(master);
    pan.connect(room);
    return {band,gain:gain.gain,pan:pan.pan};
  }
  const breath=texture(380,2), grass=texture(1750,1.7), dust=texture(1150,12), sky=texture(530,3);
  const flutter=ctx.createOscillator(), depth=ctx.createGain();
  flutter.frequency.value=4.3;
  depth.gain.value=215;
  flutter.connect(depth).connect(grass.band.frequency);
  flutter.start();

  let lastCard=-1, lastBlend=-1;
  function gallery(track:number,previous:number,blend:number) {
    if(!audible) return;
    const now=ctx.currentTime;
    // Follow the moving rail, including inertia and the wrap at either end.
    if(Math.round(track)!==Math.round(previous) && now-lastCard>.16) {
      lastCard=now;
      const direction=Math.sign(track-previous);
      const pan=ctx.createStereoPanner();
      pan.pan.setValueAtTime(direction*.36,now);
      pan.pan.linearRampToValueAtTime(-direction*.36,now+.38);
      pan.connect(master);
      pan.connect(room);
      for(const [ratio,level] of [[1,.034],[2.006,.009],[3.99,.002]]) {
        const wave=ctx.createOscillator(), gain=ctx.createGain();
        wave.frequency.value=146.83*ratio;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(level,now+.026);
        gain.gain.exponentialRampToValueAtTime(.00001,now+1.7/Math.sqrt(ratio));
        wave.connect(gain).connect(pan);
        wave.start(now);
        wave.stop(now+1.8);
      }
      breath.gain.cancelScheduledValues(now);
      breath.gain.setTargetAtTime(16,now,.045);
      breath.gain.setTargetAtTime(0,now+.07,.26);

    }
    if(blend>0 && now-lastBlend>.08) {
      lastBlend=now;
      drift(sky.gain,6*Math.sin(Math.PI*blend),0);
      sky.band.frequency.setTargetAtTime(360+960*blend,now,.26);
      sky.pan.setTargetAtTime(blend-.5,now,.28);
    }
  }
  let last=0, px=0, py=0;
  function move(e:PointerEvent) {
    if(!audible || !(e.target instanceof Element) || e.timeStamp-last<40) return;
    const speed=Math.min(1,Math.hypot(e.clientX-px,e.clientY-py)/Math.max(16,e.timeStamp-last));
    last=e.timeStamp; px=e.clientX; py=e.clientY;
    const x=px/innerWidth, y=py/innerHeight;
    const panes=innerWidth/innerHeight<.91 ? portrait : landscape;
    const glass=e.target.closest(".wing,.exhibit-art,.index-glass,.case-hero") ||
      (e.target.closest(".open-reel") && panes.some(([l,t,w,h])=>x>=l && x<=l+w && y>=t && y<=t+h)) ||
      (e.target.closest(".clearing-page") && Math.hypot(x-.5,y-.4)<.145);
    if(e.target.closest(".open-reel") && (!glass || y>.70) && y>.53 && y<.84) {
      const weight=Math.sin(Math.PI*(y-.53)/.31);
      drift(grass.gain,weight*4.8*Math.sqrt(speed),0);
      drift(grass.pan,x*1.4-.7,0);
      grass.band.frequency.setTargetAtTime(1180+speed*760,ctx.currentTime,.18);
    }
    if(e.target.closest(".clearing-page")) {
      drift(dust.gain,(y>.48 && y<.79 ? 8 : 3)*Math.sqrt(speed),0);
      drift(dust.pan,x*1.4-.7,0);
      dust.band.frequency.setTargetAtTime(880+640*(1-y),ctx.currentTime,.35);
    }
    drift(position.pan,(x-.5)*.8,0);
    drift(colour.frequency,glass ? 2250 : 950,850);
    drift(space.gain,.08+speed*(glass ? .26 : .13),.08);
  }
  document.addEventListener("pointermove",move,{passive:true});
  const watch=new MutationObserver(records=>{
    if(audible && records.some(r=>r.attributeName!=="href" ||
        (r.target instanceof Element && r.target.matches(".exhibit-art")))){
      drift(space.gain,.36,.08);
      drift(colour.frequency,1350,850);
    }
  });
  watch.observe(document.body,{subtree:true,attributes:true,attributeFilter:["data-section","open","href"]});
  return {sync,gallery};
}
