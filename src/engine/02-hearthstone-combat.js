    function applySpecialShanResponseEffects(game, actorSeat, sourceSeat, cards) {
        if (!Array.isArray(cards) || cards.length === 0) {
            return;
        }
        const currentTurnSeat = game.turn ? game.turn.currentSeat : null;
        if (cards.some((card) => card && card.name === "hs_evasive_maneuver")) {
            grantNextDamageImmunityForTurn(game, actorSeat, currentTurnSeat, "鏆傞伩閿嬭姃");
        }
        if (cards.some((card) => card && card.name === "hs_shadow_cloak")) {
            grantShaUntargetableForTurn(game, actorSeat, currentTurnSeat, "鏆楀奖鏂楃");
        }
    }

    function discardRandomCardFromSourceByTarget(game, targetSeat, sourceSeat, reason) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !source.alive) {
            return 0;
        }
        const removed = takeUpToCardsFromPlayer(game, sourceSeat, 1);
        if (removed.length === 0) {
            return 0;
        }
        moveCardsToDiscard(game, removed, sourceSeat, reason);
        logEvent(game, "Hearthstone event.");
        return removed.length;
    }

    function getCardSourceName(cardName) {
        const meta = CARD_META[cardName];
        return meta && meta.source ? meta.source : cardName;
    }

    function isCardSource(cardName, sourceName) {
        return getCardSourceName(cardName) === sourceName;
    }

    function targetHasAnyEquipment(player) {
        return getAllEquippedCards(player).length > 0;
    }

    function freezeRandomHandCard(game, targetSeat, reason = "freeze", options = {}) {
        const target = game.players[targetSeat];
        if (!target || !target.alive || target.hand.length === 0) {
            return null;
        }
        if (hasSkill(target, HEARTHSTONE_SKILL_IDS.dawngraspIceFire)) {
            logEvent(game, `${target.name} is immune to freeze from Ice Fire.`);
            return null;
        }
        const hsState = getPlayerHsState(target);
        const candidates = target.hand.filter((card) => !hsState.frozenCardIds.includes(card.id));
        if (candidates.length === 0) {
            return null;
        }
        const frozen = shuffle(candidates)[0];
        hsState.frozenCardIds.push(frozen.id);
        if (!hsState.frozenCardMeta || typeof hsState.frozenCardMeta !== "object") {
            hsState.frozenCardMeta = {};
        }
        hsState.frozenCardMeta[frozen.id] = {
            sourceSeat: typeof options.sourceSeat === "number" ? options.sourceSeat : null,
            reason,
            byDawngrasp: Boolean(options.byDawngrasp)
        };
        logEvent(game, `${target.name} has 1 hand card frozen by [${reason}].`);
        return frozen;
    }

    function freezeChosenHandCard(game, targetSeat, cardId, reason = "freeze", options = {}) {
        const target = game.players[targetSeat];
        if (!target || !target.alive || !cardId) {
            return null;
        }
        if (hasSkill(target, HEARTHSTONE_SKILL_IDS.dawngraspIceFire)) {
            logEvent(game, `${target.name} is immune to freeze from Ice Fire.`);
            return null;
        }
        const hsState = getPlayerHsState(target);
        if (hsState.frozenCardIds.includes(cardId)) {
            return null;
        }
        const frozen = target.hand.find((card) => card.id === cardId);
        if (!frozen) {
            return null;
        }
        hsState.frozenCardIds.push(frozen.id);
        if (!hsState.frozenCardMeta || typeof hsState.frozenCardMeta !== "object") {
            hsState.frozenCardMeta = {};
        }
        hsState.frozenCardMeta[frozen.id] = {
            sourceSeat: typeof options.sourceSeat === "number" ? options.sourceSeat : null,
            reason,
            byDawngrasp: Boolean(options.byDawngrasp)
        };
        logEvent(game, `${target.name} has 1 hand card frozen by [${reason}].`);
        return frozen;
    }

    function getAttackCardTotalDamage(game, sourceSeat, targetSeat, cardName, damageBonus) {
        let totalDamage = 1 + (damageBonus || 0);
        if (cardName === "hs_soulfire" || cardName === "hs_lightning_bolt") {
            totalDamage += 1;
        }
        if (cardName === "hs_azshara_tideblade") {
            totalDamage += 1;
        }
        if (cardName === "hs_backstab" && game.players[targetSeat] && game.players[targetSeat].hp === game.players[targetSeat].maxHp) {
            totalDamage += 1;
        }
        if (cardName === "hs_fireball" && targetHasAnyEquipment(game.players[targetSeat])) {
            totalDamage += 1;
        }
        if (hasSkill(game.players[sourceSeat], HEARTHSTONE_SKILL_IDS.tyrandeArrow) && game.players[targetSeat] && game.players[targetSeat].hand.length > 5) {
            totalDamage += 1;
        }
        return totalDamage;
    }

    function queueSoulfireDiscardChoice(game, sourceSeat, targetSeat) {
        const resumePending = game.pending || null;
        game.pending = null;
        if (!queueChoosePlayerCardsPending(game, targetSeat, sourceSeat, 1, "discard", {
            reasonText: "soulfire",
            sourceSeat: targetSeat,
            resume: resumePending
        }) && resumePending) {
            game.pending = resumePending;
        }
    }

    function applyAttackCardAfterDamage(game, cardName, sourceSeat, targetSeat, dealtAmount) {
        if (dealtAmount <= 0) {
            if (cardName === "hs_soulfire") {
                queueSoulfireDiscardChoice(game, sourceSeat, targetSeat);
            }
            return;
        }
        const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (source && source.alive && hasSkill(source, HEARTHSTONE_SKILL_IDS.hagathaSacrifice) && isCardSource(cardName, "sha")) {
            drawCards(game, sourceSeat, 1);
            logEvent(game, `${source.name} ????????????? 1 ???`);
        }
        if (cardName === "hs_frostbolt") {
            const resumePending = game.pending || null;
            game.pending = null;
            if (!queueChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "freeze", {
                reasonText: "frostbolt",
                sourceSeat,
                resume: resumePending
            }) && resumePending) {
                game.pending = resumePending;
            }
        }
        if (cardName === "hs_soulfire") {
            queueSoulfireDiscardChoice(game, sourceSeat, targetSeat);
        }
        triggerPostShaWeaponEffects(game, sourceSeat, targetSeat);
    }

    function triggerHagathaSacrifice(game, seat, reasonText) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.hagathaSacrifice)) {
            return;
        }
        drawCards(game, seat, 1);
        if (reasonText) {
            logEvent(game, `${player.name} ??????${reasonText}? 1 ???`);
        }
    }

    function storeHagathaHexCard(game, sourceSeat, targetSeat, card, cardName, damage) {
        const target = game.players[targetSeat];
        const source = game.players[sourceSeat];
        if (!target || !source || !card) {
            return;
        }
        const targetHsState = getPlayerHsState(target);
        if (targetHsState.yoggWheelActive || targetHsState.magtheridonImmuneActive) {
            logEvent(game, `${target.name} is immune to this damage.`);
            return 0;
        }
        if (damageCard && hasSkill(target, HEARTHSTONE_SKILL_IDS.ragnarosFlameBody) && isRed(damageCard)) {
            logEvent(game, `${target.name} ignores damage from a red card.`);
            return 0;
        }
        if (targetHsState.hagathaHex && targetHsState.hagathaHex.card) {
            moveCardsToDiscard(game, [targetHsState.hagathaHex.card], targetSeat, "hagatha-hex-replaced");
        }
        targetHsState.hagathaHex = {
            sourceSeat,
            card,
            cardName,
            damage
        };
        logEvent(game, `${source.name} ??????${CARD_META[cardName] ? CARD_META[cardName].label : "?"}?? ${target.name} ???`);
    }

    function resolveHagathaHexAtTurnEnd(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        hsState.cloudShieldReady = false;
        const stored = hsState.hagathaHex;
        if (!stored || !stored.card || typeof stored.sourceSeat !== "number") {
            hsState.hagathaHex = null;
            return false;
        }
        hsState.hagathaHex = null;
        moveCardsToDiscard(game, [stored.card], seat, "hagatha-hex");
        const source = game.players[stored.sourceSeat];
        if (!source || !source.alive) {
            return false;
        }
        logEvent(game, `${player.name} ????????????????`);
        const dealtAmount = dealDamage(game, stored.sourceSeat, seat, Math.max(1, stored.damage || 2), "hagatha-hex", null, stored.card);
        if (dealtAmount > 0 && isCardSource(stored.cardName || stored.card.name, "sha")) {
            applyAttackCardAfterDamage(game, stored.cardName || stored.card.name, stored.sourceSeat, seat, dealtAmount);
        }
        return Boolean(game.pending);
    }

    function applyGuldanSoulSplitDraw(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        const hsState = getPlayerHsState(player);
        const pendingDraw = hsState.guldanSoulSplitPendingDraw || 0;
        if (pendingDraw <= 0) {
            return;
        }
        hsState.guldanSoulSplitPendingDraw = 0;
        drawCards(game, seat, pendingDraw);
        logEvent(game, `${player.name} ???????????????? ${pendingDraw} ???`);
    }

    function triggerMarrowgarReforge(game) {
        game.players.forEach((player) => {
            if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge) || player.hp >= player.maxHp) {
                return;
            }
            recoverHp(game, player.seat, player.maxHp - player.hp);
            logEvent(game, `${player.name} ????????????????`);
        });
    }

    function isSkillUsedThisTurn(player, skillId) {
        return Boolean(player && player.turnFlags && player.turnFlags.skillUsage && player.turnFlags.skillUsage[skillId]);
    }

    function markSkillUsed(player, skillId) {
        if (!player || !player.turnFlags) {
            return;
        }
        if (!player.turnFlags.skillUsage) {
            player.turnFlags.skillUsage = {};
        }
        player.turnFlags.skillUsage[skillId] = true;
    }

    function createGameState(lobbyPlayers, generalIds, capacity, mode, format = "standard", battleMode = "identity") {
        const normalizedBattleMode = normalizeBattleModeId(battleMode);
        const fixedCapacity = getBattleModeConfig(normalizedBattleMode).fixedCapacity;
        const finalCapacity = fixedCapacity || capacity;
        const game = {
            id: createId("game"),
            mode,
            format,
            battleMode: normalizedBattleMode,
            capacity: finalCapacity,
            status: "playing",
            round: 1,
            players: createGamePlayers(
                lobbyPlayers.slice(0, finalCapacity),
                generalIds.slice(0, finalCapacity),
                finalCapacity,
                normalizedBattleMode
            ),
            deck: buildDeck(format),
            discard: [],
            log: [],
            visualEffect: null,
            pending: null,
            turn: null,
            winner: null,
            version: 1,
            createdAt: Date.now(),
            hearthstone: {
                activeHandSwap: null,
                usedCardTypes: { basic: 0, trick: 0, equip: 0 },
                nextShaDamageBonus: 0,
                reassemblyWatchers: [],
                octosariDeathrattle: null,
                autoQueue: []
            }
        };

        injectCthunShatters(game);
        game.players.forEach((player) => {
            const openingHandSize = normalizedBattleMode === "2v2" && player.seat === 3 ? 5 : 4;
            drawCards(game, player.seat, openingHandSize, { silent: true });
        });

        logEvent(game, "Hearthstone event.");
        logEvent(game, "Hearthstone event.");
        startTurn(game, 0);
        continueHearthstoneAutoEffects(game);
        return game;
    }

    function ensureDeck(game) {
        if (game.deck.length === 0 && game.discard.length > 0) {
            game.deck = shuffle(game.discard.splice(0));
            logEvent(game, "Hearthstone event.");
        }
    }

    function drawCards(game, seat, count, options = {}) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        if (!options.ignoreOverload && (hsState.overloadDebt || 0) > 0 && count > 0) {
            const reduced = Math.min(count, hsState.overloadDebt);
            hsState.overloadDebt -= reduced;
            count -= reduced;
            if (reduced > 0 && !options.silent) {
                logEvent(game, "Hearthstone event.");
            }
        }
        if (!options.skipTessDiscover && count > 0) {
            prepareTessDiscoverDeck(game, seat, count);
        }
        const drawn = [];
        for (let i = 0; i < count; i += 1) {
            ensureDeck(game);
            if (game.deck.length === 0) {
                break;
            }
            const card = game.deck.pop();
            player.hand.push(card);
            drawn.push(card);
            if (game.turn && game.turn.currentSeat === seat) {
                player.turnFlags.cardsDrawnThisTurn = (player.turnFlags.cardsDrawnThisTurn || 0) + 1;
            }
            if (isCthunShatterCard(card.name)) {
                const removed = removeCardsByIds(game, seat, [card.id]);
                if (removed.length > 0) {
                    game.discard.push(...removed);
                    resolveCthunShatterEffect(game, removed[0], seat, "draw");
                } else {
                    resolveCthunShatterEffect(game, card, seat, "draw");
                }
            }
        }
        if (drawn.length > 0 && !options.silent) {
            logEvent(game, `${player.name} 摸了 ${drawn.length} 张牌。`);
        }
        discardBurnedCardsFromHand(game, seat, drawn);
        return drawn;
    }

    function recoverHp(game, seat, amount, sourceSeat, options = {}) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return 0;
        }
        const awakenOwner = !options.ignoreNzothAwaken ? findAnyActiveNzothAwaken(game) : null;
        if (awakenOwner && amount > 0) {
            logEvent(game, `${player.name} takes ${amount} damage instead of recovering HP because of Awaken.`);
            dealDamage(game, awakenOwner.seat, seat, amount, "nzoth-awaken");
            return 0;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.corruptionNoHealActive && amount > 0) {
            logEvent(game, `${player.name} 受到【腐蚀术】影响，本回合前无法被治疗。`);
            return 0;
        }
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + amount);
        const recovered = player.hp - before;
        if (recovered > 0) {
            if (typeof sourceSeat === "number") {
                logEvent(game, `${game.players[sourceSeat].name} helps ${player.name} recover ${recovered} HP.`);
            } else {
                logEvent(game, `${player.name} recovers ${recovered} HP.`);
            }
            triggerZyrellaVoidSpike(game, seat, recovered);
            if (hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge)
                && before <= 0
                && player.hp === 1
                && game.turn
                && game.turn.currentSeat === seat) {
                hsState.marrowgarSkipTurn = true;
                logEvent(game, `${player.name} will skip the rest of this turn because of Reforge.`);
            }
        }
        return recovered;
    }

    function swapHandsBetweenPlayers(game, seatA, seatB) {
        const playerA = game.players[seatA];
        const playerB = game.players[seatB];
        if (!playerA || !playerB) {
            return;
        }
        const temp = playerA.hand;
        playerA.hand = playerB.hand;
        playerB.hand = temp;
    }

    function restoreIlluciaSwap(game, sourceSeat) {
        const state = getGameHsState(game);
        const swap = state.activeHandSwap;
        if (!swap || swap.sourceSeat !== sourceSeat) {
            return;
        }
        if (game.players[swap.sourceSeat].alive && game.players[swap.targetSeat].alive) {
            swapHandsBetweenPlayers(game, swap.sourceSeat, swap.targetSeat);
            logEvent(game, "Hearthstone event.");
        } else {
            logEvent(game, "Hearthstone event.");
        }
        state.activeHandSwap = null;
    }

    function thawFrozenHandCards(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.frozenCardIds.length > 0) {
            const thawedCards = hsState.frozenCardIds
                .map((cardId) => ({
                    card: player.hand.find((item) => item.id === cardId) || null,
                    meta: hsState.frozenCardMeta && hsState.frozenCardMeta[cardId] ? hsState.frozenCardMeta[cardId] : null
                }))
                .filter((entry) => entry.card && entry.meta && entry.meta.byDawngrasp && typeof entry.meta.sourceSeat === "number");
            hsState.frozenCardIds = [];
            hsState.frozenCardMeta = {};
            thawedCards.forEach((entry) => {
                triggerDawngraspThaw(game, entry.meta.sourceSeat, seat, entry.card);
            });
            logEvent(game, `${player.name} 手牌中的冻结牌已解冻。`);
        }
    }

    function clearStartOfTurnEffects(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.corruptionNoHealActive) {
            hsState.corruptionNoHealActive = false;
            logEvent(game, `${player.name} 身上的【腐蚀术】禁疗效果结束了。`);
        }
        if (hsState.guldanHandBurnActive) {
            hsState.guldanHandBurnActive = false;
        }
        const appliedCardLimit = typeof hsState.nextTurnCardUseLimit === "number" ? hsState.nextTurnCardUseLimit : null;
        hsState.cardUseLimit = appliedCardLimit;
        hsState.nextTurnCardUseLimit = null;
        hsState.handLimitAdjust = typeof hsState.nextTurnHandLimitAdjust === "number" ? hsState.nextTurnHandLimitAdjust : 0;
        hsState.nextTurnHandLimitAdjust = 0;
        if (hsState.handLimitAdjust < 0) {
            logEvent(game, "Hearthstone event.");
        }
        if (typeof hsState.lowRoarTargetSeat === "number") {
            hsState.lowRoarTargetSeat = null;
            logEvent(game, "Hearthstone event.");
        }
        if (hsState.nzothEssenceSuit) {
            logEvent(game, `${player.name}'s Essence on ${hsState.nzothEssenceSuit} ends.`);
            hsState.nzothEssenceSuit = null;
        }
        if (hsState.nzothAwakenActive) {
            hsState.nzothAwakenActive = false;
            logEvent(game, `${player.name}'s Awaken effect ends.`);
        }
        if (hsState.magtheridonImmuneActive) {
            hsState.magtheridonImmuneActive = false;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggGuard)) {
            hsState.yoggGuardShanCount = hsState.yoggAwakened ? 2 : 1;
            hsState.yoggGuardCounterCount = hsState.yoggAwakened ? 2 : 1;
        }
        game.players.forEach((target) => {
            if (!target) {
                return;
            }
            const targetHsState = getPlayerHsState(target);
            if (targetHsState.jaraxxusAshSourceSeat === seat) {
                targetHsState.jaraxxusAshSourceSeat = null;
            }
        });
        let clearedMist = false;
        game.players.forEach((target) => {
            if (!target) {
                return;
            }
            const targetHsState = getPlayerHsState(target);
            if (!Array.isArray(targetHsState.toxicMistSources) || !targetHsState.toxicMistSources.includes(seat)) {
                return;
            }
            targetHsState.toxicMistSources = targetHsState.toxicMistSources.filter((sourceSeat) => sourceSeat !== seat);
            clearedMist = true;
        });
        if (clearedMist) {
            logEvent(game, "Hearthstone event.");
        }
        if (typeof hsState.cardUseLimit === "number") {
            logEvent(game, "Hearthstone event.");
        }
        const armor = getEquippedArmor(player);
        if (armor && armor.name === "hs_frozen_guard" && Array.isArray(armor.frozenShieldBlockedSuits) && armor.frozenShieldBlockedSuits.includes("heart")) {
            armor.frozenShieldBlockedSuits = armor.frozenShieldBlockedSuits.filter((suit) => suit !== "heart");
            logEvent(game, `${player.name} 的【凝冰护盾】失去了对红桃【杀】的免疫。`);
        }
    }

    function findLowRoarCollectorSeat(game, ownerSeat) {
        if (typeof ownerSeat !== "number") {
            return null;
        }
        const collector = game.players.find((player) => {
            if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.nefarianRoar)) {
                return false;
            }
            return getPlayerHsState(player).lowRoarTargetSeat === ownerSeat;
        });
        return collector ? collector.seat : null;
    }

    function processSpecialDiscardedCards(game, cards, ownerSeat) {
        const processed = [];
        (cards || []).filter(Boolean).forEach((card) => {
            if (card.name === "hs_kingsbane") {
                game.deck.push(card);
                logEvent(game, "【弑君】没有留在弃牌堆，而是回到了牌堆顶。");
                return;
            }
            if (card.name === "hs_valanyr") {
                card.valanyrOwnerSeat = typeof ownerSeat === "number" ? ownerSeat : null;
                const owner = typeof ownerSeat === "number" ? game.players[ownerSeat] : null;
                if (owner && owner.alive) {
                    drawCards(game, ownerSeat, 1);
                    logEvent(game, `${owner.name} 因【瓦兰奈尔】进入弃牌堆摸了 1 张牌。`);
                }
            }
            processed.push(card);
        });
        return processed;
    }

    function moveCardsToDiscard(game, cards, ownerSeat, sourceText = "") {
        const validCards = (cards || []).filter(Boolean);
        if (validCards.length === 0) {
            return [];
        }
        if (typeof ownerSeat === "number") {
            const owner = game.players[ownerSeat];
            clearBorrowedCardTracking(owner, validCards);
            if (owner && owner.alive && hasSkill(owner, HEARTHSTONE_SKILL_IDS.modresFireEye)) {
                const hsState = getPlayerHsState(owner);
                const fireEyeCards = validCards.filter((card) => isCardSource(card.name, "sha"));
                if (fireEyeCards.length > 0) {
                    hsState.fireEyeCards.push(...fireEyeCards);
                    logEvent(game, "Hearthstone event.");
                }
                const normalCards = validCards.filter((card) => !isCardSource(card.name, "sha"));
                if (normalCards.length === 0) {
                    return [];
                }
                const collectorSeat = findLowRoarCollectorSeat(game, ownerSeat);
                if (typeof collectorSeat === "number") {
                    gainCards(game, collectorSeat, normalCards, sourceText || "浣庡惣");
                    logEvent(game, "Hearthstone event.");
                    return [];
                }
                const redirectedCards = captureCardsForNzoth(game, normalCards, ownerSeat, sourceText);
                const finalCards = processSpecialDiscardedCards(game, redirectedCards, ownerSeat);
                game.discard.push(...finalCards);
                recordTurnDiscardedCards(game, finalCards);
                return finalCards;
            }
        }
        const collectorSeat = findLowRoarCollectorSeat(game, ownerSeat);
        if (typeof collectorSeat === "number") {
            gainCards(game, collectorSeat, validCards, sourceText || "浣庡惣");
            logEvent(game, "Hearthstone event.");
            return [];
        }
        const redirectedCards = captureCardsForNzoth(game, validCards, ownerSeat, sourceText);
        const finalCards = processSpecialDiscardedCards(game, redirectedCards, ownerSeat);
        game.discard.push(...finalCards);
        recordTurnDiscardedCards(game, finalCards);
        return finalCards;
    }

    function recordTurnDiscardedCards(game, cards) {
        if (!game || !game.turn || !Array.isArray(game.turn.discardedCardIds)) {
            return;
        }
        const seen = new Set(game.turn.discardedCardIds);
        (cards || []).filter(Boolean).forEach((card) => {
            if (!card || !card.id || seen.has(card.id)) {
                return;
            }
            seen.add(card.id);
            game.turn.discardedCardIds.push(card.id);
        });
    }

    function handleLoseLastHandTrigger(game, seat, beforeCount) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        if (beforeCount > 0 && player.hand.length === 0 && hasSkill(player, "lianying")) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
        }
    }

    function removeCardsByIds(game, seat, cardIds) {
        const player = game.players[seat];
        if (!player) {
            return [];
        }
        const idSet = new Set(cardIds);
        const removed = [];
        const beforeCount = player.hand.length;
        player.hand = player.hand.filter((card) => {
            if (idSet.has(card.id)) {
                removed.push(card);
                return false;
            }
            return true;
        });
        if (removed.length > 0) {
            const hsState = getPlayerHsState(player);
            const removedIds = new Set(removed.map((card) => card.id));
            if (Array.isArray(hsState.frozenCardIds) && hsState.frozenCardIds.length > 0) {
                hsState.frozenCardIds = hsState.frozenCardIds.filter((cardId) => !removedIds.has(cardId));
            }
            if (hsState.frozenCardMeta && typeof hsState.frozenCardMeta === "object") {
                removed.forEach((card) => {
                    delete hsState.frozenCardMeta[card.id];
                });
            }
            handleLoseLastHandTrigger(game, seat, beforeCount);
        }
        return removed;
    }

    function takeRandomCards(game, seat, count) {
        const player = game.players[seat];
        if (!player || player.hand.length === 0) {
            return [];
        }
        const chosen = shuffle(player.hand).slice(0, Math.min(count, player.hand.length));
        return removeCardsByIds(game, seat, chosen.map((card) => card.id));
    }

    function gainCards(game, seat, cards, sourceText) {
        const player = game.players[seat];
        if (!player || !player.alive || cards.length === 0) {
            return;
        }
        player.hand.push(...cards);
        if (sourceText) {
            logEvent(game, `${player.name} 获得了 ${cards.length} 张牌。`);
        }
        discardBurnedCardsFromHand(game, seat, cards);
    }

    function discardBurnedCardsFromHand(game, seat, cards) {
        const player = game.players[seat];
        if (!player || !player.alive || !Array.isArray(cards) || cards.length === 0) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        if (!hsState.guldanHandBurnActive) {
            return [];
        }
        const burnIds = cards
            .filter((card) => card && player.hand.some((item) => item.id === card.id))
            .map((card) => card.id);
        if (burnIds.length === 0) {
            return [];
        }
        const removed = removeCardsByIds(game, seat, burnIds);
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, "古尔丹之手");
            logEvent(game, `${player.name} 受到【古尔丹之手】影响，获得的 ${removed.length} 张牌被直接弃置。`);
        }
        return removed;
    }

    function absorbDamageWithShields(game, targetSeat, amount) {
        const target = game.players[targetSeat];
        if (!target || amount <= 0) {
            return amount;
        }
        const hsState = getPlayerHsState(target);
        if (!hsState.shields || hsState.shields.length === 0) {
            return amount;
        }
        let prevented = 0;
        while (amount > 0 && hsState.shields.length > 0) {
            const shieldCard = hsState.shields.shift();
            moveCardsToDiscard(game, [shieldCard], targetSeat, "鍚炲櫖鎶ょ浘");
            prevented += 1;
            amount -= 1;
        }
        if (prevented > 0) {
            drawCards(game, targetSeat, prevented);
            logEvent(game, "Hearthstone event.");
        }
        return amount;
    }

    function applyYshaarjCorruptEffect(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt)) {
            return;
        }
        const corruptNumber = player.turnFlags ? player.turnFlags.yshaarjCorruptNumber : null;
        if (!corruptNumber || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        if (card.number >= corruptNumber) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
            return;
        }
        game.turn.shaLimit = (game.turn.shaLimit || 1) + 1;
        logEvent(game, "Hearthstone event.");
    }

    function trackPlayedCard(game, seat, cardName, card = null) {
        const player = game.players[seat];
        const meta = CARD_META[cardName];
        if (!player || !meta) {
            return;
        }
        player.turnFlags.cardsUsed = (player.turnFlags.cardsUsed || 0) + 1;
        if (!Array.isArray(player.turnFlags.usedCardNames)) {
            player.turnFlags.usedCardNames = [];
        }
        player.turnFlags.usedCardNames.push(cardName);
        const hsGameState = getGameHsState(game);
        if (hsGameState.usedCardTypes[meta.type] !== undefined) {
            hsGameState.usedCardTypes[meta.type] += 1;
        }
        if (meta.type === "trick" && hasSkill(player, HEARTHSTONE_SKILL_IDS.azsharaRelic)) {
            player.turnFlags.azsharaTrickCount = (player.turnFlags.azsharaTrickCount || 0) + 1;
            if (player.turnFlags.azsharaTrickCount % 3 === 0) {
                grantAzsharaRelic(game, seat);
            }
        }
        applyYshaarjCorruptEffect(game, seat, card);
        triggerTyrandeMeteor(game, seat, card);
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.edwinMiracle) && player.turnFlags.cardsUsed % 2 === 0) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
        }
        checkMidaReassembly(game);
    }

    function getShaSkillModifiers(game, seat) {
        const player = game.players[seat];
        const result = {
            forceDamage: false,
            damageBonus: 0
        };
        if (!player) {
            return result;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.lokholarReborn) && player.hp <= 2) {
            result.damageBonus += 1;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.edwinCombo) && (player.turnFlags.cardsUsed || 0) >= 3) {
            result.forceDamage = true;
            if ((player.turnFlags.cardsUsed || 0) >= 7) {
                result.damageBonus += 3;
            }
        }
        return result;
    }

    function getAttitude(game, seatA, seatB) {
        if (seatA === seatB) {
            return 10;
        }
        const source = game.players[seatA];
        const target = game.players[seatB];
        if (!source || !target || !target.alive) {
            return 0;
        }
        return getIdentityAttitudeValue(getGameBattleMode(game), source.identity, target.identity);
    }

    function chooseBestHealTarget(game, sourceSeat) {
        const source = game.players[sourceSeat];
        if (!source) {
            return null;
        }
        const candidates = game.players
            .filter((target) => target.alive)
            .map((target) => ({
                seat: target.seat,
                score: (target.seat === sourceSeat && target.hp < target.maxHp ? 1000 : 0)
                    + (getAttitude(game, sourceSeat, target.seat) >= 0 ? 200 : 0)
                    + (target.maxHp - target.hp) * 20
                    - target.hp
            }))
            .sort((a, b) => b.score - a.score);
        return candidates.length > 0 ? candidates[0].seat : null;
    }

    function triggerMidaVoidEnergy(game, sourceSeat, amount) {
        const player = game.players[sourceSeat];
        if (!player || !player.alive || amount <= 0 || !hasSkill(player, HEARTHSTONE_SKILL_IDS.midaVoid) || player.hp > 2) {
            return;
        }
        const targetSeat = chooseBestHealTarget(game, sourceSeat);
        if (typeof targetSeat !== "number") {
            return;
        }
        logEvent(game, "Hearthstone event.");
        recoverHp(game, targetSeat, amount, sourceSeat);
    }

    function registerNextShaDamageBonus(game, amount, label) {
        if (amount <= 0) {
            return;
        }
        const hsGameState = getGameHsState(game);
        hsGameState.nextShaDamageBonus = (hsGameState.nextShaDamageBonus || 0) + amount;
        logEvent(game, "Hearthstone event.");
    }

    function consumeNextShaDamageBonus(game) {
        const hsGameState = getGameHsState(game);
        const bonus = hsGameState.nextShaDamageBonus || 0;
        hsGameState.nextShaDamageBonus = 0;
        return bonus;
    }

    function queueMidaReassembly(game, seat) {
        const player = game.players[seat];
        if (!player || !hasSkill(player, HEARTHSTONE_SKILL_IDS.midaRebuild)) {
            return;
        }
        const hsGameState = getGameHsState(game);
        hsGameState.reassemblyWatchers = (hsGameState.reassemblyWatchers || []).filter((item) => item.seat !== seat);
        hsGameState.reassemblyWatchers.push({
            seat,
            basicAtDeath: hsGameState.usedCardTypes.basic,
            trickAtDeath: hsGameState.usedCardTypes.trick
        });
        logEvent(game, "Hearthstone event.");
    }

    function checkMidaReassembly(game) {
        const hsGameState = getGameHsState(game);
        if (!Array.isArray(hsGameState.reassemblyWatchers) || hsGameState.reassemblyWatchers.length === 0) {
            return;
        }
        const survivors = [];
        hsGameState.reassemblyWatchers.forEach((watcher) => {
            const player = game.players[watcher.seat];
            if (!player || player.alive || game.status !== "playing") {
                return;
            }
            const basicDelta = hsGameState.usedCardTypes.basic - watcher.basicAtDeath;
            const trickDelta = hsGameState.usedCardTypes.trick - watcher.trickAtDeath;
            if (basicDelta < 10 || trickDelta < 10) {
                survivors.push(watcher);
                return;
            }
            const hsState = getPlayerHsState(player);
            player.alive = true;
            player.hp = player.maxHp;
            player.turnFlags = freshTurnFlags();
            hsState.ghostPlayActive = false;
            hsState.deathResolved = false;
            drawCards(game, watcher.seat, 4);
            logEvent(game, "Hearthstone event.");
        });
        hsGameState.reassemblyWatchers = survivors;
    }
