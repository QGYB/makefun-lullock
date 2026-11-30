export function createQuietSound() {
  let context;
  let master;
  let dusk = 0;
  let muted = false;

  function quietTo(value) {
    dusk = value;
    if (master) {
      master.gain.setTargetAtTime(muted ? 0 : .72 - .66 * dusk, context.currentTime, .65);
    }
  }

  function wake() {
    if (!context) {
      if (!window.AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 211;
      filter.Q.value = .24;
      filter.connect(master);
      [55, 55.35].forEach((frequency, index) => {
        const wave = context.createOscillator();
        const level = context.createGain();
        wave.type = index === 0 ? 'sine' : 'triangle';
        wave.frequency.value = frequency;
        level.gain.value = .025;
        wave.connect(level).connect(filter);
        wave.start();
      });
      quietTo(dusk);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function settle(index) {
    if (!context || muted || context.state !== 'running') return;
    const notes = [220, 246.94, 277.18, 329.63, 369.99, 440, 493.88, 554.37];
    const start = context.currentTime;
    [1, 2].forEach(harmonic => {
      const tone = context.createOscillator();
      const envelope = context.createGain();
      tone.frequency.value = notes[index] * harmonic;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(.044 / harmonic ** 3, start + .19);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + 2.6);
      tone.connect(envelope).connect(master);
      tone.start(start);
      tone.stop(start + 2.7);
    });
  }

  function toggle() {
    wake();
    muted = !muted;
    quietTo(dusk);
    return muted;
  }

  return { wake, settle, quietTo, toggle };
}
