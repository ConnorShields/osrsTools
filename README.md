# Cerberus Ghostless Timer

A 56 second timer for killing [Cerberus](https://oldschool.runescape.wiki/w/Cerberus) in Old School RuneScape without dealing with her ghosts.

## Why 56 seconds?

Cerberus can summon ghosts on every 7th attack, but only when she is under 400 HP. If you keep her above 400 until her 14th attack, about 56 seconds in, no ghosts can appear until attack 28. That gives you time to finish the kill.

## Using it

1. Click anywhere outside the guide as the fight starts.
2. Get Cerberus to just above 400 HP, then stop attacking.
3. The timer turns red around the second combo attack (magic, ranged, melee), so you can switch prayers. A voice says "combo" as it turns red, about a second before the attack.
4. It beeps and says "five" at 5 seconds.
5. It beeps again, higher and longer, and says "zero" at 0. Resume attacking. The timer resets to 56 and waits for your next click.

Clicking the main screen while it is running or paused restarts it from 56.

The small buttons are separate from the main screen. **Pause** holds the countdown (press **Resume** to carry on), and **Reset** puts it back to 56 without starting it.

Drag the timer to move it, or drag its bottom-right corner to resize it. The Pause/Reset buttons, the tick boxes, the guide button and the hint text can each be dragged too. Your browser remembers the layout. Press **Show guide** for the method and gear.

The **Voice** tick boxes next to those buttons turn each line (Combo, 5, 0) on or off. The beeps always play. The voice is your browser's built-in text to speech, so how it sounds depends on your browser and computer.

## Picture in picture

Press **Picture in picture** to show just the timer in a small window outside the browser that stays on top of other windows, including the game. Click it to start or restart. This needs Chrome or Edge on a computer. The browser only allows one picture-in-picture window at a time, so opening it closes a picture-in-picture video. Keep the timer page open in its tab.

## Using a keyboard or macro pad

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

## Adjusting the timing

The wiki gives 56 seconds as an approximate figure, so the combo time is an estimate too. It is worked back from attack 14 landing at 0, using 3.6 seconds between attacks and 2.4 extra seconds per combo:

| Combo | Estimated start | Timer is red |
| --- | --- | --- |
| Attack 11 | 13.2s left | 14.5 to 10 |

There is no cue for the opening combo on attack 1. If the timing doesn't line up in game, change `COMBOS` at the top of `script.js`. `DURATION` and `WARNING_AT` are there too.

## Running it

It is plain HTML, CSS and JavaScript with no build step. Open `index.html` in a browser.

To host it on Vercel, import this repo, choose **Other** as the framework preset, and leave the build settings empty.

## Credits

The guide is adapted from [Cerberus/Strategies](https://oldschool.runescape.wiki/w/Cerberus/Strategies) on the OSRS Wiki, licensed under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Old School RuneScape is a trademark of Jagex. This is an unofficial fan project.
