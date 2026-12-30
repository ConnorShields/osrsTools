// Hand-picked items for the Bank junk page, checked against the OSRS Wiki.
// quests: must all be finished before it counts as junk. ifOwn: only junk while you own this instead.
const JUNK = [
  // Monkey Madness
  { names: ["Karamjan monkey greegree", "Gorilla greegree", "Zombie monkey greegree"], quests: ["Monkey Madness I", "Monkey Madness II"], ifOwn: /^(ninja|kruk) monkey greegree/i, why: "One greegree is enough for Ape Atoll", back: "Free from Zooknock in the Tree Gnome Stronghold" },
  { names: ["M'amulet mould"], quests: ["Monkey Madness I"], why: "Only makes the m'speak amulet", back: "In the dungeon under Marim on Ape Atoll" },

  // Desert Treasure and the rings
  { names: ["Spiked boots"], quests: ["Desert Treasure I"], why: "Only for the Ice Path", back: "Dunstan in Burthorpe makes them from an iron bar and climbing boots" },
  { names: ["Ring of visibility"], quests: ["Desert Treasure I", "Desert Treasure II - The Fallen Empire"], ifOwn: "Ring of shadows", why: "Your ring of shadows replaces it", back: "Free from Rasolo, south of Baxtorian Falls" },
  { names: ["Shadow sword"], quests: ["The General's Shadow"], why: "Weak weapon. Master clues use one in a STASH unit", back: "Free from the ghost in the Goblin Cave, east of the Fishing Guild" },

  // Vampyres and Morytania
  { names: ["Vyre noble top", "Vyre noble legs", "Vyre noble shoes"], quests: ["Sins of the Father"], why: "Quest disguise", back: "Chest in the Myreque Hideout under Old Man Ral's house" },
  { names: ["Gadderhammer"], quests: ["In Aid of the Myreque"], why: "Only good against shades", back: "3,000 coins from Aurel in Burgh de Rott" },
  { names: ["Silver sickle (b)", "Enchanted emerald sickle (b)", "Emerald sickle (b)"], quests: ["Sins of the Father"], ifOwn: "Blisterwood flail", why: "Your blisterwood flail also casts Bloom", back: "Bless another silver sickle at the Nature Grotto" },
  { names: ["Wolfbane"], quests: ["Priest in Peril"], why: "Weak dagger", back: "Free from Drezel under Paterdomus" },
  { names: ["Druid pouch"], quests: ["Nature Spirit"], why: "Only for fighting ghasts", back: "Respawns in the Nature Spirit's grotto" },
  { names: ["Rat pole"], quests: ["Ratcatchers"], why: "Quest item", back: "Ask Phingspet and Grimesquit in the Varrock sewers" },

  // Elves
  { names: ["Fixed device"], quests: ["Mourning's End Part I", "Song of the Elves"], why: "Quest item", back: "Free from the chest in the Mourner Headquarters" },
  { names: ["Crystal trinket"], quests: ["Mourning's End Part II"], why: "Only opens the Temple of Light", back: "Free from the chest in Lletya" },
  { names: ["Glarial's pebble"], quests: ["Waterfall Quest", "Roving Elves"], why: "Only opens Glarial's Tomb", back: "Ask Golrie in the Tree Gnome Village dungeon" },
  { names: ["Klank's gauntlets"], quests: ["Underground Pass"], why: "Same stats as steel gauntlets", back: "Buy from Klank in the Underground Pass" },

  // While Guthix Sleeps and Varlamore
  { names: ["Dark squall hood", "Dark squall robe top", "Dark squall robe bottom"], quests: ["While Guthix Sleeps"], why: "Quest disguise", back: "Silif in the White Knights' Castle" },
  { names: ["Elite black full helm", "Elite black platebody", "Elite black platelegs"], quests: ["While Guthix Sleeps"], why: "Same stats as mithril", back: "Dropped by Elite Black Knights in the Black Knight Catacombs" },
  { names: ["Strange teleorb"], quests: ["While Guthix Sleeps"], why: "Quest item", back: "Search the desk in the Black Knight Catacombs again" },
  { names: ["Rose-tinted lens"], quests: ["The Hand in the Sand", "While Guthix Sleeps"], why: "Quest item", back: "Make one with pink dye from Betty in Port Sarim" },
  { names: ["Broav"], quests: ["While Guthix Sleeps"], why: "Quest animal", back: "Catch another in the Feldip Hills with a Mort Myre fungus" },
  { names: ["Emissary hood", "Emissary robe top", "Emissary robe bottom", "Emissary sandals"], quests: ["The Heart of Darkness"], why: "Quest disguise", back: "Chest in the Tower of Ascension" },

  // Other quests
  { names: ["Bullroarer"], quests: ["Legends' Quest"], why: "Only summons Gujuo", back: "Trade a cooked oomlie wrap to a forester by the Kharazi Jungle" },
  { names: ["Blessed gold bowl", "Gold bowl"], quests: ["Legends' Quest"], why: "Quest item", back: "Smith two gold bars, then have Gujuo bless it" },
  { names: ["Skavid map"], quests: ["Watchtower"], why: "Only for the Skavid caves", back: "Free from the city guards in Gu'Tanoth" },
  { names: ["Beacon ring"], quests: ["What Lies Below"], why: "No longer does anything", back: "Free from Zaff in Varrock" },
  { names: ["Excalibur"], quests: ["Merlin's Crystal", "Holy Grail"], why: "Weak sword", back: "Buy from the Lady of the Lake in Taverley" },
  { names: ["Bearhead"], quests: ["Mountain Daughter"], why: "Low level helmet", back: "Free from Hamal the Chieftain" },
  { names: ["Bomber cap"], quests: ["Enlightened Journey"], why: "Cosmetic", back: "Free from Auguste on Entrana" },
  { names: ["Gold helmet"], quests: ["Between a Rock..."], why: "Only for the Arzinian Mine", back: "Smith three gold bars" },
  { names: ["Fishbowl and net"], quests: ["Rum Deal"], why: "Quest item", back: "Use a big fishing net on a fishbowl" },
  { names: ["Black desert shirt", "Black desert robe"], quests: ["Shadow of the Storm"], why: "Quest clothing", back: "Dye a desert shirt or robe black" },
  { names: ["Enchanted key"], quests: ["Making History", "The Enchanted Key"], why: "All its treasure is found", back: "500 coins from the Silver Merchant in Ardougne" },
  { names: ["Karambwan vessel"], quests: ["Tai Bwo Wannai Trio"], why: "Only for catching karambwan", back: "2 coins from Tiadeche in Tai Bwo Wannai" },
  { names: ["Boots of lightness"], quests: [], ifOwn: "Graceful boots", why: "Your graceful boots do the job", back: "On the floor under the Temple of Ikov" },
  { names: ["Ammo mould"], quests: ["Dwarf Cannon"], ifOwn: "Double ammo mould", why: "Your double ammo mould replaces it", back: "Buy from Nulodion" },

  // Sailing
  { names: ["Stormy key", "Fetid key", "Serrated key"], quests: [], why: "Useless once you have opened its chest, so do that first", back: "Free from whoever runs the trial: Ralph, Gurtob or Gwyna" },
  { names: ["Barrel stand", "Ralph's fabric roll"], quests: [], why: "Useless once you have built its boat part", back: "Free from Rum-dashed Ralph in the Storm Tempor" },
  { names: ["Captured wind mote", "Gurtob's fabric roll"], quests: [], why: "Useless once you have built its boat part", back: "Free from Gurtob in Backwater" },
  { names: ["Heart of Ithell"], quests: [], why: "Useless once you have built a crystal extractor", back: "Free from Gwyna in Port Gwenith" },
  { names: ["Mayor of Catherby"], quests: ["Current Affairs"], why: "Just a fish", back: "Ask Arhein in Catherby" },

  // Everything else
  { names: ["Fancy boots", "Fighting boots", "Fancier boots"], quests: [], why: "Weak boots", back: "Free from the Stronghold of Security" },
  { names: ["Clue hunter gloves", "Clue hunter boots"], quests: [], why: "Cosmetic", back: "Dig by the oak tree north of East Ardougne" },
  { names: ["Temple key"], quests: [], why: "Only opens doors in the Forthos Dungeon", back: "Free from Brother Aimeri in the Forthos Dungeon" },
  { names: ["Strange device"], quests: [], why: "Only for hot and cold clue steps", back: "Ask Reldo (beginner clues) or Jorral (master clues) when a step needs it" },
  { names: ["Prayer book"], quests: ["The Great Brain Robbery"], why: "Only cures poison", back: "Bookcase in the Edgeville Monastery" },
  { names: ["Pet rock"], quests: ["The Fremennik Trials"], why: "Just a rock", back: "Free from Askeladden in Rellekka" },

  // No use left, but you can't simply get another
  { names: ["Plague jacket", "Plague trousers"], quests: ["Sheep Herder"], why: "Quest disguise", gone: "Can't be bought after the quest" },
  { names: ["Bloody notes", "Tree wizards' journal"], quests: [], why: "Story book. Read it once before you bin it", gone: "Random find in the Shade Catacombs" },
  { names: ["Strange hallowed tome"], quests: [], why: "Story book", gone: "Random find in the Hallowed Sepulchre, though its pages are remembered" },
];

// Quest items that stay useful after the quest, so they are never suggested
const USEFUL = [
  /amulet|necklace|talisman|medallion|camulet|pendant|charos|celestial|seed pod|ectophial|teleport/i,
  /staff|flail|keris|light$|barrelchest|anchor|wrench|gauntlets|gloves|defender|crystal saw|whistle|scroll/i,
  /^(book of|holy book|unholy book|mage's book|enchanted symbol|dwarven rock cake|dramen|lunar|v's shield|helm of neitiznot)/i,
  /greegree|rune pouch|tackle box|^spade|clue|bag$|log|spyglass|cape|torso|fossil|bowl$/i,
  /^ava's|secateurs|^crystal |arkan blade|lyre/i,
  /quest point|bottomless|bonecrusher|sack$|kit$|helmet \(i\)|slayer|charge|void|pouch$/i,
];
