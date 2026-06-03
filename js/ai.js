(function () {
    "use strict";

    window.SGS = window.SGS || {};

    const {
        CARD_META,
        HEARTHSTONE_SKILL_IDS,
        hasSkill,
        isRed,
        isBlack,
        isCardSource,
        getValidTargetSeats,
        getPlayableModesForCard,
        cardCanRespond,
        chooseHearthstoneBossAiSkillAction,
        normalizeBattleModeId,
        getIdentityAttitudeValue
    } = window.SGS;

    function getBattleModeId(game) {
        return normalizeBattleModeId(game && game.battleMode ? game.battleMode : "identity");
    }

    function isAlly(game, seatA, seatB) {
        const a = game.players[seatA];
        const b = game.players[seatB];
        if (!a || !b) {
            return false;
        }
        if (getBattleModeId(game) === "2v2") {
            return a.identity === b.identity && (a.identity === "tiger" || a.identity === "dragon");
        }
        if (a.identity === "lord" || a.identity === "loyalist") {
            return b.identity === "lord" || b.identity === "loyalist";
        }
        return a.identity === "rebel" && b.identity === "rebel";
    }

    function getAttitude(game, seatA, seatB) {
        if (seatA === seatB) {
            return 10;
        }
        const a = game.players[seatA];
        const b = game.players[seatB];
        if (!a || !b || !a.alive || !b.alive) {
            return 0;
        }
        return getIdentityAttitudeValue(getBattleModeId(game), a.identity, b.identity);
    }

    function pickAiEnemyWithMostCards(game, seat) {
        const enemies = game.players
            .filter((player) => player.alive && player.seat !== seat && getAttitude(game, seat, player.seat) < 0 && player.hand.length > 0)
            .sort((a, b) => b.hand.length - a.hand.length || a.hp - b.hp);
        return enemies.length > 0 ? enemies[0].seat : null;
    }

    function countShaSourceCards(player) {
        if (!player || !Array.isArray(player.hand)) {
            return 0;
        }
        return player.hand.filter((card) => card && isCardSource(card.name, "sha")).length;
    }

    function getEquipmentCardCount(player) {
        if (!player || !player.equipment) {
            return 0;
        }
        const hsState = player.hearthstone || {};
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.filter(Boolean).length : 0;
        const extraMounts = Array.isArray(hsState.mounts) ? hsState.mounts.filter(Boolean).length : 0;
        return (player.equipment.weapon ? 1 : 0)
            + (player.equipment.armor ? 1 : 0)
            + (player.equipment.mount ? 1 : 0)
            + extraWeapons
            + extraMounts;
    }

    function countEquippedCardsBySuit(player, suit) {
        if (!player || !suit) {
            return 0;
        }
        let count = 0;
        if (player.equipment && player.equipment.weapon && player.equipment.weapon.suit === suit) {
            count += 1;
        }
        if (player.equipment && player.equipment.armor && player.equipment.armor.suit === suit) {
            count += 1;
        }
        if (player.equipment && player.equipment.mount && player.equipment.mount.suit === suit) {
            count += 1;
        }
        const hsState = player.hearthstone || {};
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons : [];
        const extraMounts = Array.isArray(hsState.mounts) ? hsState.mounts : [];
        count += extraWeapons.filter((card) => card && card.suit === suit).length;
        count += extraMounts.filter((card) => card && card.suit === suit).length;
        return count;
    }

    function getCardKeepValue(game, seat, card) {
        const player = game.players[seat];
        const base = {
            tao: 10,
            shan: 7,
            sha: 6,
            hs_healing_touch: 10,
            hs_linked_heal: 9,
            hs_dodge: 7,
            hs_evasive_maneuver: 8,
            hs_lunar_eclipse: 6,
            hs_solar_eclipse: 6,
            hs_soulfire: 8,
            hs_charge: 6,
            hs_backstab: 7,
            hs_eviscerate: 7,
            hs_fireball: 7,
            hs_frostbolt: 7,
            hs_ice_barrier: 8,
            hs_lightning_bolt: 8,
            hs_shadow_cloak: 8,
            hs_mind_vision: 7,
            hs_evil_whispers: 7,
            hs_tree_of_life: 8,
            hs_bottled_lightning: 7,
            hs_duel: 7,
            hs_reckless_charge: 6,
            hs_guldan_hand: 7,
            hs_corruption: 7,
            hs_mad_disaster: 7,
            hs_counterspell: 7,
            hs_fan_of_knives: 7,
            hs_odd_victory: 6,
            hs_arcane_intellect: 8,
            hs_shadowstep: 7,
            hs_shadow_word_devour: 7,
            hs_generous_gift: 6,
            hs_thousand_truths_blade: 10,
            hs_valanyr: 8,
            hs_kingsbane: 9,
            hs_sulfuras: 10,
            hs_world_tree_twig: 7,
            hs_rhokdelar: 8,
            hs_rune_spear: 9,
            hs_supercollider: 9,
            hs_susas: 10,
            hs_silver_lance: 8,
            hs_aluneth: 8,
            hs_warglaives_of_azzinoth: 9,
            hs_unmovable_shield: 8,
            hs_tower_shield: 8,
            hs_resurrection_armor: 9,
            hs_protective_robe: 7,
            hs_blast_shield: 8,
            hs_azzinoth_shield: 8,
            hs_frozen_guard: 8,
            hs_cloud_round_shield: 7,
            hs_cthun_mask: 8,
            wuzhong: 8,
            juedou: 7,
            guohe: 7,
            shunshou: 7,
            nanman: 6,
            wanjian: 6,
            zhuge: 7,
            cixiong: 6,
            qinggang: 6,
            qinglong: 6,
            zhangba: 6,
            guanshi: 5,
            fangtian: 6,
            qilin: 6
        }[card.name] || 5;
        let value = base;
        if ((card.name === "tao" || card.name === "hs_healing_touch" || card.name === "hs_linked_heal") && player.hp <= 1) {
            value += 6;
        }
        if ((card.name === "shan" || card.name === "hs_dodge" || card.name === "hs_evasive_maneuver" || card.name === "hs_shadow_cloak" || card.name === "hs_ice_barrier") && player.hp <= 2) {
            value += 2;
        }
        if ((card.name === "hs_lunar_eclipse" || card.name === "hs_solar_eclipse") && player.hp <= 1) {
            value += 5;
        }
        if (hasSkill(player, "wusheng") && isRed(card)) {
            value += 1;
        }
        if ((hasSkill(player, "qixi") || hasSkill(player, "qingguo")) && isBlack(card)) {
            value += 1;
        }
        if (hasSkill(player, "longdan") && (card.name === "sha" || card.name === "shan")) {
            value += 2;
        }
        return value;
    }

    function chooseAiDiscardCards(game, seat, count) {
        return game.players[seat].hand
            .slice()
            .sort((a, b) => getCardKeepValue(game, seat, a) - getCardKeepValue(game, seat, b))
            .slice(0, count)
            .map((card) => card.id);
    }

    function chooseAiYijiAction(game, seat, pending) {
        const player = game.players[seat];
        const allies = game.players
            .filter((target) => target.alive && target.seat !== seat && getAttitude(game, seat, target.seat) >= 0)
            .sort((a, b) => a.hand.length - b.hand.length || a.hp - b.hp);
        if (allies.length === 0) {
            return null;
        }
        const giftIds = pending.cardIds
            .map((cardId) => player.hand.find((card) => card.id === cardId))
            .filter(Boolean)
            .sort((a, b) => getCardKeepValue(game, seat, a) - getCardKeepValue(game, seat, b))
            .slice(0, Math.min(2, pending.cardIds.length))
            .map((card) => card.id);
        if (giftIds.length === 0) {
            return null;
        }
        return {
            type: "yiji",
            cardIds: giftIds,
            targetSeat: allies[0].seat
        };
    }

    function getPendingChoiceCards(game, pending) {
        const owner = game.players[pending.ownerSeat];
        if (!owner) {
            return [];
        }
        const hsState = owner.hearthstone || {};
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.filter(Boolean) : [];
        const extraMounts = Array.isArray(hsState.mounts) ? hsState.mounts.filter(Boolean) : [];
        const cards = owner.hand
            .concat(owner.equipment && owner.equipment.weapon ? [owner.equipment.weapon] : [])
            .concat(extraWeapons)
            .concat(owner.equipment && owner.equipment.armor ? [owner.equipment.armor] : [])
            .concat(owner.equipment && owner.equipment.mount ? [owner.equipment.mount] : [])
            .concat(extraMounts);
        if (!Array.isArray(pending.candidateIds)) {
            return cards;
        }
        const candidateIds = new Set(pending.candidateIds);
        return cards.filter((card) => candidateIds.has(card.id));
    }

    function scorePendingChoiceCard(game, seat, pending, card) {
        const ownerValue = getCardKeepValue(game, pending.ownerSeat, card);
        const ownerAttitude = getAttitude(game, seat, pending.ownerSeat);
        if (pending.effect === "gain") {
            const receiverSeat = typeof pending.receiverSeat === "number" ? pending.receiverSeat : seat;
            const receiverValue = getCardKeepValue(game, receiverSeat, card);
            return receiverValue + (ownerAttitude < 0 ? ownerValue * 0.5 : -ownerValue * 0.25);
        }
        return ownerAttitude < 0 ? ownerValue : -ownerValue;
    }

    function chooseAiPendingCardsAction(game, seat, pending) {
        const cardIds = getPendingChoiceCards(game, pending)
            .slice()
            .sort((a, b) => scorePendingChoiceCard(game, seat, pending, b) - scorePendingChoiceCard(game, seat, pending, a) || b.number - a.number)
            .slice(0, pending.required)
            .map((card) => card.id);
        if (cardIds.length !== pending.required) {
            return null;
        }
        return { type: "chooseCards", cardIds };
    }

    function chooseAiAutoPlayTargetAction(game, seat, pending) {
        const validTargets = (pending.validTargets || []).filter((targetSeat) => game.players[targetSeat] && game.players[targetSeat].alive);
        if (validTargets.length < pending.requiredTargets) {
            return null;
        }
        const targetSeats = validTargets
            .slice()
            .sort((a, b) => scoreTargetForCard(game, seat, b, pending.cardName) - scoreTargetForCard(game, seat, a, pending.cardName))
            .slice(0, pending.requiredTargets);
        if (targetSeats.length !== pending.requiredTargets) {
            return null;
        }
        return { type: "chooseTargets", targetSeats };
    }

    function findAiResponseCards(game, seat, responseCard, required) {
        const player = game.players[seat];
        if (responseCard === "shan" && game.pending && game.pending.seat === seat) {
            const source = typeof game.pending.sourceSeat === "number" ? game.players[game.pending.sourceSeat] : null;
            const weapons = source
                ? []
                    .concat(source.equipment && source.equipment.weapon ? [source.equipment.weapon] : [])
                    .concat(source.hearthstone && Array.isArray(source.hearthstone.extraWeapons) ? source.hearthstone.extraWeapons.filter(Boolean) : [])
                : [];
            const hasWarglaives = weapons.some((weapon) => weapon && weapon.name === "hs_warglaives_of_azzinoth");
            const range = hasWarglaives ? (source.turnFlags ? (source.turnFlags.cardsDrawnThisTurn || 0) : 0) : 0;
            if (game.pending.type === "sha-response" && hasWarglaives && player.hand.length < range) {
                return [];
            }
        }
        return player.hand
            .slice()
            .sort((a, b) => getCardKeepValue(game, seat, a) - getCardKeepValue(game, seat, b))
            .filter((card) => cardCanRespond(player, card, responseCard))
            .slice(0, required)
            .map((card) => card.id);
    }

    function shouldAiRescue(game, actorSeat, targetSeat) {
        if (actorSeat === targetSeat) {
            return true;
        }
        const actor = game.players[actorSeat];
        const target = game.players[targetSeat];
        if (!actor || !target) {
            return false;
        }
        if (getBattleModeId(game) === "2v2") {
            return getAttitude(game, actorSeat, targetSeat) >= 0;
        }
        if (actor.identity === "spy") {
            return false;
        }
        if (target.identity === "lord") {
            return actor.identity === "lord" || actor.identity === "loyalist";
        }
        return isAlly(game, actorSeat, targetSeat);
    }

    function scoreTargetForCard(game, seat, targetSeat, cardName) {
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return -999;
        }
        const equipmentCount = getEquipmentCardCount(target);
        if (cardName === "hs_bottled_lightning") {
            if (targetSeat === seat) {
                return -6;
            }
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            return 8 + Math.max(0, 4 - target.hp) + target.hand.length * 0.5;
        }
        if (cardName === "hs_duel") {
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            const sourceSha = countShaSourceCards(game.players[seat]) + 1;
            const targetSha = countShaSourceCards(target);
            return 8 + Math.max(0, sourceSha - targetSha) * 3 + (4 - target.hp);
        }
        if (cardName === "hs_mind_vision") {
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            return 7 + target.hand.length * 1.6 + equipmentCount * 1.5;
        }
        if (cardName === "hs_evil_whispers") {
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            return 7 + target.hand.length * 1.4 + equipmentCount;
        }
        if (cardName === "hs_reckless_charge") {
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            return 6 + Math.max(0, 4 - target.hp) + target.hand.length * 0.4;
        }
        if (cardName === "hs_guldan_hand") {
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            return 8 + target.hand.length * 1.5 + Math.max(0, 4 - target.hp);
        }
        if (cardName === "hs_corruption") {
            if (getAttitude(game, seat, targetSeat) >= 0) {
                return -999;
            }
            return 7 + target.hand.length + Math.max(0, 4 - target.hp) * 0.8;
        }
        if (cardName === "hs_generous_gift") {
            const attitude = getAttitude(game, seat, targetSeat);
            if (attitude > 0) {
                return 10 + attitude * 2 - target.hand.length;
            }
            return Math.max(1, 4 - target.hand.length);
        }
        if (cardName === "hs_linked_heal") {
            const attitude = getAttitude(game, seat, targetSeat);
            if (attitude < 0) {
                return -999;
            }
            let score = attitude * 3;
            score += (game.players[seat].maxHp - game.players[seat].hp) * 2;
            score += (target.maxHp - target.hp) * 3;
            return score;
        }
        const hostility = -getAttitude(game, seat, targetSeat);
        if (hostility <= 0) {
            return -999;
        }
        let score = hostility * 4;
        score += (target.maxHp - target.hp) * 1.5;
        score += (4 - target.hand.length) * 0.5;
        if (cardName === "guohe" || cardName === "shunshou") {
            score += (target.hand.length + equipmentCount) * 1.7;
        }
        if (cardName === "juedou") {
            score += Math.max(0, game.players[seat].hand.length - target.hand.length) * 2;
        }
        if (cardName === "hs_fireball" && equipmentCount > 0) {
            score += 2;
        }
        if (cardName === "hs_frostbolt") {
            score += Math.min(2, target.hand.length);
        }
        if (cardName === "hs_soulfire") {
            score += 3;
        }
        if (cardName === "hs_backstab" && target.hp === target.maxHp) {
            score += 2;
        }
        if (cardName === "hs_lightning_bolt") {
            score += 3;
        }
        if (cardName === "hs_eviscerate" && (game.players[seat].turnFlags.cardsUsed || 0) > 0) {
            score += 2;
        }
        return score;
    }

    function buildAiCardActions(game, seat) {
        const player = game.players[seat];
        const actions = [];
        player.hand.forEach((card) => {
            const modes = getPlayableModesForCard(game, seat, card);
            modes.forEach((mode) => {
                if (CARD_META[mode] && CARD_META[mode].type === "equip") {
                    const nextWeapon = CARD_META[mode];
                    if (nextWeapon.subtype === "armor") {
                        const armorScore = {
                            hs_unmovable_shield: 6,
                            hs_tower_shield: 6,
                            hs_resurrection_armor: 8,
                            hs_protective_robe: 5,
                            hs_blast_shield: 6,
                            hs_azzinoth_shield: 6,
                            hs_frozen_guard: 6,
                            hs_cloud_round_shield: 5
                        }[mode] || 4;
                        const currentArmor = player.equipment && player.equipment.armor ? player.equipment.armor.name : null;
                        const score = armorScore + (currentArmor === mode ? 0 : 2) + (player.hp <= 2 ? 2 : 0);
                        actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score });
                        return;
                    }
                    const currentWeapon = player.equipment && player.equipment.weapon ? CARD_META[player.equipment.weapon.name] : null;
                    const upgrade = !currentWeapon || (nextWeapon.range || 1) >= (currentWeapon.range || 1);
                    const weaponBonus = {
                        hs_thousand_truths_blade: 5,
                        hs_valanyr: 2,
                        hs_kingsbane: 4,
                        hs_sulfuras: 5,
                        hs_world_tree_twig: 1,
                        hs_rhokdelar: 2,
                        hs_rune_spear: 4,
                        hs_supercollider: 4,
                        hs_susas: 5,
                        hs_silver_lance: 3,
                        hs_aluneth: 3,
                        hs_warglaives_of_azzinoth: 4
                    }[mode] || 0;
                    actions.push({
                        action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] },
                        score: (upgrade ? 6 + (nextWeapon.range || 1) : 2) + weaponBonus
                    });
                    return;
                }
                if (mode === "tao" || mode === "hs_healing_touch") {
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: player.hp <= 2 ? 9 : 3 });
                    return;
                }
                if (mode === "hs_lunar_eclipse") {
                    const hasFollowUpSha = player.hand
                        .filter((item) => item.id !== card.id)
                        .some((item) => getPlayableModesForCard(game, seat, item).some((playMode) => isCardSource(playMode, "sha")));
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: hasFollowUpSha ? 7 : 2 });
                    return;
                }
                if (mode === "hs_solar_eclipse") {
                    const hasFollowUpCard = player.hand
                        .filter((item) => item.id !== card.id)
                        .some((item) => getPlayableModesForCard(game, seat, item).some((playMode) => !CARD_META[playMode] || CARD_META[playMode].type !== "equip"));
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: hasFollowUpCard ? 7 : 2 });
                    return;
                }
                if (mode === "wuzhong") {
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: "wuzhong", targetSeats: [] }, score: 8 });
                    return;
                }
                if (mode === "hs_arcane_intellect") {
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: 8 });
                    return;
                }
                if (mode === "hs_tree_of_life") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive) {
                            return total;
                        }
                        const missing = target.maxHp - target.hp;
                        if (missing <= 0) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) >= 0 ? missing * 1.6 : -missing * 1.2);
                    }, 0);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta });
                    return;
                }
                if (mode === "nanman" || mode === "wanjian") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) < 0 ? 1 : -1);
                    }, 0);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta > 0 ? 7 + delta : 1 + delta });
                    return;
                }
                if (mode === "hs_fan_of_knives") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) < 0 ? 1.2 : -1);
                    }, 1);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta });
                    return;
                }
                if (mode === "hs_odd_victory") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive || target.hp % 2 === 0) {
                            return total;
                        }
                        return total + (target.seat === seat ? -1.5 : (getAttitude(game, seat, target.seat) < 0 ? 1.3 : -1.2));
                    }, 0);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta });
                    return;
                }
                if (mode === "hs_shadow_word_devour") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) < 0 ? 1.5 : -1.2);
                    }, 0);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta });
                    return;
                }
                if (mode === "hs_cthun_mask") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        const hostility = getAttitude(game, seat, target.seat) < 0 ? 1 : -1;
                        return total + hostility * (1.2 + Math.min(1.5, target.hand.length * 0.25));
                    }, 0);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta });
                    return;
                }
                if (mode === "hs_mad_disaster") {
                    const delta = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) < 0 ? 1.1 : -0.9);
                    }, 0);
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: delta });
                    return;
                }
                if (mode === "hs_shadowstep") {
                    actions.push({ action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: 7 });
                    return;
                }
                const targets = getValidTargetSeats(game, seat, mode);
                targets.forEach((targetSeat) => {
                    actions.push({
                        action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [targetSeat] },
                        score: scoreTargetForCard(game, seat, targetSeat, mode)
                    });
                });
            });
        });
        return actions.sort((a, b) => b.score - a.score);
    }

    function chooseAiSkillAction(game, seat) {
        const player = game.players[seat];
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.illuciaRift) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.illuciaRift]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => b.hand.length - a.hand.length || b.hp - a.hp)[0];
            if (target && target.hand.length > player.hand.length) {
                return { type: "activateSkill", skillId: HEARTHSTONE_SKILL_IDS.illuciaRift, targetSeat: target.seat };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.nefarianRoar) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.nefarianRoar]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => b.hand.length - a.hand.length || b.hp - a.hp)[0];
            if (target) {
                return { type: "activateSkill", skillId: HEARTHSTONE_SKILL_IDS.nefarianRoar, targetSeat: target.seat };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.mutanusDevour) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.mutanusDevour]) {
            const donor = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0 && item.hand.length > 0)
                .sort((a, b) => b.hand.length - a.hand.length || b.hp - a.hp)[0];
            if (donor) {
                const shieldOwner = game.players
                    .filter((item) => item.alive && getAttitude(game, seat, item.seat) >= 0)
                    .sort((a, b) => a.hp - b.hp || a.hand.length - b.hand.length)[0];
                if (shieldOwner) {
                    return { type: "activateSkill", skillId: HEARTHSTONE_SKILL_IDS.mutanusDevour, targetSeats: [donor.seat, shieldOwner.seat] };
                }
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.serenaPoison) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.serenaPoison] && player.hand.length >= 3) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => (b.maxHp + b.hp) - (a.maxHp + a.hp))[0];
            if (target && (target.maxHp > player.maxHp || target.hp > player.hp + 1)) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.serenaPoison,
                    cardIds: chooseAiDiscardCards(game, seat, 3),
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.midaLight) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.midaLight] && player.hp > 2 && player.hand.length > 0) {
            const allies = game.players
                .filter((item) => item.alive && getAttitude(game, seat, item.seat) >= 0)
                .sort((a, b) => a.hp - b.hp || a.hand.length - b.hand.length);
            const healTarget = allies.find((item) => item.hp < item.maxHp);
            const drawTarget = allies.find((item) => !healTarget || item.seat !== healTarget.seat);
            if (healTarget && drawTarget) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.midaLight,
                    cardIds: [chooseAiDiscardCards(game, seat, 1)[0]],
                    targetSeats: [healTarget.seat, drawTarget.seat]
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.modresFireEye) && player.hearthstone && Array.isArray(player.hearthstone.fireEyeCards) && player.hearthstone.fireEyeCards.length >= 5) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => a.hp - b.hp || b.hand.length - a.hand.length)[0];
            if (target) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.modresFireEye,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, "qingnang") && !player.turnFlags.qingnangUsed && player.hand.length > 0) {
            const woundedAllies = game.players
                .filter((target) => target.alive && target.hp < target.maxHp && getAttitude(game, seat, target.seat) >= 0)
                .sort((a, b) => a.hp - b.hp);
            if (woundedAllies.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: "qingnang",
                    cardIds: [chooseAiDiscardCards(game, seat, 1)[0]],
                    targetSeat: woundedAllies[0].seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.lanathelSiphon) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.lanathelSiphon]) {
            const alivePlayers = game.players.filter((item) => item.alive);
            const highestMaxHp = Math.max(...alivePlayers.map((item) => item.maxHp));
            const lowestHp = Math.min(...alivePlayers.map((item) => item.hp));
            const donor = alivePlayers
                .filter((item) => item.maxHp === highestMaxHp)
                .sort((a, b) => getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat) || b.hp - a.hp)[0];
            const receiver = alivePlayers
                .filter((item) => item.hp === lowestHp && (!donor || item.seat !== donor.seat))
                .sort((a, b) => getAttitude(game, seat, b.seat) - getAttitude(game, seat, a.seat) || a.hp - b.hp)[0];
            if (donor && receiver) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.lanathelSiphon,
                    targetSeats: [donor.seat, receiver.seat]
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.lanathelBloodDrink) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.lanathelBloodDrink] && player.hand.length > 0) {
            const discardCount = player.hp < player.maxHp ? Math.min(player.hand.length, Math.max(2, Math.floor(player.hand.length / 2))) : Math.min(player.hand.length, 2);
            const cardIds = chooseAiDiscardCards(game, seat, discardCount);
            if (cardIds.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.lanathelBloodDrink,
                    cardIds
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadFrost) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.kelthuzadFrost]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat)
                .sort((a, b) => (getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat)) || (b.hand.length - a.hand.length) || (a.hp - b.hp))[0];
            if (target && getAttitude(game, seat, target.seat) < 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.kelthuzadFrost,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaFaith) && player.hearthstone && !player.hearthstone.faithUsed && Array.isArray(player.hearthstone.faithCards) && player.hearthstone.faithCards.length > 0) {
            if (player.hearthstone.faithCards.length >= 2 || player.hand.length <= 1 || player.hp <= 2) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.zyrellaFaith
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.patchwerkBerserk) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.patchwerkBerserk]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => a.hp - b.hp || b.hand.length - a.hand.length)[0];
            if (target && (target.hp <= 2 || player.hp >= target.hp + 2 || player.hp >= 4)) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.patchwerkBerserk,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.lokholarFreeze) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.lokholarFreeze] && player.hand.length >= 2) {
            const targets = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => b.hand.length - a.hand.length || a.hp - b.hp)
                .slice(0, 3)
                .map((item) => item.seat);
            if (targets.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.lokholarFreeze,
                    targetSeats: targets
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.tessScavenge) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.tessScavenge] && Array.isArray(game.discard) && game.discard.length > 0) {
            return {
                type: "activateSkill",
                skillId: HEARTHSTONE_SKILL_IDS.tessScavenge
            };
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.silasSpin) && (player.turnFlags.silasSpinCount || 0) < 3) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && item.hand.length > 0)
                .sort((a, b) => (getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat)) || (b.hand.length - a.hand.length) || (a.hp - b.hp))[0];
            if (target && getAttitude(game, seat, target.seat) < 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.silasSpin,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.alleriaArrow) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.alleriaArrow]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && (item.hand.length > 0 || getEquipmentCardCount(item) > 0))
                .sort((a, b) => (getAttitude(game, seat, a.seat) - getAttitude(game, seat, b.seat)) || (b.hand.length - a.hand.length) || (a.hp - b.hp))[0];
            if (target && getAttitude(game, seat, target.seat) < 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.alleriaArrow,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.guldanFelFire) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.guldanFelFire] && player.hand.length >= 2) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .filter((item) => getEquipmentCardCount(item) > 0)
                .sort((a, b) => {
                    const aEquipment = getEquipmentCardCount(a);
                    const bEquipment = getEquipmentCardCount(b);
                    return bEquipment - aEquipment || a.hp - b.hp;
                })[0];
            const cardIds = chooseAiDiscardCards(game, seat, 2);
            if (target && cardIds.length === 2) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.guldanFelFire,
                    cardIds,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.guldanSoulSplit) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.guldanSoulSplit]) {
            const selfWorth = player.hp > 1 && player.hand.length <= 4;
            if (selfWorth) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.guldanSoulSplit,
                    targetSeat: seat
                };
            }
            const ally = game.players
                .filter((item) => item.alive && item.seat !== seat && item.hp > 1 && getAttitude(game, seat, item.seat) > 0)
                .sort((a, b) => a.hand.length - b.hand.length || a.hp - b.hp)[0];
            if (ally) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.guldanSoulSplit,
                    targetSeat: ally.seat
                };
            }
        }
        if (typeof chooseHearthstoneBossAiSkillAction === "function") {
            const bossSkillAction = chooseHearthstoneBossAiSkillAction(game, seat, {
                getAttitude,
                chooseAiDiscardCards,
                hasSkill
            });
            if (bossSkillAction) {
                return bossSkillAction;
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.yshaarjCorrupt] && player.hand.length > 1) {
            const cardId = chooseAiDiscardCards(game, seat, 1)[0];
            if (cardId) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.yshaarjCorrupt,
                    cardIds: [cardId]
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.loathebMist) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.loathebMist]) {
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .sort((a, b) => b.hand.length - a.hand.length || a.hp - b.hp)[0];
            if (target && target.hand.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.loathebMist,
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.natalieVoid) && !player.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.natalieVoid] && player.hand.length > 0) {
            const discardCard = game.players[seat].hand
                .slice()
                .sort((a, b) => getCardKeepValue(game, seat, a) - getCardKeepValue(game, seat, b))[0];
            const target = game.players
                .filter((item) => item.alive && item.seat !== seat && getAttitude(game, seat, item.seat) < 0)
                .map((item) => ({
                    seat: item.seat,
                    count: item.hand.filter((card) => card.suit === discardCard.suit).length + countEquippedCardsBySuit(item, discardCard.suit)
                }))
                .sort((a, b) => b.count - a.count)[0];
            if (discardCard && target && target.count > 0) {
                return {
                    type: "activateSkill",
                    skillId: HEARTHSTONE_SKILL_IDS.natalieVoid,
                    cardIds: [discardCard.id],
                    targetSeat: target.seat
                };
            }
        }
        if (hasSkill(player, "zhiheng") && !player.turnFlags.zhihengUsed && player.hand.length >= 4) {
            let ids = player.hand
                .slice()
                .sort((a, b) => getCardKeepValue(game, seat, a) - getCardKeepValue(game, seat, b))
                .filter((card) => getCardKeepValue(game, seat, card) <= 6)
                .map((card) => card.id);
            if (ids.length === 0 && player.hand.length >= 5) {
                ids = chooseAiDiscardCards(game, seat, Math.ceil(player.hand.length / 2));
            }
            const score = ids.reduce((sum, id) => {
                const card = player.hand.find((item) => item.id === id);
                return sum + (card ? getCardKeepValue(game, seat, card) : 0);
            }, 0) / Math.max(ids.length, 1);
            if (ids.length > 0 && score <= 7) {
                return { type: "activateSkill", skillId: "zhiheng", cardIds: ids };
            }
        }
        if (hasSkill(player, "kurou") && player.hp > 2 && player.hand.length < 4) {
            return { type: "activateSkill", skillId: "kurou" };
        }
        if (hasSkill(player, "rende") && player.turnFlags.rendeCount < 2 && player.hand.length > player.hp + 1) {
            const allies = game.players
                .filter((target) => target.alive && target.seat !== seat && getAttitude(game, seat, target.seat) > 0)
                .sort((a, b) => a.hand.length - b.hand.length);
            if (allies.length > 0) {
                return {
                    type: "activateSkill",
                    skillId: "rende",
                    cardIds: [chooseAiDiscardCards(game, seat, 1)[0]],
                    targetSeat: allies[0].seat
                };
            }
        }
        return null;
    }

    function getAiAction(game) {
        if (!game || game.status !== "playing") {
            return null;
        }
        if (game.pending) {
            const seat = game.pending.seat;
            if (!game.players[seat].isAI) {
                return null;
            }
            if (game.pending.type === "auto-play-target") {
                const targetAction = chooseAiAutoPlayTargetAction(game, seat, game.pending);
                return targetAction ? { seat, action: targetAction } : { seat, action: { type: "pass" } };
            }
            if (game.pending.type === "choose-player-cards") {
                const chooseAction = chooseAiPendingCardsAction(game, seat, game.pending);
                return chooseAction ? { seat, action: chooseAction } : { seat, action: { type: "pass" } };
            }
            if (game.pending.type === "discard") {
                return { seat, action: { type: "discard", cardIds: chooseAiDiscardCards(game, seat, game.pending.count) } };
            }
            if (game.pending.type === "rescue") {
                const rescueCard = game.players[seat].hand
                    .slice()
                    .sort((a, b) => getCardKeepValue(game, seat, a) - getCardKeepValue(game, seat, b))
                    .find((card) => cardCanRespond(game.players[seat], card, "tao")
                        || (seat === game.pending.targetSeat && isCardSource(card.name, "jiu")));
                if (rescueCard && shouldAiRescue(game, seat, game.pending.targetSeat)) {
                    return { seat, action: { type: "rescue", cardId: rescueCard.id } };
                }
                return { seat, action: { type: "pass" } };
            }
            if (game.pending.type === "yiji") {
                const yijiAction = chooseAiYijiAction(game, seat, game.pending);
                return yijiAction ? { seat, action: yijiAction } : { seat, action: { type: "pass" } };
            }
            const responseCards = findAiResponseCards(game, seat, game.pending.responseCard, game.pending.required);
            if (responseCards.length === game.pending.required) {
                return { seat, action: { type: "respond", cardIds: responseCards } };
            }
            return { seat, action: { type: "pass" } };
        }
        const currentSeat = game.turn.currentSeat;
        const currentPlayer = game.players[currentSeat];
        if (!currentPlayer.isAI) {
            return null;
        }
        const skillAction = chooseAiSkillAction(game, currentSeat);
        if (skillAction) {
            return { seat: currentSeat, action: skillAction };
        }
        const actions = buildAiCardActions(game, currentSeat);
        if (actions.length > 0 && actions[0].score > 1) {
            return { seat: currentSeat, action: actions[0].action };
        }
        return { seat: currentSeat, action: { type: "endTurn" } };
    }

    Object.assign(window.SGS, { getAiAction });
})();
