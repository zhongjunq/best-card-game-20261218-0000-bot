// effects.js — the flourish layer: floating damage numbers, screen
// shake on a heavy clash, and a confetti burst when you win.
// Pure DOM/CSS animation; everything cleans itself up.

export function floatText(host, text, className) {
  if (!host) return;
  const el = document.createElement('div');
  el.className = `floater ${className || ''}`;
  el.textContent = text;
  el.style.left = `${38 + Math.random() * 24}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

export function shakeTable(stage, strength = 1) {
  if (!stage) return;
  stage.classList.remove('shake');
  void stage.offsetWidth; // restart the animation
  stage.style.setProperty('--shake', `${strength * 7}px`);
  stage.classList.add('shake');
  setTimeout(() => stage.classList.remove('shake'), 500);
}

const CONFETTI_COLOURS = ['#ff5a3c', '#2ea8ff', '#3fd97a', '#ffc93c', '#fff3d6'];
const CONFETTI_SHAPES = ['▲', '●', '◆', '★'];

export function confettiBurst(host, count = 90) {
  if (!host) return;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.textContent = CONFETTI_SHAPES[i % CONFETTI_SHAPES.length];
    piece.style.color = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.fontSize = `${12 + Math.random() * 18}px`;
    piece.style.animationDelay = `${Math.random() * 0.7}s`;
    piece.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
    host.appendChild(piece);
    setTimeout(() => piece.remove(), 4600);
  }
}

export function pulseElement(el) {
  if (!el) return;
  el.classList.remove('pulse');
  void el.offsetWidth;
  el.classList.add('pulse');
}
