# OSRS Tools RuneLite plugin

Adds a side panel with a **Send to website** button. It opens the site's Prayer page with your banked bones, blessed bone shards and sunfire splinters filled in. No other bank items are sent.

## Running it

You need Java 11 or newer, and Windows as set up here.

1. In this folder, run `.\gradlew run`. In IntelliJ you can open this folder as a project and run the `run` Gradle task instead. This starts RuneLite with the plugin loaded.
2. To log in with a Jagex account, press the Jagex button on the RuneLite sidebar, then **Add Jagex Account**. Choose your character and press **Play Now**. See [RuneLite's guide](https://github.com/runelite/runelite/wiki/Using-Jagex-Accounts).
3. Open the **OSRS Tools** plugin's settings and enter your website address, such as `https://my-tools.vercel.app`.

## Using it

1. Open your bank. The plugin only sees what is in your bank after you open it.
2. Click the bone icon on the sidebar, then **Send to website**.

Each send replaces every quantity in the calculator, including setting items you don't have to 0. Only your bank is counted, not your inventory. Blessed versions of bones are counted with the plain ones.

## Changing it

The items are at the top of `PrayerLink.java`. Their names must match the ids in the website's `prayer.js`. Run the tests with `.\gradlew test`.

On macOS or Linux, delete the two certificate lines in `gradle.properties`, which only work on Windows.
