import { WEAPONS } from './data.js';

let nextWoundId = 1;

function hasClearShot(world, x1, y1, x2, y2) {
  if (!world.props) return true;
  const steps = 8;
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

function findNearestCover(world, px, threatX) {
  if (!world.props) return null;
  let best = null;
  let bestDist = 260;
  const threatDir = Math.sign(threatX - px) || 1;
  for (const prp of world.props) {
    if (prp.material === 'glass' || prp.material === 'net' || prp.material === 'barrel' || prp.material === 'ammo') continue;
    if (prp.h < 34 || prp.w > 170) continue; // sandbag, concrete block, gabion, steel shield, vehicle
    const d = Math.abs(prp.x - px);
    if (d < bestDist) {
      bestDist = d;
      // Stand behind cover relative to threat
      best = prp.x - threatDir * (prp.w * 0.5 + 24);
    }
  }
  return best;
}

export function createWound(person, {
  segId,
  t = 0.5,
  title,
  channelType, // 'сквозное' | 'слепое' | 'рваное' | 'тупая травма' | 'осколочное' | 'отрыв'
  depthCm,
  bleedType, // 'capillary' | 'venous' | 'arterial' | 'internal' | 'none'
  bleedRateMl,
  vesselHit,
  organHit = null,
  hasForeignBody = false,
  foreignLabel = null,
}) {
  const w = {
    id: nextWoundId++,
    segId,
    t,
    title,
    channelType,
    depthCm,
    bleedType,
    bleedRateMl,
    vesselHit,
    organHit,
    hasForeignBody,
    foreignLabel,
    treated: bleedType === 'none',
    clotProgress: 0,
    pulsePhase: Math.random() * Math.PI * 2,
  };
  person.wounds.push(w);
  person.bloodStains.push({ segId, t, radius: bleedType === 'arterial' ? 11 : 7 });
  return w;
}

export function isSegmentTourniqueted(person, segId) {
  if (person.tourniquets[segId]) return true;
  const seg = person.segments.find((s) => s.id === segId);
  if (seg && seg.parentSeg && person.tourniquets[seg.parentSeg]) {
    return true;
  }
  return false;
}

export function stepPhysiology(person, dt, world) {
  if (person.adrenalineTimer > 0) {
    person.adrenalineTimer = Math.max(0, person.adrenalineTimer - dt);
  }
  if (person.suppression > 0) {
    person.suppression = Math.max(0, person.suppression - dt * 0.4);
  }
  if (person.burningTimer > 0) {
    person.burningTimer = Math.max(0, person.burningTimer - dt);
    person.pain = Math.min(100, person.pain + dt * 16);
    if (!person.cardiacArrest) {
      person.bloodMl = Math.max(0, person.bloodMl - dt * 15);
    }
  }

  // Update tourniquet ischemia timers
  for (const segId of Object.keys(person.tourniquets)) {
    person.tourniquets[segId].timeSec += dt;
    if (person.tourniquets[segId].timeSec > 90 && !person.tourniquets[segId].ischemiaWarned) {
      person.tourniquets[segId].ischemiaWarned = true;
      world.log(`Персонаж #${person.id}: ишемия конечности от долгого жгута!`);
    }
  }

  let totalBleedPerSec = 0;

  // Step wounds & spawn blood particles
  for (const w of person.wounds) {
    if (w.treated || w.bleedType === 'none') continue;

    // Capillary clots naturally
    if (w.bleedType === 'capillary') {
      w.clotProgress += dt * 0.09;
      if (w.clotProgress >= 1) {
        w.treated = true;
        w.bleedRateMl = 0;
        continue;
      }
    }

    // Check tourniquet for limb arterial/venous
    const tqActive = isSegmentTourniqueted(person, w.segId);
    if (tqActive && (w.bleedType === 'arterial' || w.bleedType === 'venous')) {
      continue; // Blood flow stopped by tourniquet
    }

    if (!person.cardiacArrest) {
      const pressureFactor = Math.max(0.2, person.systolicBP / 120);
      const loss = w.bleedRateMl * pressureFactor * dt;
      totalBleedPerSec += w.bleedRateMl * pressureFactor;
      person.bloodMl = Math.max(0, person.bloodMl - loss);

      // Visual blood particles
      if (w.bleedType !== 'internal' && world.spawnBlood) {
        const seg = person.segments.find((s) => s.id === w.segId);
        if (seg) {
          const a = person.pts[seg.a];
          const b = person.pts[seg.b];
          const wx = a.x + (b.x - a.x) * w.t;
          const wy = a.y + (b.y - a.y) * w.t;
          if (w.bleedType === 'arterial') {
            const pulse = Math.sin(person.ecgPhase * Math.PI * 2);
            if (pulse > 0.35 && Math.random() < 0.65) {
              world.spawnBlood(wx, wy, 2, true);
            }
          } else if (w.bleedType === 'venous' && Math.random() < 0.35) {
            world.spawnBlood(wx, wy, 1, false);
          } else if (w.bleedType === 'capillary' && Math.random() < 0.08) {
            world.spawnBlood(wx, wy, 1, false);
          }
        }
      }
    }
  }

  // Pneumothorax progression
  if (person.pneumothorax && !person.cardiacArrest) {
    person.pneumoSeverity = Math.min(1, person.pneumoSeverity + dt * 0.028);
    const targetSpo2 = Math.max(42, 98 - person.pneumoSeverity * 56);
    person.spo2 += (targetSpo2 - person.spo2) * Math.min(1, dt * 0.8);
  } else if (!person.cardiacArrest) {
    person.spo2 += (99 - person.spo2) * Math.min(1, dt * 0.35);
  } else {
    person.spo2 = Math.max(0, person.spo2 - dt * 2.5);
  }

  // Calculate blood ratio, BP, HR
  const bloodRatio = person.bloodMl / person.maxBloodMl;
  if (!person.cardiacArrest) {
    const targetSys = Math.max(30, 120 * Math.pow(bloodRatio, 1.35) + (person.adrenalineTimer > 0 ? 22 : 0));
    const targetDia = Math.max(20, targetSys * 0.66);
    person.systolicBP += (targetSys - person.systolicBP) * Math.min(1, dt * 1.5);
    person.diastolicBP += (targetDia - person.diastolicBP) * Math.min(1, dt * 1.5);

    const shockComp = (1 - bloodRatio) * 110 + (100 - person.spo2) * 0.9;
    const targetHR = Math.min(185, 72 + shockComp + (person.adrenalineTimer > 0 ? 35 : 0));
    person.heartRate += (targetHR - person.heartRate) * Math.min(1, dt * 1.6);
  } else {
    person.heartRate = Math.max(0, person.heartRate - dt * 25);
    person.systolicBP = Math.max(0, person.systolicBP - dt * 20);
    person.diastolicBP = Math.max(0, person.diastolicBP - dt * 15);
  }

  // ECG phase
  if (person.heartRate > 5) {
    person.ecgPhase = (person.ecgPhase + (person.heartRate / 60) * dt) % 1;
  }

  // Consciousness & Death checks
  if (person.brainDestroyed) {
    person.consciousness = 'dead';
    person.cardiacArrest = true;
  } else if (person.bloodMl < 1650 || person.spo2 < 52) {
    if (!person.cardiacArrest) {
      person.cardiacArrest = true;
      person.consciousness = 'dead';
      world.log(`Персонаж #${person.id}: остановка сердца (${person.spo2 < 52 ? 'гипоксия' : 'критическая кровопотеря'}).`);
      if (world.audio) world.audio.flatline();
    }
  } else if (!person.cardiacArrest) {
    if (person.concussion || bloodRatio < 0.56 || person.spo2 < 72) {
      person.consciousness = 'unconscious';
    } else if (bloodRatio < 0.8 || person.pain > 45 || totalBleedPerSec > 20) {
      person.consciousness = 'shock';
    } else {
      person.consciousness = 'alive';
    }
  }

  person.pain = Math.max(0, person.pain - dt * 1.2);
}

export function applyMedicine(person, medId, segId, world) {
  const seg = person.segments.find((s) => s.id === segId);
  if (!seg) return false;

  if (medId === 'tourniquet') {
    if (!seg.limb) {
      world.log(`Ошибка TCCC: жгут нельзя наложить на "${seg.label}" (только конечности!).`);
      return false;
    }
    person.tourniquets[segId] = { timeSec: 0, limb: seg.limb, ischemiaWarned: false };
    world.log(`#${person.id}: наложен жгут/турникет на "${seg.label}".`);
    if (world.audio) world.audio.med();
    return true;
  }

  if (medId === 'bandage') {
    const targetWounds = person.wounds.filter(
      (w) => w.segId === segId && !w.treated && (w.bleedType === 'capillary' || w.bleedType === 'venous')
    );
    if (targetWounds.length > 0) {
      for (const w of targetWounds) {
        w.treated = true;
        w.bleedRateMl = 0;
      }
      world.log(`#${person.id}: перевязаны раны на "${seg.label}".`);
      if (world.audio) world.audio.med();
      return true;
    }
    const art = person.wounds.find((w) => w.segId === segId && !w.treated && w.bleedType === 'arterial');
    if (art) {
      world.log(`#${person.id}: обычный бинт не держит артерию на "${seg.label}"! Нужен жгут выше раны.`);
      return false;
    }
    world.log(`#${person.id}: на "${seg.label}" нет открытых ран для бинта.`);
    return false;
  }

  if (medId === 'chest_seal') {
    if (segId !== 'chest' && segId !== 'abdomen') {
      world.log(`Пластырь и декомпрессия применяются по грудной клетке.`);
      return false;
    }
    if (!person.pneumothorax) {
      world.log(`#${person.id}: пневмоторакса нет.`);
      return false;
    }
    person.pneumothorax = false;
    person.pneumoSeverity = 0;
    world.log(`#${person.id}: проведена декомпрессия и наложен окклюзионный пластырь — лёгкое расправлено.`);
    if (world.audio) world.audio.med();
    return true;
  }

  if (medId === 'splint') {
    if (!seg.fractured || seg.splinted) {
      world.log(`#${person.id}: на "${seg.label}" нет нефиксированного перелома.`);
      return false;
    }
    seg.splinted = true;
    person.pain = Math.max(0, person.pain - 20);
    world.log(`#${person.id}: наложена шина на "${seg.label}".`);
    if (world.audio) world.audio.med();
    return true;
  }

  if (medId === 'tweezers') {
    const idx = person.lodgedFragments.findIndex((f) => f.segId === segId);
    if (idx === -1) {
      world.log(`#${person.id}: в "${seg.label}" нет застрявших пуль/осколков.`);
      return false;
    }
    const frag = person.lodgedFragments.splice(idx, 1)[0];
    for (const w of person.wounds) {
      if (w.segId === segId && w.hasForeignBody) {
        w.hasForeignBody = false;
      }
    }
    world.log(`#${person.id}: пинцетом извлечён фрагмент (${frag.label}) из "${seg.label}".`);
    if (world.audio) world.audio.med();
    return true;
  }

  if (medId === 'iv_blood') {
    person.bloodMl = Math.min(person.maxBloodMl, person.bloodMl + 1000);
    for (const w of person.wounds) {
      if (w.bleedType === 'internal' && !w.treated) {
        w.bleedRateMl *= 0.45;
        if (w.bleedRateMl < 3) {
          w.treated = true;
          w.bleedRateMl = 0;
        }
      }
    }
    world.log(`#${person.id}: переливание +1000 мл крови, внутреннее кровотечение стабилизируется.`);
    if (world.audio) world.audio.med();
    return true;
  }

  if (medId === 'adrenaline') {
    person.adrenalineTimer = 18;
    if (person.cardiacArrest && !person.brainDestroyed && person.bloodMl >= 1650 && person.spo2 >= 45) {
      person.cardiacArrest = false;
      person.heartRate = 95;
      person.systolicBP = 85;
      person.consciousness = 'shock';
      world.log(`#${person.id}: реанимация успешна! Сердце запущено.`);
    } else if (person.cardiacArrest) {
      world.log(`#${person.id}: реанимация не удалась (критический ОЦК/гипоксия/повреждение мозга).`);
    } else {
      world.log(`#${person.id}: введён адреналин (+пульс и давление).`);
    }
    if (world.audio) world.audio.med();
    return true;
  }

  return false;
}

export function stepSelfAidAI(person, dt, world) {
  if (!person.hasMedkit || person.cardiacArrest || person.brainDestroyed || person.concussion) return;
  if (person.consciousness !== 'alive' && person.consciousness !== 'shock') return;

  const activeWounds = person.wounds.filter((w) => !w.treated);
  const needsHelp = activeWounds.length > 0 || person.pneumothorax;
  if (!needsHelp) {
    if (person.aiState.startsWith('Самопомощь')) person.aiState = 'Ожидание';
    return;
  }

  person.aiTimer -= dt;
  if (person.aiTimer > 0) return;

  person.aiTimer = person.consciousness === 'shock' ? 2.6 : 1.9;
  const inShock = person.consciousness === 'shock';

  // Chance to make a realistic mistake in shock
  const makeMistake = inShock && Math.random() < 0.38;

  const arterialLimbWound = activeWounds.find(
    (w) => w.bleedType === 'arterial' && !isSegmentTourniqueted(person, w.segId) && person.segments.find((s) => s.id === w.segId)?.limb
  );

  if (makeMistake) {
    // Mistake 1: puts bandage on minor wound while arterial bleed exists, or puts tourniquet too low
    if (arterialLimbWound) {
      const seg = person.segments.find((s) => s.id === arterialLimbWound.segId);
      if (seg && !seg.parentSeg) {
        // Upper limb wound -> mistakenly puts tourniquet on forearm/shin (too low!)
        const child = person.segments.find((s) => s.parentSeg === seg.id);
        if (child) {
          person.tourniquets[child.id] = { timeSec: 0, limb: child.limb, ischemiaWarned: false };
          person.aiState = 'Ошибка: жгут ниже раны!';
          world.log(`ИИ #${person.id} в панике наложил жгут НИЖЕ раны (${child.label}) — кровь не остановлена!`);
          return;
        }
      }
    }
    const minor = activeWounds.find((w) => w.bleedType === 'capillary' || w.bleedType === 'venous');
    if (minor) {
      minor.treated = true;
      minor.bleedRateMl = 0;
      person.aiState = 'Ошибка: бинтует мелочь';
      world.log(`ИИ #${person.id} в шоке перевязал второстепенную рану вместо главной угрозы.`);
      return;
    }
  }

  // Correct TCCC MARCH priority
  if (arterialLimbWound) {
    const seg = person.segments.find((s) => s.id === arterialLimbWound.segId);
    const targetSegId = seg.parentSeg || seg.id; // Higher placement!
    person.tourniquets[targetSegId] = { timeSec: 0, limb: seg.limb, ischemiaWarned: false };
    person.aiState = 'Самопомощь: турникет';
    world.log(`ИИ #${person.id} грамотно наложил жгут выше артериального кровотечения.`);
    return;
  }

  if (person.pneumothorax) {
    person.pneumothorax = false;
    person.pneumoSeverity = 0;
    person.aiState = 'Самопомощь: пластырь';
    world.log(`ИИ #${person.id} заклеил грудь окклюзионным пластырем от пневмоторакса.`);
    return;
  }

  const venous = activeWounds.find((w) => w.bleedType === 'venous' || w.bleedType === 'capillary');
  if (venous) {
    venous.treated = true;
    venous.bleedRateMl = 0;
    person.aiState = 'Самопомощь: бинт';
    world.log(`ИИ #${person.id} перевязал рану (${venous.title}).`);
  }
}

export function stepCombatAI(person, allPeople, dt, world) {
  if (person.faction === 'neutral' || person.cardiacArrest || person.concussion) return;
  if (person.consciousness !== 'alive' && person.consciousness !== 'shock') return;

  const legsBroken = person.spineInjury || person.segments.some(
    (s) => s.limb && s.limb.startsWith('leg') && (s.severed || (s.fractured && !s.splinted))
  );

  // Ally medic aid: help fallen/bleeding teammate if nearby
  const needyAlly = allPeople.find((a) =>
    a.id !== person.id &&
    a.faction === person.faction &&
    !a.cardiacArrest &&
    (a.pneumothorax || a.wounds.some((w) => !w.treated && (w.bleedType === 'arterial' || w.bleedType === 'venous')))
  );
  if (needyAlly && !legsBroken && person.suppression < 0.5) {
    const dxAlly = needyAlly.pts.chest.x - person.pts.chest.x;
    const distAlly = Math.abs(dxAlly);
    if (distAlly < 210) {
      person.facing = dxAlly >= 0 ? 1 : -1;
      if (distAlly > 38) {
        person.walkDir = person.facing;
        person.aiState = `Медик -> #${needyAlly.id}`;
        return;
      }
      person.walkDir = 0;
      person.crouchCover = true;
      person.aiState = `Лечит #${needyAlly.id}`;
      person.aiTimer -= dt;
      if (person.aiTimer <= 0) {
        person.aiTimer = 1.6;
        const art = needyAlly.wounds.find((w) => !w.treated && w.bleedType === 'arterial' && !isSegmentTourniqueted(needyAlly, w.segId));
        if (art) {
          const seg = needyAlly.segments.find((s) => s.id === art.segId);
          if (seg?.limb) {
            needyAlly.tourniquets[seg.parentSeg || seg.id] = { timeSec: 0, limb: seg.limb, ischemiaWarned: false };
            world.log(`Союзник #${person.id} наложил жгут раненому #${needyAlly.id}.`);
            return;
          }
        }
        if (needyAlly.pneumothorax) {
          needyAlly.pneumothorax = false;
          needyAlly.pneumoSeverity = 0;
          world.log(`Союзник #${person.id} поставил пластырь от пневмоторакса #${needyAlly.id}.`);
          return;
        }
        const ven = needyAlly.wounds.find((w) => !w.treated && (w.bleedType === 'venous' || w.bleedType === 'capillary'));
        if (ven) {
          ven.treated = true;
          ven.bleedRateMl = 0;
          world.log(`Союзник #${person.id} перевязал #${needyAlly.id}.`);
          return;
        }
      }
      return;
    }
  }

  const armBroken = person.segments.find((s) => s.id === 'upperArmR')?.severed || person.segments.find((s) => s.id === 'forearmR')?.severed;
  if (armBroken) {
    person.aiState = 'Не может стрелять';
    return;
  }

  const weapon = WEAPONS.find((w) => w.id === (person.weaponId || 'ak74')) || WEAPONS.find((w) => w.id === 'ak74');
  if (person.boltOffset > 0) person.boltOffset = Math.max(0, person.boltOffset - dt * 11);
  if (person.muzzleFlash > 0) person.muzzleFlash = Math.max(0, person.muzzleFlash - dt);

  // Handle reload
  if (person.aiReloadTimer > 0) {
    person.aiReloadTimer = Math.max(0, person.aiReloadTimer - dt);
    person.crouchCover = true;
    person.walkDir = 0;
    person.aiState = 'Перезарядка...';
    if (person.aiReloadTimer === 0) person.aiAmmo = weapon?.magSize || 30;
    return;
  }

  // Find nearest living enemy
  let enemy = null;
  let bestDist = Infinity;
  for (const other of allPeople) {
    if (other.id === person.id || other.faction === 'neutral' || other.faction === person.faction) continue;
    if (other.cardiacArrest || other.consciousness === 'dead' || other.inVehicleId != null) continue;
    const d = Math.hypot(other.pts.chest.x - person.pts.chest.x, other.pts.chest.y - person.pts.chest.y);
    if (d < bestDist) {
      bestDist = d;
      enemy = other;
    }
  }

  // Check for incoming drones (air defense: spot from medium/long range)
  if (!person.pvoDetectRange) {
    person.pvoDetectRange = 950 + Math.random() * 800;
  }
  let threatDrone = null;
  let droneDist = Infinity;
  if (world.drones && world.drones.length > 0) {
    for (const dr of world.drones) {
      if (dr.dead || dr.falling) continue;
      if (dr.targetFaction !== 'any' && dr.targetFaction !== person.faction) continue;
      const d = Math.hypot(dr.x - person.pts.chest.x, dr.y - person.pts.chest.y);
      const maxRange = dr.type === 'shahed' || dr.type === 'heavy_hex' ? person.pvoDetectRange * 1.18 : person.pvoDetectRange;
      if (d < maxRange && d < droneDist) {
        droneDist = d;
        threatDrone = dr;
      }
    }
  }

  const targetDroneFirst = threatDrone && (!enemy || droneDist < Math.min(900, bestDist * 1.25));

  if (!enemy && !targetDroneFirst) {
    person.crawlDir = 0;
    person.crouchCover = false;
    person.aimAngle = person.facing > 0 ? 0.15 : Math.PI - 0.15;
    if (person.faction === 'blue' && world.blueOrder === 'mount' && world.props) {
      let veh = null;
      let vd = 900;
      for (const prp of world.props) {
        if (prp.material === 'vehicle' && prp.vehicleType !== 'zu23' && prp.hp > 0 && (prp.occupantIds?.length || 0) < 2) {
          const d = Math.abs(prp.x - person.pts.chest.x);
          if (d < vd) { vd = d; veh = prp; }
        }
      }
      if (veh) {
        if (vd < 70) {
          if (!veh.occupantIds) veh.occupantIds = [];
          veh.occupantIds.push(person.id);
          person.inVehicleId = veh.id;
          person.walkDir = 0;
          person.aiState = 'В технике';
          world.log(`Боец #${person.id} сел в ${veh.name}.`);
          return;
        }
        person.walkDir = veh.x >= person.pts.chest.x ? 1 : -1;
        person.facing = person.walkDir;
        person.aiState = 'К технике';
        return;
      }
    }
    person.walkDir = (person.faction === 'blue' && world.blueOrder === 'assault') ? 1 : 0;
    if (!person.aiState.startsWith('Самопомощь') && !person.aiState.startsWith('Ошибка')) {
      person.aiState = person.walkDir !== 0 ? 'Марш-штурм' : 'Патруль';
    }
    return;
  }

  const targetX = targetDroneFirst ? threatDrone.x : enemy.pts.chest.x;
  const targetY = targetDroneFirst ? threatDrone.y : enemy.pts.chest.y;
  const targetDist = targetDroneFirst ? droneDist : bestDist;

  person.facing = targetX >= person.pts.chest.x ? 1 : -1;
  person.crouchCover = person.suppression > 0.4;

  // Crawling if legs broken or smart cover/positioning
  const clearShot = hasClearShot(world, person.pts.chest.x, person.pts.chest.y, targetX, targetY);
  const coverX = (person.suppression > 0.35 || person.aiReloadTimer > 0 || (targetDroneFirst && droneDist < 260))
    ? findNearestCover(world, person.pts.chest.x, targetX)
    : null;

  if (legsBroken) {
    person.walkDir = 0;
    person.crawlDir = targetDist < 220 ? -person.facing : 0;
    person.aiState = person.crawlDir !== 0 ? 'Отползает' : 'Стреляет лёжа';
  } else if (coverX !== null && Math.abs(coverX - person.pts.chest.x) > 16) {
    person.crawlDir = 0;
    person.walkDir = coverX > person.pts.chest.x ? 1 : -1;
    person.crouchCover = true;
    person.aiState = 'Идёт в укрытие';
  } else if (targetDroneFirst) {
    person.crawlDir = 0;
    person.walkDir = droneDist < 170 ? -person.facing : 0;
    if (!person.aiState.startsWith('Самопомощь') && !person.aiState.startsWith('Ошибка')) {
      person.aiState = `ПВО -> БПЛА`;
    }
  } else {
    person.crawlDir = 0;
    let stairTargetX = null;
    if (enemy && enemy.pts.chest.y < person.pts.chest.y - 75 && world.props) {
      let bestStairDist = 360;
      for (const prp of world.props) {
        if (prp.id !== 'stair_ramp') continue;
        const d = Math.hypot(prp.x - person.pts.chest.x, prp.y - person.pts.chest.y);
        if (d < bestStairDist) {
          bestStairDist = d;
          stairTargetX = prp.x + prp.w * 0.42;
        }
      }
    }
    if (person.faction === 'blue' && world.blueOrder === 'hold') {
      person.walkDir = 0;
      person.aiState = 'Оборона позиции';
    } else if (stairTargetX !== null && Math.abs(stairTargetX - person.pts.chest.x) > 12) {
      person.walkDir = stairTargetX > person.pts.chest.x ? 1 : -1;
      person.aiState = 'Штурм по лестнице';
    } else {
      person.walkDir = !clearShot ? person.facing * 0.7 : bestDist > 300 ? person.facing : bestDist < 110 ? -person.facing : 0;
      if (!person.aiState.startsWith('Самопомощь') && !person.aiState.startsWith('Ошибка')) {
        person.aiState = person.crouchCover ? 'В укрытии (подавлен)' : !clearShot ? 'Ищет прострел' : `Бой -> #${enemy.id}`;
      }
    }
  }

  // Aim both arms naturally along weapon grip (handR) & forend (handL)
  const shoulder = person.pts.neck;
  const dx = targetX - shoulder.x;
  const dy = targetY - shoulder.y;
  const angle = Math.atan2(dy, dx);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  person.aimAngle = angle;
  person.pts.elbowR.x += (shoulder.x + cosA * 14 - person.pts.elbowR.x) * 0.35;
  person.pts.elbowR.y += (shoulder.y + 8 + sinA * 14 - person.pts.elbowR.y) * 0.35;
  person.pts.handR.x += (shoulder.x + cosA * 26 - person.pts.handR.x) * 0.42;
  person.pts.handR.y += (shoulder.y + 4 + sinA * 26 - person.pts.handR.y) * 0.42;
  if (!person.aiState.startsWith('Самопомощь') && !person.aiState.startsWith('Ошибка')) {
    person.pts.elbowL.x += (shoulder.x + cosA * 26 - person.pts.elbowL.x) * 0.32;
    person.pts.elbowL.y += (shoulder.y + 10 + sinA * 26 - person.pts.elbowL.y) * 0.32;
    person.pts.handL.x += (shoulder.x + cosA * 46 - person.pts.handL.x) * 0.38;
    person.pts.handL.y += (shoulder.y + 4 + sinA * 46 - person.pts.handL.y) * 0.38;
  }

  person.aiFireCooldown -= dt;
  if (person.aiFireCooldown <= 0 && clearShot) {
    if (person.aiAmmo <= 0) {
      person.aiReloadTimer = weapon?.reloadSec || 1.6;
      if (world.spawnMag) world.spawnMag(person.pts.handR.x, person.pts.handR.y);
      return;
    }
    person.aiAmmo--;
    person.boltOffset = 1.0;
    person.muzzleFlash = 0.045;

    const baseCd = Math.max(0.085, 60 / (weapon?.rpm || 450));
    const isAuto = !!weapon?.auto;

    // Distance-aware fire discipline:
    // - Far (> 380): mostly deliberate single shots, rare panic burst
    // - Mid (160..380): short 2-4 rd bursts or steady single shots
    // - Close (< 160): fast chest dump or controlled singles
    // - Drone: single shots when far, ramps up faster as drone gets closer (or burst!)
    if (!person.aiBurstLeft || person.aiBurstLeft <= 0) {
      if (targetDroneFirst) {
        if (targetDist > 420 && Math.random() < 0.78) {
          person.aiBurstLeft = 1;
        } else {
          person.aiBurstLeft = isAuto ? (2 + Math.floor(Math.random() * 4)) : 1;
        }
      } else if (targetDist > 380) {
        person.aiBurstLeft = (isAuto && (person.suppression > 0.35 || Math.random() < 0.25))
          ? (2 + Math.floor(Math.random() * 3))
          : 1;
      } else if (targetDist > 160) {
        person.aiBurstLeft = isAuto ? (Math.random() < 0.75 ? 2 + Math.floor(Math.random() * 3) : 1) : 1;
      } else {
        // Point-blank / close: mostly rapid burst into chest, sometimes single taps
        person.aiBurstLeft = isAuto ? (Math.random() < 0.72 ? 3 + Math.floor(Math.random() * 4) : 1) : 1;
      }
    }

    person.aiBurstLeft--;
    if (person.aiBurstLeft > 0) {
      person.aiFireCooldown = baseCd * (person.consciousness === 'shock' ? 1.5 : 1.05);
    } else {
      // Inter-burst / single-shot cadence based on distance
      if (targetDroneFirst) {
        const distFactor = Math.max(0.18, Math.min(1.1, targetDist / 480));
        person.aiFireCooldown = (0.14 + distFactor * 0.45) * (isAuto ? 0.85 : 1.1) + Math.random() * 0.12;
      } else if (targetDist > 380) {
        person.aiFireCooldown = 0.42 + Math.random() * 0.35;
      } else if (targetDist > 160) {
        person.aiFireCooldown = 0.24 + Math.random() * 0.22;
      } else {
        person.aiFireCooldown = Math.max(baseCd, 0.14 + Math.random() * 0.16);
      }
    }
    if (person.consciousness === 'shock') person.aiFireCooldown *= 1.55;

    const muzzleX = person.pts.handR.x + Math.cos(angle) * 20;
    const muzzleY = person.pts.handR.y + Math.sin(angle) * 20;
    const baseAcc = targetDist < 140 ? 0.02 : 0.048;
    const droneSpread = targetDroneFirst ? Math.min(0.24, Math.max(0.015, (droneDist - 110) / 3600)) : 0;
    const inaccuracy = (person.consciousness === 'shock' ? 0.13 : baseAcc) + person.suppression * 0.075 + droneSpread;
    const shotAngle = angle + (Math.random() - 0.5) * inaccuracy;
    world.fireProjectileFrom(muzzleX, muzzleY, shotAngle, weapon?.id || 'ak74', person.id);
  }
}

export function stepMedicAI(medic, allPeople, dt, world) {
  if (!medic.isMedic || medic.cardiacArrest || medic.concussion) return false;
  if (medic.consciousness !== 'alive' && medic.consciousness !== 'shock') return false;
  if (medic.inVehicleId != null) return false;

  medic._medicCd = Math.max(0, (medic._medicCd || 0) - dt);

  let patient = null;
  let bestDist = 1100;
  for (const other of allPeople) {
    if (other.id === medic.id || other.faction !== medic.faction || other.inVehicleId != null) continue;
    const needsHelp = other.wounds.some((w) => !w.treated)
      || other.pneumothorax
      || other.cardiacArrest
      || other.segments.some((s) => s.fractured && !s.splinted);
    if (!needsHelp) continue;
    if (other.consciousness === 'dead' && !other.cardiacArrest) continue;
    const d = Math.hypot(other.pts.chest.x - medic.pts.chest.x, other.pts.chest.y - medic.pts.chest.y);
    if (d < bestDist) {
      bestDist = d;
      patient = other;
    }
  }
  if (!patient) return false;

  const dx = patient.pts.chest.x - medic.pts.chest.x;
  medic.facing = dx >= 0 ? 1 : -1;
  if (Math.abs(dx) > 54) {
    medic.walkDir = medic.facing;
    medic.crouchCover = false;
    medic.aiState = `Медик -> #${patient.id}`;
    return true;
  }

  medic.walkDir = 0;
  medic.crouchCover = true;
  medic.aiState = `Лечит #${patient.id}`;
  const tx = patient.pts.chest.x;
  const ty = patient.pts.chest.y;
  medic.pts.handL.x += (tx - medic.pts.handL.x) * 0.25;
  medic.pts.handL.y += (ty - medic.pts.handL.y) * 0.25;
  medic.pts.handR.x += (tx - medic.pts.handR.x) * 0.22;
  medic.pts.handR.y += (ty - medic.pts.handR.y) * 0.22;

  if (medic._medicCd <= 0) {
    medic._medicCd = 1.15;
    const art = patient.wounds.find((w) => !w.treated && w.bleedType === 'arterial');
    if (art) {
      const seg = patient.segments.find((s) => s.id === art.segId);
      if (seg?.limb) {
        const targetSegId = seg.parentSeg || seg.id;
        patient.tourniquets[targetSegId] = { timeSec: 0, limb: seg.limb, ischemiaWarned: false };
      }
      art.treated = true;
      art.bleedRateMl = 0;
      world.log(`Медик #${medic.id} наложил жгут бойцу #${patient.id}.`);
    } else if (patient.pneumothorax) {
      patient.pneumothorax = false;
      patient.pneumoSeverity = 0;
      world.log(`Медик #${medic.id} устранил пневмоторакс у #${patient.id}.`);
    } else if (patient.cardiacArrest) {
      patient.cardiacArrest = false;
      patient.consciousness = 'unconscious';
      patient.bloodVolume = Math.max(patient.bloodVolume, 2600);
      patient.bpm = 86;
      world.log(`Медик #${medic.id} реанимировал бойца #${patient.id}!`);
    } else {
      const minor = patient.wounds.find((w) => !w.treated);
      if (minor) {
        minor.treated = true;
        minor.bleedRateMl = 0;
        world.log(`Медик #${medic.id} перевязал рану у #${patient.id}.`);
      } else {
        const frac = patient.segments.find((s) => s.fractured && !s.splinted);
        if (frac) {
          frac.splinted = true;
          world.log(`Медик #${medic.id} наложил шину бойцу #${patient.id}.`);
        }
      }
    }
  }
  return true;
}
