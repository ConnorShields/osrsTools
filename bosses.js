const LAST_KEY = "osrs-tools-boss";
const SLOT_NAMES = ["weapon", "shield", "head", "neck", "cape", "body", "legs", "hands", "feet", "ring", "ammo", "special"];
const MAXED = Object.fromEntries(["attack", "strength", "defence", "hitpoints", "ranged", "magic", "prayer", "mining", "herblore", "farming"]
  .map((skill) => [skill, 99]));

const GUESS_DART = "Adamant dart"; // when there are none in your bank
const BOWFA = /^bow of faerdhinen(?!.*inactive)/i;
const CRYSTAL = /^crystal (helm|body|legs)(?!.*inactive)/i;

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

// The same setup with a Bow of Faerdhinen and crystal armour, which needs no darts. Null if you don't own the bow.
function withBowfa(slots, items) {
  const wiki = (name) => ({ id: data.ids[name]?.[0], name, quantity: 1 });
  const all = items ?? ["Bow of Faerdhinen", "Crystal helm", "Crystal body", "Crystal legs"].map(wiki).filter(({ id }) => id);
  const bow = all.find(({ name }) => BOWFA.test(name));
  if (!bow) return null;
  const result = { ...slots, weapon: [bow], unlisted: false };
  for (const [slot, word] of [["head", "helm"], ["body", "body"], ["legs", "legs"]]) {
    const crystal = all.find(({ name }) => CRYSTAL.test(name) && name.toLowerCase().startsWith(`crystal ${word}`));
    if (crystal) result[slot] = [crystal, ...slots[slot].filter(({ id }) => id !== crystal.id)];
  }
  return result;
}

// What to choose from for a second setup: other weapons too, and crystal armour in case the bow is one of them
function secondSlots({ setup, slots }, items, bank) {
  const kind = kindOf(setup.name);
  const others = bank && kind ? pickFrom(poolFor(kind).weapon, "weapon", bank) : [];
  const crystal = (kind ?? boss.kind) === "ranged" ? withBowfa(slots, items) : null;
  const weapon = [...slots.weapon, ...others.filter(({ id }) => !slots.weapon.some((item) => item.id === id))];
  return { ...Object.fromEntries(SLOT_NAMES.map((slot) => [slot, (crystal ?? slots)[slot]])), weapon };
}

