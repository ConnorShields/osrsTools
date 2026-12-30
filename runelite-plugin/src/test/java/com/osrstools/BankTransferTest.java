package com.osrstools;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import com.google.gson.Gson;
import java.net.HttpURLConnection;
import java.net.URL;
import org.junit.Test;
import net.runelite.api.Item;

public class BankTransferTest
{
	@Test
	public void addsUpBankWornAndCarriedItems()
	{
		// 537 is noted dragon bones
		OwnedItems owned = new OwnedItems(id -> id == 537 ? 536 : id);
		owned.add(new Item[]{new Item(536, 2000), new Item(4151, 0), new Item(-1, 0), new Item(995, Integer.MAX_VALUE)});
		owned.add(new Item[]{new Item(537, 102), new Item(995, 1)});
		assertEquals("[[536,2102,\"Item 536\"],[995,2147483648,\"Item 995\"]]",
			new Gson().toJson(owned.list(id -> "Item " + id)));
	}

	@Test
	public void acceptsAddressesHoweverTheyArePasted()
	{
		String expected = "https://my-tools.vercel.app/bank#bank=%5B%5D";
		assertEquals(expected, BankLink.build("https://my-tools.vercel.app", "[]"));
		assertEquals(expected, BankLink.build(" my-tools.vercel.app/ ", "[]"));
		assertEquals(expected, BankLink.build("https://my-tools.vercel.app/cerberus", "[]"));
	}

	@Test
	public void rejectsUnusableAddresses()
	{
		assertNull(BankLink.build("", "[]"));
		assertNull(BankLink.build("not a website", "[]"));
		assertNull(BankLink.build("file:///C:/bank.html", "[]"));
	}

	@Test
	public void redirectsOnlyTheRightLink() throws Exception
	{
		String link = Handoff.start("https://my-tools.vercel.app/bank#bank=%5B%5D");
		HttpURLConnection wrong = open(new URL(new URL(link), "/favicon.ico"));
		assertEquals(404, wrong.getResponseCode());
		HttpURLConnection right = open(new URL(link));
		assertEquals(302, right.getResponseCode());
		assertEquals("https://my-tools.vercel.app/bank#bank=%5B%5D", right.getHeaderField("Location"));
	}

	private static HttpURLConnection open(URL url) throws Exception
	{
		HttpURLConnection connection = (HttpURLConnection) url.openConnection();
		connection.setInstanceFollowRedirects(false);
		return connection;
	}
}
