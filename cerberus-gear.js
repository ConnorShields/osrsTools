// Best first, from the OSRS Wiki's Cerberus/Strategies page, plus a few stand-ins it doesn't list.
// The wiki lists crystal armour for any ranged weapon, but its set bonus only works with a crystal bow.
// only: skip unless the chosen weapon has that style. ammo: which Ammo list the weapon uses.
const CERBERUS_GEAR = {
  Melee: {
    weapon: [
      { item: "Obligator", style: "crush", twoHanded: true, note: "crush" },
      { item: "Scythe of Vitur", style: "crush", twoHanded: true, note: "crush" },
      { item: "Emberlight", note: "stab, or slash with Oathplate" },
      { item: "Soulreaper axe", twoHanded: true },
      { item: "Inquisitor's mace", style: "crush", note: "crush" },
      { item: "Arclight", note: "stab, or slash with Oathplate" },
      "Ghrazi rapier",
      "Osmumten's fang",
      { item: "Abyssal bludgeon", style: "crush", twoHanded: true, note: "crush" },
    ],
    slots: {
      Shield: [/avernic defender( \d)?( \(l\))?$/i, "Rondache", "Dragon defender", "Dragonfire shield"],
      Head: [/slayer helmet \(i\)$/i, /^black mask.* \(i\)$/i, /slayer helmet$/i, /^black mask( \(\d+\))?$/i],
      Neck: ["Amulet of rancour", "Amulet of torture", "Amulet of blood fury", "Amulet of fury", "Amulet of glory"],
      Cape: ["Infernal cape", "Infernal max cape", "Fire cape", "Fire max cape"],
      Body: [
        { item: "Inquisitor's hauberk", only: "crush" }, "Torva platebody", "Oathplate chest", "Bandos chestplate",
        "Blood Moon chestplate", "Justiciar chestguard", "Fighter torso",
        /^(torag's platebody|dharok's platebody|verac's brassard|guthan's platebody)/i,
      ],
      Legs: [
        "Torva platelegs", { item: "Inquisitor's plateskirt", only: "crush" }, "Oathplate legs", "Bandos tassets",
        "Blood Moon tassets", "Justiciar legguards",
        /^(torag's platelegs|dharok's platelegs|verac's plateskirt|guthan's chainskirt)/i,
      ],
      Hands: ["Ferocious gloves", "Barrows gloves"],
      Feet: [
        "Avernic treads (max)", /^avernic treads \(pr\)/i, "Primordial boots", "Echo boots", "Guardian boots", "Dragon boots",
      ],
      Ring: [
        "Ultor ring", "Berserker ring (i)", "Lightbearer", /^ring of suffering \(r?i\)$/i, "Ring of the gods (i)",
        "Berserker ring",
      ],
      Ammo: ["Rada's blessing 4", /^(peaceful|holy|unholy|honourable|war|ancient) blessing$/i, "Rada's blessing 3", "Rada's blessing 2"],
      "For the wait": [/^dinh's (blazing )?bulwark$/i],
    },
    special: [
      "Crimson kisten", "Dragon claws", "Burning claws", "Voidwaker", "Bandos godsword", /^dragon dagger/i, "Elder maul",
      "Saradomin godsword", "Dragon warhammer",
    ],
    // The wiki's inventory, with fewer prayer potions as this method skips the ghosts. The last line fills the rest.
    spells: ["Thrall", "Death Charge"],
    inventory: [
      { options: ["Divine super combat potion(4)", "Super combat potion(4)"], count: 1 },
      { options: ["Prayer potion(4)", "Super restore(4)"], count: 6 },
      { options: ["Book of the Dead"], count: 1 },
      { options: ["Divine rune pouch", "Rune pouch"], count: 1 },
      { options: ["Teleport to house"], count: 1 },
      { options: ["Anglerfish", "Manta ray", "Dark crab", "Tuna potato", "Sea turtle", "Shark", "Monkfish"] },
    ],
  },

  Ranged: {
    weapon: [
      { item: "Ascension crossbows", ammo: "bolts" },
      { item: "Twisted bow", ammo: "arrows" },
      { item: "Scorching bow", ammo: "arrows" },
      { item: /^(toxic|blazing) blowpipe/i, ammo: "blessing" },
      { item: "Bow of Faerdhinen", ammo: "blessing", style: "crystal", note: "with crystal armour" },
      { item: "Zaryte crossbow", ammo: "bolts" },
    ],
    slots: {
      Ammo: {
        arrows: ["Seeking dragon arrow", "Dragon arrow", "Seeking amethyst arrow", "Amethyst arrow"],
        bolts: ["Ruby dragon bolts (e)", "Diamond dragon bolts (e)"],
        blessing: ["Rada's blessing 4", "Rada's blessing 3", "Rada's blessing 2"],
      },
      Head: [/slayer helmet \(i\)$/i, /^black mask.* \(i\)$/i],
      Neck: ["Necklace of rupture", "Necklace of anguish", "Amulet of fury", "Amulet of glory"],
      Cape: [
        /^(blessed )?dizana's (quiver|max cape)/i, /^(ava's|masori) assembler/i, "Assembler max cape", /^ranging cape/i,
        "Max cape", "Ava's accumulator", "Accumulator max cape",
      ],
      Body: [
        { item: "Crystal body", only: "crystal" }, "Masori body (f)", "Armadyl chestplate", "Masori body",
        /^(ancient|armadyl|bandos|guthix|saradomin|zamorak) d'hide body$/i, "Karil's leathertop",
      ],
      Legs: [
        { item: "Crystal legs", only: "crystal" }, "Masori chaps (f)", "Armadyl chainskirt", "Masori chaps",
        /^(ancient|armadyl|bandos|guthix|saradomin|zamorak) chaps$/i, "Karil's leatherskirt",
      ],
      Hands: ["Zaryte vambraces", "Barrows gloves", /^(ancient|armadyl|bandos|guthix|saradomin|zamorak) bracers$/i],
      Feet: [
        "Avernic treads (max)", /^avernic treads (\(pr\))?\(pe\)/i, "Pegasian boots", "Ranger boots",
        /^(ancient|armadyl|bandos|guthix|saradomin|zamorak) d'hide boots$/i,
      ],
      Ring: ["Lightbearer", "Venator ring", "Ring of suffering (ri)", "Ring of the gods (i)", "Ring of suffering (i)"],
      "For the wait": [/^dinh's (blazing )?bulwark$/i],
    },
    special: ["Zaryte crossbow", /^(toxic|blazing) blowpipe/i, "Tonalztics of Ralos", "Saradomin godsword"],
    // The wiki's inventory, with fewer prayer potions as this method skips the ghosts. The last line fills the rest.
    spells: ["Thrall", "Death Charge"],
    inventory: [
      { options: ["Divine bastion potion(4)", "Divine ranging potion(4)", "Bastion potion(4)", "Ranging potion(4)"], count: 1 },
      { options: ["Prayer potion(4)", "Super restore(4)"], count: 6 },
      { options: ["Book of the Dead"], count: 1 },
      { options: ["Divine rune pouch", "Rune pouch"], count: 1 },
      { options: ["Teleport to house"], count: 1 },
      { options: ["Anglerfish", "Manta ray", "Dark crab", "Tuna potato", "Sea turtle", "Shark", "Monkfish"] },
    ],
  },
};

if (typeof document !== "undefined") Gear.show(document.getElementById("your-gear"), CERBERUS_GEAR);
else module.exports = CERBERUS_GEAR; // for tools/update-icons.js
