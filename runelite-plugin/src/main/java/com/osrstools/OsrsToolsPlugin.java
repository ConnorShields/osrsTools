package com.osrstools;

import com.google.gson.Gson;
import com.google.inject.Provides;
import java.io.IOException;
import javax.inject.Inject;
import javax.swing.SwingUtilities;
import lombok.extern.slf4j.Slf4j;
import net.runelite.api.Client;
import net.runelite.api.GameState;
import net.runelite.api.Item;
import net.runelite.api.ItemContainer;
import net.runelite.api.events.GameStateChanged;
import net.runelite.api.events.ItemContainerChanged;
import net.runelite.api.gameval.InventoryID;
import net.runelite.client.callback.ClientThread;
import net.runelite.client.config.ConfigManager;
import net.runelite.client.eventbus.Subscribe;
import net.runelite.client.game.ItemManager;
import net.runelite.client.plugins.Plugin;
import net.runelite.client.plugins.PluginDescriptor;
import net.runelite.client.ui.ClientToolbar;
import net.runelite.client.ui.NavigationButton;
import net.runelite.client.util.ImageUtil;
import net.runelite.client.util.LinkBrowser;

@Slf4j
@PluginDescriptor(
	name = "OSRS Tools",
	description = "Sends your bank to your OSRS Tools website",
	tags = {"bank", "export", "gear", "prayer"}
)
public class OsrsToolsPlugin extends Plugin
{
	private static final String OPEN_BANK = "Open your bank so it can be read.";
	private static final String READY = "Bank read. Press the button to send it.";

	@Inject
	private Client client;

	@Inject
	private ClientThread clientThread;

	@Inject
	private ClientToolbar clientToolbar;

	@Inject
	private ItemManager itemManager;

	@Inject
	private Gson gson;

	@Inject
	private OsrsToolsConfig config;

	private OsrsToolsPanel panel;
	private NavigationButton button;

	// The bank as last seen, or null until it is opened. Only used on the game thread.
	private Item[] bank;

	@Provides
	OsrsToolsConfig provideConfig(ConfigManager configManager)
	{
		return configManager.getConfig(OsrsToolsConfig.class);
	}

	@Override
	protected void startUp()
	{
		panel = new OsrsToolsPanel(() -> clientThread.invokeLater(this::send));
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
		clientThread.invokeLater(() ->
		{
			bank = null;
		});
	}

	@Subscribe
	public void onItemContainerChanged(ItemContainerChanged event)
	{
		if (event.getContainerId() == InventoryID.BANK)
		{
			bank = event.getItemContainer().getItems();
			showStatus(READY);
		}
	}

	@Subscribe
	public void onGameStateChanged(GameStateChanged event)
	{
		// The next login might be a different account
		if (event.getGameState() == GameState.LOGIN_SCREEN)
		{
			bank = null;
			showStatus(OPEN_BANK);
		}
	}

	private void send()
	{
		if (bank == null)
		{
			showStatus(OPEN_BANK);
			return;
		}

		OwnedItems owned = new OwnedItems(itemManager::canonicalize);
		owned.add(bank);
		for (int container : new int[]{InventoryID.WORN, InventoryID.INV})
		{
			ItemContainer items = client.getItemContainer(container);
			if (items != null)
			{
				owned.add(items.getItems());
			}
		}

		String json = gson.toJson(owned.list(id -> itemManager.getItemComposition(id).getName()));
		String link = BankLink.build(config.website(), json);
		if (link == null)
		{
			showStatus("Set your website address in this plugin's settings first.");
			return;
		}

		try
		{
			LinkBrowser.browse(Handoff.start(link));
			showStatus("Sent. Your site should open in your browser.");
		}
		catch (IOException e)
		{
			log.warn("Could not start the handoff", e);
			showStatus("Something went wrong. Try again.");
		}
	}

	private void showStatus(String text)
	{
		OsrsToolsPanel target = panel;
		SwingUtilities.invokeLater(() -> target.setStatus(text));
	}
}