// The wiki's inventory, using what you own. Food is the best you have, and anything else you don't have becomes a similar item.
// With carried, it packs those switches in place of the wiki's gear.
function packBag(setup, rows, kind, items, carried = null) {
  const wanted = setup.inventory.length ? [...setup.inventory] : [
    ...rows.filter(({ slot, best }) => slot === "Special" && best).map(({ best }) => best.name),
    SWAPS[kind][0], ...Array(6).fill("Prayer potion"), "Rune pouch", "Teleport to house", ...Array(18).fill("Shark"),
  ];
  if (carried) wanted.splice(0, wanted.length, ...wanted.filter((name) => !isGear(name)));
  if (!items) return trim([...(carried ?? []), ...wanted.map((name) => ({ id: (data.ids[name] ?? data.ids[`${name}(4)`] ?? [])[0], name })).filter(({ id }) => id)]);

  const worn = new Set(rows.filter(({ slot }) => slot !== "Special").map(({ best }) => best?.id));
  const left = new Map(items.map((item) => [item.id, item.quantity]));
  const take = (item) => {
    if (!item || !left.get(item.id)) return null;
    left.set(item.id, left.get(item.id) - 1);
    return item;
  };
  const stacks = /pouch|arrow|bolt|dart|rune$|coins|knife|javelin|chinchompa/i;
  const placed = new Set();
  const bestFood = () => SWAPS.food.map((name) => take(items.find((item) => item.name === name))).find(Boolean);
  function find(name) {
    if (SWAPS.food.includes(name)) return bestFood();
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

  carried?.forEach(({ id }) => worn.add(id));
  const bag = trim([...(carried ?? []), ...wanted.map(find).filter(Boolean)]);
  const special = rows.find(({ slot }) => slot === "Special")?.best;
  if (!carried && special && !worn.has(special.id) && !bag.some(({ id }) => id === special.id)) bag.unshift(special);
  bag.length = Math.min(bag.length, 28);
  while (bag.length < 28) {
    const food = bestFood();
    if (!food) break;
    bag.push(food);
  }
  return bag;
}

// Armour and weapons, but not tools and other things you'd bring whatever you wear
let gearNames = null;
function isGear(name) {
  gearNames ??= new Set(Object.values(data.setups).flat().flatMap(({ slots }) => Object.values(slots).flat()).map(plain));
  return gearNames.has(plain(name)) && !/pickaxe|^salve|^book of the dead/i.test(name);
}

// Drops food, then spare doses, until it fits
function trim(bag) {
  const result = [...bag];
  const food = [...SWAPS.food, ...SWAPS.quickFood];
  while (result.length > 28) {
    let index = result.findLastIndex(({ name }) => food.includes(name));
    if (index < 0) index = result.findLastIndex(({ id }, at) => result.findIndex((item) => item.id === id) < at);
    result.splice(index < 0 ? result.length - 1 : index, 1);
  }
  return result;
}

// What goes in the rune pouch. Adds the pouch and the Book of the Dead to the bag if the spells need them.
function pouchFor(setup, rows, result, bag, items) {
  const attack = Runes.SPELLS[result.style] ? result.style : null;
  const holds = (pattern) => bag.some(({ name }) => pattern.test(name));
  if (!attack && !holds(/rune pouch/i)) return null;
  const listed = setup.spells ?? (typeof boss.pouch === "function" ? boss.pouch(setup.name) : boss.pouch);
  if (typeof listed === "string" && !attack) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = listed;
    return note;
  }
  const plan = Runes.plan({
    spells: Array.isArray(listed) ? listed : ["Thrall"], attack, items, level: { ...MAXED, ...(items && Bank.levels()) }.magic,
    worn: rows.filter(({ slot, best }) => ["Weapon", "Shield"].includes(slot) && best).map(({ best }) => best.name), quest: Bank.quest,
  });
  if (!plan) return null;

  const add = (names) => {
    const wiki = (name) => data.ids[name] && { id: data.ids[name][0], name };
    const item = names.map((name) => (items ? items.find((other) => other.name === name) : wiki(name))).find(Boolean);
    const food = bag.findLastIndex(({ name }) => [...SWAPS.food, ...SWAPS.quickFood].includes(name));
    if (item && (food >= 0 || bag.length < 28)) bag.splice(bag.length < 28 ? bag.length : food, bag.length < 28 ? 0 : 1, item);
    return item;
  };
  const pouch = holds(/rune pouch/i) || add(SWAPS.pouch);
  if (plan.spells.some((name) => Runes.THRALLS.includes(name)) && !holds(/^book of the dead$/i) && !add(["Book of the Dead"])) {
    plan.notes.push("There's no Book of the Dead in your bank.");
  }
  if (!listed && !attack && plan.spells.length) plan.notes.push("The wiki has no rune list for this setup, so this is a suggestion.");
  // Four runes need the divine pouch
  const small = bag.findIndex(({ name }) => name === "Rune pouch");
  if (!items && plan.runes.length > 3 && small >= 0) bag[small] = { id: data.ids["Divine rune pouch"][0], name: "Divine rune pouch" };
  return Runes.draw(plan, { attack, items, title: pouch ? "Rune pouch" : "Runes to bring" });
}

// Whole fights

// For each part, the gear to choose from in each style that works on it
function fightFor(items, bank) {
  const phases = (FIGHTS[boss.name] ?? []).map(({ name, target, kinds = ["melee", "ranged", "magic"], nth }) => ({
    name,
    monster: target,
    nth,
    options: kinds.map((kind) => {
      const own = data.setups[boss.name].filter((setup) => (kindOf(setup.name) ?? boss.kind) === kind && !/dharok/i.test(setup.name));
      // Setups named after this part, such as "Blue Moon", or else every setup of this style
      const named = own.filter((setup) => setup.name === name);
      const slots = {};
      for (const slot of SLOT_NAMES) {
        const names = (named.length ? named : own).flatMap((setup) => setup.slots[slot] ?? []);
        slots[slot] = names.length || bank ? [...new Set(names)] : poolFor(kind)[slot];
      }
      const setup = { name: capital(kind), slots, inventory: [] };
      return { kind, slots: secondSlots({ setup, slots: optionsFor(setup, bank) }, items, bank) };
    }).filter(({ slots }) => slots.weapon.length),
  }));
  return phases.length ? phases : null;
}

const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

