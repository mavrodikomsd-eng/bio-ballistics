import { pointToSegmentDist, severSegment } from './physics.js';
import { createWound } from './physiology.js';

export function resolveArmorHit(person, segId, penetration, energy, angleDeg, world) {
  // Check slots covering this segment (head/torso first, then clothing)
  const layers = [person.equipment.head, person.equipment.torso, person.equipment.limbs, person.equipment.clothing].filter(
    (eq) => eq && eq.durability > 0 && eq.covers.includes(segId)
  );

  let remainingPen = penetration;
  let remainingEnergy = energy;
  let stoppedBy = null;
  let ricocheted = false;

  for (const armor of layers) {
    const durRatio = armor.durability / armor.maxDurability;
    const effectiveClass = armor.classLevel * (0.35 + 0.65 * durRatio);

    // Ricochet check on hard helmets/steel
    if (armor.ricochet > 0 && Math.random() < armor.ricochet * (effectiveClass / Math.max(1, remainingPen)) * 0.45) {
      armor.durability = Math.max(0, armor.durability - remainingEnergy * 0.05);
      ricocheted = true;
      stoppedBy = armor;
      break;
    }

    if (remainingPen <= effectiveClass) {
      // Stopped by armor!
      const dmgToArmor = armor.material === 'ceramic' ? remainingEnergy * 0.28 : remainingEnergy * 0.08;
      armor.durability = Math.max(0, armor.durability - dmgToArmor);
      remainingEnergy *= armor.bluntTransfer;
      stoppedBy = armor;
      break;
    } else {
      // Penetrated armor
      const dmgToArmor = armor.material === 'ceramic' ? remainingEnergy * 0.35 : remainingEnergy * 0.14;
      armor.durability = Math.max(0, armor.durability - dmgToArmor);
      remainingPen -= effectiveClass * 0.6;
      remainingEnergy *= 0.62;
    }
  }

  return { stoppedBy, ricocheted, remainingPen, remainingEnergy };
}

