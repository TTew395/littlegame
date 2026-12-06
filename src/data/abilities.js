/**
 * Passive Abilities Registry (Emoji-free)
 * Includes all Champions & Raid Bosses:
 * - Karnage: Avatar of Anarchy
 * - ByuN: Micro Jackson
 * - Arix: Cursed Holder
 * - Marius the Gallant: Steadfast Knight
 * - Predator: Yautja Cloak
 * - Solanar the Gleaming: Scholar of Sun
 * - Debt-Bearer Alnith: Marker of Debt
 * - Tethren Dragonsoul: Auric Soul
 * - The Calamitus: Wrongly Created
 * - All 7 Raid Bosses (Antikhonor, Ouroboros, Novok, Ternax, Zander, Allekheiros, Theridine)
 */

import { Registry } from "../engine/Registry.js";

export const ABILITY_LIST = [
  // ==========================================
  // 1. KARNAGE THE ANARCH
  // ==========================================
  {
    id: "avatar_of_anarchy",
    name: "Avatar of Anarchy",
    description:
      "Increases this character's C. DMG by 1 for every 3 points of SPD they have.",
    modifyStats({ stats }) {
      stats.critDmg += Math.floor(stats.spd / 3);
    },
  },

  // ==========================================
  // 2. NEW CHAMPIONS ABILITIES
  // ==========================================
  {
    id: "micro_jackson",
    name: "Micro Jackson",
    description:
      "Receives 15% less damage from AOE attacks. Whenever an ally is attacked, has a 20% chance of reducing incoming damage by 50% (once per attack). Whenever an enemy is attacked, has a 20% chance of joining in with the 2-Barrack Rush skill (does not consume Energy).",
    flags: {
      allyAttackJoinChance: true,
    },
    modifyIncomingDamage({ unit, defender, skill, damage, engine }) {
      let result = damage;
      if (unit && defender && unit.id === defender.id && skill?.targetType === "all_enemies") {
        result *= 0.85;
      }
      if (unit && defender && unit.teamId === defender.teamId) {
        const guardKey = `${engine.turnNumber}-${defender.id}`;
        if (unit.customCounters._microGuardKey !== guardKey) {
          unit.customCounters._microGuardKey = guardKey;
          if (engine.rng() < 0.2) {
            result *= 0.5;
            engine.logPassive(
              `[${unit.name}] Micro Jackson reduces incoming damage to ${defender.name} by 50%!`
            );
          }
        }
      }
      return result;
    },
  },
  {
    id: "cursed_holder",
    name: "Cursed Holder",
    description:
      "Deals 25% more damage when counterattacking. Counterattacks do not cost energy.",
    flags: {
      counterattackDmgMultiplier: 1.25,
    },
    modifyOutgoingDamage({ isCounter, damage }) {
      return isCounter ? damage * 1.25 : damage;
    },
  },
  {
    id: "steadfast_knight",
    name: "Steadfast Knight",
    description:
      "Immune to [Decrease SPD] and speed/Turn Meter reduction effects. Whenever an enemy attempts to place one of these debuffs or switches Form, instantly counterattacks with the Auric Lance skill.",
    immunities: ["spd_down", "windstruck"],
    flags: {
      immuneToTurnMeterReduction: true,
      counterOnSpdDownAttempt: true,
      counterOnEnemyFormSwitch: true,
    },
  },
  {
    id: "yautja_cloak",
    name: "Yautja Cloak",
    description:
      "At the start of battle, has a 50% chance to evade incoming skills (decreases to 0% upon taking their first turn). Each time this character kills an enemy, increases their chance of evasion by 20%, stacking up to 60%. Whenever this character successfully evades an enemy's skill, counterattacks with Wrist Blades.",
    flags: {
      yautjaCloakEvasion: true,
      counterOnEvade: true,
    },
    onBattleStart({ unit, engine }) {
      unit.customCounters.cloakStartEvasionActive = true;
      unit.customCounters.killEvasionBonus = 0;
      unit.customCounters.predatorMovesUsed = {};
      engine.log(
        `[${unit.name}] Yautja Cloak active: 50% Evasion chance before first turn.`,
        "special"
      );
    },
    onTurnStart({ unit }) {
      unit.customCounters.cloakStartEvasionActive = false;
    },
    onKillEnemy({ unit, victim, engine }) {
      const prev = unit.customCounters.killEvasionBonus || 0;
      if (prev < 0.6) {
        unit.customCounters.killEvasionBonus = Math.min(
          0.6,
          Math.round((prev + 0.2) * 100) / 100
        );
        engine.logPassive(
          `[${unit.name}] Yautja Cloak: slaying ${victim.name} permanently increases Evasion by +20% (Kill Bonus: ${Math.round(unit.customCounters.killEvasionBonus * 100)}%).`
        );
      }
    },
  },
  {
    id: "scholar_of_sun",
    name: "Scholar of Sun",
    cannotBeBlocked: true,
    description:
      "Once per battle, if this character is dead, when their last living ally dies, instantly revives this character with 75% HP, 75% energy, places a [Magma Shield] buff equal to 300% of their MAX HP (reflects 100% damage taken), and grants an Instant Turn. Whenever a character gets an Extra Turn, Instant Turn, or receives a buff, has a 20% chance of counterattacking with Solar Nova.",
    flags: {
      counterOnEnemyExtraTurnOrBuff: true,
      scholarOfSunRevive: true,
    },
    onBattleStart({ unit, engine }) {
      unit.customCounters.scholarOfSunRevived = false;
      engine.log(
        `[${unit.name}] Scholar of Sun active: will revive at 75% HP & 75% Energy with a 300% MAX HP [Magma Shield] and an Instant Turn when all allies fall, and has a 20% chance to counterattack with [Solar Nova] on buffs/Extra Turns.`,
        "special"
      );
    },
    tryReviveSolanar({ solanar, engine }) {
      if (
        !solanar ||
        solanar.currentHp > 0 ||
        solanar.blockRevive ||
        solanar.customCounters?.scholarOfSunRevived
      ) {
        return false;
      }
      const remainingLivingOnTeam = engine.units.filter(
        (u) => u.teamId === solanar.teamId && !u.isSummon && u.currentHp > 0
      );
      if (remainingLivingOnTeam.length > 0) {
        return false;
      }
      solanar.customCounters.scholarOfSunRevived = true;
      solanar._justRevivedProtectThisSkill = true;
      solanar.statuses = (solanar.statuses || []).filter(
        (s) =>
          ![
            "stun",
            "sleep",
            "freeze",
            "frozen",
            "block_passive_skills",
            "seal",
          ].includes(s.id)
      );
      solanar.currentHp = Math.max(
        1,
        Math.round(solanar.effectiveMaxHp * 0.75)
      );
      solanar.currentEnergy = Math.max(
        solanar.currentEnergy,
        Math.round(solanar.maxEnergy * 0.75)
      );
      const magmaShieldVal = Math.round(solanar.effectiveMaxHp * 3.0);
      solanar.magmaShieldHp = (solanar.magmaShieldHp || 0) + magmaShieldVal;
      engine.statusManager.applyStatus(solanar, solanar, "magma_shield", {
        duration: 3,
      });
      solanar.turnMeter = 1000;
      engine.logPassive(
        `[${solanar.name}] Scholar of Sun activates! With all allies fallen, ${solanar.name} revives with ${solanar.currentHp} HP (75% MAX HP), ${solanar.currentEnergy} Energy (75% MAX EN), a ${magmaShieldVal} HP [Magma Shield] (100% Reflect), and an Instant Turn!`
      );
      engine.grantExtraTurn(solanar, { suppressReactions: true });
      return true;
    },
    onDeath({ unit, engine }) {
      if (unit.blockRevive || unit.customCounters?.scholarOfSunRevived) return;
      const remainingLivingAllies = engine.units.filter(
        (u) =>
          u.teamId === unit.teamId &&
          u.id !== unit.id &&
          !u.isSummon &&
          u.currentHp > 0
      );
      if (remainingLivingAllies.length === 0) {
        this.tryReviveSolanar({ solanar: unit, engine });
      } else {
        engine.logPassive(
          `[${unit.name}] Scholar of Sun is dormant — ${unit.name} will revive at 75% HP & 75% Energy with an Instant Turn when the last living ally falls.`
        );
      }
    },
    onAllyKilled({ unit, engine }) {
      if (unit.currentHp <= 0) {
        this.tryReviveSolanar({ solanar: unit, engine });
      }
    },
  },
  {
    id: "marker_of_debt",
    name: "Marker of Debt",
    description:
      "Whenever this character attacks, has a 50% chance (+5% per Blood-Due stack on enemy team, up to +25%) to place a random 1-turn debuff ([Poison], [Burn], [Hemorrhage], [Acidic], [Windstruck], [Bleed], [Decay]). Whenever a debuff is placed on any enemy, also places 1 stack of [Blood-Due] (unresistable, max 15 on enemy team). Takes 3% less damage per [Blood-Due] on attacker (up to 15%). Heals by 4% of ATK per [Blood-Due] on target when attacking. When killed, deals True Damage equal to 5% MAX HP per [Blood-Due] (up to 25%), cleanses all statuses/Blood-Due from all units, and heals everyone by 25% MAX HP (once per round).",
    flags: {
      markerOfDebtOnHit: true,
      applyBloodDueOnDebuff: true,
    },
    modifyIncomingDamage({ unit, attacker, defender, damage, engine }) {
      if (unit && defender && unit.id !== defender.id) return damage;
      if (!attacker) return damage;
      const stacks = engine.statusManager.getStacks(attacker, "blood_due");
      if (stacks <= 0) return damage;
      const red = Math.min(0.15, stacks * 0.03);
      return damage * (1 - red);
    },
    onDeath({ unit, engine }) {
      if (unit.customCounters.markerDeathTriggered) return;
      unit.customCounters.markerDeathTriggered = true;
      engine.log(
        `[${unit.name}] Marker of Debt triggers final reckoning upon death!`,
        "crit"
      );

      for (const e of engine.getLivingEnemiesOf(unit)) {
        const stacks = engine.statusManager.getStacks(e, "blood_due");
        if (stacks > 0) {
          const pct = Math.min(0.25, stacks * 0.05);
          const dmg = Math.max(1, Math.floor(e.effectiveMaxHp * pct));
          engine.dealTrueDamage(
            e,
            dmg,
            `Marker of Debt Death Reckoning (${stacks} Blood-Due)`
          );
        }
      }

      for (const u of engine.getLivingUnits()) {
        u.statuses = [];
        u.shieldHp = 0;
        const heal = Math.max(1, Math.floor(u.effectiveMaxHp * 0.25));
        u.currentHp = Math.min(u.effectiveMaxHp, u.currentHp + heal);
      }
      engine.log(
        "Marker of Debt removes all buffs, debuffs, and [Blood-Due] stacks from all units and heals everyone by 25% MAX HP.",
        "heal"
      );
    },
  },
  {
    id: "auric_soul",
    name: "Auric Soul",
    cannotBeBlocked: true,
    description:
      "Allies take 10% less damage against enemies under [Burn] debuffs and deal 10% more damage against enemies under [Burn] debuffs. [Burn] debuffs placed on allies heal them by 5% MAX HP instead of damaging them.",
    flags: {
      auricSoulTeamBurnAura: true,
    },
    modifyIncomingDamage({ attacker, damage, engine }) {
      if (attacker && engine.statusManager.hasStatus(attacker, "burn")) {
        return damage * 0.9;
      }
      return damage;
    },
  },
  {
    id: "wrongly_created",
    name: "Wrongly Created",
    description:
      "Immune to [Decrease ATK] debuffs. Critical hits from this character deal double damage (2.0x) instead.",
    immunities: ["atk_down"],
    flags: {
      fixedCritMultiplier: 2.0,
      doubleCritDamage: true,
    },
  },

  // ==========================================
  // 3. UNIVERSAL / BOSS IMMUNITY TRAITS
  // ==========================================
  {
    id: "almighty_immunity",
    name: "Almighty Immunity",
    cannotBeBlocked: true,
    description:
      "Skills that deal damage based on ENEMY MAX HP cannot exceed 10% of the boss's MAX HP. Immune to [Stun], [Sleep], [Freeze], [Frozen], [Provoke], [Block Passive Skills] and [Heart-Melt] debuffs. Also immune to Turn skipping effects, Turn Meter reduction effects and [Block Passive Skills] debuffs.",
    immunities: [
      "stun",
      "sleep",
      "freeze",
      "frozen",
      "provoke",
      "block_passive_skills",
      "heart_melt",
    ],
    flags: {
      capEnemyMaxHpScalingPct: 0.1,
      immuneToTurnMeterReduction: true,
      immuneToTurnSkip: true,
      immuneToHpSwap: true,
    },
  },
  {
    id: "molten_immunity",
    name: "Molten Immunity",
    cannotBeBlocked: true,
    description:
      "Skills that deal damage based on ENEMY MAX HP cannot exceed 10% of the boss's MAX HP. Immune to [Stun], [Sleep], [Freeze], [Frozen], [Provoke], [Block Passive Skills], [Heart-Melt], [Decrease ATK], [Decrease DEF], [Decrease SPD], and ATK reduction debuffs. Turn Meter reduction effects are decreased by 50% when used on Ternax.",
    immunities: [
      "stun",
      "sleep",
      "freeze",
      "frozen",
      "provoke",
      "block_passive_skills",
      "heart_melt",
      "atk_down",
      "def_down",
      "spd_down",
    ],
    flags: {
      capEnemyMaxHpScalingPct: 0.1,
      turnMeterReductionMultiplier: 0.5,
      immuneToTurnSkip: true,
      immuneToHpSwap: true,
    },
  },

  // ==========================================
  // 4. RAID BOSS ABILITIES
  // ==========================================
  {
    id: "master_of_legions",
    name: "Master of Legions",
    description:
      "When Antikhonor joins the battle and at the end of each turn, applies 8 stacks of War Armor (each stack decreases damage taken by 4%). Whenever an enemy attacks Antikhonor, reduces War Armor by 1 (once per skill). When War Armor is fully depleted, deals 10% MAX HP damage to Antikhonor and delays action by 20%. When attacked while not under War Armor, takes 1% MAX HP True Damage (once per skill). Resets War Armor to 8 at the end of Antikhonor's turn.",
    onBattleStart({ unit, engine }) {
      engine.statusManager.setStatusStacks(unit, "war_armor", 8, { isProtected: true });
      engine.log(
        `[${unit.name}] Master of Legions: 8 stacks of War Armor applied.`,
        "special"
      );
    },
    onTurnEnd({ unit, engine }) {
      engine.statusManager.setStatusStacks(unit, "war_armor", 8, { isProtected: true });
      engine.clearGlobalStatus("glory");
      engine.log(
        `[${unit.name}] Master of Legions resets War Armor to 8 at end of turn (all Glory stacks cleared).`,
        "special"
      );
    },
    onAfterSkillAttacked({ attacker, defender, engine }) {
      if (defender.currentHp <= 0) return;

      const currentArmor = engine.statusManager.getStacks(defender, "war_armor");
      let gloryReduction = 0;

      if (engine.statusManager.hasStatus(attacker, "glory")) {
        engine.statusManager.addStacks(attacker, "glory", 1);
        gloryReduction = engine.statusManager.getStacks(attacker, "glory");
        engine.logPassive(
          `${attacker.name}'s Glory rises to ${gloryReduction} stack(s).`
        );
      }

      if (currentArmor > 0) {
        const totalStackReduction = 1 + gloryReduction;
        const newStacks = Math.max(0, currentArmor - totalStackReduction);
        engine.statusManager.setStatusStacks(defender, "war_armor", newStacks, {
          isProtected: true,
        });
        engine.logPassive(
          `${defender.name}'s War Armor loses ${currentArmor - newStacks} stack(s) -> ${newStacks} remaining.`
        );

        if (newStacks === 0) {
          const shatterDmg = Math.max(1, Math.floor(defender.effectiveMaxHp * 0.1));
          engine.dealTrueDamage(defender, shatterDmg, "War Armor Depletion (10% MAX HP)");
          engine.modifyTurnMeter(defender, -0.2, { bypassImmunity: true });
          engine.clearGlobalStatus("glory");
          engine.logPassive(
            `[SHATTER] ${defender.name}'s War Armor depleted! Took ${shatterDmg} damage, action delayed by 20%, and all Glory stacks vanished.`
          );
        }
      } else {
        const bonusTrueDmg = Math.max(1, Math.floor(defender.effectiveMaxHp * 0.01));
        engine.dealTrueDamage(defender, bonusTrueDmg, "Exposed Core (1% MAX HP True DMG)");
      }
    },
  },
  {
    id: "brood_queen",
    name: "Brood Queen",
    description:
      "Whenever Ouroboros is attacked, spawns 1 Swarm Spawn (once per turn, max 4 alive). At start of Ouroboros's turn, consumes 1 Swarm Spawn to permanently increase ATK by 10% (stacking). Starts with Evolution Counter = 8; each Swarm Spawn defeated decreases it by 1. At 0, reduces Ouroboros's DEF to 5 for 2 turns, decreases SPD to 60, and resets Evolution Counter to 8.",
    onBattleStart({ unit, engine }) {
      unit.customCounters.evolutionCounter = 8;
      unit.customCounters.spawnedThisTurn = false;
      engine.log(`[${unit.name}] Brood Queen Evolution Counter initialized to 8.`, "special");
    },
    modifyStats({ unit, stats, engine }) {
      const broodStacks = engine.statusManager.getStacks(unit, "brood_atk_boost");
      if (broodStacks > 0) {
        stats.atk = Math.round(stats.atk * (1 + 0.1 * broodStacks) * 10) / 10;
      }
      if (engine.statusManager.hasStatus(unit, "evolution_vulnerability")) {
        stats.def = 5;
        stats.spd = 60;
      }
    },
    onTurnStart({ unit, engine }) {
      unit.customCounters.spawnedThisTurn = false;
      const aliveSpawns = engine
        .getLivingAlliesOf(unit)
        .filter((a) => a.templateId === "swarm_spawn");

      if (aliveSpawns.length > 0) {
        const sacrificed = aliveSpawns[0];
        sacrificed.currentHp = 0;
        sacrificed.turnMeter = 0;
        engine.statusManager.applyStatus(unit, unit, "brood_atk_boost", {
          stacks: 1,
          isProtected: true,
          silent: true,
        });
        const stacks = engine.statusManager.getStacks(unit, "brood_atk_boost");
        engine.log(
          `[${unit.name}] Brood Queen consumes ${sacrificed.name} -> Permanent ATK increased by +${stacks * 10}%.`,
          "special"
        );
      }
    },
    onAfterSkillAttacked({ defender, engine }) {
      if (defender.currentHp <= 0) return;
      if (defender.customCounters.spawnedThisTurn) return;

      const aliveSpawns = engine
        .getLivingAlliesOf(defender)
        .filter((a) => a.templateId === "swarm_spawn");

      if (aliveSpawns.length < 4) {
        defender.customCounters.spawnedThisTurn = true;
        engine.spawnSwarmMinion(defender.teamId);
        engine.logPassive(
          `[${defender.name}] Brood Queen spawns a Swarm Spawn in response to the attack.`
        );
      }
    },
  },
  {
    id: "queens_spawn",
    name: "Queen's Spawn",
    description:
      "When this unit is killed, deals damage to all allies equal to 20% of this unit's MAX HP and applies 1 stack of [Vulnerability] on them for 4 turns (cannot be blocked, resisted, or removed). Also decreases Ouroboros's Evolution Counter by 1.",
    onDeath({ unit, engine }) {
      const allies = engine.getLivingAlliesOf(unit);
      const splashDmg = Math.max(1, Math.floor(unit.effectiveMaxHp * 0.2));

      allies.forEach((ally) => {
        engine.dealTrueDamage(ally, splashDmg, "Queen's Spawn Deathburst");
        engine.statusManager.applyStatus(unit, ally, "vulnerability", {
          duration: 4,
          stacks: 1,
          isProtected: true,
          bypassImmunity: true,
        });

        if (ally.templateId === "ouroboros_the_swarm" && ally.currentHp > 0) {
          ally.customCounters.evolutionCounter = Math.max(
            0,
            (ally.customCounters.evolutionCounter ?? 8) - 1
          );
          engine.log(
            `[${ally.name}] Evolution Counter drops to ${ally.customCounters.evolutionCounter}/8.`,
            "status"
          );
          if (ally.customCounters.evolutionCounter === 0) {
            ally.customCounters.evolutionCounter = 8;
            ally.baseStats.spd = 60;
            engine.statusManager.applyStatus(ally, ally, "evolution_vulnerability", {
              duration: 2,
              isProtected: true,
              bypassImmunity: true,
            });
            engine.log(
              `[MOLT] [${ally.name}] Evolution Counter reached 0! DEF reduced to 5 for 2 turns, SPD reduced to 60, and counter reset to 8.`,
              "crit"
            );
          }
        }
      });
    },
  },
  {
    id: "gravewalker",
    name: "Gravewalker",
    description:
      "When Novok takes a turn, revives one random dead ally with 30% HP and 50% energy. For each living ally, Novok takes 5% less damage (up to 20%) and deals 10% more damage (up to 40%). Whenever an ally is killed, Novok takes True Damage equal to 20% of their MAX HP.",
    onBattleStart({ unit, engine }) {
      const allies = engine.getLivingAlliesOf(unit).filter((a) => a.id !== unit.id);
      if (allies.length === 0) {
        engine.spawnCharacter("grave_acolyte", unit.teamId);
        engine.spawnCharacter("grave_acolyte", unit.teamId);
        engine.log(
          `[${unit.name}] Gravewalker raises 2 Crypt Acolytes from the catacombs.`,
          "special"
        );
      }
    },
    onTurnStart({ unit, engine }) {
      const deadAllies = engine.units.filter(
        (u) =>
          u.teamId === unit.teamId &&
          u.id !== unit.id &&
          !u.isSummon &&
          u.currentHp <= 0 &&
          !u.blockRevive
      );
      if (deadAllies.length > 0) {
        const revived = deadAllies[Math.floor(engine.rng() * deadAllies.length)];
        revived.currentHp = Math.max(1, Math.floor(revived.effectiveMaxHp * 0.3));
        revived.currentEnergy = Math.floor(revived.maxEnergy * 0.5);
        revived.turnMeter = 300;
        engine.log(
          `[${unit.name}] Gravewalker revives ${revived.name} at 30% HP (${revived.currentHp} HP) and 50% Energy.`,
          "heal"
        );
      }
    },
    modifyOutgoingDamage({ attacker, damage, engine }) {
      const livingAllies = engine
        .getLivingAlliesOf(attacker)
        .filter((a) => a.id !== attacker.id).length;
      const bonusPct = Math.min(0.4, livingAllies * 0.1);
      return damage * (1 + bonusPct);
    },
    modifyIncomingDamage({ unit, defender, damage, engine }) {
      if (unit && defender && unit.id !== defender.id) return damage;
      const livingAllies = engine
        .getLivingAlliesOf(defender)
        .filter((a) => a.id !== defender.id).length;
      const redPct = Math.min(0.2, livingAllies * 0.05);
      return damage * (1 - redPct);
    },
    onAllyKilled({ unit, deadAlly, engine }) {
      if (unit.currentHp <= 0) return;
      const backlash = Math.max(1, Math.floor(deadAlly.effectiveMaxHp * 0.2));
      engine.dealTrueDamage(
        unit,
        backlash,
        `Gravewalker Bond (${deadAlly.name} slain)`
      );
    },
  },
  {
    id: "lethal_lava",
    name: "Lethal Lava",
    description:
      "Whenever Ternax receives a [Burn] debuff, instantly removes it and heals Ternax by 10% of MAX HP. When attacking enemies under [Hex], ignores 50% DEF, [Block Damage], [Shield], and [Unkillable] buffs. Regenerates 5 Energy whenever any character takes damage from [Burn] debuffs.",
  },
  {
    id: "genius_foresight",
    name: "Genius's Foresight",
    description:
      "Tracks Transmutation Counter (starts at 0, increases by enemy Energy spent). At 600, grants Zander an Instant Turn and casts Mode: Evolution. Whenever Zander's HP drops below 75% / 50% / 25% thresholds, delays his action by 50% and heals all enemies by 25% of Zander's MAX HP.",
    onBattleStart({ unit, engine }) {
      unit.customCounters.transmutation = 0;
      unit.customCounters.termination = 8;
      unit.customCounters.evolutionDamageTaken = 0;
      unit.customCounters.hpThresholdsTriggered = {};
      engine.log(
        `[${unit.name}] Genius's Foresight records Transmutation Counter (0/600).`,
        "special"
      );
    },
  },
  {
    id: "foresights_rage",
    name: "Foresight's Rage",
    description:
      "Replaces Transmutation Counter with Termination Counter (set to 8). Decreases by 1 each time Zander takes a turn in Evolution state. At 0, activates Cyclicity: Alpha Scepter and returns Zander to Base Form.",
  },
  {
    id: "forever_waiting",
    name: "Forever Waiting",
    description:
      "Each time Allekheiros is attacked, reduces damage taken by 10% (stacks up to 90%) and resets on Allekheiros's turn. Does not occur while in the Ten Thousand Years Silent charging state (instead counters with Sweep the Field and reduces next Flectere damage by 5% per counter, up to 50%).",
    onTurnStart({ unit, engine }) {
      engine.statusManager.removeStatus(unit, "forever_waiting_guard", {
        forceProtected: true,
      });
    },
    onAfterSkillAttacked({ defender, engine }) {
      if (defender.currentHp <= 0) return;

      if (engine.statusManager.hasStatus(defender, "silent_charging")) {
        defender.customCounters.chargingCounters = Math.min(
          10,
          (defender.customCounters.chargingCounters || 0) + 1
        );
        const penaltyPct = defender.customCounters.chargingCounters * 5;
        engine.logPassive(
          `[${defender.name}] counters from Ten Thousand Years Silent with [Sweep the Field]! (Next Flectere damage reduced by ${penaltyPct}%)`
        );
        engine.executeCounterSkill(defender, "sweep_the_field");
      } else {
        engine.statusManager.applyStatus(
          defender,
          defender,
          "forever_waiting_guard",
          { stacks: 1, isProtected: true }
        );
      }
    },
  },
  {
    id: "godspawn",
    name: "Godspawn",
    description:
      "Theridine has 16 HP bars of 100 HP each (MAX HP per bar is considered 100). Whenever one of Theridine's HP bars is depleted, grants all enemies a communal Shield equal to 5x Theridine's ATK (or 10x ATK per additional charging bar broken during Im Anfang War die Tat). Stacks.",
    onBattleStart({ unit, engine }) {
      unit.customCounters.hpBarsRemaining = 16;
      unit.customCounters.maxHpBars = 16;
      unit.customCounters.chargingBarsRemaining = 0;
      unit.customCounters.maxChargingBars = 7;
      unit.customCounters.chargingCurrentHp = 0;
      unit.customCounters.chargingBarMaxHp = unit.effectiveMaxHp || 100;
      unit.customCounters.chargingReactionsLeft = 0;
      engine.log(
        `[${unit.name}] Godspawn manifests with 16 Sacred Health Bars (${unit.effectiveMaxHp || 100} HP per bar).`,
        "special"
      );
    },
  },
  {
    id: "luck_is_on_my_side",
    name: "Luck Is On My Side",
    flags: {
      innateEvadeChance: 0.1,
      convertHitsToWeakHitsChance: 0.25,
      spartanTeamUp: true,
      spartanBigHitEvade: true,
    },
    description:
      "[Passive Effect] When attacked, has a 25% chance of converting normal, strong and critical hits to weak hits (30% reduced damage). Has a 10% chance of Evading an enemy skill and all associated effects. Whenever this Champion attacks or counterattacks, all Fred-104s, Kelly-087s and Linda-034s will join in with their basic skills.\n[Active Effect] Cooldown: 3 turns. When receiving damage greater than 30% of this Champion's MAX HP, will Evade the skill and all associated effects. Then grants an Instant Turn.\n[Spartan Unity]\n1 Spartan Ally: Also decreases the cooldown of this Champion's skills by 1 turn.\n2 Spartan Allies: Also boosts the Turn Meter of all allies, including this Champion, by 25%.\n3 Spartan Allies: Fully heals this Champion, then instantly activates the Battle Fire skill without placing it on cooldown.",
  },
  {
    id: "defensive_bulwark",
    name: "Defensive Bulwark",
    flags: {
      spartanTeamUp: true,
      defensiveBulwarkDamageShare: true,
      spartanBigHitArmorUp: true,
    },
    description:
      "[Passive Effect] Whenever an ally receives damage, this Champion will receive 25% of the damage instead. Heals this Champion by 20% of their DEF each time they take damage.\n[Spartan Unity]\n1 Spartan Ally: This Champion receives 50% of damage taken and heals by 45% of their DEF.\n2 Spartan Allies: Also places a [Shield] buff on this Champion and the attacked ally.\n3 Spartan Allies: Also counterattacks with the Countermand skill.\nWhenever this Champion attacks or counterattacks, all John-117s, Kelly-087s and Linda-034s will join in with their basic skills.\n[Active Effect] Whenever this Champion receives damage greater than 30% of their MAX HP, instantly activates the Armor Up skill without placing it on cooldown.",
  },
  {
    id: "guarded_and_ready",
    name: "Guarded and Ready",
    flags: {
      spartanTeamUp: true,
      guardedReadyShieldEcho: true,
      guardedReadyEmergencyStoneSkin: true,
    },
    description:
      "[Passive Effect] Whenever an ally under a [Shield] buff placed by this Champion takes damage, heals them by 50% of the damage taken. Whenever this Champion attacks or counterattacks, all John-117s, Fred-104s and Linda-034s will join in with their basic skill.\n[Active Effect] Cooldown: 4 turns. Whenever an ally drops below 50% HP, removes all debuffs from them and places a [Stone Skin] buff on them for 1 turn.",
  },
  {
    id: "pinpoint_accuracy",
    name: "Pinpoint Accuracy",
    flags: {
      spartanTeamUp: true,
      immuneToCritFromLowerAtk: true,
      ignoreDefAgainstLowerAtk: true,
      healOnDamageDealtPct: 0.25,
    },
    description:
      "This Champion cannot receive critical hits from enemies whose ATK is lower than this Champion's. This Champion's hits will ignore 20% DEF of each target whose ATK is lower than this Champion's. Heals this Champion by 25% of damage inflicted. Whenever this Champion attacks or counterattacks, all John-117s, Fred-104s and Kelly-087s will join in with their basic skill.",
  },
  {
    id: "hatred_incarnate",
    name: "Hatred Incarnate",
    flags: {
      healOnDamageDealtPct: 0.1,
      trueDamageAgainstLeech: true,
    },
    description:
      "Heals by 10% of damage dealt when attacking. When attacking enemies under a [Leech] debuff, will deal True Damage.",
  },
  {
    id: "isolated_lunacy",
    name: "Isolated Lunacy",
    description:
      "When attacked, increases this character's DEF by 5% (up to 100%).",
    onBattleStart({ unit }) {
      unit.customCounters.isolatedLunacyBonusPct = 0;
    },
    modifyStats({ unit, stats }) {
      const bonus = Math.min(1.0, unit.customCounters?.isolatedLunacyBonusPct || 0);
      if (bonus > 0) {
        stats.def = Math.round(stats.def * (1 + bonus) * 10) / 10;
      }
    },
    onAfterSkillAttacked({ defender, engine }) {
      if (defender.currentHp <= 0) return;
      const prev = defender.customCounters?.isolatedLunacyBonusPct || 0;
      if (prev < 1.0) {
        const next = Math.min(1.0, Math.round((prev + 0.05) * 100) / 100);
        defender.customCounters.isolatedLunacyBonusPct = next;
        engine.logPassive(
          `[${defender.name}] Isolated Lunacy increases DEF by +5% (Total: +${Math.round(next * 100)}% DEF).`
        );
      }
    },
  },
  {
    id: "concealment_of_faith",
    name: "Concealment of Faith",
    flags: {
      concealmentOfFaith: true,
    },
    description:
      "Whenever an enemy receives a buff, has a 20% chance of instantly stealing it. When an ally receives a debuff, has a 15% chance of instantly reflecting it. If this occurs, activates the To Secure skill. This will deal 50% of normal damage.",
  },
  {
    id: "engineer_of_legend",
    name: "Engineer of Legend",
    description:
      "For every turn taken in battle, increases the Cosmic Engineer's SPD, HP, DEF and ATK by 1%. Stacks up to 10%.",
    onBattleStart({ unit }) {
      unit.customCounters.engineerTurnsStacks = 0;
    },
    onTurnStart({ unit, engine }) {
      const prev = unit.customCounters?.engineerTurnsStacks || 0;
      if (prev < 10) {
        const next = Math.min(10, prev + 1);
        unit.customCounters.engineerTurnsStacks = next;
        const prevMax = unit.effectiveMaxHp || unit.baseMaxHp || 80;
        const baseEffective = Math.max(
          1,
          Math.floor(unit.baseMaxHp * (1 - (unit.destroyedHpPct || 0) / 100))
        );
        const newMax = Math.max(1, Math.round(baseEffective * (1 + 0.01 * next)));
        const hpDelta = Math.max(0, newMax - prevMax);
        unit.effectiveMaxHp = newMax;
        if (unit.currentHp > 0 && hpDelta > 0) {
          unit.currentHp = Math.min(unit.effectiveMaxHp, unit.currentHp + hpDelta);
        }
        engine.logPassive(
          `[${unit.name}] Engineer of Legend: +${next}% SPD, HP, DEF and ATK (${next}/10).`
        );
      }
    },
    modifyStats({ unit, stats }) {
      const stacks = Math.min(10, unit.customCounters?.engineerTurnsStacks || 0);
      if (stacks > 0) {
        const mult = 1 + 0.01 * stacks;
        stats.spd = Math.round(stats.spd * mult);
        stats.def = Math.round(stats.def * mult * 10) / 10;
        stats.atk = Math.round(stats.atk * mult * 10) / 10;
        stats.hp = Math.round(stats.hp * mult);
        stats.maxHp = stats.hp;
      }
    },
  },
  {
    id: "glinting_savior",
    name: "Glinting Savior",
    description:
      "Whenever an ally receives a fatal hit, this character receives the damage instead. Can occur once every 4 turns that this character takes. This character cannot be killed by this ability.",
    onBattleStart({ unit }) {
      unit.customCounters.glintingSaviorCooldown = 0;
    },
    onTurnStart({ unit }) {
      if ((unit.customCounters?.glintingSaviorCooldown || 0) > 0) {
        unit.customCounters.glintingSaviorCooldown -= 1;
      }
    },
  },
  {
    id: "forefathers_brilliance",
    name: "Forefather's Brilliance",
    description:
      "Every 9 turns taken between all allies and enemies, applies a [Buff Spread] effect, equalizing all buffs across all allies. All damage received by all allies is reduced by 50%; this character receives that damage instead. Upon receiving a fatal blow (4-turn cooldown in this form), preempts the hit, places [Revive on Death] for 1 turn, swaps to Alternate Form, grants an Instant Turn, and fully heals and restores energy. Asgardian Allegiance (1 Asgard Ally): Increases damage dealt by all allies by 20% for 2 turns whenever this character receives a fatal hit.",
    onBattleStart({ unit }) {
      unit.customCounters.odinGlobalTurnCount = 0;
      unit.customCounters.odinTransformCooldown = 0;
    },
  },
  {
    id: "forefathers_judgement",
    name: "Forefather's Judgement",
    description:
      "After 4 turns, or when this character is killed, deals an instance of damage to all enemies, transforms back into Base Form, and places a [Stun] debuff on them for 1 turn (cannot be resisted or blocked). Every 9 turns taken by all allies and enemies, applies a [Debuff Spread] effect across the enemy team. When attacking out of turn, ignore DEF is increased by 50% (additive). Asgardian Allegiance (1 Asgard Ally): Allies attacking out of turn deal 10% more damage. (2 Asgard Allies): Allied out-of-turn attacks cannot be evaded, and their debuffs and instant effects cannot be blocked.",
  },
  {
    id: "guardian_of_asgard",
    name: "Guardian of Asgard",
    description:
      "For each hit landed, increases the damage dealt by this character's next attacks by 3% (stacks up to 30%). Upon reaching the cap, instantly activates Sky Rupture and resets the damage boost to 0%. Asgardian Allegiance (1 Asgard Ally): Damage increase can stack up to 60%.",
    onBattleStart({ unit }) {
      unit.customCounters.thorDamageBoostPct = 0;
    },
  },
  {
    id: "atomic_dissolution",
    name: "Atomic Dissolution",
    description:
      "At the start of battle, records all enemy types and becomes immune to one random type among them (rotates at the start of any turn). Whenever Atom is attacked by a non-immune type, restores 15 Energy to Atom.",
  },
  {
    id: "atomic_dissolution_p2",
    name: "Atomic Dissolution (Part 2)",
    description:
      "Records all enemy types, rotating immunity to one type each turn and restoring 15 Energy when hit by non-immune types. Randomly picks one other type to be weak against. Each attack increases Atom's next attack damage by 10% (stacking); removed when hit by a weakness type.",
  },
  {
    id: "atomic_dissolution_p3",
    name: "Atomic Dissolution (Complete)",
    description:
      "Rotates type immunity, restores 15 Energy on non-immune hits, and stacks +10% damage per attack (reset by weakness hits). Receives 80% less damage from all non-weakness types (cannot be bypassed). At phase start, summons one Electronucleus per enemy.",
  },
  {
    id: "atomic_dissolution_desp",
    name: "Atomic Dissolution (Desperation)",
    description:
      "Uses Complete Fusion before any enemy takes a turn. Dispels all weaknesses; gains the weakness type of any skill that attacks it (max 10). Receives no damage from attacks whose type it is not weak to.",
  },
  {
    id: "electron_uncertainty",
    name: "Electron Uncertainty (Complete)",
    description:
      "Upon spawning, absorbs one random type weakness from Atom and takes 200% damage from that type. When killed, adds the killing attack's type to Atom. Acts when Atom acts and is destroyed when Atom exits Complete phase.",
  },
];

export function registerAllAbilities() {
  ABILITY_LIST.forEach((ab) => Registry.registerAbility(ab));
}
