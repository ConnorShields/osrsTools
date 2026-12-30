const search = document.getElementById("search");

function draw() {
  const items = Bank.items();
  document.getElementById("status").textContent = Bank.time()
    ? `${items.length.toLocaleString("en-US")} different items, sent ${new Date(Bank.time()).toLocaleString()}.`
    : "No bank yet. Open your bank in RuneLite and press Send to website.";

  const body = document.getElementById("items");
  body.replaceChildren();
  const wanted = search.value.trim().toLowerCase();
  for (const { name, quantity } of items) {
    if (!name.toLowerCase().includes(wanted)) continue;
    const row = body.insertRow();
    row.insertCell().textContent = name;
    const cell = row.insertCell();
    cell.className = "num";
    cell.textContent = quantity.toLocaleString("en-US");
  }
}

search.addEventListener("input", draw);
Bank.onChange(draw);
draw();
