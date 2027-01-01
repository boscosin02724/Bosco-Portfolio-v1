// A one-time scan of procedural volumes, off the UI thread.
// Each return is 16 bytes: position, pigment/coverage and the footprint
// of its projected brush. Only the finished vertex buffers cross threads.
export {};

const tau = 2 * Math.PI;
let seed = 731561;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const signed = () => random() * 2 - 1;
const bell = () => (signed() + signed() + signed()) * .63;
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fade = (x: number) => x * x * (3 - 2 * x);
const table = Float32Array.from({ length: 256 * 256 }, signed);
const cell = (x: number, y: number) => table[(x & 255) + ((y & 255) << 8)];
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  const u = fade(x-i), v = fade(y-j);
  return mix(mix(cell(i,j), cell(i+1,j), u), mix(cell(i,j+1), cell(i+1,j+1), u), v);
}
function terrain(x: number, y: number) {
  let v = 0, amplitude = .65;
  for (let i = 0; i < 5; i++) {
    v += amplitude * noise(x, y);
    const u = 1.73*x - 1.27*y;
    y = 1.27*x + 1.73*y + 21;
    x = u + 7;
    amplitude *= .49;
  }
  return v;
}

let positions: Uint16Array;
let bytes: Uint8ClampedArray;
let count = 0;
function point(x: number, y: number, z: number,
  r: number, g: number, b: number, opacity: number,
  diameter: number, angle: number, thickness: number, localX = 0, localY = 0) {
  if (y < -.12 || y > .89 || Math.abs(x) > 1.06) return;
  // Fixed-point coordinates preserve subpixel precision on a 4K screen.
  const base = 8 * count++;
  positions[base] = (x / 2.125 + .5) * 65535;
  positions[base+1] = ((y+.125) / 1.125) * 65535;
  positions[base+2] = clamp(z / 4) * 65535;
  const i = base * 2;
  // Reuse the two alignment bytes for offsets from the calyx. A narrow
  // viewport can crop the garden without stretching the individual blooms.
  bytes[i+6] = 128 + 960*localX;
  bytes[i+7] = 128 + 960*localY;
  bytes[i+8] = r;
  bytes[i+9] = g;
  bytes[i+10] = b;
  bytes[i+11] = 255 * opacity;
  bytes[i+12] = diameter * 8;
  bytes[i+13] = (angle/Math.PI - Math.floor(angle/Math.PI)) * 255;
  bytes[i+14] = thickness * 255;
  bytes[i+15] = random() * 255;
}

