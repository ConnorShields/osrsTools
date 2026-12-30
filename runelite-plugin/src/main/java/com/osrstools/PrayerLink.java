package com.osrstools;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.IntUnaryOperator;
import java.util.stream.Collectors;
import net.runelite.api.gameval.ItemID;

/**
 * Builds the link that fills in the website's Prayer calculator.
 */
class PrayerLink
{
	// Names must match the ids in the website's prayer.js.
	// Blessed bones are counted with the plain ones, as they give the same shards.
	private static final Map<String, int[]> ITEMS = new LinkedHashMap<>();

	static
	{
		ITEMS.put("shards", new int[]{ItemID.BLESSED_BONE_SHARD});
		ITEMS.put("sun-kissed", new int[]{ItemID.SUN_KISSED_BONE});
		ITEMS.put("wyrmling", new int[]{ItemID.BABYWYRM_BONES, ItemID.BLESSED_BABYWYRM_BONES});
		ITEMS.put("wyrm", new int[]{ItemID.WYRM_BONES, ItemID.BLESSED_WYRM_BONES});
		ITEMS.put("wyvern", new int[]{ItemID.WYVERN_BONES, ItemID.BLESSED_WYVERN_BONES});
		ITEMS.put("dragon", new int[]{ItemID.DRAGON_BONES, ItemID.BLESSED_DRAGON_BONES});
		ITEMS.put("drake", new int[]{ItemID.DRAKE_BONES, ItemID.BLESSED_DRAKE_BONES});
		ITEMS.put("hydra", new int[]{ItemID.HYDRA_BONES, ItemID.BLESSED_HYDRA_BONES});
		ITEMS.put("splinters", new int[]{ItemID.SUNFIRESPLINTER});
	}

	private PrayerLink()
	{
	}

	/**
	 * @param countItem gives the banked quantity of an item id
	 * @return the banked quantities, such as dragon=2102&amp;hydra=402
	 */
	static String quantities(IntUnaryOperator countItem)
	{
		return ITEMS.entrySet().stream()
			.map(item ->
			{
				long total = 0;
				for (int id : item.getValue())
				{
					total += countItem.applyAsInt(id);
				}
				return item.getKey() + "=" + total;
			})
			.collect(Collectors.joining("&"));
	}

	/**
	 * @param website the address from the settings, with or without https:// or a page on the end
	 * @return the full link, or null if the address isn't usable
	 */
	static String build(String website, String quantities)
	{
		String address = website.trim();
		if (!address.contains("://"))
		{
			address = "https://" + address;
		}

		try
		{
			URI uri = new URI(address);
			boolean web = "https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme());
			if (!web || uri.getHost() == null)
			{
				return null;
			}
			// The part after # stays in the browser and is never sent to the website's server
			return uri.getScheme() + "://" + uri.getAuthority() + "/prayer#" + quantities;
		}
		catch (URISyntaxException e)
		{
			return null;
		}
	}
}
