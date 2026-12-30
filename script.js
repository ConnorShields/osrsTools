// ---- Settings ----
const DURATION = 56;
const WARNING_AT = 5;

// When the timer changes colour, in seconds remaining.
// Worked back from attack 14 landing at 0: attacks are 3.6s apart and a combo
// adds 2.4s, so attack 11 starts at 13.2s and attack 1 at 51.6s. Both windows
// open slightly early to give you time to react.
const COMBOS = [
  { from: 53, to: 49 },
  { from: 14, to: 10 },
];

const MIN_WIDTH = 120;
const MIN_HEIGHT = 90;
const STORAGE_KEY = "cerberus-timer-box";

const timer = document.getElementById("timer");
const timeText = document.getElementById("time");
const label = document.getElementById("label");
const resizeHandle = document.getElementById("resize");
const guide = document.getElementById("guide");
const toggle = document.getElementById("toggle");
const pauseButton = document.getElementById("pause");
const resetButton = document.getElementById("reset");

// ---- Countdown ----
let startedAt = null; // null when idle or paused
let pausedLeft = null; // seconds left when paused, otherwise null

function secondsLeft() {
  if (pausedLeft !== null) return pausedLeft;
  if (startedAt === null) return DURATION;
  return DURATION - (performance.now() - startedAt) / 1000;
}

function render() {
  if (startedAt !== null && secondsLeft() <= 0) startedAt = null;

  const paused = pausedLeft !== null;
  const active = paused || startedAt !== null;
  const left = secondsLeft();
  const inCombo = active && COMBOS.some((c) => left <= c.from && left > c.to);

  timeText.textContent = Math.ceil(left);
  timer.classList.toggle("in-combo", inCombo);
  label.textContent = !active ? "Ready" : paused ? "Paused" : inCombo ? "Combo attack" : "Wait";
  pauseButton.textContent = paused ? "Resume" : "Pause";
  pauseButton.disabled = resetButton.disabled = !active;
}

function start(from = DURATION) {
  pausedLeft = null;
  startedAt = performance.now() - (DURATION - from) * 1000;
  render();
  scheduleBeeps(startedAt);
}

function togglePause() {
  if (pausedLeft !== null) {
    start(pausedLeft);
  } else if (startedAt !== null && secondsLeft() > 0) {
    pausedLeft = secondsLeft();
    startedAt = null;
    cancelBeeps();
    render();
  }
}

function reset() {
  startedAt = null;
  pausedLeft = null;
  cancelBeeps();
  render();
}

// An interval keeps working when the window is behind the game;
// requestAnimationFrame would pause.
setInterval(render, 50);

// ---- Sound ----
// Beeps are queued on the audio clock when the timer starts or resumes, so they stay on
// time even if the browser slows down a background tab.
let audio = null;
let queued = [];

function cancelBeeps() {
  queued.forEach((osc) => osc.stop());
  queued = [];
}

async function scheduleBeeps(run) {
  cancelBeeps();

  audio ??= new AudioContext();
  await audio.resume();
  if (startedAt !== run) return; // stopped or restarted while audio was waking up

  const left = secondsLeft();
  const end = audio.currentTime + left;
  if (left > WARNING_AT) queued.push(beep(end - WARNING_AT, 660, 0.2));
  queued.push(beep(end, 990, 0.6));
}

function beep(at, frequency, length) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.4, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + length);
  return osc;
}

// ---- Move and resize ----
let box = loadBox();
let drag = null;
let dragged = false; // stops the click after a drag from starting the timer

function loadBox() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && ["x", "y", "w", "h"].every((k) => Number.isFinite(saved[k]))) return saved;
  } catch {
    // Missing or unreadable: use the default below
  }
  const space = innerWidth > 800 ? innerWidth - guide.offsetWidth : innerWidth;
  const w = Math.min(360, space - 40);
  const h = w * 0.8;
  return { x: (space - w) / 2, y: (innerHeight - h) / 2, w, h };
}

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function placeBox() {
  box.w = clamp(box.w, MIN_WIDTH, Math.max(MIN_WIDTH, innerWidth));
  box.h = clamp(box.h, MIN_HEIGHT, Math.max(MIN_HEIGHT, innerHeight));
  box.x = clamp(box.x, 0, Math.max(0, innerWidth - box.w));
  box.y = clamp(box.y, 0, Math.max(0, innerHeight - box.h));
  timer.style.left = `${box.x}px`;
  timer.style.top = `${box.y}px`;
  timer.style.width = `${box.w}px`;
  timer.style.height = `${box.h}px`;
}

document.addEventListener("pointerdown", () => { dragged = false; }, true);

timer.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const resizing = e.target === resizeHandle;
  drag = { startX: e.clientX, startY: e.clientY, box: { ...box }, resizing };
  dragged = resizing;
  timer.setPointerCapture(e.pointerId);
});

timer.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;
  if (!dragged && Math.hypot(dx, dy) < 5) return;
  dragged = true;

  const from = drag.box;
  if (drag.resizing) {
    box.w = Math.min(from.w + dx, innerWidth - from.x);
    box.h = Math.min(from.h + dy, innerHeight - from.y);
  } else {
    box.x = from.x + dx;
    box.y = from.y + dy;
  }
  placeBox();
});

function endDrag() {
  if (drag && dragged) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(box));
    } catch {
      // Storage blocked: the position just won't be remembered
    }
  }
  drag = null;
}
timer.addEventListener("pointerup", endDrag);
timer.addEventListener("pointercancel", endDrag);
addEventListener("resize", placeBox);

// ---- Clicks ----
document.documentElement.addEventListener("click", (e) => {
  if (dragged || e.target.closest("#guide, #toggle, #controls")) return;
  start();
});

pauseButton.addEventListener("click", togglePause);
resetButton.addEventListener("click", reset);

toggle.addEventListener("click", () => {
  guide.hidden = !guide.hidden;
  toggle.textContent = guide.hidden ? "Show guide" : "Hide guide";
  toggle.setAttribute("aria-expanded", String(!guide.hidden));
});

placeBox();
render();
