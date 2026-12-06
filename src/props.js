import { createWound } from './physiology.js';
import { resolveArmorHit } from './ballistics.js';
import { severSegment } from './physics.js';

export const PROP_TEMPLATES = [
  {
    id: 'wood_crate',
    name: 'Деревянный ящик',
    tag: 'Укрытие',
    w: 44,
    h: 44,
    hp: 220,
    material: 'wood',
    penetrationCost: 1.6,
    energyMult: 0.55,
    color: '#784e2a',
    desc: 'Среднее укрытие: пули пробивают с потерей энергии, при разрушении разлетается в щепки.'
  },
  {
    id: 'concrete_block',
    name: 'Бетонный блок',
    tag: 'Тяжёлый',
    w: 42,
    h: 72,
    hp: 950,
    material: 'concrete',
    penetrationCost: 5.5,
    energyMult: 0.25,
    color: '#525860',
    desc: 'Тяжёлое укрытие: держит автоматы, пробивается .50 BMG / РПГ. При падении сверху ломает кости.'
  },
  {
    id: 'steel_shield',
    name: 'Стальной щит',
    tag: 'Рикошет',
    w: 16,
    h: 76,
    hp: 1600,
    material: 'steel',
    penetrationCost: 6.2,
    energyMult: 0.3,
    color: '#475569',
    desc: 'Отражает пули под реальным углом падения — можно стрелять рикошетом за угол.'
  },
  {
    id: 'glass_pane',
    name: 'Стеклянная панель',
    tag: 'Хрупкое',
    w: 10,
    h: 74,
    hp: 15,
    material: 'glass',
    penetrationCost: 0.2,
    energyMult: 0.9,
    color: 'rgba(125, 211, 252, 0.35)',
    desc: 'Разбивается с одного выстрела или удара, разлетаясь осколками.'
  },
  {
    id: 'fuel_barrel',
    name: 'Бочка с топливом',
    tag: 'Взрыв+Огонь',
    w: 34,
    h: 54,
    hp: 110,
    material: 'barrel',
    penetrationCost: 1.4,
    energyMult: 0.5,
    color: '#991b1b',
    desc: 'При пробитии взрывается, разливая горящее топливо по полу и манекенам.'
  },
  {
    id: 'sandbag_wall',
    name: 'Мешки с песком',
    tag: 'Окоп',
    w: 70,
    h: 44,
    hp: 640,
    material: 'sandbag',
    penetrationCost: 4.4,
    energyMult: 0.28,
    color: '#8c7a5b',
    desc: 'Низкое фортификационное укрытие для стрельбы сидя, хорошо гасит осколки и пули.'
  },
  {
    id: 'gabion',
    name: 'Габион / Блокпост',
    tag: 'Фортифик.',
    w: 58,
    h: 88,
    hp: 1500,
    material: 'concrete',
    penetrationCost: 6.0,
    energyMult: 0.2,
    color: '#6b6456',
    desc: 'Сетчатый короб с камнями и грунтом. Выдерживает плотный огонь и близкие разрывы.'
  },
  {
    id: 'brick_wall',
    name: 'Кирпичная стена',
    tag: 'Застройка',
    w: 28,
    h: 114,
    hp: 820,
    material: 'concrete',
    penetrationCost: 4.8,
    energyMult: 0.28,
    color: '#7c3a2d',
    desc: 'Высокая стена для укрытия в полный рост, постепенно крошится от пуль и взрывов.'
  },
  {
    id: 'wood_fence',
    name: 'Деревянный забор',
    tag: 'Лёгкое',
    w: 16,
    h: 96,
    hp: 130,
    material: 'wood',
    penetrationCost: 1.0,
    energyMult: 0.68,
    color: '#6b4423',
    desc: 'Маскирует силуэт, но простреливается даже пистолетом и разлетается от осколков.'
  },
  {
    id: 'ammo_crate',
    name: 'Ящик с БК',
    tag: 'Детонация',
    w: 44,
    h: 32,
    hp: 85,
    material: 'ammo',
    penetrationCost: 1.3,
    energyMult: 0.55,
    color: '#3f4f2f',
    desc: 'При разрушении детонирует с мощным осколочным разлётом.'
  },
  {
    id: 'anti_drone_net',
    name: 'Антидроновая сетка',
    tag: 'ПВО-экран',
    w: 14,
    h: 118,
    hp: 150,
    material: 'net',
    penetrationCost: 0.05,
    energyMult: 0.98,
    color: '#38bdf8',
    desc: 'Пропускает пули без потери энергии, но перехватывает и запутывает FPV-дроны.'
  },
  {
    id: 'concrete_pillar',
    name: 'Несущая колонна',
    tag: 'Здание',
    w: 26,
    h: 144,
    hp: 780,
    material: 'concrete',
    penetrationCost: 5.2,
    energyMult: 0.24,
    color: '#64748b',
    desc: 'Опора здания. При разрушении взрывом крыша и верхние этажи обрушатся.'
  },
  {
    id: 'roof_slab',
    name: 'Плита перекрытия / Крыша',
    tag: 'Здание',
    w: 190,
    h: 22,
    hp: 950,
    material: 'concrete',
    penetrationCost: 5.8,
    energyMult: 0.2,
    color: '#475569',
    desc: 'Тяжёлая железобетонная крыша. Падает вниз при сносе стен, ломая всё под собой.'
  }
];

