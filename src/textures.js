// Procedural offscreen CanvasPattern textures cached once for zero-allocation rendering

let cache = null;

function makePattern(ctx, size, drawFn) {
  const c = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(size, size)
    : document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  drawFn(g, size);
  return ctx.createPattern(c, 'repeat');
}

export function getTextures(ctx) {
  if (cache) return cache;
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return {};

  cache = {
    concrete: makePattern(ctx, 64, (g, s) => {
      g.fillStyle = '#64748b';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(15, 23, 42, 0.16)' : 'rgba(226, 232, 240, 0.1)';
        g.fillRect((i * 19) % s, (i * 37) % s, 2, 2);
      }
      g.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, 32); g.lineTo(s, 32);
      g.stroke();
    }),

    brick: makePattern(ctx, 48, (g, s) => {
      g.fillStyle = '#7c3a2d';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(203, 213, 225, 0.22)';
      for (let y = 0; y < s; y += 12) {
        g.fillRect(0, y, s, 1.5);
        const offset = (y / 12) % 2 === 0 ? 0 : 12;
        for (let x = offset; x < s; x += 24) {
          g.fillRect(x, y, 1.5, 12);
        }
      }
      for (let i = 0; i < 40; i++) {
        g.fillStyle = 'rgba(0, 0, 0, 0.12)';
        g.fillRect((i * 13) % s, (i * 29) % s, 3, 2);
      }
    }),

    wood: makePattern(ctx, 48, (g, s) => {
      g.fillStyle = '#8b5a2b';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(42, 24, 10, 0.24)';
      g.lineWidth = 1;
      for (let y = 3; y < s; y += 6) {
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(s * 0.3, y + 1.5, s * 0.7, y - 1.5, s, y);
        g.stroke();
      }
    }),

    sandbag: makePattern(ctx, 32, (g, s) => {
      g.fillStyle = '#9b8b6b';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0, 0, 0, 0.08)';
      for (let y = 0; y < s; y += 4) {
        for (let x = (y % 8 === 0 ? 0 : 2); x < s; x += 4) {
          g.fillRect(x, y, 2, 2);
        }
      }
    }),

    asphalt: makePattern(ctx, 64, (g, s) => {
      g.fillStyle = '#11161f';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)';
        g.fillRect((i * 23) % s, (i * 41) % s, 2, 2);
      }
    }),
  };
  return cache;
}
