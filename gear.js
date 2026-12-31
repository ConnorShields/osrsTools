// Picks the best gear you own for a boss. The boss's own file supplies the lists, such as cerberus-gear.js.
const Gear = (() => {
  const UNUSABLE = /\((inactive|broken|damaged|mangled|deadman|beta)\)| 0$/i;

  // "Torva platebody" also matches recolours and charges, such as "Sanguine torva platebody" and "Torag's platebody 75"
  function matcher(item) {
    if (item instanceof RegExp) return item;
    const name = item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`^(sanguine |holy |radiant )?${name}( ?\\([^)]*\\))*( \\d+)?$`, "i");
  }

  // Every option you own from a best-first list, best first
  function owned(options, items, style) {
    const found = [];
    for (const option of options) {
      const { item, only, ...details } = option.item ? option : { item: option };
      if (only && only !== style) continue;
      const match = items.find(({ name }) => matcher(item).test(name) && !UNUSABLE.test(name));
      if (match && !found.some(({ name }) => name === match.name)) {
        found.push({ name: match.name, id: match.id, quantity: match.quantity, ...details });
      }
    }
    return found;
  }

  // Returns [{ slot, best, others }], where best is null if you own nothing suitable
  function pick(setup, items) {
    const weapon = owned(setup.weapon, items)[0];
    const rows = [{ slot: "Weapon", found: owned(setup.weapon, items) }];
    for (const [slot, options] of Object.entries(setup.slots)) {
      if (slot === "Shield" && weapon?.twoHanded) {
        rows.push({ slot, found: [{ name: "None", note: "two-handed weapon" }] });
        continue;
      }
      const list = Array.isArray(options) ? options : options[weapon?.ammo] ?? [];
      rows.push({ slot, found: owned(list, items, weapon?.style) });
    }
    rows.push({ slot: "Special", found: owned(setup.special, items).filter(({ name }) => name !== weapon?.name) });
    return rows.map(({ slot, found: [best = null, ...others] }) => ({ slot, best, others }));
  }

  // Fills 28 slots: each entry is { options, count }, and the last one fills what's left
  function pack(setup, rows, items) {
    const find = (slot) => rows.find((row) => row.slot === slot)?.best;
    const slots = [find("Special"), find("For the wait")].filter((item) => item?.id);
    setup.inventory.forEach(({ options, count }, index) => {
      const last = index === setup.inventory.length - 1;
      let left = last ? 28 - slots.length : count;
      for (const item of owned(options, items)) {
        for (let i = Math.min(left, item.quantity); i > 0; i--, left--) slots.push(item);
        if (!left || !last) break;
      }
    });
    return slots.slice(0, 28);
  }

  // Best first
  const DARTS = [
    { name: "Dragon dart", id: 11230 }, { name: "Amethyst dart", id: 25849 }, { name: "Rune dart", id: 811 },
    { name: "Adamant dart", id: 810 }, { name: "Mithril dart", id: 809 }, { name: "Black dart", id: 3093 },
    { name: "Steel dart", id: 808 }, { name: "Iron dart", id: 807 }, { name: "Bronze dart", id: 806 },
  ];

  // You always keep some of these, so if exactly one is missing from the bank, it's in the blowpipe
  const KEPT = ["Dragon dart", "Rune dart", "Adamant dart", "Mithril dart"];

  // Every dart with how many are in your bank, poisoned ones included, and whether it's loaded in your blowpipe
  function countDarts(items) {
    const darts = inBank(items);
    const missing = darts.filter(({ name, quantity }) => KEPT.includes(name) && !quantity);
    return darts.map((dart) => ({ ...dart, loaded: missing.length === 1 && missing[0] === dart }));
  }

  const inBank = (items) => DARTS.map((dart) => ({
    ...dart,
    quantity: items.filter(({ name }) => name.replace(/ ?\(p\+*\)$/, "") === dart.name).reduce((sum, item) => sum + item.quantity, 0),
  }));

  // The best dart that's loaded or that you have enough of for a trip, or else the one you have most of
  function bestDart(items) {
    const darts = countDarts(items);
    const most = darts.reduce((a, b) => (b.quantity > a.quantity ? b : a));
    return darts.find(({ quantity, loaded }) => loaded || quantity >= 100) ?? (most.quantity ? most : null);
  }

  // Says which darts to use wherever a blowpipe is suggested
  function nameDarts(rows, dart) {
    const label = (item) => (dart && /blowpipe/i.test(item?.name) ? { ...item, name: `${item.name} with ${dart.name}s` } : item);
    return rows.map(({ slot, best, others }) => ({ slot, best: label(best), others: others.map(label) }));
  }

  function square(item, label) {
    const cell = document.createElement("div");
    cell.className = "slot";
    if (!item?.id) {
      cell.textContent = label ?? "";
      return cell;
    }
    cell.title = item.name;
    const image = document.createElement("img");
    image.src = `icons/${item.id}.png`;
    image.alt = item.name;
    image.onerror = () => cell.replaceChildren(item.name); // no icon saved for this one
    cell.append(image);
    return cell;
  }

  // Laid out like the game's equipment and inventory tabs
  const WORN = [null, "Head", null, "Cape", "Neck", "Ammo", "Weapon", "Body", "Shield", null, "Legs", null, "Hands", "Feet", "Ring"];

  // changed: ids to highlight
  function wornPicture(rows, changed = []) {
    const worn = document.createElement("div");
    worn.className = "worn";
    for (const slot of WORN) {
      const item = rows.find((row) => row.slot === slot)?.best;
      const cell = slot ? square(item, slot) : document.createElement("span");
      if (item?.id && changed.includes(item.id)) cell.classList.add("changed");
      worn.append(cell);
    }
    return worn;
  }

  function bagPicture(inventory) {
    const bag = document.createElement("div");
    bag.className = "pack";
    for (let i = 0; i < 28; i++) bag.append(square(inventory[i]));
    return bag;
  }

  function picture(rows, inventory) {
    const result = document.createElement("div");
    result.className = "loadout";
    result.append(wornPicture(rows), ...(inventory ? [bagPicture(inventory)] : []));
    return result;
  }

  function table(rows) {
    const result = document.createElement("table");
    for (const { slot, best, others } of rows) {
      const row = result.insertRow();
      const heading = document.createElement("th");
      heading.textContent = slot;
      row.append(heading);

      const cell = row.insertCell();
      if (!best) {
        cell.textContent = "Nothing listed in your bank";
        cell.className = "missing";
        continue;
      }
      const name = document.createElement("b");
      name.textContent = best.name;
      cell.append(name, best.note ? ` (${best.note})` : "");
      if (others.length) {
        const more = document.createElement("div");
        more.className = "others";
        more.textContent = `Then: ${others.slice(0, 2).map((other) => other.name).join(", ")}`;
        cell.append(more);
      }
    }
    return result;
  }

  // Fills the element with a setup for each style, and keeps it current as new banks arrive
  function show(element, setups) {
    function draw() {
      const wasOpen = [...element.querySelectorAll("details")].map((details) => details.open);
      element.replaceChildren();
      const status = document.createElement("p");
      status.className = "note";
      element.append(status);
      if (!Bank.time()) {
        const link = document.createElement("a");
        link.href = "bank.html";
        link.textContent = "Bank page";
        status.append("Connect RuneLite on the ", link, " to see the best gear you own.");
        return;
      }
      status.textContent = `From your bank, last read ${new Date(Bank.time()).toLocaleString()}.`;
      Object.entries(setups).forEach(([style, setup], index) => {
        const details = document.createElement("details");
        details.open = wasOpen[index] ?? index === 0;
        const summary = document.createElement("summary");
        summary.textContent = style;
        const items = Bank.items();
        const rows = pick(setup, items);
        const named = nameDarts(rows, bestDart(items));
        details.append(summary, picture(named, pack(setup, named, items)));
        const plan = setup.spells && Runes.plan({ spells: setup.spells, items, level: Bank.levels()?.magic, quest: Bank.quest });
        if (plan) details.append(Runes.draw(plan, { items }));
        details.append(table(named));
        element.append(details);
      });
    }
    draw();
    Bank.onChange(draw);
  }

  return { matcher, pick, show, picture, wornPicture, bagPicture, table, DARTS, countDarts, bestDart, nameDarts };
})();
