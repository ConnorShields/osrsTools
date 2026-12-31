// Works out DPS with the OSRS Wiki's calculator, away from the page so it never freezes.
// Built into dps/dps.js by tools/build-dps.js. Licensed GPL-3.0, like the calculator.
import PlayerVsNPCCalc from '@/lib/PlayerVsNPCCalc';
import { createMonsterInputs, getMonsters } from '@/lib/Monsters';
import {
  AmmoApplicability, ammoApplicability, availableEquipment, calculateEquipmentBonusesFromGear, equipmentAliases,
} from '@/lib/Equipment';
import { scaleMonster } from '@/lib/MonsterScaling';
import { getCombatStylesForCategory, PotionMap } from '@/utils';
import { spellByName } from '@/types/Spell';
import { EquipmentCategory } from '@/enums/EquipmentCategory';
import { Prayer } from '@/enums/Prayer';
import Potion from '@/enums/Potion';

type Item = { id: number, name: string };
type Slots = Record<string, Item[]>;
type Request = {
  id: number, monster: [number, string], levels: Record<string, number>, onTask: boolean, wild: boolean,
  boost?: keyof typeof Potion, heart?: string, dart?: number, darts: number[], kandarin: boolean, best: boolean,
  setups: { slots: Slots, lowHealth: boolean, kind?: 'melee' | 'ranged' | 'magic' }[],
  // For setups by index: the slots to use when looking for a second weapon
  second: Record<number, Slots>,
  fight?: Fight,
};
type Kind = 'melee' | 'ranged' | 'magic';
// nth: use the nth best style, for bosses that protect against your best one
type Fight = { limit: number, phases: { monster: [number, string], nth?: number, options: { slots: Slots, kind?: Kind }[] }[] };

const byId = new Map(availableEquipment.map((item) => [item.id, item]));
const canonical = new Map(Object.entries(equipmentAliases).flatMap(([id, others]) => others.map((other) => [other, Number(id)])));
// The calculator searches this whole list for every item each time it runs, which took most of the time.
// find() below does the same job, so there's nothing left for it to look for.
for (const id of Object.keys(equipmentAliases)) delete (equipmentAliases as any)[id];
const monsters = getMonsters();

function find({ id, name }: Item) {
  return byId.get(canonical.get(id) ?? id) ?? byId.get(id) ?? availableEquipment.find((item) => item.name === name);
}

const SPELLS: [string, number, string?][] = [
  ['Wind Surge', 81], ['Water Surge', 85], ['Earth Surge', 90], ['Fire Surge', 95],
  ['Wind Wave', 62], ['Water Wave', 65], ['Earth Wave', 70], ['Fire Wave', 75],
  ['Wind Blast', 41], ['Water Blast', 47], ['Earth Blast', 53], ['Fire Blast', 59],
  ['Ice Barrage', 94], ['Ice Blitz', 82], ['Ice Burst', 70],
  ['Dark Demonbane', 82, 'demon'], ['Superior Demonbane', 62, 'demon'], ['Inferior Demonbane', 44, 'demon'],
];
const PRAYERS: Record<string, [Prayer[], number, string][]> = {
  melee: [[[Prayer.PIETY], 70, 'Piety'], [[Prayer.CHIVALRY], 60, 'Chivalry'],
    [[Prayer.ULTIMATE_STRENGTH, Prayer.INCREDIBLE_REFLEXES], 34, 'Ultimate Strength and Incredible Reflexes']],
  ranged: [[[Prayer.RIGOUR], 74, 'Rigour'], [[Prayer.EAGLE_EYE], 44, 'Eagle Eye']],
  magic: [[[Prayer.AUGURY], 77, 'Augury'], [[Prayer.MYSTIC_MIGHT], 45, 'Mystic Might']],
};
const POTIONS: Record<string, [Potion, string]> = {
  melee: [Potion.SUPER_COMBAT, 'super combat'], ranged: [Potion.RANGING, 'ranging potion'], magic: [Potion.MAGIC, 'magic potion'],
};
const SWAPPED = ['head', 'body', 'legs', 'neck', 'cape', 'hands', 'feet', 'ring', 'ammo'];
const NO_SPELL = [EquipmentCategory.POWERED_STAFF, EquipmentCategory.POWERED_WAND, EquipmentCategory.POWERED_BOOK];
// The wiki lists crystal armour for most ranged weapons, but its bonus only works with a crystal bow
const CRYSTAL_ARMOUR = /^crystal (helm|body|legs)/i;
const CRYSTAL_BOW = /^(bow of faerdhinen|crystal bow)/i;
let warned = false;
const ZERO = { atk: 0, str: 0, def: 0, hp: 0, magic: 0, prayer: 0, ranged: 0, mining: 0, herblore: 0, farming: 0 };

