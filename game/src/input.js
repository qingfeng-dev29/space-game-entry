// Kestrel Drift — helm input: the keyboard state, the mouse, and the one-shot
// commands (scan, map, restart) the main loop polls each frame.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys that went down since the last frame
  const mouse = { x: 0, y: 0, down: false, clicked: null, rightClicked: false, wheel: 0 };

  const onKeyDown = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  };
  const onKeyUp = (event) => keys.delete(event.code);
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  };
  const onMouseDown = (event) => {
    mouse.down = true;
    if (event.button === 2) mouse.rightClicked = true;
    else mouse.clicked = { x: mouse.x, y: mouse.y };
  };
  const onMouseUp = () => { mouse.down = false; };
  const onWheel = (event) => { event.preventDefault(); mouse.wheel += Math.sign(event.deltaY); };
  const onContext = (event) => event.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContext);

  return {
    keys,
    mouse,
    /** True once, on the frame a key goes down; the loop calls this before endFrame. */
    wasPressed: (code) => pressed.has(code),
    /** Consume the mouse events the frame has read. */
    endFrame: () => {
      pressed.clear();
      mouse.clicked = null;
      mouse.rightClicked = false;
      mouse.wheel = 0;
    },
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContext);
    },
  };
}
