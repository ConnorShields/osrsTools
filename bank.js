// The bank sent by the RuneLite plugin, shared by every page.
// Load this before a page's own script, then use Bank.count(), Bank.items() and Bank.onChange().
const Bank = (() => {
  const KEY = "osrs-tools-bank";
  let data = null; // { time, items: [[id, quantity, name], ...] }

  function load() {
    try {
      data = JSON.parse(localStorage.getItem(KEY));
    } catch {
      data = null; // Missing or unreadable: same as no bank
    }
  }

  const isItem = (item) =>
    Array.isArray(item) && Number.isInteger(item[0]) && Number.isInteger(item[1]) && item[1] > 0 && typeof item[2] === "string";

  // The plugin opens the site with the bank after a # in the address, which browsers don't send to the server
  function importFromLink() {
    const sent = new URLSearchParams(location.hash.slice(1)).get("bank");
    if (sent === null) return false;
    history.replaceState(null, "", location.pathname + location.search);
    try {
      const items = JSON.parse(sent);
      if (!Array.isArray(items) || !items.every(isItem)) return false;
      data = { time: Date.now(), items };
    } catch {
      return false; // Damaged link: keep the bank we had
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage blocked: it still works until the page closes
    }
    return true;
  }

  load();
  importFromLink();

  return {
    // When the bank was sent, or null if it never has been
    time: () => data?.time ?? null,
    items: () => (data?.items ?? []).map(([id, quantity, name]) => ({ id, quantity, name })),
    // How many you own of the items with exactly these names
    count(...names) {
      const wanted = names.map((name) => name.toLowerCase());
      return this.items().reduce((sum, item) => sum + (wanted.includes(item.name.toLowerCase()) ? item.quantity : 0), 0);
    },
    // Runs when a new bank arrives, including one sent to another tab
    onChange(callback) {
      addEventListener("storage", (e) => {
        if (e.key !== KEY) return;
        load();
        callback();
      });
      addEventListener("hashchange", () => {
        if (importFromLink()) callback();
      });
    },
  };
})();
