import Matter from 'matter-js';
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
  },
  {
    id: 'ew_jammer',
    name: 'Станция РЭБ (Купол 420px)',
    tag: 'ПВО-РЭБ',
    w: 38,
    h: 52,
    hp: 260,
    material: 'ew',
    ewRadius: 420,
    penetrationCost: 2.8,
    energyMult: 0.45,
    color: '#1e3a5f',
    desc: 'Подавляет связь FPV и «Ланцета» в радиусе 420px: дроны теряют управление и падают. На «Шахед» действует слабо.'
  },
  {
    id: 'pickup_truck',
    name: 'Пикап (Техника)',
    tag: 'Техника',
    w: 480,
    h: 185,
    hp: 1050,
    material: 'vehicle',
    vehicleType: 'pickup',
    penetrationCost: 2.4,
    energyMult: 0.42,
    color: '#3f4a3c',
    desc: 'Полноразмерный внедорожник: держит пистолет и мелкие осколки, при уничтожении взрывается.'
  },
  {
    id: 'mog_pickup',
    name: 'МОГ ПВО (Пикап с турелью)',
    tag: 'ПВО-МОГ',
    w: 480,
    h: 190,
    hp: 1100,
    material: 'vehicle',
    vehicleType: 'mog',
    penetrationCost: 2.6,
    energyMult: 0.4,
    color: '#354032',
    desc: 'Мобильная огневая группа ПВО: автоматическая турель 7.62/12.7 в кузове отслеживает и сбивает дроны.'
  },
  {
    id: 'btr80',
    name: 'БТР-80 (Бронетехника)',
    tag: 'Броня Кл. 5',
    w: 680,
    h: 245,
    hp: 3200,
    material: 'vehicle',
    vehicleType: 'btr',
    penetrationCost: 5.4,
    energyMult: 0.22,
    color: '#364134',
    desc: 'Полноразмерный БТР-80 (выше роста бойца): держит автоматы, пробивается .50 BMG / РПГ / FPV.'
  },
  {
    id: 'tank_t72',
    name: 'Танк Т-72Б3 (ДЗ + КАЗ)',
    tag: 'Танк Кл. 6',
    w: 740,
    h: 255,
    hp: 6500,
    material: 'vehicle',
    vehicleType: 'tank',
    eraBlocks: 6,
    penetrationCost: 9.0,
    energyMult: 0.12,
    color: '#2e382c',
    desc: 'Тяжёлый танк: 125-мм ОФС пушка, блоки динамической защиты (ДЗ) и КАЗ «Арена» против FPV/ПТУР.'
  },
  {
    id: 'zu23',
    name: 'Зенитка ЗУ-23-2 (ПВО)',
    tag: 'ПВО-ЗУ',
    w: 170,
    h: 108,
    hp: 1500,
    material: 'vehicle',
    vehicleType: 'zu23',
    penetrationCost: 3.8,
    energyMult: 0.35,
    color: '#3d4838',
    desc: 'Спаренная 23-мм зенитка: бьёт по дронам разрывными снарядами с воздушным подрывом.'
  },
  {
    id: 'mortar_82',
    name: 'Миномёт 82-мм (Позиция)',
    tag: 'Миномёт',
    w: 76,
    h: 72,
    hp: 480,
    material: 'artillery',
    penetrationCost: 2.5,
    energyMult: 0.45,
    color: '#334155',
    desc: 'Автономный миномётный расчёт: ведёт навесной огонь по врагам поверх крыш и укрытий.'
  },
  {
    id: 'ags17',
    name: 'АГС-17 «Пламя» (Автогранатомёт)',
    tag: 'АГС-17',
    w: 72,
    h: 58,
    hp: 420,
    material: 'artillery',
    penetrationCost: 2.4,
    energyMult: 0.45,
    color: '#364134',
    desc: 'Станковый 30-мм гранатомёт: засыпает врагов очередями по 3 гранаты ВОГ-17.'
  },
  {
    id: 'steel_beam',
    name: 'Стальная балка / Ферма',
    tag: 'Стройка',
    w: 192,
    h: 22,
    hp: 1450,
    material: 'steel',
    isStructural: true,
    penetrationCost: 6.2,
    energyMult: 0.25,
    color: '#475569',
    desc: 'Прочная несущая стальная балка для мостов, перекрытий и пролётов.'
  },
  {
    id: 'concrete_panel',
    name: 'Бетонная стена (Панель)',
    tag: 'Стройка',
    w: 32,
    h: 144,
    hp: 940,
    material: 'concrete',
    isStructural: true,
    penetrationCost: 5.5,
    energyMult: 0.22,
    color: '#5a626d',
    desc: 'Широкая несущая железобетонная панель для возведения зданий.'
  },
  {
    id: 'brick_pillar',
    name: 'Кирпичная опора',
    tag: 'Стройка',
    w: 30,
    h: 144,
    hp: 620,
    material: 'concrete',
    isStructural: true,
    penetrationCost: 4.2,
    energyMult: 0.32,
    color: '#7c3a2d',
    desc: 'Кирпичная колонна для зданий и арок, легче крошится от осколков и пуль.'
  },
  {
    id: 'roof_metal',
    name: 'Профнастил (Крыша)',
    tag: 'Стройка',
    w: 192,
    h: 22,
    hp: 340,
    material: 'steel',
    isStructural: true,
    penetrationCost: 2.2,
    energyMult: 0.55,
    color: '#334155',
    desc: 'Лёгкое металлическое перекрытие: легко срывается взрывной волной.'
  },
  {
    id: 'stair_ramp',
    name: 'Настил / Балка-пандус',
    tag: 'Стройка',
    w: 136,
    h: 16,
    hp: 410,
    material: 'wood',
    isStructural: true,
    penetrationCost: 1.8,
    energyMult: 0.5,
    color: '#784e2a',
    desc: 'Деревянный строительный настил для мостиков, переходов и баррикад (ИИ поднимается на этажи).'
  },
  {
    id: 'stamp_house2',
    name: 'Штамп: Дом 2 этажа',
    tag: 'Штамп',
    w: 220,
    h: 280,
    hp: 1000,
    material: 'concrete',
    isStamp: true,
    penetrationCost: 4.0,
    energyMult: 0.3,
    color: '#475569',
    desc: 'Готовый 2-этажный дом с окнами, лестницей и мешками на крыше (спавн одним кликом [E]).'
  },
  {
    id: 'stamp_bunker',
    name: 'Штамп: Бетонный ДОТ',
    tag: 'Штамп',
    w: 200,
    h: 145,
    hp: 1600,
    material: 'concrete',
    isStamp: true,
    penetrationCost: 5.0,
    energyMult: 0.25,
    color: '#334155',
    desc: 'Укреплённый бетонный ДОТ с амбразурой, мешками с песком и ящиком БК (спавн [E]).'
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

function buildAmmoHangar(x, floorY) {
  return [
    // Reinforced concrete ammo hangar (2 wide bays, stacked ammo crates, barrels, EW + net)
    { tpl: 'concrete_pillar', x: x - 178, y: floorY - 72 },
    { tpl: 'concrete_pillar', x: x, y: floorY - 72 },
    { tpl: 'concrete_pillar', x: x + 178, y: floorY - 72 },
    { tpl: 'roof_slab', x: x - 96, y: floorY - 155 },
    { tpl: 'roof_slab', x: x + 96, y: floorY - 155 },
    { tpl: 'ammo_crate', x: x - 110, y: floorY - 16 },
    { tpl: 'ammo_crate', x: x - 110, y: floorY - 48 },
    { tpl: 'ammo_crate', x: x - 55, y: floorY - 16 },
    { tpl: 'fuel_barrel', x: x + 65, y: floorY - 27 },
    { tpl: 'ammo_crate', x: x + 118, y: floorY - 16 },
    { tpl: 'ammo_crate', x: x + 118, y: floorY - 48 },
    { tpl: 'sandbag_wall', x: x - 96, y: floorY - 188 },
    { tpl: 'sandbag_wall', x: x + 96, y: floorY - 188 },
    { tpl: 'anti_drone_net', x: x - 215, y: floorY - 59 },
    { tpl: 'ew_jammer', x: x + 235, y: floorY - 26 },
  ];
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
        ...buildAmmoHangar(1360, floorY),
        ...buildBuilding(2280, floorY, 3, 2),
        { tpl: 'fuel_barrel', x: 2660, y: floorY - 27 },
        { tpl: 'btr80', x: 3060, y: floorY - 123 },
        { tpl: 'steel_shield', x: 3440, y: floorY - 38 },
        ...buildBuilding(3780, floorY, 2, 1),
        { tpl: 'anti_drone_net', x: 4060, y: floorY - 59 },
      ];
    }
  },
  {
    id: 'hangar',
    name: 'Ангар с боеприпасами (3800px)',
    width: 3800,
    height: 1200,
    floorY: 1100,
    build(floorY) {
      return [
        { tpl: 'mog_pickup', x: 740, y: floorY - 95 },
        { tpl: 'sandbag_wall', x: 1120, y: floorY - 22 },
        ...buildAmmoHangar(1860, floorY),
        { tpl: 'btr80', x: 2620, y: floorY - 123 },
        { tpl: 'concrete_block', x: 3040, y: floorY - 36 },
        { tpl: 'sandbag_wall', x: 3260, y: floorY - 22 },
      ];
    }
  },
  {
    id: 'mega_city',
    name: 'Мегаполис 5 этажей / Фронт (8000px)',
    width: 8000,
    height: 1650,
    floorY: 1550,
    build(floorY) {
      const list = [];
      // Left Blue sector: bunker, BTR-80, ZU-23 AA on solid ground, EW jammer
      list.push({ tpl: 'concrete_pillar', x: 1020, y: floorY - 72 });
      list.push({ tpl: 'concrete_pillar', x: 1172, y: floorY - 72 });
      list.push({ tpl: 'roof_slab', x: 1096, y: floorY - 155 });
      list.push({ tpl: 'sandbag_wall', x: 1096, y: floorY - 22 });
      list.push({ tpl: 'btr80', x: 1680, y: floorY - 123 });
      list.push({ tpl: 'zu23', x: 2260, y: floorY - 54 });
      list.push({ tpl: 'ew_jammer', x: 2620, y: floorY - 26 });

      // Massive 5-story, 3-bay building at center (x = 3900)
      const bayW = 196;
      const startX = 3900 - bayW;
      let baseY = floorY;
      for (let f = 0; f < 5; f++) {
        for (let b = 0; b < 3; b++) {
          const bx = startX + b * bayW;
          const pillarTpl = f >= 3 ? 'brick_pillar' : (b === 1 ? 'concrete_panel' : 'concrete_pillar');
          list.push({ tpl: pillarTpl, x: bx - 80, y: baseY - 72 });
          list.push({ tpl: pillarTpl, x: bx + 80, y: baseY - 72 });
          if (f < 4) list.push({ tpl: 'glass_pane', x: bx - 56, y: baseY - 37 });
          if (f === 0 && b === 1) list.push({ tpl: 'ammo_crate', x: bx + 18, y: baseY - 16 });
          else if (f === 2 && b === 0) list.push({ tpl: 'fuel_barrel', x: bx + 20, y: baseY - 27 });
          else if (f % 2 === 1) list.push({ tpl: 'sandbag_wall', x: bx + 18, y: baseY - 22 });
          else list.push({ tpl: 'wood_crate', x: bx + 18, y: baseY - 22 });
          const slabTpl = f === 4 ? 'roof_metal' : (f === 2 ? 'steel_beam' : 'roof_slab');
          list.push({ tpl: slabTpl, x: bx, y: baseY - 155 });
        }
        baseY -= 166;
      }
      // Light rooftop cover & side stair ramp
      list.push({ tpl: 'sandbag_wall', x: startX - 20, y: baseY - 22 });
      list.push({ tpl: 'ammo_crate', x: 3900, y: baseY - 16 });
      list.push({ tpl: 'sandbag_wall', x: startX + bayW * 2 + 20, y: baseY - 22 });
      list.push({ tpl: 'stair_ramp', x: startX - 180, y: floorY - 12 });

      // Right sector: Ammo Hangar, T-72B3 MBT, MOG pickup & 82mm mortar
      list.push(...buildAmmoHangar(5350, floorY));
      list.push({ tpl: 'tank_t72', x: 6280, y: floorY - 128 });
      list.push({ tpl: 'mog_pickup', x: 6960, y: floorY - 95 });
      list.push({ tpl: 'mortar_82', x: 7340, y: floorY - 36 });
      return list;
    }
  }
];