export function applyBallisticImpact(person, segId, t, hitX, hitY, dirX, dirY, projectile, world, radialDist = 0) {
  const seg = person.segments.find((s) => s.id === segId);
  if (!seg || seg.severed) return;

  const radialRatio = Math.min(1, radialDist / Math.max(1, seg.radius));
  const isGrazing = radialRatio > 0.72;

  // Impulse on ragdoll nodes (realistic stagger without launching bodies into the air)
  const a = person.pts[seg.a];
  const b = person.pts[seg.b];
  const impulse = Math.min(2.1, projectile.energy * 0.0055);
  a.ox -= dirX * impulse * (1 - t);
  a.oy -= Math.max(-0.5, dirY * impulse * (1 - t) * 0.5);
  b.ox -= dirX * impulse * t;
  b.oy -= Math.max(-0.5, dirY * impulse * t * 0.5);
  if (impulse > 1.2) person.anchorX = null;

  const armorRes = resolveArmorHit(person, segId, projectile.penetration, projectile.energy, 0, world);

  if (armorRes.ricocheted) {
    world.log(`#${person.id} [${seg.label}]: РИКОШЕТ от "${armorRes.stoppedBy.name}"!`);
    world.spawnSparks(hitX, hitY, 7);
    if (world.audio) world.audio.ricochet();
    return { penetrated: false, ricochet: true };
  }

  if (armorRes.stoppedBy) {
    // Behind-armor blunt trauma
    const blunt = armorRes.remainingEnergy;
    world.spawnSparks(hitX, hitY, 4);
    if (blunt > 38) {
      person.pain += 22;
      if (Math.random() < 0.45) {
        if (segId === 'chest') person.ribFracture = true;
        else if (segId === 'head') person.concussion = true;
        else if (seg.limb) seg.fractured = true;
        if (world.audio) world.audio.boneCrack();
        world.log(`#${person.id} [${seg.label}]: броня "${armorRes.stoppedBy.name}" удержала, но ЗАБРОНЕВАЯ ТРАВМА!`);
      } else {
        world.log(`#${person.id} [${seg.label}]: попадание остановлено "${armorRes.stoppedBy.name}" (ушиб).`);
      }
      if (blunt > 55 && (segId === 'chest' || segId === 'abdomen')) {
        createWound(person, {
          segId,
          t,
          title: 'Заброневое внутреннее кровотечение',
          channelType: 'тупая травма',
          depthCm: 5,
          bleedType: 'internal',
          bleedRateMl: 18,
          vesselHit: 'Межрёберные / паренхиматозные сосуды',
          organHit: segId === 'chest' ? 'Ушиб лёгкого/сердца' : 'Ушиб печени/селезёнки',
        });
      }
    } else {
      world.log(`#${person.id} [${seg.label}]: броня "${armorRes.stoppedBy.name}" поглотила удар.`);
    }
    return { penetrated: false, ricochet: false };
  }

  // Penetrated tissue!
  const effEnergy = armorRes.remainingEnergy;
  seg.hp -= effEnergy * 0.45;
  person.pain += Math.min(45, effEnergy * 0.25);

  // Check dismemberment / head destruction (only high-energy / explosive / point-blank buckshot)
  if (
    !isGrazing && (
      (projectile.dismember >= 0.8 && effEnergy > 140) ||
      (projectile.dismember >= 0.7 && seg.hp <= 25 && (segId === 'head' || seg.limb)) ||
      (segId === 'head' && effEnergy > 240 && hitY <= person.pts.head.y + 4)
    )
  ) {
    severSegment(person, segId, world);
    createWound(person, {
      segId,
      t,
      title: `Разрушение / отрыв (${seg.label})`,
      channelType: 'отрыв',
      depthCm: 15,
      bleedType: segId === 'head' ? 'none' : 'arterial',
      bleedRateMl: segId === 'head' ? 0 : 85,
      vesselHit: segId === 'head' ? 'Критическое разрушение черепа' : 'Магистральная артерия (культя)',
      organHit: segId === 'head' ? 'Мозг разрушен' : null,
    });
    world.spawnBlood(hitX, hitY, 22, true);
    world.log(`#${person.id} [${seg.label}]: КРИТИЧЕСКОЕ РАЗРУШЕНИЕ / РАЗРЫВ от ${projectile.label}!`);
    return { penetrated: true, severed: true };
  }

  // Bone fracture check: ONLY limbs get seg.fractured (requiring splint); chest -> ribFracture, abdomen -> spine check
  if (!isGrazing && effEnergy > 75 && Math.random() < 0.62) {
    if (seg.limb && radialRatio <= 0.58 && !seg.fractured) {
      seg.fractured = true;
      if (world.audio) world.audio.boneCrack();
    } else if (segId === 'chest' && !person.ribFracture) {
      person.ribFracture = true;
      if (world.audio) world.audio.boneCrack();
    } else if (segId === 'abdomen' && radialRatio < 0.35 && effEnergy > 130 && !person.spineInjury) {
      person.spineInjury = true;
      if (world.audio) world.audio.boneCrack();
      world.log(`#${person.id}: ПОВРЕЖДЕНИЕ ПОЗВОНОЧНИКА — паралич ног!`);
    }
  }

  // Head hit: Grazing vs Jaw/Face vs Cranium (lodged/concussion vs through)
  if (segId === 'head') {
    if (isGrazing) {
      createWound(person, {
        segId,
        t,
        title: `Касательное ранение головы (${projectile.label})`,
        channelType: 'касательное',
        depthCm: 1.5,
        bleedType: 'venous',
        bleedRateMl: 20,
        vesselHit: 'Подкожные сосуды скальпа / уха',
        organHit: null,
      });
      person.pain += 18;
      world.spawnBlood(hitX, hitY, 7, false);
      world.log(`#${person.id}: касательное по голове — мозг не задет!`);
      return { penetrated: true, through: true };
    }

    if (hitY > person.pts.head.y + 3) {
      person.jawFracture = true;
      person.pain += 45;
      createWound(person, {
        segId,
        t,
        title: `Ранение лица / челюсти (${projectile.label})`,
        channelType: armorRes.remainingPen > 2.2 ? 'сквозное' : 'слепое',
        depthCm: 6.5,
        bleedType: 'arterial',
        bleedRateMl: 34,
        vesselHit: 'Лицевая артерия / челюсть',
        organHit: 'Нижняя челюсть (перелом)',
        hasForeignBody: armorRes.remainingPen <= 2.2,
        foreignLabel: projectile.label,
      });
      if (armorRes.remainingPen <= 2.2) person.lodgedFragments.push({ segId, t, label: projectile.label });
      if (world.audio) world.audio.boneCrack();
      world.spawnBlood(hitX, hitY, 10, true);
      world.log(`#${person.id}: перелом нижней челюсти (${projectile.label}) — мозг не задет.`);
      return { penetrated: true, through: armorRes.remainingPen > 2.2 };
    }

    // Cranium hit
    const through = armorRes.remainingPen > 2.4;
    if (!through && effEnergy < 95 && seg.hp > 20) {
      // Weak / helmet-slowed hit -> skull crack + concussion, still alive!
      person.concussion = true;
      person.consciousness = 'unconscious';
      createWound(person, {
        segId,
        t,
        title: `Слепое ранение черепа / контузия (${projectile.label})`,
        channelType: 'слепое',
        depthCm: 3.5,
        bleedType: 'venous',
        bleedRateMl: 22,
        vesselHit: 'Диплоические вены свода черепа',
        organHit: 'Ушиб головного мозга (ЧМТ)',
        hasForeignBody: true,
        foreignLabel: projectile.label,
      });
      person.lodgedFragments.push({ segId, t, label: projectile.label });
      world.spawnBlood(hitX, hitY, 8, false);
      world.log(`#${person.id}: ЧМТ и трещина черепа (пуля осталась в кости) — без сознания, но жив!`);
      return { penetrated: true, through: false };
    }

    person.brainDestroyed = true;
    person.consciousness = 'dead';
    person.cardiacArrest = true;
    createWound(person, {
      segId,
      t,
      title: `Проникающее ранение мозга (${projectile.label})`,
      channelType: through ? 'сквозное' : 'слепое',
      depthCm: through ? 15 : 9,
      bleedType: 'arterial',
      bleedRateMl: 50,
      vesselHit: 'Мозговые артерии',
      organHit: 'Головной мозг',
      hasForeignBody: !through,
      foreignLabel: projectile.label,
    });
    if (!through) person.lodgedFragments.push({ segId, t, label: projectile.label });
    world.spawnBlood(hitX, hitY, 14, true);
    world.log(`#${person.id}: СМЕРТЕЛЬНОЕ поражение мозга (${through ? 'насквозь' : 'пуля внутри'}).`);
    return { penetrated: true, through };
  }

  // Chest hit -> grazing vs rib/lung/heart
  if (segId === 'chest') {
    if (isGrazing) {
      createWound(person, {
        segId,
        t,
        title: `Касательное ранение грудной стенки (${projectile.label})`,
        channelType: 'касательное',
        depthCm: 2,
        bleedType: 'capillary',
        bleedRateMl: 10,
        vesselHit: 'Мышечные сосуды',
      });
      world.spawnBlood(hitX, hitY, 4, false);
      world.log(`#${person.id}: касательное по груди (лёгкие не задеты).`);
      return { penetrated: true, through: true };
    }
    const pneuChance = 0.68;
    if (Math.random() < pneuChance && !person.pneumothorax) {
      person.pneumothorax = true;
      person.pneumoSeverity = 0.2;
      world.log(`#${person.id}: ПНЕВМОТОРАКС! Воздух в грудной полости, лёгкое сдувается.`);
    }
    const hitHeart = radialRatio < 0.36 && Math.random() < 0.45;
    if (hitHeart) {
      createWound(person, {
        segId,
        t,
        title: `Ранение сердца / аорты (${projectile.label})`,
        channelType: armorRes.remainingPen > 2.6 ? 'сквозное' : 'слепое',
        depthCm: 11,
        bleedType: 'internal',
        bleedRateMl: 95,
        vesselHit: 'Аорта / перикард',
        organHit: 'Сердце',
        hasForeignBody: armorRes.remainingPen <= 2.6,
        foreignLabel: projectile.label,
      });
    } else {
      createWound(person, {
        segId,
        t,
        title: `Проникающее груди (${projectile.label})`,
        channelType: armorRes.remainingPen > 2.6 ? 'сквозное' : 'слепое',
        depthCm: 9,
        bleedType: Math.random() < 0.5 ? 'internal' : 'venous',
        bleedRateMl: 34,
        vesselHit: 'Лёгочные / межрёберные сосуды',
        organHit: 'Лёгкое',
        hasForeignBody: armorRes.remainingPen <= 2.6,
        foreignLabel: projectile.label,
      });
    }
    if (armorRes.remainingPen <= 2.6) {
      person.lodgedFragments.push({ segId, t, label: projectile.label });
    }
    world.spawnBlood(hitX, hitY, 10, false);
    return { penetrated: true };
  }

  // Abdomen or limbs
  const roll = Math.random();
  let bleedType = 'venous';
  let bleedRateMl = 24;
  let vesselHit = 'Венозное сплетение';

  if (roll < 0.36) {
    bleedType = 'arterial';
    bleedRateMl = segId === 'abdomen' ? 68 : 54;
    vesselHit = segId === 'abdomen' ? 'Брюшная аорта / брыжейка' : 'Плечевая / бедренная артерия';
  } else if (roll < 0.78) {
    bleedType = segId === 'abdomen' ? 'internal' : 'venous';
    bleedRateMl = 28;
    vesselHit = segId === 'abdomen' ? 'Внутренние паренхиматозные сосуды' : 'Крупная вена';
  } else {
    bleedType = 'capillary';
    bleedRateMl = 7;
    vesselHit = 'Мягкие ткани / капилляры';
  }

  const through = armorRes.remainingPen > 2.2;
  createWound(person, {
    segId,
    t,
    title: `${projectile.label} — ${seg.label}`,
    channelType: projectile.isShrapnel ? 'осколочное' : (through ? 'сквозное' : 'слепое'),
    depthCm: through ? 10 : +(3 + Math.random() * 5).toFixed(1),
    bleedType,
    bleedRateMl,
    vesselHit,
    organHit: segId === 'abdomen' ? 'Кишечник / печень' : null,
    hasForeignBody: !through,
    foreignLabel: projectile.label,
  });

  if (!through) {
    person.lodgedFragments.push({ segId, t, label: projectile.label });
  }
  world.spawnBlood(hitX, hitY, bleedType === 'arterial' ? 12 : 6, bleedType === 'arterial');
  world.log(`#${person.id} [${seg.label}]: ${bleedType === 'arterial' ? 'АРТЕРИАЛЬНОЕ кровотечение!' : 'ранение (' + bleedType + ')'}`);
  return { penetrated: true, through };
}

