package com.osrstools;

import com.google.inject.Provides;
import javax.inject.Inject;
import javax.swing.SwingUtilities;
import net.runelite.api.GameState;
import net.runelite.api.events.GameStateChanged;
import net.runelite.api.events.ItemContainerChanged;
import net.runelite.api.gameval.InventoryID;
import net.runelite.client.config.ConfigManager;
import net.runelite.client.eventbus.Subscribe;
import net.runelite.client.plugins.Plugin;
import net.runelite.client.plugins.PluginDescriptor;
import net.runelite.client.ui.ClientToolbar;
import net.runelite.client.ui.NavigationButton;
import net.runelite.client.util.ImageUtil;
import net.runelite.client.util.LinkBrowser;

@PluginDescriptor(
	name = "OSRS Tools",
	description = "Sends your banked bones, shards and sunfire splinters to your OSRS Tools website",
	tags = {"prayer", "bank", "bones", "shards"}
)
public class OsrsToolsPlugin extends Plugin
{
	private static final String OPEN_BANK = "Open your bank so your bones can be counted.";
	private static final String READY = "Bank read. Press the button to open your Prayer page.";

	@Inject
	private ClientToolbar clientToolbar;

	@Inject
	private OsrsToolsConfig config;

	private OsrsToolsPanel panel;
	private NavigationButton button;

	// Written on the game thread and read when the button is pressed. Null until the bank is opened.
	private volatile String quantities;

	@Provides
	OsrsToolsConfig provideConfig(ConfigManager configManager)
	{
		return configManager.getConfig(OsrsToolsConfig.class);
	}

	@Override
	protected void startUp()
	{
		panel = new OsrsToolsPanel(this::send);
		panel.setStatus(OPEN_BANK);
		button = NavigationButton.builder()
			.tooltip("OSRS Tools")
			.icon(ImageUtil.loadImageResource(getClass(), "icon.png"))
			.priority(10)
			.panel(panel)
			.build();
		clientToolbar.addNavigation(button);
	}

	@Override
	protected void shutDown()
	{
		clientToolbar.removeNavigation(button);
		quantities = null;
	}

	@Subscribe
	public void onItemContainerChanged(ItemContainerChanged event)
	{
		if (event.getContainerId() == InventoryID.BANK)
		{
			quantities = PrayerLink.quantities(event.getItemContainer()::count);
			showStatus(READY);
		}
	}

	@Subscribe
	public void onGameStateChanged(GameStateChanged event)
	{
		// The next login might be a different account
		if (event.getGameState() == GameState.LOGIN_SCREEN)
		{
			quantities = null;
			showStatus(OPEN_BANK);
		}
	}

	private void send()
	{
		String banked = quantities;
		if (banked == null)
		{
			panel.setStatus(OPEN_BANK);
			return;
		}

		String link = PrayerLink.build(config.website(), banked);
		if (link == null)
		{
			panel.setStatus("Set your website address in this plugin's settings first.");
			return;
		}

		LinkBrowser.browse(link);
		panel.setStatus("Sent. Your Prayer page should open in your browser.");
	}

	private void showStatus(String text)
	{
		OsrsToolsPanel target = panel;
		SwingUtilities.invokeLater(() -> target.setStatus(text));
	}
}
