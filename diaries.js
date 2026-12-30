const TICKS_KEY = "osrs-tools-diary-tasks";
const TIERS = ["Easy", "Medium", "Hard", "Elite"];

const byId = (id) => document.getElementById(id);
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const capital = (text) => text[0].toUpperCase() + text.slice(1);

let diaries = [];
let ticks = {};
try {
  ticks = JSON.parse(localStorage.getItem(TICKS_KEY)) || {};
} catch {
  // Missing or unreadable: nothing ticked
}

function add(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function levelOf(skill) {
  const levels = Bank.levels();
  if (!levels) return null;
  if (skill !== "combat") return levels[skill] ?? null;
  const base = (levels.defence + levels.hitpoints + Math.floor(levels.prayer / 2)) / 4;
  const best = Math.max(levels.attack + levels.strength, Math.floor(levels.ranged * 1.5), Math.floor(levels.magic * 1.5));
  return Math.floor(base + best * 13 / 40);
}

const isShort = (skill, level) => levelOf(skill) !== null && levelOf(skill) < level;

function drawMissing(parent, tier) {
  const levels = Object.entries(tier.skills).filter(([skill, { level }]) => isShort(skill, level));
  const quests = tier.quests.filter((quest) => Bank.quest(quest) && Bank.quest(quest) !== "FINISHED");
  add(parent, "h3", "What you're missing");
  const list = add(parent, "ul");
  for (const [skill, { level, boostable }] of levels) {
    const gap = `${capital(skill)} ${levelOf(skill)} of ${level}`;
    const boost = skill === "combat" ? "" : boostable ? ", can be boosted" : ", can't be boosted";
    add(list, "li", gap + boost, "missing");
  }
  for (const quest of quests) add(list, "li", `Quest: ${quest}`, "missing");
  if (!levels.length && !quests.length) add(list, "li", "Nothing: you have the levels and quests.", "done");

  if (tier.other.length) {
    add(parent, "h3", "Also needed (not checked)");
    const others = add(parent, "ul");
    for (const other of tier.other) add(others, "li", other);
  }
}

function drawTasks(parent, id, tier) {
  add(parent, "h3", "Tasks");
  const list = add(parent, "ul", "", "tasks");
  for (const task of tier.tasks) {
    const key = `${id}: ${task.text}`;
    const item = add(list, "li");
    const label = add(item, "label");
    const box = add(label, "input");
    box.type = "checkbox";
    box.checked = Boolean(ticks[key]);
    item.classList.toggle("ticked", box.checked);
    add(label, "span", task.text);
    box.addEventListener("change", () => {
      if (box.checked) ticks[key] = true;
      else delete ticks[key];
      item.classList.toggle("ticked", box.checked);
      try {
        localStorage.setItem(TICKS_KEY, JSON.stringify(ticks));
      } catch {
        // Storage blocked: the ticks just won't be remembered
      }
    });

    const needs = add(item, "ul");
    for (const need of task.needs) {
      const short = need.skill && isShort(need.skill, need.level);
      add(needs, "li", short ? `${need.text}, you have ${levelOf(need.skill)}` : need.text, short ? "missing" : "");
    }
    if (task.note) add(needs, "li", task.note, "note");
  }
}

function draw() {
  const finished = Bank.diaries();
  const isDone = (diary, tier) => finished?.[diary.name]?.includes(tier) ?? false;
  const total = diaries.reduce((sum, diary) => sum + TIERS.filter((tier) => isDone(diary, tier)).length, 0);

  byId("summary").replaceChildren();
  if (finished) {
    byId("summary").textContent = `${total} of ${diaries.length * TIERS.length} tiers finished.`;
  } else {
    const link = document.createElement("a");
    link.href = "bank.html";
    link.textContent = "Bank page";
    byId("summary").append("Connect RuneLite on the ", link, " to see what you have finished and what you're missing.");
  }

  const table = byId("regions");
  table.replaceChildren();
  const header = table.insertRow();
  for (const name of ["Region", ...TIERS]) add(header, "th", name);
  for (const diary of diaries) {
    const row = table.insertRow();
    add(row, "th", diary.name);
    for (const tier of TIERS) add(row, "td", isDone(diary, tier) ? "✓" : "–", isDone(diary, tier) ? "done" : "");
  }

  const todo = byId("todo");
  const open = new Set([...todo.querySelectorAll(":scope > details[open]")].map((details) => details.dataset.id));
  todo.replaceChildren();
  for (const diary of diaries) {
    for (const tier of diary.tiers) {
      if (isDone(diary, tier.name)) continue;
      const details = add(todo, "details");
      details.dataset.id = `${diary.name} ${tier.name}`;
      details.open = open.has(details.dataset.id);
      const summary = add(details, "summary", `${details.dataset.id} `);
      if (Bank.levels()) {
        const short = Object.entries(tier.skills).filter(([skill, { level }]) => isShort(skill, level)).length;
        const quests = tier.quests.filter((quest) => Bank.quest(quest) !== "FINISHED").length;
        const ready = !short && !quests;
        add(summary, "span", ready ? "levels and quests done" : `${plural(short, "level")} and ${plural(quests, "quest")} to go`, ready ? "done note" : "note");
      }
      drawMissing(details, tier);
      drawTasks(details, details.dataset.id, tier);
    }
  }
  if (!todo.children.length && diaries.length) add(todo, "p", "Every diary is finished.");
}

fetch("diaries.json")
  .then((response) => response.json())
  .then((data) => {
    diaries = data.sort((a, b) => a.name.localeCompare(b.name));
    draw();
    Bank.onChange(draw);
  })
  .catch(() => { byId("summary").textContent = "The diary list didn't load. Refresh to try again."; });
