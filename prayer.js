// xp: for burying one, for bones that can be used without blessing them.
// gameName: what the game calls the blessed version, where it differs.
const ITEMS = [
  { id: "shards", name: "Blessed bone shards", shards: 1 },
  { id: "sun-kissed", name: "Sun-kissed bones", shards: 45 },
  { id: "wyrmling", name: "Wyrmling bones", gameName: "babywyrm bones", shards: 21, xp: 21, ectoXp: 30 },
  { id: "wyrm", name: "Wyrm bones", shards: 42, xp: 50 },
  { id: "wyvern", name: "Wyvern bones", shards: 58, xp: 72 },
  { id: "dragon", name: "Dragon bones", shards: 58, xp: 72 },
  { id: "drake", name: "Drake bones", shards: 67, xp: 80 },
  { id: "hydra", name: "Hydra bones", shards: 93, xp: 110 },
];

// Other ways to use the same bones. times: XP compared with burying them.
const METHODS = [
  { id: "chaos", times: 7 }, // 350%, and half the bones are saved on average
  { id: "offering", times: 3 },
  { id: "gilded", times: 3.5 },
  { id: "ecto", times: 4 },
];

const WINE_XP = 5;
const SUNFIRE_XP = 6;
const SHARDS_PER_JUG = 400;
const SPLINTERS_PER_JUG = 2;
const SPLINTERS_PER_CLEAR = 80; // Fortis Colosseum wave 1
const ZEALOT_SAVE = 0.05;
const PRAYER_KEY = "osrs-tools-prayer";

const byId = (id) => document.getElementById(id);
const format = (number) => number.toLocaleString("en-US");
const count = (input) => Math.max(0, Math.floor(Number(input.value) || 0));

// XP_FOR[level] is the XP that level starts at
const XP_FOR = [0, 0];
for (let level = 1, points = 0; level < 99; level++) {
  points += Math.floor(level + 300 * 2 ** (level / 7));
  XP_FOR.push(Math.floor(points / 4));
}
const levelAt = (xp) => XP_FOR.findLastIndex((start) => start <= xp);

let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(PRAYER_KEY)) || {};
} catch {
  // Missing or unreadable: use the starting values
}

for (const item of ITEMS) {
  const row = byId("bones").insertRow();
  const name = document.createElement("th");
  name.textContent = item.name;
  row.append(name);

  item.input = document.createElement("input");
  item.input.type = "number";
  item.input.min = "0";
  item.input.step = "1";
  item.input.value = saved.items?.[item.id] ?? 0;
  item.input.setAttribute("aria-label", `${item.name} banked`);
  row.insertCell().append(item.input);

  for (const value of [item.shards, item.shards * WINE_XP, item.shards * SUNFIRE_XP]) {
    row.insertCell().textContent = format(value);
  }
  item.total = row.insertCell();
  for (const cell of row.cells) if (cell !== name) cell.className = "num";
}
byId("splinters").value = saved.splinters ?? 0;
byId("zealot").checked = saved.zealot ?? false;
byId("current-xp").value = saved.xp ?? "";

// The lowest and highest XP you could have now, or null if nothing is known.
// RuneLite only shares your level, so typed XP is used unless you have levelled past it.
function currentXp() {
  const level = Bank.levels()?.prayer;
  const typed = count(byId("current-xp"));
  if (typed && (!level || typed >= XP_FOR[level])) return [typed, typed];
  if (!level) return null;
  return [XP_FOR[level], level < 99 ? XP_FOR[level + 1] - 1 : XP_FOR[99]];
}

function showXp(id, gained) {
  const now = currentXp();
  byId(`xp-${id}`).textContent = format(Math.floor(gained));
  if (!now) {
    byId(`level-${id}`).textContent = "";
    return;
  }
  const [low, high] = now.map((xp) => levelAt(xp + gained));
  byId(`level-${id}`).textContent = low === high ? `Level ${low}` : `Level ${low} or ${high}`;
}