// Works out DPS against one monster with one style
function against(request: Request, wanted?: Kind, lowHealth = false) {
  const base = monsters.find((m) => m.id === request.monster[0] && m.version === request.monster[1]);
  if (!base) throw new Error(`Unknown monster ${request.monster}`);
  const inputs = { ...createMonsterInputs(base.id), toaInvocationLevel: 150 };
  const full: any = scaleMonster({ ...base, inputs: { ...inputs, monsterCurrentHp: base.skills.hp } } as any);
  const monster: any = { ...base, inputs: { ...inputs, monsterCurrentHp: full.skills.hp } };

  const { levels } = request;
  const skills = {
    atk: levels.attack, str: levels.strength, def: levels.defence, hp: levels.hitpoints, magic: levels.magic, prayer: levels.prayer,
    ranged: levels.ranged, mining: levels.mining, herblore: levels.herblore, farming: levels.farming,
  };

  let { dart } = request;

  function build(worn: Record<string, Item | undefined>, style: any, spell: any): any {
    const equipment: any = {
      head: null, cape: null, neck: null, ammo: null, weapon: null, body: null, shield: null, legs: null, hands: null, feet: null, ring: null,
    };
    for (const [slot, item] of Object.entries(worn)) if (item) equipment[slot] = find(item) ?? null;
    if (equipment.weapon?.isTwoHanded) equipment.shield = null;
    if (/blowpipe/i.test(equipment.weapon?.name) && dart) {
      equipment.weapon = { ...equipment.weapon, itemVars: { blowpipeDartId: dart, blowpipeDartName: byId.get(dart)?.name } };
    }
    if (equipment.ammo && ammoApplicability(equipment.weapon?.id, equipment.ammo.id) === AmmoApplicability.INVALID) equipment.ammo = null;

    const kind = kindOf(style.type);
    let [potion, potionName] = POTIONS[kind];
    if (request.boost) [potion, potionName] = [Potion[request.boost] as any, request.boost === 'OVERLOAD_PLUS' ? 'overload' : 'smelling salts'];
    else if (kind === 'magic' && request.heart) {
      potion = /saturated/i.test(request.heart) ? Potion.SATURATED_HEART : Potion.IMBUED_HEART;
      potionName = request.heart.toLowerCase();
    }
    const prayer = PRAYERS[kind].find(([, level]) => skills.prayer >= level && (level < 60 || skills.def >= 70));
    const player: any = {
      uuid: '', name: '', style, skills, spell, equipment, prayers: prayer?.[0] ?? [], attackSpeed: 4,
      boosts: { ...ZERO, ...PotionMap[potion].calculateFn(skills as any), hp: lowHealth ? 1 - skills.hp : 0 },
      buffs: {
        potions: [potion], onSlayerTask: request.onTask, inWilderness: request.wild, kandarinDiary: request.kandarin, chargeSpell: false,
        markOfDarknessSpell: false, forinthrySurge: false, soulreaperStacks: 5, baAttackerLevel: 0, chinchompaDistance: 4,
        usingSunfireRunes: false, fragmentOfWind: false, fragmentOfWater: false, fragmentOfEarth: false, fragmentOfFire: false,
      },
      with: [prayer?.[2], potionName].filter(Boolean).join(' and '),
    };
    return Object.assign(player, calculateEquipmentBonusesFromGear(player, monster));
  }

  function dps(worn: Record<string, Item | undefined>, style: any, spell: any) {
    try {
      return new PlayerVsNPCCalc(build(worn, style, spell), monster, {}).getDps() || 0;
    } catch (error) {
      if (!warned) console.warn('The calculator could not handle a setup', error);
      warned = true;
      return 0;
    }
  }

  function styles(weapon?: Item): [any, any][] {
    const category = (weapon && find(weapon)?.category) || EquipmentCategory.NONE;
    const result: [any, any][] = [];
    for (const style of getCombatStylesForCategory(category)) {
      if (style.stance === 'Defensive' || style.stance === 'Longrange' || style.stance === 'Defensive Autocast') continue;
      if (wanted && kindOf(style.type!) !== wanted) continue;
      if (style.type !== 'magic' || NO_SPELL.includes(category)) result.push([style, null]);
      else if (style.stance === 'Autocast') {
        for (const [name, level, only] of SPELLS) {
          if (levels.magic >= level && (!only || (base!.attributes as string[]).includes(only))) result.push([style, spellByName(name)]);
        }
      }
    }
    return result;
  }

  const withDart = (id: number, run: () => number) => {
    const before = dart;
    dart = id;
    const result = run();
    dart = before;
    return result;
  };
  return { build, dps, styles, withDart, monster, health: full.skills.hp };
}