// A spray grows from a shared branch in three depth planes. Each return
// belongs to a curved petal, one of its veins, a stamen or a tapered leaf.
type Bloom = {
  x: number; y: number; z: number; radius: number; turn: number;
  tilt: number; open: number; baseX: number; baseY: number;
};
function lilies() {
  // Star dust, an indigo mineral wall and its oxidised vertical ridges.
  for (let i=0;i<54000;i++) {
    const x=signed()*.99, y=random()*.85-.065;
    const haze=clamp(.42+.71*terrain(x*3+4,y*4+14));
    const star=random()**11;
    const light=(.14+haze*.91)*(.54+.42*random());
    const mist=i%6===0;
    point(x,y,2.95+random()*.98,67*light+112*star,86*light+128*star,161*light+146*star,
      mist ? .061 : .14+star*.38, mist ? 17+14*random() : .86+1.2*star,0,1);
  }
  for (const cx of [-.78,-.42,-.161,.324,.693]) {
    for (let i=0;i<13600;i++) {
      const t=random(), a=random()*Math.PI;
      const y=t*.93-.104;
      const radius=.055+.084*t+.018*Math.sin(9*t+cx);
      const x=cx+radius*Math.cos(a)+.032*Math.sin(5*t+cx*6);
      const z=2.85-radius*Math.sin(a);
      const band=terrain(x*11+2,y*7+9);
      const edge=Math.abs(Math.cos(a))**5;
      const shine=clamp((band+.65)*(.26+.69*edge)*random()**.7);
      point(x+.004*bell(),y,z,107*shine,103*shine,142*shine+19,
        .46,i%12===0 ? 14 : 1.34+3.73*random()**3,1.38,.48);
    }
  }

  // Irregular ranks of small clustered lilies. Keep the central third
  // darker so the print can move cleanly across the scene.
  const sprays = [
    [-.804,.222,-.651,.106, 2.67],[-.63,.294,-.442,.085, 2.36],
    [-.737,.457,-.406,.349, 1.69],[-.852,.699,-.504,.52,1.45],
    [-.512,.792,-.353,.554,1.29],[-.189,-.115,-.262,.126,2.27],
    [.066,-.156,.291,.126,2.32],[.661,-.147,.479,.177,1.91],
    [.882,.121,.587,.292,1.47],[.691,.352,.428,.445,1.62],
    [.824,.56,.568,.651,1.19],[.365,.825,.39,.615,1.88]
  ];
  // Thin sprays in the distance join the brighter flowers into a bank.
  // Draw through the translucent foreground petals, never on top of them.
  const mainSeed=seed;
  for(const [x0,y0,x1,y1,depth] of sprays) {
    const a=Math.atan2(y1-y0,x1-x0);
    const nx=-Math.sin(a),ny=Math.cos(a);
    for(const side of [-1,1]) {
      const drift=side*(.055+.093*random());
      const z=2.1+depth*.42;
      for(let stem=0;stem<7;stem++) {
        const f=.27+.112*stem;
        const lean=drift*(.65+.74*random());
        const bx=mix(x0,x1,f)+nx*lean,by=mix(y0,y1,f)+ny*lean;
        const turn=a+side*random()*.83;
        const c=Math.cos(turn),s=Math.sin(turn);
        const length=.061+.085*random();
        for(let j=0;j<186;j++) {
          const t=random();
          const v=j%6===0 ? 0 : signed();
          const x=t*length, y=.019*(v+.81*side*t)*Math.sin(t*Math.PI);
          const l=(.31+random()*.62)*(.61+.36*Math.cos(14*v-4*t));
          point(bx-c*x-s*y,by-s*x+c*y,z+.04*t,63*l,102*l,187*l,.58,
            j%5===0 ? 9 : 2.3,turn,.32);
        }
        const size=.009+.027*random();
        const brightness=.42+.51*random();
        for(let j=0;j<214;j++) {
          const t=random();
          const theta=j%5*1.257+signed()*.33;
          const x=t*size;
          const y=size*(.16+.81*t)*Math.sin(theta);
          const l=brightness*t*(.19+.87*random());
          point(bx+c*x-s*y,by+s*x+c*y,z-.02*t,
            45+97*l,68+121*l,131+137*l,.52,j%6===0 ? 6 : 1.5,turn+theta*.14,.54);
        }
      }
    }
  }
  seed=mainSeed;
  const flowers: Bloom[]=[];
  for (const [x0,y0,x1,y1,z] of sprays) {
    const yaw=Math.atan2(y1-y0,x1-x0);
    for (let j=0;j<6;j++) {
      const scale=j===0 ? 1 : j<3 ? .67+.19*random() : .29+.35*random();
      const offset=j===0 ? 0 : (j%2 ? 1 : -1)*(.046+.09*random());
      const t=j===0 ? 1 : .2+.81*random();
      const x=mix(x0,x1,t)-Math.sin(yaw)*offset, y=mix(y0,y1,t)+Math.cos(yaw)*offset;
      const turn=yaw+2.5*offset+.67*signed()+(j%2 ? .38 : -.38);
      flowers.push({x,y,z:z+.54*(1.-scale)+.13*signed(),
        radius:scale*(.066+.017*random()),turn,tilt:.28+.93*random(),
        open:j===0 ? .72+.25*random() : .34+.64*random(),baseX:x0,baseY:y0});
    }
  }
  flowers.sort((a,b)=>b.z-a.z);
  for (const flower of flowers) {
    const {x:cx,y:cy,z,radius,turn,tilt,open,baseX,baseY}=flower;
    const co=Math.cos(turn), si=Math.sin(turn);
    const tiltCos=Math.cos(tilt), tiltSin=Math.sin(tilt);
    const size=radius/.079;
    const gain=(.29+.54*size)*(.66+.33*clamp(2.67-z));
    const tint=random(), bend=.045*signed();
    // The curved stem branches into a pair of cobalt, finely striated leaves.
    for(let i=0;i<1430;i++) {
      const t=random(), u=signed();
      const leaf=i%4!==0;
      const along=leaf ? .18+.56*t : t;
      const width=leaf ? Math.sin(Math.PI*t)*(.043*u+.046)*(i%2 ? 1 : -1) : .0024*u;
      const wave=bend*Math.sin(along*Math.PI)+width;
      const x=mix(baseX,cx,along)-si*wave, y=mix(baseY,cy,along)+co*wave;
      const rib=leaf ? .51+.19*Math.cos(u*27)+.19*u : .8+u**6;
      const l=(.17+random()*.76)*gain*rib;
      point(x+.0008*bell(),y,z+.25*(1-along)+width,109*l,173*l,250*l,.55,1.1+random()*1.4,turn,.52);
    }
    function sample(along:number,across:number,rise:number,
      r:number,g:number,b:number,alpha:number,diameter:number,angle:number) {
      const x=along*tiltCos-rise*tiltSin;
      const d=z-radius*(along*tiltSin+rise*tiltCos);
      const k=radius*z/d;
      const dx=k*(co*x-si*across), dy=k*(si*x+co*across);
      point(cx+dx,cy+dy,d,r,g,b,alpha,diameter,turn+angle,.49+.48*random(),dx,dy);
    }
    const petals=5+Math.floor(random()*3);
    const rotation=tau*random();
    for(let j=0;j<petals+4;j++) {
      const inner=j>=petals;
      const a=rotation+(inner ? tau*(j-petals+.41)/4 : tau*j/petals)+.105*signed();
      const length=(inner ? .67 : 1)*(.85+.17*random());
      const flare=(.16+.97*open)*(inner ? .63 : 1);
      const lean=1.23-.71*open+(inner ? .23 : 0);
      const curve=.26*signed();
      const cut=.137+.069*random();
      const n=Math.round(238+1318*size*size);
      // Sample the two glossy edges, arc-shaped capillaries and the
      // softer translucent lamina separately. The middle vein is silver.
      for(let i=0;i<n;i++) {
        const t=random();
        const vein=i%6===0, edge=i%9===1;
        const ridge=(i%5-2)*.317;
        const u=edge ? (i%2 ? 1 : -1) : vein ? ridge+.013*bell() : signed();
        const heart=Math.sin(Math.PI*t);
        const angle=a+curve*t+.065*u*heart;
        const width=cut*heart**.78*(.93+.22*t);
        const warp=(.19*t-.14*u*u)*heart+.032*Math.sin(19*t+a)*t;
        const fuzz=i%21===0 ? .088 : .004;
        const along=length*(lean*t+.22*heart-.086*u*u*heart+fuzz*bell());
        const radial=length*(flare*t+warp+fuzz*bell());
        const across=length*(width*u+fuzz*bell());
        const v=Math.cos(angle)*radial-Math.sin(angle)*across;
        const h=Math.sin(angle)*radial+Math.cos(angle)*across;
        const sheen=.49+.27*Math.cos(a-1.3)+.16*(1.-u)+.08*Math.cos(u*16);
        const crest=vein ? (ridge===0 ? .92 : .64) : edge ? .84 : 0;
        const glint=Math.max(0,Math.cos(5.1*t+a+.84*u))**15;
        const light=clamp(gain*(sheen+.58*glint+crest)*(.23+.95*t)*(.56+random()*.73));
        const pearl=clamp((light-.52)*2.49);
        const glow=i%16===0;
        sample(along,v,h,18+light*(90+tint*64)+pearl*113,28+light*(154-tint*27)+pearl*111,
          73+light*214,.115+(glow ? .012 : .31*sheen+.57*crest),glow ? 4+6*random() : .84+random()**3*1.06,.54*angle);
      }
    }
    // Individual curved filaments, with brighter ivory pollen at their tips.
    for (let f=0;f<17;f++) {
      const a=tau*random(), r=.056+random()*.142, reach=.49+.23*random();
      for (let j=0;j<38;j++) {
        const t=j/37, anther=j>33;
        const v=(anther ? .026 : .004)*bell();
        const l=gain*(.28+random()*.57+.13*t+(anther ? .51 : 0));
        sample(reach*t,Math.cos(a)*r*t*t+v,Math.sin(a)*r*t*t+v,
          255*l,236*l,227*l,.86,anther ? 1.73 : .97,a);
      }
    }
  }
}

