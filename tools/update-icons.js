// Saves the item icons the gear pictures use into icons/: node tools/update-icons.js
// Run it after adding items to a gear list. Icons already saved are kept.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const LISTS = ["cerberus-gear.js"]; // add new bosses here

const { matcher } = new Function("Bank", `${fs.readFileSync(path.join(ROOT, "gear.js"), "utf8")}; return Gear;`)();
const patterns = LISTS.flatMap((file) => Object.values(require(path.join(ROOT, file)))).flatMap((setup) => [
  ...setup.weapon, ...setup.special,
  ...Object.values(setup.slots).flatMap((options) => (Array.isArray(options) ? options : Object.values(options).flat())),
  ...setup.inventory.flatMap(({ options }) => options),
]).map((option) => matcher(option.item ?? option));

(async () => {
  const names = JSON.parse(fs.readFileSync(path.join(ROOT, "item-names.json"), "utf8"));
  fs.mkdirSync(path.join(ROOT, "icons"), { recursive: true });
  const queue = Object.keys(names).filter((id) => typeof names[id] === "string"
    && patterns.some((pattern) => pattern.test(names[id])) && !fs.existsSync(path.join(ROOT, "icons", `${id}.png`)));
  const total = queue.length;
  let failed = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let id = queue.pop(); id; id = queue.pop()) {
      const response = await fetch(`https://static.runelite.net/cache/item/icon/${id}.png`).catch(() => null);
      if (response?.ok) fs.writeFileSync(path.join(ROOT, "icons", `${id}.png`), Buffer.from(await response.arrayBuffer()));
      else failed++;
    }
  }));
  console.log(`Saved ${total - failed} icons, ${failed} not found`);
})();
