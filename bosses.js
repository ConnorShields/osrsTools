const LAST_KEY = "osrs-tools-boss";
const SLOT_NAMES = ["weapon", "shield", "head", "neck", "cape", "body", "legs", "hands", "feet", "ring", "ammo", "special"];
const MAXED = Object.fromEntries(["attack", "strength", "defence", "hitpoints", "ranged", "magic", "prayer", "mining", "herblore", "farming"]
  .map((skill) => [skill, 99]));

const DARTS = [["Dragon dart", 11230], ["Amethyst dart", 25849], ["Rune dart", 811], ["Adamant dart", 810], ["Mithril dart", 809]];

const byId = (id) => document.getElementById(id);
const capital = (word) => word[0].toUpperCase() + word.slice(1);
const plain = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const baseName = (name) => name.replace(/ ?\(\d\)$/, "");
const kindOf = (name) => (/rang|chinchompa|crossbow/i.test(name) ? "ranged" : /mag(e|ic)/i.test(name) ? "magic" : /melee|dharok/i.test(name) ? "melee" : undefined);

let data = null; // boss-gear.json: { ids: { name: [ids] }, setups: { boss: [{ name, slots, inventory }] } }
let boss = null;
let request = 0;
let worker = null;
let pending = null;
let shown = []; // the choices listed now
let active = -1;

// Boss picker

function drawChoices(filter) {
  const wanted = plain(filter);
  shown = BOSSES.filter(({ name, targets }) => plain(name).includes(wanted) || targets.some(([label]) => plain(label).includes(wanted)));
  active = shown.length ? Math.max(0, wanted ? 0 : shown.indexOf(boss)) : -1;
  byId("choices").replaceChildren(...shown.map((option, index) => {
    const item = document.createElement("li");
    item.id = `choice-${index}`;
    item.setAttribute("role", "option");
    item.textContent = option.name;
    // Before the search box loses focus, which would close the list
    item.addEventListener("mousedown", (e) => {
      e.preventDefault();
      choose(option);
    });
    return item;
  }));
  if (!shown.length) {
    const none = document.createElement("li");
    none.className = "none";
    none.textContent = "No boss found";
    byId("choices").append(none);
  }
  byId("choices").hidden = false;
  byId("search").setAttribute("aria-expanded", "true");
  markActive();
}

function markActive() {
  [...byId("choices").children].forEach((item, index) => item.setAttribute("aria-selected", index === active));
  if (active >= 0) {
    byId("search").setAttribute("aria-activedescendant", `choice-${active}`);
    byId(`choice-${active}`).scrollIntoView({ block: "nearest" });
  }
}

function closeChoices() {
  byId("choices").hidden = true;
  byId("search").setAttribute("aria-expanded", "false");
  byId("search").removeAttribute("aria-activedescendant");
  byId("search").value = boss.name;
}

function choose(next) {
  boss = next;
  closeChoices();
  byId("search").blur();
  history.replaceState(null, "", `#${plain(boss.name)}`);
  try {
    localStorage.setItem(LAST_KEY, plain(boss.name));
  } catch {
    // Storage blocked: it just won't be remembered
  }
  drawBoss();
}

const search = byId("search");
search.addEventListener("focus", () => {
  search.select();
  drawChoices("");
});
search.addEventListener("click", () => { if (byId("choices").hidden) drawChoices(""); });
search.addEventListener("input", () => drawChoices(search.value));
search.addEventListener("blur", closeChoices);
search.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (byId("choices").hidden) drawChoices("");
    else if (shown.length) active = (active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length;
    markActive();
  } else if (e.key === "Enter" && shown[active] && !byId("choices").hidden) {
    choose(shown[active]);
  } else if (e.key === "Escape") {
    search.blur();
  }
});

// Gear

const isConnected = () => Boolean(Bank.time());

// Everything the wiki recommends for a style at any boss, to fill gaps where you own nothing on a boss's own list
const pools = {};
function poolFor(kind) {
  if (pools[kind]) return pools[kind];
  const pool = Object.fromEntries(SLOT_NAMES.map((slot) => [slot, new Set()]));
  for (const { name, slots } of Object.values(data.setups).flat()) {
    if (kindOf(name) !== kind) continue;
    for (const [slot, names] of Object.entries(slots)) for (const item of names) pool[slot].add(item);
  }
  pools[kind] = Object.fromEntries(Object.entries(pool).map(([slot, names]) => [slot, [...names]]));
  return pools[kind];
}