function drawFight(parts) {
  const { phases, items, dart } = pending;
  byId("fight").replaceChildren();
  const ready = phases?.map((phase, index) => ({ ...phase, ...parts?.[index], done: Boolean(parts?.[index]) })) ?? [];
  const usable = ready.filter(({ done }) => done);
  byId("parts").hidden = !usable.length;
  if (!usable.length) return false;

  const known = new Map(phases.flatMap(({ options }) => options.flatMap(({ slots }) => Object.values(slots).flat())).map((item) => [item.id, item]));
  const rowsFor = ({ worn, twoHanded }) => Gear.nameDarts(SLOT_NAMES.filter((slot) => slot !== "special").map((slot) => ({
    slot: capital(slot),
    best: slot === "shield" && twoHanded ? { name: "None", note: "two-handed weapon" } : known.get(worn[slot]) ?? null,
    others: [],
  })), dart);
  const first = usable.find(({ start }) => start) ?? usable[0];
  const used = [...new Set(usable.flatMap(({ worn }) => Object.values(worn)))];
  const carried = used.filter((id) => !Object.values(first.worn).includes(id)).map((id) => known.get(id));
  // Bring the first special attack weapon you own for the styles you're using
  const special = usable.flatMap(({ kind, options }) => options.find((option) => option.kind === kind)?.slots.special ?? []);
  const melee = usable.some(({ kind }) => kind === "melee") ? phases.flatMap(({ options }) => options.filter(({ kind }) => kind === "melee").flatMap(({ slots }) => slots.special)) : [];
  const spec = [...melee, ...special].find(({ id }) => !used.includes(id));

  const details = document.createElement("details");
  details.open = true;
  const summary = document.createElement("summary");
  summary.textContent = "The whole fight in one trip";
  const note = document.createElement("p");
  note.className = "note";
  note.textContent = carried.length
    ? `Start in the first set below. Highlighted items are what each part swaps in. The ${carried.length === 1 ? "switch is" : `${carried.length} switches are`} at the top of your inventory. They're the ones that add the most DPS across the fight.`
    : "One set does it all, so there's nothing to switch.";

  const table = document.createElement("table");
  const heading = table.createTHead().insertRow();
  for (const text of ["Part", "Weapon", "DPS", "With every switch"]) {
    const cell = document.createElement("th");
    cell.textContent = text;
    if (/DPS|every/.test(text)) cell.className = "num";
    heading.append(cell);
  }
  const body = table.createTBody();
  const sets = document.createElement("div");
  sets.className = "sets";
  const drawn = new Map(); // the title of each different set
  for (const phase of ready) {
    const row = body.insertRow();
    row.insertCell().textContent = phase.name;
    if (!phase.done) {
      const cell = row.insertCell();
      cell.textContent = items ? "You don't own a weapon for this" : "No weapon listed";
      cell.colSpan = 3;
      cell.className = "missing";
      continue;
    }
    const rows = rowsFor(phase);
    row.insertCell().textContent = rows[0].best.name;
    for (const value of [phase.dps, phase.ideal]) {
      const cell = row.insertCell();
      cell.className = "num";
      cell.textContent = value.toFixed(2);
    }

    const changed = Object.values(phase.worn).filter((id) => !Object.values(first.worn).includes(id));
    const key = JSON.stringify([Object.entries(phase.worn).sort(), phase.style]);
    if (drawn.has(key)) {
      drawn.get(key).textContent += `, ${phase.name}`;
      continue;
    }
    const set = document.createElement("div");
    const title = document.createElement("b");
    title.textContent = phase.name;
    const text = document.createElement("p");
    text.className = "note";
    text.textContent = `${changed.length ? `Swap in: ${listOf(changed.map((id) => rows.find(({ best }) => best?.id === id).best.name))}. ` : ""}${phase.style} with ${phase.with}.`;
    set.append(title, Gear.wornPicture(rows, changed), text);
    if (phase === first) sets.prepend(set);
    else sets.append(set);
    drawn.set(key, title);
  }

  // The wiki's inventory for this boss, without its gear
  const setups = data.setups[boss.name];
  const setup = setups.find(({ name, inventory }) => kindOf(name) === first.kind && inventory.length) ?? setups.find(({ inventory }) => inventory.length) ?? setups[0];
  const bag = packBag(setup, rowsFor(first), first.kind, items, [...carried, ...(spec ? [spec] : [])]
    .map((item) => Gear.nameDarts([{ best: item, others: [] }], dart)[0].best));
  for (const kind of boss.boost ? [] : new Set(usable.map((phase) => phase.kind))) {
    const wanted = SWAPS[kind].map(plain);
    if (bag.some(({ name }) => wanted.includes(plain(baseName(name))))) continue;
    const potion = items
      ? SWAPS[kind].flatMap((name) => [`${name}(4)`, `${name}(3)`, name]).map((name) => items.find((item) => item.name === name)).find(Boolean)
      : { id: (data.ids[SWAPS[kind][1]] ?? data.ids[`${SWAPS[kind][1]}(4)`])?.[0], name: SWAPS[kind][1] };
    if (potion?.id) bag.splice(0, bag.length, ...trim([...bag.slice(0, carried.length + (spec ? 1 : 0)), potion, ...bag.slice(carried.length + (spec ? 1 : 0))]));
  }
  const caster = usable.find(({ style }) => Runes.SPELLS[style]) ?? first;
  const pouch = pouchFor(setup, rowsFor(caster), caster, bag, items);

  const scroll = document.createElement("div");
  scroll.className = "scroll";
  scroll.append(table);
  const inventory = document.createElement("div");
  const label = document.createElement("b");
  label.textContent = "Inventory";
  inventory.append(label, Gear.bagPicture(bag));
  sets.append(inventory);
  details.append(summary, note, scroll, sets, ...(pouch ? [pouch] : []));
  byId("fight").append(details);
  return true;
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
  byId("fight").replaceChildren();
  byId("parts").hidden = true;
  byId("limit-label").hidden = !FIGHTS[boss.name];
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
    byId("fight").replaceChildren();
    byId("parts").hidden = true;
    byId("results").replaceChildren();
    byId("setups").replaceChildren();
    byId("status").textContent = boss.noGear
      ?? "You don't own a weapon for any of these setups.";
    return;
  }

  byId("status").textContent = "Working out your DPS…";
  const levels = { ...MAXED, ...(items && Bank.levels()) };
  const dart = items ? Gear.bestDart(items) ?? Gear.DARTS.find(({ name }) => name === GUESS_DART) : Gear.DARTS[0];
  const heart = items?.find(({ name }) => name === "Saturated heart") ?? items?.find(({ name }) => name === "Imbued heart");
  pending = { id: ++request, ready, without, items };
  // Also try every weapon you own, in case one the wiki leaves out does better
  const extra = items ? ready.filter(({ setup, slots }) => !slots.unlisted && kindOf(setup.name) && !/dharok/i.test(setup.name)) : [];
  pending.extra = extra;
  pending.dart = dart;
  // Darts run out, so compare every blowpipe setup with a bow that doesn't need them
  const isBlowpipe = ({ name }) => /blowpipe/i.test(name);
  // Including where it's only the special attack weapon
  const blowpipes = ({ setup, slots }) => [...slots.weapon, ...((kindOf(setup.name) ?? boss.kind) === "ranged" ? slots.special : [])].filter(isBlowpipe);
  const pipes = ready.filter((entry) => blowpipes(entry).length);
  const bows = pipes
    .map((entry) => ({ of: entry, setup: { ...entry.setup, name: `${entry.setup.name} (no darts)` }, slots: withBowfa(entry.slots, items) }))
    .filter(({ slots }) => slots);
  pending.bows = bows;
  pending.pipes = pipes;
  pending.choices = ready.map((entry) => secondSlots(entry, items, bank));
  pending.phases = fightFor(items, bank);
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
    dart: dart.id,
    darts: Gear.DARTS.map(({ id }) => id),
    kandarin: !items || Boolean(Bank.diaries()?.Kandarin?.includes("Hard")),
    best: Boolean(items),
    fight: pending.phases && { limit: Number(byId("limit").value), phases: pending.phases.map(({ monster, nth, options }) => ({ monster, nth, options })) },
    second: Object.fromEntries(pending.choices.map((slots, index) => [index, slots])
      .filter(([index]) => !/dharok/i.test(ready[index].setup.name))),
    setups: [
      ...ready.map((entry) => forWorker(entry)),
      ...extra.map((entry) => forWorker(entry, pickFrom(poolFor(kindOf(entry.setup.name)).weapon, "weapon", bank))),
      ...bows.map((entry) => ({ ...forWorker(entry), kind: "ranged" })),
      ...pipes.map((entry) => ({ ...forWorker(entry, blowpipes(entry)), kind: "ranged" })),
    ],
  });
}

