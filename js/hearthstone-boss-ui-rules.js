(function () {
    "use strict";

    window.SGS = window.SGS || {};

    const { HEARTHSTONE_SKILL_IDS } = window.SGS;

    function getWeaponCount(player) {
        const hsState = player && player.hearthstone ? player.hearthstone : {};
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.length : 0;
        return (player && player.equipment && player.equipment.weapon ? 1 : 0) + extraWeapons;
    }

    function getHearthstoneBossSkillRule(game, localSeat, skillId) {
        if (!game || typeof localSeat !== "number" || !HEARTHSTONE_SKILL_IDS) {
            return null;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.ragnarosJudgement) {
            return {
                minCards: 0,
                maxCards: 0,
                minTargets: 3,
                maxTargets: 3,
                validTargets: game.players.filter((target) => target.alive).map((target) => target.seat)
            };
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.yoggWheel
            || skillId === HEARTHSTONE_SKILL_IDS.magtheridonAbyssRoar
            || skillId === HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire
            || skillId === HEARTHSTONE_SKILL_IDS.kazzakShadow
            || skillId === HEARTHSTONE_SKILL_IDS.kazzakSoul
            || skillId === HEARTHSTONE_SKILL_IDS.jaraxxusInferno
            || skillId === HEARTHSTONE_SKILL_IDS.cthunWhisper
            || skillId === HEARTHSTONE_SKILL_IDS.nzothAbyss
            || skillId === HEARTHSTONE_SKILL_IDS.nzothEssence
            || skillId === HEARTHSTONE_SKILL_IDS.nzothAwaken) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 0,
                validTargets: []
            };
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.magtheridonWake) {
            return {
                minCards: 1,
                maxCards: Math.max(1, game.players[localSeat].hand.length),
                targetCount: 0,
                validTargets: []
            };
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.malchezaarArrowRain) {
            const validTargets = game.players
                .filter((target) => target.alive && target.seat !== localSeat && target.hand.length > 0)
                .map((target) => target.seat);
            return {
                minCards: 0,
                maxCards: 0,
                minTargets: validTargets.length > 0 ? 1 : 0,
                maxTargets: Math.min(3, validTargets.length),
                validTargets
            };
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl) {
            return {
                minCards: 2,
                maxCards: 2,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.jaraxxusLightning) {
            const validTargets = game.players
                .filter((target) => target.alive && target.seat !== localSeat && target.hand.length > 0)
                .map((target) => target.seat);
            return {
                minCards: 0,
                maxCards: 0,
                minTargets: validTargets.length > 1 ? 2 : 0,
                maxTargets: Math.min(2, validTargets.length),
                validTargets
            };
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.jaraxxusAsh) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        return null;
    }

    function canActivateHearthstoneBossSkill(game, localSeat, skillId) {
        if (!game || game.status !== "playing" || game.pending || game.turn.currentSeat !== localSeat || !HEARTHSTONE_SKILL_IDS) {
            return null;
        }
        const player = game.players[localSeat];
        if (!player) {
            return false;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.ragnarosJudgement) {
            return !player.turnFlags.skillUsage[skillId] && game.players.filter((target) => target.alive).length >= 3;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.yoggWheel) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.magtheridonWake) {
            const hsState = player.hearthstone || {};
            return !hsState.magtheridonAwakened && player.hand.length > 0;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.magtheridonAbyssRoar) {
            const hsState = player.hearthstone || {};
            return !hsState.magtheridonAbyssUsed && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length > 0;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.malchezaarArrowRain) {
            return !player.turnFlags.skillUsage[skillId]
                && game.players.some((target) => target.alive && target.seat !== localSeat && target.hand.length > 0);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl) {
            return !player.turnFlags.skillUsage[skillId]
                && player.hand.length >= 2
                && getWeaponCount(player) > 0
                && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.kazzakShadow) {
            const hsState = player.hearthstone || {};
            return !hsState.kazzakShadowUsed && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.kazzakSoul) {
            const hsState = player.hearthstone || {};
            return !hsState.kazzakSoulUsed
                && player.maxHp > 1
                && (hsState.kazzakBladeCount || 0) >= 6
                && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.jaraxxusLightning) {
            return !player.turnFlags.skillUsage[skillId]
                && player.hand.length > 0
                && game.players.filter((target) => target.alive && target.seat !== localSeat && target.hand.length > 0).length >= 2;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.jaraxxusAsh) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.jaraxxusInferno) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.cthunWhisper) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.nzothAbyss) {
            const sinkCards = player.hearthstone && Array.isArray(player.hearthstone.nzothSinkCards) ? player.hearthstone.nzothSinkCards : [];
            const suitCounts = sinkCards.reduce((map, card) => {
                map[card.suit] = (map[card.suit] || 0) + 1;
                return map;
            }, {});
            const activeSuits = Object.keys(suitCounts).filter((suit) => suitCounts[suit] > 0).length;
            return activeSuits >= 4 || Object.values(suitCounts).some((count) => count >= 2);
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.nzothEssence) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length > 0;
        }
        if (skillId === HEARTHSTONE_SKILL_IDS.nzothAwaken) {
            return player.maxHp > 1 && !(player.hearthstone && player.hearthstone.nzothAwakenUsed);
        }
        return null;
    }

    Object.assign(window.SGS, {
        getHearthstoneBossSkillRule,
        canActivateHearthstoneBossSkill
    });
})();
