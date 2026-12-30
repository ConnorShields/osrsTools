// Your bank, read from the Bank Bridge plugin in RuneLite and shared by every page.
// Load this before a page's own script, then use Bank.count(), Bank.items() and Bank.onChange().
const Bank = (() => {
  const KEY = "osrs-tools-bank";
  const CONNECT_KEY = "osrs-tools-runelite"; // set once you press Connect, so other visitors are never asked
  const PORTS = Array.from({ length: 10 }, (_, i) => 37767 + i); // Bank Bridge uses the first free one
  const HELLO_MS = 1500;
  const RETRY_MS = 30000;
  const SETTLE_MS = 600; // moving an item changes the bank and inventory separately, so wait for both

  let data = null; // { time, player, items: [[id, quantity, name], ...] }
  let state = "off"; // off, connecting, waiting (RuneLite not found), connected
  let socket = null;
  let retry = 0;
  let settle = 0;
  let names = null;
  const changeCallbacks = [];
  const stateCallbacks = [];

  function load() {
    try {
      data = JSON.parse(localStorage.getItem(KEY));
    } catch {
      data = null; // Missing or unreadable: same as no bank
    }
  }

  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Storage blocked: it still works until the page closes
    }
  }

  function wanted() {
    try {
      return localStorage.getItem(CONNECT_KEY) === "on";
    } catch {
      return state !== "off";
    }
  }

  function setState(next) {
    state = next;
    for (const callback of stateCallbacks) callback();
  }

  function getNames() {
    names ??= fetch("item-names.json").then((response) => {
      if (!response.ok) throw new Error(`item-names.json: ${response.status}`);
      return response.json();
    });
    names.catch(() => { names = null; }); // try again next time
    return names;
  }

  async function receive({ bankAvailable, capturedAt, username, bank, inventory, equipment }) {
    if (!bankAvailable) return; // not logged in, or bank not opened yet: keep the last one
    const nameOf = await getNames();
    const totals = new Map();
    for (const { id, qty } of [...bank, ...equipment, ...inventory]) {
      const plain = typeof nameOf[id] === "number" ? nameOf[id] : id;
      totals.set(plain, (totals.get(plain) ?? 0) + qty);
    }
    const items = [...totals].map(([id, quantity]) => [id, quantity, nameOf[id] ?? `Unknown item ${id}`]);
    const next = { time: capturedAt, player: username ?? data?.player ?? null, items };
    if (JSON.stringify(next) === JSON.stringify(data)) return;
    data = next;
    store(KEY, JSON.stringify(data));
    for (const callback of changeCallbacks) callback();
  }

  // Resolves with an open socket, or null if Bank Bridge isn't on this port
  function tryPort(port) {
    return new Promise((resolve) => {
      const candidate = new WebSocket(`ws://127.0.0.1:${port}`);
      let timer = 0;
      const fail = () => {
        clearTimeout(timer);
        candidate.onclose = candidate.onmessage = candidate.onopen = null;
        candidate.close();
        resolve(null);
      };
      // Other plugins share these ports, so wait for Bank Bridge's greeting. The clock starts once
      // connected, as the browser may first ask you for permission.
      candidate.onopen = () => { timer = setTimeout(fail, HELLO_MS); };
      candidate.onclose = fail;
      candidate.onmessage = (e) => {
        if (parse(e.data)?._wsType !== "Hello") return;
        clearTimeout(timer);
        resolve(candidate);
      };
    });
  }

  function parse(text) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  function attach(open) {
    socket = open;
    const ask = () => {
      if (socket === open) open.send(JSON.stringify({ _wsType: "GetBank", sequenceId: 1 }));
    };
    open.onmessage = (e) => {
      const message = parse(e.data);
      if (message?._wsType === "GetBank") {
        receive(message.payload).catch((error) => console.warn("Could not read the bank", error));
      } else if (message?._wsType === "BankUpdated") {
        clearTimeout(settle);
        settle = setTimeout(ask, SETTLE_MS);
      }
    };
    open.onclose = () => {
      if (socket !== open) return;
      socket = null;
      wait();
    };
    setState("connected");
    ask();
  }

  function wait() {
    setState("waiting");
    clearTimeout(retry);
    retry = setTimeout(connect, RETRY_MS);
  }

  async function connect() {
    if (socket || state === "connecting" || document.hidden) return;
    clearTimeout(retry);
    setState("connecting");
    for (const port of PORTS) {
      const open = await tryPort(port);
      if (state !== "connecting") {
        open?.close(); // Disconnect was pressed meanwhile
        return;
      }
      if (open?.readyState === WebSocket.OPEN) {
        attach(open);
        return;
      }
    }
    wait();
  }

  load();
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    load();
    for (const callback of changeCallbacks) callback();
  });
  document.addEventListener("visibilitychange", () => {
    if (wanted()) connect();
  });
  if (wanted()) connect();

  return {
    // When the bank was read, or null if it never has been
    time: () => data?.time ?? null,
    player: () => data?.player ?? null,
    items: () => (data?.items ?? []).map(([id, quantity, name]) => ({ id, quantity, name })),
    // How many you own of the items with exactly these names
    count(...itemNames) {
      const matches = itemNames.map((name) => name.toLowerCase());
      return this.items().reduce((sum, item) => sum + (matches.includes(item.name.toLowerCase()) ? item.quantity : 0), 0);
    },
    // Runs when what you own changes, including when another tab reads it
    onChange: (callback) => changeCallbacks.push(callback),

    state: () => state,
    onState: (callback) => stateCallbacks.push(callback),
    connect() {
      store(CONNECT_KEY, "on");
      connect();
    },
    disconnect() {
      store(CONNECT_KEY, null);
      clearTimeout(retry);
      clearTimeout(settle);
      const open = socket;
      socket = null;
      open?.close();
      setState("off");
    },
  };
})();