function buildBuilding(x, floorY, floors = 1, bays = 1) {
  const list = [];
  const bayWidth = 192;
  const startX = x - ((bays - 1) * bayWidth) * 0.5;
  let baseY = floorY;

  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const bx = startX + b * bayWidth;
      list.push({ tpl: 'concrete_pillar', x: bx - 78, y: baseY - 72 });
      list.push({ tpl: 'concrete_pillar', x: bx + 78, y: baseY - 72 });
      list.push({ tpl: 'glass_pane', x: bx - 52, y: baseY - 37 });
      if (f === 0 && b === 0) {
        list.push({ tpl: 'wood_crate', x: bx, y: baseY - 22 });
      } else if (f === 1 && b === bays - 1) {
        list.push({ tpl: 'ammo_crate', x: bx + 12, y: baseY - 16 });
      } else {
        list.push({ tpl: 'sandbag_wall', x: bx + 8, y: baseY - 22 });
      }
      list.push({ tpl: 'roof_slab', x: bx, y: baseY - 155 });
    }
    baseY -= 166;
  }
  // Rooftop sandbag parapet on multi-bay/tall buildings
  if (floors >= 2) {
    list.push({ tpl: 'sandbag_wall', x: startX - 30, y: baseY - 22 });
    if (bays >= 2) {
      list.push({ tpl: 'sandbag_wall', x: startX + bayWidth + 30, y: baseY - 22 });
    }
  }
  return list;
}

export const MAP_PRESETS = [
  {
    id: 'range',
    name: 'Полигон (3600px)',
    width: 3600,
    height: 1150,
    floorY: 1050,
    build(floorY) {
      return [
        { tpl: 'wood_crate', x: 1100, y: floorY - 22 },
        { tpl: 'concrete_block', x: 1550, y: floorY - 36 },
        { tpl: 'steel_shield', x: 1850, y: floorY - 38 },
        { tpl: 'fuel_barrel', x: 2150, y: floorY - 27 },
        { tpl: 'sandbag_wall', x: 2450, y: floorY - 22 },
      ];
    }
  },
  {
    id: 'trench',
    name: 'Окопы и укрепления (4000px)',
    width: 4000,
    height: 1150,
    floorY: 1050,
    build(floorY) {
      return [
        { tpl: 'gabion', x: 640, y: floorY - 44 },
        { tpl: 'sandbag_wall', x: 730, y: floorY - 22 },
        { tpl: 'anti_drone_net', x: 820, y: floorY - 59 },
        { tpl: 'ammo_crate', x: 640, y: floorY - 104 },
        { tpl: 'sandbag_wall', x: 1450, y: floorY - 22 },
        { tpl: 'wood_crate', x: 1750, y: floorY - 22 },
        { tpl: 'fuel_barrel', x: 1820, y: floorY - 27 },
        { tpl: 'sandbag_wall', x: 2150, y: floorY - 22 },
        { tpl: 'concrete_block', x: 2550, y: floorY - 36 },
        { tpl: 'anti_drone_net', x: 3150, y: floorY - 59 },
        { tpl: 'sandbag_wall', x: 3250, y: floorY - 22 },
        { tpl: 'gabion', x: 3340, y: floorY - 44 },
      ];
    }
  },
  {
    id: 'street',
    name: 'Город со зданиями (4400px)',
    width: 4400,
    height: 1200,
    floorY: 1100,
    build(floorY) {
      return [
        ...buildBuilding(650, floorY, 2, 1),
        { tpl: 'sandbag_wall', x: 1020, y: floorY - 22 },
        ...buildBuilding(1480, floorY, 1, 1),
        { tpl: 'fuel_barrel', x: 1780, y: floorY - 27 },
        ...buildBuilding(2220, floorY, 3, 2),
        { tpl: 'concrete_block', x: 2680, y: floorY - 36 },
        ...buildBuilding(3080, floorY, 2, 1),
        { tpl: 'ammo_crate', x: 3420, y: floorY - 16 },
        ...buildBuilding(3820, floorY, 1, 1),
      ];
    }
  },
  {
    id: 'warehouse',
    name: 'Промзона / Склад (4600px)',
    width: 4600,
    height: 1200,
    floorY: 1100,
    build(floorY) {
      return [
        ...buildBuilding(720, floorY, 1, 1),
        { tpl: 'steel_shield', x: 1120, y: floorY - 38 },
        { tpl: 'ammo_crate', x: 1440, y: floorY - 16 },
        { tpl: 'fuel_barrel', x: 1740, y: floorY - 27 },
        ...buildBuilding(2280, floorY, 3, 2),
        { tpl: 'fuel_barrel', x: 2740, y: floorY - 27 },
        { tpl: 'steel_shield', x: 3120, y: floorY - 38 },
        ...buildBuilding(3640, floorY, 2, 1),
        { tpl: 'anti_drone_net', x: 3980, y: floorY - 59 },
      ];
    }
  }
];

