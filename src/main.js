import { WEAPONS, MODS, ARMOR_ITEMS, GEAR_PRESETS, MED_ITEMS, DOCS_SECTIONS } from './data.js';
import { PROP_TEMPLATES, MAP_PRESETS, initMatterWorld, createProp, spawnBuildingStamp, weldBuildingProps, breakWeldsInRadius, removePropBody, applyExplosionForceToProp, dragPropTo, wakePropBody, driveVehicle, stepPropsPhysics, getPropHalfExtents } from './props.js';
import { createPerson, stepRagdoll, pointToSegmentDist } from './physics.js';
import { stepPhysiology, applyMedicine, stepSelfAidAI, stepCombatAI, stepMedicAI } from './physiology.js';
import { applyBallisticImpact, applyMeleeHit, findHitSegment } from './ballistics.js';
import { renderWorld, renderECG } from './renderer.js';
import { SoundEngine } from './audio.js';
import { initYandexSDK, maybeShowInterstitial } from './ysdk.js';
import { createDrone, stepDrones, hitDronesWithProjectile, dropDroneMunition, detonateDrone, getHighestObstacleTopAhead } from './drones.js';

const canvas = document.getElementById('sim-canvas');
const ctx = canvas.getContext('2d');
const ecgCanvas = document.getElementById('ecg-canvas');

const world = {
  width: 2400,
  height: 900,
  floorY: 820,
  viewWidth: 900,
  viewHeight: 600,
  mapPresetId: 'range',
  xrayMode: false,
  thermalMode: false,
  nightMode: false,
  blueOrder: 'free', // 'free' | 'assault' | 'hold' | 'mount'
  slowMo: false,
  paused: false,
  aiCombat: true,
  aiSelfAid: true,
  waveMode: false,
  waveNumber: 0,
  waveTimer: 0,
  smokes: [],
  helicopters: [],
  scorchMarks: [],
  ewBeam: { active: false, x: 0, y: 0, angle: 0 },
  mode: 'shoot', // 'shoot' | 'grab' | 'inspect' | 'med'
  activeWeaponId: 'ak74',
  activeMedId: 'tourniquet',
  activeMods: new Set(),
  droneControl: 'autopilot', // 'autopilot' | 'manual'
  droneTargetFaction: 'any', // 'any' | 'red' | 'blue'
  droneDemolishBuildings: false,
  npcWeaponBlue: 'ak74',
  npcWeaponRed: 'ak74',
  npcGearPreset: 'default',
  drones: [],
  guns: [],
  heldGunId: null,
  dragGun: null,
  keys: new Set(),
  people: [],
  selectedPersonId: null,
  selectedWoundId: null,
  projectiles: [],
  grenades: [],
  mines: [],
  bloodParticles: [],
  puddles: [],
  sparks: [],
  debris: [],
  dust: [],
  casings: [],
  mags: [],
  props: [],
  fires: [],
  flashes: [],
  mouse: { x: 450, y: 300, down: false, rightDown: false, middleDown: false, inside: false },
  mouseWorld: { x: 450, y: 300 },
  prevMouseWorld: { x: 450, y: 300 },
  mouseVel: { vx: 0, vy: 0 },
  camera: { x: 0, y: 0, zoom: 1 },
  cameraShake: 0,
  aimOrigin: { x: 70, y: 360 },
  spawnSelection: { kind: 'person', faction: 'neutral', label: 'Манекен' },
  dragProp: null,
  playerAmmo: {},
  playerReloadTimer: 0,
  dragState: null, // { person, key }
  fireTimer: 0,
  audio: new SoundEngine(),
  logs: [],
  spawnMag(x, y) {
    if (this.mags.length >= 40) this.mags.shift();
    this.mags.push({
      x, y,
      vx: (Math.random() - 0.5) * 60,
      vy: -60 - Math.random() * 50,
      rot: Math.random() * 2,
      vrot: (Math.random() - 0.5) * 10,
      life: 8.0,
    });
  },
  spawnFire(x, count = 3) {
    for (let i = 0; i < count; i++) {
      this.fires.push({
        x: x + (Math.random() - 0.5) * 65,
        r: 12 + Math.random() * 14,
        life: 7 + Math.random() * 4,
      });
    }
  },
  log(msg) {
    const t = new Date().toLocaleTimeString('ru-RU', { hour12: false });
    this.logs.unshift(`[${t}] ${msg}`);
    if (this.logs.length > 40) this.logs.pop();
    renderEventLog();
  },
  spawnBlood(x, y, count = 5, arterial = false) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = arterial ? 90 + Math.random() * 190 : 30 + Math.random() * 90;
      this.bloodParticles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (arterial ? 40 : 10),
        r: arterial ? 2.4 : 2,
        arterial,
        life: 3.5,
      });
    }
  },
  spawnSparks(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= 160) this.sparks.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 180;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 2.5,
        color: '#fde047',
        life: 0.35 + Math.random() * 0.2,
      });
    }
  },
  spawnGibs(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= 160) this.sparks.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 240;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        size: 4 + Math.random() * 3,
        color: i % 3 === 0 ? '#e2e8f0' : '#991b1b',
        life: 0.9 + Math.random() * 0.5,
      });
    }
  },
  spawnDust(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      if (this.dust.length >= 90) this.dust.shift();
      const life = 1.1 + Math.random() * 1.1;
      this.dust.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 55,
        vy: -18 - Math.random() * 38,
        r: 14 + Math.random() * 22,
        life,
        maxLife: life,
      });
    }
  },
  spawnDebris(prp) {
    const count = prp.material === 'glass' ? 14 : Math.min(18, Math.max(8, Math.round((prp.w + prp.h) / 14)));
    for (let i = 0; i < count; i++) {
      if (this.debris.length >= 140) this.debris.shift();
      const ang = -Math.PI + Math.random() * Math.PI;
      const spd = 80 + Math.random() * 240;
      this.debris.push({
        x: prp.x + (Math.random() - 0.5) * prp.w * 0.7,
        y: prp.y + (Math.random() - 0.5) * prp.h * 0.7,
        vx: Math.cos(ang) * spd + (prp.vx || 0) * 0.4,
        vy: Math.sin(ang) * spd - 60,
        w: prp.material === 'glass' ? 4 + Math.random() * 5 : 6 + Math.random() * 11,
        h: prp.material === 'glass' ? 3 + Math.random() * 4 : 5 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        color: prp.material === 'glass' ? 'rgba(186, 230, 253, 0.75)' : prp.color,
        life: 4.5 + Math.random() * 2.5,
      });
    }
  },
  onHardImpact(person, ptKey, impactVy) {
    if (impactVy > 18) {
      const seg = person.segments.find((s) => s.a === ptKey || s.b === ptKey);
      if (seg && !seg.fractured) {
        seg.fractured = true;
        this.audio.boneCrack();
        this.log(`#${person.id}: перелом "${seg.label}" от падения/удара об пол.`);
      }
    }
  },
  fireProjectileFrom(x, y, angle, weaponId, shooterId = null) {
    const w = WEAPONS.find((item) => item.id === weaponId);
    if (!w || w.kind !== 'firearm') return;

    const hasSup = shooterId === null && this.activeMods.has('suppressor') && w.supportsMods?.includes('suppressor');
    const hasOptic = shooterId === null && this.activeMods.has('optic') && w.supportsMods?.includes('optic');
    const hasAP = shooterId === null && this.activeMods.has('ap_ammo') && w.supportsMods?.includes('ap_ammo');

    const shooter = shooterId ? this.people.find((p) => p.id === shooterId) : null;
    const shooterFaction = shooter ? shooter.faction : null;

    this.audio.shot(w.id, hasSup);
    if (shooterId === null) {
      const hg = this.guns.find((g) => g.id === this.heldGunId);
      if (hg) {
        hg.recoil = Math.min(16, w.energy * 0.045);
        hg.boltOffset = 1.0;
        hg.muzzleFlash = hasSup ? 0.02 : 0.055;
      }
      if (w.id !== 'revolver357') {
        if (this.casings.length >= 80) this.casings.shift();
        this.casings.push({
          x, y,
          vx: -Math.cos(angle) * (60 + Math.random() * 50) + (Math.random() - 0.5) * 40,
          vy: -130 - Math.random() * 90,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 18,
          red: w.id === 'shotgun12' || w.id === 'saiga12',
          life: 6.0,
        });
      }
    }
    const spread = w.spread * (hasOptic ? 0.35 : 1);
    const pellets = w.pellets || 1;
    for (let i = 0; i < pellets; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const spd = w.energy >= 150 ? 4800 : 3400;
      this.projectiles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        penetration: w.penetration * (hasAP ? 1.45 : 1),
        energy: w.energy * (hasAP ? 1.1 : 1),
        dismember: w.dismember || 0,
        label: w.caliber + (hasAP ? ' БП' : ''),
        shooterId,
        shooterFaction,
        isShrapnel: false,
        life: 1.5,
      });
    }
  }
};

function centerCameraOnArena() {
  const z = 0.78;
  world.camera.zoom = z;
  world.camera.x = world.viewWidth * 0.5 - (world.width * 0.5) * z;
  world.camera.y = world.viewHeight - 40 - world.floorY * z;
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = Math.max(300, Math.floor(rect.width));
  canvas.height = Math.max(300, Math.floor(rect.height));
  world.viewWidth = canvas.width;
  world.viewHeight = canvas.height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
centerCameraOnArena();
let nextGunId = 1;
function spawnPhysicalGun(weaponId, x, y) {
  const w = WEAPONS.find((item) => item.id === weaponId);
  if (!w) return null;
  const g = {
    id: nextGunId++,
    weaponId,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    vrot: 0,
    ammo: w.magSize || 0,
    reloadTimer: 0,
    recoil: 0,
    boltOffset: 0,
    muzzleFlash: 0,
    auto: !!w.auto,
  };
  world.guns.push(g);
  return g;
}

world.aimOrigin = { x: Math.round(world.width * 0.44), y: world.floorY - 125 };

function loadMapPreset(presetId) {
  const preset = MAP_PRESETS.find((m) => m.id === presetId) || MAP_PRESETS[0];
  world.mapPresetId = preset.id;
  world.width = preset.width;
  world.height = preset.height;
  world.floorY = preset.floorY;
  world.props = [];
  initMatterWorld(world);
  for (const item of preset.build(world.floorY)) {
    const p = createProp(item.tpl, item.x, item.y, world);
    if (p) world.props.push(p);
  }
  weldBuildingProps(world);
  world.aimOrigin = { x: Math.round(world.width * 0.44), y: world.floorY - 125 };
  centerCameraOnArena();
  world.log(`Загружена карта: ${preset.name}`);
}

function spawnDummy(faction = 'neutral', x = null) {
  const px = x ?? Math.max(120, Math.min(world.width - 120, world.width * 0.5 + (Math.random() - 0.5) * 380));
  const p = createPerson(px, world.floorY, faction);
  const wId = faction === 'blue' ? world.npcWeaponBlue : faction === 'red' ? world.npcWeaponRed : 'ak74';
  p.weaponId = wId;
  p.aiAmmo = WEAPONS.find((w) => w.id === wId)?.magSize || 30;

  const preset = GEAR_PRESETS.find((g) => g.id === world.npcGearPreset) || GEAR_PRESETS[0];
  const equipSlot = (slot, armorId) => {
    if (!armorId) return;
    const item = ARMOR_ITEMS.find((a) => a.id === armorId);
    if (item) p.equipment[slot] = { ...item, durability: item.maxDurability };
  };
  equipSlot('clothing', preset.clothing || 'hoodie');
  if (faction !== 'neutral' || preset.armorNeutral) {
    equipSlot('head', preset.head);
    const torsoId = preset.torso ?? (faction === 'blue' ? preset.torsoBlue : preset.torsoRed);
    equipSlot('torso', torsoId);
    equipSlot('limbs', preset.limbs);
  }
  world.people.push(p);
  world.selectedPersonId = p.id;
  world.log(`Спавн персонажа #${p.id} (${faction}).`);
  refreshArmorUI();
  return p;
}

function explodeAt(x, y, radius = 145, shrapnelCount = 26, thermobaric = false) {
  const power = thermobaric ? 1.55 : Math.max(0.55, radius / 155);
  world.audio.explosion(power);
  world.cameraShake = Math.min(26, (world.cameraShake || 0) + radius * (thermobaric ? 0.1 : 0.065));
  const flashLife = thermobaric ? 0.55 : 0.42;
  world.flashes.push({ x, y, r: radius, life: flashLife, maxLife: flashLife, thermobaric });
  world.spawnSparks(x, y, Math.round(28 * power));
  world.spawnDust(x, y, Math.round(14 * power));
  // Dark smoke & ember plume rising from detonation
  for (let s = 0; s < Math.round(10 * power); s++) {
    if (world.dust.length >= 90) world.dust.shift();
    const life = 1.4 + Math.random() * 1.3;
    world.dust.push({
      x: x + (Math.random() - 0.5) * radius * 0.45,
      y: y + (Math.random() - 0.5) * radius * 0.25,
      vx: (Math.random() - 0.5) * 90,
      vy: -45 - Math.random() * 85,
      r: 18 + Math.random() * 26,
      dark: true,
      life,
      maxLife: life,
    });
  }
  if (y > world.floorY - 110 && world.scorchMarks.length < 45) {
    world.scorchMarks.push({ x, rx: Math.min(85, radius * 0.36) });
  }
  if (thermobaric) {
    world.spawnFire(x, 6);
  }

  // Blast wave impulse on people
  for (const person of world.people) {
    for (const key of Object.keys(person.pts)) {
      const pt = person.pts[key];
      const dx = pt.x - x;
      const dy = pt.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const force = (1 - d / radius) * (thermobaric ? 44 : 30);
        pt.ox -= (dx / d) * force;
        pt.oy -= (dy / d) * force - 4;
      }
    }
    if (thermobaric) {
      const cd = Math.hypot(person.pts.chest.x - x, person.pts.chest.y - y);
      if (cd < radius) {
        const k = 1 - cd / radius;
        person.pain += 55 * k;
        person.suppression = 1;
        if (k > 0.3) person.burningTimer = Math.max(person.burningTimer || 0, 5.5);
        if (k > 0.28 && !person.ribFracture) person.ribFracture = true;
        if (k > 0.35 && !person.pneumothorax) {
          person.pneumothorax = true;
          person.pneumoSeverity = 0.3;
          world.log(`#${person.id}: термобарическая баротравма — ПНЕВМОТОРАКС!`);
        }
        if (k > 0.45 && person.consciousness === 'awake') person.consciousness = 'unconscious';
      }
    }
  }

  // Blast wave impulse & damage on props
  breakWeldsInRadius(world, x, y, radius * 1.15);
  for (const prp of world.props) {
    const dx = prp.x - x;
    const dy = prp.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const k = 1 - d / radius;
      applyExplosionForceToProp(prp, x, y, radius, k);
      let dmg = k * (radius >= 200 ? 820 : 540);
      if (prp.eraBlocks > 0 && dmg > 120) {
        prp.eraBlocks--;
        dmg *= 0.25;
        world.spawnSparks(prp.x, prp.y - 30, 14);
        world.audio.eraTrigger();
        world.log(`ДЗ «Контакт-5» танка сработала (осталось блоков: ${prp.eraBlocks})!`);
      }
      prp.hp -= dmg;
    }
  }

  // Radial shrapnel (more fragments + ~25% heavy high-energy chunks)
  const totalShrapnel = Math.round(shrapnelCount * 1.4);
  for (let i = 0; i < totalShrapnel; i++) {
    const a = (i / totalShrapnel) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
    const isHeavy = Math.random() < 0.25;
    const spd = (isHeavy ? 950 : 760) + Math.random() * 520;
    world.projectiles.push({
      x, y: y - 4,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      penetration: isHeavy ? 3.5 : 2.2,
      energy: isHeavy ? 230 + Math.random() * 110 : 120,
      dismember: isHeavy ? 0.65 : 0.28,
      label: isHeavy ? 'Крупный осколок' : 'Осколок',
      shooterId: null,
      isShrapnel: true,
      life: isHeavy ? 0.62 : 0.48,
    });
  }
}

