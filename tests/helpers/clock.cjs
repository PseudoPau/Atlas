function deterministicClock(){
  let now=1000,next=0,seed=1234567;
  const frames=new Map(),timers=new Map();
  performance.now=()=>now;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  window.requestAnimationFrame=fn=>{const id=++next;frames.set(id,fn);return id;};
  window.cancelAnimationFrame=id=>frames.delete(id);
  window.setTimeout=(fn,ms=0,...args)=>{const id=++next;timers.set(id,{at:now+Number(ms),fn,args});return id;};
  window.clearTimeout=id=>timers.delete(id);
  window.__advance=(count,dt)=>{
    for(let i=0;i<count;i++){
      now+=dt;
      for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn(...t.args);}
      const pending=[...frames.values()];frames.clear();for(const fn of pending)fn(now);
    }
  };
  window.__nativeCalls={points:0,lengths:0};
  for(const [name,key] of [['getPointAtLength','points'],['getTotalLength','lengths']]){
    const original=SVGGeometryElement.prototype[name];
    SVGGeometryElement.prototype[name]=function(...args){window.__nativeCalls[key]++;return original.apply(this,args);};
  }
}

module.exports={deterministicClock};