export function applyMeleeHit(person, segId, t, hitX, hitY, weapon, world) {
  const seg = person.segments.find((s) => s.id === segId);
  if (!seg || seg.severed) return;

  if (weapon.damageType === 'blunt') {
    const armorRes = resolveArmorHit(person, segId, 0.2, weapon.energy, 0, world);
    const eff = armorRes.stoppedBy ? armorRes.remainingEnergy : weapon.energy;
    person.pain += 30;
    if (eff > 55 && !seg.fractured) {
      seg.fractured = true;
      if (world.audio) world.audio.boneCrack();
      world.log(`#${person.id} [${seg.label}]: ПЕРЕЛОМ от удара (${weapon.name}).`);
    }
    if (eff > 60 && (segId === 'chest' || segId === 'abdomen' || segId === 'head')) {
      createWound(person, {
        segId,
        t,
        title: `Тупая травма (${weapon.name})`,
        channelType: 'тупая травма',
        depthCm: 4,
        bleedType: 'internal',
        bleedRateMl: 22,
        vesselHit: 'Разрыв внутренних сосудов',
        organHit: segId === 'head' ? 'Сотрясение / гематома' : 'Внутреннее кровоизлияние',
      });
      if (segId === 'head' && Math.random() < 0.5) {
        person.consciousness = 'unconscious';
      }
    }
  } else {
    // Knife / laceration
    const armorRes = resolveArmorHit(person, segId, 1.1, weapon.energy, 0, world);
    if (armorRes.stoppedBy) {
      world.spawnSparks(hitX, hitY, 3);
      world.log(`#${person.id} [${seg.label}]: броня "${armorRes.stoppedBy.name}" остановила нож.`);
      return;
    }
    const isArt = Math.random() < 0.45;
    createWound(person, {
      segId,
      t,
      title: `Колото-резаная рана (${weapon.name})`,
      channelType: 'рваное',
      depthCm: +(4 + Math.random() * 4).toFixed(1),
      bleedType: isArt ? 'arterial' : 'venous',
      bleedRateMl: isArt ? 52 : 24,
      vesselHit: isArt ? 'Пересечена артерия' : 'Глубокие вены',
      organHit: segId === 'chest' ? 'Риск пневмоторакса' : null,
    });
    if (segId === 'chest' && Math.random() < 0.55) {
      person.pneumothorax = true;
      person.pneumoSeverity = 0.25;
      world.log(`#${person.id}: открытый ПНЕВМОТОРАКС от ножа!`);
    }
    world.spawnBlood(hitX, hitY, isArt ? 12 : 7, isArt);
  }
}

export function findHitSegment(person, px, py, maxDist = 18) {
  let best = null;
  let bestDist = maxDist;
  for (const seg of person.segments) {
    if (seg.severed) continue;
    const a = person.pts[seg.a];
    const b = person.pts[seg.b];
    const res = pointToSegmentDist(px, py, a.x, a.y, b.x, b.y);
    if (res.d < seg.radius + maxDist * 0.5 && res.d < bestDist) {
      bestDist = res.d;
      best = { seg, ...res };
    }
  }
  return best;
}