// A bank of shrubs at several depths. A plant branches into tufts, then
// leaves, buds and loose grains. Sun direction and shadow are shared at
// the scale of an entire bush, with smaller variations on each leaf.
type Colour = [number, number, number];
const ivory: Colour = [244,239,211];
const iris: Colour = [113,98,244];
const lilac: Colour = [193,159,255];
const rose: Colour = [234,98,193];
const pollen: Colour = [255,216,31];
function garden(gold: boolean) {
  const groups: [number,number,number,Colour][] = gold ? [
    [-.58,.422,.245,pollen],[-.46,.548,.159,pollen],[.394,.225,.189,pollen],
    [.663,.395,.205,pollen],[.34,.651,.171,pollen],[-.12,.096,.083,pollen],
    [.32,.068,.19,pollen],[-.79,.08,.135,pollen]
  ] : [
    [-.71,.29,.18,ivory],[-.38,.135,.18,ivory],[-.025,.073,.122,ivory],
    [.33,.164,.185,ivory],[.68,.32,.179,ivory],[-.472,.596,.145,iris],
    [-.30,.56,.114,lilac],[.48,.481,.144,iris],[.642,.62,.104,rose],
    [.257,.651,.092,lilac],[-.77,.478,.085,rose]
  ];
  for (let layer = 0; layer < 5; layer++) {
    const near = layer / 4;
    const z = 3.16 - near * 2.35;
    const bank = (x: number) => .10 + .148*layer + .16*terrain(x*2.3,layer+16)
      - Math.abs(x)*.095 + .05*Math.sin(x*7.8+layer*2.63);
    const bushes = layer === 0 ? 65 : 38;
    for (let h = 0; h < bushes; h++) {
      const x = signed()*.99, y = bank(x) + (random()-.3)*.19;
      const depth = z + .19 * signed();
      const radius = (.058 + .087*random()) * (.92+.45*near);
      const tall = radius * (.77 + random() * 1.51);
      const base = .5 + .56*terrain(4*x+13,4*y+6) + .25*signed();
      const bright = clamp(base);
      const slant = .39*noise(x*3,7+layer);
      const haze = .47*random() + .28*bright;
      for (let j = 0; j < 72; j++) {
        const a = random()*tau, r = Math.sqrt(random());
        const u = Math.cos(a)*r, v = Math.sin(a)*r;
        const px = x + radius*u + v*slant*.15, py = y + tall*v;
        const pz = depth - radius*Math.sqrt(1-r*r) + .032*signed();
        const sun = clamp(.25 - .62*v - .26*u + .32*terrain(9*px,9*py));
        const l = (.17+bright*.90) * (.13+sun*1.04) * (.41+.97*random());
        const tone = noise(px*7+3, py*8+21);
        const silver = tone > .15 ? (tone-.15)*haze : 0;
        const red = 6 + l*(gold ? 128+36*tone : 77+48*tone) + 82*silver;
        const green = 11 + l*(gold ? 135+21*tone : 126+20*tone) + 65*silver;
        const blue = 15 + l*(gold ? 45+21*tone : 42+23*tone) + 111*silver;
        const spread = (.008+random()*.019)*(1+near*.5);
        const slope = 1.47 + .64*u + .67*terrain(px*5,py*4) + slant;
        for (let k = 0; k < 32; k++) {
          const o = bell(), s = bell();
          const blur = k < 4;
          const light = .33+.98*random() + Math.max(0,-s)*.75;
          const size = blur ? (gold ? 12 : 17)+random()*12 : (gold ? 1.35 : 2.) + (random()**2)*(gold ? 3.5 : 7.9);
          point(px + spread*o + s*Math.cos(slope)*spread,py + spread*s*1.3,pz+s*.018,
            red*light,green*light,blue*light,blur ? (gold ? .196 : .254) : .43+random()*.57,
            size, slope+.48*o, blur ? .58 : .26+random()*.53);
        }
      }
    }

    if (layer === 0) continue;
    for (const [cx,cy,radius,colour] of groups) {
      const level = Math.max(1,Math.min(4,Math.round(cy/.163)));
      if (layer !== level) continue;
      for (let i=0; i<(gold ? 188 : 119); i++) {
        const u = bell(), v = bell();
        const x = cx+u*radius*.69;
        const y = cy+v*radius*.51 + radius*.38*u*u + .074*terrain(x*6,cy*5);
        const depth = z-.17+.13*v+.059*bell();
        const angle = 1.46 + .77*noise(8*x,7*y+2) + .34*u;
        const light = clamp(.71-.44*v+.43*terrain(x*9+11,y*8) + .29*signed());
        const length = (.047+.094*random())*(.72+near*.53);
        const lean = Math.cos(angle) * length;
        // One gently bending stem with pairs of leaves below the blooms.
        for (let s=0; s<62; s++) {
          const t = s/62;
          const leaf = s%3 === 0;
          const dx = leaf ? signed()*.019 : bell()*.00055;
          const l = (.36+.9*light)*(.38+.93*random());
          point(x+lean*t*(.45+t)+dx, y+length*t + (leaf ? -Math.abs(dx) : 0),depth+.05*t,
            80*l,101*l,49*l,.52*(1-t*.76),leaf ? 6.4 : 1.72,angle+dx*54, .39);
        }
        // A terminal spray of small flowers. The scattered periphery and
        // the directional paint below it are separate returns in depth.
        const scatter = (.002+.012*random())*(gold ? 1.35 : 1.26);
        for (let j=0; j<(gold ? 8 : 6); j++) {
          const cx = x+scatter*bell(), cy = y+scatter*bell();
          const size = (.002+.005*random())*(gold ? 1.07 : 1.44);
          const intensity = (.15+light*.95)*(.46+random()*.87);
          const warm = random();
          for (let k=0; k<14; k++) {
            const a = tau * random(), r = size*Math.sqrt(random());
            const blur = k===0;
            const l = intensity*(.38+random()*1.01-.45*Math.sin(a));
            point(cx+Math.cos(a)*r,cy+Math.sin(a)*r,depth+signed()*.012,
              colour[0]*l,(colour[1]+(warm-.5)*34)*l,(colour[2]+warm*(gold ? 31 : 18))*l,
              blur ? (gold ? .113 : .29) : .52+random()*.48,blur ? (gold ? 6 : 12)+random()*(gold ? 5 : 12) : (gold ? 1.38 : 1.9)+random()**2*(gold ? 1.42 : 4.4),
              angle+.42*Math.cos(a),blur ? .55 : .37+random()*.57);
          }
        }
      }
    }
  }
}

