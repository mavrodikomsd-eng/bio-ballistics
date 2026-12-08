import { pointToSegmentDist } from './physics.js';

export const DRONE_SPECS = {
  fpv_kamikaze: {
    name: 'FPV-камикадзе',
    speed: 480,
    diveSpeed: 820,
    turnRate: 9.2,
    hp: 26,
    radius: 11,
    blastRadius: 170,
    shrapnel: 30,
    blastEnergy: 165,
    barotrauma: false,
    payload: 0,
    patrolAlt: 340,
    detectRange: 880,
    highApproach: false,
  },
  fpv_fiber: {
    name: 'FPV-оптоволокно',
    speed: 450,
    diveSpeed: 790,
    turnRate: 8.8,
    hp: 28,
    radius: 11,
    blastRadius: 175,
    shrapnel: 32,
    blastEnergy: 175,
    barotrauma: false,
    payload: 0,
    patrolAlt: 320,
    detectRange: 920,
    highApproach: false,
    ewImmune: true,
    fiberOptic: true,
  },
  fpv_vog: {
    name: 'FPV-сброс (ВОГ-17)',
    speed: 420,
    diveSpeed: 540,
    turnRate: 7.8,
    hp: 30,
    radius: 12,
    blastRadius: 135,
    shrapnel: 24,
    blastEnergy: 110,
    barotrauma: false,
    payload: 2,
    patrolAlt: 370,
    detectRange: 920,
    highApproach: false,
  },
  heavy_hex: {
    name: 'Гексакоптер «Баба-Яга»',
    speed: 280,
    diveSpeed: 340,
    turnRate: 4.8,
    hp: 145,
    radius: 28,
    blastRadius: 205,
    shrapnel: 34,
    blastEnergy: 195,
    barotrauma: false,
    payload: 3,
    patrolAlt: 430,
    detectRange: 960,
    highApproach: false,
  },
  cluster_hex: {
    name: 'Гексакоптер (Кассетный)',
    speed: 270,
    diveSpeed: 330,
    turnRate: 4.6,
    hp: 150,
    radius: 28,
    blastRadius: 150,
    shrapnel: 24,
    blastEnergy: 140,
    barotrauma: false,
    payload: 2,
    isCluster: true,
    patrolAlt: 460,
    detectRange: 980,
    highApproach: false,
  },
  lancet: {
    name: 'Барражирующий «Ланцет»',
    speed: 560,
    diveSpeed: 960,
    turnRate: 6.2,
    hp: 45,
    radius: 24,
    blastRadius: 200,
    shrapnel: 36,
    blastEnergy: 220,
    barotrauma: false,
    payload: 0,
    patrolAlt: 500,
    detectRange: 1150,
    highApproach: true,
  },
  shahed: {
    name: 'БПЛА «Шахед» (Герань-2)',
    speed: 480,
    diveSpeed: 720,
    turnRate: 3.4,
    hp: 175,
    radius: 42,
    blastRadius: 290,
    shrapnel: 52,
    blastEnergy: 360,
    barotrauma: true,
    payload: 0,
    patrolAlt: 570,
    detectRange: 1350,
    highApproach: true,
  },
  geran5: {
    name: 'Реактивный БПЛА «Герань-5»',
    speed: 780,
    diveSpeed: 1080,
    turnRate: 4.2,
    hp: 210,
    radius: 44,
    blastRadius: 320,
    shrapnel: 58,
    blastEnergy: 410,
    barotrauma: true,
    payload: 0,
    patrolAlt: 620,
    detectRange: 1550,
    highApproach: true,
    isJet: true,
    ewImmune: true,
  },
};

let nextDroneId = 1;