// Initial test subject & starter gun on floor
spawnDummy('neutral', Math.floor(world.width * 0.55));
spawnPhysicalGun('ak74', Math.floor(world.width * 0.46), world.floorY - 24);

// --- UI Rendering ---
function renderWeaponsUI() {
  const modsBar = document.getElementById('mods-bar');
  modsBar.innerHTML = MODS.map((m) => `
    <button class="mod-chip ${world.activeMods.has(m.id) ? 'active' : ''}" data-mod="${m.id}" title="${m.desc}">
      ${m.name}
    </button>
  `).join('');

  modsBar.querySelectorAll('.mod-chip').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.mod;
      if (world.activeMods.has(id)) world.activeMods.delete(id);
      else world.activeMods.add(id);
      renderWeaponsUI();
      updateHud();
    };
  });

  const list = document.getElementById('weapon-list');
  list.innerHTML = WEAPONS.map((w) => `
    <div class="item-card ${world.activeWeaponId === w.id ? 'active' : ''}" data-weapon="${w.id}">
      <div class="item-row">
        <span class="item-name">${w.name}</span>
        <span class="item-tag">${w.tag}</span>
      </div>
      <div class="item-desc">${w.desc}</div>
    </div>
  `).join('');

  list.querySelectorAll('.item-card').forEach((card) => {
    card.onclick = () => {
      const wId = card.dataset.weapon;
      const w = WEAPONS.find((item) => item.id === wId);
      world.activeWeaponId = wId;
      if (w?.kind === 'drone') {
        world.spawnSelection = { kind: 'drone', droneType: w.droneType, label: w.name };
        world.log(`Выбран БПЛА для спавна [E]: ${w.name}`);
      } else if (w?.kind === 'firearm' || w?.kind === 'launcher' || w?.kind === 'ew_gun') {
        world.spawnSelection = { kind: 'gun', weaponId: w.id, label: w.name };
        world.log(`Выбрано оружие для спавна [E]: ${w.name} (взять — [F])`);
      }
      setMode('shoot');
      renderWeaponsUI();
      updateHud();
    };
  });
}

function refreshArmorUI() {
  const person = world.people.find((p) => p.id === world.selectedPersonId);
  document.getElementById('armor-target-name').textContent = person ? `#${person.id}` : 'Не выбран';
  const list = document.getElementById('armor-list');
  list.innerHTML = ARMOR_ITEMS.map((item) => {
    const equipped = person && person.equipment[item.slot]?.id === item.id;
    return `
      <div class="item-card ${equipped ? 'equipped' : ''}" data-armor="${item.id}">
        <div class="item-row">
          <span class="item-name">${item.name}</span>
          <span class="item-tag">${item.tag}</span>
        </div>
        <div class="item-desc">${item.desc}</div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.item-card').forEach((card) => {
    card.onclick = () => {
      if (!person) return;
      const item = ARMOR_ITEMS.find((a) => a.id === card.dataset.armor);
      if (person.equipment[item.slot]?.id === item.id) {
        person.equipment[item.slot] = null;
        world.log(`#${person.id}: снято "${item.name}".`);
      } else {
        person.equipment[item.slot] = { ...item, durability: item.maxDurability };
        world.log(`#${person.id}: надето "${item.name}".`);
      }
      refreshArmorUI();
    };
  });
}

