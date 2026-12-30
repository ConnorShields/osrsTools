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
      if (match && !found.some(({ name }) => name === match.name)) found.push({ name: match.name, ...details });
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
        details.append(summary, table(pick(setup, Bank.items())));
        element.append(details);
      });
    }
    draw();
    Bank.onChange(draw);
  }

  return { pick, show };
})();
