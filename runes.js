// What to put in the rune pouch, and which spells it's for
const Runes = (() => {
  const IDS = {
    Air: 556, Water: 555, Earth: 557, Fire: 554, Mind: 558, Chaos: 562, Death: 560, Blood: 565, Cosmic: 564, Soul: 566,
    Nature: 561, Law: 563, Astral: 9075, Wrath: 21880, Aether: 30843, Dust: 4696, Lava: 4699, Mist: 4695, Mud: 4698, Smoke: 4697, Steam: 4694,
  };
  // Runes that count as two others
  const COMBINED = {
    Aether: ["Cosmic", "Soul"], Lava: ["Earth", "Fire"], Smoke: ["Air", "Fire"], Dust: ["Air", "Earth"],
    Steam: ["Water", "Fire"], Mud: ["Water", "Earth"], Mist: ["Air", "Water"],
  };
  // Staffs and tomes that supply runes
  const SUPPLIES = [
    [/(^|\b)(fire|lava|smoke|steam) (battle)?staff|tome of fire/i, "Fire"],
    [/(^|\b)(water|mud|mist|steam) (battle)?staff|tome of water|kodai wand/i, "Water"],
    [/(^|\b)(air|dust|mist|smoke) (battle)?staff/i, "Air"],
    [/(^|\b)(earth|dust|lava|mud) (battle)?staff|tome of earth/i, "Earth"],
  ];

  const BOOKS = {
    Arceuus: "A Kingdom Divided", Ancient: "Desert Treasure I", Lunar: "Lunar Diplomacy", Standard: null,
  };
  const DAMAGE = "your main attack here";
  const THRALL = "summons a thrall that adds damage and never misses. Needs the Book of the Dead with you";
  // name: [spellbook, Magic level, runes for one cast, what it's for]
  const SPELLS = {
    "Resurrect Greater Ghost": ["Arceuus", 76, { Fire: 10, Blood: 5, Cosmic: 1 }, THRALL],
    "Resurrect Superior Ghost": ["Arceuus", 57, { Earth: 10, Death: 5, Cosmic: 1 }, THRALL],
    "Resurrect Lesser Ghost": ["Arceuus", 38, { Air: 10, Mind: 5, Cosmic: 1 }, THRALL],
    "Death Charge": ["Arceuus", 80, { Death: 1, Blood: 1, Soul: 1 }, "gives back 15% special attack energy when you get a kill within a minute"],
    "Greater Corruption": ["Arceuus", 85, { Blood: 1, Soul: 3 }, "can drain the boss's prayer"],
    "Demonic Offering": ["Arceuus", 84, { Soul: 1, Wrath: 1 }, "scatters demonic ashes for triple Prayer XP"],
    "Sinister Offering": ["Arceuus", 92, { Blood: 1, Wrath: 1 }, "offers bones for triple Prayer XP"],
    "Dark Demonbane": ["Arceuus", 82, { Fire: 7, Soul: 2 }, DAMAGE],
    "Superior Demonbane": ["Arceuus", 62, { Fire: 5, Soul: 1 }, DAMAGE],
    "Inferior Demonbane": ["Arceuus", 44, { Fire: 3, Chaos: 1 }, DAMAGE],
    "Ice Barrage": ["Ancient", 94, { Water: 6, Death: 4, Blood: 2 }, "freezes targets, and hits groups"],
    "Ice Blitz": ["Ancient", 82, { Water: 3, Death: 2, Blood: 2 }, "freezes a target"],
    "Ice Burst": ["Ancient", 70, { Water: 4, Chaos: 4, Death: 2 }, "freezes targets, and hits groups"],
    "Blood Barrage": ["Ancient", 92, { Blood: 4, Death: 4, Soul: 1 }, "heals you for 25% of the damage, and hits groups"],
    "Shadow Barrage": ["Ancient", 88, { Air: 4, Death: 4, Soul: 3, Blood: 2 }, "stuns the boss"],
    "Shadow Rush": ["Ancient", 52, { Air: 1, Chaos: 2, Death: 2, Soul: 1 }, "stuns the boss"],
    Vengeance: ["Lunar", 94, { Earth: 10, Astral: 4, Death: 2 }, "sends back 75% of the next hit you take"],
    "Crumble Undead": ["Standard", 39, { Earth: 2, Air: 2, Chaos: 1 }, "kills the undead spawn"],
    "High Level Alchemy": ["Standard", 55, { Fire: 5, Nature: 1 }, "turns drops into coins"],
    "Teleport to House": ["Standard", 40, { Law: 1, Air: 1, Earth: 1 }, "gets you home"],
  };
  const TIERS = [
    ["Surge", { Wind: 81, Water: 85, Earth: 90, Fire: 95 }, 7, { Wrath: 1 }, { Water: 10, Earth: 10, Fire: 10 }],
    ["Wave", { Wind: 62, Water: 65, Earth: 70, Fire: 75 }, 5, { Blood: 1 }, { Water: 7, Earth: 7, Fire: 7 }],
    ["Blast", { Wind: 41, Water: 47, Earth: 53, Fire: 59 }, 3, { Death: 1 }, { Water: 3, Earth: 4, Fire: 5 }],
  ];
  for (const [tier, levels, air, extra, amounts] of TIERS) {
    for (const [element, level] of Object.entries(levels)) {
      const cost = element === "Wind" ? { Air: air, ...extra } : { [element]: amounts[element], Air: air, ...extra };
      if (`${element} ${tier}` === "Fire Blast") cost.Air = 4;
      SPELLS[`${element} ${tier}`] = ["Standard", level, cost, DAMAGE];
    }
  }
  const THRALLS = ["Resurrect Greater Ghost", "Resurrect Superior Ghost", "Resurrect Lesser Ghost"];

  // spells: what the wiki brings runes for, most useful first. attack: the spell you fight with, if any.
  // items: your bank, or null without one
  function plan({ spells, attack, items, level = 99, worn = [], quest = () => null }) {
    const notes = [];
    const has = (name) => !items || items.some((item) => item.name === name);
    const slots = has("Divine rune pouch") ? 4 : 3;
    const tier = attack?.match(/^(?:Wind|Water|Earth|Fire) (\w+)$/)?.[1];
    let wanted = spells.map((name) => {
      if (name === "Thrall") return THRALLS.find((thrall) => SPELLS[thrall][1] <= level);
      // Other elements at the same strength as your main spell
      return tier ? name.replace(/^(Wind|Water|Earth|Fire) (Surge|Wave|Blast)$/, `$1 ${tier}`) : name;
    }).filter((name) => SPELLS[name] && SPELLS[name][1] <= level);
    const locked = wanted.filter((name) => {
      const needed = BOOKS[SPELLS[name][0]];
      return needed && ![null, "FINISHED"].includes(quest(needed));
    });
    if (locked.length) {
      notes.push(`Finish ${BOOKS[SPELLS[locked[0]][0]]} to use ${list(locked)} here.`);
      wanted = wanted.filter((name) => !locked.includes(name));
    }
    if (SPELLS[attack]) {
      // You can only be on one spellbook
      wanted = [attack, ...wanted.filter((name) => name !== attack && SPELLS[name][0] === SPELLS[attack][0])];
    }
    wanted = [...new Set(wanted)];
    if (!wanted.length) return notes.length ? { runes: [], spells: [], notes } : null;

    const supplied = SUPPLIES.filter(([pattern]) => worn.some((name) => pattern.test(name))).map(([, rune]) => rune);
    const runesFor = (names) => {
      let runes = [...new Set(names.flatMap((name) => Object.keys(SPELLS[name][2])))].filter((rune) => !supplied.includes(rune));
      for (const [both, [a, b]] of Object.entries(COMBINED)) {
        if (runes.length <= slots) break;
        if (runes.includes(a) && runes.includes(b) && has(`${both} rune`)) runes = [...runes.filter((rune) => rune !== a && rune !== b), both];
      }
      return runes;
    };
    const chosen = [];
    for (const name of wanted) {
      if (!chosen.length || runesFor([...chosen, name]).length <= slots) chosen.push(name);
      else {
        const aether = slots === 4 && !has("Aether rune") && name === "Death Charge" ? " Aether runes would make room, as each counts as a Cosmic and a Soul." : "";
        notes.push(`${name} (${list(Object.keys(SPELLS[name][2]))} runes) doesn't fit in your ${slots} slots too.${aether}`);
      }
    }
    if (supplied.length) notes.push(`Your gear supplies ${list(supplied)} runes.`);
    return { book: SPELLS[chosen[0]][0], runes: runesFor(chosen), spells: chosen, notes };
  }

  function list(words) {
    return words.length < 2 ? words.join() : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
  }

  function draw({ book, runes, spells, notes }, { attack, items, title = "Rune pouch" } = {}) {
    const element = (tag, text, className) => {
      const result = document.createElement(tag);
      if (text) result.textContent = text;
      if (className) result.className = className;
      return result;
    };
    if (!spells.length) return element("p", notes.join(" "), "note");
    const box = element("div", "", "pouch");
    const heading = element("p");
    heading.append(element("b", title), ` for the ${book} spellbook`);
    const row = element("div", "", "runes");
    for (const rune of runes) {
      const cell = element("div", "", "rune");
      const icon = element("img");
      icon.src = `icons/${IDS[rune]}.png`;
      icon.alt = "";
      cell.append(icon, `${rune} rune${COMBINED[rune] ? ` (counts as ${list(COMBINED[rune])})` : ""}`);
      if (items && !items.some(({ name }) => name === `${rune} rune`)) cell.append(" ", element("span", "none in your bank", "missing"));
      row.append(cell);
    }
    const uses = element("ul");
    for (const name of spells) {
      const [, , cost, why] = SPELLS[name];
      const use = element("li");
      use.append(element("b", name), `: ${name === attack ? DAMAGE : why === DAMAGE ? "a magic attack to switch to" : why}. `,
        element("span", `${list(Object.entries(cost).map(([rune, count]) => `${count} ${rune}`))} a cast.`, "missing"));
      uses.append(use);
    }
    box.append(heading, row, uses);
    if (notes.length) box.append(element("p", notes.join(" "), "note"));
    return box;
  }

  return { IDS, COMBINED, SPELLS, THRALLS, plan, draw };
})();

if (typeof module !== "undefined") module.exports = Runes;
