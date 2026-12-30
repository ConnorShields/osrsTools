const KEEP_KEY = "osrs-tools-junk-keep";

const byId = (id) => document.getElementById(id);
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

let questItems = {};
let costumes = {};
let kept = [];
try {
  kept = JSON.parse(localStorage.getItem(KEEP_KEY)) || [];
} catch {
  // Missing or unreadable: nothing kept
}

function setKept(name, keep) {
  kept = keep ? [...kept, name] : kept.filter((other) => other !== name);
  try {
    localStorage.setItem(KEEP_KEY, JSON.stringify(kept));
  } catch {
    // Storage blocked: the choice just won't be remembered
  }
  draw();
}

const unfinished = (quests) => quests.filter((quest) => Bank.quest(quest) !== "FINISHED");

// Sorts what you own into groups. Each entry is { name, why, back }.
function sortItems(items) {
  const groups = { safe: [], gone: [], later: [], check: [], costume: [], kept: [] };
  const owns = (wanted) => items.some(({ name }) => (wanted instanceof RegExp ? wanted.test(name) : same(name, wanted)));

  for (const { id, name } of items) {
    const junk = JUNK.find((entry) => entry.names.some((other) => same(other, name)));
    const wiki = questItems[id];
    const costume = costumes[name];
    let group = null;
    let entry = null;

    if (junk && (!junk.ifOwn || owns(junk.ifOwn))) {
      const waiting = unfinished(junk.quests);
      if (waiting.length) {
        group = "later";
        entry = { name, why: `Keep until you finish ${waiting.join(" and ")}`, back: junk.back ?? junk.gone };
      } else {
        group = junk.gone ? "gone" : "safe";
        entry = { name, why: junk.why, back: junk.back ?? junk.gone };
      }
    } else if (costume) {
      group = "costume";
      entry = { name, why: `Goes in a ${costume.where}`, back: costume.set ? "Needs the full set to store" : "Take it out whenever you like" };
    } else if (wiki && !junk && !USEFUL.some((pattern) => pattern.test(name))) {
      // Quests the wiki names differently from RuneLite are left out rather than guessed
      const known = wiki.quests.filter((quest) => Bank.quest(quest));
      if (known.length === wiki.quests.length && !unfinished(known).length) {
        group = "check";
        entry = { name, why: `From ${wiki.quests.join(", ")}`, back: wiki.destroy ?? "See its wiki page" };
      }
    }
    if (group) groups[kept.includes(name) ? "kept" : group].push(entry);
  }
  return groups;
}

const GROUPS = [
  { id: "safe", title: "Throw away", note: "No real use left, and easy to get back.", open: true },
  { id: "gone", title: "Useless, but you can't easily get it back", note: "Only bin these if you're sure.", open: true },
  { id: "check", title: "Quest leftovers to check", note: "From quests you've finished, but picked automatically. Read the wiki page before binning one." },
  { id: "later", title: "Junk after a quest you haven't finished", note: "Hold on to these for now." },
  { id: "costume", title: "Could go in your house", note: "These fit in a costume room, so you can clear the bank slot without losing them. Leave out anything you use." },
  { id: "kept", title: "Items you chose to keep", note: "" },
];

function drawGroup({ id, title, note, open }, entries, wasOpen) {
  const details = document.createElement("details");
  details.dataset.id = id;
  details.open = wasOpen.get(id) ?? Boolean(open);
  const summary = document.createElement("summary");
  summary.textContent = `${title} (${entries.length})`;
  const text = document.createElement("p");
  text.className = "note";
  text.textContent = note;

  const table = document.createElement("table");
  for (const { name, why, back } of entries) {
    const row = table.insertRow();
    const link = document.createElement("a");
    link.href = `https://oldschool.runescape.wiki/w/${encodeURIComponent(name.replaceAll(" ", "_"))}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = name;
    row.insertCell().append(link);
    row.insertCell().textContent = why;
    row.insertCell().textContent = back;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = id === "kept" ? "Undo" : "Keep";
    button.setAttribute("aria-label", `${button.textContent}: ${name}`);
    button.addEventListener("click", () => setKept(name, id !== "kept"));
    row.insertCell().append(button);
  }
  const scroll = document.createElement("div");
  scroll.className = "scroll";
  scroll.append(table);
  details.append(summary, text, scroll);
  return details;
}

function draw() {
  const box = byId("groups");
  const wasOpen = new Map([...box.children].map((details) => [details.dataset.id, details.open]));
  box.replaceChildren();
  if (!Bank.time() || !Bank.levels()) {
    const link = document.createElement("a");
    link.href = "bank.html";
    link.textContent = "Bank page";
    byId("summary").replaceChildren("Connect RuneLite on the ", link, " and open your bank in game to check it for junk.");
    return;
  }

  const groups = sortItems(Bank.items());
  byId("summary").textContent = `You can free ${groups.safe.length} bank slots by throwing away things that are easy to get back.`;
  for (const group of GROUPS) {
    if (groups[group.id].length) box.append(drawGroup(group, groups[group.id], wasOpen));
  }
}

Promise.all(["quest-items.json", "costumes.json"].map((file) => fetch(file).then((response) => response.json())))
  .then(([quests, costumeList]) => {
    questItems = quests;
    costumes = costumeList;
    draw();
    Bank.onChange(draw);
  })
  .catch(() => { byId("summary").textContent = "The item lists didn't load. Refresh to try again."; });
