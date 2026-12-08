export const MODS = [
  { id: 'suppressor', name: 'Глушитель', desc: 'Тише звук, чуть ниже отдача' },
  { id: 'optic', name: 'Коллиматор', desc: 'Точнее траектория, меньше разброс' },
  { id: 'ap_ammo', name: 'Бронебойные (БП)', desc: '+45% пробития брони, выше риск сквозного' },
];

export const WEAPONS = [
  {
    id: 'knife',
    name: 'Боевой нож',
    tag: 'Холодное',
    kind: 'melee',
    damageType: 'laceration',
    penetration: 1,
    energy: 35,
    bleedBias: 'arterial',
    dismember: 0,
    spread: 0,
    cooldownMs: 320,
    desc: 'Глубокие резаные и колотые раны, высокий шанс задеть сосуд.'
  },
  {
    id: 'bat',
    name: 'Бейсбольная бита',
    tag: 'Дробящее',
    kind: 'melee',
    damageType: 'blunt',
    penetration: 0,
    energy: 95,
    bleedBias: 'internal',
    dismember: 0,
    spread: 0,
    cooldownMs: 420,
    desc: 'Без внешних дыр: ломает кости, даёт внутреннее кровотечение и ушибы.'
  },
  {
    id: 'revolver357',
    name: 'Револьвер .357 Mag',
    tag: '.357',
    kind: 'firearm',
    caliber: '.357 Magnum',
    penetration: 2.3,
    energy: 115,
    pellets: 1,
    spread: 0.018,
    rpm: 180,
    magSize: 6,
    reloadSec: 1.8,
    dismember: 0.12,
    supportsMods: ['optic', 'ap_ammo'],
    desc: 'Мощный короткоствол: сильный импульс и тяжёлая раневая полость.'
  },
  {
    id: 'pistol9',
    name: 'Пистолет 9×19',
    tag: '9×19',
    kind: 'firearm',
    caliber: '9×19 Parabellum',
    penetration: 1.5,
    energy: 75,
    pellets: 1,
    spread: 0.025,
    rpm: 360,
    magSize: 17,
    reloadSec: 1.2,
    dismember: 0.04,
    supportsMods: ['suppressor', 'optic', 'ap_ammo'],
    desc: 'Базовый полуавтомат. Кевлар 2 класса обычно держит, но даёт ушиб.'
  },
  {
    id: 'lever3030',
    name: 'Рычажная .30-30 / Болтовка',
    tag: '.30-30',
    kind: 'firearm',
    caliber: '.30-30 Win',
    penetration: 4.1,
    energy: 210,
    pellets: 1,
    spread: 0.006,
    rpm: 75,
    magSize: 6,
    reloadSec: 1.9,
    dismember: 0.35,
    supportsMods: ['optic', 'ap_ammo'],
    desc: 'Ручная перезарядка. Пробивает лёгкую броню и легко ломает кости.'
  },
  {
    id: 'ak74',
    name: 'АК-74М (Автомат)',
    tag: '5.45×39',
    kind: 'firearm',
    caliber: '5.45×39',
    penetration: 3.6,
    energy: 165,
    pellets: 1,
    spread: 0.024,
    rpm: 650,
    magSize: 30,
    reloadSec: 1.5,
    auto: true,
    dismember: 0.22,
    supportsMods: ['suppressor', 'optic', 'ap_ammo'],
    desc: 'Автоматический огонь. Надёжно шьёт кевлар, с БП бьёт и 4 класс.'
  },
  {
    id: 'ar15',
    name: 'AR-15 (Карабин)',
    tag: '5.56×45',
    kind: 'firearm',
    caliber: '5.56×45 NATO',
    penetration: 3.85,
    energy: 175,
    pellets: 1,
    spread: 0.015,
    rpm: 480,
    magSize: 30,
    reloadSec: 1.4,
    auto: false,
    dismember: 0.24,
    supportsMods: ['suppressor', 'optic', 'ap_ammo'],
    desc: 'Высокая точность и настильность 5.56. Пробивает 3 класс, с БП берёт 4.'
  },
  {
    id: 'saiga12',
    name: 'Сайга-12К (Полуавто)',
    tag: '12 ga',
    kind: 'firearm',
    caliber: '12/70 Картечь',
    penetration: 1.45,
    energy: 64,
    pellets: 8,
    spread: 0.105,
    rpm: 240,
    magSize: 8,
    reloadSec: 1.7,
    dismember: 0.85,
    supportsMods: ['suppressor', 'optic'],
    desc: 'Полуавтоматический дробовик на базе АК с коробчатым магазином.'
  },
  {
    id: 'pkm',
    name: 'Пулемёт 7.62×54R',
    tag: '7.62×54R',
    kind: 'firearm',
    caliber: '7.62×54R',
    penetration: 5.2,
    energy: 270,
    pellets: 1,
    spread: 0.032,
    rpm: 650,
    magSize: 100,
    reloadSec: 2.8,
    auto: true,
    dismember: 0.55,
    supportsMods: ['optic', 'ap_ammo'],
    desc: 'Высокая энергия и пробитие, разрывает незащищённые узлы очередью.'
  },
  {
    id: 'shotgun12',
    name: 'Дробовик 12к (Картечь)',
    tag: '12 ga',
    kind: 'firearm',
    caliber: '12/70 00-Buck',
    penetration: 1.4,
    energy: 65,
    pellets: 8,
    spread: 0.11,
    rpm: 85,
    magSize: 8,
    reloadSec: 1.8,
    dismember: 0.85,
    supportsMods: ['optic'],
    desc: '8 картечин за выстрел. В упор сносит голову/конечность без брони.'
  },
  {
    id: 'barrett50',
    name: 'Антиматериальная .50 BMG',
    tag: '.50 BMG',
    kind: 'firearm',
    caliber: '12.7×99',
    penetration: 7.5,
    energy: 620,
    pellets: 1,
    spread: 0.002,
    rpm: 40,
    magSize: 10,
    reloadSec: 2.4,
    dismember: 1.0,
    supportsMods: ['optic', 'ap_ammo'],
    desc: 'Прошивает любую броню и разрывает кости/голову с одного попадания.'
  },
  {
    id: 'grenade',
    name: 'Осколочная граната Ф-1',
    tag: 'Взрыв',
    kind: 'throwable',
    cooldownMs: 700,
    desc: 'Взрывная волна + веер стальных осколков во все стороны.'
  },
  {
    id: 'molotov',
    name: 'Коктейль Молотова',
    tag: 'Огонь',
    kind: 'molotov',
    cooldownMs: 700,
    desc: 'Разбивается при ударе, разливая огонь по полу и поджигая цели.'
  },
  {
    id: 'smoke_grenade',
    name: 'Дымовая граната (РДГ-2)',
    tag: 'Дым',
    kind: 'smoke',
    cooldownMs: 750,
    desc: 'Создаёт плотную дымовую завесу: слепит вражеский ИИ и БПЛА.'
  },
  {
    id: 'rpg',
    name: 'Реактивный гранатомёт (РПГ)',
    tag: 'РПГ',
    kind: 'launcher',
    cooldownMs: 900,
    desc: 'Кумулятивно-осколочная граната: сносит укрытия, броню и тела.'
  },
  {
    id: 'rpg_thermobaric',
    name: 'Шмель / РПГ (Термобар)',
    tag: 'Термобар',
    kind: 'launcher',
    thermobaric: true,
    cooldownMs: 1100,
    desc: 'Объёмно-детонирующий боеприпас: огромная волна огня и баротравма даже за укрытием.'
  },
  {
    id: 'javelin',
    name: 'ПТУР «Джавелин» (Top-Attack)',
    tag: 'ПТУР',
    kind: 'launcher',
    isJavelin: true,
    cooldownMs: 1300,
    desc: 'Уходит «горкой» вверх и бьёт вертикально сверху в крышу БТР, техники или укрытий.'
  },
  {
    id: 'pzrk_igla',
    name: 'ПЗРК «Игла» (ПВО)',
    tag: 'ПЗРК',
    kind: 'launcher',
    isManpads: true,
    cooldownMs: 1200,
    desc: 'Самонаводящаяся ракета «земля-воздух» с ИК-ГСН: сбивает вертолёт Ми-24 и БПЛА.'
  },
  {
    id: 'mortar_strike',
    name: 'Миномёт 82-мм (Навесной огонь)',
    tag: 'Миномёт',
    kind: 'mortar',
    cooldownMs: 950,
    desc: 'Наведите курсор в любую точку (даже за 3-этажным зданием) — мина прилетит по высокой навесной дуге.'
  },
  {
    id: 'antidrone_gun',
    name: 'Антидрон-ружьё (РЭБ)',
    tag: 'РЭБ-луч',
    kind: 'ew_gun',
    cooldownMs: 120,
    desc: 'Направленный луч подавления (480px): глушит FPV, «Бабу-Ягу» и «Ланцет», роняя их на землю.'
  },
  {
    id: 'tripwire',
    name: 'Мина-растяжка (МОН / ПМН)',
    tag: 'Мина',
    kind: 'mine',
    cooldownMs: 500,
    desc: 'Ставится на пол. Срабатывает, когда персонаж наступает или задевает.'
  },
  {
    id: 'fpv_kamikaze',
    name: 'FPV-дрон «Камикадзе»',
    tag: 'БПЛА FPV',
    kind: 'drone',
    droneType: 'fpv_kamikaze',
    cooldownMs: 650,
    desc: 'Быстрый маневренный FPV-дрон с кумулятивно-осколочным зарядом. Можно вести вручную или в автопилоте.'
  },
  {
    id: 'fpv_fiber',
    name: 'FPV-дрон (Оптоволокно)',
    tag: 'БПЛА Нить',
    kind: 'drone',
    droneType: 'fpv_fiber',
    cooldownMs: 700,
    desc: 'Дрон на оптоволоконном кабеле: полный иммунитет к РЭБ-станциям и антидрон-ружьям.'
  },
  {
    id: 'fpv_vog',
    name: 'FPV-сброс (ВОГ-17 ×2)',
    tag: 'БПЛА Сброс',
    kind: 'drone',
    droneType: 'fpv_vog',
    cooldownMs: 750,
    desc: 'Дрон-бомбардир с двумя гранатами ВОГ-17: сбрасывает сверху (ЛКМ / Пробел или автопилот).'
  },
  {
    id: 'heavy_hex',
    name: 'Тяжёлый гексакоптер («Баба-Яга»)',
    tag: 'БПЛА Тяж.',
    kind: 'drone',
    droneType: 'heavy_hex',
    cooldownMs: 900,
    desc: 'Крупный бронированный дрон, несёт 3 тяжёлых миномётных снаряда, сбрасывает серией.'
  },
  {
    id: 'cluster_hex',
    name: 'Гексакоптер (Кассетный сброс)',
    tag: 'БПЛА Кассета',
    kind: 'drone',
    droneType: 'cluster_hex',
    cooldownMs: 950,
    desc: 'Сбрасывает кассетный контейнер, раскрывающийся в воздухе на 6 осколочных суббоеприпасов.'
  },
  {
    id: 'lancet',
    name: 'Барражирующий «Ланцет»',
    tag: 'БПЛА X-wing',
    kind: 'drone',
    droneType: 'lancet',
    cooldownMs: 800,
    desc: 'Скоростной Х-образный ударный дрон: пикирует сверху под углом и прошивает укрытия.'
  },
  {
    id: 'shahed',
    name: 'БПЛА «Шахед» (Герань-2)',
    tag: 'БПЛА Дальний',
    kind: 'drone',
    droneType: 'shahed',
    cooldownMs: 1100,
    desc: 'Тяжёлый треугольный беспилотник: заходит с края карты, несёт мощную фугасную БЧ с баротравмой.'
  },
  {
    id: 'geran5',
    name: 'БПЛА «Герань-5» (Реактивный)',
    tag: 'БПЛА Реакт.',
    kind: 'drone',
    droneType: 'geran5',
    cooldownMs: 1300,
    desc: 'Сверхбыстрый турбореактивный ударный БПЛА: высокая скорость, иммунитет к РЭБ и мощнейшая БЧ.'
  }
];

