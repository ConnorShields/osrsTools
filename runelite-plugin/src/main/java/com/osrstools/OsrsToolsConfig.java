package com.osrstools;

import net.runelite.client.config.Config;
import net.runelite.client.config.ConfigGroup;
import net.runelite.client.config.ConfigItem;

@ConfigGroup("osrstools")
public interface OsrsToolsConfig extends Config
{
	@ConfigItem(
		keyName = "website",
		name = "Website address",
		description = "Your OSRS Tools site, such as https://my-tools.vercel.app"
	)
	default String website()
	{
		return "";
	}
}
