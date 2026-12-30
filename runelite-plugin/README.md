# OSRS Tools RuneLite plugin

Adds a side panel with a **Send to website** button. It sends your bank, along with what you're wearing and carrying, to your OSRS Tools site.

## Running it

You need Java 11 or newer, and Windows as set up here.

1. Double-click `start-runelite.bat`. This starts RuneLite with the plugin loaded. The first run takes longer while it downloads RuneLite.
2. To log in with a Jagex account, press the Jagex button on the RuneLite sidebar, then **Add Jagex Account**. Choose your character and press **Play Now**. See [RuneLite's guide](https://github.com/runelite/runelite/wiki/Using-Jagex-Accounts).
3. Open the **OSRS Tools** plugin's settings and enter your website address, such as `https://my-tools.vercel.app`.

You don't need the Jagex Launcher. RuneLite won't load this plugin when the launcher starts it, because it only allows plugins from the Plugin Hub there.

## Using it

1. Open your bank. The plugin only sees what is in your bank after you open it.
2. Click the bone icon on the sidebar, then **Send to website**.

Each send replaces the last one.

## How it works

A whole bank is too long for a link Windows will open. The plugin opens a short link to your own computer instead, which redirects your browser to the site once and then stops working. The bank is in the part of the link after `#`, which browsers don't send to the website's server.

Run the tests with `.\gradlew test`. On macOS or Linux, delete the two certificate settings in `gradle.properties`, which only work on Windows.
