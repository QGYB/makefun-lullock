import { advanceMoonDial } from './moonDial.js';

export function setScreenshotState(shot, session) {
  if (shot === 'start') return true;
  if (shot === 'play' || shot === 'end') {
    const dial = session.dial;
    const quiet = () => {};
    // Sweep the same dial that players use and let the real capture rule settle the lights.
    for (const direction of [-1, 1]) {
      const goal = direction < 0 ? 3 : shot === 'play' ? 6 : 8;
      while (dial.settled < goal) advanceMoonDial(dial, 1 / 60, direction, true, quiet);
    }
    for (let frame = 0; frame < 110; frame++) advanceMoonDial(dial, 1 / 60, 0, false, quiet);
    session.phase = shot === 'end' ? 'breathing' : 'playing';
    session.opening = 0;
    session.dusk = shot === 'end' ? 1 : .72;
    session.breathTime = shot === 'end' ? 5.15 : 0;
    return true;
  }
  return false;
}
