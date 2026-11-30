import { angleBetween, bound } from './moonDial.js';

export function attachDialInput(canvas, center, play, gesture, restart) {
  const keys = new Set();
  const arrows = ['ArrowLeft', 'ArrowRight'];
  let pointer = null;
  let previous = null;

  function pointerAngle(event) {
    const { x, y, radius } = center();
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    return Math.hypot(dx, dy) > radius * .13 ? Math.atan2(dy, dx) : null;
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    gesture();
    if (restart()) return;
    pointer = event.pointerId;
    previous = pointerAngle(event);
    canvas.setPointerCapture(pointer);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    const next = pointerAngle(event);
    if (next !== null && previous !== null) {
      const delta = angleBetween(previous, next);
      if (Math.abs(delta) > .001) {
        const dial = play();
        if (dial) dial.drag = bound(dial.drag + delta, -Math.PI, Math.PI);
      }
    }
    previous = next;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === pointer) pointer = null;
    });
  }

  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    gesture();
    if (event.target.closest?.('button') && ['Enter', ' ', 'Tab'].includes(event.key)) return;
    if (event.key !== 'Tab' && !event.repeat && restart()) {
      event.preventDefault();
      return;
    }
    if (!arrows.includes(event.key)) return;
    event.preventDefault();
    if (play()) keys.add(event.key);
  });
  window.addEventListener('keyup', event => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());
  return () => Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
}