// The items to choose from in each slot, best first: yours, or the wiki's top pick without a bank
function optionsFor(setup, bank) {
  const slots = {};
  const kind = kindOf(setup.name) ?? boss.kind;
  for (const slot of SLOT_NAMES) {
    // Boss lists often leave out ammo for the weapon you'll use
    const extra = slot === "ammo" && kind === "ranged" ? poolFor(kind).ammo : [];
    slots[slot] = pickFrom([...(setup.slots[slot] ?? []), ...extra], slot, bank);
    const fill = slot === "weapon" ? bank && !/dharok/i.test(setup.name) : !["shield", "special"].includes(slot);
    if (kind && fill && !slots[slot].length) {
      slots[slot] = pickFrom(poolFor(kind)[slot], slot, bank);
      if (slot === "weapon") slots.unlisted = true;
    }
  }
  return slots;
}

function pickFrom(names, slot, bank) {
  const found = [];
  for (const name of names) {
    const ids = data.ids[name];
    const item = bank ? ids.map((id) => bank.get(id)).find(Boolean) : { id: ids[0], name, quantity: 1 };
    // A few arrows won't last a trip
    const enough = slot !== "ammo" || !bank || item?.quantity >= 100 || /blessing|quiver/i.test(item?.name);
    if (item && enough && !found.some(({ id }) => id === item.id)) found.push(item);
  }
  return found;
}

// The wiki's inventory, using what you own. Anything you don't have becomes a similar item, or food.
function packBag(setup, rows, kind, items) {
  const wanted = setup.inventory.length ? [...setup.inventory] : [
    ...rows.filter(({ slot, best }) => slot === "Special" && best).map(({ best }) => best.name),
    SWAPS[kind][0], ...Array(6).fill("Prayer potion"), "Rune pouch", "Teleport to house", ...Array(18).fill("Shark"),
  ];
  if (!items) return wanted.map((name) => ({ id: (data.ids[name] ?? data.ids[`${name}(4)`] ?? [])[0], name })).filter(({ id }) => id);

  const worn = new Set(rows.filter(({ slot }) => slot !== "Special").map(({ best }) => best?.id));
  const left = new Map(items.map((item) => [item.id, item.quantity]));
  const take = (item) => {
    if (!item || !left.get(item.id)) return null;
    left.set(item.id, left.get(item.id) - 1);
    return item;
  };
  const stacks = /pouch|arrow|bolt|dart|rune$|coins|knife|javelin|chinchompa/i;
  const placed = new Set();
  function find(name) {
    const same = (data.ids[name] ?? []).map((id) => items.find((item) => item.id === id)).filter((item) => item && !worn.has(item.id));
    const exact = same.find((item) => left.get(item.id));
    if (exact) {
      if (stacks.test(exact.name) && placed.has(exact.id)) return null;
      placed.add(exact.id);
      return take(exact);
    }
    const base = baseName(name);
    const group = Object.values(SWAPS).find((list) => list.some((other) => plain(other) === plain(base)));
    const names = [base, ...(group ?? [])];
    for (const other of names) {
      for (const dose of ["(4)", "(3)", "(2)", "(1)", ""]) {
        const item = items.find((candidate) => plain(candidate.name) === plain(other + dose) && left.get(candidate.id) && !worn.has(candidate.id));
        if (item && !(stacks.test(item.name) && placed.has(item.id))) {
          placed.add(item.id);
          return take(item);
        }
      }
    }
    return null;
  }

  const bag = wanted.map(find).filter(Boolean);
  const special = rows.find(({ slot }) => slot === "Special")?.best;
  if (special && !worn.has(special.id) && !bag.some(({ id }) => id === special.id)) bag.unshift(special);
  bag.length = Math.min(bag.length, 28);
  while (bag.length < 28) {
    const food = SWAPS.food.map((name) => take(items.find((item) => item.name === name))).find(Boolean);
    if (!food) break;
    bag.push(food);
  }
  return bag;
}

// Some bosses have setups named after one form, such as "Blue Moon", which are only for that form
function setupsFor([label]) {
  if (boss.noGear) return [];
  // Without a list on the wiki, pick from what's recommended at other bosses
  if (!data.setups[boss.name]?.length) {
    return ["Melee", "Ranged", "Magic"].map((name) => ({ name, slots: Bank.time() ? {} : poolFor(name.toLowerCase()), inventory: [] }));
  }
  const setups = data.setups[boss.name];
  if (!boss.setupPerTarget) return setups;
  const shortName = (text) => text.match(/^(Phase \d|\w+)/)[0];
  const others = boss.targets.map(([other]) => shortName(other)).filter((other) => other !== shortName(label));
  return setups.filter(({ name }) => !others.some((other) => name.includes(other)));
}