let nextPropId = 1;

export function createProp(templateId, x, y) {
  const tpl = PROP_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return null;
  return {
    id: nextPropId++,
    ...tpl,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    vrot: 0,
    maxHp: tpl.hp,
  };
}

export function getPropHalfExtents(prop) {
  const a = prop.angle || 0;
  const ca = Math.abs(Math.cos(a));
  const sa = Math.abs(Math.sin(a));
  return {
    hw: prop.w * 0.5 * ca + prop.h * 0.5 * sa,
    hh: prop.w * 0.5 * sa + prop.h * 0.5 * ca,
  };
}

export function stepProp(prop, dt, world) {
  prop.vy += 880 * dt;
  prop.x += prop.vx * dt;
  prop.y += prop.vy * dt;
  prop.angle = (prop.angle || 0) + (prop.vrot || 0) * dt;
  prop.vx *= 0.994;
  prop.vrot = (prop.vrot || 0) * 0.985;

  const { hw: halfW, hh: halfH } = getPropHalfExtents(prop);

  if (prop.y + halfH >= world.floorY) {
    const impactVy = prop.vy;
    prop.y = world.floorY - halfH;
    prop.vy = impactVy > 130 ? -impactVy * 0.16 : 0;
    prop.vx *= 0.78;
    // Friction + gravity torque tending to settle onto nearest flat 90-deg face
    const snap = Math.round(prop.angle / (Math.PI * 0.5)) * (Math.PI * 0.5);
    const diff = snap - prop.angle;
    prop.vrot += diff * 18 * dt;
    prop.vrot *= 0.84;
    if (Math.abs(diff) < 0.04 && Math.abs(prop.vrot) < 0.15) {
      prop.angle = snap;
      prop.vrot = 0;
    }
    if (impactVy > 340 && prop.material === 'glass') {
      prop.hp = 0;
    } else if (impactVy > 260 && (prop.material === 'concrete' || prop.material === 'wood')) {
      prop.hp -= (impactVy - 220) * 1.1;
      if (world.spawnDust) world.spawnDust(prop.x, world.floorY - 4, 4);
    }
  }
  if (prop.x - halfW < 15) {
    prop.x = 15 + halfW;
    prop.vx = Math.abs(prop.vx) * 0.3;
    prop.vrot += (prop.vy * 0.004);
  }
  if (prop.x + halfW > world.width - 15) {
    prop.x = world.width - 15 - halfW;
    prop.vx = -Math.abs(prop.vx) * 0.3;
    prop.vrot -= (prop.vy * 0.004);
  }

  prop._crushTimer = Math.max(0, (prop._crushTimer || 0) - dt);

  // Falling or thrown prop impact force & trauma calculation
  const impactSpeed = Math.hypot(prop.vx, prop.vy);
  if ((prop.vy > 140 || impactSpeed > 210) && prop._crushTimer <= 0 && prop.material !== 'net') {
    const matMult = prop.material === 'concrete' || prop.material === 'steel' ? 1.35
      : prop.material === 'sandbag' ? 1.1
      : prop.material === 'glass' ? 0.55
      : 0.85;
    const massFactor = Math.max(0.55, (prop.w * prop.h) / 1800) * matMult;
    const rawForce = impactSpeed * massFactor;

    for (const person of world.people) {
      for (const seg of person.segments) {
        if (seg.severed) continue;
        const a = person.pts[seg.a];
        const b = person.pts[seg.b];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        if (Math.abs(mx - prop.x) < halfW + 8 && Math.abs(my - prop.y) < halfH + 8) {
          const armorRes = resolveArmorHit(person, seg.id, 0.2, rawForce * 0.4, 0, world);
          const eff = armorRes.stoppedBy ? armorRes.remainingEnergy * 1.45 : rawForce;
          if (eff < 130) break;

          prop._crushTimer = 0.28;
          person.pain += Math.min(70, eff * 0.14);

          if (eff > 200) {
            if (seg.limb && !seg.fractured) {
              seg.fractured = true;
              if (world.audio?.boneCrack) world.audio.boneCrack();
            } else if (seg.id === 'chest' && !person.ribFracture) {
              person.ribFracture = true;
              if (world.audio?.boneCrack) world.audio.boneCrack();
            }
          }

          if (eff > 780 && seg.limb) {
            severSegment(person, seg.id, world);
            world.log(`#${person.id} [${seg.label}]: РАЗМОЗЖЕНИЕ/ОТРЫВ от "${prop.name}" (сила ${Math.round(eff)})!`);
          } else {
            const isTorsoOrHead = seg.id === 'chest' || seg.id === 'abdomen' || seg.id === 'head';
            const bleedType = eff > 420 && seg.limb ? 'arterial' : isTorsoOrHead ? 'internal' : 'venous';
            const bleedRateMl = Math.min(75, Math.max(14, Math.round(eff * 0.09)));
            createWound(person, {
              segId: seg.id,
              t: 0.5,
              title: `${eff > 360 ? 'Размозжение' : 'Тупая травма'} (${prop.name}, ${Math.round(eff)} Н)`,
              channelType: eff > 360 ? 'размозжение' : 'тупая травма',
              depthCm: +(Math.min(12, eff * 0.015)).toFixed(1),
              bleedType,
              bleedRateMl,
              vesselHit: bleedType === 'arterial' ? 'Раздавленная артерия' : bleedType === 'internal' ? 'Разрыв внутренних сосудов' : 'Гематома / вены',
              organHit: seg.id === 'chest' ? 'Ушиб лёгкого / рёбер' : seg.id === 'head' ? 'ЧМТ / сотрясение' : seg.id === 'abdomen' ? 'Внутреннее кровоизлияние' : null,
            });
            if (seg.id === 'chest' && eff > 310 && !person.pneumothorax) {
              person.pneumothorax = true;
              person.pneumoSeverity = 0.25;
              world.log(`#${person.id}: ПНЕВМОТОРАКС от удара "${prop.name}"!`);
            }
            if (seg.id === 'head' && eff > 260) {
              if (eff > 680) {
                person.brainDestroyed = true;
                person.consciousness = 'dead';
              } else if (person.consciousness === 'awake') {
                person.consciousness = 'unconscious';
              }
            }
            if (world.spawnBlood) world.spawnBlood(mx, my, bleedType === 'arterial' ? 10 : 5, bleedType === 'arterial');
            world.log(`#${person.id} [${seg.label}]: ${eff > 360 ? 'тяжёлое размозжение' : 'травма'} от "${prop.name}" (сила ${Math.round(eff)} Н).`);
          }
          prop.vy *= 0.45;
          prop.vx *= 0.65;
          break;
        }
      }
    }
  }
}

