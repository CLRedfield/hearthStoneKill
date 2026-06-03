(function () {
    "use strict";

    window.SGS = window.SGS || {};

    const { HEARTHSTONE_SKILL_IDS } = window.SGS;

    function pickSum(cards, target, start = 0, picked = []) {
        if (target === 0) {
            return picked.slice();
        }
        if (target < 0 || start >= cards.length) {
            return null;
        }
        for (let index = start; index < cards.length; index += 1) {
            const result = pickSum(cards, target - cards[index].number, index + 1, picked.concat(cards[index].id));
            if (result) {
                return result;
            }
        }
        return null;
    }

    function chooseHearthstoneBossAiSkillAction(game, seat, helpers) {
        if (!game || typeof seat !== "number" || !helpers || !HEARTHSTONE_SKILL_IDS) {
            return null;
        }
        const { getAttitude, chooseAiDiscardCards, hasSkill } = helpers;
        const player = game.players[seat];
        if (!player || !player.alive) {
            return null;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.ragnarosJudgement) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.ragnarosJudgement]) {
            const targets = game.players
                .filter((item) => item.alive)
                .sort((a, b) => (getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat)) || (a.hp - b.hp) || (b.hand.length - a.hand.length))
                .slice(0, 3)
                .map((item) => item.seat);
            if (targets.length === 3) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.ragnarosJudgement,
                    targetSeats: targets
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggWheel) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.yoggWheel]) {
            const enemyCount = game.players.filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0).length;
            if (enemyCount > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.yoggWheel
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonWake) && !(player.hearthstone && player.hearthstone.magtheridonAwakened)) {
            const cardIds = pickSum(player.hand.slice(), 24);
            if (cardIds && cardIds.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.magtheridonWake,
                    cardIds
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonAbyssRoar) && !(player.hearthstone && player.hearthstone.magtheridonAbyssUsed)) {
            const enemies = game.players.filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0).length;
            if (enemies > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.magtheridonAbyssRoar
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire] && player.hand.length > 0) {
            return {
                type: "activateSkill",
                skillId: HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire
            };
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.malchezaarArrowRain) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.malchezaarArrowRain]) {
            const targets = game.players
                .filter((item) => item.alive && item.seat !== seat && item.hand.length > 0)
                .sort((a, b) => (getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat)) || (b.hand.length - a.hand.length))
                .slice(0, 3)
                .map((item) => item.seat);
            if (targets.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.malchezaarArrowRain,
                    targetSeats: targets
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl] && player.hand.length >= 2) {
            const hsState = player.hearthstone || {};
            const hasWeapon = Boolean(player.equipment && player.equipment.weapon) || (Array.isArray(hsState.extraWeapons) && hsState.extraWeapons.length > 0);
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => a.hp - b.hp || b.hand.length - a.hand.length)[0];
            const cardIds = chooseAiDiscardCards(game, seat, 2);
            if (hasWeapon && target && cardIds.length === 2) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl,
                    cardIds,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.kazzakShadow) && !(player.hearthstone && player.hearthstone.kazzakShadowUsed)) {
            const enemyCount = game.players.filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0).length;
            if (enemyCount > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.kazzakShadow
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.kazzakSoul) && !(player.hearthstone && player.hearthstone.kazzakSoulUsed) && player.maxHp > 1 && ((player.hearthstone && player.hearthstone.kazzakBladeCount) || 0) >= 6) {
            const enemyCount = game.players.filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0).length;
            if (enemyCount > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.kazzakSoul
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.jaraxxusLightning) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.jaraxxusLightning] && player.hand.length > 0) {
            const targets = game.players
                .filter((item) => item.alive && item.seat !== seat && item.hand.length > 0)
                .sort((a, b) => (getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat)) || (b.hand.length - a.hand.length))
                .slice(0, 2)
                .map((item) => item.seat);
            if (targets.length === 2) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.jaraxxusLightning,
                    targetSeats: targets
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.jaraxxusAsh) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.jaraxxusAsh]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => b.hand.length - a.hand.length || a.hp - b.hp)[0];
            if (target) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.jaraxxusAsh,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.jaraxxusInferno) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.jaraxxusInferno]) {
            const enemyCount = game.players.filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0).length;
            if (enemyCount > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.jaraxxusInferno
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunWhisper) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.cthunWhisper]) {
            const hasEnemy = game.players.some((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0);
            if (hasEnemy) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.cthunWhisper
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothAwaken) && player.maxHp > 1 && !(player.hearthstone && player.hearthstone.nzothAwakenUsed) && player.hp <= 2) {
            return {
                type: "activateSkill",
                skillId: HEARTHSTONE_SKILL_IDS.nzothAwaken
            };
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothEssence) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.nzothEssence] && player.hand.length > 0) {
            return {
                type: "activateSkill",
                skillId: HEARTHSTONE_SKILL_IDS.nzothEssence
            };
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothAbyss)) {
            const sinkCards = player.hearthstone && Array.isArray(player.hearthstone.nzothSinkCards) ? player.hearthstone.nzothSinkCards : [];
            const suitCounts = sinkCards.reduce((map, card) => {
                map[card.suit] = (map[card.suit] || 0) + 1;
                return map;
            }, {});
            const canBig = Object.keys(suitCounts).filter((suit) => suitCounts[suit] > 0).length >= 4;
            const canSmall = Object.values(suitCounts).some((count) => count >= 2);
            if (canBig || canSmall) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.nzothAbyss
                };
            }
        }
        return null;
    }

    Object.assign(window.SGS, { chooseHearthstoneBossAiSkillAction });
})();
