package com.osrstools;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.IntFunction;
import java.util.function.IntUnaryOperator;
import net.runelite.api.Item;

/**
 * Adds up items from several containers.
 */
class OwnedItems
{
	private final Map<Integer, Long> quantities = new LinkedHashMap<>();
	private final IntUnaryOperator plainId;

	/**
	 * @param plainId turns noted and worn versions of an item into the normal one
	 */
	OwnedItems(IntUnaryOperator plainId)
	{
		this.plainId = plainId;
	}

	void add(Item[] items)
	{
		for (Item item : items)
		{
			// Empty slots have no id, and bank placeholders have no quantity
			if (item.getId() > 0 && item.getQuantity() > 0)
			{
				quantities.merge(plainId.applyAsInt(item.getId()), (long) item.getQuantity(), Long::sum);
			}
		}
	}

	/**
	 * @return [id, quantity, name] for each item
	 */
	List<Object[]> list(IntFunction<String> nameOf)
	{
		List<Object[]> list = new ArrayList<>();
		quantities.forEach((id, quantity) -> list.add(new Object[]{id, quantity, nameOf.apply(id)}));
		return list;
	}
}
