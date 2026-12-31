# OSRS Tools

My Old School RuneScape tools and notes, so I don't forget things.

| Page | What it does |
| --- | --- |
| [Cerberus](#cerberus) | 56 second timer for killing Cerberus without ghosts, with a method and gear guide |
| [Bosses](#bosses) | Strategy, gear, inventory and DPS for each boss, from what you own |
| [Prayer](#prayer) | Bone shard calculator and Ironman Prayer training guide |
| [Diaries](#diaries) | What you still need for each Achievement Diary |
| [Bank](#bank) | Your bank from RuneLite, which the other pages use |
| [Bank junk](#bank-junk) | What you can throw away and easily get back |

## Cerberus

A 56 second timer for killing [Cerberus](https://oldschool.runescape.wiki/w/Cerberus) in Old School RuneScape without dealing with her ghosts.

### Why 56 seconds?

Cerberus can summon ghosts on every 7th attack, but only when she is under 400 HP. If you keep her above 400 until her 14th attack, about 56 seconds in, no ghosts can appear until attack 28. That gives you time to finish the kill.

### Using it

1. Click anywhere outside the guide as the fight starts.
2. Get Cerberus to just above 400 HP, then stop attacking.
3. The timer turns red around the second combo attack (magic, ranged, melee), so you can switch prayers. A voice says "combo" as it turns red, about a second before the attack.
4. It beeps and says "five" at 5 seconds.
5. It beeps again, higher and longer, and says "zero" at 0. Resume attacking. The timer resets to 56 and waits for your next click.

Clicking the main screen while it is running or paused restarts it from 56.

The small buttons are separate from the main screen. **Pause** holds the countdown (press **Resume** to carry on), and **Reset** puts it back to 56 without starting it.

Drag the timer to move it, or drag its bottom-right corner to resize it. The Pause/Reset buttons, the tick boxes, the guide button and the hint text can each be dragged too. Your browser remembers the layout. Press **Show guide** for the method and gear. Once [your bank](#bank) is connected, it also shows the best gear you own and a full inventory, as pictures.

The **Voice** tick boxes next to those buttons turn each line (Combo, 5, 0) on or off. The beeps always play. The voice is your browser's built-in text to speech, so how it sounds depends on your browser and computer.

### Picture in picture

Press **Picture in picture** to show just the timer in a small window outside the browser that stays on top of other windows, including the game. Click it to start or restart. This needs Chrome or Edge on a computer. The browser only allows one picture-in-picture window at a time, so opening it closes a picture-in-picture video. Keep the timer page open in its tab.

### Using a keyboard or macro pad

You can control the timer while the game has focus by using media keys:

| Key | Action |
| --- | --- |
| Play/pause or next track | Start, or restart from 56 |
| Stop or previous track | Reset |

To pause, use the button on the page.

1. Tick **Media keys** at the top of the page.
2. In your keyboard's software (Wootility for a Wooting), bind those media keys to the keys you want.
3. After each page load, click the page once. Browsers don't allow a page to play media before that.

While it is ticked, the timer keeps taking these keys back from other players in the same browser, such as YouTube, so they won't control your videos. Untick it to give them back. This is built for Chrome and Edge on Windows.

### Adjusting the timing

The wiki gives 56 seconds as an approximate figure, so the combo time is an estimate too. It is worked back from attack 14 landing at 0, using 3.6 seconds between attacks and 2.4 extra seconds per combo:

| Combo | Estimated start | Timer is red |
| --- | --- | --- |
| Attack 11 | 13.2s left | 14.5 to 10 |

There is no cue for the opening combo on attack 1. If the timing doesn't line up in game, change `COMBOS` at the top of `cerberus.js`. `DURATION` and `WARNING_AT` are there too.

## Bosses

Search for a boss or pick one from the list. You get a short strategy, then your best gear and a full inventory for each setup, ranked by DPS.

- Gear is the highest DPS you own from the wiki's recommendations. Without a bank connected, it shows the wiki's top picks at level 99.
- The best setup comes with a second one using your next best weapon, with the DPS difference and any other gear to swap. It considers every weapon the wiki recommends for that style at any boss.
- Fights that need several styles, such as the Great Olm, are planned as one trip: a set to start in, the switches that add the most DPS across the fight, and one inventory that holds them. You choose how many switches to bring. The parts of each fight are `FIGHTS` in `boss-list.js`.
- Inventories follow the wiki's, but food is always the best you own.
- If you own nothing on a boss's list for a slot, it uses items recommended at other bosses.
- If your bank has no dragon, rune, adamant or mithril darts, but has the other three, the missing ones are taken to be in your blowpipe. If more than one is missing, it can't tell.
- Each rune pouch says which runes go in it, which spells they're for and which spellbook to be on. The wiki lists the runes, and the spells are worked out from them. Spell costs are in `runes.js`.
- Wherever a blowpipe is an option, it says which darts to use and lists the DPS of each kind. If a Bow of Faerdhinen beats some of them, it gets its own "(no darts)" setup.
- Pick the form you're fighting, and whether you're on a Slayer task, to update the numbers.
- DPS comes from the [OSRS Wiki's calculator](https://github.com/weirdgloop/osrs-dps-calc), running in your browser. It assumes full Defence, one player and no special attacks or thralls.

Strategies are in `boss-list.js`. To refresh the rest:

- `node tools/update-boss-gear.js` gets gear and inventories from the wiki, and saves new item pictures.
- `tools/build-dps.js` rebuilds the calculator after a game update. The steps are at the top of the file.

The calculator in `dps/` and its source in `tools/dps/` are licensed under GPL-3.0.

## Prayer

Type in the bones, shards and sunfire splinters you have banked. The calculator shows the wine and splinters you need, the Prayer XP you'll get and the level you'll reach, and compares that with using the same bones elsewhere. Your numbers are saved in your browser.

Once [your bank](#bank) is connected, the quantities fill in by themselves. Anything you type is kept until the amount you own changes, or press **Use my bank's numbers** to go back. RuneLite shares your Prayer level but not your XP, so type your XP for an exact level.

## Diaries

Shows which tiers you have finished, and the levels and quests you're missing for the rest. RuneLite only shares finished tiers, so tick single tasks off yourself. Ticks are saved in your browser.

## Bank

Reads your bank, worn gear, inventory, levels, quests and diaries from RuneLite, using the [Bank Bridge](https://github.com/theshane0314/bank-bridge-plugin) plugin from the Plugin Hub. It works however you start RuneLite, including the Jagex Launcher.

1. Install **Bank Bridge** from RuneLite's Plugin Hub.
2. In its settings, add your site's address without `https://`, such as `my-tools.vercel.app`, to **Extra allowed sites**. The Bank page shows what to type.
3. On the Bank page, press **Connect to RuneLite**. If the browser asks to let the site reach your own computer, allow it.
4. Open your bank in game.

After that, every page connects by itself while RuneLite is running. The bank updates when you open it or change what's in it.

The browser must be on the same computer as RuneLite. Nothing is uploaded: the bank is saved in your browser, so the last one read stays available when RuneLite is closed.

If something shows as "Unknown item", run `node tools/update-item-names.js` to refresh `item-names.json`, then commit it.

### Using the bank on a page

Load `bank.js` before the page's own script:

- `Bank.count("Dragon bones")` gives how many you own.
- `Bank.items()` lists everything as `{ id, quantity, name }`.
- `Bank.levels()`, `Bank.quest("Lost City")` and `Bank.diaries()` give your progress, or `null` if it isn't known yet.
- `Bank.onChange(callback)` runs when what you own changes.

### Adding gear for another boss

1. Copy `cerberus-gear.js` and change the lists. Put the best items first.
2. On the boss's page, add an element for it to fill, then load `bank.js`, `gear.js` and your new file, in that order.
3. Add the new file to `LISTS` in `tools/update-icons.js`, then run `node tools/update-icons.js` to save its item pictures.

## Bank junk

Lists items in your bank with no real use left, based on the quests you have finished, and how to get each one back. Press **Keep** to stop an item being suggested.

- The main list is hand-picked, in `junk-list.js`.
- "Quest leftovers to check" is picked automatically from the wiki, so read the item's page first.
- "Could go in your house" lists what a costume room can store.

`node tools/update-wiki-data.js` refreshes the diary, quest item and costume lists from the wiki.

## Adding a page

1. Copy `prayer.html` to a new file, such as `slayer.html`, and change its contents.
2. Add it to `PAGES` at the top of `menu.js`. It then appears in the menu.

`site.css` holds the styles every page shares. `index.html` sends visitors to the default page, which is Cerberus. The **☰** button minimises the menu.

## Running it

It is plain HTML, CSS and JavaScript with no build step. Open `index.html` in a browser.

To host it on Vercel, import this repo, choose **Other** as the framework preset, and leave the build settings empty. `vercel.json` gives the pages short addresses, such as `/cerberus`.

## Credits

Item names come from [Weird Gloop](https://chisel.weirdgloop.org/moid/), who host the OSRS Wiki. Item pictures come from RuneLite's item icons and belong to Jagex. The guides, diary list and junk list are adapted from the OSRS Wiki, licensed under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Old School RuneScape is a trademark of Jagex. This is an unofficial fan project.
