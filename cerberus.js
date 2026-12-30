// ---- Settings ----
const DURATION = 56;
const WARNING_AT = 5;

// When the timer changes colour, in seconds remaining.
// Worked back from attack 14 landing at 0: attacks are 3.6s apart and a combo
// adds 2.4s, so the second combo (attack 11) starts at 13.2s. The window opens
// slightly early to give you time to react. The opening combo is left out.
const COMBOS = [
  { from: 14.5, to: 10 },
];

const MIN_WIDTH = 120;
const MIN_HEIGHT = 90;
const STORAGE_KEY = "cerberus-timer-box";
const VOICE_KEY = "cerberus-timer-voices";
const MEDIA_KEY = "cerberus-timer-media-keys";
const LAYOUT_KEY = "cerberus-timer-layout";

const timer = document.getElementById("timer");
const resizeHandle = document.getElementById("resize");
const guide = document.getElementById("guide");
const toggle = document.getElementById("toggle");
const pauseButton = document.getElementById("pause");
const resetButton = document.getElementById("reset");
const voiceBoxes = [...document.querySelectorAll("#voices input")];

// ---- Countdown ----
let startedAt = null; // null when idle or paused
let pausedLeft = null; // seconds left when paused, otherwise null
let popOutTimer = null; // copy of the timer in the popped-out window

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

  const status = !active ? "Ready" : paused ? "Paused" : inCombo ? "Combo attack" : "Wait";
  for (const view of [timer, popOutTimer]) {
    if (!view) continue;
    view.classList.toggle("in-combo", inCombo);
    view.querySelector("#time").textContent = Math.ceil(left);
    view.querySelector("#label").textContent = status;
  }
  pauseButton.textContent = paused ? "Resume" : "Pause";
  pauseButton.disabled = resetButton.disabled = !active;
}

function start(from = DURATION) {
  pausedLeft = null;
  startedAt = performance.now() - (DURATION - from) * 1000;
  render();
  scheduleSounds(startedAt);
}

function togglePause() {
  if (pausedLeft !== null) {
    start(pausedLeft);
  } else if (startedAt !== null && secondsLeft() > 0) {
    pausedLeft = secondsLeft();
    startedAt = null;
    cancelSounds();
    render();
  }
}

function reset() {
  startedAt = null;
  pausedLeft = null;
  cancelSounds();
  render();
}

// An interval keeps working when the window is behind the game;
// requestAnimationFrame would pause.
setInterval(render, 50);

// ---- Sound ----
// Beeps and voice cues are queued on the audio clock when the timer starts or resumes, so they stay on
// time even if the browser slows down a background tab.
let audio = null;
let queued = [];

function cancelSounds() {
  queued.forEach((sound) => sound.stop());
  queued = [];
  window.speechSynthesis?.cancel();
}

async function scheduleSounds(run) {
  cancelSounds();

  audio ??= new AudioContext();
  await audio.resume();
  if (startedAt !== run) return; // stopped or restarted while audio was waking up

  const left = secondsLeft();
  const end = audio.currentTime + left;
  if (left > WARNING_AT) {
    queued.push(beep(end - WARNING_AT, 660, 0.2), voiceCue(end - WARNING_AT, "five"));
  }
  queued.push(beep(end, 990, 0.6), voiceCue(end, "zero"));
  for (const combo of COMBOS) {
    if (left > combo.from) queued.push(voiceCue(end - combo.from, "combo"));
  }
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

// A silent sound that ends at the right moment and triggers the browser's voice.
function voiceCue(at, text) {
  const cue = audio.createConstantSource();
  cue.offset.value = 0;
  cue.connect(audio.destination);
  cue.onended = () => {
    const enabled = voiceBoxes.find((input) => input.value === text).checked;
    if (enabled && queued.includes(cue)) speak(text); // not if it was cancelled
  };
  cue.start();
  cue.stop(at);
  return cue;
}

function speak(text) {
  if (!window.speechSynthesis) return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-US";
  // Voices installed on the computer start faster than online ones
  const voice = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith("en"));
  if (voice) speech.voice = voice;
  speech.rate = 1.2;
  speechSynthesis.speak(speech);
}

