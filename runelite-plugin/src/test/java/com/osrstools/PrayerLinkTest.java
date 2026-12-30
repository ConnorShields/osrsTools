package com.osrstools;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import java.util.Map;
import org.junit.Test;

public class PrayerLinkTest
{
	@Test
	public void countsTheCalculatorItems()
	{
		Map<Integer, Integer> bank = Map.of(
			29381, 4251, 29378, 464, 28899, 600, 22780, 1162, 6812, 462,
			536, 2000, 29356, 102, // plain and blessed dragon bones
			22783, 135, 28924, 606, 995, 1000000);
		assertEquals(
			"shards=4251&sun-kissed=464&wyrmling=600&wyrm=1162&wyvern=462&dragon=2102&drake=135&hydra=0&splinters=606",
			PrayerLink.quantities(id -> bank.getOrDefault(id, 0)));
	}

	@Test
	public void acceptsAddressesHoweverTheyArePasted()
	{
		String expected = "https://my-tools.vercel.app/prayer#dragon=1";
		assertEquals(expected, PrayerLink.build("https://my-tools.vercel.app", "dragon=1"));
		assertEquals(expected, PrayerLink.build(" my-tools.vercel.app/ ", "dragon=1"));
		assertEquals(expected, PrayerLink.build("https://my-tools.vercel.app/cerberus", "dragon=1"));
		assertEquals("http://localhost:8124/prayer#dragon=1", PrayerLink.build("http://localhost:8124", "dragon=1"));
	}

	@Test
	public void rejectsUnusableAddresses()
	{
		assertNull(PrayerLink.build("", "dragon=1"));
		assertNull(PrayerLink.build("not a website", "dragon=1"));
		assertNull(PrayerLink.build("file:///C:/prayer.html", "dragon=1"));
	}
}
