// Rebuilds boss-gear.json from the recommended equipment and inventories on the OSRS Wiki, and saves
// the item icons it needs: node tools/update-boss-gear.js
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const { BOSSES, SWAPS } = require("../boss-list.js");
const Runes = require("../runes.js");
const names = JSON.parse(fs.readFileSync(path.join(ROOT, "item-names.json"), "utf8"));
const allItems = Object.entries(names).filter(([, name]) => typeof name === "string").map(([id, name]) => [Number(id), name]);

const SLOTS = ["weapon", "shield", "head", "neck", "cape", "body", "legs", "hands", "feet", "ring", "ammo", "special"];
const UNUSABLE = /\((inactive|broken|damaged|mangled|deadman|beta|lms|bh|nz|uncharged|wrapped)\)| 0$/i;
const GODS = "(ancient|armadyl|bandos|guthix|saradomin|zamorak)";

// Names on the wiki that stand for several items
const GROUPS = [
  [/slayer helmet \(i\)/i, /slayer helmet \(i\)$/i],
  [/^slayer helmet$/i, /slayer helmet$/i],
  [/^black mask \(i\)$/i, /^black mask.* \(i\)$/i],
  [/^(god|peaceful|holy|unholy|honourable|war|ancient) blessings?$/i, /^(peaceful|holy|unholy|honourable|war|ancient) blessing$/i],
  [new RegExp(`^(god|blessed|${GODS.slice(1, -1)}) (d'hide|dragonhide) (armour|body)$|^${GODS} d'hide body$`, "i"), new RegExp(`^${GODS} d'hide body$`, "i")],
  [new RegExp(`^${GODS} chaps$|^blessed (d'hide )?chaps$`, "i"), new RegExp(`^${GODS} chaps$`, "i")],
  [new RegExp(`^${GODS} bracers$|^blessed (d'hide )?bracers$`, "i"), new RegExp(`^${GODS} bracers$`, "i")],
  [new RegExp(`^${GODS} d'hide boots$|^blessed (d'hide )?boots$`, "i"), new RegExp(`^${GODS} d'hide boots$`, "i")],
  [new RegExp(`^${GODS} coif$|^blessed (d'hide )?coif$`, "i"), new RegExp(`^${GODS} coif$`, "i")],
  [/^(imbued (god|saradomin|guthix|zamorak) cape|mage arena ii cape)s?$/i, /^imbued (saradomin|guthix|zamorak) (max )?cape$/i],
  [/^(god|saradomin|guthix|zamorak) capes?$/i, /^(saradomin|guthix|zamorak) (max )?cape$/i],
  [/^ava's assembler$/i, /^(ava's|masori) assembler|^(masori )?assembler max cape$/i],
  [/^ava's accumulator$/i, /^ava's accumulator$|^accumulator max cape$/i],
  [/dizana's (quiver|max cape)/i, /^(blessed )?dizana's (quiver|max cape)/i],
  [/^infernal cape$/i, /^infernal (max )?cape$/i],
  [/^fire cape$/i, /^fire (max )?cape$/i],
  [/^avernic defender$/i, /avernic defender/i],
  [/^toxic blowpipe$/i, /^(toxic|blazing) blowpipe/i],
  [/^dragon dagger/i, /^dragon dagger/i],
  [/^bow of faerdhinen/i, /^bow of faerdhinen/i],
  [/^blade of saeldor/i, /^blade of saeldor/i],
];

function resolve(name) {
  const group = GROUPS.find(([wanted]) => wanted.test(name));
  const pattern = group?.[1]
    ?? new RegExp(`^(sanguine |holy |radiant |corrupted )?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( ?\\([^)]*\\))*( \\d+)?$`, "i");
  const exact = allItems.filter(([, item]) => item.toLowerCase() === name.toLowerCase());
  const found = allItems.filter(([, item]) => pattern.test(item) && !UNUSABLE.test(item));
  // The plain item first, as it's the one shown when no bank is connected
  return [...new Set([...exact, ...found].map(([id]) => id))];
}

