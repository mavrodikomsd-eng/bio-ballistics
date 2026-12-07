export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy || 1;
  let t = (wx * vx + wy * vy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return { d: Math.hypot(px - cx, py - cy), cx, cy, t };
}

let nextPersonId = 1;

export function createPerson(x, floorY, faction = 'neutral') {
  const id = nextPersonId++;
  // Standing height ~172px
  const pts = {
    head:      { x, y: floorY - 160, ox: x, oy: floorY - 160, r: 13 },
    neck:      { x, y: floorY - 142, ox: x, oy: floorY - 142, r: 6 },
    chest:     { x, y: floorY - 120, ox: x, oy: floorY - 120, r: 14 },
    abdomen:   { x, y: floorY - 95,  ox: x, oy: floorY - 95,  r: 13 },
    pelvis:    { x, y: floorY - 76,  ox: x, oy: floorY - 76,  r: 12 },
    elbowL:    { x: x - 18, y: floorY - 112, ox: x - 18, oy: floorY - 112, r: 6 },
    handL:     { x: x - 24, y: floorY - 86,  ox: x - 24, oy: floorY - 86,  r: 5 },
    elbowR:    { x: x + 18, y: floorY - 112, ox: x + 18, oy: floorY - 112, r: 6 },
    handR:     { x: x + 24, y: floorY - 86,  ox: x + 24, oy: floorY - 86,  r: 5 },
    kneeL:     { x: x - 10, y: floorY - 40,  ox: x - 10, oy: floorY - 40,  r: 7 },
    footL:     { x: x - 12, y: floorY - 4,   ox: x - 12, oy: floorY - 4,   r: 6 },
    kneeR:     { x: x + 10, y: floorY - 40,  ox: x + 10, oy: floorY - 40,  r: 7 },
    footR:     { x: x + 12, y: floorY - 4,   ox: x + 12, oy: floorY - 4,   r: 6 },
  };

  const segments = [
    { id: 'head',      label: 'Голова',        a: 'head',    b: 'neck',    radius: 13, structural: true,  severed: false, fractured: false, splinted: false, hp: 100 },
    { id: 'chest',     label: 'Грудь',         a: 'neck',    b: 'chest',   radius: 16, structural: true,  severed: false, fractured: false, splinted: false, hp: 140 },
    { id: 'abdomen',   label: 'Живот',         a: 'chest',   b: 'pelvis',  radius: 14, structural: true,  severed: false, fractured: false, splinted: false, hp: 130 },
    { id: 'upperArmL', label: 'Левое плечо',   a: 'neck',    b: 'elbowL',  radius: 7,  structural: false, severed: false, fractured: false, splinted: false, hp: 85, limb: 'armL' },
    { id: 'forearmL',  label: 'Лев. предпл.',  a: 'elbowL',  b: 'handL',   radius: 6,  structural: false, severed: false, fractured: false, splinted: false, hp: 75, limb: 'armL', parentSeg: 'upperArmL' },
    { id: 'upperArmR', label: 'Правое плечо',  a: 'neck',    b: 'elbowR',  radius: 7,  structural: false, severed: false, fractured: false, splinted: false, hp: 85, limb: 'armR' },
    { id: 'forearmR',  label: 'Прав. предпл.', a: 'elbowR',  b: 'handR',   radius: 6,  structural: false, severed: false, fractured: false, splinted: false, hp: 75, limb: 'armR', parentSeg: 'upperArmR' },
    { id: 'thighL',    label: 'Левое бедро',   a: 'pelvis',  b: 'kneeL',   radius: 9,  structural: false, severed: false, fractured: false, splinted: false, hp: 100, limb: 'legL' },
    { id: 'shinL',     label: 'Левая голень',  a: 'kneeL',   b: 'footL',   radius: 7,  structural: false, severed: false, fractured: false, splinted: false, hp: 90, limb: 'legL', parentSeg: 'thighL' },
    { id: 'thighR',    label: 'Правое бедро',  a: 'pelvis',  b: 'kneeR',   radius: 9,  structural: false, severed: false, fractured: false, splinted: false, hp: 100, limb: 'legR' },
    { id: 'shinR',     label: 'Правая голень', a: 'kneeR',   b: 'footR',   radius: 7,  structural: false, severed: false, fractured: false, splinted: false, hp: 90, limb: 'legR', parentSeg: 'thighR' },
  ];

  // Add abdomen intermediate link
  const constraints = [
    { segId: 'head',      a: 'head',   b: 'neck',    len: 18, active: true },
    { segId: 'chest',     a: 'neck',   b: 'chest',   len: 22, active: true },
    { segId: 'abdomen',   a: 'chest',  b: 'abdomen', len: 25, active: true },
    { segId: 'abdomen',   a: 'abdomen',b: 'pelvis',  len: 19, active: true },
    { segId: 'upperArmL', a: 'neck',   b: 'elbowL',  len: 33, active: true },
    { segId: 'forearmL',  a: 'elbowL', b: 'handL',   len: 28, active: true },
    { segId: 'upperArmR', a: 'neck',   b: 'elbowR',  len: 33, active: true },
    { segId: 'forearmR',  a: 'elbowR', b: 'handR',   len: 28, active: true },
    { segId: 'thighL',    a: 'pelvis', b: 'kneeL',   len: 37, active: true },
    { segId: 'shinL',     a: 'kneeL',  b: 'footL',   len: 36, active: true },
    { segId: 'thighR',    a: 'pelvis', b: 'kneeR',   len: 37, active: true },
    { segId: 'shinR',     a: 'kneeR',  b: 'footR',   len: 36, active: true },
    // Anti-fold spine & limb minimum-distance braces so fallen bodies stay human-shaped
    { segId: 'chest',     a: 'head',   b: 'chest',   len: 38, active: true, minOnly: true, stiff: 0.4 },
    { segId: 'abdomen',   a: 'neck',   b: 'pelvis',  len: 62, active: true, minOnly: true, stiff: 0.45 },
    { segId: 'abdomen',   a: 'chest',  b: 'pelvis',  len: 42, active: true, minOnly: true, stiff: 0.45 },
    { segId: 'thighL',    a: 'pelvis', b: 'footL',   len: 60, active: true, minOnly: true, stiff: 0.25 },
    { segId: 'thighR',    a: 'pelvis', b: 'footR',   len: 60, active: true, minOnly: true, stiff: 0.25 },
  ];

  return {
    id,
    faction, // 'neutral' | 'blue' | 'red'
    facing: faction === 'red' ? -1 : 1,
    pts,
    segments,
    constraints,
    equipment: {
      clothing: null,
      head: null,
      torso: null,
      limbs: null,
    },
    weaponId: 'ak74',
    wounds: [],
    tourniquets: {}, // segId -> { timeSec, limb }
    lodgedFragments: [], // { segId, relX, relY, label }
    // Physiology
    bloodMl: 5000,
    maxBloodMl: 5000,
    internalBleedMlPerSec: 0,
    pneumothorax: false,
    pneumoSeverity: 0, // 0..1
    spo2: 99,
    heartRate: 72,
    systolicBP: 120,
    diastolicBP: 80,
    pain: 0,
    consciousness: 'alive', // 'alive' | 'shock' | 'unconscious' | 'dead'
    cardiacArrest: false,
    brainDestroyed: false,
    jawFracture: false,
    ribFracture: false,
    spineInjury: false,
    concussion: false,
    burningTimer: 0,
    suppression: 0,
    crouchCover: false,
    crawlDir: 0,
    adrenalineTimer: 0,
    ecgPhase: 0,
    animPhase: Math.random() * Math.PI * 2,
    walkDir: 0,
    // AI
    aiState: 'Ожидание',
    aiTimer: 0,
    aiTargetId: null,
    aiFireCooldown: 0,
    aiAmmo: 30,
    aiReloadTimer: 0,
    aiWeaponId: faction === 'neutral' ? null : 'ak74',
    hasMedkit: true,
    // Visual blood stains
    bloodStains: [], // { segId, t, radius }
  };
}