export const ARMOR_ITEMS = [
  {
    id: 'hoodie',
    name: 'Плотная куртка + джинсы',
    slot: 'clothing',
    tag: 'Одежда',
    classLevel: 0.4,
    material: 'fabric',
    maxDurability: 40,
    bluntTransfer: 0.9,
    ricochet: 0,
    covers: ['chest', 'abdomen', 'upperArmL', 'upperArmR', 'thighL', 'thighR'],
    color: '#334155',
    desc: 'Почти не держит пули, пропитывается кровью, чуть гасит мелкие осколки.'
  },
  {
    id: 'gorka',
    name: 'Костюм «Горка» (Тактический)',
    slot: 'clothing',
    tag: 'Одежда+',
    classLevel: 0.75,
    material: 'fabric',
    maxDurability: 65,
    bluntTransfer: 0.82,
    ricochet: 0,
    covers: ['chest', 'abdomen', 'upperArmL', 'forearmL', 'upperArmR', 'forearmR', 'thighL', 'shinL', 'thighR', 'shinR'],
    color: '#4c5236',
    desc: 'Плотная армейская ткань: лучше прикрывает руки/ноги от мелких вторичных осколков.'
  },
  {
    id: 'ssh68',
    name: 'Каска СШ-68 (Сталь)',
    slot: 'head',
    tag: 'Кл. 1–2',
    classLevel: 1.8,
    material: 'steel',
    maxDurability: 90,
    bluntTransfer: 0.55,
    ricochet: 0.35,
    covers: ['head'],
    color: '#4d5d46',
    desc: 'Держит пистолет и осколки под углом, возможен рикошет.'
  },
  {
    id: 'fast_ops',
    name: 'Шлем FAST Ops-Core',
    slot: 'head',
    tag: 'Кл. 3',
    classLevel: 2.9,
    material: 'kevlar',
    maxDurability: 115,
    bluntTransfer: 0.45,
    ricochet: 0.28,
    covers: ['head'],
    color: '#3f3f36',
    desc: 'Лёгкий современный арамидный шлем: держит пистолет-пулемёт и осколки FPV.'
  },
  {
    id: 'altyn',
    name: 'Шлем «Алтын» + забрало',
    slot: 'head',
    tag: 'Кл. 3–4',
    classLevel: 3.6,
    material: 'titanium',
    maxDurability: 140,
    bluntTransfer: 0.38,
    ricochet: 0.48,
    covers: ['head'],
    color: '#3f4742',
    desc: 'Титановый купол + бронестекло: высокий шанс рикошета и защита лица.'
  },
  {
    id: 'zsh12',
    name: 'Штурмовой шлем ЗШ-1-2М',
    slot: 'head',
    tag: 'Кл. 4+',
    classLevel: 4.2,
    material: 'steel',
    maxDurability: 165,
    bluntTransfer: 0.32,
    ricochet: 0.44,
    covers: ['head'],
    color: '#2c332d',
    desc: 'Тяжёлый штурмовой шлем с забралом: выдерживает промежуточные калибры под углом.'
  },
  {
    id: 'kevlar2',
    name: 'Бронежилет Кевлар (Кл. 2)',
    slot: 'torso',
    tag: 'Кл. 2',
    classLevel: 2.2,
    material: 'kevlar',
    maxDurability: 100,
    bluntTransfer: 0.6,
    ricochet: 0.05,
    covers: ['chest', 'abdomen'],
    color: '#27303f',
    desc: 'Останавливает 9×19 и дробь, но даёт сильную заброневую тупую травму.'
  },
  {
    id: 'steel4',
    name: 'Плитник Сталь (Кл. 4)',
    slot: 'torso',
    tag: 'Кл. 4',
    classLevel: 4.2,
    material: 'steel',
    maxDurability: 180,
    bluntTransfer: 0.4,
    ricochet: 0.25,
    covers: ['chest', 'abdomen'],
    color: '#42474e',
    desc: 'Живучая стальная плита, но при непробитии может давать осколочный рикошет.'
  },
  {
    id: 'ratnik_6b45',
    name: 'Бронежилет 6Б45 «Ратник»',
    slot: 'torso',
    tag: 'Кл. 5',
    classLevel: 5.1,
    material: 'ceramic',
    maxDurability: 155,
    bluntTransfer: 0.25,
    ricochet: 0.12,
    covers: ['chest', 'abdomen'],
    color: '#3f4a34',
    desc: 'Композитно-керамический общевойсковой жилет 5А класса с противоосколочным экраном.'
  },
  {
    id: 'ceramic6',
    name: 'Плитник Керамика (Кл. 5–6)',
    slot: 'torso',
    tag: 'Кл. 5–6',
    classLevel: 5.8,
    material: 'ceramic',
    maxDurability: 110,
    bluntTransfer: 0.2,
    ricochet: 0.08,
    covers: ['chest', 'abdomen'],
    color: '#2d372d',
    desc: 'Останавливает даже тяжёлые 7.62 БП, но быстро крошится от серии попаданий.'
  },
  {
    id: 'juggernaut',
    name: 'Штурмовой «Форт-Редут» (Кл. 6)',
    slot: 'torso',
    tag: 'Кл. 6 + Плечи',
    classLevel: 6.4,
    material: 'steel',
    maxDurability: 260,
    bluntTransfer: 0.28,
    ricochet: 0.22,
    covers: ['chest', 'abdomen', 'upperArmL', 'upperArmR'],
    color: '#1f2937',
    desc: 'Тяжёлый штурмовой комплект с защитой плеч: держит почти всё, кроме .50 BMG и РПГ.'
  },
  {
    id: 'limb_pads',
    name: 'Кевларовые щитки рук и ног',
    slot: 'limbs',
    tag: 'Конечности',
    classLevel: 2.3,
    material: 'kevlar',
    maxDurability: 115,
    bluntTransfer: 0.48,
    ricochet: 0.06,
    covers: ['upperArmL', 'forearmL', 'upperArmR', 'forearmR', 'thighL', 'shinL', 'thighR', 'shinR'],
    color: '#2f3e46',
    desc: 'Защита конечностей от осколков дронов, гранат и пистолетных пуль.'
  }
];