let nextPropId = 1;

function getPropDensity(material) {
  if (material === 'concrete' || material === 'steel') return 0.008;
  if (material === 'vehicle') return 0.006;
  if (material === 'sandbag' || material === 'ew') return 0.004;
  if (material === 'glass') return 0.0012;
  return 0.0018;
}

export function initMatterWorld(world) {
  const engine = Matter.Engine.create({
    positionIterations: 12,
    velocityIterations: 10,
    enableSleeping: true,
    gravity: { x: 0, y: 1.45, scale: 0.001 },
  });

  const floorH = 240;
  const floor = Matter.Bodies.rectangle(
    world.width * 0.5,
    world.floorY + floorH * 0.5,
    world.width + 600,
    floorH,
    { isStatic: true, friction: 0.95, restitution: 0.04, label: 'floor' }
  );
  const wallLeft = Matter.Bodies.rectangle(-25, world.height * 0.5, 80, world.height + 800, {
    isStatic: true, friction: 0.5, restitution: 0.1, label: 'wall'
  });
  const wallRight = Matter.Bodies.rectangle(world.width + 25, world.height * 0.5, 80, world.height + 800, {
    isStatic: true, friction: 0.5, restitution: 0.1, label: 'wall'
  });

  Matter.Composite.add(engine.world, [floor, wallLeft, wallRight]);
  world.matterEngine = engine;
  world.welds = [];
  world._matterBounds = { floor, wallLeft, wallRight };
  return engine;
}

