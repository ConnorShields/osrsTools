// Quantities are the starting values, until you type your own.
const ITEMS = [
  { id: "shards", name: "Blessed bone shards", shards: 1, quantity: 4251 },
  { id: "sun-kissed", name: "Sun-kissed bones", shards: 45, quantity: 464 },
  { id: "wyrmling", name: "Wyrmling bones", shards: 21, quantity: 600 },
  { id: "wyrm", name: "Wyrm bones", shards: 42, quantity: 1162 },
  { id: "wyvern", name: "Wyvern bones", shards: 58, quantity: 462 },
  { id: "dragon", name: "Dragon bones", shards: 58, quantity: 2102 },
  { id: "drake", name: "Drake bones", shards: 67, quantity: 135 },
  { id: "hydra", name: "Hydra bones", shards: 93, quantity: 402 },
];
const START_SPLINTERS = 606;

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
  item.input.value = saved.items?.[item.id] ?? item.quantity;
  item.input.setAttribute("aria-label", `${item.name} banked`);
  row.insertCell().append(item.input);

  for (const value of [item.shards, item.shards * WINE_XP, item.shards * SUNFIRE_XP]) {
    row.insertCell().textContent = format(value);
  }
  item.total = row.insertCell();
  for (const cell of row.cells) if (cell !== name) cell.className = "num";
}
byId("splinters").value = saved.splinters ?? START_SPLINTERS;
byId("zealot").checked = saved.zealot ?? false;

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
  byId("xp-wine").textContent = format(offered * WINE_XP);
  byId("xp-mixed").textContent = format(sunfireShards * SUNFIRE_XP + (offered - sunfireShards) * WINE_XP);
  byId("xp-sunfire").textContent = format(offered * SUNFIRE_XP);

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
    }));
  } catch {
    // Storage blocked: the numbers just won't be remembered
  }
}

// The RuneLite plugin opens this page with quantities in the link, such as #dragon=2102&splinters=606
function importFromLink() {
  const sent = new URLSearchParams(location.hash.slice(1));
  let imported = 0;
  for (const [id, input] of [...ITEMS.map((item) => [item.id, item.input]), ["splinters", byId("splinters")]]) {
    const quantity = sent.get(id);
    if (!/^\d{1,10}$/.test(quantity ?? "")) continue;
    input.value = Number(quantity);
    imported++;
  }
  if (!imported) return;

  // Drop the quantities from the address, so a reload keeps anything typed since
  history.replaceState(null, "", location.pathname + location.search);
  byId("imported").hidden = false;
  update();
  save();
}

byId("calculator").addEventListener("input", () => {
  update();
  save();
});
addEventListener("hashchange", importFromLink);

update();
importFromLink();
