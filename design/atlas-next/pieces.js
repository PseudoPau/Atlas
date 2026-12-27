// Shared geometric source for the abstract vector studies.
// These are abstract studies, rather than depictions of the finished products.
const TAU = Math.PI * 2;
const mix = (a,b,t) => a + (b-a)*t;
const sample = (count, fn) => Array.from({length:count+1}, (_,i) => fn(i/count));
const bezier = (a,b,c,d,t) => a.map((v,i) => (1-t)**3*v+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i]);
const cache = new Map();

const pieceIndices={createjunior:0,'spatial-canvas':1,graybox:2,aicad:3,sitescout:4,eveneedle:5,morphogenesis:6,'what-if':8,'snow-walk':9,tandem:10};

export function pieceGeometry(projectId) {
  const index=pieceIndices[projectId];
  if(cache.has(index))return cache.get(index);
  const lines=[];
  const line=(points,primary=false)=>lines.push({points,primary});
  const circle=(x,y,z,r,plane='xz')=>sample(80,t=>{
    const a=t*TAU;
    return plane==='xz'?[x+r*Math.cos(a),y,z+r*Math.sin(a)]:[x+r*Math.cos(a),y+r*Math.sin(a),z];
  });
  if(index===0) {
    // A continuous bent profile: support, seat, and back share one curve.
    const segments=[
      [[0,-.68,.62],[0,-.3,.62],[0,.02,.68],[0,.1,.43]],
      [[0,.1,.43],[0,.12,.22],[0,.02,-.18],[0,.18,-.38]],
      [[0,.18,-.38],[0,.42,-.61],[0,.75,-.48],[0,1.03,-.57]]
    ];
    const profile=t=>{
      const segment=Math.min(2,Math.floor(t*3));
      return bezier(...segments[segment],Math.min(1,t*3-segment));
    };
    for(let i=0;i<=22;i++) {
      const x=mix(-.56,.56,i/22);
      line(sample(95,t=>{const p=profile(t);return[x,p[1],p[2]];}),i===0||i===22);
    }
    for(const t of [0,.32,.65,1]) {
      const p=profile(t);
      line([[-.56,p[1],p[2]],[.56,p[1],p[2]]],true);
    }
    line([[-.5,-.68,.62],[-.5,-.68,-.42],[.5,-.68,-.42],[.5,-.68,.62]],true);
  } else if(index===1) {
    // Browsing planes are connected by continuous, branching paths.
    const planes=[[-.3,-.42,.3],[.2,.02,0],[-.1,.53,-.3]];
    planes.forEach(([x,y,z],index)=>{
      const rounded=t=>{
        const a=t*TAU,c=Math.cos(a),s=Math.sin(a);
        return[x+.66*Math.sign(c)*Math.abs(c)**.35,y,z+.4*Math.sign(s)*Math.abs(s)**.35];
      };
      line(sample(100,rounded),true);
      for(let j=1;j<=7;j++)line([[x-.52,y,z+mix(-.29,.29,j/8)],[x+.52,y,z+mix(-.29,.29,j/8)]]);
      line(circle(x-.4,y+.005,z-.24,.045),true);
      if(index<2){
        const next=planes[index+1];
        line(sample(65,t=>bezier([x+.35,y,z],[x+1.1,y+.15,z],[next[0]+1,next[1],next[2]],[next[0]+.35,next[1],next[2]],t)),true);
      }
    });
    line(sample(60,t=>bezier([-.65,-.42,.3],[-1,-.1,.3],[-.9,.53,-.3],[-.5,.53,-.3],t)),true);
  } else if(index===2) {
    // An open cubic room, described by a sequence of precise sections.
    for(let i=0;i<=15;i++) {
      const z=mix(-.67,.67,i/15);
      line([[-.66,-.61,z],[-.66,.71,z],[.66,.71,z],[.66,-.61,z]],i===0||i===15);
    }
    for(const x of [-.66,.66])for(const y of [-.61,.71])line([[x,y,-.67],[x,y,.67]],true);
    for(let i=0;i<=10;i++)line([[-.66,-.61,mix(-.67,.67,i/10)],[.66,-.61,mix(-.67,.67,i/10)]]);
    const a=.32;
    line([[-a,-.61,-a],[-a,.03,-a],[a,.03,-a],[a,-.61,-a]],true);
    line([[a,.03,-a],[a,.03,a],[-a,.03,a],[-a,.03,-a]],true);
    line([[-a,.03,a],[-a,-.61,a]],true);
    line([[a,.03,a],[a,-.61,a]],true);
  } else if(index===3) {
    // A continuous saddle surface: two parameter families, four clear edges.
    const surface=(u,v)=>{
      const x=mix(-.96,.96,u),z=mix(-.72,.72,v);
      return[x,.06+.64*(x*x-z*z)+.27*x*z,z];
    };
    for(let i=0;i<=22;i++) {
      line(sample(72,t=>surface(i/22,t)),i===0||i===22);
    }
    for(let i=0;i<=12;i++)line(sample(80,t=>surface(t,i/12)),i===0||i===12);
    // Four small control nodes suggest an editable CAD surface.
    for(const u of [0,1])for(const v of [0,1]){
      const [x,y,z]=surface(u,v);
      line(circle(x,y,z,.035,'xy'),true);
    }
  } else if(index===4) {
    // An accordion map with a route and a suspended location marker.
    const folds=[-.22,-.49,-.2,-.43];
    const clampMap=t=>Math.max(0,Math.min(1,t));
    const mapPoint=(x,z)=>{
      const t=clampMap((x+.99)/1.98)*3,segment=Math.min(2,Math.floor(t));
      return[x,mix(folds[segment],folds[segment+1],t-segment),z];
    };
    for(let i=0;i<=3;i++)line([mapPoint(mix(-.99,.99,i/3),-.7),mapPoint(mix(-.99,.99,i/3),.7)],true);
    for(const z of [-.7,.7])line(sample(3,t=>mapPoint(mix(-.99,.99,t),z)),true);
    for(let i=1;i<9;i++) {
      const x=mix(-.99,.99,i/9);
      if(i%3)line([mapPoint(x,-.7),mapPoint(x,.7)]);
    }
    for(let i=1;i<7;i++)line(sample(3,t=>mapPoint(mix(-.99,.99,t),mix(-.7,.7,i/7))));
    const route=[[-.82,.43],[-.44,.43],[-.44,.03],[.36,.03],[.36,-.26]];
    for(let i=1;i<route.length;i++)line(sample(30,t=>mapPoint(mix(route[i-1][0],route[i][0],t),mix(route[i-1][1],route[i][1],t))),true);
    const [x,y,z]=mapPoint(.36,-.26);
    for(const radius of [.11,.21])line(sample(80,t=>mapPoint(x+radius*Math.cos(t*TAU),z+radius*Math.sin(t*TAU))),true);
    line([[x,y,z],[x,.67,z]],true);
    line(circle(x,.67,z,.18,'xy'),true);
    line(circle(x,.67,z,.065,'xy'),true);
  } else if(index===6) {
    // Topographic contours of a shoal and the streamlines around it.
    const shoal=[[-.58,.16,.31],[.21,-.27,.42],[.74,.29,.16]];
    for(const [x,z,r] of shoal)for(let i=0;i<9;i++){
      const h=i/9;
      line(sample(56,t=>{
        const a=t*TAU, d=r*Math.sqrt(1-h*h)*(1+.09*Math.cos(3*a+x));
        return [x+d*Math.cos(a),h*r*.96,z+d*.68*Math.sin(a)];
      }),i===0);
    }
    for(let j=-16;j<=16;j++){
      line(sample(120,t=>{
        const x=mix(-1.31,1.31,t);
        let z=j*.058+.05*Math.sin(x*3+j*.08);
        for(const [u,v,r] of shoal){
          const dz=z-v, deflect=Math.exp(-((x-u)**2)/(r*r*1.92)-Math.abs(dz)/r);
          z+=Math.sign(dz)*r*.93*deflect;
        }
        return [x,.012,z];
      }),j%8===0);
    }
  } else if(index===8) {
    // An open postcard, with a small seed and branching paths of discovery.
    for(const y of [0,.035,.07]) {
      line([[-.98,y,-.64],[.98,y,-.64],[.98,y,.64],[-.98,y,.64],[-.98,y,-.64]],y===.07);
    }
    line([[-.98,.08,-.64],[0,.08,.12],[.98,.08,-.64]],true);
    line([[-.98,.08,.64],[-.34,.08,-.05]],true);
    line([[.98,.08,.64],[.34,.08,-.05]],true);
    for(const side of [-1,1]){
      line(sample(36,t=>[side*.38*t,.12+.65*t,-.12-.16*Math.sin(t*Math.PI)]),true);
      line(sample(24,t=>[side*(.16+.33*t),.35+.24*Math.sin(t*Math.PI),-.12+.21*t]),false);
      line(circle(side*.38,.77,-.12,.095,'xy'),true);
    }
    line(circle(0,.12,-.12,.09,'xz'),true);
  } else if(index===9) {
    // Snow Walk: a lightly ruled snowfield crossed by paired footprints.
    for(const x of [-.8,-.4,0,.4,.8])line([[x,-.62,-.62],[x,-.62,.62]],x===0);
    for(const z of [-.62,-.31,0,.31,.62])line([[-.8,-.62,z],[.8,-.62,z]],z===0);
    for(let step=0;step<7;step++){
      const t=step/6,x=mix(-.68,.56,t),z=mix(-.52,.5,t)+.18*Math.sin(t*Math.PI*2),y=-.58+.035*Math.sin(t*Math.PI*3);
      for(const side of [-1,1])line(circle(x+side*.07,y,z+side*.035,.045-.01*t,'xz'),true);
    }
    const snowflake=(x,y,z,r)=>{
      line([[x-r,y,z],[x+r,y,z]],true);
      line([[x,y-r,z],[x,y+r,z]],true);
    };
    snowflake(-.7,.52,.05,.1);
    snowflake(.66,.4,.2,.08);
    snowflake(.28,.24,-.2,.06);
  } else if(index===10) {
    // Tandem: two linked orbits and two points answering each other.
    line(circle(0,0,0,.78,'xz'),true);
    line(sample(80,t=>{
      const a=t*TAU;
      return [.55*Math.cos(a),.55*Math.sin(a),0];
    }),true);
    line([[-.55,0,0],[.55,0,0]],true);
    line(circle(-.55,0,0,.08,'xz'),true);
    line(circle(.55,0,0,.08,'xy'),true);
    line(circle(0,0,0,.14,'xz'),true);
    line(circle(0,0,0,.32,'xy'),false);
  } else {
    // Equal-radius time slices: a slanted cylinder with a calibrated year-zero dial.
    const R=.7;
    line([[0,-1,0],[0,1,0]],true);
    for(const y of [-1,-.75,-.5,-.25,0,.25,.5,.75,1]){
      line(circle(0,y,0,R,'xz'),y===0||y===1);
    }
    for(let i=0;i<24;i++){
      const a=i/24*TAU;
      line([[R*Math.cos(a),-1,R*Math.sin(a)],[R*Math.cos(a),1,R*Math.sin(a)]],i%6===0);
    }
    for(let i=0;i<36;i++){
      const a=i/36*TAU;
      line([[.62*Math.cos(a),0,.62*Math.sin(a)],[R*Math.cos(a),0,R*Math.sin(a)]],i%9===0);
    }
    for(const [x,y,z] of [[.3,.22,.42],[-.24,.5,.3],[.16,.62,-.35],[-.35,-.35,.2]]){
      line(circle(x,y,z,.045,'xy'),true);
    }
  }
  cache.set(index,lines);
  return lines;
}

export function pieceSVG(projectId) {
  const lines=pieceGeometry(projectId);
  // A fixed orthographic view keeps scales, angles, and line weights consistent.
  const fit=(projectId==='snow-walk'||projectId==='tandem')?1.15:1;
  const project=([x,y,z])=>[240+(x*.83-z*.56)*128*fit,215+(-y*.89+x*.26+z*.38)*128*fit];
  const paths=lines.map(({points,primary})=>{
    const d=points.map((p,i)=>{const [x,y]=project(p);return`${i?'L':'M'}${x.toFixed(2)} ${y.toFixed(2)}`;}).join('');
    return `<path d="${d}" stroke-width="${primary?1.15:.66}" opacity="${primary ? .88 : .43}"/>`;
  }).join('');
  return `<svg viewBox="0 0 480 420" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g opacity=".2" stroke-width=".6"><path d="M61 348H415M61 342v12M415 342v12M398 82v247M392 82h12M392 329h12"/><path d="m48 301 211 67 184-98" stroke-dasharray="2 5"/></g>${paths}</svg>`;
}