export function weldBuildingProps(world) {
  if (!world.matterEngine || !world.props) return;
  if (!world.welds) world.welds = [];
  const structProps = world.props.filter(
    (p) => p.body && (p.isStructural || p.id === 'concrete_pillar' || p.id === 'roof_slab' || p.material === 'concrete' || p.material === 'steel' || p.material === 'brick')
  );
  for (let i = 0; i < structProps.length; i++) {
    for (let j = i + 1; j < structProps.length; j++) {
      const a = structProps[i];
      const b = structProps[j];
      if (a.material === 'net' || b.material === 'net') continue;
      // Only weld pillars/panels to horizontal slabs/beams that actually touch
      const aHoriz = a.w > a.h * 2;
      const bHoriz = b.w > b.h * 2;
      if (aHoriz === bHoriz) continue;
      const ox = (a.w + b.w) * 0.5 - Math.abs(a.x - b.x);
      const oy = (a.h + b.h) * 0.5 - Math.abs(a.y - b.y);
      if (ox > 4 && oy > -6 && oy < 18) {
        const leftX = Math.max(a.x - a.w * 0.5, b.x - b.w * 0.5);
        const rightX = Math.min(a.x + a.w * 0.5, b.x + b.w * 0.5);
        const midX = (leftX + rightX) * 0.5;
        const span = Math.min(10, Math.max(0, (rightX - leftX) * 0.3));
        const contactY = a.y < b.y ? (a.y + a.h * 0.5) : (b.y + b.h * 0.5);
        const xs = span >= 3 ? [midX - span, midX + span] : [midX];
        for (const cx of xs) {
          const c = Matter.Constraint.create({
            bodyA: a.body,
            bodyB: b.body,
            pointA: { x: cx - a.x, y: contactY - a.y },
            pointB: { x: cx - b.x, y: contactY - b.y },
            stiffness: 0.98,
            damping: 0.25,
            length: 0,
          });
          Matter.Composite.add(world.matterEngine.world, c);
          world.welds.push({
            constraint: c,
            propA: a,
            propB: b,
            breakForce: 28,
          });
        }
      }
    }
  }
  for (const p of world.props) {
    if (p.body && (p.isStructural || p.material === 'glass' || p.material === 'concrete' || p.material === 'brick' || p.material === 'wood' || p.material === 'sandbag' || p.material === 'barrel' || p.material === 'ammo')) {
      Matter.Sleeping.set(p.body, true);
    }
  }
}