export function resolvePropCollisions(props, world) {
  for (const p of props) {
    p.onSupport = false;
    p._supMinX = Infinity;
    p._supMaxX = -Infinity;
  }

  // Sort bottom-up (largest y first) so ground supports stabilize upper floors cleanly
  const ordered = [...props].sort((a, b) => b.y - a.y);

  for (let iter = 0; iter < 4; iter++) {
    for (const p of ordered) {
      const ep = getPropHalfExtents(p);
      if (p.y + ep.hh >= world.floorY - 1) {
        p.y = world.floorY - ep.hh;
        if (p.vy > 0) p.vy = 0;
        p.vx *= 0.85;
        p.onSupport = true;
      }
    }

    for (let i = 0; i < ordered.length; i++) {
      const bottom = ordered[i];
      if (bottom.material === 'net') continue;
      const eb = getPropHalfExtents(bottom);

      for (let j = i + 1; j < ordered.length; j++) {
        const top = ordered[j];
        if (top.material === 'net') continue;
        const et = getPropHalfExtents(top);

        const dx = top.x - bottom.x;
        const dy = top.y - bottom.y;
        const ox = eb.hw + et.hw - Math.abs(dx);
        const oy = eb.hh + et.hh - Math.abs(dy);
        // Contact tolerance for registering multi-pillar support even after exact position snap
        if (ox > 2 && dy < 0 && Math.abs((top.y + et.hh) - (bottom.y - eb.hh)) <= 3.0) {
          top.onSupport = true;
          top._supMinX = Math.min(top._supMinX, bottom.x - eb.hw);
          top._supMaxX = Math.max(top._supMaxX, bottom.x + eb.hw);
        }
        if (ox > 0 && oy > 0) {
          if (ox < oy && Math.abs(dy) < (eb.hh + et.hh) * 0.7) {
            const sx = dx >= 0 ? 1 : -1;
            const bottomFixed = bottom.onSupport || bottom.y + eb.hh >= world.floorY - 2;
            if (bottomFixed) {
              top.x += sx * ox;
              top.vx = 0;
            } else {
              bottom.x -= sx * ox * 0.5;
              top.x += sx * ox * 0.5;
              const avgVx = (bottom.vx + top.vx) * 0.5;
              bottom.vx = avgVx;
              top.vx = avgVx;
            }
          } else if (dy <= 0) {
            // top is above bottom: rest top cleanly on bottom without sinking bottom
            if (top.vy > 230) {
              const dmg = (top.vy - 180) * 0.75;
              bottom.hp -= dmg;
              top.hp -= dmg * 0.5;
              if (world.spawnDust) world.spawnDust(top.x, bottom.y - eb.hh, 3);
            }
            top.y = bottom.y - eb.hh - et.hh;
            if (top.vy > 0) top.vy = 0;
            top.vx *= 0.85;
            top.onSupport = true;
            top._supMinX = Math.min(top._supMinX, bottom.x - eb.hw);
            top._supMaxX = Math.max(top._supMaxX, bottom.x + eb.hw);
          } else {
            bottom.y = top.y - et.hh - eb.hh;
            if (bottom.vy > 0) bottom.vy = 0;
            bottom.vx *= 0.85;
            bottom.onSupport = true;
            bottom._supMinX = Math.min(bottom._supMinX, top.x - et.hw);
            bottom._supMaxX = Math.max(bottom._supMaxX, top.x + et.hw);
          }
        }
      }
    }
  }

  // Realistic overhang tipping (only if center of mass is outside all supports below) + settling
  for (const p of props) {
    if (!p.onSupport) continue;
    const isOverhanging = p._supMinX < Infinity && (p.x < p._supMinX - 8 || p.x > p._supMaxX + 8);
    if (isOverhanging) {
      const overhangDir = p.x < p._supMinX ? -1 : 1;
      p.vrot = (p.vrot || 0) + overhangDir * 0.14;
    } else if (Math.abs(p.vrot || 0) < 1.8) {
      const snap = Math.round((p.angle || 0) / (Math.PI * 0.5)) * (Math.PI * 0.5);
      const diff = snap - (p.angle || 0);
      if (Math.abs(diff) < 0.38) {
        p.angle = (p.angle || 0) + diff * 0.3;
        p.vrot = (p.vrot || 0) * 0.5;
        if (Math.abs(diff) < 0.025) {
          p.angle = snap;
          p.vrot = 0;
        }
      }
    }
  }
}