// Remember which voice lines are ticked
try {
  const saved = JSON.parse(localStorage.getItem(VOICE_KEY));
  if (Array.isArray(saved)) voiceBoxes.forEach((input) => { input.checked = saved.includes(input.value); });
} catch {
  // Missing or unreadable: leave them all on
}

document.getElementById("voices").addEventListener("change", () => {
  const ticked = voiceBoxes.filter((input) => input.checked).map((input) => input.value);
  try {
    localStorage.setItem(VOICE_KEY, JSON.stringify(ticked));
  } catch {
    // Storage blocked: the choice just won't be remembered
  }
});

// ---- Media keys ----
// Browsers pass media keys to the page playing media, even when another window
// (the game) has focus. Looping a silent clip makes this page count as one.
// Off by default because it takes the keys from other music players.
const mediaBox = document.getElementById("media-keys");
let silence = null;

function silentClip() {
  const rate = 8000;
  const samples = rate * 10; // very short clips don't count as media in Chrome
  const wav = new DataView(new ArrayBuffer(44 + samples));
  const text = (at, s) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  wav.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); // PCM
  wav.setUint16(22, 1, true); // mono
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate, true);
  wav.setUint16(32, 1, true);
  wav.setUint16(34, 8, true); // 8 bit, where 128 is silence
  text(36, "data");
  wav.setUint32(40, samples, true);
  new Uint8Array(wav.buffer, 44).fill(128);
  const clip = new Audio(URL.createObjectURL(new Blob([wav], { type: "audio/wav" })));
  clip.loop = true;
  return clip;
}

function updateMediaKeys() {
  if (!("mediaSession" in navigator)) return;
  const on = mediaBox.checked;
  const actions = {
    // The browser sends either play or pause for the play/pause key
    play: () => start(),
    pause: () => start(),
    nexttrack: () => start(),
    previoustrack: reset,
    stop: reset,
  };
  for (const [action, handler] of Object.entries(actions)) {
    try {
      navigator.mediaSession.setActionHandler(action, on ? handler : null);
    } catch {
      // This browser doesn't support that key
    }
  }
  if (on) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: "Cerberus Ghostless Timer" });
    silence ??= silentClip();
    silence.pause(); // starting again takes the keys back from other players
    silence.play().catch(() => {}); // blocked until the first click on the page
  } else {
    silence?.pause();
  }
}

try {
  mediaBox.checked = localStorage.getItem(MEDIA_KEY) === "on";
} catch {
  // Storage blocked: leave it off
}

mediaBox.addEventListener("change", () => {
  updateMediaKeys();
  try {
    localStorage.setItem(MEDIA_KEY, mediaBox.checked ? "on" : "off");
  } catch {
    // Storage blocked: the choice just won't be remembered
  }
});

// The keys go to whichever player started most recently, so restart the silent
// clip regularly to stay ahead of YouTube and others.
const RECLAIM_EVERY = 2000;

function reclaimMediaKeys() {
  if (!mediaBox.checked || !silence || silence.paused) return;
  silence.pause();
  silence.play().catch(() => {});
}
setInterval(reclaimMediaKeys, RECLAIM_EVERY);

// After a reload, the silent clip can only start once the page has been clicked.
// Later clicks take the keys back if another player, such as YouTube, has them.
document.addEventListener("click", () => {
  if (mediaBox.checked) updateMediaKeys();
});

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
  const { left, top, width, height } = area();
  const w = Math.min(360, width - 40);
  const h = w * 0.8;
  return { x: left + (width - w) / 2, y: top + (height - h) / 2, w, h };
}