function renderPropsUI() {
  const list = document.getElementById('prop-list');
  if (!list) return;
  list.innerHTML = PROP_TEMPLATES.map((pr) => {
    const isSel = world.spawnSelection.kind === 'prop' && world.spawnSelection.templateId === pr.id;
    return `
      <div class="item-card ${isSel ? 'active' : ''}" data-prop="${pr.id}">
        <div class="item-row">
          <span class="item-name">${pr.name}</span>
          <span class="item-tag">${pr.tag}</span>
        </div>
        <div class="item-desc">${pr.desc}</div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.item-card').forEach((card) => {
    card.onclick = () => {
      const tpl = PROP_TEMPLATES.find((t) => t.id === card.dataset.prop);
      if (!tpl) return;
      world.spawnSelection = { kind: 'prop', templateId: tpl.id, label: tpl.name };
      renderPropsUI();
      updateHud();
      world.log(`Выбран объект для спавна [E]: ${tpl.name}`);
    };
  });
}

function renderMedUI() {
  const list = document.getElementById('med-list');
  list.innerHTML = MED_ITEMS.map((m) => `
    <div class="item-card ${world.activeMedId === m.id ? 'active' : ''}" data-med="${m.id}">
      <div class="item-row">
        <span class="item-name">${m.name}</span>
        <span class="item-tag">${m.tag}</span>
      </div>
      <div class="item-desc">${m.desc}</div>
    </div>
  `).join('');

  list.querySelectorAll('.item-card').forEach((card) => {
    card.onclick = () => {
      world.activeMedId = card.dataset.med;
      setMode('med');
      renderMedUI();
      updateHud();
    };
  });
}

function setMode(mode) {
  world.mode = mode;
  document.querySelectorAll('#mode-buttons .dock-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  updateHud();
}

function updateHud() {
  const label = document.getElementById('hud-active');
  const heldGun = world.guns.find((g) => g.id === world.heldGunId);
  if (world.mode === 'shoot') {
    if (heldGun) {
      const w = WEAPONS.find((i) => i.id === heldGun.weaponId);
      if (w && w.magSize) {
        const ammoStr = heldGun.reloadTimer > 0 ? 'Перезарядка...' : `${heldGun.ammo} / ${w.magSize}`;
        label.textContent = `В руках [F]: ${w.name} · Патроны: ${ammoStr}`;
      } else {
        label.textContent = `В руках [F]: ${w ? w.name : '—'}`;
      }
    } else {
      const w = WEAPONS.find((i) => i.id === world.activeWeaponId);
      label.textContent = `Инструмент: ${w ? w.name : '—'} (наведи на пушку и нажми [F], чтобы взять)`;
    }
  } else if (world.mode === 'med') {
    const m = MED_ITEMS.find((i) => i.id === world.activeMedId);
    label.textContent = `Медицина: ${m ? m.name : '—'} (клик по нужной зоне тела)`;
  } else if (world.mode === 'inspect') {
    label.textContent = `Осмотр: кликните по телу или ране в списке справа`;
  } else {
    label.textContent = `Перемещение: тащите части тела мышкой`;
  }
  const hintEl = document.getElementById('hud-hint');
  if (hintEl) {
    hintEl.textContent = `Спавн [E]: ${world.spawnSelection.label} · Взять оружие [F] · Удалить [Q] · ПКМ — тащить`;
  }
}

function renderEventLog() {
  const el = document.getElementById('event-log');
  el.innerHTML = world.logs.slice(0, 18).map((l) => `<div>${l}</div>`).join('');
}

function showWoundDetail(wound, person) {
  const box = document.getElementById('wound-detail-card');
  if (!wound || !person) {
    box.classList.add('hidden');
    return;
  }
  const seg = person.segments.find((s) => s.id === wound.segId);
  const bleedNames = {
    capillary: 'Капиллярное (само сворачивается)',
    venous: 'Венозное (нужен бинт)',
    arterial: 'Артериальное (пульсирует! Нужен жгут выше раны)',
    internal: 'Внутреннее (скрытое, нужно переливание/стабилизация)',
    none: 'Нет кровотечения',
  };
  box.classList.remove('hidden');
  box.innerHTML = `
    <div><b>Рана #${wound.id}: ${wound.title}</b></div>
    <div>Зона: <b>${seg ? seg.label : wound.segId}</b> · Канал: ${wound.channelType} (${wound.depthCm} см)</div>
    <div>Кровотечение: <b>${bleedNames[wound.bleedType] || wound.bleedType}</b></div>
    <div>Сосуд: ${wound.vesselHit}</div>
    ${wound.organHit ? `<div>Орган: <b>${wound.organHit}</b></div>` : ''}
    ${wound.hasForeignBody ? `<div style="color:#fbbf24">Внутри инородное тело: <b>${wound.foreignLabel}</b> (достать пинцетом!)</div>` : ''}
    <div>Статус: ${wound.treated ? '<span style="color:#22c55e">Обработано</span>' : '<span style="color:#ef4444">Активно</span>'}</div>
  `;
}

function updateMonitor() {
  const p = world.people.find((item) => item.id === world.selectedPersonId);
  if (!p) return;

  document.getElementById('subject-label').textContent = `Персонаж #${p.id}`;
  document.getElementById('subject-ai-state').textContent = p.aiState;

  const pill = document.getElementById('life-status');
  pill.className = 'status-pill ' + p.consciousness;
  const statusMap = {
    alive: 'СОЗНАНИЕ',
    shock: 'ШОК',
    unconscious: 'БЕЗ СОЗНАНИЯ',
    dead: 'ОСТАНОВКА СЕРДЦА',
  };
  pill.textContent = statusMap[p.consciousness] || p.consciousness;

  document.getElementById('v-bpm').textContent = Math.round(p.heartRate);
  document.getElementById('v-bp').textContent = `${Math.round(p.systolicBP)}/${Math.round(p.diastolicBP)}`;
  document.getElementById('v-blood').textContent = Math.round(p.bloodMl);
  document.getElementById('v-spo2').textContent = `${Math.round(p.spo2)}%`;

  // Armor durability
  const armorEl = document.getElementById('armor-status-list');
  const eqs = [p.equipment.head, p.equipment.torso, p.equipment.limbs, p.equipment.clothing].filter(Boolean);
  const subWeaponEl = document.getElementById('subject-weapon-select');
  if (subWeaponEl && document.activeElement !== subWeaponEl) {
    subWeaponEl.value = p.weaponId || 'ak74';
  }
  armorEl.innerHTML = eqs.length === 0
    ? '<div class="mini-row">Без брони и одежды</div>'
    : eqs.map((e) => {
        const pct = Math.round((e.durability / e.maxDurability) * 100);
        const barColor = pct > 60 ? '#22c55e' : pct > 30 ? '#f59e0b' : '#ef4444';
        return `<div class="mini-row">
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between"><span>${e.name}</span><span>${pct}%</span></div>
            <div class="dur-bar"><div class="dur-fill" style="width:${pct}%;background:${barColor}"></div></div>
          </div>
        </div>`;
      }).join('');

  // Injuries list
  const injEl = document.getElementById('injury-list');
  const items = [];
  if (p.concussion) {
    items.push(`<div class="injury-row fracture"><b>ЧМТ / Контузия</b> (без сознания)</div>`);
  }
  if (p.jawFracture) {
    items.push(`<div class="injury-row fracture"><b>Перелом челюсти</b> (лицевой отдел)</div>`);
  }
  if (p.ribFracture) {
    items.push(`<div class="injury-row fracture"><b>Перелом рёбер</b> (грудная клетка)</div>`);
  }
  if (p.spineInjury) {
    items.push(`<div class="injury-row"><b>Травма позвоночника</b> (паралич ног)</div>`);
  }
  if (p.pneumothorax) {
    items.push(`<div class="injury-row pneumo"><b>Пневмоторакс</b> (SpO2 падает! Нужен пластырь+игла)</div>`);
  }
  for (const s of p.segments) {
    if (s.limb && s.fractured && !s.splinted && !s.severed) {
      items.push(`<div class="injury-row fracture"><b>Перелом:</b> ${s.label} (нужна шина)</div>`);
    }
  }
  for (const w of p.wounds) {
    items.push(`
      <div class="injury-row ${w.treated ? 'treated' : ''}" data-wid="${w.id}">
        <b>${w.title}</b> — ${w.bleedType}${w.hasForeignBody ? ' [пуля внутри]' : ''}
      </div>
    `);
  }
  injEl.innerHTML = items.length ? items.join('') : '<div class="mini-row">Повреждений нет</div>';
  injEl.querySelectorAll('[data-wid]').forEach((el) => {
    el.onclick = () => {
      const wid = Number(el.dataset.wid);
      const w = p.wounds.find((item) => item.id === wid);
      world.selectedWoundId = wid;
      showWoundDetail(w, p);
    };
  });

  if (world.selectedWoundId) {
    const w = p.wounds.find((item) => item.id === world.selectedWoundId);
    if (w) showWoundDetail(w, p);
  }
}

// --- Documentation Modal ---
function setupDocs() {
  const nav = document.getElementById('docs-nav');
  const content = document.getElementById('docs-content');
  let activeId = DOCS_SECTIONS[0].id;

  function render() {
    nav.innerHTML = DOCS_SECTIONS.map((s) => `
      <button class="docs-nav-btn ${s.id === activeId ? 'active' : ''}" data-doc="${s.id}">${s.title}</button>
    `).join('');
    const sec = DOCS_SECTIONS.find((s) => s.id === activeId);
    content.innerHTML = sec ? sec.html : '';
    nav.querySelectorAll('.docs-nav-btn').forEach((b) => {
      b.onclick = () => {
        activeId = b.dataset.doc;
        render();
      };
    });
  }
  render();

  const modal = document.getElementById('docs-modal');
  document.getElementById('btn-docs').onclick = () => modal.classList.remove('hidden');
  document.getElementById('btn-close-docs').onclick = () => modal.classList.add('hidden');
}

// --- Event Listeners ---
document.querySelectorAll('#left-tabs .tab').forEach((tab) => {
  tab.onclick = () => {
    document.querySelectorAll('#left-tabs .tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`pane-${tab.dataset.tab}`).classList.add('active');
  };
});

document.querySelectorAll('#mode-buttons .dock-btn').forEach((btn) => {
  btn.onclick = () => setMode(btn.dataset.mode);
});

document.getElementById('btn-xray').onclick = (e) => {
  world.xrayMode = !world.xrayMode;
  e.target.classList.toggle('active', world.xrayMode);
};
const btnThermal = document.getElementById('btn-thermal');
if (btnThermal) {
  btnThermal.onclick = (e) => {
    world.thermalMode = !world.thermalMode;
    e.target.classList.toggle('active', world.thermalMode);
  };
}
const btnNight = document.getElementById('btn-night');
if (btnNight) {
  btnNight.onclick = (e) => {
    world.nightMode = !world.nightMode;
    e.target.classList.toggle('active', world.nightMode);
  };
}
const btnBlueOrder = document.getElementById('btn-blue-order');
if (btnBlueOrder) {
  const orderOrder = ['free', 'assault', 'hold', 'mount'];
  const orderLabels = { free: 'Вольный', assault: 'Штурм', hold: 'Оборона', mount: 'По машинам' };
  btnBlueOrder.onclick = () => {
    const idx = (orderOrder.indexOf(world.blueOrder) + 1) % orderOrder.length;
    world.blueOrder = orderOrder[idx];
    btnBlueOrder.textContent = `Приказ: ${orderLabels[world.blueOrder]}`;
    btnBlueOrder.classList.toggle('active', world.blueOrder !== 'free');
    world.log(`Приказ отряду Синих: ${orderLabels[world.blueOrder]}.`);
  };
}
const btnAirSupport = document.getElementById('btn-air-support');
if (btnAirSupport) {
  btnAirSupport.onclick = () => {
    const startX = 120;
    const altY = Math.max(120, world.floorY - 430);
    world.helicopters.push({
      x: startX,
      y: altY,
      vx: 140,
      vy: 0,
      facing: 1,
      tilt: 0.08,
      hp: 900,
      maxHp: 900,
      gunCd: 0.3,
      rocketCd: 2.2,
      rotorPhase: 0,
      life: 45,
    });
    world.log('Вызвана авиаподдержка: ударный вертолёт Ми-24 в воздухе!');
  };
}
const btnWaves = document.getElementById('btn-waves');
if (btnWaves) {
  btnWaves.onclick = (e) => {
    world.waveMode = !world.waveMode;
    e.target.classList.toggle('active', world.waveMode);
    if (world.waveMode) {
      world.waveNumber = 1;
      world.waveTimer = 4;
      world.log('Режим «Волны / Оборона» ВКЛЮЧЁН! Первая волна через 4 сек.');
    } else {
      world.log('Режим «Волны / Оборона» выключен.');
    }
  };
}
document.getElementById('btn-slowmo').onclick = (e) => {
  world.slowMo = !world.slowMo;
  e.target.classList.toggle('active', world.slowMo);
};
document.getElementById('btn-pause').onclick = (e) => {
  world.paused = !world.paused;
  e.target.classList.toggle('active', world.paused);
};
document.getElementById('btn-ai-combat').onclick = (e) => {
  world.aiCombat = !world.aiCombat;
  e.target.classList.toggle('active', world.aiCombat);
};
document.getElementById('btn-ai-selfaid').onclick = (e) => {
  world.aiSelfAid = !world.aiSelfAid;
  e.target.classList.toggle('active', world.aiSelfAid);
};

document.getElementById('spawn-neutral').onclick = () => {
  world.spawnSelection = { kind: 'person', faction: 'neutral', label: 'Манекен' };
  renderPropsUI();
  updateHud();
  world.log('Выбран спавн [E]: Манекен (наведите курсор и нажмите E)');
};
function runCombatScenario(id) {
  document.getElementById('btn-clear')?.click();
  world.people = [];
  if (id === 'assault_5f') {
    const mapSel = document.getElementById('map-preset');
    if (mapSel) mapSel.value = 'mega_city';
    loadMapPreset('mega_city');
    world.blueOrder = 'assault';
    const b = document.getElementById('btn-blue-order');
    if (b) { b.textContent = 'Приказ: Штурм'; b.classList.add('active'); }
    for (let k = 0; k < 4; k++) spawnDummy('blue', 3100 + k * 75);
    const med = spawnDummy('blue', 3020);
    if (med) { med.isMedic = true; med.weaponId = 'pistol9'; }
    for (let k = 0; k < 4; k++) spawnDummy('red', 3780 + k * 90);
    world.drones.push(createDrone(world, 'fpv_kamikaze', 4350, world.floorY - 380));
    world.log('Сценарий: Штурм 5-этажки!');
  } else if (id === 'tank_push') {
    const mapSel = document.getElementById('map-preset');
    if (mapSel) mapSel.value = 'street';
    loadMapPreset('street');
    const tank = createProp('tank_t72', 880, world.floorY - 128, world);
    if (tank) world.props.push(tank);
    for (let k = 0; k < 3; k++) spawnDummy('blue', 1280 + k * 60);
    const med = spawnDummy('blue', 1200);
    if (med) { med.isMedic = true; med.weaponId = 'pistol9'; }
    for (let k = 0; k < 4; k++) spawnDummy('red', 2400 + k * 80);
    world.drones.push(createDrone(world, 'fpv_fiber', 2900, world.floorY - 340));
    world.log('Сценарий: Танковый прорыв!');
  } else if (id === 'night_raid') {
    const mapSel = document.getElementById('map-preset');
    if (mapSel) mapSel.value = 'warehouse';
    loadMapPreset('warehouse');
    if (!world.nightMode) document.getElementById('btn-night')?.click();
    const zu = createProp('zu23', 1100, world.floorY - 54, world);
    const ew = createProp('ew_jammer', 1380, world.floorY - 26, world);
    if (zu) world.props.push(zu);
    if (ew) world.props.push(ew);
    for (let k = 0; k < 4; k++) spawnDummy('blue', 1500 + k * 80);
    world.drones.push(createDrone(world, 'shahed', 3200, world.floorY - 560));
    world.drones.push(createDrone(world, 'lancet', 3500, world.floorY - 490));
    world.drones.push(createDrone(world, 'fpv_fiber', 2800, world.floorY - 320));
    world.audio.siren();
    world.log('Сценарий: Ночной налёт БПЛА!');
  }
}

document.getElementById('spawn-blue').onclick = () => {
  world.spawnSelection = { kind: 'person', faction: 'blue', label: 'Синий' };
  renderPropsUI();
  updateHud();
  world.log('Выбран спавн [E]: Синий (наведите курсор и нажмите E)');
};
const btnMedic = document.getElementById('spawn-medic');
if (btnMedic) {
  btnMedic.onclick = () => {
    world.spawnSelection = { kind: 'person', faction: 'blue', isMedic: true, label: 'Медик [С]' };
    renderPropsUI();
    updateHud();
    world.log('Выбран спавн [E]: Полевой медик Синих (лечит раненых союзников).');
  };
}
const scenSel = document.getElementById('scenario-select');
if (scenSel) {
  scenSel.onchange = () => {
    const id = scenSel.value;
    scenSel.value = '';
    scenSel.blur();
    if (!id) return;
    runCombatScenario(id);
  };
}
document.getElementById('spawn-red').onclick = () => {
  world.spawnSelection = { kind: 'person', faction: 'red', label: 'Красный' };
  renderPropsUI();
  updateHud();
  world.log('Выбран спавн [E]: Красный (наведите курсор и нажмите E)');
};

function spawnSelectedAtCursor() {
  const sx = world.mouse.inside
    ? Math.max(30, Math.min(world.width - 30, world.mouseWorld.x))
    : Math.max(60, Math.min(world.width - 60, (world.viewWidth * 0.5 - world.camera.x) / world.camera.zoom));
  const sy = world.mouse.inside
    ? Math.min(world.floorY - 16, world.mouseWorld.y)
    : world.floorY - 60;

  if (world.spawnSelection.kind === 'prop') {
    const tpl = PROP_TEMPLATES.find((t) => t.id === world.spawnSelection.templateId);
    if (tpl?.isStamp) {
      const created = spawnBuildingStamp(tpl.id, sx, sy, world);
      if (created.length > 0) world.log(`[E] Штамп постройки: ${tpl.name} (${created.length} эл.)`);
    } else {
      const p = createProp(world.spawnSelection.templateId, sx, sy, world);
      if (p) {
        world.props.push(p);
        world.log(`[E] Спавн: ${p.name}`);
      }
    }
  } else if (world.spawnSelection.kind === 'drone') {
    const drone = createDrone(world, world.spawnSelection.droneType, sx, sy);
    world.drones.push(drone);
    world.audio.droneLaunch(world.spawnSelection.droneType);
    const modeLabel = drone.controlMode === 'manual' ? 'ручной (за курсором, Пробел — подрыв/сброс)' : `автопилот (${drone.targetFaction})`;
    world.log(`[E] Спавн ${drone.spec.name} #${drone.id}: ${modeLabel}.`);
  } else if (world.spawnSelection.kind === 'gun') {
    const g = spawnPhysicalGun(world.spawnSelection.weaponId, sx, sy);
    if (g) {
      world.log(`[E] Спавн оружия: ${world.spawnSelection.label} (взять — [F])`);
    }
  } else {
    const p = spawnDummy(world.spawnSelection.faction || 'neutral', sx);
    if (p && world.spawnSelection.isMedic) {
      p.isMedic = true;
      p.weaponId = 'pistol9';
    }
    const offsetDy = sy - (world.floorY - 90);
    if (offsetDy < -20 && p) {
      for (const pt of Object.values(p.pts)) {
        pt.y += offsetDy;
        pt.oy += offsetDy;
      }
    }
  }
}

function toggleHoldGunAtCursor() {
  const { x, y } = world.mouseWorld;
  // Find gun near cursor
  let near = null;
  let nearDist = 70;
  for (const g of world.guns) {
    const d = Math.hypot(x - g.x, y - g.y);
    if (d < nearDist) {
      nearDist = d;
      near = g;
    }
  }
  if (world.heldGunId !== null) {
    if (near && near.id !== world.heldGunId) {
      world.heldGunId = near.id;
      near.vx = 0; near.vy = 0; near.vrot = 0;
      world.log(`[F] Взято оружие (${WEAPONS.find((w) => w.id === near.weaponId)?.name}).`);
    } else {
      world.heldGunId = null;
      world.log('[F] Оружие отпущено.');
    }
  } else if (near) {
    world.heldGunId = near.id;
    near.vx = 0; near.vy = 0; near.vrot = 0;
    setMode('shoot');
    world.log(`[F] Взято оружие (${WEAPONS.find((w) => w.id === near.weaponId)?.name}) — наводите и стреляйте!`);
  }
  updateHud();
}

function toggleVehicleSeatAtCursor() {
  const { x, y } = world.mouseWorld;
  const isSeatVehicle = (p) => p.material === 'vehicle' && p.vehicleType !== 'zu23';

  // 1. Check if cursor is on a person standing near a vehicle -> board!
  const found = findPersonAt(x, y);
  if (found && found.person.inVehicleId == null) {
    const p = found.person;
    const veh = world.props.find((pr) => isSeatVehicle(pr) && Math.abs(pr.x - p.pts.chest.x) < pr.w * 0.5 + 110);
    if (veh) {
      p.inVehicleId = veh.id;
      if (!veh.occupantIds) veh.occupantIds = [];
      veh.occupantIds.push(p.id);
      world.log(`[G] Боец #${p.id} сел в ${veh.name}.`);
      return;
    }
  }

  // 2. Check if cursor is on a vehicle with occupants -> disembark last occupant
  const vehHit = world.props.find((pr) => isSeatVehicle(pr) && Math.abs(x - pr.x) <= pr.w * 0.55 && Math.abs(y - pr.y) <= pr.h * 0.55);
  if (vehHit && vehHit.occupantIds?.length > 0) {
    const pid = vehHit.occupantIds.pop();
    const p = world.people.find((item) => item.id === pid);
    if (p) {
      p.inVehicleId = null;
      const exitX = vehHit.x - vehHit.w * 0.5 - 30;
      const dy = (world.floorY - 4) - p.pts.footL.y;
      const dx = exitX - p.pts.chest.x;
      for (const pt of Object.values(p.pts)) {
        pt.x += dx; pt.ox = pt.x;
        pt.y += dy; pt.oy = pt.y;
      }
      world.log(`[G] Боец #${p.id} вышел из ${vehHit.name}.`);
    }
  }
}

function deleteAtCursor() {
  const { x, y } = world.mouseWorld;
  for (let i = world.drones.length - 1; i >= 0; i--) {
    const dr = world.drones[i];
    if (Math.hypot(x - dr.x, y - dr.y) < dr.spec.radius + 16) {
      world.drones.splice(i, 1);
      world.log(`[Q] Удалён ${dr.spec.name}`);
      return;
    }
  }
  for (let i = world.guns.length - 1; i >= 0; i--) {
    const g = world.guns[i];
    if (Math.hypot(x - g.x, y - g.y) < 34) {
      if (world.heldGunId === g.id) world.heldGunId = null;
      if (world.dragGun?.id === g.id) world.dragGun = null;
      world.guns.splice(i, 1);
      world.log('[Q] Удалено оружие');
      updateHud();
      return;
    }
  }
  const found = findPersonAt(x, y);
  if (found) {
    const idx = world.people.indexOf(found.person);
    if (idx >= 0) {
      const removed = world.people.splice(idx, 1)[0];
      if (world.selectedPersonId === removed.id) {
        world.selectedPersonId = world.people[0]?.id ?? null;
      }
      if (world.dragState?.person.id === removed.id) world.dragState = null;
      world.log(`[Q] Удалён персонаж #${removed.id}`);
      refreshArmorUI();
      return;
    }
  }
  for (let i = world.props.length - 1; i >= 0; i--) {
    const prp = world.props[i];
    if (Math.abs(x - prp.x) <= prp.w * 0.55 && Math.abs(y - prp.y) <= prp.h * 0.55) {
      if (world.dragProp === prp) world.dragProp = null;
      removePropBody(prp, world);
      world.props.splice(i, 1);
      world.log(`[Q] Удалён объект: ${prp.name}`);
      return;
    }
  }
  for (let i = world.mines.length - 1; i >= 0; i--) {
    if (Math.hypot(x - world.mines[i].x, y - (world.floorY - 4)) < 26) {
      world.mines.splice(i, 1);
      world.log('[Q] Удалена мина-растяжка');
      return;
    }
  }
}

function populateSelectors() {
  const mapSel = document.getElementById('map-preset');
  if (mapSel) {
    mapSel.innerHTML = MAP_PRESETS.map((m) => `<option value="${m.id}">${m.name}</option>`).join('');
    mapSel.value = world.mapPresetId;
    mapSel.onchange = () => { loadMapPreset(mapSel.value); mapSel.blur(); };
  }
  const firearms = WEAPONS.filter((w) => w.kind === 'firearm');
  const optsHtml = firearms.map((w) => `<option value="${w.id}">${w.name}</option>`).join('');
  const blueSel = document.getElementById('npc-weapon-blue');
  const redSel = document.getElementById('npc-weapon-red');
  const subSel = document.getElementById('subject-weapon-select');
  if (blueSel) {
    blueSel.innerHTML = optsHtml;
    blueSel.value = world.npcWeaponBlue;
    blueSel.onchange = () => { world.npcWeaponBlue = blueSel.value; blueSel.blur(); };
  }
  if (redSel) {
    redSel.innerHTML = optsHtml;
    redSel.value = world.npcWeaponRed;
    redSel.onchange = () => { world.npcWeaponRed = redSel.value; redSel.blur(); };
  }
  const gearSel = document.getElementById('npc-gear-preset');
  if (gearSel) {
    gearSel.innerHTML = GEAR_PRESETS.map((g) => `<option value="${g.id}">${g.name}</option>`).join('');
    gearSel.value = world.npcGearPreset;
    gearSel.onchange = () => { world.npcGearPreset = gearSel.value; gearSel.blur(); };
  }
  if (subSel) {
    subSel.innerHTML = optsHtml;
    subSel.onchange = () => {
      const p = world.people.find((item) => item.id === world.selectedPersonId);
      if (p) {
        p.weaponId = subSel.value;
        const w = WEAPONS.find((item) => item.id === p.weaponId);
        p.aiAmmo = w?.magSize || 30;
        p.aiReloadTimer = 0;
        world.log(`#${p.id}: выдано оружие "${w?.name || subSel.value}".`);
      }
      subSel.blur();
    };
  }
  const droneBtn = document.getElementById('btn-drone-mode');
  if (droneBtn) {
    droneBtn.onclick = () => {
      world.droneControl = world.droneControl === 'autopilot' ? 'manual' : 'autopilot';
      droneBtn.textContent = world.droneControl === 'manual' ? 'БПЛА: Ручной' : 'БПЛА: Авто';
      droneBtn.classList.toggle('active', world.droneControl === 'manual');
    };
  }
  const droneTargetSel = document.getElementById('drone-target-faction');
  if (droneTargetSel) {
    droneTargetSel.onchange = () => { world.droneTargetFaction = droneTargetSel.value; droneTargetSel.blur(); };
  }
  const droneDemoBtn = document.getElementById('btn-drone-demo');
  if (droneDemoBtn) {
    droneDemoBtn.onclick = () => {
      world.droneDemolishBuildings = !world.droneDemolishBuildings;
      droneDemoBtn.classList.toggle('active', world.droneDemolishBuildings);
      world.log(world.droneDemolishBuildings
        ? 'БПЛА: включён приоритет сноса ценных зданий (атака в основание).'
        : 'БПЛА: приоритет сноса зданий выключен.');
    };
  }
}
populateSelectors();
loadMapPreset(world.mapPresetId);

document.getElementById('btn-clear').onclick = () => {
  world.people = [];
  world.projectiles = [];
  world.grenades = [];
  world.drones = [];
  world.guns = [];
  world.heldGunId = null;
  world.dragGun = null;
  world.mines = [];
  world.bloodParticles = [];
  world.puddles = [];
  world.scorchMarks = [];
  world.sparks = [];
  world.debris = [];
  world.dust = [];
  world.casings = [];
  world.mags = [];
  world.props = [];
  world.fires = [];
  world.flashes = [];
  world.smokes = [];
  world.helicopters = [];
  if (world.waveMode) {
    world.waveNumber = 1;
    world.waveTimer = 4;
  }
  world.selectedWoundId = null;
  world.playerAmmo = {};
  world.playerReloadTimer = 0;
  document.getElementById('wound-detail-card').classList.add('hidden');
  updateHud();
  maybeShowInterstitial();
  loadMapPreset(world.mapPresetId);
  spawnDummy('neutral', Math.floor(world.width * 0.5));
  spawnPhysicalGun('ak74', Math.floor(world.width * 0.44), world.floorY - 24);
};

const SCENE_STORAGE_KEY = 'bio_ballistics_scene_v1';

function serializeScene() {
  return {
    version: 1,
    mapPresetId: world.mapPresetId,
    width: world.width,
    height: world.height,
    floorY: world.floorY,
    camera: { ...world.camera },
    props: world.props.map((prp) => ({
      tpl: prp.templateId || prp.id,
      x: Math.round(prp.x * 10) / 10,
      y: Math.round(prp.y * 10) / 10,
      angle: Math.round((prp.angle || 0) * 1000) / 1000,
      hp: Math.round(prp.hp * 10) / 10,
    })),
    people: world.people.map((p) => ({
      faction: p.faction,
      x: Math.round(p.pts.chest.x),
      weaponId: p.weaponId,
      bloodVolume: p.bloodVolume,
      alive: p.alive,
      equipment: p.equipment,
    })),
    guns: world.guns.map((g) => ({
      weaponId: g.weaponId,
      x: Math.round(g.x),
      y: Math.round(g.y),
      angle: g.angle || 0,
    })),
    drones: world.drones.map((d) => ({
      kind: d.kind,
      faction: d.faction,
      x: Math.round(d.x),
      y: Math.round(d.y),
      hp: d.hp,
    })),
  };
}

function restoreScene(data) {
  if (!data || !Array.isArray(data.props)) {
    world.log('Ошибка: некорректный файл сцены.');
    return false;
  }
  const preset = MAP_PRESETS.find((m) => m.id === data.mapPresetId) || MAP_PRESETS[0];
  world.mapPresetId = preset.id;
  world.width = data.width || preset.width;
  world.height = data.height || preset.height;
  world.floorY = data.floorY || preset.floorY;
  const mapSel = document.getElementById('map-preset');
  if (mapSel) mapSel.value = world.mapPresetId;

  world.people = [];
  world.projectiles = [];
  world.grenades = [];
  world.drones = [];
  world.guns = [];
  world.heldGunId = null;
  world.dragGun = null;
  world.mines = [];
  world.bloodParticles = [];
  world.puddles = [];
  world.scorchMarks = [];
  world.sparks = [];
  world.debris = [];
  world.dust = [];
  world.casings = [];
  world.mags = [];
  world.props = [];
  world.fires = [];
  world.flashes = [];
  world.smokes = [];
  world.helicopters = [];
  if (world.waveMode) {
    world.waveNumber = 1;
    world.waveTimer = 4;
  }
  initMatterWorld(world);

  for (const item of data.props) {
    const p = createProp(item.tpl, item.x, item.y, world);
    if (p) {
      if (typeof item.hp === 'number') p.hp = item.hp;
      if (item.angle && p.body) {
        dragPropTo(p, p.x, p.y, world);
        p.angle = item.angle;
      }
      world.props.push(p);
    }
  }
  weldBuildingProps(world);

  if (Array.isArray(data.people)) {
    for (const sp of data.people) {
      const p = createPerson(sp.x, world.floorY, sp.faction || 'neutral');
      if (sp.weaponId) p.weaponId = sp.weaponId;
      if (typeof sp.bloodVolume === 'number') p.bloodVolume = sp.bloodVolume;
      if (typeof sp.alive === 'boolean') p.alive = sp.alive;
      if (sp.equipment) p.equipment = sp.equipment;
      world.people.push(p);
    }
  }
  if (Array.isArray(data.guns)) {
    for (const sg of data.guns) {
      const g = spawnPhysicalGun(sg.weaponId, sg.x, sg.y);
      if (g && sg.angle) g.angle = sg.angle;
    }
  }
  if (Array.isArray(data.drones)) {
    for (const sd of data.drones) {
      const d = createDrone(sd.kind, sd.x, sd.y, sd.faction || 'red');
      if (d) {
        if (typeof sd.hp === 'number') d.hp = sd.hp;
        world.drones.push(d);
      }
    }
  }
  if (data.camera && typeof data.camera.x === 'number') {
    world.camera.x = data.camera.x;
    world.camera.y = data.camera.y;
    world.camera.zoom = data.camera.zoom || 1;
  } else {
    centerCameraOnArena();
  }
  updateHud();
  refreshArmorUI();
  world.log(`Сцена загружена (${world.props.length} объектов, ${world.people.length} NPC).`);
  return true;
}

const btnSaveScene = document.getElementById('btn-save-scene');
if (btnSaveScene) {
  btnSaveScene.onclick = (e) => {
    const data = serializeScene();
    const json = JSON.stringify(data);
    try {
      localStorage.setItem(SCENE_STORAGE_KEY, json);
    } catch { /* ignore quota */ }
    if (e.shiftKey) {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bio-ballistics-${world.mapPresetId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      world.log('Сцена сохранена в браузер и скачана в .json.');
    } else {
      world.log('Сцена сохранена (Shift+клик — скачать .json файл).');
    }
  };
}

const sceneFileInput = document.getElementById('scene-file-input');
if (sceneFileInput) {
  sceneFileInput.onchange = () => {
    const file = sceneFileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        restoreScene(JSON.parse(String(reader.result || '')));
      } catch {
        world.log('Ошибка чтения .json файла сцены.');
      }
    };
    reader.readAsText(file);
    sceneFileInput.value = '';
  };
}

const btnLoadScene = document.getElementById('btn-load-scene');
if (btnLoadScene) {
  btnLoadScene.onclick = (e) => {
    if (e.shiftKey && sceneFileInput) {
      sceneFileInput.click();
      return;
    }
    const raw = localStorage.getItem(SCENE_STORAGE_KEY);
    if (!raw) {
      world.log('Нет сохранённой сцены в браузере (Shift+клик — выбрать .json).');
      return;
    }
    try {
      restoreScene(JSON.parse(raw));
    } catch {
      world.log('Ошибка загрузки сохранённой сцены.');
    }
  };
}

window.addEventListener('keydown', (e) => {
  world.keys.add(e.key.toLowerCase());
  if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '1') setMode('shoot');
  if (e.key === '2') setMode('grab');
  if (e.key === '3') setMode('inspect');
  if (e.key === '4') setMode('med');
  if (e.code === 'KeyX') document.getElementById('btn-xray').click();
  if (e.code === 'KeyN') document.getElementById('btn-thermal')?.click();
  if (e.code === 'KeyM') document.getElementById('btn-night')?.click();
  if (e.code === 'KeyT') document.getElementById('btn-slowmo').click();
  if (e.code === 'KeyP') document.getElementById('btn-pause').click();
  if (e.code === 'KeyR') document.getElementById('btn-clear').click();
  if (e.code === 'KeyH') document.getElementById('docs-modal').classList.toggle('hidden');
  if (e.code === 'KeyE') {
    e.preventDefault();
    spawnSelectedAtCursor();
  }
  if (e.code === 'KeyF') {
    e.preventDefault();
    toggleHoldGunAtCursor();
  }
  if (e.code === 'KeyG') {
    e.preventDefault();
    toggleVehicleSeatAtCursor();
  }
  if (e.code === 'KeyQ') {
    e.preventDefault();
    deleteAtCursor();
  }
  if (e.key === 'Escape') document.getElementById('docs-modal').classList.add('hidden');
  if (e.code === 'Space') {
    const manualDrone = world.drones.find((d) => !d.dead && !d.falling && d.controlMode === 'manual');
    if (manualDrone) {
      e.preventDefault();
      if (manualDrone.spec.payload > 0) dropDroneMunition(world, manualDrone);
      else detonateDrone(world, manualDrone, explodeAt, false);
    }
  }
});
window.addEventListener('keyup', (e) => {
  world.keys.delete(e.key.toLowerCase());
});

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  return {
    x: (sx - world.camera.x) / world.camera.zoom,
    y: (sy - world.camera.y) / world.camera.zoom,
    sx,
    sy,
  };
}