// Keep a small set of real points from every layer for the travelling
// highlights. Spatial ordering pairs nearby parts of two different scans
// without sorting, reordering or duplicating the full-resolution clouds.
function samplePaths(source: ArrayBuffer) {
  const size = 49152;
  const sorted = new Uint32Array(size*4);
  const words = new Uint32Array(source);
  const keys = new Uint16Array(size);
  const offsets = new Uint32Array(4096);
  const interleave = (v: number) => {
    v = (v | (v << 4)) & 0xf0f;
    v = (v | (v << 2)) & 0x3333;
    return (v | (v << 1)) & 0x5555;
  };
  for (let i=0; i<size; i++) {
    const index = Math.floor(i * count / size)*8;
    const key = interleave(positions[index] >> 10) | (interleave(positions[index+1] >> 10) << 1);
    keys[i] = key;
    offsets[key]++;
  }
  let at = 0;
  for (let i=0; i<offsets.length; i++) {
    const length = offsets[i];
    offsets[i] = at;
    at += length;
  }
  for (let i=0; i<size; i++) {
    const index = Math.floor(i * count / size)*4;
    // Scatter adjacent paths between the different sheets of glass.
    const dest = (offsets[keys[i]]++ * 7919 % size)*4;
    for (let j=0; j<4; j++) sorted[dest+j] = words[index+j];
  }
  return sorted.buffer;
}

