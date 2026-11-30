export const turn = Math.PI * 2;
const speedLimit = 25 * Math.PI / 180;
const hues = ['228,163,180', '210,178,122', '165,211,174', '149,190,225',
  '196,169,228', '227,169,145', '115,193,188', '222,213,200'];
const offsets = [.23, -.48, .67, -.91, 1.15, -1.41, 1.63, 1.96];

export const bound = (value, min, max) => Math.max(min, Math.min(value, max));
export const angleBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createMoonDial(seed) {
  const random = randomStream(seed);
  const origin = -Math.PI / 2 + (random() - .5) * .14;
  const motes = hues.map((color, index) => ({
    color,
    home: origin + index * turn / 8,
    offset: offsets[index] + (random() - .5) * .055,
    phase: random() * turn,
    settled: false,
    arrival: 0,
    angle: 0,
    radial: 0,
    glideAngle: 0,
    glideRadius: 0,
  }));
  return { motes, rotation: 0, velocity: 0, drag: 0, time: 0, settled: 0 };
}

export function advanceMoonDial(dial, dt, direction, active, onSettle) {
  dial.time += dt;
  const velocity = direction * speedLimit + dial.drag * 2.8;
  const desired = bound(velocity, -speedLimit, speedLimit);
  dial.velocity += (desired - dial.velocity) * (1 - Math.exp(-4 * dt));
  const step = dial.velocity * dt;
  if (Math.sign(step) === Math.sign(dial.drag)) {
    dial.drag -= Math.sign(step) * Math.min(Math.abs(dial.drag), Math.abs(step));
  }
  dial.rotation += step;

  dial.motes.forEach((mote, index) => {
    if (!mote.settled) {
      mote.angle = mote.home - mote.offset + dial.rotation + Math.sin(dial.time * .54 + mote.phase) * .021;
      mote.radial = Math.cos(dial.time * .72 + mote.phase) * .013;
      if (!active || Math.abs(angleBetween(mote.angle, mote.home)) >= .085) return;
      mote.settled = true;
      mote.glideAngle = angleBetween(mote.home, mote.angle);
      mote.glideRadius = mote.radial;
      dial.settled += 1;
      onSettle(index);
    }

    mote.arrival = Math.min(1, mote.arrival + dt / 1.5);
    const remaining = (1 - mote.arrival) ** 3;
    mote.angle = mote.home + mote.glideAngle * remaining;
    mote.radial = mote.glideRadius * remaining + .115 * (1 - remaining);
  });
}