export function createDrone(world, droneType, spawnX, spawnY) {
  const spec = DRONE_SPECS[droneType] || DRONE_SPECS.fpv_kamikaze;
  const controlMode = world.droneControl || 'autopilot';
  const targetFaction = world.droneTargetFaction || 'any';

  const sx = Math.max(25, Math.min(world.width - 25, spawnX));
  const sy = Math.max(25, Math.min(world.floorY - 25, spawnY));
  const patrolDir = sx > world.width * 0.5 ? -1 : 1;
  const ang = patrolDir > 0 ? 0 : Math.PI;

  return {
    id: nextDroneId++,
    type: droneType,
    spec,
    controlMode,
    targetFaction,
    state: controlMode === 'manual' ? 'manual' : 'patrol',
    patrolDir,
    patrolTime: Math.random() * 6,
    lockedTargetId: null,
    x: sx,
    y: sy,
    spawnX: sx,
    spawnY: sy,
    vx: Math.cos(ang) * spec.speed * 0.5,
    vy: 0,
    angle: ang,
    hp: spec.hp,
    maxHp: spec.hp,
    payloadLeft: spec.payload,
    dropCooldown: 0.35,
    targetPoint: { x: sx, y: world.floorY - 30 },
    diving: false,
    falling: false,
    exiting: false,
    dead: false,
    life: 60,
    rotorPhase: Math.random() * 10,
  };
}

function hasLineOfSight(world, x1, y1, x2, y2) {
  const steps = 10;
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    for (const prp of world.props) {
      if (prp.material === 'glass' || prp.material === 'net') continue;
      if (Math.abs(px - prp.x) <= prp.w * 0.5 && Math.abs(py - prp.y) <= prp.h * 0.5) {
        return false;
      }
    }
    if (world.smokes) {
      for (const sm of world.smokes) {
        if (Math.hypot(px - sm.x, py - sm.y) <= sm.r) return false;
      }
    }
  }
  return true;
}

function findValuableBuildingTarget(world, drone) {
  const maxDist = (drone.spec.detectRange || 850) * 1.45;
  // Base load-bearing supports near ground level
  const supports = world.props.filter((p) =>
    p.hp > 0
    && p.y >= world.floorY - 220
    && (p.material === 'concrete' || p.material === 'brick' || p.material === 'steel')
    && p.h >= 40
  );
  if (supports.length === 0) return null;

  let bestSupport = null;
  let bestScore = -1;
  for (const sup of supports) {
    const dist = Math.hypot(sup.x - drone.x, sup.y - drone.y);
    if (dist > maxDist) continue;
    // Measure structural value: height/stories above this support + high-value assets nearby
    let blocksAbove = 0;
    let maxHeightAbove = 0;
    let valuableAssets = 0;
    for (const other of world.props) {
      if (other === sup || other.hp <= 0) continue;
      if (Math.abs(other.x - sup.x) < 260) {
        if (other.y < sup.y - 30) {
          blocksAbove++;
          maxHeightAbove = Math.max(maxHeightAbove, sup.y - other.y);
        }
        if (other.material === 'ammo' || other.material === 'barrel' || other.material === 'vehicle' || other.id === 'ew_jammer') {
          valuableAssets++;
        }
      }
    }
    // Only consider valuable buildings (multi-story / load-bearing clusters or fortified with high-value assets)
    if (blocksAbove < 3 && valuableAssets === 0) continue;
    const score = blocksAbove * 14 + maxHeightAbove * 0.12 + valuableAssets * 45 - dist * 0.05;
    if (score > bestScore) {
      bestScore = score;
      bestSupport = sup;
    }
  }
  return bestSupport;
}