export function stepRagdoll(person, dt, world) {
  const gravity = 920 * dt * dt;
  const damping = 0.96;

  for (const key of Object.keys(person.pts)) {
    const p = person.pts[key];
    let vx = (p.x - p.ox) * damping;
    let vy = (p.y - p.oy) * damping;
    // Clamp max per-step velocity to prevent physics explosions / flying bodies
    const maxV = 12;
    const spd = Math.hypot(vx, vy);
    if (spd > maxV) {
      vx = (vx / spd) * maxV;
      vy = (vy / spd) * maxV;
    }
    p.ox = p.x;
    p.oy = p.y;
    p.x += vx;
    p.y += vy + gravity;
  }

  // Active standing balance ONLY if alive/conscious (not unconscious/dead) and legs/spine intact
  const legsBroken = person.spineInjury || person.segments.some(
    (s) => s.limb && s.limb.startsWith('leg') && (s.severed || (s.fractured && !s.splinted))
  );
  const canStand =
    !person.cardiacArrest &&
    !person.concussion &&
    (person.consciousness === 'alive' || person.consciousness === 'shock') &&
    !legsBroken;

  const isDragged = world.dragState && world.dragState.person.id === person.id;
  if (isDragged || !canStand) person.anchorX = null;

  if (canStand && !isDragged) {
    const inPain = person.pain > 14 || person.wounds.some((w) => !w.treated);
    const highPain = person.pain > 38 || person.consciousness === 'shock';
    const breathRate = person.pneumothorax ? 5.2 : highPain ? 3.8 : 1.7;
    person.animPhase = (person.animPhase + dt * breathRate) % (Math.PI * 2);

    const breathY = Math.sin(person.animPhase) * (person.pneumothorax ? 2.6 : 1.2);
    const swayX = Math.sin(person.animPhase * 0.5) * (highPain ? 2.5 : 1.1);
    const painTremor = highPain ? Math.sin(person.animPhase * 7.5) * 0.9 : 0;

    const footMidX = (person.pts.footL.x + person.pts.footR.x) * 0.5;
    if (person.anchorX == null || person.walkDir !== 0 || isDragged) {
      person.anchorX = footMidX;
    }
    const baseAnchorX = person.walkDir === 0 ? person.anchorX : footMidX;

    // Support height: stand on top of crates, blocks, sandbags, or building roofs!
    let supportY = world.floorY;
    if (world.props) {
      const checkX = footMidX;
      for (const prp of world.props) {
        if (prp.material === 'net') continue;
        const a = prp.angle || 0;
        const ca = Math.abs(Math.cos(a));
        const sa = Math.abs(Math.sin(a));
        const effHalfW = prp.w * 0.5 * ca + prp.h * 0.5 * sa;
        const effHalfH = prp.w * 0.5 * sa + prp.h * 0.5 * ca;
        let topY = prp.y - effHalfH;
        if (prp.id === 'stair_ramp') {
          const t = Math.max(0, Math.min(1, (checkX - (prp.x - effHalfW)) / Math.max(1, effHalfW * 2)));
          topY = prp.y + effHalfH - t * (effHalfH * 2);
        }
        if (Math.abs(checkX - prp.x) <= effHalfW + 8 && topY >= person.pts.chest.y + 8 && topY < supportY) {
          supportY = topY;
        }
      }
    }

    const footMinY = Math.max(person.pts.footL.y, person.pts.footR.y);
    const onGround = footMinY >= supportY - 18;

    if (onGround) {
      const dir = person.facing || 1;
      const crouch = person.crouchCover ? 24 : highPain ? 12 : inPain ? 5 : 0;
      const lean = highPain ? dir * 7 : inPain ? dir * 3 : 0;

      // Helper to smoothly steer node without injecting Verlet velocity spikes
      const steer = (pt, tx, ty, k) => {
        const dx = (tx - pt.x) * k;
        const dy = (ty - pt.y) * k;
        pt.x += dx;
        pt.y += dy;
        pt.ox += dx * 0.86;
        pt.oy += dy * 0.86;
      };

      const baseX = baseAnchorX + person.walkDir * 52 * dt;
      const stanceHalf = 11;

      if (person.walkDir !== 0) {
        const step = person.animPhase * 3.0 * Math.sign(person.walkDir);
        const sxL = Math.sin(step) * 16;
        const syL = Math.max(0, Math.cos(step)) * 7;
        const sxR = -sxL;
        const syR = Math.max(0, -Math.cos(step)) * 7;
        steer(person.pts.footL, baseX - 5 + sxL, supportY - 6 - syL, 0.28);
        steer(person.pts.footR, baseX + 5 + sxR, supportY - 6 - syR, 0.28);
        steer(person.pts.kneeL, baseX - 4 + sxL * 0.55 + dir * 6, supportY - 40 + crouch * 0.4 - syL * 0.5, 0.24);
        steer(person.pts.kneeR, baseX + 4 + sxR * 0.55 + dir * 6, supportY - 40 + crouch * 0.4 - syR * 0.5, 0.24);
      } else {
        steer(person.pts.footL, baseX - stanceHalf, supportY - 6, 0.28);
        steer(person.pts.footR, baseX + stanceHalf, supportY - 6, 0.28);
        steer(person.pts.kneeL, baseX - stanceHalf + dir * 4, supportY - 40 + crouch * 0.4, 0.22);
        steer(person.pts.kneeR, baseX + stanceHalf + dir * 4, supportY - 40 + crouch * 0.4, 0.22);
      }
      steer(person.pts.pelvis, baseX, supportY - 76 + crouch, 0.26);
      steer(person.pts.abdomen, baseX + lean * 0.4, supportY - 96 + crouch, 0.24);
      steer(person.pts.chest, baseX + lean * 0.8 + swayX + painTremor, supportY - 120 + crouch + breathY, 0.26);
      steer(person.pts.neck, baseX + lean + swayX + painTremor, supportY - 142 + crouch + breathY * 0.8, 0.26);
      steer(person.pts.head, baseX + lean * 1.2 + swayX + painTremor, supportY - 160 + crouch * 1.15 + breathY * 0.5 + (highPain ? 3 : 0), 0.24);

      // Pain / Wound clutching or self-aid hand animation
      const activeWound = person.wounds.find((w) => !w.treated);
      const isSelfAiding = person.aiState.startsWith('Самопомощь') || person.aiState.startsWith('Ошибка');
      if (activeWound) {
        const seg = person.segments.find((s) => s.id === activeWound.segId);
        if (seg && !seg.severed) {
          const wa = person.pts[seg.a];
          const wb = person.pts[seg.b];
          const wx = wa.x + (wb.x - wa.x) * activeWound.t;
          const wy = wa.y + (wb.y - wa.y) * activeWound.t;
          const aidOsc = isSelfAiding ? Math.sin(person.animPhase * 5) * 4 : 0;
          steer(person.pts.handL, wx + aidOsc, wy, 0.18);
          if ((highPain || isSelfAiding) && person.faction === 'neutral') {
            steer(person.pts.handR, wx + dir * 4 - aidOsc, wy + 2, 0.15);
          }
        }
      } else if (person.pneumothorax) {
        steer(person.pts.handL, person.pts.chest.x - 4, person.pts.chest.y + 2, 0.15);
      } else if (person.faction === 'neutral') {
        steer(person.pts.handL, person.pts.chest.x - 16 + swayX, person.pts.pelvis.y + 8, 0.08);
        steer(person.pts.handR, person.pts.chest.x + 16 + swayX, person.pts.pelvis.y + 8, 0.08);
      }

      // Panic thrash if on fire
      if (person.burningTimer > 0) {
        const panic = Math.sin(person.animPhase * 6) * 55 * dt;
        person.pts.pelvis.x += panic;
        person.pts.chest.x += panic;
        person.anchorX = null;
      }
    }
  } else if (!canStand && !isDragged && !person.cardiacArrest && !person.concussion && (person.consciousness === 'alive' || person.consciousness === 'shock')) {
    // Crawling on hands when legs are broken / spine injured
    if (person.crawlDir !== 0) {
      person.animPhase = (person.animPhase + dt * 4.2) % (Math.PI * 2);
      const pull = Math.max(0, Math.sin(person.animPhase));
      person.pts.chest.x += person.crawlDir * 24 * pull * dt;
      person.pts.pelvis.x += person.crawlDir * 20 * pull * dt;
      person.pts.handL.x += (person.pts.chest.x + person.crawlDir * 24 - person.pts.handL.x) * 0.2;
      person.pts.handR.x += (person.pts.chest.x + person.crawlDir * 18 - person.pts.handR.x) * 0.2;
    }
  }

  // Constraint solver iterations
  const iters = 7;
  for (let i = 0; i < iters; i++) {
    for (const c of person.constraints) {
      if (!c.active) continue;
      const a = person.pts[c.a];
      const b = person.pts[c.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      if (c.minOnly && d >= c.len) continue;
      const diff = (d - c.len) / d;
      const stiff = c.stiff ?? 0.5;
      a.x += dx * diff * stiff;
      a.y += dy * diff * stiff;
      b.x -= dx * diff * stiff;
      b.y -= dy * diff * stiff;
    }

    // Floor & wall collisions
    for (const key of Object.keys(person.pts)) {
      const p = person.pts[key];
      if (p.y > world.floorY - p.r) {
        const impactVy = p.y - p.oy;
        p.y = world.floorY - p.r;
        p.ox = p.x - (p.x - p.ox) * 0.72; // ground friction
        if (impactVy > 22 && world.onHardImpact) {
          world.onHardImpact(person, key, impactVy);
        }
      }
      if (p.x < 20 + p.r) p.x = 20 + p.r;
      if (p.x > world.width - 20 - p.r) p.x = world.width - 20 - p.r;
      if (p.y < 20 + p.r) p.y = 20 + p.r;
    }
  }

  // Collide ragdoll nodes against world props once per step (supports rotated OBB + stair_ramp!)
  if (world.props) {
    for (const key of Object.keys(person.pts)) {
      const p = person.pts[key];
      for (const prp of world.props) {
        if (prp.material === 'net') continue;
        if (Math.abs(p.x - prp.x) > prp.w + 30 || Math.abs(p.y - prp.y) > prp.h + 30) continue;
        const a = prp.angle || 0;
        const cos = Math.cos(-a);
        const sin = Math.sin(-a);
        const rx = p.x - prp.x;
        const ry = p.y - prp.y;
        const lx = rx * cos - ry * sin;
        const ly = rx * sin + ry * cos;

        if (prp.id === 'stair_ramp') {
          if (Math.abs(lx) <= prp.w * 0.5 && Math.abs(ly) <= prp.h * 0.5 + p.r) {
            const t = Math.max(0, Math.min(1, (lx + prp.w * 0.5) / prp.w));
            const slopeY = prp.y + prp.h * 0.5 - t * prp.h;
            if (p.y > slopeY - p.r) {
              p.y = slopeY - p.r;
              p.oy = p.y - (p.y - p.oy) * 0.5;
            }
          }
          continue;
        }

        const hw = prp.w * 0.5 + p.r;
        const hh = prp.h * 0.5 + p.r;
        const ox = hw - Math.abs(lx);
        const oy = hh - Math.abs(ly);
        if (ox > 0 && oy > 0) {
          let pushLx = 0;
          let pushLy = 0;
          if (ox < oy) {
            const sx = lx >= 0 ? 1 : -1;
            pushLx = sx * ox;
            if (prp.material === 'wood' || prp.material === 'barrel' || prp.material === 'ammo') {
              prp.vx -= sx * 10;
              prp.vrot = (prp.vrot || 0) + sx * (ly / (prp.h || 40)) * 0.4;
            }
          } else {
            const sy = ly >= 0 ? 1 : -1;
            pushLy = sy * oy;
          }
          const cosW = Math.cos(a);
          const sinW = Math.sin(a);
          p.x += pushLx * cosW - pushLy * sinW;
          p.y += pushLx * sinW + pushLy * cosW;
          p.ox = p.x - (p.x - p.ox) * 0.65;
          p.oy = p.y - (p.y - p.oy) * 0.65;
        }
      }
    }
  }
}

export function severSegment(person, segId, world) {
  const seg = person.segments.find((s) => s.id === segId);
  if (!seg || seg.severed) return;
  seg.severed = true;
  for (const c of person.constraints) {
    if (c.segId === segId) c.active = false;
  }
  if (segId === 'head') {
    person.brainDestroyed = true;
    person.consciousness = 'dead';
    person.cardiacArrest = true;
  }
  // Spawn arterial wound on stump
  const a = person.pts[seg.a];
  const b = person.pts[seg.b];
  if (world && world.spawnGibs) {
    world.spawnGibs((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 10);
  }
}