function findPersonAt(x, y) {
  for (let i = world.people.length - 1; i >= 0; i--) {
    const p = world.people[i];
    const hit = findHitSegment(p, x, y, 22);
    if (hit) return { person: p, hit };
  }
  return null;
}

function grabNearestNode(x, y) {
  let best = null;
  let bestD = 32;
  for (const p of world.people) {
    for (const key of Object.keys(p.pts)) {
      const pt = p.pts[key];
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < bestD) {
        bestD = d;
        best = { person: p, key };
      }
    }
  }
  return best;
}

function triggerPrimaryAction() {
  const { x, y } = world.mouseWorld;
  const heldGun = world.guns.find((g) => g.id === world.heldGunId);
  if (heldGun) {
    const w = WEAPONS.find((item) => item.id === heldGun.weaponId);
    if (!w) return;
    const ox = heldGun.x;
    const oy = heldGun.y;
    const angle = Math.atan2(y - oy, x - ox);
    heldGun.angle = angle;
    if (w.kind === 'firearm') {
      if (heldGun.reloadTimer > 0) return;
      if (w.magSize) {
        if (heldGun.ammo <= 0) {
          heldGun.reloadTimer = w.reloadSec || 1.4;
          world.spawnMag(ox, oy);
          world.log(`${w.name}: перезарядка...`);
          updateHud();
          return;
        }
        heldGun.ammo--;
      }
      const muzzleDist = (w.id === 'pistol9' || w.id === 'revolver357') ? 16 : 30;
      world.fireProjectileFrom(ox + Math.cos(angle) * muzzleDist, oy + Math.sin(angle) * muzzleDist, angle, w.id, null);
      world.fireTimer = 60 / (w.rpm || 300);
      updateHud();
    } else if (w.kind === 'launcher') {
      world.audio.shot('rpg', false);
      heldGun.recoil = 14;
      if (w.isJavelin) {
        const upAng = Math.cos(angle) >= 0 ? -1.15 : -Math.PI + 1.15;
        world.grenades.push({
          x: ox, y: oy,
          vx: Math.cos(upAng) * 520, vy: Math.sin(upAng) * 520,
          fuse: 4.0, isRpg: true, isJavelin: true,
          climbTimer: 0.42, targetX: x, targetY: y,
        });
        world.log('Пуск ПТУР «Джавелин» (атака сверху)!');
      } else if (w.isManpads) {
        world.grenades.push({
          x: ox, y: oy,
          vx: Math.cos(angle) * 760, vy: Math.sin(angle) * 760,
          fuse: 5.5, isRpg: true, isManpads: true, impactDetonate: true,
        });
        world.log('Пуск ЗУР ПЗРК «Игла»!');
      } else {
        world.grenades.push({
          x: ox, y: oy,
          vx: Math.cos(angle) * 780, vy: Math.sin(angle) * 780,
          fuse: 3.0, isRpg: true, isThermobaric: !!w.thermobaric,
        });
      }
      world.fireTimer = w.isJavelin ? 1.2 : 0.9;
    } else if (w.kind === 'ew_gun') {
      world.ewBeam = { active: true, x: ox, y: oy, angle };
      world.fireTimer = 0.08;
    }
    return;
  }

  const activeTank = world.props.find((p) => p.vehicleType === 'tank' && p.occupantIds?.length > 0 && p.hp > 0);
  if (activeTank) {
    const mx = activeTank.x + 360 * Math.cos(activeTank.angle || 0);
    const my = activeTank.y - 84;
    const ang = Math.atan2(y - my, x - mx);
    world.audio.shot('rpg', false);
    world.grenades.push({
      x: mx, y: my,
      vx: Math.cos(ang) * 1150, vy: Math.sin(ang) * 1150,
      fuse: 3.0, isRpg: true, impactDetonate: true,
    });
    world.spawnSparks(mx, my, 12);
    world.log('Танк Т-72Б3: выстрел 125-мм ОФС!');
    world.fireTimer = 1.35;
    return;
  }

  const w = WEAPONS.find((item) => item.id === world.activeWeaponId);
  if (!w) return;
  const ox = world.aimOrigin.x;
  const oy = world.aimOrigin.y;

  if (w.kind === 'molotov' || w.kind === 'smoke') {
    const dx = x - ox;
    const dy = y - oy;
    world.grenades.push({
      x: ox, y: oy,
      vx: dx * 1.4, vy: dy * 1.4 - 160,
      fuse: w.kind === 'smoke' ? 1.45 : 4.0,
      isRpg: false,
      isMolotov: w.kind === 'molotov',
      isSmoke: w.kind === 'smoke',
    });
    world.fireTimer = 0.7;
  } else if (w.kind === 'melee') {
    const found = findPersonAt(x, y);
    if (found) {
      world.selectedPersonId = found.person.id;
      applyMeleeHit(found.person, found.hit.seg.id, found.hit.t, found.hit.cx, found.hit.cy, w, world);
      refreshArmorUI();
    }
    world.fireTimer = (w.cooldownMs || 350) / 1000;
  } else if (w.kind === 'throwable') {
    const dx = x - ox;
    const dy = y - oy;
    world.grenades.push({
      x: ox, y: oy,
      vx: dx * 1.4, vy: dy * 1.4 - 160,
      fuse: 2.1, isRpg: false,
    });
    world.fireTimer = 0.7;
  } else if (w.kind === 'mine') {
    world.mines.push({ x, y: world.floorY, armed: true });
    world.log('Установлена мина-растяжка на пол.');
    world.fireTimer = 0.45;
  } else if (w.kind === 'mortar') {
    const startX = Math.max(40, Math.min(world.width - 40, x - 340));
    const startY = world.floorY - 40;
    const vy = -790;
    const tFlight = (Math.abs(vy) + Math.sqrt(vy * vy + 2 * 650 * Math.max(10, startY - y))) / 650;
    const vx = (x - startX) / Math.max(0.4, tFlight);
    world.audio.shot('rpg', false);
    world.grenades.push({
      x: startX, y: startY,
      vx, vy,
      fuse: 5.0, isMortar: true, impactDetonate: true,
    });
    world.log('Миномётный залп 82-мм по координатам!');
    world.fireTimer = 0.95;
  } else if (w.kind === 'drone') {
    const manualBomber = world.drones.find((d) => !d.dead && !d.falling && d.controlMode === 'manual' && d.payloadLeft > 0);
    if (manualBomber) {
      dropDroneMunition(world, manualBomber);
      world.fireTimer = 0.35;
    }
  }
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mouseenter', () => { world.mouse.inside = true; });
canvas.addEventListener('mouseleave', () => {
  world.mouse.inside = false;
  world.mouse.down = false;
  world.mouse.rightDown = false;
  world.dragState = null;
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const wx = (sx - world.camera.x) / world.camera.zoom;
  const wy = (sy - world.camera.y) / world.camera.zoom;
  const factor = e.deltaY < 0 ? 1.14 : 0.88;
  world.camera.zoom = Math.max(0.16, Math.min(4.0, world.camera.zoom * factor));
  world.camera.x = sx - wx * world.camera.zoom;
  world.camera.y = sy - wy * world.camera.zoom;
}, { passive: false });

canvas.addEventListener('mousemove', (e) => {
  const c = getCanvasCoords(e);
  if (world.mouse.middleDown) {
    world.camera.x += c.sx - world.mouse.x;
    world.camera.y += c.sy - world.mouse.y;
  }
  world.mouse.x = c.sx;
  world.mouse.y = c.sy;
  world.mouseWorld.x = c.x;
  world.mouseWorld.y = c.y;
});

canvas.addEventListener('mousedown', (e) => {
  world.audio.init();
  const c = getCanvasCoords(e);
  world.mouse.x = c.sx;
  world.mouse.y = c.sy;
  world.mouseWorld.x = c.x;
  world.mouseWorld.y = c.y;

  if (e.button === 1) {
    e.preventDefault();
    world.mouse.middleDown = true;
    return;
  }

  if (e.button === 2 || (e.button === 0 && world.mode === 'grab')) {
    const hitGun = world.guns.find((g) => Math.hypot(c.x - g.x, c.y - g.y) < 34);
    if (hitGun) {
      world.dragGun = hitGun;
      if (e.button === 2) world.mouse.rightDown = true;
      else world.mouse.down = true;
      return;
    }
    const propHit = world.props.find((pr) =>
      Math.abs(c.x - pr.x) <= pr.w * 0.5 + 4 && Math.abs(c.y - pr.y) <= pr.h * 0.5 + 4
    );
    if (propHit) {
      world.dragProp = propHit;
      if (e.button === 2) world.mouse.rightDown = true;
      else world.mouse.down = true;
      return;
    }
    const grab = grabNearestNode(c.x, c.y);
    if (grab) {
      world.dragState = grab;
      world.selectedPersonId = grab.person.id;
      refreshArmorUI();
    }
    if (e.button === 2) world.mouse.rightDown = true;
    else world.mouse.down = true;
    return;
  }

  if (e.button !== 0) return;
  world.mouse.down = true;

  if (world.mode === 'shoot') {
    if (world.fireTimer <= 0) triggerPrimaryAction();
  } else if (world.mode === 'inspect') {
    const found = findPersonAt(c.x, c.y);
    if (found) {
      world.selectedPersonId = found.person.id;
      refreshArmorUI();
      // Find nearest wound on this segment
      const w = found.person.wounds.find((item) => item.segId === found.hit.seg.id) || found.person.wounds[0];
      if (w) {
        world.selectedWoundId = w.id;
        showWoundDetail(w, found.person);
      } else {
        world.log(`#${found.person.id} [${found.hit.seg.label}]: ранений нет.`);
      }
    }
  } else if (world.mode === 'med') {
    const found = findPersonAt(c.x, c.y);
    if (found) {
      world.selectedPersonId = found.person.id;
      applyMedicine(found.person, world.activeMedId, found.hit.seg.id, world);
      refreshArmorUI();
    }
  }
});

window.addEventListener('mouseup', () => {
  if (world.dragGun && world.dragGun.id !== world.heldGunId) {
    world.dragGun.vx = Math.max(-900, Math.min(900, world.mouseVel.vx));
    world.dragGun.vy = Math.max(-900, Math.min(900, world.mouseVel.vy));
  }
  world.mouse.down = false;
  world.mouse.rightDown = false;
  world.mouse.middleDown = false;
  world.dragState = null;
  world.dragGun = null;
  world.dragProp = null;
});

// Mobile drawer toggles
document.getElementById('btn-mobile-left')?.addEventListener('click', () => {
  document.querySelector('.right-panel')?.classList.remove('mobile-open');
  document.querySelector('.left-panel')?.classList.toggle('mobile-open');
});
document.getElementById('btn-mobile-right')?.addEventListener('click', () => {
  document.querySelector('.left-panel')?.classList.remove('mobile-open');
  document.querySelector('.right-panel')?.classList.toggle('mobile-open');
});

// Touch controls (1 finger = primary action / drag, 2 fingers = pinch-zoom & pan)
let pinchDist0 = 0;
let pinchMid0 = null;

function touchWorld(touch) {
  const rect = canvas.getBoundingClientRect();
  const sx = touch.clientX - rect.left;
  const sy = touch.clientY - rect.top;
  return {
    sx,
    sy,
    x: (sx - world.camera.x) / world.camera.zoom,
    y: (sy - world.camera.y) / world.camera.zoom,
  };
}

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  world.audio.init();
  world.mouse.inside = true;
  if (e.touches.length === 2) {
    world.mouse.down = false;
    world.dragState = null;
    world.dragProp = null;
    world.dragGun = null;
    const [t0, t1] = e.touches;
    pinchDist0 = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
    pinchMid0 = { x: (t0.clientX + t1.clientX) * 0.5, y: (t0.clientY + t1.clientY) * 0.5 };
    return;
  }
  if (e.touches.length !== 1) return;
  const c = touchWorld(e.touches[0]);
  world.mouse.x = c.sx;
  world.mouse.y = c.sy;
  world.mouseWorld.x = c.x;
  world.mouseWorld.y = c.y;
  world.mouse.down = true;

  if (world.mode === 'grab') {
    const hitGun = world.guns.find((g) => Math.hypot(c.x - g.x, c.y - g.y) < 38);
    if (hitGun) {
      world.dragGun = hitGun;
      return;
    }
    const propHit = world.props.find((pr) =>
      Math.abs(c.x - pr.x) <= pr.w * 0.5 + 8 && Math.abs(c.y - pr.y) <= pr.h * 0.5 + 8
    );
    if (propHit) {
      world.dragProp = propHit;
      return;
    }
    const grab = grabNearestNode(c.x, c.y);
    if (grab) {
      world.dragState = grab;
      world.selectedPersonId = grab.person.id;
      refreshArmorUI();
    }
  } else if (world.mode === 'shoot') {
    if (world.fireTimer <= 0) triggerPrimaryAction();
  } else if (world.mode === 'inspect') {
    const found = findPersonAt(c.x, c.y);
    if (found) {
      world.selectedPersonId = found.person.id;
      refreshArmorUI();
      const w = found.person.wounds.find((item) => item.segId === found.hit.seg.id) || found.person.wounds[0];
      if (w) {
        world.selectedWoundId = w.id;
        showWoundDetail(w, found.person);
      }
    }
  } else if (world.mode === 'med') {
    const found = findPersonAt(c.x, c.y);
    if (found) {
      world.selectedPersonId = found.person.id;
      applyMedicine(found.person, world.activeMedId, found.hit.seg.id, world);
      refreshArmorUI();
    }
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (e.touches.length === 2 && pinchMid0) {
    const [t0, t1] = e.touches;
    const distNow = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
    const midNow = { x: (t0.clientX + t1.clientX) * 0.5, y: (t0.clientY + t1.clientY) * 0.5 };
    const rect = canvas.getBoundingClientRect();
    const sx = midNow.x - rect.left;
    const sy = midNow.y - rect.top;
    const wx = (sx - world.camera.x) / world.camera.zoom;
    const wy = (sy - world.camera.y) / world.camera.zoom;
    world.camera.zoom = Math.max(0.6, Math.min(4.0, world.camera.zoom * (distNow / pinchDist0)));
    world.camera.x = sx - wx * world.camera.zoom + (midNow.x - pinchMid0.x);
    world.camera.y = sy - wy * world.camera.zoom + (midNow.y - pinchMid0.y);
    pinchDist0 = distNow;
    pinchMid0 = midNow;
    return;
  }
  if (e.touches.length !== 1) return;
  const c = touchWorld(e.touches[0]);
  world.mouse.x = c.sx;
  world.mouse.y = c.sy;
  world.mouseWorld.x = c.x;
  world.mouseWorld.y = c.y;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  if (e.touches.length === 0) {
    if (world.dragProp) {
      world.dragProp.vx = Math.max(-1100, Math.min(1100, world.mouseVel.vx));
      world.dragProp.vy = Math.max(-1100, Math.min(1100, world.mouseVel.vy));
    }
    world.mouse.down = false;
    world.dragState = null;
    world.dragWeapon = false;
    world.dragProp = null;
    pinchMid0 = null;
  }
});