// The part of the window that isn't covered by the menu
function area() {
  const bar = menu.getBoundingClientRect();
  const onTop = bar.width >= innerWidth;
  const left = onTop ? 0 : bar.right;
  const top = onTop ? bar.bottom : 0;
  return { left, top, width: innerWidth - left, height: innerHeight - top };
}

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function placeBox() {
  const { left, top, width, height } = area();
  box.w = clamp(box.w, MIN_WIDTH, Math.max(MIN_WIDTH, width));
  box.h = clamp(box.h, MIN_HEIGHT, Math.max(MIN_HEIGHT, height));
  box.x = clamp(box.x, left, Math.max(left, innerWidth - box.w));
  box.y = clamp(box.y, top, Math.max(top, innerHeight - box.h));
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

// ---- Move the button groups ----
const groups = [...document.querySelectorAll(".movable")];
let layout = {}; // group id -> { x, y }, only for groups that have been moved
let groupDrag = null;

try {
  layout = JSON.parse(localStorage.getItem(LAYOUT_KEY)) || {};
} catch {
  // Missing or unreadable: use the starting positions
}

function placeGroup(group) {
  const spot = layout[group.id];
  if (!spot || !Number.isFinite(spot.x) || !Number.isFinite(spot.y)) return;
  const { left, top } = area();
  group.style.right = "auto";
  group.style.left = `${clamp(spot.x, left, Math.max(left, innerWidth - group.offsetWidth))}px`;
  group.style.top = `${clamp(spot.y, top, Math.max(top, innerHeight - group.offsetHeight))}px`;
}

for (const group of groups) {
  group.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const { left, top } = group.getBoundingClientRect();
    groupDrag = { group, startX: e.clientX, startY: e.clientY, left, top };
  });
}

document.addEventListener("pointermove", (e) => {
  if (!groupDrag) return;
  const { group, startX, startY, left, top } = groupDrag;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  if (!dragged) {
    if (Math.hypot(dx, dy) < 5) return;
    dragged = true;
    // Captured only now, so that plain clicks still reach the buttons
    group.setPointerCapture(e.pointerId);
  }
  layout[group.id] = { x: left + dx, y: top + dy };
  placeGroup(group);
});

function endGroupDrag() {
  if (groupDrag && dragged) {
    const { left, top } = groupDrag.group.getBoundingClientRect();
    layout[groupDrag.group.id] = { x: left, y: top };
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    } catch {
      // Storage blocked: the positions just won't be remembered
    }
  }
  groupDrag = null;
}
document.addEventListener("pointerup", endGroupDrag);
document.addEventListener("pointercancel", endGroupDrag);
addEventListener("resize", () => groups.forEach(placeGroup));
groups.forEach(placeGroup);

// ---- Pop out ----
const popOutButton = document.getElementById("pop-out");
popOutButton.hidden = !("documentPictureInPicture" in window);

popOutButton.addEventListener("click", async () => {
  if (documentPictureInPicture.window) {
    documentPictureInPicture.window.close();
    return;
  }
  let pip;
  try {
    pip = await documentPictureInPicture.requestWindow({ width: 260, height: 200 });
  } catch (error) {
    console.error("Could not open the pop-out window", error);
    return;
  }

  for (const sheet of document.querySelectorAll('link[rel="stylesheet"]')) {
    const styles = pip.document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = sheet.href;
    pip.document.head.append(styles);
  }
  pip.document.title = document.title;
  pip.document.body.className = "pip";

  popOutTimer = pip.document.importNode(timer, true);
  popOutTimer.removeAttribute("style");
  popOutTimer.querySelector("#resize").remove();
  pip.document.body.append(popOutTimer);
  popOutButton.textContent = "Close picture in picture";
  render();

  pip.document.documentElement.addEventListener("click", () => {
    start();
    if (mediaBox.checked) updateMediaKeys();
  });

  // This window stays visible, so its timers keep running at full speed when
  // the main page is hidden. They stop when it closes.
  pip.setInterval(render, 50);
  pip.setInterval(reclaimMediaKeys, RECLAIM_EVERY);

  pip.addEventListener("pagehide", () => {
    popOutTimer = null;
    popOutButton.textContent = "Picture in picture";
  });
});

// ---- Clicks ----
// Drop the click that follows a drag, so dragging a button doesn't press it.
// Keyboard presses have detail 0 and always go through.
document.addEventListener("click", (e) => {
  if (!dragged || e.detail === 0) return;
  e.stopPropagation();
  e.preventDefault();
}, true);

document.documentElement.addEventListener("click", (e) => {
  if (e.target.closest("#guide, #menu, .controls")) return;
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