export function breakWeldsInRadius(world, x, y, radius) {
  if (!world.welds || !world.matterEngine) return;
  for (let i = world.welds.length - 1; i >= 0; i--) {
    const w = world.welds[i];
    const wx = w.propA.x + w.constraint.pointA.x;
    const wy = w.propA.y + w.constraint.pointA.y;
    if (Math.hypot(wx - x, wy - y) < radius * 0.92) {
      Matter.Composite.remove(world.matterEngine.world, w.constraint);
      world.welds.splice(i, 1);
      if (world.spawnSparks) world.spawnSparks(wx, wy, 4);
    }
  }
}

export function createProp(templateId, x, y, world = null) {
  const tpl = PROP_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return null;

  const isNet = tpl.material === 'net';
  const body = Matter.Bodies.rectangle(x, y, tpl.w, tpl.h, {
    density: getPropDensity(tpl.material),
    friction: 0.85,
    frictionStatic: 1.0,
    slop: 0.005,
    frictionAir: 0.012,
    restitution: tpl.material === 'wood' || tpl.material === 'barrel' ? 0.12 : 0.03,
    isStatic: isNet,
    isSensor: isNet,
    collisionFilter: isNet ? { category: 0x0002, mask: 0x0000 } : { category: 0x0001, mask: 0x0001 },
  });

  const prop = {
    id: nextPropId++,
    ...tpl,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    vrot: 0,
    maxHp: tpl.hp,
    eraBlocks: tpl.eraBlocks || 0,
    maxEraBlocks: tpl.eraBlocks || 0,
    apsCd: 0,
    body,
    _prevVy: 0,
  };
  body.propRef = prop;

  if (world) {
    if (!world.matterEngine) initMatterWorld(world);
    Matter.Composite.add(world.matterEngine.world, body);
  }
  return prop;
}

