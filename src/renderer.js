import { getTextures } from './textures.js';

export function renderWorld(ctx, world) {
  const textures = getTextures(ctx);
  const { width, floorY, xrayMode, camera } = world;
  const vw = world.viewWidth || width;
  const vh = world.viewHeight || world.height;

  // Background & parallax skyline (outside camera transform)
  if (world.thermalMode) {
    ctx.fillStyle = '#040a1a';
    ctx.fillRect(0, 0, vw, vh);
  } else if (xrayMode) {
    ctx.fillStyle = '#04080f';
    ctx.fillRect(0, 0, vw, vh);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    if (world.nightMode) {
      sky.addColorStop(0, '#020510');
      sky.addColorStop(1, '#081024');
    } else {
      sky.addColorStop(0, '#080d16');
      sky.addColorStop(1, '#121a28');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Distant parallax industrial / city silhouette
    const pxOffset = (camera.x * 0.18) % 420;
    const horizonY = Math.max(vh * 0.45, Math.min(vh * 0.92, floorY * camera.zoom + camera.y));
    ctx.fillStyle = world.nightMode ? 'rgba(6, 10, 22, 0.85)' : 'rgba(15, 23, 42, 0.55)';
    for (let sx = pxOffset - 420; sx < vw + 420; sx += 140) {
      const idx = Math.abs(Math.round((sx - pxOffset) / 140));
      const bh = 38 + ((idx * 53) % 85);
      const bw = 62 + ((idx * 31) % 46);
      ctx.fillRect(sx, horizonY - bh, bw, bh + vh);
      if (idx % 3 === 0) ctx.fillRect(sx + bw * 0.45, horizonY - bh - 26, 7, 26);
    }
  }

  ctx.save();
  const shakeX = world.cameraShake ? (Math.random() - 0.5) * world.cameraShake : 0;
  const shakeY = world.cameraShake ? (Math.random() - 0.5) * world.cameraShake : 0;
  ctx.translate(camera.x + shakeX, camera.y + shakeY);
  ctx.scale(camera.zoom, camera.zoom);

  // Camera frustum bounds in world coordinates for culling
  const cullPad = 180;
  const viewLeft = -camera.x / camera.zoom - cullPad;
  const viewRight = (vw - camera.x) / camera.zoom + cullPad;
  const viewTop = -camera.y / camera.zoom - cullPad;
  const viewBottom = (vh - camera.y) / camera.zoom + cullPad;

  // Subtle lab grid (culled to visible viewport)
  ctx.strokeStyle = xrayMode ? 'rgba(56, 189, 248, 0.065)' : 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1 / camera.zoom;
  const grid = 40;
  const gxStart = Math.max(-200, Math.floor(viewLeft / grid) * grid);
  const gxEnd = Math.min(width + 200, Math.ceil(viewRight / grid) * grid);
  const gyStart = Math.max(-400, Math.floor(viewTop / grid) * grid);
  const gyEnd = Math.min(floorY, Math.ceil(viewBottom / grid) * grid);
  ctx.beginPath();
  for (let x = gxStart; x <= gxEnd; x += grid) {
    ctx.moveTo(x, gyStart);
    ctx.lineTo(x, gyEnd);
  }
  for (let y = gyStart; y < gyEnd; y += grid) {
    ctx.moveTo(gxStart, y);
    ctx.lineTo(gxEnd, y);
  }
  ctx.stroke();

  // Map boundary markers
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
  ctx.lineWidth = 2 / camera.zoom;
  ctx.beginPath();
  ctx.moveTo(15, -200);
  ctx.lineTo(15, floorY);
  ctx.moveTo(width - 15, -200);
  ctx.lineTo(width - 15, floorY);
  ctx.stroke();

  // Floor
  ctx.fillStyle = textures.asphalt || '#11161f';
  ctx.fillRect(-400, floorY, width + 800, 500);
  ctx.strokeStyle = '#2d3748';
  ctx.lineWidth = 2 / camera.zoom;
  ctx.beginPath();
  ctx.moveTo(-400, floorY);
  ctx.lineTo(width + 400, floorY);
  ctx.stroke();

  // Explosion scorch craters on floor
  if (world.scorchMarks) {
    for (const sc of world.scorchMarks) {
      ctx.fillStyle = 'rgba(9, 11, 16, 0.72)';
      ctx.beginPath();
      ctx.ellipse(sc.x, floorY + 2, sc.rx, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Floor blood puddles
  for (const puddle of world.puddles) {
    ctx.fillStyle = puddle.arterial ? 'rgba(185, 28, 28, 0.78)' : 'rgba(95, 14, 18, 0.85)';
    ctx.beginPath();
    ctx.ellipse(puddle.x, floorY + 2, puddle.rx, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mines / Tripwires
  for (const m of world.mines) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(m.x - 10, floorY - 6, 20, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(m.x - 2, floorY - 8, 4, 2);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(m.x, floorY - 5);
    ctx.lineTo(m.x + 65, floorY - 5);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Grenades, RPGs, Javelin, MANPADS & Mortar shells
  for (const g of world.grenades) {
    if (g.isJavelin || g.isManpads) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(Math.atan2(g.vy, g.vx));
      ctx.fillStyle = g.isManpads ? '#cbd5e1' : '#e2e8f0';
      ctx.fillRect(-13, -2.5, 26, 5);
      ctx.fillStyle = g.isManpads ? '#ef4444' : '#38bdf8';
      ctx.fillRect(10, -2.5, 4, 5); // seeker nose cone
      ctx.fillStyle = '#475569';
      ctx.fillRect(-12, -5.5, 4, 11); // tail fins
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(-15, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(-14, 0, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (g.isRpg) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(Math.atan2(g.vy, g.vx));
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(-11, -3, 18, 6);
      ctx.beginPath(); ctx.moveTo(7, -4); ctx.lineTo(14, 0); ctx.lineTo(7, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(-13, 0, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (g.isMortar) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(Math.atan2(g.vy, g.vx));
      ctx.fillStyle = '#4d7c0f';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-8, -3, 3, 6);
      ctx.restore();
    } else {
      ctx.fillStyle = g.isRpg ? '#65a30d' : '#4d7c0f';
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.isRpg ? 6 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Drones (FPV, VOG-drop, Heavy Hexacopter, Lancet, Shahed)
  if (world.drones) {
    for (const d of world.drones) {
      // Patrol scan cone (angled forward into distance) / target lock indicator
      if (!d.falling && d.state === 'patrol') {
        const lookDir = Math.cos(d.angle) >= 0 ? 1 : -1;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.055)';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + lookDir * 55, Math.min(world.floorY, d.y + 390));
        ctx.lineTo(d.x + lookDir * 440, Math.min(world.floorY, d.y + 340));
        ctx.closePath();
        ctx.fill();
      } else if (!d.falling && d.state === 'diving' && d.lockedTargetId) {
        const tgt = world.people.find((p) => p.id === d.lockedTargetId);
        if (tgt) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.lineWidth = 1 / world.camera.zoom;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(tgt.pts.chest.x, tgt.pts.chest.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      if (d.spec.fiberOptic && d.spawnX != null) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.lineWidth = 1.1 / world.camera.zoom;
        ctx.beginPath();
        ctx.moveTo(d.spawnX, d.spawnY);
        ctx.quadraticCurveTo((d.spawnX + d.x) * 0.5, Math.max(d.spawnY, d.y) + 45, d.x, d.y);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);

      if (d.type === 'geran5') {
        ctx.scale(2.25, 2.25);
        // Geran-5 jet-powered stealth delta-wing UAV
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(30, 0);
        ctx.lineTo(10, -5);
        ctx.lineTo(-18, -22);
        ctx.lineTo(-22, -20);
        ctx.lineTo(-16, -6);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-16, 6);
        ctx.lineTo(-22, 20);
        ctx.lineTo(-18, 22);
        ctx.lineTo(10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Dorsal turbojet intake & exhaust nozzle
        ctx.fillStyle = '#334155';
        ctx.fillRect(-19, -3.5, 38, 7);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-23, -3, 5, 6);
        // Afterburner jet flame (blue-white core + orange plume)
        const flame = 10 + Math.random() * 7;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.beginPath();
        ctx.moveTo(-23, -2.5); ctx.lineTo(-23 - flame, 0); ctx.lineTo(-23, 2.5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.95)';
        ctx.beginPath();
        ctx.moveTo(-23, -1.4); ctx.lineTo(-23 - flame * 0.55, 0); ctx.lineTo(-23, 1.4);
        ctx.closePath(); ctx.fill();
      } else if (d.type === 'shahed') {
        ctx.scale(2.15, 2.15);
        // Realistic Shahed-136 / Geran-2 delta wing
        ctx.fillStyle = '#272c35';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(28, 0);
        ctx.lineTo(8, -6);
        ctx.lineTo(-20, -21);
        ctx.lineTo(-17, -7);
        ctx.lineTo(-21, 0);
        ctx.lineTo(-17, 7);
        ctx.lineTo(-20, 21);
        ctx.lineTo(8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Wingtip stabilizers
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-20, -22, 6, 3);
        ctx.fillRect(-20, 19, 6, 3);
        // Fuselage spine & pusher prop
        ctx.fillStyle = '#334155';
        ctx.fillRect(-16, -3, 36, 6);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(-19, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-22, -8 * Math.sin(d.rotorPhase));
        ctx.lineTo(-22, 8 * Math.sin(d.rotorPhase));
        ctx.stroke();
      } else if (d.type === 'lancet') {
        ctx.scale(1.75, 1.75);
        // Lancet loitering munition with double X-wings + optical seeker nose
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-18, -2.8, 36, 5.6, 2);
        ctx.fill();
        ctx.stroke();
        // Seeker glass
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(15, -1.8, 3.5, 3.6);
        // Front & rear X wings
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(6, 0); ctx.lineTo(-5, -15);
        ctx.moveTo(6, 0); ctx.lineTo(-5, 15);
        ctx.moveTo(-10, 0); ctx.lineTo(-17, -10);
        ctx.moveTo(-10, 0); ctx.lineTo(-17, 10);
        ctx.stroke();
      } else if (d.type === 'heavy_hex' || d.type === 'cluster_hex') {
        ctx.scale(1.45, 1.45);
        // Heavy Hexacopter (Baba-Yaga)
        ctx.rotate(-d.angle * 0.8);
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-24, -6); ctx.lineTo(24, -6);
        ctx.stroke();
        ctx.fillRect(-13, -9, 26, 10);
        // Thermal gimbal camera
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(9, 2, 3, 0, Math.PI * 2); ctx.fill();
        // 3 pairs of blurred rotor discs
        const rLen = 8 * Math.abs(Math.sin(d.rotorPhase));
        for (const rx of [-24, 0, 24]) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
          ctx.fillRect(rx - 9, -12, 18, 3);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rx - rLen, -11); ctx.lineTo(rx + rLen, -11);
          ctx.stroke();
        }
        // Remaining mortar bombs
        ctx.fillStyle = '#4d7c0f';
        for (let b = 0; b < d.payloadLeft; b++) {
          ctx.beginPath();
          ctx.arc(-7 + b * 7, 7, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Realistic Carbon FPV Quadcopter (Kamikaze / VOG-drop / Fiber-optic)
        const tilt = Math.max(-0.55, Math.min(0.55, d.vx * 0.0012));
        ctx.rotate(-d.angle + tilt);
        ctx.scale(0.82, 0.82);
        // Carbon arms + motors
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-14, -2); ctx.lineTo(14, -2);
        ctx.stroke();
        // Carbon top/bottom plates
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8, -4, 16, 5);
        // FPV camera lens + VTX antenna
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(6, -3.5, 3, 3);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-9, -10); ctx.stroke();
        ctx.fillStyle = d.state === 'diving' ? '#ef4444' : '#22c55e';
        ctx.beginPath(); ctx.arc(-9, -10, 1.5, 0, Math.PI * 2); ctx.fill();
        // Motor bells & spinning rotor blur
        const rLen = 7 * Math.abs(Math.sin(d.rotorPhase));
        for (const rx of [-14, 14]) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(rx - 2, -5.5, 4, 3.5);
          ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
          ctx.fillRect(rx - 7, -7.5, 14, 2);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(rx - rLen, -6.5); ctx.lineTo(rx + rLen, -6.5);
          ctx.stroke();
        }
        // Zip-tied RPG/VOG warhead underneath
        if (d.type === 'fpv_kamikaze') {
          ctx.fillStyle = '#3f6212';
          ctx.fillRect(-9, 2, 16, 4.5);
          ctx.beginPath();
          ctx.moveTo(7, 1); ctx.lineTo(14, 4.2); ctx.lineTo(7, 7.5);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.fillRect(-3, 1.5, 1.5, 5);
          ctx.fillRect(2, 1.5, 1.5, 5);
        } else if (d.payloadLeft > 0) {
          ctx.fillStyle = '#4d7c0f';
          ctx.fillRect(-4, 2, 8, 5);
        }
      }
      ctx.restore();

      // Drone HUD tag + HP bar
      if (d.jammed) {
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('РЭБ!', d.x, d.y - d.spec.radius - 15);
      }
      if (d.hp < d.maxHp || d.controlMode === 'manual') {
        const bw = 28;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(d.x - bw * 0.5, d.y - d.spec.radius - 11, bw, 3);
        ctx.fillStyle = d.falling ? '#ef4444' : '#38bdf8';
        ctx.fillRect(d.x - bw * 0.5, d.y - d.spec.radius - 11, bw * Math.max(0, d.hp / d.maxHp), 3);
      }
    }
  }

  // Props (crates, concrete, steel shields, glass, fuel barrels, sandbags, nets, ammo)
  for (const prop of world.props) {
    const rMax = Math.max(prop.w, prop.h) * 0.75 + 40;
    if (prop.x + rMax < viewLeft || prop.x - rMax > viewRight || prop.y + rMax < viewTop || prop.y - rMax > viewBottom) {
      continue;
    }
    ctx.save();
    ctx.translate(prop.x, prop.y);
    if (prop.angle) ctx.rotate(prop.angle);
    if (prop.material === 'net') {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(-prop.w * 0.5, -prop.h * 0.5, prop.w, prop.h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-prop.w * 0.5, -prop.h * 0.5, prop.w, prop.h);
      for (let ny = -prop.h * 0.5 + 8; ny < prop.h * 0.5; ny += 10) {
        ctx.beginPath();
        ctx.moveTo(-prop.w * 0.5, ny);
        ctx.lineTo(prop.w * 0.5, ny);
        ctx.stroke();
      }
    } else if (prop.material === 'sandbag') {
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#1e242b';
      ctx.lineWidth = 1.2;
      const rows = 3;
      const bh = prop.h / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = -prop.h * 0.5 + r * bh;
        ctx.beginPath();
        ctx.roundRect(-prop.w * 0.5, y0, prop.w * 0.5, bh - 1, 4);
        ctx.roundRect(0, y0, prop.w * 0.5, bh - 1, 4);
        ctx.fill();
        ctx.stroke();
      }
    } else if (prop.material === 'ew') {
      // EW Jammer station + pulsing cyan dome
      const rad = prop.ewRadius || 420;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.035)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, rad, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(-prop.w * 0.5, -prop.h * 0.5 + 12, prop.w, prop.h - 12);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-prop.w * 0.5, -prop.h * 0.5 + 12, prop.w, prop.h - 12);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-3, -prop.h * 0.5, 6, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, -prop.h * 0.5, 5, 0, Math.PI * 2); ctx.fill();
    } else if (prop.material === 'vehicle') {
      const dmgPct = prop.hp / prop.maxHp;
      if (prop.vehicleType === 'tank') {
        // Full-Scale T-72B3 MBT (740x255) with ERA bricks & Arena APS
        ctx.fillStyle = prop.color;
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-345, 22);
        ctx.lineTo(-320, -48);
        ctx.lineTo(295, -48);
        ctx.lineTo(356, 6);
        ctx.lineTo(336, 48);
        ctx.lineTo(-332, 48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Armored side skirts & tracks with 6 road wheels
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(-325, 34, 650, 22);
        for (let wx = -275; wx <= 275; wx += 110) {
          ctx.fillStyle = '#111827';
          ctx.beginPath(); ctx.arc(wx, 76, 44, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 3; ctx.stroke();
          ctx.fillStyle = '#374151';
          ctx.beginPath(); ctx.arc(wx, 76, 17, 0, Math.PI * 2); ctx.fill();
        }
        if (!prop.turretBlown) {
          // Cast turret + 125mm smoothbore gun + APS pods
          ctx.fillStyle = '#252e23';
          ctx.strokeStyle = '#18181b';
          ctx.beginPath();
          ctx.moveTo(-125, -48); ctx.lineTo(-78, -118); ctx.lineTo(92, -118); ctx.lineTo(135, -48);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(118, -92, 245, 13);
          ctx.fillRect(215, -96, 36, 21);
          ctx.fillStyle = prop.apsCd <= 0 ? '#22c55e' : '#ef4444';
          ctx.fillRect(-95, -126, 22, 10);
        }
        if (prop._cookOff) {
          // Cook-off ammo jet shooting out of turret ring
          const jh = 75 + Math.random() * 65;
          const grad = ctx.createLinearGradient(0, -48, 0, -48 - jh);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          grad.addColorStop(0.35, 'rgba(249, 115, 22, 0.9)');
          grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(-26, -48); ctx.lineTo(0, -48 - jh); ctx.lineTo(26, -48);
          ctx.closePath(); ctx.fill();
        }
        // Kontakt-5 ERA bricks along hull & turret front
        const eraLeft = prop.eraBlocks || 0;
        for (let eb = 0; eb < eraLeft; eb++) {
          ctx.fillStyle = '#3f4d3b';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          const ex = eb < 4 ? (140 + eb * 44) : (68 + (eb - 4) * 34);
          const ey = eb < 4 ? -42 : -106;
          ctx.fillRect(ex, ey, 36, 16);
          ctx.strokeRect(ex, ey, 36, 16);
        }
        if (prop.occupantIds?.length > 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.font = '700 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`ЭКИПАЖ [A/D ЛКМ] ДЗ:${eraLeft}`, 0, -138);
        }
      } else if (prop.vehicleType === 'btr') {
        // Detailed Full-Scale BTR-80 (680x245) — taller & much longer than a soldier
        ctx.fillStyle = prop.color;
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-325, 36);
        ctx.lineTo(-292, -62);
        ctx.lineTo(222, -68);
        ctx.lineTo(332, -10);
        ctx.lineTo(324, 52);
        ctx.lineTo(-312, 52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Upper armor bevel & water-jet trim vane
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(-260, -68, 470, 8);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(320, 8, 16, 18); // bow bumper

        // Side crew hatches, firing ports & vision triplexes
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(-115, -36, 66, 56);
        ctx.strokeRect(42, -36, 54, 48);
        ctx.fillStyle = '#0f172a';
        for (const px of [-210, -155, -20, 120, 175]) {
          ctx.beginPath(); ctx.arc(px, -38, 6, 0, Math.PI * 2); ctx.fill();
        }
        // Driver armored windshield slit + headlight
        ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
        ctx.fillRect(190, -52, 34, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(320, -6, 8, 10);

        // Turret + 14.5mm KPVT + coax 7.62mm + smoke launchers
        ctx.fillStyle = '#2d372b';
        ctx.strokeStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(-88, -68); ctx.lineTo(-52, -120); ctx.lineTo(44, -120); ctx.lineTo(74, -68);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(56, -102, 146, 11); // 14.5mm barrel
        ctx.fillRect(194, -105, 14, 17); // muzzle brake
        ctx.fillRect(-74, -96, 18, 12); // Tucha smoke grenade rack
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(24, -114, 12, 8); // optic sight

        // 4 heavy 8x8 wheels with deep treads & hubs
        for (const wx of [-230, -96, 96, 230]) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(wx, 68, 52, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(wx, 68, 42, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(wx, 68, 25, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#64748b';
          ctx.beginPath(); ctx.arc(wx, 68, 8, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        // Detailed Full-Scale Pickup / MOG PVO Pickup (480x185) — cab roof ~soldier head height
        ctx.fillStyle = prop.color;
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2.2;
        ctx.fillRect(-234, -26, 264, 68); // cargo bed
        ctx.strokeRect(-234, -26, 264, 68);
        ctx.fillRect(30, -88, 128, 130); // tall cab
        ctx.strokeRect(30, -88, 128, 130);
        ctx.fillRect(158, -28, 76, 70); // hood & front fender
        ctx.strokeRect(158, -28, 76, 70);

        // Door seam, handle, front & rear bumpers, headlight
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(42, -80, 98, 114);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(52, -18, 18, 6); // handle
        ctx.fillRect(228, 22, 14, 20); // front steel bumper
        ctx.fillRect(-242, 22, 12, 20); // rear bumper
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(228, -18, 6, 16); // headlight

        // Windshield & cab window
        ctx.fillStyle = 'rgba(125, 211, 252, 0.48)';
        ctx.fillRect(110, -76, 44, 42);
        ctx.fillRect(48, -76, 48, 40);

        // 2 heavy off-road wheels with wheel arches
        for (const wx of [-144, 144]) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(wx, 50, 42, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(wx, 50, 22, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#64748b';
          ctx.beginPath(); ctx.arc(wx, 50, 7, 0, Math.PI * 2); ctx.fill();
        }
        // MOG PVO Turret in cargo bed!
        if (prop.vehicleType === 'mog') {
          const aim = prop.turretAngle ?? -0.5;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-118, -68, 16, 44); // heavy tripod mount
          ctx.save();
          ctx.translate(-110, -70);
          ctx.rotate(aim);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-18, -7, 32, 14); // heavy machine gun receiver
          ctx.fillStyle = '#334155';
          ctx.fillRect(14, -3.5, 58, 7); // long barrel + flash hider
          ctx.fillStyle = '#475569';
          ctx.fillRect(-10, 7, 20, 15); // ammo box
          ctx.restore();
        }
      }
      if (prop.vehicleType === 'zu23') {
        // Twin 23mm ZU-23-2 AA autocannon
        ctx.fillStyle = '#334155';
        ctx.fillRect(-75, 28, 150, 12); // towed carriage
        ctx.fillStyle = '#111827';
        ctx.beginPath(); ctx.arc(-32, 34, 22, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-32, 34, 10, 0, Math.PI * 2); ctx.stroke();
        // Shield & rotating twin 23mm barrels
        ctx.fillStyle = '#3f4a3c';
        ctx.fillRect(-12, -16, 26, 44);
        const aim = prop.turretAngle ?? -0.55;
        ctx.save();
        ctx.translate(0, -14);
        ctx.rotate(aim);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-20, -10, 36, 18); // breech + ammo drums
        ctx.fillStyle = '#334155';
        ctx.fillRect(16, -7, 74, 4.5); // upper 23mm barrel
        ctx.fillRect(16, 1, 74, 4.5); // lower 23mm barrel
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(88, -8, 10, 6);
        ctx.fillRect(88, 0, 10, 6);
        ctx.restore();
      }
      if (prop.occupantIds && prop.occupantIds.length > 0) {
        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`ЭКИПАЖ: ${prop.occupantIds.length}`, 0, -prop.h * 0.5 - 20);
      }
      if (dmgPct < 0.98) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(-35, -prop.h * 0.5 - 12, 70, 4);
        ctx.fillStyle = dmgPct > 0.5 ? '#22c55e' : dmgPct > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(-35, -prop.h * 0.5 - 12, 70 * Math.max(0, dmgPct), 4);
      }
    } else if (prop.material === 'artillery') {
      if (prop.id === 'ags17') {
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-22, prop.h * 0.5); ctx.lineTo(0, 0); ctx.lineTo(22, prop.h * 0.5);
        ctx.stroke();
        const aim = prop.turretAngle ?? -0.25;
        ctx.save();
        ctx.translate(0, -4);
        ctx.rotate(aim);
        ctx.fillStyle = '#364134';
        ctx.fillRect(-16, -8, 36, 14);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(18, -4, 24, 6);
        ctx.fillStyle = '#784e2a';
        ctx.fillRect(-10, 4, 16, 12);
        ctx.restore();
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-32, prop.h * 0.5 - 10, 64, 10);
        const aim = prop.turretAngle ?? -1.15;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(14, prop.h * 0.5 - 8);
        ctx.lineTo(2, -10);
        ctx.stroke();
        ctx.save();
        ctx.translate(-12, prop.h * 0.5 - 10);
        ctx.rotate(aim);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, -5, 58, 10);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(54, -6, 6, 12);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = prop.material === 'concrete' && prop.name.includes('Кирпич')
        ? textures.brick
        : prop.material === 'concrete'
        ? textures.concrete
        : prop.material === 'wood'
        ? textures.wood
        : prop.color;
      ctx.fillRect(-prop.w * 0.5, -prop.h * 0.5, prop.w, prop.h);
      // Top bevel highlight & bottom shadow for depth
      if (prop.material !== 'glass') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(-prop.w * 0.5, -prop.h * 0.5, prop.w, Math.min(4, prop.h * 0.2));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.fillRect(-prop.w * 0.5, prop.h * 0.5 - Math.min(4, prop.h * 0.2), prop.w, Math.min(4, prop.h * 0.2));
      }
      ctx.strokeStyle = prop.material === 'glass' ? 'rgba(186, 230, 253, 0.7)' : '#1e242b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-prop.w * 0.5, -prop.h * 0.5, prop.w, prop.h);
      if (prop.material === 'wood') {
        // Wood planks + cross bracing
        ctx.strokeStyle = 'rgba(30, 20, 10, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-prop.w * 0.5, -prop.h * 0.5);
        ctx.lineTo(prop.w * 0.5, prop.h * 0.5);
        ctx.moveTo(prop.w * 0.5, -prop.h * 0.5);
        ctx.lineTo(-prop.w * 0.5, prop.h * 0.5);
        ctx.stroke();
        ctx.strokeRect(-prop.w * 0.5 + 3, -prop.h * 0.5 + 3, Math.max(2, prop.w - 6), Math.max(2, prop.h - 6));
      } else if (prop.material === 'concrete') {
        if (prop.name.includes('Кирпич')) {
          // Brick mortar courses
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
          ctx.lineWidth = 1;
          for (let by = -prop.h * 0.5 + 10; by < prop.h * 0.5; by += 10) {
            ctx.beginPath();
            ctx.moveTo(-prop.w * 0.5, by);
            ctx.lineTo(prop.w * 0.5, by);
            ctx.stroke();
          }
        } else if (prop.w > 120) {
          // Concrete roof slab: lifting rings + exposed rebar ends + ceiling lamp
          ctx.fillStyle = '#334155';
          for (let sx = -prop.w * 0.35; sx <= prop.w * 0.35; sx += prop.w * 0.35) {
            ctx.fillRect(sx - 2, -prop.h * 0.5 + 2, 4, prop.h - 4);
          }
          if (prop.hp > prop.maxHp * 0.45) {
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(-10, prop.h * 0.5, 20, 4);
          }
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-prop.w * 0.5 - 4, -3); ctx.lineTo(-prop.w * 0.5, -3);
          ctx.moveTo(-prop.w * 0.5 - 4, 3); ctx.lineTo(-prop.w * 0.5, 3);
          ctx.moveTo(prop.w * 0.5, -3); ctx.lineTo(prop.w * 0.5 + 4, -3);
          ctx.moveTo(prop.w * 0.5, 3); ctx.lineTo(prop.w * 0.5 + 4, 3);
          ctx.stroke();
        } else {
          // Pillar / concrete block bolts & speckles
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.fillRect(-prop.w * 0.3, -prop.h * 0.4, 3, 3);
          ctx.fillRect(prop.w * 0.2, prop.h * 0.3, 3, 3);
          ctx.fillRect(-prop.w * 0.2, prop.h * 0.1, 2, 2);
        }
      } else if (prop.material === 'steel') {
        // Steel ballistic shield rivets + armored viewport slit
        ctx.fillStyle = '#94a3b8';
        for (const ry of [-prop.h * 0.4, 0, prop.h * 0.4]) {
          ctx.fillRect(-3, ry - 1.5, 2, 2);
          ctx.fillRect(1, ry - 1.5, 2, 2);
        }
        ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
        ctx.fillRect(-prop.w * 0.4, -prop.h * 0.28, prop.w * 0.8, 6);
      } else if (prop.material === 'glass') {
        // Diagonal specular reflection on glass
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-prop.w * 0.3, -prop.h * 0.35);
        ctx.lineTo(prop.w * 0.3, -prop.h * 0.15);
        ctx.stroke();
      } else if (prop.material === 'barrel') {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(-prop.w * 0.5, -5, prop.w, 10);
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-prop.w * 0.5, -12); ctx.lineTo(prop.w * 0.5, -12);
        ctx.moveTo(-prop.w * 0.5, 12); ctx.lineTo(prop.w * 0.5, 12);
        ctx.stroke();
      } else if (prop.material === 'ammo') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-10, -3, 20, 6);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-prop.w * 0.5 + 3, -prop.h * 0.5 + 3, 5, 4);
        ctx.fillRect(prop.w * 0.5 - 8, -prop.h * 0.5 + 3, 5, 4);
      }
    }
    if (prop.hp < prop.maxHp * 0.85) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-prop.w * 0.32, -prop.h * 0.24);
      ctx.lineTo(-prop.w * 0.05, 0);
      ctx.lineTo(prop.w * 0.26, prop.h * 0.18);
      ctx.stroke();
    }
    if (prop.hp < prop.maxHp * 0.48) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(prop.w * 0.28, -prop.h * 0.3);
      ctx.lineTo(0, -prop.h * 0.05);
      ctx.lineTo(-prop.w * 0.25, prop.h * 0.32);
      ctx.moveTo(-prop.w * 0.05, 0);
      ctx.lineTo(prop.w * 0.12, -prop.h * 0.22);
      ctx.stroke();
    }
    if (prop.bulletHoles && camera.zoom >= 0.42) {
      ctx.fillStyle = 'rgba(10, 12, 16, 0.78)';
      for (const h of prop.bulletHoles) {
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Structural debris chunks
  if (world.debris) {
    for (const db of world.debris) {
      if (db.x < viewLeft || db.x > viewRight || db.y < viewTop || db.y > viewBottom) continue;
      const alpha = Math.min(1, db.life / 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(db.x, db.y);
      ctx.rotate(db.rot);
      ctx.fillStyle = db.color;
      ctx.fillRect(-db.w * 0.5, -db.h * 0.5, db.w, db.h);
      ctx.restore();
    }
  }

  // Dust & dark explosion smoke clouds
  if (world.dust) {
    for (const du of world.dust) {
      const alpha = Math.max(0, (du.life / du.maxLife) * (du.dark ? 0.52 : 0.34));
      ctx.fillStyle = du.dark ? `rgba(24, 24, 27, ${alpha})` : `rgba(148, 163, 184, ${alpha})`;
      ctx.beginPath();
      ctx.arc(du.x, du.y, du.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Floor fires
  for (const f of world.fires) {
    const h = 14 + Math.random() * 14;
    ctx.fillStyle = 'rgba(249, 115, 22, 0.65)';
    ctx.beginPath();
    ctx.moveTo(f.x - f.r, floorY);
    ctx.quadraticCurveTo(f.x, floorY - h, f.x + f.r, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.beginPath();
    ctx.moveTo(f.x - f.r * 0.5, floorY);
    ctx.quadraticCurveTo(f.x, floorY - h * 0.65, f.x + f.r * 0.5, floorY);
    ctx.closePath();
    ctx.fill();
  }

  // People
  for (const person of world.people) {
    if (person.inVehicleId != null) continue;
    const ch = person.pts.chest;
    if (ch && (ch.x + 150 < viewLeft || ch.x - 150 > viewRight || ch.y + 180 < viewTop || ch.y - 180 > viewBottom)) {
      continue;
    }
    renderPerson(ctx, person, world);
    if (person.burningTimer > 0) {
      const c = person.pts.chest;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.7)';
      ctx.beginPath();
      ctx.arc(c.x + (Math.random() - 0.5) * 8, c.y - 6, 12 + Math.random() * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.beginPath();
      ctx.arc(c.x, c.y - 4, 7 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Projectiles / tracers
  for (const p of world.projectiles) {
    ctx.strokeStyle = p.isShrapnel ? '#cbd5e1' : '#fbbf24';
    ctx.lineWidth = p.isShrapnel ? 1.4 : 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.015, p.y - p.vy * 0.015);
    ctx.stroke();
  }

  // Blood particles
  for (const b of world.bloodParticles) {
    ctx.fillStyle = b.arterial ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparks & gibs
  for (const s of world.sparks) {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }

  // Brass shell casings
  if (camera.zoom >= 0.42) {
    for (const c of world.casings) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.red ? '#dc2626' : '#d4a338';
      ctx.fillRect(-3, -1.2, 6, 2.4);
      ctx.restore();
    }

    // Falling empty magazines
    for (const m of world.mags) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.fillStyle = '#5c2614';
      ctx.fillRect(-3, -6, 6, 12);
      ctx.restore();
    }
  }

  // Multi-stage Explosion Fireballs, Core Flash & Shockwave Rings
  for (const ex of world.flashes) {
    const t = 1 - Math.max(0, ex.life / ex.maxLife); // 0 -> 1
    const alpha = Math.max(0, ex.life / ex.maxLife);

    // 1. Expanding Mach shockwave ring
    const ringR = ex.r * (0.35 + t * 1.15);
    ctx.strokeStyle = `rgba(226, 232, 240, ${alpha * 0.55})`;
    ctx.lineWidth = Math.max(1.5, (1 - t) * 5);
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Outer dark-orange fireball
    const fireR = ex.r * (0.3 + Math.sin(t * Math.PI * 0.7) * 0.72);
    const grad = ctx.createRadialGradient(ex.x, ex.y, fireR * 0.1, ex.x, ex.y, fireR);
    grad.addColorStop(0, `rgba(254, 249, 195, ${alpha})`);
    grad.addColorStop(0.35, `rgba(249, 115, 22, ${alpha * 0.92})`);
    grad.addColorStop(0.75, `rgba(185, 28, 28, ${alpha * 0.65})`);
    grad.addColorStop(1, 'rgba(24, 24, 27, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, fireR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Blinding white-hot detonation core in first 30% of flash
    if (t < 0.32) {
      const coreAlpha = (1 - t / 0.32) * 0.95;
      ctx.fillStyle = `rgba(255, 255, 255, ${coreAlpha})`;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.r * 0.28 * (1 - t), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Active Anti-Drone Gun EW Beam
  if (world.ewBeam && world.ewBeam.active) {
    ctx.save();
    ctx.translate(world.ewBeam.x, world.ewBeam.y);
    ctx.rotate(world.ewBeam.angle);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(480, -110);
    ctx.lineTo(480, 110);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Physical weapons on map (world.guns)
  renderPhysicalGuns(ctx, world);

  ctx.restore();

  if (world.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(14, 52, 112, 26);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 52, 112, 26);
    ctx.font = '700 12px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText('ПАУЗА [P]', 70, 69);
    ctx.restore();
  }

  // Dense Smoke Screens, Attack Helicopters & Thermal Overlay
  ctx.save();
  ctx.translate(camera.x + shakeX, camera.y + shakeY);
  ctx.scale(camera.zoom, camera.zoom);

  if (world.smokes) {
    for (const sm of world.smokes) {
      const alpha = Math.min(0.84, (sm.life / sm.maxLife) * 1.35);
      const grad = ctx.createRadialGradient(sm.x, sm.y, sm.r * 0.12, sm.x, sm.y, sm.r);
      grad.addColorStop(0, `rgba(226, 232, 240, ${alpha})`);
      grad.addColorStop(0.65, `rgba(148, 163, 184, ${alpha * 0.8})`);
      grad.addColorStop(1, 'rgba(100, 116, 139, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (world.helicopters) {
    for (const h of world.helicopters) {
      ctx.save();
      ctx.translate(h.x, h.y);
      const dir = h.facing || 1;
      ctx.scale(dir, 1);
      ctx.rotate((h.tilt || 0) * dir);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-105, -8, 72, 11);
      ctx.fillRect(-110, -24, 12, 22);
      ctx.fillStyle = '#3f4d3b';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, -18); ctx.lineTo(35, -18); ctx.lineTo(74, 4); ctx.lineTo(52, 20); ctx.lineTo(-42, 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.beginPath(); ctx.moveTo(14, -15); ctx.lineTo(52, -3); ctx.lineTo(44, 5); ctx.lineTo(14, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(-10, 4, 28, 8);
      ctx.fillRect(0, 10, 22, 9);
      ctx.fillRect(58, 12, 24, 4);
      const rSpan = 92 * Math.abs(Math.sin(h.rotorPhase || 0));
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-rSpan, -28); ctx.lineTo(rSpan, -28); ctx.stroke();
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-4, -28, 8, 12);
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(h.x - 36, h.y - 42, 72, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(h.x - 36, h.y - 42, 72 * Math.max(0, h.hp / h.maxHp), 4);
    }
  }

  if (world.thermalMode) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of world.people) {
      if (p.inVehicleId != null || p.consciousness === 'dead') continue;
      const ch = p.pts.chest;
      const g = ctx.createRadialGradient(ch.x, ch.y, 4, ch.x, ch.y, 56);
      g.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
      g.addColorStop(0.5, 'rgba(249, 115, 22, 0.32)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ch.x, ch.y, 56, 0, Math.PI * 2); ctx.fill();
    }
    for (const d of world.drones) {
      const g = ctx.createRadialGradient(d.x, d.y, 3, d.x, d.y, 34);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(d.x, d.y, 34, 0, Math.PI * 2); ctx.fill();
    }
    for (const prp of world.props) {
      if (prp.material !== 'vehicle' && prp.material !== 'barrel') continue;
      const g = ctx.createRadialGradient(prp.x, prp.y, 12, prp.x, prp.y, prp.w * 0.45);
      g.addColorStop(0, 'rgba(251, 146, 60, 0.35)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(prp.x, prp.y, prp.w * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (world.nightMode && !world.thermalMode && !xrayMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 5, 16, 0.58)';
    ctx.fillRect(viewLeft, viewTop, viewRight - viewLeft, viewBottom - viewTop);
    ctx.globalCompositeOperation = 'lighter';
    for (const prp of world.props) {
      if (prp.hp <= 0) continue;
      if (prp.material === 'vehicle') {
        const lx = prp.x + prp.w * 0.46;
        const ly = prp.y - 8;
        const g = ctx.createRadialGradient(lx + 110, ly + 10, 12, lx + 110, ly + 10, 230);
        g.addColorStop(0, 'rgba(254, 249, 195, 0.35)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 320, ly - 55);
        ctx.lineTo(lx + 320, ly + 95);
        ctx.closePath();
        ctx.fill();
      } else if (prp.isStructural && prp.w > 120 && prp.hp > prp.maxHp * 0.45) {
        const g = ctx.createRadialGradient(prp.x, prp.y + 18, 6, prp.x, prp.y + 52, 115);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(prp.x, prp.y + 42, 115, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const h of (world.helicopters || [])) {
      const dir = h.facing || 1;
      const g = ctx.createRadialGradient(h.x + dir * 90, h.y + 120, 15, h.x + dir * 90, h.y + 120, 260);
      g.addColorStop(0, 'rgba(254, 249, 195, 0.28)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(h.x + dir * 40, h.y + 16);
      ctx.lineTo(h.x + dir * 260, h.y + 340);
      ctx.lineTo(h.x - dir * 40, h.y + 340);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
  ctx.restore();

  if (world.nightMode && !world.thermalMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 58, 138, 0.25)';
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.65)';
    ctx.fillRect(14, world.thermalMode ? 46 : 14, 118, 26);
    ctx.strokeRect(14, world.thermalMode ? 46 : 14, 118, 26);
    ctx.font = '700 11px monospace';
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText('НОЧЬ [M]', 24, (world.thermalMode ? 46 : 14) + 17);
    ctx.restore();
  }

  if (world.thermalMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
    ctx.fillRect(14, 14, 150, 26);
    ctx.strokeRect(14, 14, 150, 26);
    ctx.font = '700 11px monospace';
    ctx.fillStyle = '#fed7aa';
    ctx.fillText('ТЕПЛОВИЗОР [N]', 24, 31);
    ctx.restore();
  }

  if (world.waveMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
    ctx.fillRect(vw - 230, 14, 214, 28);
    ctx.strokeRect(vw - 230, 14, 214, 28);
    ctx.font = '700 11px monospace';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(`ВОЛНА #${world.waveNumber} | След: ${Math.ceil(world.waveTimer)}с`, vw - 220, 32);
    ctx.restore();
  }
}

function renderPhysicalGuns(ctx, world) {
  const hasSup = world.activeMods.has('suppressor');
  const hasOptic = world.activeMods.has('optic');
  const mx = world.mouseWorld.x;
  const my = world.mouseWorld.y;

  if (world.guns) {
    for (const gun of world.guns) {
      const isHeld = gun.id === world.heldGunId;
      const angle = isHeld ? Math.atan2(my - gun.y, mx - gun.x) : (gun.angle || 0);
      const flip = Math.cos(angle) < 0 ? -1 : 1;
      const recoil = gun.recoil || 0;

      if (isHeld && world.mouse.inside && !world.dragState && !world.dragGun) {
        ctx.strokeStyle = 'rgba(200, 162, 75, 0.28)';
        ctx.lineWidth = 1 / world.camera.zoom;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(gun.x, gun.y);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (isHeld) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.4 / world.camera.zoom;
        ctx.beginPath();
        ctx.arc(gun.x, gun.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      } else if (world.mouse.inside && Math.hypot(mx - gun.x, my - gun.y) < 42) {
        ctx.font = '600 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('[F] Взять', gun.x, gun.y - 16);
      }

      ctx.save();
      ctx.translate(gun.x - Math.cos(angle) * recoil, gun.y - Math.sin(angle) * recoil);
      ctx.rotate(angle);
      if (flip < 0) ctx.scale(1, -1);
      if (isHeld) ctx.translate(6, -2);
      drawWeaponShape(ctx, gun.weaponId, hasSup, hasOptic, gun.boltOffset || 0, gun.muzzleFlash || 0);
      ctx.restore();
    }
  }
}

function drawWeaponShape(ctx, wId, hasSup, hasOptic, boltOffset = 0, muzzleFlash = 0) {
  const boltPx = boltOffset * 7;
  let barrelTip = 28;

  if (wId === 'knife') {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-11, -2.2, 11, 4.4);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, -3.5, 2, 7); // crossguard
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(2, -2.5);
    ctx.lineTo(19, -2.0);
    ctx.lineTo(24, 0.5);
    ctx.lineTo(2, 2.5);
    ctx.closePath();
    ctx.fill();
    barrelTip = 24;
  } else if (wId === 'bat') {
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(-14, -1.6);
    ctx.lineTo(28, -4.5);
    ctx.lineTo(28, 4.5);
    ctx.lineTo(-14, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-14, -1.8, 8, 3.6);
    barrelTip = 28;
  } else if (wId === 'pistol9') {
    // Glock-style 9x19
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); // angled grip
    ctx.moveTo(-8, 1);
    ctx.lineTo(-1, 1);
    ctx.lineTo(-4, 12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-8, -0.5, 21, 3); // frame + rail
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-1, 2, 5, 4); // trigger guard
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-9 - boltPx, -5, 23, 4.8); // slide blowback
    if (boltPx > 1) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(4 - boltPx * 0.4, -4.6, 5, 2.2); // chamber / barrel revealed
    }
    ctx.fillStyle = '#52525b';
    ctx.fillRect(-7 - boltPx, -4.2, 4, 3); // serrations
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(11 - boltPx, -6.2, 2, 1.4); // front sight
    barrelTip = 14;
    if (hasSup) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(14, -4.5, 16, 4.5);
      barrelTip = 30;
    }
    if (hasOptic) {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-3, -8, 7, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, -7, 1.5, 1.5);
    }
  } else if (wId === 'revolver357') {
    ctx.fillStyle = '#78350f'; // wood grip
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.lineTo(-3, 1);
    ctx.lineTo(-6, 12);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94a3b8'; // stainless frame
    ctx.fillRect(-6, -3.5, 13, 6);
    ctx.fillRect(7, -4, 15, 3.2); // barrel
    ctx.fillRect(7, -1, 12, 1.6); // underlug
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-1, -4, 7, 6.2); // cylinder
    barrelTip = 22;
    if (hasOptic) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, -7.2, 8, 3);
    }
  } else if (wId === 'grenade' || wId === 'tripwire') {
    ctx.fillStyle = '#3f6212';
    ctx.beginPath();
    ctx.ellipse(0, 1, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#71717a';
    ctx.fillRect(-2, -8, 4, 3);
    barrelTip = 8;
  } else if (wId === 'molotov') {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-3.5, -4, 7, 11);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-2, -9, 4, 5);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, -11, 3, 0, Math.PI * 2);
    ctx.fill();
    barrelTip = 8;
  } else if (wId === 'javelin') {
    ctx.fillStyle = '#365314';
    ctx.fillRect(-28, -5, 56, 10); // launch tube
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-28, -6.5, 7, 13);
    ctx.fillRect(22, -6.5, 6, 13);
    ctx.fillStyle = '#cbd5e1'; // CLU optic unit
    ctx.fillRect(-6, -11, 14, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(4, -10, 4, 4);
    barrelTip = 29;
  } else if (wId === 'mortar_strike') {
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-10, -4, 4, 8);
    barrelTip = 10;
  } else if (wId === 'rpg' || wId === 'rpg_thermobaric') {
    ctx.fillStyle = wId === 'rpg_thermobaric' ? '#7f1d1d' : '#365314';
    ctx.fillRect(-28, -2.8, 52, 5.6);
    ctx.fillStyle = '#78350f'; // heat shield
    ctx.fillRect(-10, -3.4, 18, 6.8);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 3, 4, 7); // grip
    ctx.fillStyle = wId === 'rpg_thermobaric' ? '#b91c1c' : '#3f6212'; // warhead
    ctx.beginPath();
    ctx.moveTo(24, -2.5);
    ctx.lineTo(31, -5.5);
    ctx.lineTo(41, 0);
    ctx.lineTo(31, 5.5);
    ctx.lineTo(24, 2.5);
    ctx.closePath();
    ctx.fill();
    barrelTip = 41;
  } else if (wId === 'antidrone_gun') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-26, -3.5, 28, 7);
    ctx.fillRect(-6, 3.5, 4, 9); // grip
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(2, -4.5, 24, 9); // directional EW emitter
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(26, -2.5, 6, 5);
    barrelTip = 32;
  } else if (wId === 'ak74' || wId === 'saiga12') {
    // Detailed AK-74M / Saiga-12K silhouette
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-30, -3);
    ctx.lineTo(-10, -3.5);
    ctx.lineTo(-10, 1.5);
    ctx.lineTo(-30, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(-2, 2);
    ctx.lineTo(-5, 13);
    ctx.lineTo(-10, 12.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-2, 2, 5, 4);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-10, -4.5, 22, 6.8);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(-9, -5.2, 16, 1.5);
    if (boltPx > 0.8) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(1, -3.8, 6, 2); // open ejection port
    }
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(2 - boltPx, -3.5, 4, 1.8); // animated bolt carrier & charging handle
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(12, -3.2, 13, 5.2);
    ctx.fillStyle = '#52525b';
    ctx.fillRect(12, -4.8, 12, 1.8);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(25, wId === 'saiga12' ? -3.1 : -2.6, 13, wId === 'saiga12' ? 3.2 : 2.2);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(32, -6.2, 2.5, 4.5);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(38, -3.5, 5.5, 3.6);
    if (wId === 'saiga12') {
      // Wide straight-angled Saiga-12 box magazine
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(2, 2.3);
      ctx.lineTo(11, 2.3);
      ctx.lineTo(13, 17);
      ctx.lineTo(4, 17);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#6b2d1a';
      ctx.beginPath();
      ctx.moveTo(4, 2.3);
      ctx.lineTo(10.5, 2.3);
      ctx.quadraticCurveTo(13, 10, 15, 16);
      ctx.lineTo(9, 17);
      ctx.quadraticCurveTo(6.5, 10, 4, 2.3);
      ctx.closePath();
      ctx.fill();
    }
    barrelTip = 44;
    if (hasSup) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(38, wId === 'saiga12' ? -4.8 : -4.2, 16, wId === 'saiga12' ? 6.2 : 5);
      barrelTip = 54;
    }
    if (hasOptic) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-4, -8.5, 10, 3.6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, -7.2, 1.8, 1.6);
    }
  } else if (wId === 'ar15') {
    // Detailed AR-15 / M4 silhouette
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-26, -3.5, 15, 3.2); // buffer tube
    ctx.beginPath(); // collapsible stock
    ctx.moveTo(-31, -4);
    ctx.lineTo(-19, -4);
    ctx.lineTo(-19, 3.5);
    ctx.lineTo(-31, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // angled grip
    ctx.moveTo(-9, 2);
    ctx.lineTo(-4, 2);
    ctx.lineTo(-7, 13);
    ctx.lineTo(-12, 12.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#27272a'; // upper/lower receiver
    ctx.fillRect(-12, -4.8, 22, 7.2);
    if (boltPx > 0.8) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, -3.5, 6, 2); // AR bolt carrier moving back
    }
    ctx.fillStyle = '#3f3f46'; // picatinny rail
    ctx.fillRect(-11, -5.8, 33, 1.4);
    ctx.fillStyle = '#71717a';
    ctx.fillRect(-11 - boltPx * 0.7, -5.0, 3.5, 1.5); // T-charging handle
    ctx.fillStyle = '#1f2937'; // M-LOK / quad handguard
    ctx.fillRect(10, -4.4, 15, 5.6);
    ctx.fillStyle = '#3f3f46'; // barrel
    ctx.fillRect(25, -2.5, 13, 2.0);
    ctx.fillStyle = '#18181b'; // A2 front sight & flash hider
    ctx.fillRect(27, -6.5, 3, 4.2);
    ctx.fillRect(38, -3.1, 4.5, 3.0);
    // STANAG 5.56 mag
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath();
    ctx.moveTo(2, 2.4);
    ctx.lineTo(9, 2.4);
    ctx.lineTo(10.5, 15.5);
    ctx.lineTo(3.5, 15.5);
    ctx.closePath();
    ctx.fill();
    barrelTip = 43;
    if (hasSup) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(38, -4.2, 15, 4.8);
      barrelTip = 53;
    }
    if (hasOptic) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-5, -9.2, 11, 3.6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, -7.8, 1.8, 1.6);
    }
  } else if (wId === 'barrett50') {
    // .50 BMG Anti-Materiel Rifle
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-34, -3, 16, 7); // heavy stock + recoil pad
    ctx.fillRect(-7, 2.5, 5, 9); // grip
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-18, -5, 32, 7.5); // upper/lower receiver
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0 - boltPx * 1.1, -3.6, 5, 2.2); // .50 bolt handle
    ctx.fillStyle = '#52525b';
    ctx.fillRect(14, -3.5, 34, 3); // fluted heavy barrel
    ctx.fillStyle = '#18181b'; // tank muzzle brake
    ctx.fillRect(48, -5, 8, 6);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(1, 2.5, 11, 9); // .50 mag
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); // bipod
    ctx.moveTo(22, -1);
    ctx.lineTo(26, 9);
    ctx.stroke();
    barrelTip = 56;
    if (hasOptic) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-10, -9.5, 20, 3.8); // sniper scope
    }
  } else if (wId === 'pkm') {
    // PKM LMG
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-28, -2.5, 13, 6.5); // wood stock
    ctx.fillRect(-7, 2.5, 4.5, 9); // grip
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-15, -4.5, 26, 7);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-1 - boltPx, -3.2, 4, 2); // PKM bolt handle
    ctx.fillStyle = '#365314';
    ctx.fillRect(-1, 2.5, 12, 11); // 100rd box
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(11, -3.2, 27, 2.6);
    ctx.fillRect(28, -6.5, 2, 4);
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); // bipod
    ctx.moveTo(26, -1);
    ctx.lineTo(31, 9);
    ctx.stroke();
    barrelTip = 39;
    if (hasOptic) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-8, -8.5, 11, 3.5);
    }
  } else {
    // Shotgun 12ga / Lever rifle
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.lineTo(-10, -3);
    ctx.lineTo(-10, 3);
    ctx.lineTo(-26, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-10, -4, 18, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-1 - boltPx, -3, 4.5, 1.8); // shotgun/lever bolt
    ctx.fillStyle = '#475569';
    ctx.fillRect(8, -3.2, 24, 2.4); // barrel
    ctx.fillRect(8, -0.5, 20, 2); // tube mag
    ctx.fillStyle = wId === 'shotgun12' ? '#18181b' : '#78350f';
    ctx.fillRect(12, -0.5, 11, 3.6); // pump / forend
    barrelTip = 33;
    if (hasOptic) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-5, -8, 10, 3.5);
    }
  }

  // Muzzle flash
  if (muzzleFlash > 0) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.beginPath();
    ctx.moveTo(barrelTip, -1);
    ctx.lineTo(barrelTip + 16, -6);
    ctx.lineTo(barrelTip + 10, -1);
    ctx.lineTo(barrelTip + 16, 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTaperedLimb(ctx, ax, ay, bx, by, rA, rB, fill, outline = null) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.beginPath();
  ctx.moveTo(ax + nx * rA, ay + ny * rA);
  ctx.lineTo(bx + nx * rB, by + ny * rB);
  ctx.arc(bx, by, rB, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(ax - nx * rA, ay - ny * rA);
  ctx.arc(ax, ay, rA, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawAnatomicalBone(ctx, ax, ay, bx, by, thickness, fractured) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  // Bone shaft
  ctx.strokeStyle = fractured ? '#f59e0b' : 'rgba(226, 232, 240, 0.85)';
  ctx.lineWidth = thickness;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  // Epiphysis (joint knobs at ends)
  ctx.fillStyle = fractured ? '#fbbf24' : 'rgba(241, 245, 249, 0.9)';
  ctx.beginPath();
  ctx.arc(ax + nx * (thickness * 0.35), ay + ny * (thickness * 0.35), thickness * 0.65, 0, Math.PI * 2);
  ctx.arc(ax - nx * (thickness * 0.35), ay - ny * (thickness * 0.35), thickness * 0.65, 0, Math.PI * 2);
  ctx.arc(bx + nx * (thickness * 0.35), by + ny * (thickness * 0.35), thickness * 0.65, 0, Math.PI * 2);
  ctx.arc(bx - nx * (thickness * 0.35), by - ny * (thickness * 0.35), thickness * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Fracture crack
  if (fractured) {
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(mx - nx * 5 - dx * 0.06, my - ny * 5 - dy * 0.06);
    ctx.lineTo(mx + nx * 1, my + ny * 1);
    ctx.lineTo(mx + nx * 5 + dx * 0.06, my + ny * 5 + dy * 0.06);
    ctx.stroke();
  }
}

function drawDetailedHead(ctx, person, fill, outline, xray) {
  const a = person.pts.head;
  const dir = person.facing || 1;

  // Neck with sternocleidomastoid line
  drawTaperedLimb(ctx, a.x - dir * 1, a.y + 8, person.pts.neck.x, person.pts.neck.y, 5.2, 6.4, fill, outline);

  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(dir, 1);

  // Sculpted human profile head (cranium -> forehead -> brow -> nose -> lips -> chin -> jaw -> neck)
  ctx.fillStyle = fill;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-10, -2); // back of head
  ctx.bezierCurveTo(-11, -12, -2, -16, 6, -13); // crown
  ctx.lineTo(9.5, -7); // forehead
  ctx.lineTo(10.5, -4); // brow ridge
  ctx.lineTo(14.0, 1.5); // nose tip
  ctx.lineTo(10.5, 2.8); // under nose
  ctx.lineTo(11.3, 5.2); // upper lip
  ctx.lineTo(10.4, 7.2); // lower lip
  ctx.lineTo(11.0, 10.5); // chin
  ctx.lineTo(4.0, 12.2); // jawline
  ctx.lineTo(-5.5, 9.5); // jaw corner
  ctx.quadraticCurveTo(-10, 4, -10, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!xray) {
    // Hair / buzzcut
    ctx.fillStyle = '#27201b';
    ctx.beginPath();
    ctx.moveTo(-10.5, 0);
    ctx.bezierCurveTo(-11.5, -12.5, -1, -16.5, 7, -13.2);
    ctx.lineTo(8, -9.5);
    ctx.quadraticCurveTo(0, -10, -4, -6);
    ctx.lineTo(-6, -1);
    ctx.closePath();
    ctx.fill();

    // Ear
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(-3.5, 1, 2.3, 3.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye & eyebrow
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4.5, -5.2);
    ctx.lineTo(9.2, -4.6);
    ctx.stroke();

    if (person.consciousness === 'dead' || person.consciousness === 'unconscious') {
      ctx.beginPath();
      ctx.moveTo(5, -3);
      ctx.lineTo(8.8, -1.2);
      ctx.moveTo(8.8, -3);
      ctx.lineTo(5, -1.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(7.2, -2.2, 2.2, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(7.8, -2.2, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // X-Ray Skull profile: cranium, eye orbit, nasal bone, maxilla/mandible + teeth + brain
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-1, -3, 10.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#04080f';
    ctx.beginPath();
    ctx.arc(6.5, -2.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Jaw & teeth (broken line if jawFracture)
    ctx.strokeStyle = person.jawFracture ? '#f59e0b' : 'rgba(226, 232, 240, 0.8)';
    ctx.beginPath();
    ctx.moveTo(1, 7.5);
    ctx.lineTo(10, 7.5);
    ctx.lineTo(9.5, 10.5);
    ctx.lineTo(1, 10);
    ctx.stroke();
    // Brain
    ctx.fillStyle = person.brainDestroyed ? 'rgba(239, 68, 68, 0.55)' : 'rgba(244, 114, 182, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-1.5, -4.5, 7.8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDetailedHand(ctx, elbow, hand, fill, outline) {
  const ang = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(ang);
  ctx.fillStyle = fill;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.8;
  // Palm
  ctx.beginPath();
  ctx.roundRect(-2, -3.5, 6.5, 7, 1.5);
  ctx.fill();
  ctx.stroke();
  // 4 fingers + thumb
  for (let f = 0; f < 4; f++) {
    const fy = -3.0 + f * 1.85;
    ctx.fillRect(4.2, fy, 4.2 - (f === 3 ? 1.1 : 0), 1.4);
  }
  // Thumb
  ctx.beginPath();
  ctx.moveTo(1, -3.5);
  ctx.lineTo(4.5, -6.2);
  ctx.lineTo(5.8, -5.0);
  ctx.lineTo(2.5, -2.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDetailedFoot(ctx, knee, foot, dir, fill, outline, xray) {
  const ang = Math.atan2(foot.y - knee.y, foot.x - knee.x) - Math.PI / 2;
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.rotate(ang * 0.3);
  ctx.scale(dir, 1);

  if (xray) {
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.lineTo(0, 3);
    ctx.lineTo(12, 3.5);
    ctx.stroke();
  } else {
    // Tactical boot / foot silhouette with sole & heel
    ctx.fillStyle = '#1e242b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4.5, -4);
    ctx.lineTo(3.5, -4);
    ctx.lineTo(5, 0);
    ctx.quadraticCurveTo(13, 0, 14, 3.5);
    ctx.lineTo(14, 5.5);
    ctx.lineTo(-5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sole tread
    ctx.fillStyle = '#0f1216';
    ctx.fillRect(-5, 4, 19, 2);
  }
  ctx.restore();
}

function drawUnifiedTorso(ctx, person, fill, outline) {
  const neck = person.pts.neck;
  const chest = person.pts.chest;
  const abd = person.pts.abdomen;
  const pelvis = person.pts.pelvis;

  const dx = pelvis.x - neck.x;
  const dy = pelvis.y - neck.y;
  const len = Math.hypot(dx, dy) || 1;
  // Perpendicular normal to spine axis so torso works upright AND lying horizontally
  const nx = -dy / len;
  const ny = dx / len;

  ctx.fillStyle = fill;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(neck.x + nx * 13, neck.y + ny * 13);
  ctx.quadraticCurveTo(chest.x + nx * 16, chest.y + ny * 16, abd.x + nx * 11.5, abd.y + ny * 11.5);
  ctx.lineTo(pelvis.x + nx * 13.5, pelvis.y + ny * 13.5);
  ctx.lineTo(pelvis.x - nx * 13.5, pelvis.y - ny * 13.5);
  ctx.lineTo(abd.x - nx * 11.5, abd.y - ny * 11.5);
  ctx.quadraticCurveTo(chest.x - nx * 16, chest.y - ny * 16, neck.x - nx * 13, neck.y - ny * 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function renderPerson(ctx, person, world) {
  const isSelected = world.selectedPersonId === person.id;
  const xray = world.xrayMode;
  const bloodRatio = person.bloodMl / person.maxBloodMl;
  const dir = person.facing || 1;

  // Skin colors
  const skinMain = xray
    ? 'rgba(56, 189, 248, 0.09)'
    : bloodRatio < 0.65
      ? '#b9a799'
      : '#d1ab8e';
  const skinBack = xray
    ? 'rgba(56, 189, 248, 0.06)'
    : bloodRatio < 0.65
      ? '#9b8b7e'
      : '#b28c71';
  const skinOutline = xray ? 'rgba(56, 189, 248, 0.38)' : 'rgba(15, 23, 42, 0.6)';

  // Segment proportions [rA, rB]
  const shapeMap = {
    upperArmL: [6.8, 5.0],
    forearmL:  [4.8, 3.4],
    upperArmR: [7.0, 5.2],
    forearmR:  [5.0, 3.5],
    thighL:    [10.2, 6.8],
    shinL:     [7.0, 4.0],
    thighR:    [10.5, 7.0],
    shinR:     [7.2, 4.2],
  };

  // 1. Back limbs (L)
  for (const segId of ['thighL', 'shinL', 'upperArmL', 'forearmL']) {
    const seg = person.segments.find((s) => s.id === segId);
    if (!seg || seg.severed) continue;
    const a = person.pts[seg.a];
    const b = person.pts[seg.b];
    const [rA, rB] = shapeMap[segId];
    drawTaperedLimb(ctx, a.x, a.y, b.x, b.y, rA, rB, skinBack, skinOutline);
    if (!xray && person.equipment.clothing && person.equipment.clothing.covers.includes(segId)) {
      drawTaperedLimb(ctx, a.x, a.y, b.x, b.y, rA + 1.4, rB + 1.2, person.equipment.clothing.color, skinOutline);
    }
    if (!xray && person.equipment.limbs && person.equipment.limbs.durability > 0 && person.equipment.limbs.covers.includes(segId)) {
      drawTaperedLimb(ctx, a.x, a.y, b.x, b.y, rA + 2.2, rB + 1.8, person.equipment.limbs.color, '#64748b');
    }
    if (!xray && segId === 'forearmL') drawDetailedHand(ctx, a, b, skinBack, skinOutline);
    if (segId === 'shinL') drawDetailedFoot(ctx, a, b, dir, skinBack, skinOutline, xray);
  }

  // 2. Unified Torso (chest + abdomen)
  const chestSeg = person.segments.find((s) => s.id === 'chest');
  const abdSeg = person.segments.find((s) => s.id === 'abdomen');
  if (chestSeg && !chestSeg.severed && abdSeg && !abdSeg.severed) {
    drawUnifiedTorso(ctx, person, skinMain, skinOutline);
    if (!xray) {
      if (person.equipment.clothing) {
        drawUnifiedTorso(ctx, person, person.equipment.clothing.color, skinOutline);
      }
      const torsoArmor = person.equipment.torso;
      if (torsoArmor && torsoArmor.durability > 0) {
        const dur = torsoArmor.durability / torsoArmor.maxDurability;
        const n = person.pts.neck;
        const p = person.pts.pelvis;
        const sLen = Math.hypot(p.x - n.x, p.y - n.y) || 1;
        const sAng = Math.atan2(p.y - n.y, p.x - n.x) - Math.PI / 2;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(sAng);
        ctx.fillStyle = torsoArmor.color;
        ctx.strokeStyle = dur < 0.4 ? '#f59e0b' : '#64748b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-14, 6, 28, Math.max(24, sLen - 16), 2);
        ctx.fill();
        ctx.stroke();
        // MOLLE straps
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.beginPath();
        ctx.moveTo(-11, 18);
        ctx.lineTo(11, 18);
        ctx.moveTo(-11, 26);
        ctx.lineTo(11, 26);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 3. Head
  const headSeg = person.segments.find((s) => s.id === 'head');
  if (headSeg && !headSeg.severed) {
    drawDetailedHead(ctx, person, skinMain, skinOutline, xray);
  }

  // 4. Front limbs (R)
  for (const segId of ['thighR', 'shinR', 'upperArmR', 'forearmR']) {
    const seg = person.segments.find((s) => s.id === segId);
    if (!seg || seg.severed) continue;
    const a = person.pts[seg.a];
    const b = person.pts[seg.b];
    const [rA, rB] = shapeMap[segId];
    drawTaperedLimb(ctx, a.x, a.y, b.x, b.y, rA, rB, skinMain, skinOutline);
    if (!xray && person.equipment.clothing && person.equipment.clothing.covers.includes(segId)) {
      drawTaperedLimb(ctx, a.x, a.y, b.x, b.y, rA + 1.4, rB + 1.2, person.equipment.clothing.color, skinOutline);
    }
    if (!xray && person.equipment.limbs && person.equipment.limbs.durability > 0 && person.equipment.limbs.covers.includes(segId)) {
      drawTaperedLimb(ctx, a.x, a.y, b.x, b.y, rA + 2.2, rB + 1.8, person.equipment.limbs.color, '#64748b');
    }
    if (!xray && segId === 'forearmR') drawDetailedHand(ctx, a, b, skinMain, skinOutline);
    if (segId === 'shinR') drawDetailedFoot(ctx, a, b, dir, skinMain, skinOutline, xray);
  }

  // 5. Overlays: helmets, armbands, blood stains, tourniquets, splints, and X-ray bones
  for (const seg of person.segments) {
    if (seg.severed) continue;
    const segId = seg.id;
    const a = person.pts[seg.a];
    const b = person.pts[seg.b];

    if (!xray) {

      const headArmor = person.equipment.head;
      if (headArmor && headArmor.durability > 0 && segId === 'head') {
        const dir = person.facing || 1;
        ctx.fillStyle = headArmor.color;
        ctx.beginPath();
        ctx.arc(a.x, a.y - 3, 15.2, Math.PI * 0.92, Math.PI * 2.08);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (headArmor.id === 'altyn') {
          // Titanium face shield + armored glass slit
          ctx.fillStyle = '#333b37';
          ctx.fillRect(a.x + (dir > 0 ? -4 : -13), a.y - 4, 17, 13);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
          ctx.fillRect(a.x + (dir > 0 ? 1 : -11), a.y - 2, 10, 4);
        }
      }

      // Faction armband
      if (person.faction !== 'neutral' && segId === 'upperArmR') {
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        ctx.fillStyle = person.faction === 'blue' ? '#3b82f6' : '#ef4444';
        ctx.fillRect(mx - 7, my - 3, 14, 6);
      }

      // Blood stains & torn clothing gashes
      const clothDamaged = person.equipment.clothing && person.equipment.clothing.durability < person.equipment.clothing.maxDurability * 0.75;
      for (const st of person.bloodStains) {
        if (st.segId !== segId) continue;
        const sx = a.x + (b.x - a.x) * st.t;
        const sy = a.y + (b.y - a.y) * st.t;
        if (clothDamaged && person.equipment.clothing.covers.includes(segId)) {
          // Skin visible through torn fabric + frayed rim
          ctx.fillStyle = skinMain;
          ctx.beginPath();
          ctx.ellipse(sx, sy, st.radius * 0.72, st.radius * 0.48, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(127, 29, 29, 0.78)';
        ctx.beginPath();
        ctx.arc(sx, sy, st.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // DETAILED X-RAY SKELETON & ORGANS
      if (segId === 'chest') {
        const sLen = Math.hypot(b.x - a.x, b.y - a.y) || 22;
        const sAng = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(sAng);

        // Thoracic vertebrae
        for (let i = 0; i <= 5; i++) {
          const vy = (i / 5) * (sLen + 4);
          ctx.fillStyle = person.spineInjury ? '#f59e0b' : 'rgba(226, 232, 240, 0.85)';
          ctx.fillRect(-3, vy - 1.5, 6, 3);
        }

        // 6 pairs of anatomical rib arcs + sternum
        ctx.lineWidth = 1.6;
        for (let r = 0; r < 6; r++) {
          const ry = 4 + r * ((sLen + 2) / 6);
          const rw = 10 + Math.sin((r / 5) * Math.PI) * 3.5;
          ctx.strokeStyle = (person.ribFracture && r === 2) ? '#f59e0b' : 'rgba(226, 232, 240, 0.62)';
          ctx.beginPath();
          ctx.ellipse(0, ry, rw, 2.2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (person.ribFracture) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(6, 11);
          ctx.lineTo(11, 15);
          ctx.stroke();
        }

        // Lungs
        const cy = sLen * 0.6;
        const lungScale = person.pneumothorax ? Math.max(0.32, 1 - person.pneumoSeverity * 0.68) : 1;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.ellipse(-6.5, cy, 5.2, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = person.pneumothorax ? 'rgba(239, 68, 68, 0.42)' : 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.ellipse(6.5, cy, 5.2 * lungScale, 9.5 * lungScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Beating Heart
        const beat = person.cardiacArrest ? 0 : Math.sin(person.ecgPhase * Math.PI * 2) * 1.5;
        ctx.fillStyle = person.cardiacArrest ? '#52525b' : '#ef4444';
        ctx.beginPath();
        ctx.arc(-2, cy + 2, 4.4 + Math.max(0, beat), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (segId === 'abdomen') {
        const sLen = Math.hypot(b.x - a.x, b.y - a.y) || 40;
        const sAng = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(sAng);

        // Lumbar vertebrae
        for (let i = 0; i <= 5; i++) {
          const vy = (i / 5) * sLen;
          ctx.fillStyle = person.spineInjury ? '#ef4444' : 'rgba(226, 232, 240, 0.8)';
          ctx.fillRect(-3, vy - 1.5, 6, 3);
        }
        // Pelvis wings
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, sLen - 3, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Abdominal aorta
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, sLen);
        ctx.stroke();
        ctx.restore();
      } else if (segId !== 'head') {
        const thick = seg.limb?.startsWith('leg') ? 3.5 : 2.6;
        drawAnatomicalBone(ctx, a.x, a.y, b.x, b.y, thick, seg.fractured);
        // Main limb artery
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(a.x + 2, a.y);
        ctx.lineTo(b.x + 2, b.y);
        ctx.stroke();
      }
    }

    // Tourniquet strap (always wraps perpendicular to the limb axis)
    if (person.tourniquets[segId]) {
      const ldx = b.x - a.x;
      const ldy = b.y - a.y;
      const llen = Math.hypot(ldx, ldy) || 1;
      const lnx = -ldy / llen;
      const lny = ldx / llen;
      const mx = a.x + ldx * 0.35;
      const my = a.y + ldy * 0.35;
      const w = Math.max(6, seg.radius + 1.5);
      ctx.strokeStyle = person.tourniquets[segId].timeSec > 90 ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(mx - lnx * w, my - lny * w);
      ctx.lineTo(mx + lnx * w, my + lny * w);
      ctx.stroke();
    }

    // Splint bar (aligned parallel to limb axis along its normal)
    if (seg.splinted) {
      const ldx = b.x - a.x;
      const ldy = b.y - a.y;
      const llen = Math.hypot(ldx, ldy) || 1;
      const lnx = -ldy / llen;
      const lny = ldx / llen;
      const off = seg.radius + 1;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(a.x + lnx * off, a.y + lny * off);
      ctx.lineTo(b.x + lnx * off, b.y + lny * off);
      ctx.stroke();
    }
  }

  // Lodged bullets/shrapnel in X-ray
  if (xray) {
    for (const frag of person.lodgedFragments) {
      const seg = person.segments.find((s) => s.id === frag.segId);
      if (!seg || seg.severed) continue;
      const a = person.pts[seg.a];
      const b = person.pts[seg.b];
      const fx = a.x + (b.x - a.x) * frag.t;
      const fy = a.y + (b.y - a.y) * frag.t;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wound inspection markers
  if (world.mode === 'inspect' || world.mode === 'med') {
    for (const w of person.wounds) {
      const seg = person.segments.find((s) => s.id === w.segId);
      if (!seg || seg.severed) continue;
      const a = person.pts[seg.a];
      const b = person.pts[seg.b];
      const wx = a.x + (b.x - a.x) * w.t;
      const wy = a.y + (b.y - a.y) * w.t;
      ctx.strokeStyle = w.treated ? '#22c55e' : '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wx, wy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Faction AI weapon (detailed model parallel to forearm/aim angle!)
  if (person.faction !== 'neutral' && !person.cardiacArrest && !person.segments.find((s) => s.id === 'forearmR')?.severed) {
    const h = person.pts.handR;
    const elb = person.pts.elbowR;
    const armAngle = person.aimAngle != null
      ? person.aimAngle
      : Math.atan2(h.y - elb.y, h.x - elb.x);
    const flip = Math.cos(armAngle) < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(armAngle);
    if (flip < 0) ctx.scale(1, -1);
    ctx.translate(6, -2);
    drawWeaponShape(ctx, person.weaponId || 'ak74', false, false, person.boltOffset || 0, person.muzzleFlash || 0);
    ctx.restore();
  }

  // Field Medic red cross badge on chest/helmet
  if (person.isMedic) {
    const ch = person.pts.chest;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ch.x - 6, ch.y - 6, 12, 12);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ch.x - 1.5, ch.y - 4.5, 3, 9);
    ctx.fillRect(ch.x - 4.5, ch.y - 1.5, 9, 3);
  }

  // Label
  const head = person.pts.head;
  ctx.font = '600 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isSelected ? '#38bdf8' : '#94a3b8';
  const tag = person.isMedic ? ' [МЕД]' : person.faction === 'blue' ? ' [С]' : person.faction === 'red' ? ' [К]' : '';
  ctx.fillText(`#${person.id}${tag}`, head.x, head.y - 25);
}

export function renderECG(canvas, person) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#070a0f';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(34, 197, 94, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < w; x += 20) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  ctx.stroke();

  if (!person) return;

  ctx.strokeStyle = person.cardiacArrest ? '#ef4444' : '#22c55e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();

  const mid = h * 0.56;
  for (let x = 0; x < w; x++) {
    let y = mid;
    if (!person.cardiacArrest) {
      const p = ((x / w) * 2.2 - person.ecgPhase + 4) % 1;
      if (p > 0.12 && p < 0.18) y -= 4;
      else if (p >= 0.22 && p < 0.25) y += 5;
      else if (p >= 0.25 && p < 0.29) y -= 26;
      else if (p >= 0.29 && p < 0.33) y += 8;
      else if (p >= 0.42 && p < 0.52) y -= 6;
    }
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
