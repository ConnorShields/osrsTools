package com.osrstools;

import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Builds the link that gives the website your bank.
 */
class BankLink
{
	private BankLink()
	{
	}

	/**
	 * @param website the address from the settings, with or without https:// or a page on the end
	 * @param itemsJson the items, as [[id, quantity, name], ...]
	 * @return the full link, or null if the address isn't usable
	 */
	static String build(String website, String itemsJson)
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
			return uri.getScheme() + "://" + uri.getAuthority() + "/bank#bank="
				+ URLEncoder.encode(itemsJson, StandardCharsets.UTF_8);
		}
		catch (URISyntaxException e)
		{
			return null;
		}
	}
}