// Results

function drawBoss() {
  byId("name").textContent = boss.name;
  const wiki = document.createElement("a");
  wiki.href = `https://oldschool.runescape.wiki/w/${encodeURIComponent((boss.page ?? `${boss.name}/Strategies`).replaceAll(" ", "_")).replaceAll("%2F", "/")}`;
  wiki.target = "_blank";
  wiki.rel = "noopener noreferrer";
  wiki.textContent = "Full strategy on the wiki";
  byId("links").replaceChildren(wiki);
  if (boss.link) {
    const more = document.createElement("a");
    [more.href, more.textContent] = boss.link;
    byId("links").append(" · ", more);
  }
  byId("steps").replaceChildren(...boss.steps.map((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  }));
  byId("target").replaceChildren(...boss.targets.map(([label], index) => new Option(label, index)));
  byId("target").parentElement.hidden = boss.targets.length < 2;
  byId("task").checked = Boolean(boss.taskOnly);
  byId("task").disabled = Boolean(boss.taskOnly);
  byId("setups").replaceChildren();
  calculate();
}

function calculate() {
  if (!data || !boss) return;
  const source = byId("source");
  if (isConnected()) {
    source.textContent = "The highest DPS gear you own from the wiki's recommendations, at your levels. The shield is the wiki's choice, as it's often there for protection.";
  } else {
    const link = document.createElement("a");
    link.href = "bank.html";
    link.textContent = "Bank page";
    source.replaceChildren("These are the wiki's top picks at level 99. Connect RuneLite on the ", link, " to use what you own.");
  }

  const target = boss.targets[byId("target").value || 0];
  const setups = setupsFor(target);
  const items = isConnected() ? Bank.items() : null;
  const bank = items && new Map(items.map((item) => [item.id, item]));
  const all = setups.map((setup) => ({ setup, slots: optionsFor(setup, bank) }));
  const ready = all.filter(({ slots }) => slots.weapon.length);
  const without = all.filter(({ slots }) => !slots.weapon.length).map(({ setup }) => setup.name);

  byId("options").hidden = !setups.length;
  if (!ready.length) {
    pending = null;
    byId("results").replaceChildren();
    byId("setups").replaceChildren();
    byId("status").textContent = boss.noGear
      ?? "You don't own a weapon for any of these setups.";
    return;
  }

  byId("status").textContent = "Working out your DPS…";
  const levels = { ...MAXED, ...(items && Bank.levels()) };
  const dart = items ? DARTS.find(([name]) => Bank.count(name) > 0) : DARTS[0];
  const heart = items?.find(({ name }) => name === "Saturated heart") ?? items?.find(({ name }) => name === "Imbued heart");
  pending = { id: ++request, ready, without, items };
  // Also try every weapon you own, in case one the wiki leaves out does better
  const extra = items ? ready.filter(({ setup, slots }) => !slots.unlisted && kindOf(setup.name) && !/dharok/i.test(setup.name)) : [];
  pending.extra = extra;
  const forWorker = ({ setup, slots }, weapons) => ({
    slots: { ...Object.fromEntries(SLOT_NAMES.map((slot) => [slot, slots[slot]])), ...(weapons && { weapon: weapons }) },
    kind: kindOf(setup.name) ?? boss.kind,
    lowHealth: /dharok/i.test(setup.name),
  });
  worker ??= startWorker();
  worker.postMessage({
    id: request,
    monster: target.slice(1),
    levels,
    onTask: byId("task").checked,
    wild: Boolean(boss.wild),
    boost: boss.boost,
    heart: heart?.name,
    dart: dart?.[1],
    kandarin: !items || Boolean(Bank.diaries()?.Kandarin?.includes("Hard")),
    best: Boolean(items),
    setups: [
      ...ready.map((entry) => forWorker(entry)),
      ...extra.map((entry) => forWorker(entry, pickFrom(poolFor(kindOf(entry.setup.name)).weapon, "weapon", bank))),
    ],
  });
}

function startWorker() {
  const result = new Worker("dps/dps.js");
  result.onmessage = (e) => {
    if (e.data.id === pending?.id) drawResults(e.data.results);
  };
  result.onerror = () => { byId("status").textContent = "The DPS calculator didn't load. Refresh to try again."; };
  return result;
}