// Splits "{{name|a|b=c}}" into its parts, ignoring bars inside links and other templates
function parts(text) {
  const result = [""];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const two = text.slice(i, i + 2);
    if (two === "{{" || two === "[[") { depth++; result[result.length - 1] += two; i++; }
    else if (two === "}}" || two === "]]") { depth--; result[result.length - 1] += two; i++; }
    else if (text[i] === "|" && depth === 0) result.push("");
    else result[result.length - 1] += text[i];
  }
  return result;
}

// Every use of a template, as { start, params }
function templates(text, name) {
  const result = [];
  for (const match of text.matchAll(new RegExp(`\\{\\{\\s*${name}\\s*(?=[|\\n}])`, "gi"))) {
    let depth = 0;
    let end = match.index;
    do {
      if (text.startsWith("{{", end)) { depth++; end += 2; }
      else if (text.startsWith("}}", end)) { depth--; end += 2; }
      else end++;
    } while (depth && end < text.length);
    const params = {};
    let count = 0;
    for (const part of parts(text.slice(match.index + 2, end - 2)).slice(1)) {
      const named = part.match(/^\s*([\w ]+?)\s*=([\s\S]*)$/);
      if (named) params[named[1].toLowerCase()] = named[2].trim();
      else params[++count] = part.trim();
    }
    result.push({ start: match.index, params });
  }
  return result;
}