export function spawnBuildingStamp(stampId, x, y, world) {
  const floorY = world?.floorY || 1000;
  const baseY = Math.min(floorY, Math.max(240, y + 60));
  let items = [];
  if (stampId === 'stamp_house2') {
    items = buildBuilding(x, baseY, 2, 1);
    items.push({ tpl: 'stair_ramp', x: x - 140, y: baseY - 12 });
  } else if (stampId === 'stamp_bunker') {
    items = [
      { tpl: 'concrete_pillar', x: x - 76, y: baseY - 72 },
      { tpl: 'concrete_pillar', x: x + 76, y: baseY - 72 },
      { tpl: 'roof_slab', x: x, y: baseY - 155 },
      { tpl: 'sandbag_wall', x: x - 35, y: baseY - 22 },
      { tpl: 'sandbag_wall', x: x + 35, y: baseY - 22 },
      { tpl: 'ammo_crate', x: x, y: baseY - 56 },
    ];
  }
  const created = [];
  for (const it of items) {
    const p = createProp(it.tpl, it.x, it.y, world);
    if (p) {
      world.props.push(p);
      created.push(p);
    }
  }
  if (created.length > 0) weldBuildingProps(world);
  return created;
}

export function removePropBody(prop, world) {
  if (world?.welds && world?.matterEngine) {
    for (let i = world.welds.length - 1; i >= 0; i--) {
      const w = world.welds[i];
      if (w.propA === prop || w.propB === prop) {
        Matter.Composite.remove(world.matterEngine.world, w.constraint);
        world.welds.splice(i, 1);
      }
    }
  }
  if (prop?.body && world?.matterEngine) {
    Matter.Composite.remove(world.matterEngine.world, prop.body);
  }
}

export function applyExplosionForceToProp(prop, blastX, blastY, radius, k) {
  if (!prop.body) return;
  Matter.Sleeping.set(prop.body, false);
  const dx = prop.x - blastX;
  const dy = prop.y - blastY;
  const d = Math.hypot(dx, dy) || 1;
  const massScale = Math.max(1, prop.body.mass * 0.15);
  const impulse = (k * 22) / massScale;
  const vx = (dx / d) * impulse;
  const vy = (dy / d) * impulse - (k * 6.2) / massScale;
  Matter.Body.setVelocity(prop.body, {
    x: prop.body.velocity.x + vx,
    y: prop.body.velocity.y + vy,
  });
  // Physical torque from offset blast vector
  const torqueArm = (dx * 0.0004 - dy * 0.0002) * k;
  Matter.Body.setAngularVelocity(
    prop.body,
    Math.max(-0.14, Math.min(0.14, prop.body.angularVelocity + torqueArm))
  );
}

export function dragPropTo(prop, targetX, targetY) {
  if (!prop?.body) return;
  Matter.Sleeping.set(prop.body, false);
  const dx = targetX - prop.body.position.x;
  const dy = targetY - prop.body.position.y;
  Matter.Body.setVelocity(prop.body, {
    x: Math.max(-22, Math.min(22, dx * 0.22)),
    y: Math.max(-22, Math.min(22, dy * 0.22)),
  });
  Matter.Body.setAngularVelocity(prop.body, prop.body.angularVelocity * 0.85);
}

export function wakePropBody(prop) {
  if (prop?.body) Matter.Sleeping.set(prop.body, false);
}

