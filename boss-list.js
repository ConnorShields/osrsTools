// The bosses on the Bosses page. Gear and inventories come from boss-gear.json, made by tools/update-boss-gear.js.
// targets: [label, the DPS calculator's monster id, version]. taskOnly: you need a Slayer task to fight it.
// setupPerTarget: the wiki names some setups after one target.
// kind: the style of setups whose name doesn't say.
// pouch: spells for the rune pouch, where the wiki only explains them in its text. Or a note instead.
// wild: in the Wilderness, where some weapons are stronger.
// boost: potions only found inside a raid. page: the wiki page, where it isn't "<name>/Strategies".
const BOSSES = [
  { name: "Abyssal Sire", taskOnly: true, setupPerTarget: true, targets: [["Phase 2 and 3", 5889, "Phase 2"], ["Phase 1", 5886, "Phase 1"]], steps: [
    "Phase 1: stun the Sire with a shadow spell or by damaging it, then kill the four respiratory systems while it can't act.",
    "Run two tiles away whenever a poison pool appears under you. Antipoison doesn't stop its damage.",
    "Phase 2: fight it in melee range with Protect from Melee. At half health it walks to the middle.",
    "Phase 3: it teleports you next to it, then explodes. Run away at once, then finish it off while avoiding the spawns.",
  ] },
  { name: "Alchemical Hydra", taskOnly: true, targets: [["Poison (green)", 8615, "Serpentine"], ["Lightning (blue)", 8619, "Electric"], ["Fire (red)", 8620, "Fire"], ["Enraged (grey)", 8621, "Extinguished"]], steps: [
    "It takes 75% less damage until you lure it over the right vent: red, then green, then blue. The wrong vent makes it stronger.",
    "It swaps between Ranged and Magic after three attacks. Switch prayer each time. In the last phase it swaps after every attack.",
    "Each phase starts with three attacks, then its special. Move off the poison, outrun the lightning, and run around it to escape the fire.",
    "The last phase needs no vent and hits up to 55, so go in with high health.",
  ] },
  { name: "Amoxliatl", targets: [["Amoxliatl", 13685, "Post-quest"]], steps: [
    "Keep Protect from Magic on.",
    "Step back two tiles after each of her attacks to leave the ice, then hit her again.",
    "Smash the unstable ice blocks with melee within 9 seconds, or they heal her.",
    "Icicle Crash turns your prayers off. Turn Protect from Magic back on straight away.",
  ] },
  { name: "Araxxor", taskOnly: true, targets: [["Araxxor", 13668, ""]], steps: [
    "Fight in melee range with Protect from Melee and a crush weapon. Bring anti-venom.",
    "Kill the spiders as they hatch. Let red ones explode under Araxxor, and don't hit the mirrorback one normally, as it reflects damage.",
    "Keep moving off the acid pools, which hurt more the longer you stand in them.",
    "Below 255 health he enrages. Step under him or two tiles sideways to dodge each cleave.",
  ] },
  { name: "Artio", wild: true, targets: [["Artio", 11992, ""]], steps: [
    "In the Wilderness, so only bring what you can afford to lose.",
    "Stay at range and pray Protect from Missiles.",
    "Switch to Protect from Magic when she throws the white orb, which hits up to 50 and knocks you back.",
    "Don't step on the bear traps.",
  ] },
  { name: "Barrows", pouch: "Leave your rune pouch empty. It's for the runes you get from the chest.", targets: [["Dharok", 1673, ""], ["Ahrim", 1672, ""], ["Karil", 1675, ""], ["Guthan", 1674, ""], ["Torag", 1676, ""], ["Verac", 1677, ""]], steps: [
    "Use Magic on the four melee brothers, and Ranged on Ahrim.",
    "Pray Melee for Dharok, Guthan, Torag and Verac, Missiles for Karil, and Magic for Ahrim. Verac can still hit through it.",
    "Kill Dharok and the other dangerous brothers first, while you have the most prayer.",
    "One brother's tomb leads to the tunnels. Kill a few monsters there before the chest for better loot.",
  ] },
  { name: "Brutus", targets: [["Brutus", 15626, "Post-quest"]], steps: [
    "Pray Protect from Melee, which blocks his normal attack.",
    "After four or five attacks he uses a special that ignores prayer. Walk through him to his tail end to avoid it.",
    "Ring the cowbell amulet after a kill to bring him back sooner.",
  ] },
  { name: "Bryophyta", page: "Bryophyta", targets: [["Bryophyta", 8195, ""]], steps: [
    "Needs a mossy key. Turn on Protect from Magic before you go in.",
    "When she summons growthlings she can't be hurt. Kill them, finishing each with an axe or secateurs.",
    "Bring poison protection.",
  ] },
  { name: "Callisto", wild: true, targets: [["Callisto", 6609, ""]], steps: [
    "Multi-combat Wilderness, so only bring what you can afford to lose.",
    "Stay at range and pray Protect from Missiles.",
    "Switch to Protect from Magic for the white orb, which hits up to 50 and knocks you back. Keep open space behind you.",
    "Don't step on the bear traps.",
  ] },
  { name: "Calvar'ion", wild: true, targets: [["Normal", 11993, "Normal"], ["Enraged", 11994, "Enraged"]], steps: [
    "In the Wilderness, so only bring what you can afford to lose.",
    "All his attacks hit an area you can walk out of. Stand under him to avoid the lightning.",
    "Move out of the shadow of his shield bash, or you're stunned for almost 5 seconds.",
    "At half health in each form he summons two hellhounds and can't be hurt. Pray Melee and kill them.",
  ] },
  { name: "Cerberus", taskOnly: true, link: ["cerberus.html", "Cerberus timer and full guide"], targets: [["Cerberus", 5862, ""]], steps: [
    "She opens with a triple attack: pray Magic, then Missiles, then Melee.",
    "Keep Protect from Magic on between combos, and run off the lava pools.",
    "Ghosts come from 400 health. Pray against each in order, or use the ghostless method with the timer.",
  ] },
  { name: "Chambers of Xeric", pouch: ["Thrall", "Death Charge"], boost: "OVERLOAD_PLUS", targets: [["Olm: head", 7551, "Head (Normal)"], ["Olm: melee claw", 7552, "Left claw (Normal)"], ["Olm: mage claw", 7550, "Right claw (Normal)"], ["Tekton", 7540, "Normal"]], steps: [
    "Rooms are random. Gather herbs and make overloads, restores and brews on the way.",
    "Drain Tekton's Defence first, and step back when he stops to swing.",
    "At Olm, kill the mage claw first, then the melee claw. Running around his head makes him turn and miss attacks.",
    "Match his Magic and Ranged attacks with prayer, and stay off the crystals, fire and acid.",
    "In the last phase the head can be hurt. Use Ranged, and dodge the falling crystals.",
  ] },
  { name: "Chaos Elemental", wild: true, targets: [["Chaos Elemental", 2054, ""]], steps: [
    "Deep multi-combat Wilderness, so only bring what you can afford to lose.",
    "Pray Protect from Magic, its most common attack.",
    "It can unequip your gear, so leave no free inventory slots.",
  ] },
  { name: "Chaos Fanatic", wild: true, targets: [["Chaos Fanatic", 6619, ""]], steps: [
    "In the Wilderness. Use Ranged and pray Protect from Magic.",
    "Move away when he throws green orbs, which land where you were standing.",
    "He can disarm you, so keep your inventory full.",
  ] },
  { name: "Commander Zilyana", targets: [["Zilyana", 2205, ""]], steps: [
    "Pray Protect from Magic and attack with Ranged.",
    "Run laps around the room, shooting between steps, so she can't reach you in melee.",
    "Kill the minions afterwards. They're a chance to heal before she respawns.",
    "You need 70 Agility and 40 kills to get in, or an ecumenical key.",
  ] },
  { name: "Corporeal Beast", kind: "melee", targets: [["Corporeal Beast", 319, ""]], steps: [
    "Use a spear, halberd or Osmumten's fang on stab. Most other weapons do half damage.",
    "Drain its stats first with Dragon warhammer, Bandos godsword and Arclight specials.",
    "Pray Protect from Magic. It cuts a third off its biggest hit.",
    "Kill the dark energy core or walk away from it, because it heals the Beast.",
  ] },
  { name: "Crazy archaeologist", wild: true, targets: [["Crazy archaeologist", 6618, ""]], steps: [
    "In the Wilderness. Use Magic from a distance and pray Protect from Missiles.",
    "When he shouts \"Rain of knowledge!\", run out of the area where the books land.",
  ] },
  { name: "Dagannoth Kings", pouch: (setup) => (/tribrid/i.test(setup) ? ["Death Charge"] : ["Blood Barrage", "Ice Barrage"]), setupPerTarget: true, targets: [["Rex", 2267, ""], ["Prime", 2266, ""], ["Supreme", 2265, ""]], steps: [
    "Use Magic on Rex (pray Melee), Ranged on Prime (pray Magic) and Melee on Supreme (pray Missiles).",
    "If Prime is attacking, always pray Magic. He hits up to 50.",
    "For an easy Rex, trap him behind the eastern wall and use Magic, out of the others' reach.",
    "Bring antipoison for the Spinolyps on the way.",
  ] },
  { name: "Demonic gorilla", targets: [["Demonic gorilla", 7144, "1"]], steps: [
    "Bring two attack styles. It prays against yours after 50 damage, so swap when it does.",
    "It changes its own attack after missing three times in a row. Start on Protect from Magic, then match what it uses.",
    "Move when a boulder falls on you, or lose a third of your health.",
  ] },
  { name: "Deranged archaeologist", targets: [["Deranged archaeologist", 7806, ""]], steps: [
    "Use Magic from several tiles away and pray Protect from Missiles.",
    "When he shouts about books, run in a straight line. The blasts ignore prayer and can hit 56.",
  ] },
  { name: "Doom of Mokhaiotl", targets: [["Delve 1", 14707, "Delve 1"], ["Delve 5", 14707, "Delve 5"], ["Delve 8", 14707, "Delve 8"]], steps: [
    "Use Ranged and match its projectiles with prayer.",
    "Kill the larvae before they reach it, or they heal it and hurt you.",
    "From delve 3 it shields at 75% health and charges a beam. Hit the shield with a demonbane weapon.",
    "When it burrows and charges around, keep out of its path. Swap to melee for the punish.",
    "Each delve is harder. Claim your loot and leave before you risk losing it.",
  ] },
  { name: "Duke Sucellus", targets: [["Duke Sucellus", 12191, "Post-quest, Awake"], ["Awakened", 12191, "Awakened, Awake"]], steps: [
    "Cook two poisons from six of each mushroom and salt, avoiding the vents and falling icicles, then use them to wake him.",
    "Stay in melee range with Protect from Melee. Step back when he slams.",
    "Hide behind a pillar when his eye opens, or it freezes you and hits up to 70.",
    "At 25% health he attacks faster, so arrive there with high health.",
  ] },
  { name: "Fortis Colosseum", targets: [["Sol Heredit", 12821, ""]], steps: [
    "Clear eleven waves, choosing one handicap before each. Avoid the ones that stop you healing or moving.",
    "Use the pillars so only one or two enemies can see you, and kill the serpent shaman and javelin colossus early.",
    "Kill the minotaur before anything it can heal.",
    "Sol: don't keep Protect from Melee on. Step out of his spear and shield attacks as he moves.",
    "Pray Melee only as each hit of his triple attack lands, then turn it off again.",
  ] },
  { name: "General Graardor", pouch: ["Blood Barrage"], targets: [["Graardor", 2215, ""]], steps: [
    "Tanking: pray Protect from Melee, because his melee is the deadliest hit in the room.",
    "Solo with Ranged: pray Protect from Missiles and run laps so he never reaches you.",
    "Clear the three minions after him, and use the time to heal before he respawns.",
    "You need 70 Strength and 40 kills to get in, or an ecumenical key.",
  ] },
  { name: "Giant Mole", targets: [["Giant Mole", 5779, ""]], steps: [
    "Pray Protect from Melee, which blocks its only attack.",
    "Below half health it can dig away each time you hit it. Bring a light source, and a Falador shield 3 or better to find it.",
    "Dharok's at low health is the fastest method. Poison helps, because poison damage never makes it dig.",
  ] },
  { name: "Grotesque Guardians", taskOnly: true, targets: [["Dusk", 7887, "Second form"], ["Dawn", 7852, ""]], steps: [
    "Bring melee for Dusk and Ranged for Dawn. Dusk can't be hurt at first, so start with Dawn.",
    "Pray Protect from Melee near Dusk and Missiles against Dawn.",
    "Move off the falling rocks. Run out of the flame ring at once, or take up to 65.",
    "Never stand under Dusk. Look away from the flash and step back when his wings open.",
    "Kill Dawn before she absorbs her orbs, or stand on them to weaken the heal.",
  ] },
  { name: "Hespori", kind: "melee", targets: [["Hespori", 8583, ""]], steps: [
    "Kill the four flower buds when they open: at the start, 66% and 33% health. Any hit kills one.",
    "Pray Protect from Magic or Missiles.",
    "When roots hold you, click quickly to break free before it hits you for over 40.",
  ] },
  { name: "Inferno", kind: "ranged", targets: [["TzKal-Zuk", 7706, "Normal"]], steps: [
    "Keep the pillars alive. The small Nibblers eat them, so clear those first each wave.",
    "Use a pillar to fight one monster at a time. Kill the bat and blob early, then ranger or mager.",
    "Jads: pray to each attack's sound or animation, and tag every healer.",
    "Zuk: stay behind the moving shield. Kill the ranger and mager together, then Jad, then tag the healers.",
  ] },
  { name: "K'ril Tsutsaroth", targets: [["K'ril", 3129, ""]], steps: [
    "He's a demon, so demonbane weapons such as Emberlight and Arclight work very well.",
    "Protect from Melee blocks his normal hits, but he can then smash through it for up to 49 and halve your prayer.",
    "With strong melee armour, pray Protect from Magic instead and he never uses that smash.",
    "Bring antipoison. You need 70 Hitpoints and 40 kills to get in, or an ecumenical key.",
  ] },
  { name: "Kalphite Queen", targets: [["Crawling", 963, "Crawling"], ["Airborne", 965, "Airborne"]], steps: [
    "Keep Protect from Magic on for the whole fight.",
    "First form: she prays against Ranged and Magic, so use melee.",
    "Second form: she prays against melee, so swap to Ranged or Magic. Verac's works on both.",
    "Stand under her to eat, and to avoid damage while she changes form.",
  ] },
  { name: "King Black Dragon", targets: [["King Black Dragon", 239, ""]], steps: [
    "Drink an antifire and wear an anti-dragon shield. Dragonfire hits up to 65 without them.",
    "Pray Protect from Melee up close. With a two-handed weapon and no shield, pray Magic.",
    "Bring antipoison. The lair is safe, but the lever to it is in the Wilderness.",
  ] },
  { name: "Kraken", taskOnly: true, targets: [["Kraken", 494, "Kraken"]], steps: [
    "Use Magic. It's immune to melee and takes very little from Ranged.",
    "Use a fishing explosive on the big whirlpool, or wake the four small ones first and leave the tentacles alone.",
    "Its attack ignores prayer, so stay above 45 health and wear Magic defence.",
  ] },
  { name: "Kree'arra", targets: [["Kree'arra", 3162, ""]], steps: [
    "Use Ranged. Melee can't reach him.",
    "Pray Protect from Missiles. His ranged attack hits up to 69.",
    "Chinchompas also hurt the minions. Solo, keep running so he can't use melee.",
    "You need 70 Ranged and a grapple to get in, with 40 kills or an ecumenical key.",
  ] },
  { name: "Mad Angel", targets: [["Mad Angel", 16305, "Post-quest"]], steps: [
    "Pray Protect from Melee, which cuts its normal hits from 31 to 5. Golembane weapons are strongest.",
    "Turn auto retaliate off, or it can drag you out of position.",
    "It uses a special after every three attacks. Dodge or answer it, then punish.",
    "At 350 health it uses all three specials in a row, and faster.",
  ] },
  { name: "Maggot King", targets: [["Far", 15742, "Far"], ["Nearby", 15742, "Nearby"], ["Roaring", 15742, "Roaring"]], steps: [
    "Pray against its Magic and Ranged attacks, which are blocked fully and hit up to 46 otherwise.",
    "Stay off the bile. Bring antipoison.",
    "Turn your protection prayer off before its screech, then dodge the falling shadows.",
    "Shoot the maggots before they reach you, because they heal the boss.",
    "When it walks up to slam, move to its left or right edge.",
  ] },
  { name: "Moons of Peril", kind: "melee", setupPerTarget: true, targets: [["Blood Moon", 13011, ""], ["Blue Moon", 13013, ""], ["Eclipse Moon", 13012, "Regular"]], steps: [
    "Use slash on Blood Moon, crush on Blue Moon and stab on Eclipse Moon. Protection prayers don't help.",
    "Always stand on the glowing sigil, and move when it moves.",
    "Blood: avoid the pools, and hit the jaguar just before it strikes. Both heal her.",
    "Blue: relight the braziers during the storm, and punch the ice to free your weapon.",
    "Eclipse: walk behind the moving shield, then face each clone as it appears.",
    "Supplies are free in the dungeon: fish or hunt lizards, and make moonlight potions.",
  ] },
  { name: "Nex", kind: "melee", targets: [["Nex", 11278, ""]], steps: [
    "Usually fought in a team. Use Ranged and pray Protect from Magic, or Melee if she targets you up close.",
    "Kill the mage she calls out at the end of each phase to move on.",
    "Smoke: stay away from others if you cough. Shadow: keep your distance and leave the shadows.",
    "Blood: stop attacking during her siphon, as it heals her. Ice: run out before she traps you.",
    "Last phase: stay out of melee range when she uses Soul Split and Wrath as she dies.",
  ] },
  { name: "Obor", page: "Obor", targets: [["Obor", 7416, ""]], steps: [
    "Needs a giant key. Use Magic or Ranged and pray Protect from Missiles.",
    "Stand with your back to a wall so he can't knock you back.",
  ] },
  { name: "Phantom Muspah", targets: [["Ranged form", 12077, "Ranged"], ["Melee form", 12078, "Melee"], ["Shielded", 12079, "Shielded"], ["After the shield", 12080, "Post-shield"]], steps: [
    "Ranged form: pray Missiles, and flick to Magic when it charges its magic attack.",
    "Melee form: walk away in circles so it never reaches you, attacking as you go.",
    "When spikes fill the room, avoid them. Hide behind one for the big blast, which hits up to 80.",
    "Break its shield with prayer-draining or fast attacks, then finish it off as it changes style.",
  ] },
  { name: "Phosani's Nightmare", targets: [["Phosani's Nightmare", 9416, ""]], steps: [
    "Use a crush weapon, and match each attack with prayer: melee, Magic (flower) or Ranged (dust).",
    "Kill the husks, sleepwalkers and parasites as soon as they appear.",
    "Curse shuffles your prayers, so use the one to the left of the one you need.",
    "Charge the totems with Magic after each phase.",
    "Phase 3 turns off your prayer when it's right, so turn it back on for every attack.",
  ] },
  { name: "Royal Titans", pouch: ["Fire Wave", "Water Wave"], targets: [["Branda (fire)", 12596, ""], ["Eldric (ice)", 14147, ""]], steps: [
    "Use Protect from Melee up close. Use melee when you can reach a Titan, and Ranged when you can't.",
    "Kill the elementals with the opposite spell: water for fire, and fire for ice.",
    "Below 35% health the second phase starts. Stand on the marked safe tile for each blast.",
    "Bring both Titans down together, as the last one hits through prayer.",
  ] },
  { name: "Sarachnis", targets: [["Sarachnis", 8713, ""]], steps: [
    "Use a crush weapon and pray Protect from Melee.",
    "When she webs you and runs off, switch to Protect from Missiles until you reach her.",
    "Her hits heal her even through armour, so correct prayers matter. Ignore the melee spiders.",
  ] },
  { name: "Scorpia", wild: true, targets: [["Scorpia", 6615, ""]], steps: [
    "Deep Wilderness, so only bring what you can afford to lose.",
    "Freeze her with Ice Barrage, attack with Magic from range, and pray Protect from Missiles against her offspring.",
    "Below 100 health she calls two guardians that heal her. Kill them or drag her away.",
    "Bring strong antipoison, as poison starts at 20.",
  ] },
  { name: "Scurrius", targets: [["Solo", 7222, "Solo"], ["Group", 7221, "Group"]], steps: [
    "Pray Protect from Melee, and flick to Magic or Missiles when you see the projectile.",
    "Move off the shadows of falling bricks.",
    "Kill the six rats in one hit each. Rat bone weapons add 10 to your max hit.",
    "Below 30% health he only uses Magic and Ranged from the middle.",
  ] },
  { name: "Shellbane gryphon", taskOnly: true, targets: [["Shellbane gryphon", 14860, "Post-quest"]], steps: [
    "Wear a tortugan shield and pray Protect from Melee. Together they block all its melee damage.",
    "Move one tile when it spits the orange blob.",
    "Move a tile with each attack while whirlwinds form, so they don't stack.",
    "With 40 kg or more equipped, you can counter its knockback by attacking straight away.",
  ] },
  { name: "Skotizo", targets: [["Skotizo", 7286, ""]], steps: [
    "Needs a dark totem. Arclight or Emberlight is the best weapon.",
    "Pray Protect from Melee up close.",
    "Disable the altars when they light up, as each one cuts your damage. Arclight does it in one hit.",
    "Pray Protect from Magic while you walk to an altar.",
  ] },
  { name: "Spindel", wild: true, targets: [["Spindel", 11998, ""]], steps: [
    "In the Wilderness, so only bring what you can afford to lose.",
    "Stay at range. She uses eight Ranged attacks, then eight Magic, and repeats. Swap prayer to match.",
    "Kill the spiderlings quickly. While they live, she hits through prayer.",
    "Run out of the webs, which drain prayer and run energy.",
  ] },
  { name: "The Gauntlet", targets: [["Crystalline Hunllef", 9021, ""], ["Corrupted Hunllef", 9035, ""]], noGear: "You make all your gear inside, so nothing from your bank is used.", steps: [
    "In 10 minutes (7.5 corrupted), gather resources, food and potions, and kill demi-bosses for two weapon upgrades.",
    "Bring two perfected or attuned weapons, basic or better armour, and about 20 paddlefish.",
    "Hunllef swaps between Ranged and Magic every four attacks. Swap prayer with it.",
    "It prays against your style after six of your attacks, so change weapon every six.",
    "Don't stand under it, keep off the lit floor, and run from the tornadoes.",
  ] },
  { name: "The Hueycoatl", targets: [["Head", 14009, "Normal"], ["Body", 14017, "Body"], ["Tail", 14014, "Tail"]], steps: [
    "Use a crush weapon. Break the body parts first, then climb to the head.",
    "Match its Ranged, Magic and Melee attacks with prayer.",
    "Charge the pillars by praying the matching style, for bonus damage.",
    "At half health its tail takes over. Run diagonally through the shockwaves, or use the outer safe tiles.",
  ] },
  { name: "The Leviathan", targets: [["The Leviathan", 12214, "Post-quest"], ["Awakened", 12214, "Awakened"]], steps: [
    "Use Ranged and match each orb with prayer: blue Magic, green Missiles, orange Melee.",
    "Stun it with a shadow spell during the fast volley to stop the attack.",
    "Never stand right beside the pool. Hide behind a boulder for the smoke blast.",
    "Below 20% health, stay near the abyssal pathfinder and outrun the tornado. Fill up on health and prayer first.",
  ] },
  { name: "The Mimic", targets: [["The Mimic", 8633, ""]], steps: [
    "Pray Protect from Melee and fight up close.",
    "Move when it throws candy. Ignore the ones that come alive.",
    "Step out if it lands on you, because the damage grows each tick.",
  ] },
  { name: "The Nightmare", targets: [["The Nightmare", 9425, ""]], steps: [
    "Use a crush weapon, and match each attack with prayer. The wrong one hurts more.",
    "Break her shield, then charge all four totems. Magic charges them twice as fast.",
    "Move off the black portals. Go to the white-flower quarter when flowers appear.",
    "Curse shuffles your prayers, so use the one to the left of the one you need.",
    "Kill husks and sleepwalkers straight away.",
  ] },
  { name: "The Whisperer", targets: [["The Whisperer", 12204, "Post-quest"], ["Awakened", 12204, "Awakened"]], steps: [
    "Use Magic and stay out of melee range. Pray against each projectile.",
    "Step out of the tentacle lines, which are X or + shaped.",
    "Use the blackstone fragment for specials: step on light green seeds, clear the souls, or find a strong pillar to hide behind.",
    "Watch your sanity. Leave the Shadow Realm as soon as you're done.",
    "Fill up on health and prayer before her last phase, when she attacks much faster.",
  ] },
  { name: "Theatre of Blood", kind: "melee", targets: [["Maiden", 8360, "Normal"], ["Bloat", 8359, "Normal"], ["Nylocas", 8354, "Normal"], ["Sotetseg", 8387, "Normal"], ["Xarpus", 8340, "Normal mode"], ["Verzik P1", 8369, "Normal mode, Phase 1"], ["Verzik P2", 8372, "Normal mode, Phase 2"], ["Verzik P3", 8374, "Normal mode, Phase 3"]], steps: [
    "Maiden: drain Defence, pray Magic, and freeze the crabs before they reach her.",
    "Bloat: stay out of his sight by running around, and attack while he's asleep.",
    "Nylocas: match your style to each colour, and protect the pillars.",
    "Sotetseg: pray Magic, flick Missiles for the red ball, share the big ball, and follow the maze path.",
    "Xarpus: keep off the acid. Don't attack when he's facing you in the last part.",
    "Verzik: use Dawnbringer behind pillars, dodge the bombs, then rotate prayers and share the green ball.",
  ] },
  { name: "Thermonuclear smoke devil", taskOnly: true, targets: [["Thermonuclear smoke devil", 499, ""]], steps: [
    "Wear a slayer helmet or face mask, or the smoke will hurt you badly.",
    "Its attack ignores prayer, so just use your damage prayer and heal often.",
    "It attacks very quickly but hits low. Go home to refill between kills.",
  ] },
  { name: "Tombs of Amascut", pouch: ["Thrall", "Death Charge"], boost: "SMELLING_SALTS", targets: [["Akkha", 11789, ""], ["Ba-Ba", 11778, ""], ["Kephri", 11719, "Shielded"], ["Zebak", 11730, "Normal"], ["Elidinis' Warden P3", 11761, "Damaged"], ["Tumeken's Warden P3", 11762, "Damaged"]], steps: [
    "Akkha: match his style with prayer, kill the shadows, and dodge the glowing quarters.",
    "Ba-Ba: pray Melee, dodge the rocks, and climb past the boulders. Drain her Defence.",
    "Kephri: break the shield, kill the swarms before they heal it, and move off the fire.",
    "Zebak: pray against each projectile, clean the poison with jugs, and hide behind a boulder for the wave.",
    "Wardens: charge the obelisk, hit the core when it drops, then dodge the floor slams until it dies.",
  ] },
  { name: "Tormented Demon", targets: [["Tormented Demon", 13599, "1"]], steps: [
    "Bring two styles. It changes its protection prayer every 150 damage, so swap when it does.",
    "Match its attack with prayer. It can change style after each swap.",
    "Move when fire bombs fall, or take over 40.",
    "Its shield drops for a moment after a swap. Hit it then with a slow, heavy weapon for bonus damage.",
  ] },
  { name: "TzHaar Fight Cave", pouch: ["Thrall"], targets: [["TzTok-Jad", 3127, ""]], steps: [
    "Use Ranged, and pray Missiles or Melee against the biggest monster each wave.",
    "Use the rocks to trap melee monsters, and kill the bats quickly as they drain prayer.",
    "Pray Magic when a Ket-Zek is out. It hits up to 49.",
    "Jad: pray Missiles when he slams his feet, and Magic when he rears up.",
    "At half health, tag all four healers so they leave him.",
  ] },
  { name: "Vardorvis", targets: [["Vardorvis", 12223, "Post-quest"], ["Awakened", 12223, "Awakened"]], steps: [
    "Use a slash weapon with Protect from Melee. His Defence drops as he loses health.",
    "Dodge the axes by moving two tiles diagonally.",
    "When a head appears, flick to Protect from Missiles, then back to Melee.",
    "Move off cracks in the ground. Click the red spores quickly when they fill the screen.",
    "Below a third of his health the axes come faster, so dodge first and attack second.",
  ] },
  { name: "Venenatis", wild: true, targets: [["Venenatis", 6610, ""]], steps: [
    "Multi-combat Wilderness, so only bring what you can afford to lose.",
    "Stay at range. She uses eight Ranged attacks, then eight Magic, and repeats. Swap prayer to match.",
    "Kill the spiderlings quickly. While they live, she hits through prayer.",
    "Run out of the webs, which drain prayer and run energy.",
  ] },
  { name: "Vet'ion", wild: true, targets: [["Normal", 6611, "Normal"], ["Enraged", 6612, "Enraged"]], steps: [
    "Multi-combat Wilderness, so only bring what you can afford to lose.",
    "All his attacks hit an area you can walk out of. Stand under him to avoid the lightning.",
    "At half health in each form he summons hellhounds and can't be hurt. Pray Melee and kill them.",
    "He comes back once, orange and stronger. Keep moving when the lightning rings him.",
  ] },
  { name: "Vorkath", targets: [["Vorkath", 8059, "Post-quest"]], steps: [
    "Drink a super antifire and pray Protect from Magic, or use a dragonfire shield and pray Missiles. Bring anti-venom.",
    "Move two tiles when he lobs the high fireball. It can one-hit you.",
    "Pink fire turns your prayers off, so turn them back on.",
    "Acid phase: stop attacking and keep walking along clear tiles until it ends.",
    "Ice phase: kill the zombified spawn with Crumble Undead before it reaches you.",
  ] },
  { name: "Yama", targets: [["Phases 1 and 2", 14176, "Normal"], ["Phase 3", 14176, "Phase 3"]], steps: [
    "Best as a pair. He's a demon, so use demonbane weapons and spells.",
    "Match his Magic and Ranged attacks with prayer, and use Melee if you're beside him.",
    "Stand in the middle of the matching fire or shadow glyph to block his specials.",
    "Step through the shadow waves, which turn your prayers off.",
    "Kill the void flares before they explode and heal him. Beat the Judge between phases.",
  ] },
  { name: "Zulrah", pouch: ["Thrall"], targets: [["Green (Ranged)", 2042, "Serpentine"], ["Blue (Magic)", 2044, "Tanzanite"], ["Red (Melee)", 2043, "Magma"]], steps: [
    "Use Magic on green and red, and Ranged on blue.",
    "Pray Missiles for green and Magic for blue. For red, don't pray: move away before the tail lands.",
    "She follows one of four rotations. Learn the first few steps, and stand on the safe tiles.",
    "In the last ranged and magic phase, swap prayer after every attack.",
    "Bring anti-venom, and keep praying after she dies until her last shots land.",
  ] },
];

