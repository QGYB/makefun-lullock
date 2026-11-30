import { randomStream, turn } from './moonDial.js';

const ink = (color, opacity) => `rgba(${color},${opacity})`;
const silver = '188,176,206';

export function disc(ctx, x, y, radius, paint) {
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, turn);
  ctx.fill();
}

function halo(ctx, x, y, radius, color, alpha) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, ink(color, alpha));
  glow.addColorStop(.32, ink(color, alpha * .52));
  glow.addColorStop(1, ink(color, 0));
  disc(ctx, x, y, radius, glow);
}

function circleLine(ctx, x, y, radius, paint, width = 1) {
  ctx.strokeStyle = paint;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, turn);
  ctx.stroke();
}

function diamond(ctx, x, y, width, height, paint) {
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x - width, y);
  ctx.closePath();
  ctx.fill();
}

export function createNightRenderer(canvas, seed) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const random = randomStream(seed ^ 0x4a6821);
  const stars = Array.from({ length: 245 }, () => ({
    x: random(), y: random(), size: random(), opacity: random(),
  }));
  const lunarDust = Array.from({ length: 340 }, () => ({
    x: random() * 2 - 1, y: random() * 2 - 1, size: random(), shade: random(),
  }));
  let width;
  let height;
  let geometry;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    geometry = { x: width / 2, y: height * .545, radius: Math.min(height * .286, width * .36) };
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSky(dusk) {
    const light = 1 - dusk;
    const sky = ctx.createLinearGradient(0, 0, width * .22, height);
    sky.addColorStop(0, `rgb(${5 + 13 * light},${6 + 13 * light},${13 + 22 * light})`);
    sky.addColorStop(.67, `rgb(${8 + 24 * light},${8 + 18 * light},${17 + 33 * light})`);
    sky.addColorStop(1, `rgb(${10 + 39 * light},${9 + 24 * light},${17 + 43 * light})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    halo(ctx, width * .48, height * .74, Math.max(width * .53, height * .72), '143,104,154', .15 * light);
    halo(ctx, width * .53, height * .52, geometry.radius * 2.5, '119,128,179', .22 * light);
    const starlight = (.15 + .85 * light ** .75) * (.52 + .54 * Math.sin(Math.PI * dusk ** .7));
    for (const star of stars) {
      const x = star.x * width;
      const y = star.y * height;
      const glow = (.12 + star.opacity * .58) * starlight;
      if (star.size > .974) {
        halo(ctx, x, y, 10, silver, glow * .52);
        diamond(ctx, x, y, 2.5, 4, ink(silver, glow));
      } else {
        disc(ctx, x, y, .3 + star.size ** 3 * .86, ink(silver, glow));
      }
    }

    drawHorizon(light);
    const shade = ctx.createRadialGradient(width / 2, height * .52, height * .22,
      width / 2, height * .52, Math.hypot(width, height) * .52);
    shade.addColorStop(0, 'rgba(5,5,13,0)');
    shade.addColorStop(1, 'rgba(5,5,13,.63)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }

  function drawHorizon(light) {
    for (let layer = 0; layer < 3; layer++) {
      const y = height * (.865 + layer * .042);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(width * .19, y - 58 + layer * 12, width * .37, y + 45, width * .58, y + 13);
      ctx.bezierCurveTo(width * .78, y - 8, width * .88, y - 47 + layer * 10, width, y - 39 + layer * 10);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = ink('10,12,28', light * (.23 + layer * .08));
      ctx.fill();
      ctx.strokeStyle = ink('153,122,169', light * .12);
      ctx.stroke();
    }
  }

  function drawMoon(radius, light) {
    const blue = '158,163,209';
    halo(ctx, 0, 0, radius * 2.2, blue, light * .16);
    const face = ctx.createLinearGradient(-radius, -radius, radius, radius);
    face.addColorStop(0, '#bcb1cd');
    face.addColorStop(.62, '#7c789e');
    face.addColorStop(1, '#393e64');
    ctx.save();
    ctx.globalAlpha = light * .89;
    disc(ctx, 0, 0, radius, face);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, turn);
    ctx.clip();
    for (const fleck of lunarDust) {
      disc(ctx, fleck.x * radius, fleck.y * radius, .35 + fleck.size * radius * .039,
        ink(fleck.shade > .48 ? '54,55,87' : '213,193,223', .07 + fleck.size * .2));
    }
    for (let stripe = 0; stripe < 7; stripe++) {
      const y = radius * (.12 + stripe * .14);
      ctx.beginPath();
      ctx.moveTo(-radius, y);
      ctx.bezierCurveTo(-radius * .59, y - radius * .45, radius * .33, y + radius * .3, radius, y - radius * .27);
      ctx.strokeStyle = ink('231,207,222', .12);
      ctx.stroke();
    }
    const shadow = ctx.createRadialGradient(radius * .48, -radius * .43, radius * .57,
      radius * .48, -radius * .43, radius * 1.12);
    shadow.addColorStop(0, '#1b2039');
    shadow.addColorStop(.68, '#242844');
    shadow.addColorStop(1, 'rgba(40,43,72,0)');
    disc(ctx, 0, 0, radius, shadow);
    ctx.restore();
    circleLine(ctx, 0, 0, radius, ink(silver, .4 * light));
  }

  function drawMoonDial(dial, dusk, visibility) {
    const { x, y, radius } = geometry;
    const light = (1 - .72 * dusk) * visibility;
    ctx.save();
    ctx.translate(x, y);
    halo(ctx, 0, 0, radius * 1.48, '137,128,179', .09 * light);
    for (const [scale, opacity] of [[.48, .21], [.53, .08], [.73, .14], [.87, .19],
      [.967, .24], [1, .62], [1.037, .28], [1.17, .24]]) {
      circleLine(ctx, 0, 0, radius * scale, ink(silver, opacity * light));
    }

    for (let tick = 0; tick < 96; tick++) {
      const angle = dial.motes[0].home + tick * turn / 96;
      const major = tick % 12 === 0;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      ctx.strokeStyle = ink(silver, (major ? .6 : .29) * light);
      ctx.beginPath();
      ctx.moveTo(cosine * radius * 1.195, sine * radius * 1.195);
      ctx.lineTo(cosine * radius * (major ? 1.255 : 1.217), sine * radius * (major ? 1.255 : 1.217));
      ctx.stroke();
    }

    drawMoon(radius * .299, light);
    for (const sign of [-1, 1]) {
      diamond(ctx, sign * radius * .406, 0, radius * .017, radius * .028, ink(silver, .64 * light));
      diamond(ctx, 0, sign * radius * .407, radius * .012, radius * .02, ink(silver, .42 * light));
    }

    // Sparse moving inlays make the shared rotation visible between the lights.
    for (let index = 0; index < 32; index++) {
      const angle = index * turn / 32 + dial.rotation;
      diamond(ctx, Math.cos(angle) * radius * .92, Math.sin(angle) * radius * .92,
        radius * .008, radius * .013, ink(silver, (index % 4 === 0 ? .55 : .24) * light));
    }

    for (const mote of dial.motes) {
      const x = Math.cos(mote.home) * radius * 1.115;
      const y = Math.sin(mote.home) * radius * 1.115;
      halo(ctx, x, y, radius * .146, mote.color, (.14 + .22 * mote.arrival) * light);
      disc(ctx, x, y, radius * .052, ink('22,22,42', .8 * visibility));
      circleLine(ctx, x, y, radius * .052, ink(mote.color, .72 * light));
      diamond(ctx, x, y, radius * .015, radius * .021, ink(mote.color, .69 * light));
    }

    for (const mote of dial.motes) {
      const distance = radius * (1 + mote.radial);
      const x = Math.cos(mote.angle) * distance;
      const y = Math.sin(mote.angle) * distance;
      const glow = (1 - .26 * mote.arrival) * light;
      halo(ctx, x, y, radius * .17, mote.color, .64 * glow);
      disc(ctx, x, y, radius * .022, ink(mote.color, glow));
      halo(ctx, x - radius * .005, y - radius * .006, radius * .024, '237,223,227', glow * .9);
    }
    ctx.restore();
  }

  return { ctx, center: () => geometry, drawSky, drawMoonDial };
}
