// Rebuilds item-names.json, which turns the item ids from RuneLite into names.
// Run it after a game update adds items you own: node tools/update-item-names.js
const fs = require("fs");
const path = require("path");

const SOURCE = "https://chisel.weirdgloop.org/moid/data_files/itemsmin.js";

(async () => {
  const response = await fetch(SOURCE, { headers: { "User-Agent": "osrs-tools-item-names" } });
  if (!response.ok) throw new Error(`Could not download the item list: ${response.status}`);
  const text = await response.text();
  const items = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));

  const names = {};
  for (const { id, name, notedId } of items) {
    if (!name || name === "null") continue;
    names[id] = name;
    if (notedId > 0) names[notedId] ??= id; // a noted item points to the normal one
  }
  const count = Object.keys(names).length;
  if (count < 10000) throw new Error(`Only found ${count} items, so the list was left alone`);

  fs.writeFileSync(path.join(__dirname, "..", "item-names.json"), JSON.stringify(names));
  console.log(`Saved ${count} items`);
})();
