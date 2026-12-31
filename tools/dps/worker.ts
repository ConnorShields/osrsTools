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
};

const byId = new Map(availableEquipment.map((item) => [item.id, item]));
const canonical = new Map(Object.entries(equipmentAliases).flatMap(([id, others]) => others.map((other) => [other, Number(id)])));
const monsters = getMonsters();

function find({ id, name }: Item) {
  return byId.get(id) ?? byId.get(canonical.get(id) ?? -1) ?? availableEquipment.find((item) => item.name === name);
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

function solve(request: Request, { slots, lowHealth, kind: wanted }: Request['setups'][number]) {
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

  const kindOf = (type: string) => (type === 'ranged' || type === 'magic' ? type : 'melee');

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

  const worn: Record<string, Item | undefined> = Object.fromEntries(
    Object.entries(slots).filter(([slot]) => slot !== 'special').map(([slot, options]) => [slot, options[0]]),
  );
  const usable = (slot: string, weapon?: Item) => (slots[slot] ?? []).filter(
    ({ name }) => !CRYSTAL_ARMOUR.test(name) || CRYSTAL_BOW.test(weapon?.name ?? ''),
  );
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
    darts = request.darts.map((id) => {
      dart = id;
      return { id, dps: dps(worn, best.style, best.spell) };
    });
  }
  return {
    kind: kindOf(best.style.type),
    darts,
    worn: Object.fromEntries(Object.entries(worn).filter(([, item]) => item).map(([slot, item]) => [slot, item!.id])),
    twoHanded: Boolean(player.equipment.weapon?.isTwoHanded),
    dps: best.dps,
    maxHit: best.dps > 0 ? calc.getDistribution().getMax() : 0,
    accuracy: best.dps > 0 ? calc.getHitChance() : 0,
    seconds: best.dps > 0 ? full.skills.hp / best.dps : null,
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
  (globalThis as any).postMessage({ id: data.id, results, second });
};
