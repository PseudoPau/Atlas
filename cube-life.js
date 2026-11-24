/** Small, input-driven gestures. This layer never changes the visitor's physics. */
export function createCubeLife({THREE, scene, reducedMotion = false}) {
  const neutral = () => ({offsetY:0, rotationX:0, rotationY:0, rotationZ:0, scaleX:1, scaleY:1, scaleZ:1});
  const dust = new THREE.Group();
  dust.name = 'cube-dust';
  scene.add(dust);
  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const particles = Array.from({length:24}, (_, i) => {
    const material = new THREE.MeshBasicMaterial({color:i % 4 ? 0xc7b39a : 0xc98a60, transparent:true, opacity:0, depthWrite:false});
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    dust.add(mesh);
    return {mesh, life:0, duration:1, vx:0, vy:0, vz:0, size:0};
  });
  const counts = {start:0, jump:0, land:0, stumble:0, fall:0, rest:0, wake:0, roll:0, hop:0, wiggle:0, spin:0, dust:0};
  const lastEvent = new Map();
  let cursor = 0, time = 0, trailClock = 0, disposed = false;
  let last = {x:0,z:0,vx:0,vz:0,speed:0,grounded:true};
  let initialized = false, blocked = false, resting = false;
  let gesture = null, gestureAge = 0, gestureDirection = {x:0,z:1};
  let stumbleCooldown = 0, startCooldown = 0, landingCooldown = 0;
  const duration = {start:.24,jump:.23,land:.36,stumble:.62,fall:.8,rest:.45,wake:.26,roll:.22,hop:.6,wiggle:1.05,spin:2.2};
  // Standing still is not dead time: the visitor runs a small loop of hops, sway and a turn.
  const idlePlan = ['hop','wiggle','hop','spin'];
  let idle = 0, idleActs = 0, idleNext = 3.2;

  function hideDust() {
    for (const p of particles) { p.life = 0; p.mesh.visible = false; }
    trailClock = 0;
  }

  function puff(at, count, strength = 1) {
    if (reducedMotion || disposed || blocked) return;
    const speed = Math.hypot(at.vx || 0, at.vz || 0);
    const dx = speed > .1 ? at.vx / speed : 0;
    const dz = speed > .1 ? at.vz / speed : 1;
    for (let i = 0; i < count; i++) {
      const p = particles[cursor++ % particles.length];
      const scatter = (Math.random() - .5) * .48;
      p.mesh.position.set(at.x - dx * .35 + dz * scatter, .08, at.z - dz * .35 - dx * scatter);
      p.vx = -dx * (.25 + Math.random() * .55) * strength + (Math.random() - .5) * .35;
      p.vz = -dz * (.25 + Math.random() * .55) * strength + (Math.random() - .5) * .35;
      p.vy = .22 + Math.random() * .3 * strength;
      p.duration = .42 + Math.random() * .3;
      p.life = p.duration;
      p.size = (.045 + Math.random() * .045) * strength;
      p.mesh.scale.setScalar(p.size);
      p.mesh.rotation.set(Math.random(),Math.random(),Math.random());
      p.mesh.material.opacity = .35;
      p.mesh.visible = true;
      counts.dust++;
    }
  }

  function emit(event, at = {}) {
    if (disposed || !(event in duration)) return;
    const source = {...last,...at};
    // Host may announce a landing in the same frame that the grounded edge detects it.
    if (time - (lastEvent.get(event) ?? -Infinity) < .16) return;
    lastEvent.set(event,time);
    counts[event]++;
    if (event === 'rest') resting = true;
    if (event === 'wake' || event === 'jump' || event === 'roll') resting = false;
    if (event === 'land') landingCooldown = .2;
    if (event === 'stumble' || event === 'fall') stumbleCooldown = 1.15;
    if (reducedMotion || blocked) return;
    if (gesture === 'fall' && !['jump','roll','wake'].includes(event)) return;
    gesture = event;
    gestureAge = 0;
    const speed = Math.hypot(source.vx,source.vz);
    gestureDirection = speed > .1 ? {x:source.vx/speed,z:source.vz/speed} : {x:0,z:1};
    const amount = {start:3,jump:4,land:7,stumble:5,fall:9,roll:4,wake:2,rest:0,hop:3,wiggle:1,spin:3}[event];
    if (amount) puff(source,amount,event === 'land' ? 1.3 : 1);
  }

  function update({dt = 0, speed, vx = 0, vz = 0, x = 0, z = 0, jumpY = 0, grounded, paused = false, transition = false, flipAngle = 0}) {
    if (disposed) return neutral();
    dt = Math.min(.06,Math.max(0,Number.isFinite(dt) ? dt : 0));
    time += dt;
    speed = Number.isFinite(speed) ? speed : Math.hypot(vx,vz);
    grounded = grounded ?? jumpY < .001;
    const current = {x,z,vx,vz,speed,grounded};
    blocked = !!(paused || transition);
    stumbleCooldown = Math.max(0,stumbleCooldown-dt);
    startCooldown = Math.max(0,startCooldown-dt);
    landingCooldown = Math.max(0,landingCooldown-dt);

    if (blocked) {
      gesture = null;
      idle = 0;
      hideDust();
      last = current;
      initialized = true;
      return neutral();
    }

    if (initialized) {
      if (!last.grounded && grounded && landingCooldown === 0) emit('land',current);
      if (resting && (speed > .2 || !grounded)) emit('wake',current);
      if (grounded && speed > .7 && last.speed <= .7 && startCooldown === 0) {
        emit('start',current);
        startCooldown = .7;
      }
      const deceleration = dt > 0 ? (last.speed-speed)/dt : 0;
      const dot = last.vx * vx + last.vz * vz;
      const turning = last.speed > 2 && speed > 1 && dot / (last.speed*speed) < .75;
      if (grounded && !flipAngle && last.grounded && stumbleCooldown === 0 &&
          ((last.speed > 3.8 && deceleration > 15) || turning)) {
        emit('stumble',{...current,vx:last.vx,vz:last.vz});
      }
    }
    last = current;
    initialized = true;

    if (reducedMotion) {
      hideDust();
      gesture = null;
      return neutral();
    }

    const still = grounded && speed < .25 && !resting;
    idle = still ? idle + dt : 0;
    if (still && !gesture && idle > idleNext) {
      idle = 0;
      const act = idlePlan[idleActs++ % idlePlan.length];
      idleNext = act === 'spin' ? 5.2 : act === 'wiggle' ? 3.8 : 3.2;
      emit(act, current);
    }

    if (grounded && speed > 2.3) {
      trailClock += dt;
      if (trailClock > .085) { trailClock = 0; puff(current,1,Math.min(1.2,speed/5)); }
    } else trailClock = 0;

    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life = Math.max(0,p.life-dt);
      if (!p.life) {p.mesh.visible = false;continue;}
      const remaining = p.life/p.duration;
      p.mesh.position.x += p.vx*dt;
      p.mesh.position.z += p.vz*dt;
      p.mesh.position.y = Math.max(.025,p.mesh.position.y+p.vy*dt);
      p.vy -= .65*dt;
      p.mesh.scale.setScalar(p.size*(1.4-.4*remaining));
      p.mesh.material.opacity = .33*remaining*remaining;
    }

    const pose = neutral();
    if (gesture === 'spin' && (speed > .6 || !grounded)) gesture = null;
    if (gesture) {
      gestureAge += dt;
      const progress = Math.min(1,gestureAge/duration[gesture]);
      const pulse = Math.sin(progress*Math.PI);
      if (gesture === 'fall') {
        // Tip over, hesitate on the corner, then recover without stopping travel.
        const tip = progress < .3 ? Math.sin(progress/.3*Math.PI/2) :
          progress < .48 ? 1 : Math.cos((progress-.48)/.52*Math.PI/2);
        const angle = tip*Math.PI*.445;
        pose.rotationX = gestureDirection.z*angle;
        pose.rotationZ = -gestureDirection.x*angle;
        pose.offsetY = Math.max(0,(Math.sin(angle)+Math.cos(angle)-1)*.41);
        pose.scaleY = 1-Math.sin(progress*Math.PI)*.04;
      } else if (gesture === 'stumble') {
        const wobble = Math.sin(progress*Math.PI*2.5)*(1-progress);
        pose.rotationX = gestureDirection.z*wobble*.52;
        pose.rotationZ = -gestureDirection.x*wobble*.52;
        pose.offsetY = Math.abs(wobble)*.07;
        pose.scaleY = 1-pulse*.08;
      } else if (gesture === 'land' || gesture === 'rest') {
        pose.scaleY = 1-pulse*(gesture === 'land' ? .21 : .1);
        pose.scaleX = pose.scaleZ = 1+pulse*.1;
      } else if (gesture === 'jump' || gesture === 'wake') {
        pose.scaleY = 1+pulse*.16;
        pose.scaleX = pose.scaleZ = 1-pulse*.07;
      } else if (gesture === 'start') {
        pose.scaleY = 1-pulse*.11;
        pose.scaleX = pose.scaleZ = 1+pulse*.05;
      } else if (gesture === 'roll') {
        pose.scaleY = 1-pulse*.12;
        pose.scaleX = pose.scaleZ = 1+pulse*.05;
      } else if (gesture === 'hop') {
        // A real hop: clear ground, stretch on the way up, squash on landing.
        pose.offsetY = Math.sin(progress*Math.PI)*.58;
        pose.scaleY = 1+Math.sin(progress*Math.PI*.5)*.14-(progress>.7?Math.sin((progress-.7)/.3*Math.PI)*.18:0);
        pose.scaleX = pose.scaleZ = 1-Math.sin(progress*Math.PI)*.06;
      } else if (gesture === 'wiggle') {
        // Sway like a body shifting its weight, twice, settling back to centre.
        const sway = Math.sin(progress*Math.PI*4)*(1-progress*.55);
        pose.rotationZ = sway*.16;
        pose.rotationX = Math.sin(progress*Math.PI*2)*.05;
        pose.scaleX = 1+sway*.04;
        pose.scaleZ = 1-sway*.04;
      } else if (gesture === 'spin') {
        const ease = progress<.5 ? 2*progress*progress : 1-Math.pow(-2*progress+2,2)/2;
        pose.rotationY = ease*Math.PI*2*(idleActs%2?-1:1);
        pose.offsetY = Math.sin(progress*Math.PI)*.3;
        pose.scaleY = 1+Math.sin(progress*Math.PI)*.08-(progress>.8?Math.sin((progress-.8)/.2*Math.PI)*.1:0);
        pose.rotationZ = Math.sin(progress*Math.PI*2)*.06;
      }
      if (progress === 1) gesture = null;
    } else if (resting) {
      const breath = Math.sin(time*1.8)*.012;
      pose.scaleY = .94+breath;
      pose.scaleX = pose.scaleZ = 1.025-breath*.4;
    } else if (grounded && speed > .3) {
      pose.offsetY = Math.abs(Math.sin(time*speed*2.6))*.018*Math.min(1,speed/3);
    } else if (grounded) {
      // Idle hum: a slow breath and a barely-there sway, so the body never looks frozen.
      const hum = Math.sin(time*2.3);
      pose.offsetY = Math.max(0,hum)*.012;
      pose.scaleY = 1+hum*.012;
      pose.rotationZ = Math.sin(time*1.1)*.012;
    }
    return pose;
  }

  function reset() {
    hideDust();
    gesture = null;
    gestureAge = 0;
    idle = 0;
    idleActs = 0;
    idleNext = 3.2;
    resting = false;
    initialized = false;
    blocked = false;
    stumbleCooldown = startCooldown = landingCooldown = 0;
    lastEvent.clear();
  }

  return {
    update,emit,reset,
    setReducedMotion(value) {reducedMotion = !!value;if(reducedMotion){hideDust();gesture=null;}},
    getState() {return {reducedMotion,resting,gesture,idleActs,particles:particles.filter(p=>p.life>0).length,particleLimit:particles.length,counts:{...counts}};},
    dispose() {if(disposed)return;disposed=true;scene.remove(dust);geometry.dispose();for(const p of particles)p.mesh.material.dispose();}
  };
}