// Crystal armour only counts with a crystal bow
const suits = (weapon?: Item) => ({ name }: Item) => !CRYSTAL_ARMOUR.test(name) || CRYSTAL_BOW.test(weapon?.name ?? '');
const applies = (weapon?: Item, ammo?: Item) => ammoApplicability(weapon && find(weapon)?.id, ammo && find(ammo)?.id);

const kindOf = (type: string): Kind => (type === 'ranged' || type === 'magic' ? type : 'melee');

function solve(request: Request, { slots, lowHealth, kind: wanted }: Request['setups'][number]) {
  const { build, dps, styles, withDart, monster, health } = against(request, wanted, lowHealth);
  const worn: Record<string, Item | undefined> = Object.fromEntries(
    Object.entries(slots).filter(([slot]) => slot !== 'special').map(([slot, options]) => [slot, options[0]]),
  );
  const usable = (slot: string, weapon?: Item) => (slots[slot] ?? []).filter(suits(weapon));
  function armour(weapon: Item) {
    return Object.fromEntries(['head', 'body', 'legs'].map((slot) => {
      const options = usable(slot, weapon);
      return [slot, options.find(({ name }) => CRYSTAL_ARMOUR.test(name)) ?? options[0]];
    }));
  }
  let best = { dps: -1, style: null as any, spell: null as any };

  const chosen: typeof worn = {};
  // Every weapon with every style and ammo
  for (const weapon of request.best ? slots.weapon : slots.weapon.slice(0, 1)) {
    const id = find(weapon)?.id;
    const ammo = (slots.ammo ?? []).filter((item) => ammoApplicability(id, find(item)?.id) !== AmmoApplicability.INVALID);
    const ranged = ammo.filter((item) => ammoApplicability(id, find(item)?.id) === AmmoApplicability.INCLUDED);
    for (const item of ranged.length ? ranged : [ammo[0]]) {
      for (const [style, spell] of styles(weapon)) {
        const value = dps({ ...worn, ...armour(weapon), weapon, ammo: item }, style, spell);
        if (value > best.dps + 1e-6) {
          best = { dps: value, style, spell };
          Object.assign(chosen, armour(weapon), { weapon, ammo: item });
        }
      }
    }
  }
  if (!best.style) return null;
  Object.assign(worn, chosen);

  // Then each other slot. The shield stays as the wiki has it, as it's often there for protection.
  if (request.best && best.dps > 0) {
    for (let pass = 0; pass < 2; pass++) {
      for (const slot of SWAPPED) {
        for (const item of usable(slot, worn.weapon)) {
          if (item.id === worn[slot]?.id) continue;
          if (slot === 'ammo' && ammoApplicability(find(worn.weapon!)?.id, find(item)?.id) === AmmoApplicability.INVALID) continue;
          const value = dps({ ...worn, [slot]: item }, best.style, best.spell);
          if (value > best.dps + 1e-6) {
            best.dps = value;
            worn[slot] = item;
          }
        }
      }
    }
  }

  const player = build(worn, best.style, best.spell);
  const calc = new PlayerVsNPCCalc(player, monster, {});
  if (player.equipment.weapon?.isTwoHanded) worn.shield = undefined;
  // The same gear with each kind of dart
  let darts;
  if (/blowpipe/i.test(worn.weapon?.name ?? '') && best.dps > 0) {
    darts = request.darts.map((id) => ({ id, dps: withDart(id, () => dps(worn, best.style, best.spell)) }));
  }
  return {
    kind: kindOf(best.style.type),
    darts,
    worn: Object.fromEntries(Object.entries(worn).filter(([, item]) => item).map(([slot, item]) => [slot, item!.id])),
    twoHanded: Boolean(player.equipment.weapon?.isTwoHanded),
    dps: best.dps,
    maxHit: best.dps > 0 ? calc.getDistribution().getMax() : 0,
    accuracy: best.dps > 0 ? calc.getHitChance() : 0,
    seconds: best.dps > 0 ? health / best.dps : null,
    style: best.spell?.name ?? `${best.style.name} (${best.style.type})`,
    with: player.with,
  };
}

