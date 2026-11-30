import { bound } from './moonDial.js';
import { disc } from './render.js';

const intro = 3.15;
const cycle = 10;
export const breathDuration = intro + cycle * 3;
const ease = value => .5 - .5 * Math.cos(Math.PI * bound(value, 0, 1));

export function drawBreath(ctx, geometry, elapsed) {
  const intoCycle = Math.max(0, elapsed - intro) % cycle;
  const inhaling = intoCycle < 4;
  const progress = inhaling ? intoCycle / 4 : (intoCycle - 4) / 6;
  const expansion = inhaling ? ease(progress) : 1 - ease(progress);
  const { x, y, radius } = geometry;
  const centerY = y - radius * .24;
  const size = radius * (.32 + .18 * expansion);
  const visibility = ease((elapsed - 1.25) / 2.25) * ease((breathDuration - elapsed) / 1.35);

  ctx.save();
  ctx.globalAlpha = visibility;
  const glow = ctx.createRadialGradient(x, centerY, 0, x, centerY, size * 1.7);
  glow.addColorStop(0, 'rgba(174,163,208,.36)');
  glow.addColorStop(.53, 'rgba(159,145,198,.25)');
  glow.addColorStop(.66, 'rgba(133,121,167,.15)');
  glow.addColorStop(1, 'rgba(133,121,167,0)');
  disc(ctx, x, centerY, size * 1.7, glow);
  ctx.beginPath();
  ctx.arc(x, centerY, size, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(175,159,207,.55)';
  ctx.stroke();
  ctx.restore();

  return {
    text: inhaling ? 'breathe in' : 'breathe out',
    opacity: visibility * Math.sin(Math.PI * progress) ** .7 * .76,
    dialOpacity: 1 - ease(elapsed / intro),
  };
}
