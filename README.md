<div align="center">

# Bio-Ballistics

**2D Ballistics, Trauma, Destructible Buildings, UAV/FPV & Tactical Medicine (TCCC) Sandbox**

**Select Language / Выберите язык:**
[**English**](#english) · [**Русский**](#русский)

---

![Bio-Ballistics X-Ray & Combat](docs/screenshots/xray-combat.png)

</div>

---

<a name="english"></a>
## English

**Bio-Ballistics** is a custom-engine 2D physics sandbox built with vanilla JavaScript, HTML5 Canvas 2D, and synthesized/sampled WebAudio (zero runtime dependencies). It combines Verlet ragdoll physics, terminal ballistics, armor penetration & spalling, destructible multi-story buildings, autonomous/manual FPV & loitering drones, and a full TCCC / Red Cross physiological trauma simulator.

### Key Features

- **Verlet Ragdoll & Crushing Trauma:** Limb/rib/jaw/spine fractures, dismemberment under extreme kinetic energy (`.50 BMG`, 12ga point-blank, RPG, falling concrete slabs), shock, unconsciousness, and cardiac arrest. NPCs stand, walk, crouch, and fight on top of crates, sandbags, and multi-story building roofs.
- **Physiological Vital Signs & TCCC Medicine:** Real-time ECG waveform, BPM, blood pressure (`mmHg`), circulating blood volume (`5000 ml`), and `SpO2`. Treat wounds following TCCC priorities: CAT tourniquet (placed above the wound, with ischemia tracking), pressure bandage, occlusive chest seal + needle decompression for pneumothorax, splint, surgical tweezers for lodged fragments, IV blood transfusion, and adrenaline/defibrillator.
- **X-Ray `[X]` & Wound Inspection `[3]`:** Inspect fractures, beating heart, collapsing lung under pneumothorax, lodged bullets/shrapnel, and per-wound cards showing depth, vessel hit, and bleed type (capillary, venous, arterial, internal).
- **Autonomous & Manual UAVs / Drones:**
  - `FPV Kamikaze` (shaped-charge warhead)
  - `FPV Drop (VOG-17 ×2)`
  - `Heavy Hexacopter ("Baba-Yaga")` (3 heavy mortar drops)
  - `Lancet` (X-wing loitering munition)
  - `Shahed / Geran-2` (long-range delta-wing munition with barotrauma shockwave)
  - Supports **Manual** (cursor-guided, `Space` / `LMB` trigger) and **Autopilot** (patrols forward with line-of-sight camera scan cone, locks onto `Any` / `Red` / `Blue` targets, dives on detection). NPCs engage incoming drones with distance-scaled air-defense fire and can detonate drones mid-air.
- **Destructible Maps & Dynamic Buildings:** 4 large arenas (`3600px–4600px`) including 1-, 2-, and 3-story multi-bay buildings with concrete pillars, glass windows, sandbags, fuel barrels, ammo crates, and anti-drone nets. Destroying load-bearing pillars triggers progressive structural collapse with cracks, dust clouds, debris chunks, and impact-force crushing injuries.
- **Physical Weapons & Armor:** Spawnable physical firearms (`9×19`, `.357 Mag`, `.30-30`, `AK-74M`, `AR-15`, `Saiga-12K`, `PKM`, `12ga`, `.50 BMG`, `RPG-7`) with gravity, prop collisions, bolt/slide blowback animation, and `F` hold/aiming. Layered armor across clothing, head, torso, and limbs (`SSH-68`, `FAST Ops-Core`, `Altyn`, `ZSH-1-2M`, `Kevlar Cl.2`, `Steel Cl.4`, `6B45 Ratnik Cl.5`, `Ceramic Cl.5–6`, `Fort Redut Cl.6`).
- **Faction AI (No Friendly Fire):** Spawn Blue and Red squads with selectable weapons; teammates do not damage each other when firing together at enemies or drones.

### Screenshots

| Multi-Story Buildings & Roof Combat | Progressive Structural Collapse |
| :---: | :---: |
| ![2-Story Building Roof](docs/screenshots/building-roof.png) | ![Building Destruction](docs/screenshots/destruction.png) |

### Controls

| Key / Input | Action |
| :--- | :--- |
| **`E`** | Spawn selected entity (Dummy / Blue / Red / Prop / Gun / Drone) at cursor |
| **`F`** | Pick up / hover physical weapon in air (aim with mouse, `LMB` to fire) or drop |
| **`Q`** | Delete person, gun, drone, prop, or mine under cursor |
| **`LMB`** | Fire held weapon / Apply medicine / Inspect wound |
| **`RMB`** | Grab & drag ragdoll limbs, props, or physical guns (with throw inertia) |
| **`Space`** | Detonate or drop munition on active manual drone |
| **`Wheel` / `MMB` / `WASD`** | Zoom (`0.3x–4.0x`) and pan camera across the arena |
| **`1` / `2` / `3` / `4`** | Modes: Shoot / Grab / Inspect / Medicine |
| **`X` / `T` / `R` / `H`** | X-Ray / Slow-mo `0.25x` / Reset / TCCC Docs |

### Quick Start

```bash
npm install
npm run dev     # http://localhost:5174/
npm run build   # production bundle in dist/
```

### License

[MIT License](LICENSE) — free to use, modify, and distribute with attribution to `mavrodikomsd-eng`.

---

<a name="русский"></a>
## Русский

**Bio-Ballistics** — 2D-песочница на собственном движке (чистый JS, HTML5 Canvas 2D и WebAudio, без сторонних рантайм-зависимостей). Объединяет физику ragdoll (Verlet), баллистику с пробитием брони и рикошетами, разрушаемые многоэтажные здания, патрулирующих и ручных дронов (FPV / «Шахед» / «Ланцет») и симулятор тактической медицины по протоколу TCCC.

### Основные возможности

- **Физика тела и травматология:** переломы конечностей, рёбер и челюсти, отрыв при запредельной энергии (`.50 BMG`, `12к` в упор, РПГ, падение бетонной плиты), болевой шок, потеря сознания и остановка сердца. Персонажи умеют стоять, ходить и воевать на ящиках, мешках с песком и крышах многоэтажных зданий.
- **Живой монитор и медицина TCCC:** ЭКГ, пульс, давление, ОЦК (`5000 мл`) и сатурация `SpO2`. Жгут/турникет (с контролем места наложения и ишемией), бинт, окклюзионный пластырь + декомпрессионная игла при пневмотораксе, шина, пинцет для извлечения осколков, переливание крови, адреналин и дефибриллятор.
- **Рентген `[X]` и осмотр ран `[3]`:** скелет с переломами, бьющееся сердце, сдувающееся лёгкое, застрявшие пули/осколки и карточка каждой раны.
- **Дроны и БПЛА (Автопилот и Ручной режим):**
  - `FPV-дрон «Камикадзе»`
  - `FPV-сброс (ВОГ-17 ×2)`
  - `Тяжёлый гексакоптер («Баба-Яга»)` (3 тяжёлых сброса)
  - `Барражирующий «Ланцет»`
  - `БПЛА «Шахед» (Герань-2)` (дальний ударный БПЛА с баротравмой от ударной волны)
  - На **Автопилоте** дроны патрулируют карту со сканирующим конусом камеры вперёд-вниз, обнаруживают цели по прямой видимости (`Любые` / `Красные` / `Синие`) и переходят в пикирование. В **Ручном** режиме управляются курсором (`Пробел` / `ЛКМ` — сброс/подрыв). Бойцы ПВО отстреливаются от дронов с дистанционной точностью и могут подорвать БПЛА в воздухе.
- **Большие карты и разрушаемые здания:** 4 арены (`3600px–4600px`), включая 1-, 2- и 3-этажные здания из несущих колонн, стёкол, мешков с песком, ящиков БК, бочек с топливом и антидроновых сеток. При сносе опор взрывом здания рушатся с трещинами, облаками пыли, разлётом обломков и честным расчётом силы удара по людям.
- **Физическое оружие и броня:** стволы спавнятся как физические объекты с гравитацией, коллизиями, анимацией затвора и отдачей. Броня по зонам: `Горка`, `СШ-68`, `FAST Ops-Core`, `Алтын`, `ЗШ-1-2М`, `Кевлар (Кл. 2)`, `Сталь (Кл. 4)`, `6Б45 «Ратник» (Кл. 5)`, `Керамика (Кл. 5–6)`, `«Форт-Редут» (Кл. 6)` и кевларовые щитки для конечностей.
- **ИИ фракций без дружественного огня:** выбор оружия для Синих и Красных, пули пролетают сквозь сокомандников.

### Скриншоты

| Бой на крыше здания | Динамическое разрушение здания |
| :---: | :---: |
| ![Здание и крыша](docs/screenshots/building-roof.png) | ![Разрушение здания](docs/screenshots/destruction.png) |

### Управление

| Клавиша / Кнопка | Действие |
| :--- | :--- |
| **`E`** | Спавн выбранного объекта (Манекен / Синий / Красный / Укрытие / Ствол / Дрон) под курсором |
| **`F`** | Взять или отпустить физическое оружие (зависает в воздухе, наведение мышью, `ЛКМ` — огонь) |
| **`Q`** | Удалить персонажа, оружие, дрон, укрытие или мину под курсором |
| **`ЛКМ`** | Огонь из взятого оружия / Медицина / Осмотр раны |
| **`ПКМ`** | Схватить и перетащить манекена, укрытие или пушку (с инерцией броска) |
| **`Пробел`** | Подрыв или сброс боеприпаса у ручного дрона |
| **`Колёсико` / `СКМ` / `WASD`** | Зум (`0.3x–4.0x`) и панорамирование по карте |
| **`1` / `2` / `3` / `4`** | Режимы: Огонь / Тащить / Осмотр / Лечить |
| **`X` / `T` / `R` / `H`** | Рентген / Слоу-мо `0.25x` / Очистить / Справочник TCCC |

### Запуск и сборка

```bash
npm install
npm run dev     # http://localhost:5174/
npm run build   # сборка в dist/
```

### Лицензия

[MIT License](LICENSE) — можно свободно брать, изменять и использовать в своих проектах с указанием автора (`mavrodikomsd-eng`).