function time(seconds) {
  if (!seconds) return "-";
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function drawResults(results) {
  const { ready, without, items, extra } = pending;
  const wasOpen = new Map([...byId("setups").children].map((details) => [details.dataset.name, details.open]));
  const ranked = ready.map((entry, index) => ({ ...entry, result: results[index], other: results[ready.length + extra.indexOf(entry)] })).filter(({ result }) => result)
    .sort((a, b) => b.result.dps - a.result.dps);
  byId("status").textContent = [
    ranked.length ? "" : "None of these setups can be used here.",
    without.length ? `You don't own a weapon for: ${without.join(", ")}.` : "",
  ].filter(Boolean).join(" ");

  const table = byId("results");
  table.replaceChildren();
  const heading = table.createTHead().insertRow();
  for (const text of ["Setup", "Weapon", "DPS", "Max hit", "Accuracy", "Time to kill"]) {
    const cell = document.createElement("th");
    cell.textContent = text;
    if (!["Setup", "Weapon"].includes(text)) cell.className = "num";
    heading.append(cell);
  }
  const body = table.createTBody();
  byId("setups").replaceChildren();

  ranked.forEach(({ setup, slots, result, other }, index) => {
    const chosen = (slot) => slots[slot].find(({ id }) => id === result.worn[slot]);
    const crystalBow = /^(bow of faerdhinen|crystal bow)/i.test(chosen("weapon").name); // crystal armour only helps these
    const rows = SLOT_NAMES.map((slot) => {
      if (slot === "shield" && result.twoHanded) return { slot: "Shield", best: { name: "None", note: "two-handed weapon" }, others: [] };
      const best = slot === "special" ? slots.special.find(({ id }) => id !== result.worn.weapon) : chosen(slot);
      return { slot: capital(slot), best: best ?? null, others: slots[slot].filter((item) => item !== best && (crystalBow || !/^crystal (helm|body|legs)/i.test(item.name))) };
    });
    const weapon = chosen("weapon");

    const row = body.insertRow();
    if (index === 0 && ranked.length > 1 && result.dps > 0) row.className = "top";
    const numbers = result.dps > 0
      ? [result.dps.toFixed(2), result.maxHit, `${(result.accuracy * 100).toFixed(1)}%`, time(result.seconds)]
      : ["Can't hurt it", "-", "-", "-"];
    for (const text of [setup.name, weapon.name]) row.insertCell().textContent = text;
    for (const text of numbers) {
      const cell = row.insertCell();
      cell.className = "num";
      cell.textContent = text;
    }

    const details = document.createElement("details");
    details.dataset.name = setup.name;
    details.open = wasOpen.get(setup.name) ?? index === 0;
    const summary = document.createElement("summary");
    summary.textContent = `${setup.name}${result.dps > 0 ? `: ${result.dps.toFixed(2)} DPS` : ""}`;
    const using = document.createElement("p");
    using.className = "note";
    using.textContent = `Using ${result.style} with ${result.with}${/dharok/i.test(setup.name) ? " at 1 health" : ""}.${slots.unlisted ? " You don't own a weapon the wiki lists here, so this is your best other one." : ""}`;
    if (extra.some((entry) => entry.setup === setup) && other?.dps > result.dps * 1.05) {
      const better = items.find(({ id }) => id === other.worn.weapon);
      using.append(` Your ${better.name} isn't on the wiki's list here, but would do ${other.dps.toFixed(2)} DPS.`);
    }
    const kind = kindOf(setup.name) ?? boss.kind ?? (/ranged/.test(result.style) ? "ranged" : /stab|slash|crush/.test(result.style) ? "melee" : "magic");
    details.append(summary, using, Gear.picture(rows, packBag(setup, rows, kind, items)), Gear.table(rows));
    byId("setups").append(details);
  });
}

byId("target").addEventListener("change", calculate);
byId("task").addEventListener("change", calculate);

function find(id) {
  return BOSSES.find(({ name }) => plain(name) === plain(id ?? ""));
}
let last = null;
try {
  last = localStorage.getItem(LAST_KEY);
} catch {
  // Storage blocked: start with the first boss
}
addEventListener("hashchange", () => {
  const next = find(location.hash);
  if (next && next !== boss) choose(next);
});
boss = find(location.hash) ?? find(last) ?? BOSSES[0];
search.value = boss.name;
drawBoss();

fetch("boss-gear.json").then((response) => {
  if (!response.ok) throw new Error(response.status);
  return response.json();
}).then((json) => {
  data = json;
  calculate();
  Bank.onChange(calculate);
}).catch(() => { byId("status").textContent = "The gear lists didn't load. Refresh to try again."; });
