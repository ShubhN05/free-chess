// Tells a tap from a drag. Follows one finger (or the mouse) at a time.

export function createDragTracker({
  threshold = 8, canDrag, onTap, onDragStart, onDragMove, onDrop,
}) {
  let press = null; // { id, from, x, y, moved, dragging }
  let waiting = [];

  function letGo() {
    press = null;
    const resolve = waiting;
    waiting = [];
    resolve.forEach(done => done());
  }

  const mine = point => press !== null && point.id === press.id;

  return {
    // Is a finger (or the mouse button) down on a square?
    holding: () => press !== null,
    // Resolves once nothing is held.
    released: () => (press ? new Promise(resolve => waiting.push(resolve)) : Promise.resolve()),

    down(point) {
      if (press?.dragging && point.id !== press.id) {
        // A second finger during a drag puts the piece back.
        const { from } = press;
        letGo();
        onDrop(from, null);
        return;
      }
      if (press || point.square === null) return;
      press = { id: point.id, from: point.square, x: point.x, y: point.y, moved: false, dragging: false };
    },
    move(point) {
      if (!mine(point)) return;
      if (!press.moved && Math.hypot(point.x - press.x, point.y - press.y) >= threshold) {
        press.moved = true;
        if (canDrag(press.from)) {
          press.dragging = true;
          onDragStart(press.from);
        }
      }
      if (press?.dragging) onDragMove(point.x, point.y);
    },
    up(point) {
      if (!mine(point)) return;
      const { from, moved, dragging } = press;
      letGo();
      if (dragging) onDrop(from, point.square);
      else if (!moved) onTap(from);
    },
    cancel(point) {
      if (!mine(point)) return;
      const { from, dragging } = press;
      letGo();
      if (dragging) onDrop(from, null);
    },
  };
}
