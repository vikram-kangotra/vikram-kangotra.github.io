import { createTiles, floorplan, materials, vias } from './die-layout';

// Live illustrative die. The DOM pulse is composited at the returned screen coordinate.
export function createDieRenderer(c, pathType) {
  const g = c.getContext('2d', { alpha: false });
  if (!g) throw new Error('Canvas is unavailable');
  const W=c.width,H=c.height,A='#ffad56',ICE='#8ac7d9',INK='#e9e7df';
  const cl=(x)=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
  const rgb=(r,b,c,a=1)=>`rgba(${r},${b},${c},${cl(a)})`;
  const amber=a=>rgb(255,173,86,a), ice=a=>rgb(130,197,220,a);
  const asRGB = (hex) => [1,3,5].map((start) => parseInt(hex.slice(start,start+2),16));
  const metal = Object.fromEntries(Object.values(materials).map(({ face }) => [face, asRGB(face)]));
  function line(pts,color,width=1){ if(pts.length<2)return;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.stroke(); }
  function poly(pts,fill,stroke,width=1){if(pts.length<3)return;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
  function ink(s,x,y,size=12,color=INK,opts={}){
   g.font=`${opts.weight||500} ${size}px ${opts.mono?'monospace':'system-ui'}`;
   g.fillStyle=color;g.textAlign=opts.align||'left';g.textBaseline='alphabetic';g.fillText(s,x,y);
  }
  function mono(s,x,y,size=12,color=ICE,align='left'){ink(s,x,y,size,color,{mono:true,align})}
  function fill(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  const noise=document.createElement('canvas');noise.width=192;noise.height=192;const ng=noise.getContext('2d'),grain=ng.createImageData(192,192);
  let seed=47;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<grain.data.length;i+=4){const v=rng()>.52?255:0;grain.data.set([v,v,v,Math.floor(rng()*19)],i)}ng.putImageData(grain,0,0);
  const texture=g.createPattern(noise,'repeat');
  function backdrop(center=[600,290]){
   fill(0,0,W,H,'#090c12');
   const gr=g.createRadialGradient(...center,10,...center,760);gr.addColorStop(0,'#212c38');gr.addColorStop(.51,'#111922');gr.addColorStop(1,'#080b11');fill(0,0,W,H,gr);
  }
  function glow(x,y,r,amount=1){
   if(!Number.isFinite(x+y)||r<=0)return;
   const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,amber(.7*amount));gr.addColorStop(.21,amber(.28*amount));gr.addColorStop(1,amber(0));
   fill(x-r,y-r,r*2,r*2,gr);
  }
  function measure(points) {
    let length = 0;
    const distances = points.map((point, i) => {
      if (i) length += Math.hypot(...point.map((value, axis) => value - points[i - 1][axis]));
      return length;
    });
    return { length, distances };
  }

  const core = [-360, 10, -315], cache = [-239, 12, 117];
  const decode = [-324, 10, -232], compare = [-239, 12, -38];
  const memory = [707, 18, 503], output = [211, 12, 276];
  const display = [273, 102, 350];
  const common = [core, [-324, 10, -315], decode, [-324, 10, -113], [-239, 12, -113], compare, cache];
  const hit = [cache, [-45, 12, 117], [-45, 12, 276], output];
  const miss = [cache, [-130, 12, 117], [-130, 12, 485], [522, 12, 485], [622, 12, 485],
    [622, 12, 503], memory, [707, 12, 578], [481, 12, 578], [481, 12, 276], output];
  const cold = pathType === 'cold';
  const scanout = [output, [273, 12, 276], [273, 12, 350], display];
  const path = [...common, ...(cold ? miss : hit).slice(1), ...scanout.slice(1)];
  const { length, distances } = measure(path);
  const at = (node) => distances[path.indexOf(node)] / length;
  const decodeAt = at(decode), compareAt = at(compare), probeAt = at(cache), outputAt = at(output);
  const memoryAt = cold ? at(memory) : mix(probeAt, outputAt, .59);

  function route(u) {
    const target = cl(u) * length;
    const i = Math.max(1, distances.findIndex((d) => d >= target));
    const previous = distances[i - 1], t = (target - previous) / (distances[i] - previous || 1);
    return path[i - 1].map((v, axis) => mix(v, path[i][axis], t));
  }

  const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0), sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const norm=(p)=>{const l=Math.hypot(...p);return p.map(v=>v/l)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function camera(eye,focus,focal,anchor){
   const fw=norm(sub(focus,eye)), rt=norm(cross([0,1,0],fw)), up=cross(fw,rt);
   function coords(p){const d=sub(p,eye); return [dot(d,rt),dot(d,up),dot(d,fw)]}
   function project(p){
     const d=coords(p), depth=Math.max(d[2],2);
     return [(anchor?.[0] ?? W/2)+d[0]*focal/depth,(anchor?.[1] ?? H*.5)-d[1]*focal/depth];
   }
   function clip(a,b){
     const da=coords(a)[2],db=coords(b)[2];
     if(da<25&&db<25)return null;
     if(da<25)a=a.map((v,i)=>mix(v,b[i],(25-da)/(db-da)));
     if(db<25)b=b.map((v,i)=>mix(v,a[i],(25-db)/(coords(a)[2]-db)));
     return [project(a),project(b)];
   }
   function polygon(points) {
     const clipped = [];
     for (let i = 0; i < points.length; i++) {
       const a = points[(i + points.length - 1) % points.length], b = points[i];
       const da = coords(a)[2], db = coords(b)[2];
       if ((da >= 26) !== (db >= 26)) clipped.push(a.map((v, axis) => mix(v, b[axis], (26 - da) / (db - da))));
       if (db >= 26) clipped.push(b);
     }
     return clipped.map(project);
   }
   return {coords,project,clip,polygon};
  }
  const tiles = createTiles();
  const accent = { core: [-360, 10, -315], cache: [-239, 12, 117], memory: [707, 18, 503], output: [211, 12, 276] };
  function render({ angle, skim, reveal, progress, locatingMemory, screen, logic, tagClock, decision, handoff=0, anchor }) {
   backdrop([W * .52, H * .48]);
   const current = route(progress);
   const distance = progress * length;
   const charge = (x,z,reach) => {
     const light = Math.max(0, 1 - Math.hypot(current[0]-x,current[2]-z)/reach);
     return light*light * (1 - screen*.87);
   };
   const pullOut = reveal * (1 - skim * .55);
   const wideFocus = [cold ? 84 : -26, 5, 145];
   const focus = current.map((v, i) => mix(v, wideFocus[i], pullOut * .42));
   const height = mix(mix(mix(mix(mix(120, 670, reveal), 104, skim), 17, screen), 153, logic), 3, handoff);
   const orbit = mix(mix(mix(mix(mix(234, 1160, reveal), 425, skim), 142, screen), 156, logic), 52, handoff);
   const eye = [focus[0] + Math.sin(angle) * orbit, focus[1] + height, focus[2] - Math.cos(angle) * orbit];
   const portrait = H > W * 1.24;
   const focal = Math.min(920, W * (portrait ? mix(1.16, .88, reveal) : .91), H * 1.5);
   const cam = camera(eye, focus, focal, anchor);
   function seg(a,b,col,width=1){const ab=cam.clip(a,b);if(ab)line(ab,col,width)}
   function shape(p,fillColor,strokeColor){poly(cam.polygon(p),fillColor,strokeColor)}
   const rect = (left, top, width, depth, y) => [
     [left,y,top], [left+width,y,top], [left+width,y,top+depth], [left,y,top+depth],
   ];
   const outline = (left, top, width, depth, y, n) => [
     [left+n,y,top], [left+width-n,y,top], [left+width,y,top+n], [left+width,y,top+depth-n],
     [left+width-n,y,top+depth], [left+n,y,top+depth], [left,y,top+depth-n], [left,y,top+n],
   ];
   function slab(x,z,w,d,y,dark,top,edge,n) {
     const perimeter = outline(x,z,w,d,y,n);
     const base = perimeter.map(([x,,z]) => [x,y-26,z]);
     const faces = perimeter.map((p, i) => {
       const j = (i+1)%perimeter.length;
       return [p,perimeter[j],base[j],base[i]];
     }).sort((a,b) => cam.coords(b[0])[2] - cam.coords(a[0])[2]);
     for (const side of faces) shape(side,dark,edge);
     shape(perimeter,top,edge);
   }
   // Once the display fills the shot, stop drawing the world behind its glass.
   if (handoff < .68) {
   g.save();
   g.globalAlpha = 1 - cl(handoff / .68);
   slab(-629,-581,1232,1369,-22,'#111725','#192538',ice(.32),66);
   slab(-563,-535,1106,1268,0,'#101b29','#142831',ice(.46),34);
   shape(outline(-549,-521,1078,1240,1,27),null,amber(.19));
   shape(outline(-543,-515,1066,1228,1,25),null,ice(.25));
   for (const tile of floorplan) {
     const { x,z,w,d,kind } = tile;
     shape(rect(x-4,z-4,w+8,d+8,2), '#10242c', materials[kind].edge + '57');
     shape(rect(x-8,z-8,w+16,d+16,1), null, materials[kind].edge + '30');
   }
   for (let i=0;i<22;i++) {
     const x=-529+i*49.8,z=-482+i*52.7;
     seg([x,2,-496],[x,2,696],ice(i%4===0?.16:.066));
     seg([-531,2,z],[518,2,z],ice(i%4===0?.16:.066));
   }
   for (const {x,z} of vias) {
     shape(rect(x,z,11,9,3), '#706451', amber(.18));
     seg([x+5,3,z+5],[x+5,3,z+28], amber(.22));
     shape(rect(x,682-(z+487),11,10,3), '#756951', amber(.19));
     seg([x+5,3,682-(z+487)],[x+5,3,660-(z+487)],amber(.19));
   }

   // Parallel signal lanes flank the active route. The spacing is easy to
   // read at the macro opening, then collapses into texture on the wide shot.
   for (let i=0;i<7;i++) {
     const dx=i*3.5;
     for (const entry of [common, hit, miss]) {
       for (let j=1;j<entry.length;j++) {
         const one=entry[j-1],two=entry[j];
         const axis=Math.abs(one[0]-two[0])>Math.abs(one[2]-two[2])?2:0;
         const shift=(p)=>p.map((v,k)=>k===axis?v+dx-12:k===1?3:v);
         seg(shift(one),shift(two),i===3?ice(.22):ice(.105));
       }
     }
   }
   const blocks = [];
   // Geometry detail follows projected size instead of drawing hidden grids.
   for (const tile of tiles) {
     const p = [tile.x+tile.w/2,tile.h,tile.z+tile.d/2];
     const depth = cam.coords(p)[2];
     if (depth <= 32) continue;
     const at = cam.project(p);
     const size = focal * Math.max(tile.w,tile.d) / depth;
     if (at[0] < -size || at[1] < -size || at[0] > W+size || at[1] > H+size) continue;
     blocks.push({tile, depth, size});
   }
   blocks.sort((a,b)=>b.depth-a.depth);
   for (const {tile, size} of blocks) {
     const {x,z,w,d,h,material,rotation,slot} = tile;
     const base = rect(x,z,w,d,2), roof = rect(x,z,w,d,h);
     const [a,b,cc,dd] = base;
     if (size>8) {
       shape([a,b,roof[1],roof[0]],material.shadow,material.edge+'35');
       if (eye[0] > x+w) shape([b,cc,roof[2],roof[1]],'#142936',material.edge+'32');
       if (eye[0] < x) shape([a,dd,roof[3],roof[0]],'#10222c',material.edge+'32');
     }
     const bounce = charge(x+w*.5,z+d*.5,logic > .48 ? 100 : 163);
     let roofColor = material.face;
     if (bounce > .01) {
       const [r,g,b] = metal[material.face];
       roofColor = rgb(r+bounce*106,g+bounce*66,b+bounce*17);
     }
     shape(roof,roofColor,bounce>.13 ? amber(.22+bounce*.61) : material.edge+(slot%4===0?'82':'53'));
     if (size<11) continue;
     const count = size>46 ? 7 : size>24 ? 5 : 3;
     for(let i=1;i<=count;i++){
       const q=i/(count+1);
       const long = bounce>.10 ? amber(.25+bounce*.65) : (i%3===0)?material.track+'9e':material.edge+'54';
       if(rotation) seg([x+w*q,h+.1,z+2],[x+w*q,h+.1,z+d-2],long);
       else seg([x+2,h+.1,z+d*q],[x+w-2,h+.1,z+d*q],long);
     }
     if (size>24) {
       if (rotation) seg([x+1,h+.1,z+d*.53],[x+w-1,h+.1,z+d*.53],material.edge+'99');
       else seg([x+w*.46,h+.1,z+1],[x+w*.46,h+.1,z+d-1],material.edge+'99');
     }
     if (size>56) {
       for (let pin=0;pin<3;pin++) {
         shape(rect(x+3+pin*w*.18,z+3,2,4,h+.21),material.track,null);
       }
       seg([x+2,h+.22,z+d-2],[x+w-2,h+.22,z+d-2],material.edge+'c4');
     }
   }

   // A restrained wash picks out the actual nodes as the ray reaches them.
   for (const point of [accent.core,accent.cache,accent.output]) {
     const delta = Math.hypot(...sub(point,current));
     if (delta>92 || cam.coords(point)[2]<35) continue;
     const [x,y] = cam.project(point);
     glow(x,y,48, .32 * (1-delta/92));
   }
   // A second substrate puts main memory visibly beyond the edge of the processor.
   slab(588,365,232,275,-9,'#18181e','#243540',ice(.51),16);
   shape(outline(600,376,206,247,-7,12),null,amber(.27));
   // The off-die crossing is a physical bridge with paired traces and pads.
   for (let i=0;i<8;i++) {
     const z = mix(485,578,i/7);
     const x = 535+i%2*4;
     const busLane = i === 0 || i === 7;
     const copper = cold ? charge(572,z,163) : 0;
     const energized = busLane ? copper : copper*.22;
     shape(rect(x-9,z-2,14,4,2),'#78624b',amber(.26+energized*.45));
     seg([x,2,z],[574,-4,z],amber(.18+energized*.62),1.15);
     seg([574,-4,z],[611,-4,z],amber(.18+energized*.62),1.15);
     shape(rect(609,z-2,12,4,-3),'#7f684f',amber(.26+energized*.55));
   }
   for (let lane = 0; lane < 4; lane++) {
     for (let bank = 0; bank < 2; bank++) {
       const x = 614 + bank * 96, z = 393 + lane * 55;
       const awake = cold
         ? Math.max(0, 1 - Math.abs(progress - memoryAt - (lane + bank) * .009) / .060)
         : 0;
       shape([[x,18,z],[x+69,18,z],[x+69,18,z+36],[x,18,z+36]],
         rgb(mix(53, 135, awake), mix(83, 89, awake), mix(97, 55, awake)),
         awake > .1 ? amber(.36 + awake * .55) : ice(.68));
       for (let pin = 0; pin < 6; pin++) seg([x+pin*11,19,z],[x+pin*11,19,z+36], ice(.2));
     }
   }

   const request = [1, 0, 1, 1];
   const stored = [1, 0, cold ? 0 : 1, 1];
   // The decoder fans it out into lanes before the comparison.
   {
     const point = decode, order = decodeAt;
     const intensity = Math.max(0, 1 - Math.abs(progress - order) * length / 142);
     const [x, y, z] = point;
     const [u,v] = cam.project(point);
     if (cam.coords(point)[2] > 35 && u > -140 && u < W+140 && v > -105 && v < H+105) {
       shape(outline(x-27,z-23,54,46,5,8), '#143141', intensity ? amber(.3+intensity*.58) : ice(.31));
       for (let bit = 0; bit < 4; bit++) {
         const dx = bit * 9 - 14;
         const bitSignal = Math.max(0, 1 - Math.abs(progress - order - (bit - 1) * .004) * length / 80);
         const voltage = request[bit] ? amber(.26+bitSignal*.66) : ice(.28);
         seg([x+dx-2.4,5,z-27], [x+dx,y,z-6], voltage, 1.35);
         shape(rect(x+dx-2,z-7,4,8,6), voltage, null);
         seg([x+dx,6,z+1],[x+dx,6,z+17], voltage, 1.25);
       }
       if (intensity > .01) glow(u,v,52,intensity*.46);
       if (intensity > .52) mono('DECODE',u+13,v-10,W<500?11:15,amber(Math.min(1,(intensity-.52)*3.2)));
     }
   }
   // Two inputs meet in each gate. The four results latch together, then
   // the single changed bit can be followed into the memory branch.
   {
     const [x,,z] = compare;
     const [u,v] = cam.project(compare);
     const intensity = Math.max(0,1 - Math.abs(progress-compareAt)*length/104);
     if (cam.coords(compare)[2]>40 && u>-155 && u<W+155 && v>-125 && v<H+125) {
       const projectedWidth = Math.abs(cam.project([x+39,8,z])[0]-cam.project([x-39,8,z])[0]);
       const textSize = Math.min(W<500?12:15, Math.max(8,projectedWidth*.082));
       const visible = intensity > .39;
       shape(outline(x-39,z-41,78,85,7,8),'#101f2b',ice(.25+intensity*.36));
       shape(outline(x-36,z-38,72,79,8,6), '#142a36', amber(.12+intensity*.23));
       for (let bit=0;bit<4;bit++) {
         const lane = x + (bit-1.5)*15.7;
         const a = request[bit], b = stored[bit], result = a ^ b;
         const arrived = cl((tagClock-bit*.05)*2.5);
         const latch = cl((tagClock-.41-bit*.033)*2.5);
         const hot = intensity * arrived;
         const latched = intensity * latch;
         const inkA = a ? amber(.20+hot*.72) : ice(.15+hot*.40);
         const inkB = b ? rgb(142,223,210,.20+hot*.68) : ice(.13+hot*.33);
         seg([lane-4,9,z-30],[lane-4,9,z-16],inkA,1.65);
         seg([lane+4,9,z-30],[lane+4,9,z-16],inkB,1.65);
         seg([lane-4,9,z-16],[lane,9,z-6],inkA,1.6);
         seg([lane+4,9,z-16],[lane,9,z-6],inkB,1.6);
         shape(outline(lane-4,z-6,8,12,9,2), result ? amber(.12+latched*.46) : ice(.14+latched*.23), ice(.36));
         const wire = result ? amber(.29+latched*.68) : ice(.14+latched*.54);
         seg([lane,9,z+6],[lane,9,z+22],wire,1.55);
         shape(outline(lane-5,z+22,10,13,9,1.6),result ? amber(.08+latched*.22) : ice(.10),wire);
         if (visible && latch>.33) {
           const [bx,by] = cam.project([lane,9,z+31]);
           mono(String(result),bx,by,textSize,result?amber(1):ice(.86),'center');
         }
       }
       if (visible) {
         const [lx,ly] = cam.project([x-32,9,z-39]);
         mono('TAG XOR',lx,ly-4,textSize+1,amber(intensity));
       }
     }
   }

   for (const entry of [common, hit, miss, scanout]) {
     for (let i = 1; i < entry.length; i++) seg(entry[i - 1], entry[i], ice(entry === miss && !cold ? .12 : .35), 1.25);
   }
   if (decision>.04) {
     const choice = cold ? miss : hit;
     const ready = cl(decision);
     seg(choice[0],choice[1],amber(ready*.24),6);
     seg(choice[0],choice[1],amber(ready*.83),2);
   }
   for (let i = 1; i < path.length; i++) {
     const a = distances[i-1], b = distances[i];
     const run = (n) => path[i-1].map((p, k) => mix(p,path[i][k],cl((n-a)/(b-a))));
     const end = Math.min(distance,b);
     seg(path[i-1],path[i],amber(a<distance?.25:.11),1.25);
     if (end <= a || distance-a < 1) continue;
     for (let wave = 0; wave < 4; wave++) {
       const start = Math.max(a,distance-(wave+1)*26), finish = Math.min(end,distance-wave*26);
       if (finish <= start) continue;
       const fire = (1-wave*.20)*(1-screen*.68);
       const one=run(start),two=run(finish);
       seg(one,two,amber(fire*.15),7-wave*.7);
       seg(one,two,amber(fire*.84),2.05+fire*.55);
     }
   }

   for (const [point, label] of [[core, 'CPU'], [cache, 'L1 CACHE'], [memory, 'MAIN MEMORY']]) {
     if (cam.coords(point)[2] < 35 || (point === memory && (!cold || reveal < .17))
       || (point === cache && progress < compareAt * .92)) continue;
     const [x,y] = cam.project(point);
     const locating = point === memory ? locatingMemory : 0;
     if (locating > .01 || (point === memory && Math.abs(progress - memoryAt) < .05)) {
       glow(x, y, locating > .01 ? 62 : 40, locating > .01 ? .51 * locating : .68);
     }
     if (x < -90 || y < -40 || x > W + 30 || y > H + 40) continue;
     const color = locating > .14 ? A : ICE;
     fill(x-2, y-2, 4, 4, color);
     line([[x,y-4],[x,y-17],[x+9,y-24]], ice(.65));
     const size = W < 500 ? 10 : 13;
     fill(x+8,y-size-28,label.length * size * .62 + 13,size+7,'#0a141de6');
     mono(label,x+14,y-24,size,color);
     if (point === cache && decision>.35) {
       const word = cold ? 'MISS' : 'HIT';
       const lit = cold ? amber(decision) : rgb(148,227,200,decision);
       const badge = label.length * size * .62+12;
       fill(x+10+badge,y-size-28,35,size+7,'#0a141deb');
       mono(word,x+15+badge,y-24,size,lit);
     }
   }
   g.restore();
   }

   // The output travels up the edge of a translucent subpixel array. As we
   // approach it the same camera brings the selected cell into macro view.
   if (screen > .004) {
     const [x,y,z] = display;
     const rows = 13, cols = 21, step = 8;
     const dx = (cols - 1) * step / 2, dy = (rows - 1) * step / 2;
     const aperture = (left,top,w,h,depth=z) => [
       [left,top,depth], [left+w,top,depth], [left+w,top+h,depth], [left,top+h,depth],
     ];
     const panel = Math.min(1, screen * 3.4);
     const rim = 1 - handoff;
     // As the camera squares up, the raster continues beyond the old panel
     // borders. A tall screen shouldn't expose a dead band below the array.
     const overscan = cl((handoff - .43) / .39);
     const aim = cam.project(display);
     const right = cam.project([x+step,y,z]);
     const upper = cam.project([x,y+step,z]);
     const rowReach = Math.ceil(Math.max(aim[1], H-aim[1]) / Math.max(16,Math.abs(upper[1]-aim[1]))) + 2;
     const colReach = Math.ceil(Math.max(aim[0], W-aim[0]) / Math.max(16,Math.abs(right[0]-aim[0]))) + 2;
     const extraRows = overscan ? Math.max(0,Math.min(14,rowReach - (rows-1)/2)) : 0;
     const extraCols = overscan ? Math.max(0,Math.min(14,colReach - (cols-1)/2)) : 0;
     if (extraRows || extraCols) {
       const extraX=extraCols*step, extraY=extraRows*step;
       shape(aperture(x-dx-9-extraX,y-dy-11-extraY,dx*2+18+2*extraX,dy*2+22+2*extraY,z+2),
         rgb(8,16,24,overscan*.96));
     }
     shape(aperture(x-dx-9,y-dy-11,dx*2+18,dy*2+22,z+1), rgb(8,16,24,panel*.96), ice(panel*.57*rim));
     shape(aperture(x-dx-6,y-dy-7,dx*2+12,dy*2+14), null, amber(panel*.22*rim));
     const scan = Math.max(0, (progress - outputAt) / (1 - outputAt));
     const row = (rows - 1) * scan;
     for (let r=-extraRows;r<rows+extraRows;r++) {
       for (let c=-extraCols;c<cols+extraCols;c++) {
         const col = c * step - dx + x;
         const top = r * step - dy + y;
         if (overscan) {
           const [px,py]=cam.project([col,top,z]);
           if (px < -150 || px > W+150 || py < -150 || py > H+150) continue;
         }
         const light = Math.max(0, 1 - Math.abs(r - row) / 2.2);
         const selected = r === (rows-1)/2 && c === (cols-1)/2;
         const extending=r<0||r>=rows||c<0||c>=cols;
         const opacity = panel * (.15 + light * .35) * (1 - handoff*.58) * (extending?overscan:1);
         // RGB accents belong to the glass, while amber stays the signal.
         if (selected && scan > .68) {
           shape(aperture(col-2.7,top-2.7,5.4,5.4,z-.3), amber(panel*(scan-.68)*1.2*rim), amber(panel*.56*rim));
         } else if (screen > .53) {
           shape(aperture(col-2.5,top-2.5,1.4,5,z-.2), rgb(193,120,98,opacity));
           shape(aperture(col-.55,top-2.5,1.4,5,z-.2), rgb(94,172,149,opacity));
           shape(aperture(col+1.4,top-2.5,1.4,5,z-.2), rgb(113,149,217,opacity));
         } else shape(aperture(col-2.5,top-2.5,5,5,z-.2), ice(opacity*.75));
       }
     }
   }
   const shade = g.createRadialGradient(W*.50,H*.50,H*.25,W*.50,H*.50,Math.hypot(W,H)*.55);
   shade.addColorStop(0,'#050a0f00');shade.addColorStop(1,'#06080eb8');
   fill(0,0,W,H,shade);
   fill(0,0,W,H,texture);
   return cam.project(current);
  }
  return { render, markers: { decode: decodeAt, compare: compareAt, probe: probeAt, memory: memoryAt, output: outputAt } };
}
