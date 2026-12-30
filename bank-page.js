const byId = (id) => document.getElementById(id);
const STATES = {
  off: "Not connected to RuneLite.",
  connecting: "Looking for RuneLite…",
  waiting: "RuneLite not found. Still trying every 30 seconds.",
  connected: "Connected to RuneLite. Open your bank in game to update it.",
};

function drawState() {
  byId("connection").textContent = STATES[Bank.state()];
  byId("connect").textContent = Bank.state() === "off" ? "Connect to RuneLite" : "Disconnect";
  byId("setup").open = Bank.state() === "off" || Bank.state() === "waiting";
}

function drawItems() {
  const items = Bank.items();
  byId("status").textContent = Bank.time()
    ? `${Bank.player() ?? "Your account"}: ${items.length.toLocaleString("en-US")} different items, bank last read ${new Date(Bank.time()).toLocaleString()}.`
    : "No bank yet.";

  const body = byId("items");
  body.replaceChildren();
  const wanted = byId("search").value.trim().toLowerCase();
  for (const { name, quantity } of items) {
    if (!name.toLowerCase().includes(wanted)) continue;
    const row = body.insertRow();
    row.insertCell().textContent = name;
    const cell = row.insertCell();
    cell.className = "num";
    cell.textContent = quantity.toLocaleString("en-US");
  }
}

byId("site").textContent = location.hostname;
byId("connect").addEventListener("click", () => {
  if (Bank.state() === "off") Bank.connect();
  else Bank.disconnect();
});
byId("search").addEventListener("input", drawItems);
Bank.onState(drawState);
Bank.onChange(drawItems);
drawState();
drawItems();