function findDroneTarget(world, drone) {
  let best = null;
  let bestDist = drone.spec.detectRange || 850;
  const dir = drone.patrolDir || 1;
  for (const p of world.people) {
    if (p.consciousness === 'dead' || p.cardiacArrest) continue;
    if (drone.targetFaction === 'red' && p.faction !== 'red') continue;
    if (drone.targetFaction === 'blue' && p.faction !== 'blue') continue;
    const dx = p.pts.chest.x - drone.x;
    // Camera looks forward & slightly ahead-downward
    if (dx * dir < -120) continue;
    const d = Math.hypot(dx, p.pts.chest.y - drone.y);
    if (d < bestDist && hasLineOfSight(world, drone.x, drone.y, p.pts.chest.x, p.pts.chest.y)) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function dropDroneMunition(world, drone) {
  if (drone.payloadLeft <= 0 || drone.dropCooldown > 0 || drone.falling) return false;
  drone.payloadLeft--;
  drone.dropCooldown = drone.type === 'heavy_hex' || drone.type === 'cluster_hex' ? 0.95 : 0.6;
  const isHeavy = drone.type === 'heavy_hex';
  world.grenades.push({
    x: drone.x,
    y: drone.y + 10,
    vx: drone.vx * 0.35,
    vy: Math.max(40, drone.vy * 0.3 + 60),
    fuse: drone.spec.isCluster ? 0.45 : 3.5,
    isRpg: isHeavy,
    isCluster: !!drone.spec.isCluster,
    impactDetonate: !drone.spec.isCluster,
  });
  if (world.audio?.droneDrop) world.audio.droneDrop();
  world.log(`${drone.spec.name} #${drone.id}: сброс боеприпаса (осталось ${drone.payloadLeft}).`);
  if (drone.payloadLeft <= 0) {
    drone.exiting = true;
  }
  return true;
}

export function detonateDrone(world, drone, explodeAt, caughtInNet = false) {
  if (drone.dead) return;
  drone.dead = true;
  if (caughtInNet) {
    world.spawnSparks(drone.x, drone.y, 12);
    explodeAt(drone.x, drone.y, 70, 8);
    world.log(`${drone.spec.name} #${drone.id} запутался в антидроновой сетке!`);
    return;
  }

  const s = drone.spec;
  explodeAt(drone.x, drone.y, s.blastRadius, s.shrapnel);

  // Heavy barotrauma for Shahed / heavy HE
  if (s.barotrauma) {
    for (const p of world.people) {
      const d = Math.hypot(p.pts.chest.x - drone.x, p.pts.chest.y - drone.y);
      if (d < s.blastRadius * 1.15) {
        const k = 1 - d / (s.blastRadius * 1.15);
        p.pain += 45 * k;
        p.suppression = 1;
        if (k > 0.35 && !p.ribFracture) {
          p.ribFracture = true;
          world.log(`#${p.id}: баротравма — перелом рёбер от ударной волны «Шахеда»!`);
        }
        if (k > 0.5 && !p.pneumothorax) {
          p.pneumothorax = true;
          p.pneumoSeverity = 0.25;
          world.log(`#${p.id}: баротравматический ПНЕВМОТОРАКС от волны!`);
        }
        if (k > 0.45 && p.consciousness === 'awake') {
          p.consciousness = 'unconscious';
        }
      }
    }
  }
}

function isObstacleAt(world, px, py, pad = 22) {
  if (!world.props) return null;
  for (const prp of world.props) {
    if (prp.material === 'glass' || prp.material === 'net') continue;
    if (Math.abs(px - prp.x) <= prp.w * 0.5 + pad && Math.abs(py - prp.y) <= prp.h * 0.5 + pad) {
      return prp;
    }
  }
  return null;
}

export function getHighestObstacleTopAhead(world, x, dirX, range = 520) {
  let minY = world.floorY;
  if (!world.props) return minY;
  for (const prp of world.props) {
    if (prp.material === 'glass' || prp.material === 'net') continue;
    const dx = prp.x - x;
    if (dx * dirX >= -60 && Math.abs(dx) <= range + prp.w * 0.5) {
      const top = prp.y - prp.h * 0.5;
      if (top < minY) minY = top;
    }
  }
  return minY;
}

export function stepDrones(world, dt, explodeAt) {
  for (let i = world.drones.length - 1; i >= 0; i--) {
    const d = world.drones[i];
    d.life -= dt;
    d.rotorPhase += dt * 32;
    if (d.dropCooldown > 0) d.dropCooldown -= dt;

    if (d.dead || d.life <= 0) {
      world.drones.splice(i, 1);
      continue;
    }

    if (d.falling) {
      d.vy += 680 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle = Math.atan2(d.vy, d.vx);
      if (Math.random() < 0.5) {
        world.sparks.push({
          x: d.x, y: d.y,
          vx: (Math.random() - 0.5) * 40,
          vy: -30 - Math.random() * 40,
          size: 3.5,
          color: Math.random() < 0.5 ? '#64748b' : '#f97316',
          life: 0.45,
        });
      }
    } else if (d.exiting) {
      d.vy = -220;
      d.vx *= 0.98;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < -60) {
        world.drones.splice(i, 1);
        continue;
      }
    } else {
      let aimX = d.x + d.patrolDir * 220;
      let aimY = Math.max(60, world.floorY - d.spec.patrolAlt + Math.sin(d.patrolTime * 2.2) * 18);
      const isBomber = d.spec.payload > 0;
      d.patrolTime += dt;

      // Check EW Jammer domes & player Anti-Drone Gun beam (fiber-optic & Shahed are immune)
      let jammed = false;
      if (d.type !== 'shahed' && !d.spec.ewImmune) {
        if (world.props) {
          for (const prp of world.props) {
            if (prp.material === 'ew' && prp.hp > 0) {
              if (Math.hypot(d.x - prp.x, d.y - prp.y) <= (prp.ewRadius || 420)) {
                jammed = true;
                break;
              }
            }
          }
        }
        if (!jammed && world.ewBeam && world.ewBeam.active) {
          const bx = d.x - world.ewBeam.x;
          const by = d.y - world.ewBeam.y;
          const dist = Math.hypot(bx, by);
          if (dist < 500) {
            let angDiff = Math.atan2(by, bx) - world.ewBeam.angle;
            while (angDiff > Math.PI) angDiff -= Math.PI * 2;
            while (angDiff < -Math.PI) angDiff += Math.PI * 2;
            if (Math.abs(angDiff) < 0.28) jammed = true;
          }
        }
      }
      d.jammed = jammed;
      if (jammed) {
        d.lockedTargetId = null;
        d.diving = false;
        d.jamTimer = (d.jamTimer || 0) + dt;
        d.angle += Math.sin(d.patrolTime * 26) * 7 * dt;
        if (Math.random() < 0.3) world.spawnSparks(d.x, d.y, 1);
        if (d.jamTimer > 0.55) {
          d.falling = true;
          d.vx *= 0.5;
          d.vy = 50;
          world.log(`${d.spec.name} #${d.id} ПОДАВЛЕН РЭБ!`);
          continue;
        }
      } else {
        d.jamTimer = Math.max(0, (d.jamTimer || 0) - dt);
      }

      if (d.controlMode === 'manual') {
        d.state = 'manual';
        aimX = world.mouseWorld.x;
        aimY = world.mouseWorld.y;
      } else {
        // Check locked building support (when demolition mode is enabled) or locked person
        let lockedProp = world.droneDemolishBuildings && d.lockedProp && d.lockedProp.hp > 0 && world.props.includes(d.lockedProp)
          ? d.lockedProp
          : null;
        if (!world.droneDemolishBuildings) d.lockedProp = null;

        let person = d.lockedTargetId ? world.people.find((p) => p.id === d.lockedTargetId && p.consciousness !== 'dead' && !p.cardiacArrest) : null;
        if (!person && !lockedProp) {
          d.lockedTargetId = null;
          d.lockedProp = null;
          d.diving = false;
          d.state = 'patrol';
          if (world.droneDemolishBuildings) {
            lockedProp = findValuableBuildingTarget(world, d);
            if (lockedProp) {
              d.lockedProp = lockedProp;
              d.diving = true;
              d.state = 'diving';
              world.log(`${d.spec.name} #${d.id}: обнаружено ценное здание — атака в основание!`);
            }
          }
          if (!lockedProp) {
            person = findDroneTarget(world, d);
            if (person) {
              d.lockedTargetId = person.id;
              d.diving = true;
              d.state = 'diving';
              world.log(`${d.spec.name} #${d.id}: заметил цель #${person.id} — пикирование!`);
            }
          }
        }

        if (lockedProp) {
          const distToProp = Math.hypot(lockedProp.x - d.x, lockedProp.y - d.y);
          if (isBomber) {
            aimX = lockedProp.x;
            const highRoof = getHighestObstacleTopAhead(world, d.x, Math.sign(lockedProp.x - d.x) || 1, 200);
            aimY = Math.max(70, Math.min(lockedProp.y - 230, highRoof - 110));
            if (Math.abs(d.x - lockedProp.x) < 32 && d.y < lockedProp.y - 95) {
              dropDroneMunition(world, d);
            }
          } else {
            // Approach low toward the building's base support so it collapses from below
            d.diving = true;
            d.state = 'diving';
            aimX = lockedProp.x;
            aimY = lockedProp.y;
            if (distToProp > 240 && d.y < lockedProp.y - 120) {
              // Descend ahead of the building rather than diving into upper floors
              const side = Math.sign(d.x - lockedProp.x) || 1;
              aimX = lockedProp.x + side * 190;
              aimY = lockedProp.y;
            }
          }
        } else if (person) {
          const hasLoS = hasLineOfSight(world, d.x, d.y, person.pts.chest.x, person.pts.chest.y);
          const distToTgt = Math.hypot(person.pts.chest.x - d.x, person.pts.chest.y - d.y);
          const dirToTgt = Math.sign(person.pts.chest.x - d.x) || 1;
          const lookRange = Math.max(460, Math.abs(d.vx) * 1.35 + 220);
          const highRoof = getHighestObstacleTopAhead(world, d.x, dirToTgt, lookRange);
          if (isBomber) {
            aimX = person.pts.chest.x;
            aimY = Math.max(55, Math.min(person.pts.chest.y - 240, highRoof - 160));
            if (Math.abs(d.x - person.pts.chest.x) < 28 && d.y < person.pts.chest.y - 95) {
              dropDroneMunition(world, d);
            }
          } else if (!hasLoS && distToTgt > 130) {
            // Obstacle blocking direct dive: climb well above roof/wall from afar and flank!
            d.state = 'patrol';
            d.diving = false;
            aimX = person.pts.chest.x;
            aimY = Math.max(50, Math.min(d.y - 110, highRoof - 165));
          } else {
            d.diving = true;
            d.state = 'diving';
            aimX = person.pts.chest.x;
            aimY = person.pts.chest.y;
          }
        } else {
          // Smart patrol: detect tall buildings far ahead and climb well over roofs
          d.state = 'patrol';
          if (d.x < 140) d.patrolDir = 1;
          if (d.x > world.width - 140) d.patrolDir = -1;
          const lookRange = Math.max(480, Math.abs(d.vx) * 1.45 + 240);
          const highRoof = getHighestObstacleTopAhead(world, d.x, d.patrolDir, lookRange);
          const clearance = (d.type === 'shahed' || d.type === 'geran5' || d.type === 'lancet') ? 195 : 155;
          const basePatrolY = world.floorY - d.spec.patrolAlt + Math.sin(d.patrolTime * 2.2) * 20;
          aimX = d.x + d.patrolDir * 300;
          aimY = Math.max(45, Math.min(basePatrolY, highRoof - clearance));
        }
      }

      // Long-range forward terrain/building avoidance in autopilot
      if (d.controlMode !== 'manual') {
        const obsNear = isObstacleAt(world, d.x + d.vx * 0.45, d.y + d.vy * 0.45, 28);
        const obsFar = isObstacleAt(world, d.x + d.vx * 0.95, d.y + d.vy * 0.95, 34);
        const obs = obsNear || obsFar;
        if (obs && obs !== d.lockedProp && (!d.diving || Math.hypot(aimX - d.x, aimY - d.y) > 140)) {
          aimY = Math.max(45, Math.min(aimY, obs.y - obs.h * 0.5 - 150));
        }
      }

      const dx = aimX - d.x;
      const dy = aimY - d.y;
      const desiredAng = Math.atan2(dy, dx);
      let diff = desiredAng - d.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const maxTurn = d.spec.turnRate * dt;
      d.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

      const distToAim = Math.hypot(dx, dy);
      const speedFactor = (d.controlMode === 'manual' && distToAim < 40) ? Math.max(0.25, distToAim / 40) : 1;
      const activeSpeed = d.diving ? (d.spec.diveSpeed || d.spec.speed) : d.spec.speed;
      const spd = activeSpeed * speedFactor * (d.jammed ? 0.55 : 1);
      d.vx = Math.cos(d.angle) * spd;
      d.vy = Math.sin(d.angle) * spd;
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      // Jet contrail / smoke trail when diving fast or flying jet UAV
      if ((d.spec.isJet && Math.random() < 0.75) || (d.diving && Math.random() < 0.35)) {
        world.sparks.push({
          x: d.x - Math.cos(d.angle) * (d.spec.isJet ? 36 : 12),
          y: d.y - Math.sin(d.angle) * (d.spec.isJet ? 36 : 12),
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18,
          size: d.spec.isJet ? 4.2 : d.type === 'shahed' ? 3.5 : 2,
          color: d.spec.isJet ? (Math.random() < 0.35 ? 'rgba(249, 115, 22, 0.75)' : 'rgba(226, 232, 240, 0.5)') : 'rgba(148, 163, 184, 0.55)',
          life: d.spec.isJet ? 0.5 : 0.35,
        });
      }
    }

    // Clamp horizontally
    if (d.x < 10) { d.x = 10; d.vx = Math.abs(d.vx); }
    if (d.x > world.width - 10) { d.x = world.width - 10; d.vx = -Math.abs(d.vx); }

    // Floor hit
    if (d.y >= world.floorY - 6) {
      d.y = world.floorY - 6;
      detonateDrone(world, d, explodeAt, false);
      world.drones.splice(i, 1);
      continue;
    }

    // Prop collision (including anti-drone nets!)
    let hitProp = false;
    for (const prp of world.props) {
      if (
        d.x + d.spec.radius > prp.x - prp.w * 0.5 &&
        d.x - d.spec.radius < prp.x + prp.w * 0.5 &&
        d.y + d.spec.radius > prp.y - prp.h * 0.5 &&
        d.y - d.spec.radius < prp.y + prp.h * 0.5
      ) {
        if (prp.material === 'net' && d.type !== 'shahed' && d.type !== 'geran5') {
          prp.hp -= 45;
          detonateDrone(world, d, explodeAt, true);
          hitProp = true;
          break;
        } else if (d.spec.payload === 0 || d.falling) {
          prp.hp -= 120;
          detonateDrone(world, d, explodeAt, false);
          hitProp = true;
          break;
        }
      }
    }
    if (hitProp) {
      world.drones.splice(i, 1);
      continue;
    }

    // Person collision (kamikaze/lancet/shahed/falling)
    if (d.spec.payload === 0 || d.falling) {
      let hitPerson = false;
      for (const p of world.people) {
        for (const seg of p.segments) {
          if (seg.severed) continue;
          const a = p.pts[seg.a];
          const b = p.pts[seg.b];
          const res = pointToSegmentDist(d.x, d.y, a.x, a.y, b.x, b.y);
          if (res.d < seg.radius + d.spec.radius * 0.75) {
            detonateDrone(world, d, explodeAt, false);
            hitPerson = true;
            break;
          }
        }
        if (hitPerson) break;
      }
      if (hitPerson) {
        world.drones.splice(i, 1);
        continue;
      }
    }
  }
}

export function hitDronesWithProjectile(world, x1, y1, x2, y2, proj, explodeAt) {
  for (const d of world.drones) {
    if (d.dead || d.falling) continue;
    const res = pointToSegmentDist(d.x, d.y, x1, y1, x2, y2);
    if (res.d <= d.spec.radius + 4) {
      const dmg = Math.max(8, proj.energy * 0.22);
      d.hp -= dmg;
      world.spawnSparks(res.cx, res.cy, 6);
      if (d.hp <= 0) {
        const airDetonateChance = proj.energy >= 240 ? 0.65 : 0.42;
        if (explodeAt && Math.random() < airDetonateChance) {
          world.log(`${d.spec.name} #${d.id} ВЗОРВАЛСЯ в воздухе от попадания!`);
          detonateDrone(world, d, explodeAt, false);
        } else {
          d.falling = true;
          d.vx *= 0.6;
          d.vy = 40;
          world.log(`${d.spec.name} #${d.id} СБИТ в воздухе!`);
        }
      }
      return true;
    }
  }
  return false;
}