export function driveVehicle(prop, speedPxPerFrame) {
  if (!prop?.body) return;
  Matter.Sleeping.set(prop.body, false);
  Matter.Body.setVelocity(prop.body, {
    x: speedPxPerFrame,
    y: prop.body.velocity.y,
  });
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

export function stepPropsPhysics(world, dt) {
  if (!world.matterEngine) initMatterWorld(world);
  if (dt <= 0) return;

  // Ensure any props added without world are registered
  for (const p of world.props) {
    if (p.body && !Matter.Composite.get(world.matterEngine.world, p.body.id, 'body')) {
      Matter.Composite.add(world.matterEngine.world, p.body);
    }
  }

  // Run fixed substeps <= 16.67ms for rock-solid stacking
  const totalMs = Math.min(33.3, dt * 1000);
  const steps = totalMs > 17 ? 2 : 1;
  const stepMs = totalMs / steps;
  for (let s = 0; s < steps; s++) {
    Matter.Engine.update(world.matterEngine, stepMs);
  }

  // Break overstressed building welds when supports collapse
  if (world.welds) {
    for (let i = world.welds.length - 1; i >= 0; i--) {
      const w = world.welds[i];
      if (w.propA.hp <= 0 || w.propB.hp <= 0) {
        Matter.Composite.remove(world.matterEngine.world, w.constraint);
        world.welds.splice(i, 1);
        continue;
      }
      const c = w.constraint;
      const ax = w.propA.body.position.x + (c.pointA.x * Math.cos(w.propA.body.angle) - c.pointA.y * Math.sin(w.propA.body.angle));
      const ay = w.propA.body.position.y + (c.pointA.x * Math.sin(w.propA.body.angle) + c.pointA.y * Math.cos(w.propA.body.angle));
      const bx = w.propB.body.position.x + (c.pointB.x * Math.cos(w.propB.body.angle) - c.pointB.y * Math.sin(w.propB.body.angle));
      const by = w.propB.body.position.y + (c.pointB.x * Math.sin(w.propB.body.angle) + c.pointB.y * Math.cos(w.propB.body.angle));
      if (Math.hypot(bx - ax, by - ay) > w.breakForce) {
        Matter.Composite.remove(world.matterEngine.world, c);
        world.welds.splice(i, 1);
        if (world.spawnDust) world.spawnDust(ax, ay, 3);
      }
    }
  }

  for (const prop of world.props) {
    if (!prop.body || prop.body.isSleeping) continue;
    const prevVy = prop._prevVy || 0;
    prop.x = prop.body.position.x;
    prop.y = prop.body.position.y;
    prop.angle = prop.body.angle;
    prop.vx = prop.body.velocity.x * 60;
    prop.vy = prop.body.velocity.y * 60;
    prop.vrot = prop.body.angularVelocity * 60;

    // Sudden deceleration -> real impact damage & glass shatter
    const deltaVy = prevVy - prop.vy;
    if (deltaVy > 260) {
      if (prop.material === 'glass') {
        prop.hp = 0;
      } else if (prop.material === 'concrete' || prop.material === 'wood') {
        prop.hp -= (deltaVy - 220) * 0.85;
        if (world.spawnDust) world.spawnDust(prop.x, prop.y + prop.h * 0.4, 3);
      }
    }
    prop._prevVy = prop.vy;

    // Falling or thrown prop impact force & trauma calculation on people
    prop._crushTimer = Math.max(0, (prop._crushTimer || 0) - dt);
    const impactSpeed = Math.hypot(prop.vx, prop.vy);
    const { hw: halfW, hh: halfH } = getPropHalfExtents(prop);
    if ((prop.vy > 140 || impactSpeed > 210) && prop._crushTimer <= 0 && prop.material !== 'net') {
      const matMult = prop.material === 'concrete' || prop.material === 'steel' ? 1.35
        : prop.material === 'sandbag' ? 1.1
        : prop.material === 'glass' ? 0.55
        : 0.85;
      const massFactor = Math.max(0.55, (prop.w * prop.h) / 1800) * matMult;
      const rawForce = impactSpeed * massFactor;

      for (const person of world.people) {
        if (person.inVehicleId != null) continue;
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
            Matter.Body.setVelocity(prop.body, {
              x: prop.body.velocity.x * 0.65,
              y: prop.body.velocity.y * 0.45,
            });
            break;
          }
        }
      }
    }
  }
}