export const GEAR_PRESETS = [
  { id: 'default', name: 'Экип: Базовый', clothing: 'hoodie', head: 'ssh68', torsoBlue: 'kevlar2', torsoRed: 'steel4', limbs: null, armorNeutral: false },
  { id: 'civilian', name: 'Экип: Без брони', clothing: 'hoodie', head: null, torso: null, limbs: null, armorNeutral: false },
  { id: 'light', name: 'Экип: Разведка (Кл. 3)', clothing: 'gorka', head: 'fast_ops', torso: 'kevlar2', limbs: null, armorNeutral: true },
  { id: 'assault', name: 'Экип: Штурм (Ратник Кл. 5)', clothing: 'gorka', head: 'zsh12', torso: 'ratnik_6b45', limbs: 'limb_pads', armorNeutral: true },
  { id: 'juggernaut', name: 'Экип: Топ (Форт Кл. 6)', clothing: 'gorka', head: 'zsh12', torso: 'juggernaut', limbs: 'limb_pads', armorNeutral: true },
];

export const MED_ITEMS = [
  {
    id: 'tourniquet',
    name: 'Жгут / Турникет (CAT)',
    tag: 'Артерия',
    desc: 'Останавливает артериальное кровотечение на конечности. По канону TCCC накладывается ВЫШЕ раны.'
  },
  {
    id: 'bandage',
    name: 'Давящий бинт / Гемостатик',
    tag: 'Кровь',
    desc: 'Останавливает капиллярное и венозное кровотечение, тампонирует раны. Осколок желательно сперва вытащить.'
  },
  {
    id: 'chest_seal',
    name: 'Окклюзионный пластырь + Игла',
    tag: 'Грудь',
    desc: 'Лечит открытый и напряжённый пневмоторакс грудной клетки, восстанавливает дыхание.'
  },
  {
    id: 'splint',
    name: 'Шина (Иммобилизация)',
    tag: 'Кость',
    desc: 'Фиксирует перелом конечности, убирает болевой шок при движении.'
  },
  {
    id: 'tweezers',
    name: 'Хирургический пинцет',
    tag: 'Пуля',
    desc: 'Извлекает застрявшую в ране пулю или осколок.'
  },
  {
    id: 'iv_blood',
    name: 'Переливание крови / Раствор',
    tag: '+1000 мл',
    desc: 'Восполняет объём циркулирующей крови (ОЦК), поднимает давление и помогает при внутреннем кровотечении.'
  },
  {
    id: 'adrenaline',
    name: 'Адреналин + Дефибриллятор',
    tag: 'Реаним.',
    desc: 'Поднимает пульс при шоке и запускает сердце при остановке (если ОЦК не ниже критического).'
  }
];

