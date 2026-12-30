// Rebuilds diaries.json, quest-items.json and costumes.json from the OSRS Wiki: node tools/update-wiki-data.js
const fs = require("fs");
const path = require("path");

const API = "https://oldschool.runescape.wiki/api.php?";
const TIERS = ["Easy", "Medium", "Hard", "Elite"];
const unknownTemplates = new Set();

async function get(query) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(API + new URLSearchParams({ format: "json", formatversion: 2, ...query }), {
      headers: { "User-Agent": "osrs-tools-data-builder" },
    }).catch(() => null);
    if (response?.ok) return response.json();
    if (attempt === 4) throw new Error(`The wiki didn't answer: ${JSON.stringify(query)}`);
    await new Promise((done) => setTimeout(done, attempt * 1500));
  }
}

// { title: wikitext } for every page in a category
async function readCategory(name) {
  const pages = {};
  let next = {};
  do {
    const result = await get({
      action: "query", generator: "categorymembers", gcmtitle: `Category:${name}`, gcmnamespace: 0, gcmlimit: 50,
      prop: "revisions", rvprop: "content", rvslots: "main", ...next,
    });
    for (const page of result.query?.pages ?? []) {
      const text = page.revisions?.[0]?.slots?.main?.content;
      if (text) pages[page.title] = text;
    }
    next = result.continue;
  } while (next);
  return pages;
}

function template(text) {
  const [name, ...params] = text.split("|").map((part) => part.trim());
  const plain = params.filter((param) => !param.includes("="));
  switch (name.toLowerCase()) {
    case "scp": return plain[0] === "Quest" ? "" : `${plain[1] ?? ""} ${plain[0]}`.trim();
    case "boostable": return /^n/i.test(plain[0] ?? "") ? " (not boostable)" : "";
    case "runereq": return params.map((param) => param.split("=").map((s) => s.trim()).reverse().join(" ")).join(", ");
    case "na": return "None";
    case "sic": case "efn": case "refn": case "*": case "^": return "";
    case "plink": case "plinkp": case "plinkt": case "coins": case "fairycode": case "nowrap": return plain[0] ?? "";
    default:
      unknownTemplates.add(name);
      return plain[0] ?? "";
  }
}

function clean(text) {
  let result = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
  result = result.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, "");
  while (/\{\{[^{}]*\}\}/.test(result)) result = result.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => template(inner));
  return result
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<br ?\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/'{2,}/g, "").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").replace(/ ([.,)])/g, "$1").trim();
}

function parseTasks(text) {
  return text.split(/\n\|-[^\n]*\n/).slice(1).flatMap((row) => {
    const start = row.match(/^\s*\|\s*(\d+)\.\s*/);
    if (!start) return [];
    const [task, ...rest] = row.slice(start[0].length).split(/\n\|/);
    const [name, ...notes] = task.split(/\n?''+Note:?/i);
    const needs = rest.join("\n").replace(/\n\}[\s\S]*$/, "").split(/\n(?=\*)/).map((line) => {
      const need = { text: clean(line.replace(/^[\s*|]+/, "")) };
      const skill = line.match(/^[\s|]*\*\s*\{\{SCP\|(\w+)\|(\d+)/i);
      if (skill && skill[1] !== "Quest") Object.assign(need, { skill: skill[1].toLowerCase(), level: Number(skill[2]) });
      return need;
    }).filter(({ text: need }) => need && need !== "None");
    return [{ text: clean(name), note: clean(notes.join(" ")).replace(/^[: ]+/, "") || undefined, needs }];
  });
}

function parseDiary(title, text) {
  const name = title.replace(/ Diary$/, "");
  const overview = text.slice(text.indexOf("<tabber>"), text.indexOf("</tabber>"));
  const tiers = TIERS.map((tier) => {
    const start = overview.search(new RegExp(`(^|\\n)\\s*${tier}\\s*=`));
    if (start < 0) throw new Error(`${title}: no ${tier} overview`);
    const block = overview.slice(start).split(/\n\|-\|/)[0];

    const skills = {};
    for (const [, skill, level] of block.matchAll(/\n\|\s*([A-Z][a-z]+)\s*=\s*(\d+)/g)) {
      if (["Total", "Quest"].includes(skill) || Number(level) <= 1) continue;
      const fixed = new RegExp(`\\|\\s*${skill}Notes\\s*=[^\\n]*\\{\\{boostable\\|n`, "i").test(block);
      skills[skill.toLowerCase()] = { level: Number(level), boostable: !fixed };
    }
    const quests = [...block.matchAll(/data-rowid="([^"]+)"/g)].map((match) => match[1]);
    const other = (block.split(/!\s*Additional requirements/i)[1] ?? "").split(/\n\|-[^\n]*/).slice(1)
      .map((row) => clean(row.replace(/\n\|\}[\s\S]*/, "").replace(/^\s*\|/, ""))).filter(Boolean);

    const table = text.indexOf(`data-diary-tier="${tier}"`);
    const tasks = parseTasks(text.slice(table, text.indexOf("\n|}", table) + 3));
    if (!tasks.length) throw new Error(`${title}: no ${tier} tasks`);
    return { name: tier, skills, quests, other, tasks };
  });
  return { name, tiers };
}

function save(file, data) {
  fs.writeFileSync(path.join(__dirname, "..", file), JSON.stringify(data));
  console.log(`${file}: ${Object.keys(data).length} entries`);
}

(async () => {
  const [diaryPages, questPages, costumePages] = await Promise.all(
    ["Achievement diaries", "Quest items", "Items storable in the costume room"].map(readCategory),
  );

  const diaries = Object.entries(diaryPages)
    .filter(([title]) => / Diary$/.test(title) && title !== "Achievement Diary")
    .map(([title, text]) => parseDiary(title, text));
  if (diaries.length !== 12) throw new Error(`Expected 12 diaries but found ${diaries.length}`);
  save("diaries.json", diaries);

  // Untradeable quest items by id, as some share a name with an ordinary item: { id: { quests, destroy } }
  const items = {};
  for (const text of Object.values(questPages)) {
    if (/\|tradeable\d* *= *Yes/i.test(text) || !/\|tradeable\d* *= *No/i.test(text)) continue;
    const quests = [...text.matchAll(/\n\|quest\d* *= *([^\n]*)/g)]
      .flatMap(([, value]) => [...value.matchAll(/\[\[([^\]|#]+)/g)].map((match) => match[1].trim()));
    if (!quests.length) continue;
    const destroy = clean(text.match(/\n\|destroy\d* *= *([^\n]*)/)?.[1] ?? "");
    const ids = [...text.matchAll(/\n\|id\d* *= *([\d, ]+)/g)].flatMap((match) => match[1].match(/\d+/g) ?? []);
    for (const id of ids) items[id] = { quests: [...new Set(quests)], destroy: destroy || undefined };
  }
  save("quest-items.json", items);

  // Where costume pieces can be stored: { name: { where, set } }
  const costumes = {};
  for (const [title, text] of Object.entries(costumePages)) {
    const [, where, rest] = text.match(/\{\{Costume storage\|([^|}]+)([\s\S]{0,200})/i) ?? [];
    if (where) costumes[title] = { where: clean(where), set: /\|\s*set\s*=\s*(true|yes)/i.test(rest) || undefined };
  }
  save("costumes.json", costumes);
  if (unknownTemplates.size) console.log("Templates to check:", [...unknownTemplates].join(", "));
})();