// On-demand generation keeps the landing film independent of all but the
// first scan. A stable scene seed reproduces exactly the same specimens.
async function readFlowers(url:string){
  const image=await createImageBitmap(await (await fetch(url)).blob());
  const {width,height}=image;
  const ctx=new OffscreenCanvas(width,height).getContext("2d")!;
  ctx.drawImage(image,0,0);
  image.close();
  return ctx.getImageData(0,0,width,height);
}

// Low clouds of loose pigment along the water. The foreground sits
// below the flowers and thins out towards the tops of the drifts.
function waterside(near:boolean){
  for(let i=0;i<(near ? 2350 : 3650);i++){
    const x=signed()*.55;
    const edge=fade(clamp((Math.abs(x)-.13)*3));
    const clump=noise(x*23,near ? 4 : 13);
    const tuft=noise(x*86,near ? 9 : 2);
    const path=.627+.022*Math.sin(10*x+1.1)+.026*clump+(near ? .058 : -.018)*edge;
    const centre=path+.032*bell()+(near ? .036 : 0);
    const z=(near ? 1.37 : 2.33)+.22*clump+.16*bell();
    const spread=.018+.012*random()+.006*tuft;
    const slope=.23*clump+.14*bell();
    const pollen=random()<.16;
    const sun=clamp(.58+.24*tuft+.22*clump+.22*bell());
    const rose=noise(x*39,5)>.24;
    const height=.017+.019*random();
    for(let j=0;j<42;j++){
      const t=random();
      const dx=spread*bell();
      const dy=height*bell()+slope*dx;
      const bud=pollen && t>.78;
      const lit=(.74+.32*t)*(.65+.57*sun+.12*bell());
      const r=bud ? 234 : 43+78*sun;
      const g=bud ? (rose ? 103 : 186) : 128+72*sun;
      const b=bud ? (rose ? 142 : 64) : 73+26*sun;
      const alpha=(near ? .29 : .41)*(1-.81*fade(clamp(-dy/.046)));
      point(x+dx,centre+dy,z+.084*(t-.5),r*lit,g*lit,b*lit,alpha,
        1.05+1.57*t,slope,.76+.24*t,dx,dy);
    }
  }
}