// Fights that need more than one style, so the gear is planned as one trip with switches. Each part has the
// monster to work out DPS against, and the styles that work on it (any, if left out). nth picks your best or
// second best style, for bosses that protect against the one you're using.
const FIGHTS = {
  "Chambers of Xeric": [
    { name: "Olm's mage claw", target: [7550, "Right claw (Normal)"], kinds: ["magic"] },
    { name: "Olm's melee claw", target: [7552, "Left claw (Normal)"], kinds: ["melee"] },
    { name: "Olm's head", target: [7551, "Head (Normal)"], kinds: ["ranged", "magic"] },
    { name: "Tekton", target: [7540, "Normal"], kinds: ["melee"] },
  ],
  "Tombs of Amascut": [
    { name: "Akkha", target: [11789, ""], nth: 0 },
    { name: "Akkha, when he protects against that", target: [11789, ""], nth: 1 },
    { name: "Ba-Ba", target: [11778, ""] },
    { name: "Kephri", target: [11719, "Shielded"] },
    { name: "Zebak", target: [11730, "Normal"], kinds: ["ranged", "magic"] },
    { name: "Elidinis' Warden", target: [11761, "Damaged"], kinds: ["ranged", "magic"] },
    { name: "Tumeken's Warden", target: [11762, "Damaged"], kinds: ["ranged", "magic"] },
  ],
  "Theatre of Blood": [
    { name: "Maiden", target: [8360, "Normal"] },
    { name: "Bloat", target: [8359, "Normal"] },
    { name: "Nylocas (grey)", target: [8354, "Normal"], kinds: ["melee"] },
    { name: "Nylocas (green)", target: [8354, "Normal"], kinds: ["ranged"] },
    { name: "Nylocas (blue)", target: [8354, "Normal"], kinds: ["magic"] },
    { name: "Sotetseg", target: [8387, "Normal"] },
    { name: "Xarpus", target: [8340, "Normal mode"] },
    { name: "Verzik P2", target: [8372, "Normal mode, Phase 2"] },
    { name: "Verzik P3", target: [8374, "Normal mode, Phase 3"] },
  ],
  "Dagannoth Kings": [
    { name: "Rex", target: [2267, ""], kinds: ["magic"] },
    { name: "Prime", target: [2266, ""], kinds: ["ranged"] },
    { name: "Supreme", target: [2265, ""], kinds: ["melee"] },
  ],
  "Zulrah": [
    { name: "Green", target: [2042, "Serpentine"], kinds: ["ranged", "magic"] },
    { name: "Blue", target: [2044, "Tanzanite"], kinds: ["ranged", "magic"] },
    { name: "Red", target: [2043, "Magma"], kinds: ["ranged", "magic"] },
  ],
  "Kalphite Queen": [
    { name: "Crawling", target: [963, "Crawling"], kinds: ["melee"] },
    { name: "Airborne", target: [965, "Airborne"], kinds: ["ranged", "magic"] },
  ],
  "Grotesque Guardians": [
    { name: "Dawn", target: [7852, ""], kinds: ["ranged", "magic"] },
    { name: "Dusk", target: [7887, "Second form"], kinds: ["melee"] },
  ],
  "Phantom Muspah": [
    { name: "Ranged form", target: [12077, "Ranged"], kinds: ["ranged", "magic"] },
    { name: "Melee form", target: [12078, "Melee"], kinds: ["ranged", "magic"] },
    { name: "Shielded", target: [12079, "Shielded"], kinds: ["ranged", "magic"] },
  ],
  "Demonic gorilla": [
    { name: "Main style", target: [7144, "1"], nth: 0 },
    { name: "When it protects against that", target: [7144, "1"], nth: 1 },
  ],
  "Tormented Demon": [
    { name: "Main style", target: [13599, "1"], nth: 0 },
    { name: "When it protects against that", target: [13599, "1"], nth: 1 },
  ],
  "Moons of Peril": [
    { name: "Blood Moon", target: [13011, ""], kinds: ["melee"] },
    { name: "Blue Moon", target: [13013, ""], kinds: ["melee"] },
    { name: "Eclipse Moon", target: [13012, "Regular"], kinds: ["melee"] },
  ],
  "Barrows": [
    { name: "Dharok", target: [1673, ""] },
    { name: "Guthan", target: [1674, ""] },
    { name: "Torag", target: [1676, ""] },
    { name: "Verac", target: [1677, ""] },
    { name: "Ahrim", target: [1672, ""] },
    { name: "Karil", target: [1675, ""] },
  ],
  "Maggot King": [
    { name: "Far", target: [15742, "Far"], kinds: ["ranged", "magic"] },
    { name: "Nearby", target: [15742, "Nearby"] },
    { name: "Roaring", target: [15742, "Roaring"] },
  ],
};