export const DOCS_SECTIONS = [
  {
    id: 'protocol',
    title: '1. Протокол TCCC / Красный Крест',
    html: `
      <h3>Протокол MARCH (приоритеты спасения)</h3>
      <p>В современной тактической медицине (TCCC) и стандартах Красного Креста помощь оказывается строго от самой быстрой угрозы жизни к менее срочной:</p>
      <ul>
        <li><code>M — Massive Hemorrhage</code> (Массивное кровотечение): первым делом останавливается <b>артериальное</b> кровотечение на конечности с помощью турникета/жгута или тугой тампонады. От артерии человек теряет критический объём крови за 60–90 секунд.</li>
        <li><code>A / R — Airway & Respiration</code> (Дыхание и грудь): при проникающем ранении груди воздух засасывается в плевральную полость — развивается <b>пневмоторакс</b>. Накладывается окклюзионный пластырь и проводится декомпрессия иглой.</li>
        <li><code>C — Circulation</code> (Кровообращение): останавливаются венозные/капиллярные раны давящим бинтом, при большой потере крови ставится <b>переливание (IV)</b>.</li>
        <li><code>H — Head / Hypothermia / Fractures</code>: фиксируются переломы (<b>шина</b>), при остановке сердца применяется адреналин и дефибрилляция.</li>
      </ul>
    `
  },
  {
    id: 'bleeding',
    title: '2. 4 вида кровотечений',
    html: `
      <h3>Как отличать и чем останавливать</h3>
      <ul>
        <li><b>Капиллярное:</b> кровь сочится медленно по всей поверхности раны. Часто тромбируется и останавливается само или обычным бинтом.</li>
        <li><b>Венозное:</b> тёмно-вишнёвая кровь течёт ровным плотным потоком. Останавливается давящей повязкой (бинтом / гемостатиком).</li>
        <li><b>Артериальное:</b> ярко-алая кровь <b>бьёт пульсирующей струёй в такт пульсу</b>. Обычный бинт не удерживает давление — на конечностях нужен <b>жгут/турникет выше раны</b> (ближе к сердцу). ВНИМАНИЕ: жгут нельзя держать бесконечно (в симуляции через ~90 секунд начинается ишемия ткани).</li>
        <li><b>Внутреннее:</b> снаружи раны может не быть (удар битой, заброневая травма от плиты). Кровь уходит в грудную или брюшную полость, давление резко падает, кожа бледнеет. Лечится восполнением ОЦК (переливанием) и стабилизацией.</li>
      </ul>
    `
  },
  {
    id: 'injuries',
    title: '3. Пневмоторакс, переломы и пули',
    html: `
      <h3>Органы и особые состояния</h3>
      <ul>
        <li><b>Пневмоторакс:</b> при пробитии грудной клетки лёгкое сдувается (видно на рентгене <code>[X]</code>), сатурация <code>SpO2</code> падает ниже 85%, пульс растёт, затем наступает гипоксия и остановка сердца. Лечится <b>окклюзионным пластырем + декомпрессионной иглой</b> по груди.</li>
        <li><b>Перелом кости:</b> конечность теряет жёсткость, подворачивается и вызывает болевой шок. Фиксируется <b>шиной</b>.</li>
        <li><b>Застрявшая пуля / осколок:</b> на рентгене виден металлический фрагмент внутри тела. Пинцетом можно аккуратно извлечь его перед окончательной перевязкой.</li>
        <li><b>Разрыв / деструкция узла:</b> при запредельной кинетической энергии (<code>.50 BMG</code>, картечь 12к в упор, РПГ) кость и ткани не выдерживают и узел отрывается/разрушается мгновенно.</li>
      </ul>
    `
  },
  {
    id: 'armor',
    title: '4. Броня, рикошеты и заброневая травма',
    html: `
      <h3>Как работают материалы</h3>
      <ul>
        <li><b>Одежда:</b> почти не тормозит пули, но рвётся и снижает урон от мелких вторичных осколков.</li>
        <li><b>Кевлар (мягкая броня):</b> останавливает пистолет и дробь, но прогибается внутрь — передаёт сильную <b>заброневую тупую травму</b> (трещины рёбер и внутреннее кровотечение).</li>
        <li><b>Сталь:</b> выдерживает много попаданий без сильной потери прочности, но при ударе под углом даёт рикошеты (иногда вторичные брызги).</li>
        <li><b>Керамика:</b> держит даже тяжёлые бронебойные пули с минимальной заброневой травмой, но при каждом попадании плита крошится и быстро теряет прочность.</li>
      </ul>
    `
  },
  {
    id: 'ai',
    title: '5. ИИ, техника, здания и управление',
    html: `
      <h3>Поведение ИИ и разрушения</h3>
      <ul>
        <li><b>Самопомощь:</b> раненый персонаж в сознании сам пытается выжить — достаёт турникет, бинт или пластырь. В тяжёлом шоке бот может ошибиться с приоритетом.</li>
        <li><b>Бой ИИ и техника:</b> спавни <b>Синих</b> и <b>Красных</b> с пресетом экипировки (Базовый / Штурмовик / Джаггернаут). Боты простреливают стёкла, подрывают вражеские бочки, кидают гранаты и подбирают оружие.</li>
        <li><b>Техника и ПВО:</b> <code>БТР-80</code> и <code>Пикап МОГ</code> (<code>F</code> — сесть/выйти, <code>A/D</code> — ехать, <code>ЛКМ</code> — огонь), <code>ЗУ-23-2</code>, <code>82-мм миномёт</code>, <code>FGM-148 Javelin</code> и <code>станция РЭБ</code>.</li>
        <li><b>Здания и сохранение:</b> строительные блоки свариваются связями (<code>Matter.Constraint</code>) и рушатся при подрыве опор. Кнопки <b>Сохранить / Загрузить</b> (и <code>Shift+клик</code> для <code>.json</code>) сохраняют сцену.</li>
        <li><b>Горячие клавиши:</b> <code>1–4</code> (режимы), <code>E</code> (спавн), <code>F</code> (взять ствол / сесть в технику), <code>Q</code> (удалить), <code>P</code> (пауза), <code>X</code> (рентген), <code>T</code> (слоу-мо), <code>G</code> (граната), <code>H</code> (справочник).</li>
      </ul>
    `
  }
];