function flowers({data,width,height}:ImageData){
  // Source centre, screen centre, spread, depth. The same pigments recur
  // at different depths, without carrying across the straight shoreline.
  const patches=[
    [.054,.389, .03,.448, .061,.089,2.63],
    [.187,.494, .18,.565, .092,.044,2.31],
    [.136,.545, .105,.697, .095,.08,1.53],
    [.365,.542, .31,.618, .065,.032,2.59],
    [.402,.548, .415,.604, .082,.037,2.63],
    [.527,.537, .53,.61, .086,.035,2.42],
    [.643,.473, .715,.548, .067,.046,2.42],
    [.785,.548, .853,.675, .092,.065,1.86],
    [.921,.42, .965,.475, .081,.102,2.69]
  ];
  for(const [u,v,x,y,sx,sy,z] of patches){
    for(let i=0;i<19700;i++){
      const a=bell(),b=bell();
      const col=clamp(u+.088*a),row=clamp(v+.08*b);
      const k=4*(Math.floor(row*(height-1))*width+Math.floor(col*(width-1)));
      const r=data[k],g=data[k+1],blue=data[k+2];
      const detail=clamp((Math.abs(data[k+4]-r)+Math.abs(data[k+4*width+1]-g))/39);
      const tuft=noise(a*3+u*51,b*3+v*47);
      if(random()>.44+.43*tuft+.35*detail)continue;
      const loose=random()<.06;
      const spread=loose ? .046 : .002;
      const px=x+sx*a+spread*bell(),py=y+sy*(b+.42*tuft+.31*a)+spread*(bell()-.52);
      const glow=loose ? .28 : .25+.19*detail;
      point(px-.5,py,z+.26*tuft+.1*bell(),r,g,blue,glow,
        loose ? 1+random()**4*5 : 1.1+random()*1.7,1.2+.62*tuft,.39+.48*random());
    }
  }

  waterside(false);

  // Anchor, radius, distance, inclination towards the eye, roll and
  // pigment (gold, rose, ivory). Paint the more distant sprays first.
  const groups=[
    [.026,.37,.029,2.47,.73,-.46,2],[.071,.41,.021,2.38,.42,.65,2],
    [.048,.475,.017,2.36,.28,.39,1],[.138,.531,.033,1.95,.44,-.64,0],
    [.202,.568,.057,1.48,.80,.24,0],[.257,.542,.035,1.65,.47,.67,0],
    [.313,.605,.026,2.19,.8,.72,0],[.276,.578,.015,2.15,.25,-.19,0],
    [.093,.605,.033,1.61,.83,-.44,1],[.051,.685,.054,1.26,.61,-.74,0],
    [.139,.688,.022,1.38,.53,.62,1],[.18,.653,.014,1.7,.32,.67,1],
    [.364,.571,.011,2.33,.49,-.3,0],[.401,.607,.015,2.17,.62,.33,1],
    [.453,.581,.016,2.5,.51,-.51,0],[.48,.607,.012,2.28,.52,.38,2],
    [.514,.576,.013,2.75,.57,.54,1],[.563,.61,.012,2.84,.46,-.53,1],[.598,.597,.018,2.59,.63,.41,1],
    [.67,.576,.035,2.22,.47,-.53,0],[.739,.539,.041,1.93,.53,.17,0],
    [.771,.562,.029,1.81,.82,.77,0],[.815,.646,.064,1.38,.85,-.38,0],
    [.871,.598,.042,1.55,.32,.59,0],[.903,.705,.02,1.32,.88,.38,0],
    [.935,.566,.024,2.16,.64,-.71,1],[.908,.495,.016,2.25,.3,-.76,1],
    [.967,.456,.023,2.34,.4,.34,1],[.993,.4,.013,2.52,.22,.4,2]
  ];
  // A few larger flowers lead each cluster. Smaller satellites lean into
  // each other and share the same depth, with the odd contrasting bud.
  const flowers:number[][]=[];
  for(const [x,y,r,z,tilt,roll,tint] of groups){
    const radius=.57*r+.002;
    flowers.push([x,y,radius,z,tilt,roll,tint]);
    const phase=random()*tau;
    for(let j=0;j<(r>.026 ? 4 : 2);j++){
      const a=phase+2.4*j;
      const distance=(.77+.61*random())*radius+.004;
      flowers.push([x+distance*Math.cos(a),y+distance*Math.sin(a)*.78,
        radius*(.34+.47*random()),z+.19*bell(),.24+.58*random(),roll+.64*signed(),
        random()<.12 ? 1 : tint]);
    }
  }
  for(const [x,y,radius,z,tilt,roll,tint] of flowers.sort((a,b)=>b[3]-a[3])){
    const co=Math.cos(roll),si=Math.sin(roll);
    const up=Math.sqrt(1-tilt*tilt);
    const stem=.046+random()*.05,bend=.024*signed();
    const leafScale=.35+.65*clamp(radius/.035);
    // Share local coordinates with the corolla so stems and leaf tips
    // remain attached when the viewport narrows or the camera moves.
    function paint(dx:number,dy:number,depth:number,r:number,g:number,b:number,
                   alpha:number,size:number,angle:number,thickness:number){
      point(x-.5+dx,y+dy,z+depth,r,g,b,alpha,size,angle,thickness,dx,dy);
    }
    const fork=.41+random()*.13;
    for(let i=0;i<530;i++){
      const t=random(),leaf=i%4!==0;
      const side=i%2 ? 1 : -1;
      const h=leaf ? (side<0 ? fork : fork+.23) : t;
      const w=leaf ? Math.sin(Math.PI*t)*signed() : 0;
      const dx=bend*h*h-si*.044*h+side*(leaf ? .052*t*leafScale : 0);
      const dy=stem*h+(leaf ? (.009*w-.054*t+.026*t*t)*leafScale : 0);
      const light=(.53+.37*w+.27*t+.32*random())*(1-.27*h*h);
      paint(dx+.0006*bell(),dy+.0006*bell(),.049*h-.027*w,
        98*light,163*light,89*light,(leaf ? .49 : .56)*(1-fade(clamp((h-.51)/.48))),1+random()*1.6,leaf ? -.56*side : 1.5,.47);
    }

    // A tilted flower in its own 3D basis. Each petal curls upwards
    // along its spine and folds back at the lip.
    function bloom(side:number,front:number,rise:number,r:number,g:number,b:number,
                   alpha:number,size:number,angle:number,smear=false){
      const depth=-radius*(front*up+rise*tilt);
      const scale=radius*z/(z+depth);
      const vertical=front*tilt-rise*up;
      paint(scale*(side*co-vertical*si),scale*(side*si+vertical*co),depth,
        r,g,b,alpha,size,angle+roll,smear ? 0 : .66);
    }
    const turn=random()*tau;
    const petals=Array.from({length:13},(_,i)=>{
      const inner=i>=8;
      const a=turn+tau*(inner ? (i-7.5)/5 : i/8)+.12*signed();
      return {a,inner,order:Math.sin(a)*(inner ? .54 : 1)};
    }).sort((a,b)=>a.order-b.order);
    function stamens(){
      for(let j=0;j<(radius>.018 ? 24 : 9);j++){
        const a=j*2.4,d=.27*Math.sqrt((j+.5)/32);
        const reach=.32+.28*random();
        for(let k=0;k<34;k++){
          const tip=k>=28,t=tip ? 1 : k/28;
          const fuzz=tip ? .016 : .004;
          bloom(d*t*Math.cos(a)+fuzz*bell(),d*t*Math.sin(a)+fuzz*bell(),
            reach*t+fuzz*bell(),tip ? 255 : 172,tip ? 245 : 65,tip ? 176 : 14,
            .81,tip ? 1.87 : 1.04,a);
        }
      }
    }
    let centre=false;
    for(const {a,inner,order} of petals){
      if(order>0 && !centre){stamens();centre=true;}
      const length=(inner ? .64 : 1)*(.93+.13*signed());
      const curl=(inner ? .71 : .54)+.22*signed();
      const width=(inner ? .56 : .51)*(.97+.14*signed());
      const twist=.21*signed();
      const n=33+Math.floor(radius*radius*805000*(inner ? .61 : 1));
      for(let i=0;i<n;i++){
        const edge=i%12===0,vein=i%9===1;
        const w=vein ? (i%7-3)*.26+.01*bell() : signed();
        const t=edge ? 1-.014*random() : random();
        const rib=Math.cos(24*w+.8*t+2*twist);
        const pleat=Math.sin(47*w+3*t+a);
        const wave=.04*Math.sin(8*w+a)+.019*Math.sin(18*w+a);
        const radial=length*t*(1-.21*w*w+wave*t*t);
        const across=length*width*w*Math.sin(2.39*t)**.72;
        const rise=curl*t+.23*Math.sin(Math.PI*t)+.117*w*w*t+.032*rib*t+.008*pleat*t+wave*t*t;
        const theta=a+twist*t;
        const rim=edge ? .18 : vein ? .15 : 0;
        const sun=clamp(.17+.72*t+.15*Math.cos(a+1.3)-.16*w+.115*rib+.045*pleat+rim+.045*bell());
        const red=113+142*clamp(sun*1.8);
        const green=(tint===1 ? 29 : 72)+(tint===1 ? 138 : 174)*sun;
        const blue=tint===2 ? 102+144*sun : tint===1 ? 68+117*sun : 9+96*sun**3;
        const fleck=i%23===0 ? .045*bell() : 0;
        bloom(radial*Math.cos(theta)-across*Math.sin(theta)+fleck,
          radial*Math.sin(theta)+across*Math.cos(theta),rise+fleck,
          red,green,blue,.59+rim,1.26+.92*random(),theta,
          edge || (t>.65 && random()<.29));
        // Fine highlights follow the ridges and the scalloped lip.
        if(vein || edge || (i%5===0 && rib>.3)){
          const saved=seed;
          bloom(radial*Math.cos(theta)-across*Math.sin(theta),
            radial*Math.sin(theta)+across*Math.cos(theta),rise+.006,
            red+32,green+39,blue+62,.84,1.18,theta);
          seed=saved;
        }
      }
    }
  }
  waterside(true);
}

self.onmessage = async ({data:{scene,image}}:MessageEvent<{scene:number;image?:string}>) => {
  // Decode before touching the shared work buffer.
  const pixels=image ? await readFlowers(image).catch(()=>null) : null;
  seed = [31863544, 3146540549, 1128945159, 971962][scene];
  count = 0;
  const data = new ArrayBuffer(920000*16);
  positions = new Uint16Array(data);
  bytes = new Uint8ClampedArray(data);
  switch (scene) {
    case 0: lilies(); break;
    case 1: garden(false); break;
    case 2: garden(true); break;
    case 3: if(pixels)flowers(pixels); break;
    default: throw new RangeError("Unknown landscape");
  }
  if (count > data.byteLength/16) throw new Error("Landscape exceeds its point budget");
  const buffer = data.slice(0,count*16);
  const paths = scene===3 ? new ArrayBuffer(0) : samplePaths(data);
  self.postMessage({ scene, buffer, paths }, { transfer: [buffer, paths] });
};
