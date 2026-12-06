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

**Bio-Ballistics** is a 2D physics sandbox built with a hybrid engine: **Matter.js** (rigid bodies, sleeping, destructible building weld constraints, vehicles) combined with a custom **Verlet ragdoll**, terminal ballistics, TCCC physiology simulator, HTML5 Canvas 2D renderer (with frustum culling), and procedural WebAudio spatial sound.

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
- **Destructible Maps, Welded Buildings & Construction Props:** 6 large arenas (`3600px–5000px`), including 1-, 2-, 3-, and **5-story (`mega_city`)** multi-bay buildings held together by breakable `Matter.Constraint` welds. Includes concrete pillars, brick pillars, steel beams, concrete panels, metal roofs, stair ramps, glass panes, sandbags, fuel barrels, ammo crates, and anti-drone nets. Blasts and structural overload snap welds and trigger progressive collapse with debris and crushing trauma.
- **Vehicles, Heavy Weapons & Air Defense:** Driveable/occupiable **BTR-80 APC** (`30mm` autocannon + coaxial MG) and **MOG Pickup** (`12.7mm` HMG), **ZU-23-2** twin-23mm flak AA turret, **82mm Mortar** (auto/manual high-arc shelling), **FGM-148 Javelin** top-attack ATGM, and **EW Jammer** dome that downs FPV drones.
- **Physical Weapons, Gear Presets & Smart AI:** Spawnable physical firearms (`9×19`, `.357 Mag`, `.30-30`, `AK-74M`, `AR-15`, `Saiga-12K`, `PKM`, `12ga`, `.50 BMG`, `RPG-7`, `Javelin`) with gravity, prop collisions, bolt/slide blowback animation, and `F` hold/aiming. Squad gear presets (`Basic`, `Assault`, `Juggernaut`) across clothing, head, torso, and limbs (`SSH-68`, `FAST Ops-Core`, `Altyn`, `ZSH-1-2M`, `Kevlar Cl.2`, `Steel Cl.4`, `6B45 Ratnik Cl.5`, `Ceramic Cl.5–6`, `Fort Redut Cl.6`). Smart AI shoots through glass, detonates enemy barrels, throws grenades, and picks up dropped weapons.
- **Scene Save / Load & Optimization:** Quick-save/load to `localStorage` or export/import `.json` scene files (`Shift+Click` on Save/Load). Includes Matter.js body sleeping, camera frustum culling, particle caps, and AABB ragdoll broadphase.

### Screenshots

| Multi-Story Buildings & Roof Combat | Progressive Structural Collapse |
| :---: | :---: |
| ![2-Story Building Roof](docs/screenshots/building-roof.png) | ![Building Destruction](docs/screenshots/destruction.png) |

### Controls

| Key / Input | Action |
| :--- | :--- |
| **`E`** | Spawn selected entity (Dummy / Blue / Red / Prop / Gun / Drone) at cursor |
| **`F`** | Pick up / hover physical weapon in air (`LMB` to fire), or enter/exit vehicle |
| **`A` / `D` / `G` / `J` / `L`** | Drive occupied vehicle (`A`/`D`), fire vehicle turret (`LMB`), throw grenade (`G`), launch Javelin (`J`), drop/mount (`L`) |
| **`Q`** | Delete person, gun, drone, prop, or mine under cursor |
| **`P`** | Pause / Resume physics simulation |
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

### Desktop `.exe` Build (Branch `tauri-desktop`)

The standalone Windows desktop wrapper (Tauri v2) lives on the `tauri-desktop` branch:

```bash
git checkout tauri-desktop
npm install
npm run tauri build -- --no-bundle   # builds src-tauri/target/release/app.exe
```

### License

[MIT License](LICENSE) — free to use, modify, and distribute with attribution to `mavrodikomsd-eng`.

---

<a name="русский"></a>
## Русский

**Bio-Ballistics** — 2D-песочница на гибридном движке: **Matter.js** (твёрдые тела, сон тел, разрушаемые сварные связи зданий, техника) в связке с собственным **Verlet-рэгдоллом**, баллистикой, симулятором физиологии TCCC, Canvas 2D рендером (с frustum culling) и пространственным WebAudio-звуком.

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
- **Большие карты, сварные здания и стройобъекты:** 6 арен (`3600px–5000px`), включая 1-, 2-, 3- и **5-этажное здание (`mega_city`)** на разрушаемых связях `Matter.Constraint`. В арсенале стройки: бетонные и кирпичные колонны, стальные балки, стеновые панели, металлочерепица, лестничные марши, стёкла, мешки с песком, ящики БК, бочки с топливом и антидроновые сети. При взрывах и перегрузке связи рвутся, вызывая цепное обрушение.
- **Техника, тяжёлое вооружение и ПВО:** управляемые **БТР-80** (`30 мм` автопушка + пулемёт) и **пикап МОГ** (`12.7 мм`), зенитка **ЗУ-23-2**, **82-мм миномёт** (авто/ручной навесной огонь), ПТРК **FGM-148 Javelin** (атака сверху) и **станция РЭБ** (глушит FPV-дроны в куполе).
- **Физическое оружие, экипировка и умный ИИ:** стволы спавнятся как физические объекты (`F` — взять/прицелиться). Пресеты экипировки (`Базовый`, `Штурмовик`, `Джаггернаут`). Боты умеют простреливать стёкла, подрывать вражеские бочки, кидать гранаты и подбирать оружие с пола.
- **Сохранение сцены и оптимизация:** кнопки **«Сохранить» / «Загрузить»** (`localStorage` и экспорт/импорт `.json` по `Shift+клик`), сон физических тел, frustum culling камеры и лимиты частиц.

### Скриншоты

| Бой на крыше здания | Динамическое разрушение здания |
| :---: | :---: |
| ![Здание и крыша](docs/screenshots/building-roof.png) | ![Разрушение здания](docs/screenshots/destruction.png) |

### Управление

| Клавиша / Кнопка | Действие |
| :--- | :--- |
| **`E`** | Спавн выбранного объекта (Манекен / Синий / Красный / Укрытие / Ствол / Дрон) под курсором |
| **`F`** | Взять/отпустить физическое оружие или сесть/выйти из техники |
| **`A` / `D` / `G` / `J` / `L`** | Езда в технике (`A`/`D`), стрельба из башни (`ЛКМ`), граната (`G`), пуск Javelin (`J`), бросить/снять (`L`) |
| **`Q`** | Удалить персонажа, оружие, дрон, укрытие или мину под курсором |
| **`P`** | Пауза / продолжить физическую симуляцию |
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

### Десктопная сборка `.exe` (ветка `tauri-desktop`)

Автономная сборка под Windows (Tauri v2) находится в отдельной ветке `tauri-desktop`:

```bash
git checkout tauri-desktop
npm install
npm run tauri build -- --no-bundle   # соберёт src-tauri/target/release/app.exe
```

### Лицензия

[MIT License](LICENSE) — можно свободно брать, изменять и использовать в своих проектах с указанием автора (`mavrodikomsd-eng`).