// Things that do the same job, best first. "(4)" and other doses are added when looking in your bank.
const SWAPS = {
  food: ["Anglerfish", "Dark crab", "Cooked moonlight antelope", "Manta ray", "Tuna potato", "Sea turtle", "Shark", "Cooked sunlight antelope", "Monkfish"],
  quickFood: ["Cooked karambwan"],
  brew: ["Saradomin brew"],
  restore: ["Prayer potion", "Super restore"],
  melee: ["Divine super combat potion", "Super combat potion"],
  ranged: ["Divine bastion potion", "Divine ranging potion", "Bastion potion", "Ranging potion"],
  magic: ["Saturated heart", "Imbued heart", "Divine battlemage potion", "Divine magic potion", "Battlemage potion", "Magic potion"],
  antifire: ["Extended super antifire", "Super antifire potion", "Extended antifire", "Antifire potion"],
  antidote: ["Extended anti-venom+", "Anti-venom+", "Anti-venom", "Antidote++", "Antidote+", "Superantipoison", "Antipoison"],
  pouch: ["Divine rune pouch", "Rune pouch"],
  home: ["Teleport to house"],
  energy: ["Stamina potion", "Super energy"],
};

if (typeof module !== "undefined") module.exports = { BOSSES, SWAPS }; // for tools/update-boss-gear.js