function showCurrent() {
  const now = currentXp();
  const level = Bank.levels()?.prayer;
  const text = byId("current");
  if (!now) text.textContent = "Connect RuneLite on the Bank page, or type your Prayer XP, to see what level you'll reach.";
  else if (now[0] !== now[1]) text.textContent = `You're level ${level}. RuneLite doesn't share exact XP, so type yours for an exact answer.`;
  else text.textContent = `You're level ${levelAt(now[0])}, with ${format(Math.max(0, XP_FOR[99] - now[0]))} XP left to 99.`;
}

function update() {
  let banked = 0;
  for (const item of ITEMS) {
    const shards = count(item.input) * item.shards;
    item.total.textContent = format(shards);
    banked += shards;
  }

  // Saved shards can be saved again, so 5% stretches the stack by 1 / 0.95
  const zealot = byId("zealot").checked;
  const offered = zealot ? Math.floor(banked / (1 - ZEALOT_SAVE)) : banked;

  const jugs = Math.ceil(offered / SHARDS_PER_JUG);
  const splinters = count(byId("splinters"));
  const splintersNeeded = jugs * SPLINTERS_PER_JUG;
  const splintersLeft = Math.max(0, splintersNeeded - splinters);
  const sunfireJugs = Math.floor(splinters / SPLINTERS_PER_JUG);
  const sunfireShards = Math.min(offered, sunfireJugs * SHARDS_PER_JUG);

  byId("total-shards").textContent = format(banked);
  byId("jugs").textContent = format(jugs);
  byId("splinters-needed").textContent = format(splintersNeeded);
  byId("splinters-left").textContent = format(splintersLeft);
  byId("clears").textContent = format(Math.ceil(splintersLeft / SPLINTERS_PER_CLEAR));
  const mixedXp = sunfireShards * SUNFIRE_XP + (offered - sunfireShards) * WINE_XP;
  showCurrent();
  showXp("wine", offered * WINE_XP);
  showXp("mixed", mixedXp);
  showXp("sunfire", offered * SUNFIRE_XP);

  // Shards and sun-kissed bones only work at the bowl, so they count the same for every method
  const bowlOnly = ITEMS.filter((item) => !item.xp).reduce((sum, item) => sum + count(item.input) * item.shards, 0)
    * WINE_XP * (zealot ? 1 / (1 - ZEALOT_SAVE) : 1);
  showXp("bowl", mixedXp);
  for (const { id, times } of METHODS) {
    const xpOf = (item) => (id === "ecto" && item.ectoXp) || item.xp || 0;
    showXp(id, bowlOnly + ITEMS.reduce((sum, item) => sum + count(item.input) * xpOf(item) * times, 0));
  }
  byId("use-bank").hidden = !Bank.time() || ownedCounts().join() === typedCounts().join();

  byId("zealot-note").hidden = !zealot;
  byId("zealot-note").textContent =
    `Includes about ${format(offered - banked)} extra shards from Zealot's robes. This is an average, so your result will vary.`;
}

function save() {
  try {
    localStorage.setItem(PRAYER_KEY, JSON.stringify({
      items: Object.fromEntries(ITEMS.map((item) => [item.id, count(item.input)])),
      splinters: count(byId("splinters")),
      zealot: byId("zealot").checked,
      xp: byId("current-xp").value,
      banked: saved.banked,
    }));
  } catch {
    // Storage blocked: the numbers just won't be remembered
  }
}

const typedCounts = () => [...ITEMS.map((item) => count(item.input)), count(byId("splinters"))];
const ownedCounts = () => [
  ...ITEMS.map((item) => Bank.count(item.name, `Blessed ${item.gameName ?? item.name}`)),
  Bank.count("Sunfire splinters"),
];

function fillFromBank() {
  const owned = ownedCounts();
  ITEMS.forEach((item, index) => { item.input.value = owned[index]; });
  byId("splinters").value = owned.at(-1);
  saved.banked = owned.join();
  byId("imported").hidden = false;
  update();
  save();
}

// Fills in the quantities when the amount you own changes, so anything typed since is otherwise kept
function useBank() {
  if (Bank.time() && ownedCounts().join() !== saved.banked) fillFromBank();
  else update(); // your level may have changed
}

byId("calculator").addEventListener("input", () => {
  update();
  save();
});
byId("use-bank").addEventListener("click", fillFromBank);
Bank.onChange(useBank);

useBank();