// --- Main Simulation Loop ---
let lastTime = performance.now();
let uiSyncAcc = 0;

function tick(now) {
  const rawDt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  const dt = world.paused ? 0 : (world.slowMo ? rawDt * 0.25 : rawDt);
  world.ewBeam.active = false;
  if (world.mouse.down && world.mode === 'shoot' && world.heldGunId !== null) {
    const held = world.guns.find((g) => g.id === world.heldGunId);
    if (held && held.weaponId === 'antidrone_gun') {
      const ang = Math.atan2(world.mouseWorld.y - held.y, world.mouseWorld.x - held.x);
      held.angle = ang;
      world.ewBeam = { active: true, x: held.x, y: held.y, angle: ang };
    }
  }

  // Keyboard camera panning (A/D or Left/Right, W/S or Up/Down)
  const panSpeed = 620 * rawDt;
  if (world.keys.has('a') || world.keys.has('arrowleft') || world.keys.has('ф')) world.camera.x += panSpeed;
  if (world.keys.has('d') || world.keys.has('arrowright') || world.keys.has('в')) world.camera.x -= panSpeed;
  if (world.keys.has('w') || world.keys.has('arrowup') || world.keys.has('ц')) world.camera.y += panSpeed;
  if (world.keys.has('s') || world.keys.has('arrowdown') || world.keys.has('ы')) world.camera.y -= panSpeed;

  world.fireTimer = Math.max(0, world.fireTimer - rawDt);
  world.cameraShake = Math.max(0, (world.cameraShake || 0) - rawDt * 42);

  // Step all physical guns (gravity, floor & prop collision, hold hover, bolt blowback)
  for (const gun of world.guns) {
    gun.recoil *= Math.pow(0.001, rawDt);
    gun.boltOffset = Math.max(0, gun.boltOffset - rawDt * 12);
    gun.muzzleFlash = Math.max(0, gun.muzzleFlash - rawDt);

    if (gun.reloadTimer > 0) {
      gun.reloadTimer = Math.max(0, gun.reloadTimer - rawDt);
      if (gun.reloadTimer === 0) {
        const w = WEAPONS.find((item) => item.id === gun.weaponId);
        if (w && w.magSize) gun.ammo = w.magSize;
        updateHud();
      }
    }

    if (world.dragGun && world.dragGun.id === gun.id) {
      gun.x = world.mouseWorld.x;
      gun.y = Math.min(world.floorY - 8, world.mouseWorld.y);
      gun.vx = 0; gun.vy = 0;
    } else if (world.heldGunId === gun.id) {
      // Hovers in air and aims toward cursor
      gun.vx = 0; gun.vy = 0; gun.vrot = 0;
      gun.angle = Math.atan2(world.mouseWorld.y - gun.y, world.mouseWorld.x - gun.x);
    } else {
      gun.vy += 880 * dt;
      gun.x += gun.vx * dt;
      gun.y += gun.vy * dt;
      gun.angle += gun.vrot * dt;
      gun.vx *= 0.992;
      gun.vrot *= 0.96;

      const wRadiusY = 9;
      if (gun.y >= world.floorY - wRadiusY) {
        gun.y = world.floorY - wRadiusY;
        gun.vy = Math.abs(gun.vy) > 65 ? -gun.vy * 0.25 : 0;
        gun.vx *= 0.78;
        gun.vrot *= 0.5;
        const targetFlat = Math.cos(gun.angle) >= 0 ? 0 : Math.PI;
        gun.angle += (targetFlat - gun.angle) * Math.min(1, dt * 14);
      }

      for (const prp of world.props) {
        if (prp.material === 'net') continue;
        const ep = getPropHalfExtents(prp);
        const hw = ep.hw + 14;
        const hh = ep.hh + wRadiusY;
        const dx = gun.x - prp.x;
        const dy = gun.y - prp.y;
        const ox = hw - Math.abs(dx);
        const oy = hh - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (oy < ox) {
            const sy = dy >= 0 ? 1 : -1;
            gun.y += sy * oy;
            if (sy < 0 && gun.vy > 0) {
              gun.vy = Math.abs(gun.vy) > 65 ? -gun.vy * 0.22 : 0;
              gun.vx *= 0.8;
              const targetFlat = Math.cos(gun.angle) >= 0 ? 0 : Math.PI;
              gun.angle += (targetFlat - gun.angle) * Math.min(1, dt * 14);
            } else {
              gun.vy = 0;
            }
          } else {
            const sx = dx >= 0 ? 1 : -1;
            gun.x += sx * ox;
            gun.vx = -gun.vx * 0.3;
          }
        }
      }

      if (gun.x < 22) { gun.x = 22; gun.vx = Math.abs(gun.vx) * 0.3; }
      if (gun.x > world.width - 22) { gun.x = world.width - 22; gun.vx = -Math.abs(gun.vx) * 0.3; }
    }
  }

  // Track smoothed mouse world velocity for prop throwing inertia
  if (rawDt > 0.001) {
    const instVx = (world.mouseWorld.x - world.prevMouseWorld.x) / rawDt;
    const instVy = (world.mouseWorld.y - world.prevMouseWorld.y) / rawDt;
    world.mouseVel.vx = world.mouseVel.vx * 0.55 + instVx * 0.45;
    world.mouseVel.vy = world.mouseVel.vy * 0.55 + instVy * 0.45;
    world.prevMouseWorld.x = world.mouseWorld.x;
    world.prevMouseWorld.y = world.mouseWorld.y;
  }

  if (world.dragProp) {
    dragPropTo(world.dragProp, world.mouseWorld.x, world.mouseWorld.y);
  }

  // Vehicle driving controls (J = left, L = right on vehicle nearest cursor or active)
  if (dt > 0 && (world.keys.has('j') || world.keys.has('l') || world.keys.has('о') || world.keys.has('д'))) {
    const driveDir = (world.keys.has('l') || world.keys.has('д')) ? 1 : -1;
    let bestVeh = null;
    let bestVd = Infinity;
    for (const prp of world.props) {
      if (prp.material === 'vehicle' && prp.vehicleType !== 'zu23') {
        const d = Math.abs(prp.x - world.mouseWorld.x);
        if (d < bestVd) { bestVd = d; bestVeh = prp; }
      }
    }
    if (bestVeh) driveVehicle(bestVeh, driveDir * 5.2);
  }

  // Step Matter.js 2D rigid-body physics & destroy broken props
  stepPropsPhysics(world, dt);
  for (let i = world.props.length - 1; i >= 0; i--) {
    const prp = world.props[i];
    // MOG PVO pickup turret auto-engages drones in the sky
    if (prp.vehicleType === 'mog' && prp.hp > 0 && dt > 0 && world.drones.length > 0) {
      const tx = prp.x - 110 * Math.cos(prp.angle || 0);
      const ty = prp.y - 70;
      let targetDrone = null;
      let bestD = 1450;
      for (const dr of world.drones) {
        if (dr.dead || dr.falling) continue;
        const d = Math.hypot(dr.x - tx, dr.y - ty);
        if (d < bestD) { bestD = d; targetDrone = dr; }
      }
      if (targetDrone) {
        const aim = Math.atan2(targetDrone.y - ty, targetDrone.x - tx);
        prp.turretAngle = aim;
        prp._mogCd = (prp._mogCd || 0) - dt;
        if (prp._mogCd <= 0) {
          prp._mogCd = 0.11 + Math.random() * 0.05;
          const spread = Math.min(0.14, Math.max(0.015, (bestD - 150) / 4800));
          world.fireProjectileFrom(
            tx + Math.cos(aim) * 58,
            ty + Math.sin(aim) * 58,
            aim + (Math.random() - 0.5) * spread,
            'pkm',
            null
          );
        }
      }
    }
    // ZU-23-2 twin 23mm AA flak turret engages drones with airburst shells
    if (prp.vehicleType === 'zu23' && prp.hp > 0 && dt > 0 && world.drones.length > 0) {
      const tx = prp.x;
      const ty = prp.y - 14;
      let targetDrone = null;
      let bestD = 1900;
      for (const dr of world.drones) {
        if (dr.dead || dr.falling) continue;
        const d = Math.hypot(dr.x - tx, dr.y - ty);
        if (d < bestD) { bestD = d; targetDrone = dr; }
      }
      if (targetDrone) {
        const aim = Math.atan2(targetDrone.y - ty, targetDrone.x - tx);
        prp.turretAngle = aim;
        prp._zuCd = (prp._zuCd || 0) - dt;
        if (prp._zuCd <= 0) {
          prp._zuCd = 0.14;
          world.audio.shot('pkm', false);
          const a = aim + (Math.random() - 0.5) * 0.045;
          const spd = 2400;
          world.projectiles.push({
            x: tx + Math.cos(a) * 86,
            y: ty + Math.sin(a) * 86,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            penetration: 3.4,
            energy: 210,
            dismember: 0.4,
            label: '23мм ОФЗТ',
            shooterId: null,
            isFlak: true,
            life: 1.4,
          });
        }
      }
    }

    // Damaged vehicles emit dark smoke
    if (prp.material === 'vehicle' && prp.hp > 0 && prp.hp < prp.maxHp * 0.48 && dt > 0 && Math.random() < 0.16) {
      if (world.dust.length >= 90) world.dust.shift();
      const life = 1.2 + Math.random() * 0.8;
      world.dust.push({
        x: prp.x + (Math.random() - 0.5) * 35,
        y: prp.y - prp.h * 0.25,
        vx: (Math.random() - 0.5) * 28,
        vy: -42 - Math.random() * 35,
        r: 14 + Math.random() * 14,
        dark: true,
        life,
        maxLife: life,
      });
    }

    // Autonomous 82mm mortar & AGS-17 automatic grenade launcher
    if (prp.material === 'artillery' && prp.hp > 0 && dt > 0 && world.aiCombat) {
      if (prp.id === 'ags17') {
        prp._agsCd = (prp._agsCd || 1.2) - dt;
        if (prp._agsCd <= 0) {
          let tgt = null;
          let bestD = 1650;
          for (const p of world.people) {
            if (p.consciousness === 'dead' || p.cardiacArrest || p.inVehicleId != null || p.faction === 'blue') continue;
            const d = Math.hypot(p.pts.chest.x - prp.x, p.pts.chest.y - prp.y);
            if (d > 140 && d < bestD) { bestD = d; tgt = p; }
          }
          if (tgt) {
            prp._agsCd = 2.6;
            for (let b = 0; b < 3; b++) {
              const tx = tgt.pts.chest.x + (Math.random() - 0.5) * 90;
              const ty = tgt.pts.chest.y;
              const vy = -440 - b * 35;
              const tF = (Math.abs(vy) + Math.sqrt(vy * vy + 2 * 650 * Math.max(10, prp.y - ty))) / 650;
              const vx = (tx - prp.x) / Math.max(0.35, tF);
              prp.turretAngle = Math.atan2(vy, vx);
              world.grenades.push({ x: prp.x, y: prp.y - 12, vx, vy, fuse: 4.5, impactDetonate: true });
            }
            world.audio.shot('rpg', false);
            world.log(`АГС-17 #${prp.id}: очередь 3× ВОГ-17 по #${tgt.id}!`);
          } else {
            prp._agsCd = 0.8;
          }
        }
      } else {
        prp._mortarCd = (prp._mortarCd || 1.5) - dt;
        if (prp._mortarCd <= 0) {
          let tgt = null;
          let bestD = 2600;
          for (const p of world.people) {
            if (p.consciousness === 'dead' || p.cardiacArrest || p.inVehicleId != null) continue;
            const d = Math.abs(p.pts.chest.x - prp.x);
            if (d > 260 && d < bestD) { bestD = d; tgt = p; }
          }
          if (tgt) {
            prp._mortarCd = 3.2;
            const mx = prp.x;
            const my = prp.y - 24;
            const vy = -820;
            const gAcc = 650;
            const tx = tgt.pts.chest.x + (Math.random() - 0.5) * 70;
            const ty = tgt.pts.chest.y;
            const tFlight = (Math.abs(vy) + Math.sqrt(vy * vy + 2 * gAcc * Math.max(10, my - ty))) / gAcc;
            const vx = (tx - mx) / Math.max(0.5, tFlight);
            prp.turretAngle = Math.atan2(vy, vx);
            world.audio.shot('rpg', false);
            world.grenades.push({ x: mx, y: my, vx, vy, fuse: 5.0, isMortar: true, impactDetonate: true });
            world.log(`Миномёт #${prp.id}: выстрел по #${tgt.id}!`);
          } else {
            prp._mortarCd = 1.0;
          }
        }
      }
    }

    if (prp.hp <= 0) {
      if (prp.occupantIds?.length > 0) {
        for (const pid of prp.occupantIds) {
          const op = world.people.find((item) => item.id === pid);
          if (op) {
            op.inVehicleId = null;
            for (const pt of Object.values(op.pts)) { pt.x = prp.x; pt.ox = prp.x; }
          }
        }
        prp.occupantIds = [];
      }
      world.spawnDebris(prp);
      world.spawnDust(prp.x, prp.y, 8);
      if (prp.material === 'barrel') {
        explodeAt(prp.x, prp.y, 165, 22);
        world.spawnFire(prp.x, 5);
        world.log('Взорвалась бочка с топливом!');
      } else if (prp.material === 'ammo') {
        explodeAt(prp.x, prp.y, 180, 36);
        world.log('Детонировал ящик с боеприпасами!');
      } else if (prp.material === 'vehicle') {
        explodeAt(prp.x, prp.y, 220, 36, true);
        world.log(`Уничтожена техника: ${prp.name}!`);
      } else if (prp.material === 'glass') {
        world.audio.glassBreak();
      } else {
        world.audio.crumble();
        world.spawnSparks(prp.x, prp.y, 8);
      }
      if (world.dragProp === prp) world.dragProp = null;
      removePropBody(prp, world);
      world.props.splice(i, 1);
    }
  }

  if (world.mouse.down && world.mode === 'shoot' && world.fireTimer <= 0 && world.heldGunId !== null) {
    const held = world.guns.find((g) => g.id === world.heldGunId);
    if (held && held.auto) triggerPrimaryAction();
  }

  // Drag ragdoll point smoothly without flinging on release
  if (world.dragState) {
    const pt = world.dragState.person.pts[world.dragState.key];
    const dx = (world.mouseWorld.x - pt.x) * 0.35;
    const dy = (world.mouseWorld.y - pt.y) * 0.35;
    pt.x += dx;
    pt.y += dy;
    pt.ox = pt.x - dx * 0.35;
    pt.oy = pt.y - dy * 0.35;
  }

  // Step people (seated crew stay inside vehicle & protected from light small-arms)
  for (const p of world.people) {
    if (p.inVehicleId != null) {
      const veh = world.props.find((pr) => pr.id === p.inVehicleId);
      if (!veh) {
        p.inVehicleId = null;
      } else {
        for (const pt of Object.values(p.pts)) {
          pt.x = veh.x; pt.ox = veh.x;
          pt.y = veh.y; pt.oy = veh.y;
        }
        stepPhysiology(p, dt, world);
        continue;
      }
    }
    stepRagdoll(p, dt, world);
    stepPhysiology(p, dt, world);
    if (world.aiSelfAid) stepSelfAidAI(p, dt, world);
    const busyHealing = p.isMedic && world.aiSelfAid ? stepMedicAI(p, world.people, dt, world) : false;
    if (world.aiCombat && !busyHealing) stepCombatAI(p, world.people, dt, world);
  }

  // Step projectiles with sub-stepping so high-velocity bullets never tunnel through limbs
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    const subSteps = 6;
    const subDt = dt / subSteps;
    let remove = false;

    for (let step = 0; step < subSteps; step++) {
      const prevX = pr.x;
      const prevY = pr.y;
      pr.x += pr.vx * subDt;
      pr.y += pr.vy * subDt;
      pr.vy += 120 * subDt;
      pr.life -= subDt;

      if (pr.life <= 0 || pr.x < 0 || pr.x > world.width || pr.y > world.floorY) {
        remove = true;
        break;
      }

      if (pr.isFlak && world.drones.length > 0) {
        let flakBurst = false;
        for (const dr of world.drones) {
          if (dr.dead || dr.falling) continue;
          if (Math.hypot(pr.x - dr.x, pr.y - dr.y) <= dr.spec.radius + 38) {
            explodeAt(pr.x, pr.y, 95, 14);
            remove = true;
            flakBurst = true;
            break;
          }
        }
        if (flakBurst) break;
      }

      if (hitDronesWithProjectile(world, prevX, prevY, pr.x, pr.y, pr, explodeAt)) {
        remove = true;
        break;
      }

      // Check prop collisions (wood penetration, concrete, steel reflection ricochet, glass, barrel)
      let hitProp = false;
      for (const prp of world.props) {
        const rLim = (prp.w + prp.h) * 0.55;
        if (Math.abs(pr.x - prp.x) > rLim || Math.abs(pr.y - prp.y) > rLim) continue;
        const a = prp.angle || 0;
        const cos = Math.cos(-a);
        const sin = Math.sin(-a);
        const rx = pr.x - prp.x;
        const ry = pr.y - prp.y;
        const lx = rx * cos - ry * sin;
        const ly = rx * sin + ry * cos;
        if (
          Math.abs(lx) <= prp.w * 0.5 &&
          Math.abs(ly) <= prp.h * 0.5
        ) {
          prp.vrot = (prp.vrot || 0) + Math.sign(pr.vx || 1) * (ly / (prp.h || 40)) * 0.6;
          wakePropBody(prp);
          if (!prp.bulletHoles) prp.bulletHoles = [];
          if (prp.material !== 'net' && prp.material !== 'glass' && prp.bulletHoles.length < 24) {
            prp.bulletHoles.push({ x: lx, y: ly, r: pr.penetration > 4 ? 2.3 : 1.5 });
          }
          const dmgMult = prp.material === 'glass' ? 1.0
            : prp.material === 'barrel' ? 0.18
            : prp.material === 'wood' ? 0.09
            : prp.material === 'concrete' ? 0.045
            : 0.02;
          prp.hp -= pr.energy * dmgMult;
          if (prp.material === 'net') {
            prp.hp -= pr.energy * 0.01;
            pr.x += Math.sign(pr.vx || 1) * (prp.w * 0.6);
            hitProp = true;
          } else if (prp.material === 'steel') {
            // Reflection ricochet off vertical shield face
            pr.vx *= -0.78;
            pr.vy += (Math.random() - 0.5) * 260;
            pr.energy *= 0.65;
            world.spawnSparks(pr.x, pr.y, 6);
            world.audio.ricochet();
            pr.x += Math.sign(pr.vx) * 6;
            hitProp = true;
          } else if (pr.penetration > prp.penetrationCost) {
            pr.penetration -= prp.penetrationCost;
            pr.energy *= prp.energyMult;
            world.spawnSparks(pr.x, pr.y, 4);
            pr.x += Math.sign(pr.vx) * (prp.w * 0.55);
          } else {
            world.spawnSparks(pr.x, pr.y, 5);
            remove = true;
            hitProp = true;
          }
          break;
        }
      }
      if (remove) break;
      if (hitProp) continue;

      let hitThisSubstep = false;
      for (const p of world.people) {
        if (p.inVehicleId != null) continue;
        if (pr.shooterId && p.id === pr.shooterId) continue;
        if (pr.shooterFaction && pr.shooterFaction !== 'neutral' && p.faction === pr.shooterFaction) continue;
        const ch = p.pts.chest;
        if (ch && (Math.abs(pr.x - ch.x) > 130 || Math.abs(pr.y - ch.y) > 140)) continue;
        // Suppression check when bullet whizzes near head
        if (Math.hypot(pr.x - p.pts.head.x, pr.y - p.pts.head.y) < 58) {
          p.suppression = Math.min(1, p.suppression + 0.14);
        }
        for (const seg of p.segments) {
          if (seg.severed) continue;
          const a = p.pts[seg.a];
          const b = p.pts[seg.b];
          const res = pointToSegmentDist(pr.x, pr.y, a.x, a.y, b.x, b.y);
          if (res.d <= seg.radius + 3) {
            const spd = Math.hypot(pr.vx, pr.vy) || 1;
            const impact = applyBallisticImpact(p, seg.id, res.t, res.cx, res.cy, pr.vx / spd, pr.vy / spd, pr, world, res.d);
            if (impact?.ricochet) {
              pr.vx *= -0.55;
              pr.vy = -Math.abs(pr.vy) - 180;
              pr.energy *= 0.4;
            } else if (!impact?.through) {
              remove = true;
            } else {
              pr.energy *= 0.55;
              pr.penetration *= 0.65;
            }
            hitThisSubstep = true;
            break;
          }
        }
        if (hitThisSubstep || remove) break;
      }
      if (remove) break;
    }

    if (remove) world.projectiles.splice(i, 1);
  }

  // Step grenades, RPG, Javelin & Mortar shells
  for (let i = world.grenades.length - 1; i >= 0; i--) {
    const g = world.grenades[i];
    let hitSomething = false;
    if (g.isManpads) {
      // Homing ground-to-air missile tracks helicopters or drones, climbing over tall buildings in its path
      const airTarget = world.helicopters[0] || world.drones.find((d) => !d.dead && !d.falling);
      if (airTarget) {
        const dx = airTarget.x - g.x;
        const dy = airTarget.y - g.y;
        const dist = Math.hypot(dx, dy) || 1;
        const highAhead = getHighestObstacleTopAhead(world, g.x, Math.sign(dx) || 1, Math.min(380, Math.abs(dx)));
        let aimY = airTarget.y;
        if (dist > 140 && highAhead < g.y + 40 && highAhead < airTarget.y + 80) {
          aimY = Math.min(aimY, highAhead - 110);
        }
        const ady = aimY - g.y;
        const adist = Math.hypot(dx, ady) || 1;
        g.vx = (dx / adist) * 920;
        g.vy = (ady / adist) * 920;
        if (dist < 32) {
          hitSomething = true;
          if (world.helicopters.includes(airTarget)) {
            airTarget.hp -= 520;
            world.log('ПЗРК «Игла» попал в вертолёт Ми-24!');
          } else {
            detonateDrone(world, airTarget, explodeAt, false);
          }
        }
      }
      if (Math.random() < 0.65 && world.sparks.length < 160) {
        world.sparks.push({ x: g.x, y: g.y, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, size: 3, color: '#fbbf24', life: 0.25 });
      }
    }
    if (g.isJavelin) {
      const highAhead = getHighestObstacleTopAhead(world, g.x, Math.sign(g.targetX - g.x) || 1, 480);
      if (g.climbTimer > 0) {
        g.climbTimer -= dt;
        if (g.y > highAhead - 140) {
          g.climbTimer = Math.max(g.climbTimer, 0.08);
          g.vy = Math.min(g.vy, -560);
        }
      } else if (!g.diving) {
        g.diving = true;
        const dx = g.targetX - g.x;
        const dy = g.targetY - g.y;
        const dist = Math.hypot(dx, dy) || 1;
        g.vx = (dx / dist) * 960;
        g.vy = (dy / dist) * 960;
      }
    }
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (!g.isRpg) g.vy += 650 * dt;
    g.fuse -= dt;

    if (g.fuse <= 0 || g.y >= world.floorY - 4 || g.x < 10 || g.x > world.width - 10) hitSomething = true;
    if ((g.isRpg || g.isMolotov || g.impactDetonate) && !hitSomething && !(g.isJavelin && g.climbTimer > 0)) {
      for (const p of world.people) {
        if (p.inVehicleId != null) continue;
        if (findHitSegment(p, g.x, g.y, 14)) {
          hitSomething = true;
          break;
        }
      }
      if (!hitSomething) {
        for (const prp of world.props) {
          if (Math.abs(g.x - prp.x) <= prp.w * 0.5 && Math.abs(g.y - prp.y) <= prp.h * 0.5) {
            if (g.isJavelin) prp.hp -= 1900; // massive top-attack shaped charge vs armor
            hitSomething = true;
            break;
          }
        }
      }
    }

    if (!g.isRpg && !g.isMolotov && !g.impactDetonate && g.y >= world.floorY - 4 && g.fuse > 0) {
      g.y = world.floorY - 4;
      g.vy *= -0.45;
      g.vx *= 0.72;
      hitSomething = false;
    }

    if (hitSomething) {
      if (g.isCluster) {
        world.audio.droneDrop();
        world.spawnSparks(g.x, g.y, 10);
        for (let k = -2; k <= 3; k++) {
          world.grenades.push({
            x: g.x + k * 8,
            y: g.y,
            vx: g.vx + k * 75,
            vy: Math.max(60, g.vy + 40 + Math.abs(k) * 20),
            fuse: 2.2,
            isRpg: false,
            impactDetonate: true,
          });
        }
        world.log('Кассетный контейнер раскрылся на 6 суббоеприпасов!');
      } else if (g.isSmoke) {
        world.audio.crumble();
        world.smokes.push({ x: g.x, y: Math.min(world.floorY - 28, g.y), r: 165, life: 14, maxLife: 14 });
        world.log('Поставлена дымовая завеса (слепит ИИ и БПЛА)!');
      } else if (g.isMolotov) {
        world.audio.explosion();
        world.spawnFire(g.x, 5);
        for (const p of world.people) {
          if (Math.abs(p.pts.chest.x - g.x) < 75) p.burningTimer = 6.5;
        }
        world.log('Коктейль Молотова: разлив огня!');
      } else if (g.isThermobaric) {
        explodeAt(g.x, Math.min(world.floorY - 6, g.y), 260, 18, true);
        world.log('Термобарический взрыв!');
      } else if (g.isJavelin) {
        explodeAt(g.x, Math.min(world.floorY - 6, g.y), 215, 40, false);
        world.log('Попадание ПТУР «Джавелин»!');
      } else {
        explodeAt(g.x, Math.min(world.floorY - 6, g.y), g.isRpg ? 185 : g.isMortar ? 195 : 140, g.isRpg || g.isMortar ? 32 : 24);
      }
      world.grenades.splice(i, 1);
    }
  }

  // Step drones & update continuous spatial drone rotor/engine audio
  stepDrones(world, dt, explodeAt);
  world.audio.updateDronesAudio(world);

  // Step tank Arena APS & vehicle cook-off ammo detonation
  for (const prp of world.props) {
    if (prp.material === 'vehicle' && (prp.vehicleType === 'tank' || prp.vehicleType === 'btr') && prp.hp > 0 && prp.hp < prp.maxHp * 0.25) {
      if (!prp._cookOff && !prp.turretBlown) {
        prp._cookOff = true;
        prp._cookOffTimer = 2.0;
        if (prp.occupantIds?.length > 0) {
          for (const pid of prp.occupantIds) {
            const op = world.people.find((item) => item.id === pid);
            if (op) {
              op.inVehicleId = null;
              for (const pt of Object.values(op.pts)) { pt.x = prp.x - 160; pt.ox = prp.x - 160; }
            }
          }
          prp.occupantIds = [];
          world.log(`Экипаж покидает горящую технику (${prp.name})!`);
        }
        world.log(`Возгорание БК: ${prp.name}!`);
      }
      if (prp._cookOff && dt > 0) {
        prp._cookOffTimer -= dt;
        if (Math.random() < 0.45) world.spawnSparks(prp.x, prp.y - 60, 4);
        if (prp._cookOffTimer <= 0) {
          prp._cookOff = false;
          prp.turretBlown = true;
          prp.hp = 0;
          world.debris.push({
            x: prp.x, y: prp.y - 95,
            vx: (Math.random() - 0.5) * 180, vy: -640,
            w: 110, h: 36, rot: 0, vrot: 4.5,
            color: '#252e23', life: 6.5,
          });
          explodeAt(prp.x, prp.y - 40, 260, 42, true);
          world.log(`ДЕТОНАЦИЯ БК: сорвало башню ${prp.name}!`);
        }
      }
    }
    if (prp.vehicleType !== 'tank' || prp.hp <= 0) continue;
    prp.apsCd = Math.max(0, (prp.apsCd || 0) - dt);
    if (prp.apsCd <= 0) {
      let intercepted = false;
      for (const dr of world.drones) {
        if (dr.dead || dr.falling) continue;
        if (Math.hypot(dr.x - prp.x, dr.y - prp.y) < 195) {
          prp.apsCd = 3.5;
          world.audio.eraTrigger();
          detonateDrone(world, dr, explodeAt, true);
          world.log('КАЗ «Арена» танка сбил подлетающий БПЛА!');
          intercepted = true;
          break;
        }
      }
      if (!intercepted) {
        for (let gi = world.grenades.length - 1; gi >= 0; gi--) {
          const gr = world.grenades[gi];
          if ((gr.isRpg || gr.isJavelin) && Math.hypot(gr.x - prp.x, gr.y - prp.y) < 185) {
            prp.apsCd = 3.5;
            world.spawnSparks(gr.x, gr.y, 14);
            world.audio.eraTrigger();
            world.grenades.splice(gi, 1);
            world.log('КАЗ «Арена» танка перехватил ПТУР/РПГ!');
            break;
          }
        }
      }
    }
  }

  // Step dense smoke screens
  for (let i = world.smokes.length - 1; i >= 0; i--) {
    const sm = world.smokes[i];
    sm.life -= dt;
    sm.r = Math.min(220, sm.r + dt * 8);
    if (sm.life <= 0) world.smokes.splice(i, 1);
  }

  // Step attack helicopters (Mi-24 support)
  for (let i = world.helicopters.length - 1; i >= 0; i--) {
    const h = world.helicopters[i];
    h.life -= dt;
    h.rotorPhase = (h.rotorPhase || 0) + dt * 28;
    h.gunCd = Math.max(0, h.gunCd - dt);
    h.rocketCd = Math.max(0, h.rocketCd - dt);
    if (h.x < 180) h.facing = 1;
    if (h.x > world.width - 180) h.facing = -1;
    const heliRoof = getHighestObstacleTopAhead(world, h.x, h.facing, 580);
    const targetHeliY = Math.max(85, Math.min(world.floorY - 380, heliRoof - 175));
    h.x += h.facing * 155 * dt;
    h.y += (targetHeliY - h.y) * Math.min(1, dt * 2.2) + Math.sin(h.rotorPhase * 0.08) * 16 * dt;

    let tgt = null;
    let bestHd = 1100;
    for (const p of world.people) {
      if (p.faction !== 'red' || p.consciousness === 'dead' || p.cardiacArrest) continue;
      const d = Math.hypot(p.pts.chest.x - h.x, p.pts.chest.y - h.y);
      if (d < bestHd) { bestHd = d; tgt = p.pts.chest; }
    }
    if (tgt) {
      h.facing = tgt.x >= h.x ? 1 : -1;
      const ang = Math.atan2(tgt.y - h.y, tgt.x - h.x);
      if (h.gunCd <= 0) {
        h.gunCd = 0.14;
        world.audio.shot('pkm', false);
        world.projectiles.push({
          x: h.x + h.facing * 58,
          y: h.y + 14,
          vx: Math.cos(ang) * 1450,
          vy: Math.sin(ang) * 1450,
          energy: 145,
          penetration: 4.5,
          shooterFaction: 'blue',
          life: 1.8,
        });
      }
      if (h.rocketCd <= 0) {
        h.rocketCd = 3.2;
        world.audio.shot('rpg', false);
        world.grenades.push({
          x: h.x,
          y: h.y + 16,
          vx: Math.cos(ang) * 820,
          vy: Math.sin(ang) * 820,
          fuse: 3.0,
          isRpg: true,
          impactDetonate: true,
        });
      }
    }
    if (h.hp <= 0 || h.life <= 0) {
      if (h.hp <= 0) explodeAt(h.x, h.y, 210, 30, true);
      world.helicopters.splice(i, 1);
    }
  }

  // Step Wave Defense mode
  if (world.waveMode && dt > 0) {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) {
      const wn = world.waveNumber;
      const count = 2 + wn;
      for (let k = 0; k < count; k++) {
        const sideX = k % 2 === 0 ? 120 + k * 45 : world.width - 120 - k * 45;
        spawnDummy('red', Math.max(80, Math.min(world.width - 80, sideX)));
      }
      if (wn >= 2) {
        const dType = wn >= 3 ? 'fpv_fiber' : 'fpv_kamikaze';
        world.drones.push(createDrone(world, dType, 180, world.floorY - 360));
      }
      if (wn >= 4) {
        const veh = createProp('btr80', world.width - 360, world.floorY - 123, world);
        if (veh) world.props.push(veh);
      }
      world.audio.siren();
      world.log(`ВОЛНА #${wn}: враг наступает (${count} бойцов${wn >= 2 ? ' + БПЛА' : ''}${wn >= 4 ? ' + БТР' : ''})!`);
      world.waveNumber++;
      world.waveTimer = 28;
    }
  }

  // Step mines
  for (let i = world.mines.length - 1; i >= 0; i--) {
    const m = world.mines[i];
    let triggered = false;
    for (const p of world.people) {
      for (const key of Object.keys(p.pts)) {
        const pt = p.pts[key];
        if (pt.y > world.floorY - 20 && pt.x > m.x - 14 && pt.x < m.x + 65) {
          triggered = true;
          break;
        }
      }
      if (triggered) break;
    }
    if (triggered) {
      world.log('Сработала мина-растяжка!');
      explodeAt(m.x, world.floorY - 8, 150, 26);
      world.mines.splice(i, 1);
    }
  }

  // Step blood particles & puddles
  for (let i = world.bloodParticles.length - 1; i >= 0; i--) {
    const b = world.bloodParticles[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 580 * dt;
    b.life -= dt;
    if (b.y >= world.floorY) {
      const existing = world.puddles.find((pd) => Math.abs(pd.x - b.x) < 16);
      if (existing) {
        existing.rx = Math.min(48, existing.rx + 0.8);
      } else if (world.puddles.length < 60) {
        world.puddles.push({ x: b.x, rx: 4, arterial: b.arterial });
      }
      world.bloodParticles.splice(i, 1);
    } else if (b.life <= 0) {
      world.bloodParticles.splice(i, 1);
    }
  }

  // Step sparks/gibs
  for (let i = world.sparks.length - 1; i >= 0; i--) {
    const s = world.sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 480 * dt;
    s.life -= dt;
    if (s.y >= world.floorY) {
      s.y = world.floorY;
      s.vy *= -0.3;
      s.vx *= 0.6;
    }
    if (s.life <= 0) world.sparks.splice(i, 1);
  }

  // Step structural debris
  for (let i = world.debris.length - 1; i >= 0; i--) {
    const db = world.debris[i];
    db.vy += 820 * dt;
    db.x += db.vx * dt;
    db.y += db.vy * dt;
    db.rot += db.vrot * dt;
    db.life -= dt;
    if (db.y >= world.floorY - 3) {
      db.y = world.floorY - 3;
      db.vy = Math.abs(db.vy) > 50 ? -db.vy * 0.25 : 0;
      db.vx *= 0.72;
      db.vrot *= 0.5;
    }
    if (db.life <= 0) world.debris.splice(i, 1);
  }

  // Step dust clouds
  for (let i = world.dust.length - 1; i >= 0; i--) {
    const du = world.dust[i];
    du.x += du.vx * dt;
    du.y += du.vy * dt;
    du.r += 18 * dt;
    du.vx *= 0.96;
    du.life -= dt;
    if (du.life <= 0) world.dust.splice(i, 1);
  }

  for (let i = world.casings.length - 1; i >= 0; i--) {
    const c = world.casings[i];
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 640 * dt;
    c.rot += c.vrot * dt;
    c.life -= dt;
    if (c.y >= world.floorY - 2) {
      c.y = world.floorY - 2;
      c.vy *= -0.35;
      c.vx *= 0.65;
      c.vrot *= 0.4;
    }
    if (c.life <= 0) world.casings.splice(i, 1);
  }

  for (let i = world.mags.length - 1; i >= 0; i--) {
    const m = world.mags[i];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.vy += 640 * dt;
    m.rot += m.vrot * dt;
    m.life -= dt;
    if (m.y >= world.floorY - 4) {
      m.y = world.floorY - 4;
      m.vy *= -0.25;
      m.vx *= 0.6;
      m.vrot *= 0.2;
    }
    if (m.life <= 0) world.mags.splice(i, 1);
  }

  for (let i = world.fires.length - 1; i >= 0; i--) {
    const f = world.fires[i];
    f.life -= dt;
    for (const p of world.people) {
      if (Math.abs(p.pts.footL.x - f.x) < f.r + 14 && p.pts.footL.y > world.floorY - 25) {
        p.burningTimer = Math.max(p.burningTimer, 4.0);
      }
    }
    if (f.life <= 0) world.fires.splice(i, 1);
  }

  for (let i = world.flashes.length - 1; i >= 0; i--) {
    world.flashes[i].life -= dt;
    if (world.flashes[i].life <= 0) world.flashes.splice(i, 1);
  }

  renderWorld(ctx, world);

  uiSyncAcc += rawDt;
  if (uiSyncAcc >= 0.08) {
    uiSyncAcc = 0;
    updateMonitor();
    const sel = world.people.find((p) => p.id === world.selectedPersonId);
    renderECG(ecgCanvas, sel);
  }

  requestAnimationFrame(tick);
}

renderWeaponsUI();
refreshArmorUI();
renderMedUI();
renderPropsUI();
setupDocs();
initYandexSDK();
updateHud();
requestAnimationFrame(tick);