const plain = (text) => text.replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/<[^>]*>|'{2,}/g, "").replace(/\s+/g, " ").trim();
const cleanName = (name) => name
  .replace(/^\{\{cheap food.*/i, "Shark").replace(/^\{\{cheap prayer.*/i, "Prayer potion(4)").replace(/ \(tablet\)$/i, "")
 .replace(/_/g, " ").replace(/#.*/, "").replace(/\.png$/i, "").trim();
const missing = new Map();

const ids = {}; // option name: the item ids it covers
function option(...candidates) {
  for (const raw of candidates.filter(Boolean)) {
    const name = cleanName(raw);
    ids[name] ??= resolve(name);
    if (ids[name].length) return name;
    delete ids[name];
  }
  const name = cleanName(candidates.find(Boolean) ?? "");
  missing.set(name, (missing.get(name) ?? 0) + 1);
  return null;
}

// { item id: slot }, from the DPS calculator's data
const wornIn = new Map();
async function readSlots() {
  const response = await fetch("https://raw.githubusercontent.com/weirdgloop/osrs-dps-calc/main/cdn/json/equipment.json");
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  for (const { id, slot } of await response.json()) wornIn.set(id, slot);
}

// Wiki tables sometimes list darts as ammo, or arrows as weapons, which would count their bonuses twice
function fits(name, slot) {
  const known = ids[name].map((id) => wornIn.get(id)).filter(Boolean);
  return slot === "special" || !known.length || known.includes(slot);
}

function readSetup(params) {
  const slots = {};
  for (const slot of SLOTS) {
    const found = [];
    for (let i = 1; i <= 9; i++) {
      // Two-handed weapons can have rows of their own
      const cell = `${params[`${slot}${i}`] ?? ""} ${slot === "weapon" ? params[`2h${i}`] ?? "" : ""}`;
      // Footnotes mention other items, so drop them
      const text = cell.replace(/\{\{(?:efn|refn)\|(?:[^{}]|\{\{[^{}]*\}\})*\}\}/gi, "");
      for (const { params: item } of templates(text, "plink[a-z]*")) {
        const name = option(item.pic, item[1], item.txt);
        if (name && fits(name, slot) && !found.includes(name)) found.push(name);
      }
    }
    if (found.length) slots[slot] = found;
  }
  return slots;
}

// The spells a pouch on the wiki is for, most useful first. It lists the runes, but rarely says why.
const GUESSES = [
  ["Thrall", "Death Charge", "Greater Corruption", "Demonic Offering", "Sinister Offering"],
  ["Ice Barrage", "Shadow Barrage", "Blood Barrage", "Ice Burst", "Shadow Rush"],
  ["Vengeance"],
  ["Crumble Undead", "Fire Surge", "Fire Wave", "Water Wave", "High Level Alchemy", "Teleport to House"],
];
// Where the wiki's text says blood, death and soul runes are for Death Charge, not Blood Barrage
const DEATH_CHARGE = ["Fortis Colosseum", "Grotesque Guardians"];
const DROPS_BONES = ["Alchemical Hydra"];
const DROPS_ASHES = ["Demonic gorilla", "Tormented Demon"];
function spellsFor(boss, { params }, inventory) {
  const runes = [1, 2, 3, 4].map((i) => cleanName((params[i] ?? "").split("\\")[0]).replace(/ runes?$/i, ""))
    .filter(Boolean).map((rune) => rune[0].toUpperCase() + rune.slice(1).toLowerCase());
  const single = new Set(runes.flatMap((rune) => Runes.COMBINED[rune] ?? rune));
  const cost = (name) => Object.keys(Runes.SPELLS[name === "Thrall" ? Runes.THRALLS[0] : name][2]);
  const books = GUESSES.map((names) => names.filter((name) => cost(name).every((rune) => single.has(rune))));
  // Some pouches leave Soul runes loose in the inventory
  if (books[0].includes("Thrall") && single.has("Death") && !books[0].includes("Death Charge")) books[0].splice(1, 0, "Death Charge");
  books[0] = books[0].filter((name) => (name !== "Greater Corruption" || boss.name === "Phantom Muspah")
    && (name !== "Demonic Offering" || DROPS_ASHES.includes(boss.name)) && (name !== "Sinister Offering" || DROPS_BONES.includes(boss.name)));
  const used = (names) => {
    const needed = new Set(names.flatMap(cost));
    return runes.filter((rune) => (Runes.COMBINED[rune] ?? [rune]).some((part) => needed.has(part))).length;
  };
  const arceuus = inventory.includes("Book of the Dead") || DEATH_CHARGE.includes(boss.name);
  const order = arceuus ? [0, 1, 2, 3] : [1, 0, 2, 3];
  return order.map((index) => books[index]).reduce((a, b) => (used(b) > used(a) ? b : a));
}

// { title: wikitext } for every boss, asking for many pages at once to go easy on the wiki
async function readPages(titles) {
  const pages = {};
  for (let i = 0; i < titles.length; i += 25) {
    const query = new URLSearchParams({
      action: "query", format: "json", formatversion: 2, prop: "revisions", rvprop: "content", rvslots: "main",
      titles: titles.slice(i, i + 25).join("|"),
    });
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(`https://oldschool.runescape.wiki/api.php?${query}`, { headers: { "User-Agent": "osrs-tools-data-builder" } });
      if (response.ok) {
        for (const page of (await response.json()).query.pages) {
          if (page.missing) throw new Error(`No wiki page: ${page.title}`);
          pages[page.title] = page.revisions[0].slots.main.content.replace(/<!--[\s\S]*?-->/g, "");
        }
        break;
      }
      if (attempt === 4) throw new Error(`The wiki answered ${response.status}`);
      await new Promise((done) => setTimeout(done, attempt * 5000));
    }
  }
  return pages;
}

async function saveIcons(wanted) {
  const queue = wanted.filter((id) => !fs.existsSync(path.join(ROOT, "icons", `${id}.png`)));
  const total = queue.length;
  let failed = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
      const response = await fetch(`https://static.runelite.net/cache/item/icon/${id}.png`).catch(() => null);
      if (response?.ok) fs.writeFileSync(path.join(ROOT, "icons", `${id}.png`), Buffer.from(await response.arrayBuffer()));
      else failed++;
    }
  }));
  console.log(`Saved ${total - failed} icons, ${failed} not found`);
}