function startWorker() {
  const result = new Worker("dps/dps.js");
  result.onmessage = (e) => {
    if (e.data.id === pending?.id) drawResults(e.data.results, e.data.second, e.data.fight);
  };
  result.onerror = () => { byId("status").textContent = "The DPS calculator didn't load. Refresh to try again."; };
  return result;
}

function time(seconds) {
  if (!seconds) return "-";
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// The DPS of each dart, with the bow for comparison
function dartTable(darts, used, bow, items) {
  const owned = Gear.countDarts(items ?? []);
  const rows = darts.map(({ id, dps }) => ({ ...owned.find((dart) => dart.id === id), dps }))
    // Weak darts only matter if you have some
    .filter(({ quantity }, index) => index < 5 || quantity);
  if (bow) rows.push({ name: bow.label, dps: bow.result.dps });
  rows.sort((a, b) => b.dps - a.dps);

  const table = document.createElement("table");
  table.className = "darts";
  const heading = table.createTHead().insertRow();
  for (const text of ["Blowpipe darts", ...(items ? ["In your bank"] : []), "DPS"]) {
    const cell = document.createElement("th");
    cell.textContent = text;
    if (text !== "Blowpipe darts") cell.className = "num";
    heading.append(cell);
  }
  const body = table.createTBody();
  for (const { id, name, quantity, loaded, dps } of rows) {
    const row = body.insertRow();
    if (used && id === used.id) row.className = "used";
    row.insertCell().textContent = `${name}${used && id === used.id ? " (used here)" : ""}`;
    for (const text of [...(items ? [loaded ? "In blowpipe" : quantity?.toLocaleString("en-US") ?? "-"] : []), dps.toFixed(2)]) {
      const cell = row.insertCell();
      cell.className = "num";
      cell.textContent = text;
    }
  }
  return table;
}

// How the second setup differs from the first
function comparison(first, second) {
  const nameOf = ({ slots, result }, slot) => slots[slot].find(({ id }) => id === result.worn[slot])?.name;
  const gap = second.result.dps - first.result.dps;
  const percent = Math.abs(gap / first.result.dps * 100).toFixed(1);
  const swaps = SLOT_NAMES
    .filter((slot) => slot !== "weapon" && second.result.worn[slot] && second.result.worn[slot] !== first.result.worn[slot])
    .map((slot) => nameOf(second, slot));
  const amount = Math.abs(gap) < 0.005 ? "The same DPS as" : `${Math.abs(gap).toFixed(2)} DPS (${percent}%) ${gap < 0 ? "less" : "more"} than`;
  return ` ${amount} the ${nameOf(first, "weapon")} setup. ${swaps.length ? `Besides the weapon, swap in: ${swaps.join(", ")}.` : "Only the weapon changes."}`;
}

function drawResults(results, second, fight) {
  const { ready, without, items, extra, bows, pipes, dart, choices } = pending;
  const wasOpen = new Map([...byId("setups").children].map((details) => [details.dataset.name, details.open]));
  const ranked = ready.map((entry, index) => ({ ...entry, result: results[index], other: results[ready.length + extra.indexOf(entry)] })).filter(({ result }) => result);
  // Where another weapon wins, show what the blowpipe would do with each dart
  pipes.forEach((pipe, index) => {
    const entry = ranked.find(({ setup }) => setup === pipe.setup);
    const darts = results[ready.length + extra.length + bows.length + index]?.darts;
    if (!entry || entry.result.darts || !entry.result.dps || !darts) return;
    entry.darts = darts;
    const weapon = pipe.slots.weapon.find(({ id }) => id === entry.result.worn.weapon);
    entry.bow = { result: entry.result, label: `${weapon.name} (used here)` };
  });
  bows.forEach((bow, index) => {
    const result = results[ready.length + extra.length + index];
    const blowpipe = ranked.find(({ setup }) => setup === bow.of.setup);
    if (!result?.dps || !blowpipe?.result.darts) return;
    const crystal = ["head", "body", "legs"].some((slot) => CRYSTAL.test(bow.slots[slot].find(({ id }) => id === result.worn[slot])?.name));
    blowpipe.bow = { result, label: `${bow.slots.weapon[0].name}${crystal ? " with crystal armour" : ""}` };
    // Worth its own setup if it beats at least one of the darts you might use
    if (blowpipe.result.darts.slice(0, 5).some(({ dps }) => result.dps > dps)) ranked.push({ setup: bow.setup, slots: bow.slots, result });
  });
  if (second) {
    const first = ranked.find(({ setup }) => setup === ready[second.of].setup);
    const slots = choices[second.of];
    const weaponOf = (entry) => entry.slots.weapon.find(({ id }) => id === entry.result.worn.weapon);
    const entry = { setup: first.setup, slots, result: second.result, first };
    const weapon = weaponOf(entry);
    entry.title = `${first.setup.name.replace(/ \([^)]*\)$/, "")} with ${weapon.name}`;
    entry.unlisted = !first.slots.unlisted && !first.slots.weapon.includes(weapon);
    // Not if another setup of this style already uses it
    if (!ranked.some((other) => other.result.kind === second.result.kind && weaponOf(other).id === weapon.id)) {
      if (second.result.darts) {
        entry.bow = { result: first.result, label: weaponOf(first).name };
        if (!first.result.darts) delete first.darts;
      }
      ranked.push(entry);
    }
  }
  ranked.sort((a, b) => b.result.dps - a.result.dps);
  const planned = drawFight(fight);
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

  ranked.forEach((entry, index) => {
    const { setup, slots, result, other, bow, first, darts = result.darts, title = setup.name } = entry;
    const chosen = (slot) => slots[slot].find(({ id }) => id === result.worn[slot]);
    const crystalBow = /^(bow of faerdhinen|crystal bow)/i.test(chosen("weapon").name); // crystal armour only helps these
    const rows = Gear.nameDarts(SLOT_NAMES.map((slot) => {
      if (slot === "shield" && result.twoHanded) return { slot: "Shield", best: { name: "None", note: "two-handed weapon" }, others: [] };
      const best = slot === "special" ? slots.special.find(({ id }) => id !== result.worn.weapon) : chosen(slot);
      return { slot: capital(slot), best: best ?? null, others: slots[slot].filter((item) => item !== best && (crystalBow || !/^crystal (helm|body|legs)/i.test(item.name))) };
    }), dart);
    const weapon = chosen("weapon");

    const row = body.insertRow();
    if (index === 0 && ranked.length > 1 && result.dps > 0) row.className = "top";
    const numbers = result.dps > 0
      ? [result.dps.toFixed(2), result.maxHit, `${(result.accuracy * 100).toFixed(1)}%`, time(result.seconds)]
      : ["Can't hurt it", "-", "-", "-"];
    for (const text of [title, result.darts ? `${weapon.name} (${dart.name}s)` : weapon.name]) row.insertCell().textContent = text;
    for (const text of numbers) {
      const cell = row.insertCell();
      cell.className = "num";
      cell.textContent = text;
    }

    const details = document.createElement("details");
    details.dataset.name = title;
    details.open = wasOpen.get(title) ?? (index === 0 && !planned);
    const summary = document.createElement("summary");
    summary.textContent = `${title}${result.dps > 0 ? `: ${result.dps.toFixed(2)} DPS` : ""}`;
    const using = document.createElement("p");
    using.className = "note";
    using.textContent = `Using ${result.style} with ${result.with}${/dharok/i.test(setup.name) ? " at 1 health" : ""}.${slots.unlisted ? " You don't own a weapon the wiki lists here, so this is your best other one." : ""}`;
    if (first) using.append(comparison(first, entry), entry.unlisted ? " The wiki doesn't list this weapon here." : "");
    // Unless that weapon has its own setup
    const listed = ranked.some(({ first: of, result: { worn } }) => of === entry && worn.weapon === other?.worn.weapon);
    if (!listed && extra.some((option) => option.setup === setup) && other?.dps > result.dps * 1.05) {
      const better = items.find(({ id }) => id === other.worn.weapon);
      using.append(` Your ${better.name} isn't on the wiki's list here, but would do ${other.dps.toFixed(2)} DPS${other.darts ? ` with ${dart.name}s` : ""}.`);
    }
    const kind = kindOf(setup.name) ?? boss.kind ?? (/ranged/.test(result.style) ? "ranged" : /stab|slash|crush/.test(result.style) ? "melee" : "magic");
    if (result.darts && items) {
      using.append(Gear.bestDart(items)
        ? dart.loaded
          ? ` There are no ${dart.name}s in your bank, so they must be in your blowpipe.`
          : " It uses the best darts you have at least 100 of."
        : ` You have no darts in your bank, so this assumes ${dart.name}s.`);
    }
    // A planned fight has one inventory for every part, shown above
    const bag = planned ? null : packBag(setup, rows, kind, items);
    const pouch = bag && pouchFor(setup, rows, result, bag, items);
    details.append(summary, using, ...(darts ? [dartTable(darts, result.darts && dart, bow, items)] : []), Gear.picture(rows, bag), ...(pouch ? [pouch] : []), Gear.table(rows));
    byId("setups").append(details);
  });
}

byId("target").addEventListener("change", calculate);
byId("task").addEventListener("change", calculate);
byId("limit").addEventListener("change", calculate);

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