// The same weapon when charged, locked or recoloured
const family = (name: string) => name.toLowerCase().replace(/ ?\([^)]*\)/g, '').replace(/ \d+$/, '').replace(/^(holy|sanguine|corrupted) /, '');

// The best setup again with your next best weapon, and gear picked to suit it
function solveSecond(request: Request, results: any[]) {
  const [of] = Object.keys(request.second).map(Number).filter((index) => results[index]?.dps > 0)
    .sort((a, b) => results[b].dps - results[a].dps);
  if (of === undefined) return null;
  const slots = request.second[of];
  const used = family(slots.weapon.find(({ id }) => id === results[of].worn.weapon)!.name);
  const weapon = slots.weapon.filter(({ name }) => family(name) !== used);
  const result = weapon.length ? solve(request, { slots: { ...slots, weapon }, lowHealth: false, kind: results[of].kind }) : null;
  return result?.dps ? { of, result } : null;
}

// One set of gear for a fight that needs several styles. Starts from the best set for one part, then adds
// whichever switch gains the most DPS over the whole fight, until they run out or stop being worth a slot.
function solveFight(request: Request, { limit, phases }: Fight) {
  const parts = phases.map(({ monster, nth, options }) => {
    const target = { ...request, monster, best: true };
    const ranked = options
      .map(({ slots, kind }) => ({ slots, result: solve(target, { slots, kind, lowHealth: false }) }))
      .filter(({ result }) => result && result.dps > 0)
      .sort((a, b) => b.result!.dps - a.result!.dps);
    const ideal = ranked[nth ?? 0];
    if (!ideal) return null;
    const items: Record<string, Item> = {};
    for (const [slot, id] of Object.entries(ideal.result!.worn)) items[slot] = ideal.slots[slot].find((item) => item.id === id)!;
    const kinds = nth === undefined ? options.map(({ kind }) => kind) : [ideal.result!.kind as Kind];
    return { items, ideal: ideal.result!, calcs: kinds.map((kind) => against(target, kind)), styles: new Map<number, any[]>() };
  });
  type Part = NonNullable<typeof parts[number]>;
  const ready = parts.filter(Boolean) as Part[];
  if (!ready.length) return null;
  const ammoFor = (items: Record<string, Item>) => (applies(items.weapon, items.ammo) === AmmoApplicability.INCLUDED ? items.ammo : undefined);

  type Worn = { dps: number, worn: Record<string, Item | undefined>, style: any, spell: any, calc: Part['calcs'][number] };
  // The best a part can do with what you have on you
  function wear(part: Part, carried: Slots): Worn | null {
    let best: Worn | null = null;
    for (const weapon of carried.weapon) {
      const start: Record<string, Item | undefined> = { weapon };
      for (const slot of [...SWAPPED, 'shield']) {
        const options = (carried[slot] ?? []).filter(suits(weapon)).filter((item) => slot !== 'ammo' || applies(weapon, item) !== AmmoApplicability.INVALID);
        start[slot] = options.find((item) => item.id === part.items[slot]?.id)
          ?? (slot === 'ammo' ? options.find((item) => applies(weapon, item) === AmmoApplicability.INCLUDED) : undefined) ?? options[0];
      }
      if (!part.styles.has(weapon.id)) {
        // The style hardly depends on the armour, so only look for it once
        const found = part.calcs.flatMap((calc) => calc.styles(weapon).map(([style, spell]) => ({ calc, style, spell, dps: calc.dps(start, style, spell) })));
        found.sort((a, b) => b.dps - a.dps);
        if (found[0]?.dps > 0) part.styles.set(weapon.id, found.slice(0, 1));
        else if (!found.length) part.styles.set(weapon.id, []);
      }
      for (const { calc, style, spell } of part.styles.get(weapon.id) ?? []) {
        const now: Worn = { dps: calc.dps(start, style, spell), worn: start, style, spell, calc };
        for (const slot of [...SWAPPED, 'shield']) {
          for (const item of (carried[slot] ?? []).filter(suits(weapon))) {
            if (item.id === now.worn[slot]?.id || (slot === 'ammo' && applies(weapon, item) === AmmoApplicability.INVALID)) continue;
            const value = calc.dps({ ...now.worn, [slot]: item }, style, spell);
            if (value > now.dps + 1e-6) Object.assign(now, { dps: value, worn: { ...now.worn, [slot]: item } });
          }
        }
        if (now.dps > 0 && now.dps > (best?.dps ?? 0)) best = now;
      }
    }
    return best;
  }

  const share = (part: Part, dps = 0) => Math.min(1, dps / part.ideal.dps);
  let plan: { base: Part, score: number, count: number, worn: (Worn | null)[] } | null = null;
  const tried = new Set<string>();
  for (const base of ready) {
    const key = JSON.stringify(base.ideal.worn);
    if (tried.has(key)) continue;
    tried.add(key);
    const carried: Slots = Object.fromEntries(Object.entries(base.items).map(([slot, item]) => [slot, [item]]));
    let worn = ready.map((part) => wear(part, carried));
    let count = 0;
    for (;;) {
      let best: { gain: number, add: [string, Item][] } | null = null;
      const seen = new Set<number>();
      for (const { items } of ready) {
        for (const [slot, item] of Object.entries(items)) {
          if (seen.has(item.id) || carried[slot]?.some(({ id }) => id === item.id)) continue;
          seen.add(item.id);
          const add: [string, Item][] = [[slot, item]];
          const ammo = slot === 'weapon' ? ammoFor(items) : undefined;
          if (ammo && !carried.ammo?.some(({ id }) => id === ammo.id)) add.push(['ammo', ammo]);
          const more = { ...carried };
          for (const [to, extra] of add) more[to] = [...(more[to] ?? []), extra];
          let gain = 0;
          let needed = false;
          ready.forEach((part, index) => {
            const now = worn[index];
            const before = share(part, now?.dps);
            let after = before;
            if (slot === 'weapon') after = share(part, wear(part, more)?.dps);
            else if (now && suits(now.worn.weapon)(item) && (slot !== 'ammo' || applies(now.worn.weapon, item) !== AmmoApplicability.INVALID)) {
              after = share(part, now.calc.dps({ ...now.worn, [slot]: item }, now.style, now.spell));
            }
            if (after > before) gain += after - before;
            if (!now && after > 0) needed = true;
          });
          // A part you can't fight at all matters more than the limit
          if (!needed && count + add.length > limit) continue;
          if (gain / add.length > 0.01 && gain / add.length > (best?.gain ?? 0)) best = { gain: gain / add.length, add };
        }
      }
      if (!best) break;
      for (const [slot, item] of best.add) carried[slot] = [...(carried[slot] ?? []), item];
      count += best.add.length;
      worn = ready.map((part) => wear(part, carried));
    }
    const score = ready.reduce((sum, part, index) => sum + share(part, worn[index]?.dps), 0);
    if (!plan || score > plan.score + 1e-6 || (Math.abs(score - plan.score) < 1e-6 && count < plan.count)) plan = { base, score, count, worn };
  }

  return parts.map((part) => {
    const result = part && plan!.worn[ready.indexOf(part)];
    if (!part || !result) return null;
    const { calc, style, spell } = result;
    const player = calc.build(result.worn, style, spell);
    const twoHanded = Boolean(player.equipment.weapon?.isTwoHanded);
    return {
      start: part === plan!.base,
      worn: Object.fromEntries(Object.entries(result.worn).filter(([slot, item]) => item && !(twoHanded && slot === 'shield')).map(([slot, item]) => [slot, item!.id])),
      twoHanded, dps: result.dps, ideal: Math.max(part.ideal.dps, result.dps), kind: kindOf(style.type),
      style: spell?.name ?? `${style.name} (${style.type})`, with: player.with,
    };
  });
}

globalThis.onmessage = ({ data }: { data: Request }) => {
  const results = data.setups.map((setup) => {
    try {
      return solve(data, setup);
    } catch (error) {
      console.error(error);
      return null;
    }
  });
  let second = null;
  try {
    second = solveSecond(data, results);
  } catch (error) {
    console.error(error);
  }
  let fight = null;
  try {
    fight = data.fight ? solveFight(data, data.fight) : null;
  } catch (error) {
    console.error(error);
  }
  (globalThis as any).postMessage({ id: data.id, results, second, fight });
};