(async () => {
  await readSlots();
  const setups = {};
  const titleOf = (boss) => boss.page ?? `${boss.name}/Strategies`;
  const bosses = BOSSES.filter((boss) => !boss.noGear);
  const pages = await readPages(bosses.map(titleOf));
  for (const boss of bosses) {
    const text = pages[titleOf(boss)];
    const gear = templates(text, "Recommended equipment");
    const bags = templates(text, "Inventory").filter(({ params }) => Object.keys(params).some((key) => /^\d+$/.test(key)));
    const pouches = templates(text, "Rune pouch");
    const breaks = (pattern) => [...text.matchAll(pattern)].map(({ index }) => index);
    const tabs = breaks(/^(\|-\||<\/?tabber>)/gm);
    // Not "Inventory" headings, as those split a setup in two
    const headings = breaks(/^==(?!.*inventory).*==\s*$/gim);
    setups[boss.name] = gear.map(({ start, params }, index) => {
      const end = gear[index + 1]?.start ?? Infinity;
      // The one in the same tab or section, below the gear or above it. Otherwise the next one down.
      const nearby = (edges) => {
        const from = edges.findLast((at) => at < start);
        const to = edges.find((at) => at > start);
        if (from === undefined || to === undefined) return undefined;
        const inside = bags.filter((other) => other.start > from && other.start < to);
        return inside.find((other) => other.start > start && other.start < end) ?? inside.findLast((other) => other.start < start) ?? null;
      };
      const inTab = nearby(tabs);
      const bag = (inTab === undefined ? nearby(headings) : inTab) ?? bags.find((other) => other.start > start) ?? bags.findLast((other) => other.start < start);
      const inventory = [];
      for (let i = 1; bag && i <= 28; i++) {
        const item = (bag.params[i] ?? "").split("\\")[0];
        const name = item && !/^(none|blank|empty)$/i.test(item) ? option(item) : null;
        if (name) inventory.push(name);
      }
      // A pouch belongs to the inventory above it
      const nextBag = bags.find((other) => other.start > bag?.start)?.start ?? Infinity;
      const pouch = pouches.find((other) => other.start > bag?.start && other.start < nextBag);
      const spells = pouch ? spellsFor(boss, pouch, inventory) : [];
      return { name: plain(params.style ?? "") || "Recommended", slots: readSetup(params), inventory, ...(spells.length && { spells }) };
    }).filter(({ slots }) => slots.weapon);
    // Some tables only list a weapon, which can't be compared with full setups
    const full = setups[boss.name].filter(({ slots }) => slots.body && slots.legs);
    if (full.length) setups[boss.name] = full;
  }
  for (const list of Object.values(setups)) {
    list.forEach((setup, index) => {
      const copies = list.slice(0, index).filter(({ name }) => name.replace(/ #\d+$/, "") === setup.name).length;
      if (copies) setup.name += ` #${copies + 1}`;
    });
  }
  const sorted = Object.fromEntries(BOSSES.filter(({ name }) => setups[name]).map(({ name }) => [name, setups[name]]));
  fs.writeFileSync(path.join(ROOT, "boss-gear.json"), JSON.stringify({ ids, setups: sorted }));
  console.log(`${Object.keys(sorted).length} bosses, ${Object.values(sorted).flat().length} setups, ${Object.keys(ids).length} items`);
  for (const [name, list] of Object.entries(sorted)) console.log(`${name}: ${list.map((setup) => setup.name).join(" / ") || "NO SETUPS"}`);
  console.log("Not items:", [...missing].map(([name, count]) => `${name} x${count}`).join("; "));
  // Potions and food that can stand in for the wiki's
  const swaps = new Set(Object.values(SWAPS).flat().map((name) => name.toLowerCase()));
  const swapIds = allItems.filter(([, name]) => swaps.has(name.toLowerCase().replace(/ ?\(\d\)$/, ""))).map(([id]) => id);
  await saveIcons([...new Set([...Object.values(ids).flat(), ...swapIds, ...Object.values(Runes.IDS)])]);
})();
