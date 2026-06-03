        return game.players.filter((player) => player && player.alive).length;
    }

    function chooseBestRagnarosJudgementPlan(game, seat, results) {
        const evaluate = (entries) => {
            const minValue = Math.min(...entries.map((entry) => entry.value));
            const lowestSeats = entries.filter((entry) => entry.value === minValue).map((entry) => entry.seat);
            let score = 0;
            lowestSeats.forEach((targetSeat) => {
                const attitude = getAttitude(game, seat, targetSeat);
                const target = game.players[targetSeat];
                if (attitude < 0) {
                    score += 12 + Math.max(0, 4 - (target ? target.hp : 4));
                } else if (targetSeat === seat) {
                    score -= 16;
                } else {
                    score -= 10;
                }
            });
            return { score, lowestSeats };
        };
        let best = { adjustSeat: null, adjust: 0, entries: results.map((entry) => ({ ...entry })), ...evaluate(results) };
        results.forEach((entry) => {
            [-3, 3].forEach((adjust) => {
                const entries = results.map((item) => ({
                    ...item,
                    value: item.seat === entry.seat ? Math.max(1, Math.min(13, item.value + adjust)) : item.value
                }));
                const candidate = { adjustSeat: entry.seat, adjust, entries, ...evaluate(entries) };
                if (candidate.score > best.score) {
                    best = candidate;
                }
            });
        });
        return best;
    }

    function chooseYoggCounterSeat(game, sourceSeat, cardName, targetSeats) {
        const meta = CARD_META[cardName];
        if (!meta || meta.type !== "trick") {
            return null;
        }
        const currentSeat = game.turn ? game.turn.currentSeat : null;
        const candidateSeats = new Set(targetSeats || []);
        if ((cardName === "nanman" || cardName === "wanjian") && typeof currentSeat === "number") {
            game.players.forEach((player) => {
                if (player && player.alive && player.seat !== sourceSeat) {
                    candidateSeats.add(player.seat);
                }
            });
        }
        const candidates = Array.from(candidateSeats)
            .map((seat) => game.players[seat])
            .filter((player) => player && player.alive && player.seat !== currentSeat && hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggGuard));
        const target = candidates.find((player) => getPlayerHsState(player).yoggGuardCounterCount > 0);
        return target ? target.seat : null;
    }

    function getPlayerCardCount(player) {
        if (!player) {
            return 0;
        }
        return player.hand.length + getAllEquippedCards(player).length;
    }

    function triggerKelthuzadRecycle(game, discardedSeat, discardCount) {
        if (discardCount <= 0) {
            return;
        }
        const source = game.players[discardedSeat];
        if (!source || !source.alive) {
            return;
        }
        const kel = game.players.find((player) => player.alive && player.seat !== discardedSeat && hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadRecycle));
        if (!kel) {
            return;
        }
        const gifted = takeUpToCardsFromPlayer(game, discardedSeat, discardCount);
        if (gifted.length === 0) {
            return;
        }
        gainCards(game, kel.seat, gifted, "鍥炴敹");
        logEvent(game, "Hearthstone event.");
    }

    function maybeTriggerKelthuzadRebirth(game, seat) {
        const currentSeat = game.turn ? game.turn.currentSeat : null;
        const rebirthOwner = game.players.find((player) => player.alive && hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadRebirth)
            && (player.seat === currentSeat || seat === currentSeat));
        if (!rebirthOwner) {
            return false;
        }
        if (rebirthOwner.seat !== seat && getAttitude(game, rebirthOwner.seat, seat) < 0) {
            return false;
        }
        const target = game.players[seat];
        if (!target) {
            return false;
        }
        target.hp = 1;
        target.turnFlags = freshTurnFlags();
        const hsState = getPlayerHsState(target);
        hsState.deathResolved = false;
        hsState.ghostPlayActive = false;
        drawCards(game, seat, 4);
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function freezeHandCards(game, targetSeat, count, reason) {
        let frozenCount = 0;
        for (let index = 0; index < count; index += 1) {
            if (!freezeRandomHandCard(game, targetSeat, reason)) {
                break;
            }
            frozenCount += 1;
        }
        return frozenCount;
    }

    function storeZyrellaFaithCard(game, seat, card, asCard) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaFaith)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.faithUsed || hsState.faithBorrowedCardIds.includes(card.id)) {
            return false;
        }
        const meta = CARD_META[card.name];
        if (!meta || !isBlack(card) || (meta.type !== "basic" && meta.type !== "trick")) {
            return false;
        }
        hsState.faithCards.push(card);
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function discardRemainingFaithCards(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (!Array.isArray(hsState.faithBorrowedCardIds) || hsState.faithBorrowedCardIds.length === 0) {
            return;
        }
        const removed = removeCardsByIds(game, seat, hsState.faithBorrowedCardIds);
        hsState.faithBorrowedCardIds = [];
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, "淇″緬");
            logEvent(game, "Hearthstone event.");
        }
    }

    function discardRemainingTwinspellCards(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (!Array.isArray(hsState.twinspellBorrowedCardIds) || hsState.twinspellBorrowedCardIds.length === 0) {
            return;
        }
        const removed = removeCardsByIds(game, seat, hsState.twinspellBorrowedCardIds);
        hsState.twinspellBorrowedCardIds = [];
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, "鍙岀敓榄旀硶");
            logEvent(game, "Hearthstone event.");
        }
    }

    function storeKhadgarTwinspellCard(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.khadgarTwinspell)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.twinspellBorrowedCardIds.includes(card.id)) {
            return false;
        }
        const meta = CARD_META[card.name];
        if (!meta || (meta.type !== "basic" && meta.type !== "trick")) {
            return false;
        }
        hsState.twinspellCards.push(card);
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function borrowKhadgarTwinspellCards(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.khadgarTwinspell)) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (!Array.isArray(hsState.twinspellCards) || hsState.twinspellCards.length === 0) {
            return;
        }
        const restored = hsState.twinspellCards.splice(0);
        player.hand.push(...restored);
        hsState.twinspellBorrowedCardIds = restored.map((card) => card.id);
        logEvent(game, "Hearthstone event.");
    }

    function clearBorrowedCardTracking(player, cards) {
        if (!player || !Array.isArray(cards) || cards.length === 0) {
            return;
        }
        const hsState = getPlayerHsState(player);
        const removedIds = new Set(cards.map((card) => card.id));
        if (Array.isArray(hsState.faithBorrowedCardIds) && hsState.faithBorrowedCardIds.length > 0) {
            hsState.faithBorrowedCardIds = hsState.faithBorrowedCardIds.filter((cardId) => !removedIds.has(cardId));
        }
        if (Array.isArray(hsState.twinspellBorrowedCardIds) && hsState.twinspellBorrowedCardIds.length > 0) {
            hsState.twinspellBorrowedCardIds = hsState.twinspellBorrowedCardIds.filter((cardId) => !removedIds.has(cardId));
        }
    }

    function rememberTurnCardUsage(game, seat, cardName, targetSeats = [], effectCard = null) {
        if (!game.turn) {
            return;
        }
        game.turn.lastUsedCard = {
            seat,
            cardName,
            targetSeats: (targetSeats || []).slice(),
            effectCard
        };
    }

    function scoreCardForSeat(game, seat, card) {
        const player = game.players[seat];
        let score = scoreDeckCardForPlayer(player, card);
        if (isCardSource(card.name, "tao")) {
            score += player && player.hp < player.maxHp ? 4 + (player.maxHp - player.hp) : 3;
        }
        if (isCardSource(card.name, "shan") && player && player.hp <= 2) {
            score += 2;
        }
        if (isCardSource(card.name, "sha")) {
            score += 1;
        }
        if (CARD_META[card.name] && CARD_META[card.name].type === "trick") {
            score += 1;
        }
        return score;
    }

    function storeTessUsedCard(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || (!hasSkill(player, HEARTHSTONE_SKILL_IDS.tessScavenge) && !hasSkill(player, HEARTHSTONE_SKILL_IDS.tessDiscover))) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        hsState.tessUsedDiscard.push(card);
        return true;
    }

    function chooseBestDiscardCardForSeat(game, seat) {
        const player = game.players[seat];
        if (!player || !Array.isArray(game.discard) || game.discard.length === 0) {
            return null;
        }
        return game.discard
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)[0] || null;
    }

    function chooseLowestValueCardForSeat(game, seat, cards) {
        if (!Array.isArray(cards) || cards.length === 0) {
            return null;
        }
        return cards
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, a) - scoreCardForSeat(game, seat, b) || a.number - b.number)[0] || null;
    }

    function removeChosenCardFromPlayer(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card) {
            return [];
        }
        if (player.hand.some((item) => item.id === card.id)) {
            return removeCardsByIds(game, seat, [card.id]);
        }
        const removedWeapon = removeEquippedWeaponById(player, card.id);
        if (removedWeapon) {
            return [removedWeapon];
        }
        const removedArmor = removeEquippedArmorById(player, card.id);
        if (removedArmor) {
            return [removedArmor];
        }
        const removedMount = removeEquippedMountById(player, card.id);
        if (removedMount) {
            return [removedMount];
        }
        return [];
    }

    function chooseAlleriaMarkedCard(game, sourceSeat, targetSeat) {
        const target = game.players[targetSeat];
        if (!target) {
            return null;
        }
        const lowestHandCard = chooseLowestValueCardForSeat(game, targetSeat, target.hand);
        if (lowestHandCard) {
            return lowestHandCard;
        }
        const weapons = getEquippedWeapons(target);
        if (weapons.length > 0) {
            return weapons
                .slice()
                .sort((a, b) => getWeaponRange(b) - getWeaponRange(a) || b.number - a.number)[0];
        }
        const armor = getEquippedArmor(target);
        if (armor) {
            return armor;
        }
        const mounts = getEquippedMounts(target);
        if (mounts.length > 0) {
            return mounts[0];
        }
        return null;
    }

    function chooseAlleriaTargetOutcome(game, sourceSeat, targetSeat, cardCount) {
        const target = game.players[targetSeat];
        if (!target) {
            return "draw";
        }
        const attitude = getAttitude(game, targetSeat, sourceSeat);
        if (attitude >= 0) {
            return "draw";
        }
        if (cardCount >= target.hp) {
            return "draw";
        }
        if (cardCount <= 2) {
            return "damage";
        }
        return target.hp <= cardCount + 1 ? "draw" : "damage";
    }

    function findBestAlleriaPlan(game, seat, targetSeat, markNumber) {
        const player = game.players[seat];
        const target = game.players[targetSeat];
        if (!player || !target || markNumber <= 0 || player.hand.length === 0) {
            return null;
        }
        const cards = player.hand.slice();
        let bestPlan = null;
        function evaluate(indices, sum) {
            if (indices.length === 0 || sum % markNumber !== 0) {
                return;
            }
            const chosenCards = indices.map((index) => cards[index]);
            const discardCost = chosenCards.reduce((total, card) => total + scoreCardForSeat(game, seat, card), 0);
            const outcome = chooseAlleriaTargetOutcome(game, seat, targetSeat, chosenCards.length);
            let score = outcome === "damage"
                ? chosenCards.length * 18 + (chosenCards.length >= target.hp ? 24 : 0)
                : (chosenCards.length + 3) * 10;
            score -= discardCost * 2;
            if (!bestPlan || score > bestPlan.score || (score === bestPlan.score && discardCost < bestPlan.discardCost)) {
                bestPlan = {
                    cardIds: chosenCards.map((card) => card.id),
                    cardCount: chosenCards.length,
                    outcome,
                    score,
                    discardCost
                };
            }
        }
        function dfs(index, chosenIndices, sum) {
            if (index >= cards.length) {
                evaluate(chosenIndices, sum);
                return;
            }
            dfs(index + 1, chosenIndices, sum);
            chosenIndices.push(index);
            dfs(index + 1, chosenIndices, sum + cards[index].number);
            chosenIndices.pop();
        }
        dfs(0, [], 0);
        return bestPlan && bestPlan.score > 0 ? bestPlan : null;
    }

    function triggerDawngraspThaw(game, sourceSeat, targetSeat, thawedCard) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !source.alive || !target.alive || !thawedCard) {
            return;
        }
        const attitude = getAttitude(game, targetSeat, sourceSeat);
        if (attitude < 0 && target.hand.length > 1) {
            const discarded = removeCardsByIds(game, targetSeat, [thawedCard.id]);
            if (discarded.length > 0) {
                moveCardsToDiscard(game, discarded, targetSeat, "濂ユ暟");
                const giftCard = chooseLowestValueCardForSeat(game, targetSeat, target.hand);
                if (giftCard) {
                    const gifted = removeCardsByIds(game, targetSeat, [giftCard.id]);
                    if (gifted.length > 0) {
                        gainCards(game, sourceSeat, gifted, "濂ユ暟");
                        logEvent(game, "Hearthstone event.");
                        return;
                    }
                }
            }
        }
        drawCards(game, sourceSeat, 2);
        logEvent(game, "Hearthstone event.");
    }

    function chooseBestMechathunKillTargetSeat(game, seat) {
        const enemySeat = chooseBestEnemySeats(game, seat, 1)[0];
        if (typeof enemySeat === "number") {
            return enemySeat;
        }
        const fallback = game.players.find((target) => target.alive && target.seat !== seat);
        return fallback ? fallback.seat : null;
    }

    function isMechathunReady(player) {
        if (!player) {
            return false;
        }
        const hasEquipment = targetHasAnyEquipment(player);
        return player.hand.length === 0 && !hasEquipment;
    }

    function triggerMechathunEnd(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.mechathunEnd) || !isMechathunReady(player)) {
            return false;
        }
        const targetSeat = chooseBestMechathunKillTargetSeat(game, seat);
        if (typeof targetSeat !== "number") {
            return false;
        }
        logEvent(game, "Hearthstone event.");
        killPlayer(game, targetSeat, seat);
        return true;
    }

    function prepareTessDiscoverDeck(game, seat, count) {
        const player = game.players[seat];
        if (!player || !player.alive || count <= 0 || !hasSkill(player, HEARTHSTONE_SKILL_IDS.tessDiscover) || game.deck.length === 0) {
            return;
        }
        const peekCount = Math.min(count + 1, game.deck.length);
        const peeked = game.deck.splice(-peekCount);
        peeked.sort((a, b) => scoreDeckCardForPlayer(player, a) - scoreDeckCardForPlayer(player, b));
        const drawCount = Math.min(count, peeked.length);
        const chosen = peeked.slice(-drawCount);
        const deferred = peeked.slice(0, peeked.length - drawCount);
        if (deferred.length > 0) {
            game.deck.unshift(...deferred);
        }
        if (chosen.length > 0) {
            game.deck.push(...chosen);
        }
        logEvent(game, "Hearthstone event.");
    }

    function chooseTyrandeMeteorTarget(game, seat, suit) {
        const player = game.players[seat];
        if (!player || !player.turnFlags) {
            return null;
        }
        const targetCounts = player.turnFlags.tyrandeMeteorCounts || {};
        const candidates = game.players
            .filter((target) => target.alive && target.seat !== seat && (targetCounts[target.seat] || 0) < 3)
            .map((target) => {
                const matchingCards = target.hand.filter((card) => card.suit === suit);
                const hostility = -getAttitude(game, seat, target.seat);
                const lowestMatchValue = matchingCards.length > 0
                    ? Math.min(...matchingCards.map((card) => scoreCardForSeat(game, target.seat, card)))
                    : 0;
                let score = (3 - (targetCounts[target.seat] || 0)) * 3;
                if (hostility > 0) {
                    score += hostility * 20;
                    score += matchingCards.length === 0 ? 24 : Math.max(0, 8 - lowestMatchValue);
                    score += Math.max(0, 4 - target.hp) * 4;
                } else {
                    score += matchingCards.length > 0 ? 8 - lowestMatchValue : -30;
                    score += getAttitude(game, seat, target.seat) * 4;
                }
                return { seat: target.seat, score };
            })
            .sort((a, b) => b.score - a.score);
        return candidates.length > 0 ? candidates[0].seat : null;
    }

    function triggerTyrandeMeteor(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.tyrandeMeteor) || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        const targetSeat = chooseTyrandeMeteorTarget(game, seat, card.suit);
        if (typeof targetSeat !== "number") {
            return;
        }
        if (!player.turnFlags.tyrandeMeteorCounts) {
            player.turnFlags.tyrandeMeteorCounts = {};
        }
        player.turnFlags.tyrandeMeteorCounts[targetSeat] = (player.turnFlags.tyrandeMeteorCounts[targetSeat] || 0) + 1;
        const target = game.players[targetSeat];
        const matchingCards = target.hand
            .filter((targetCard) => targetCard.suit === card.suit)
            .sort((a, b) => scoreCardForSeat(game, targetSeat, a) - scoreCardForSeat(game, targetSeat, b) || a.number - b.number);
        if (matchingCards.length > 0) {
            const giveCard = matchingCards[0];
            const shouldGive = getAttitude(game, targetSeat, seat) >= 0 || target.hp <= 2 || scoreCardForSeat(game, targetSeat, giveCard) <= 6;
            if (shouldGive) {
                const removed = removeCardsByIds(game, targetSeat, [giveCard.id]);
                if (removed.length > 0) {
                    gainCards(game, seat, removed, "event");
                    logEvent(game, "Hearthstone event.");
                    return;
                }
            }
        }
        logEvent(game, "Hearthstone event.");
        dealDamage(game, seat, targetSeat, 1, "event");
    }

    function chooseSilasMoonOption(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return "repeat";
        }
        const shaCount = player.hand.filter((card) => isCardSource(card.name, "sha")).length;
        const woundedEnemies = game.players.filter((target) => target.alive && target.seat !== seat && getAttitude(game, seat, target.seat) < 0 && target.hp <= 2);
        if (player.hp <= 2) {
            return "rescue";
        }
        if (shaCount > 0 && woundedEnemies.length > 0) {
            return "sha";
        }
        const hasHighValueCard = player.hand.some((card) => ["wuzhong", "juedou", "guohe", "shunshou", "hs_fireball", "hs_frostbolt", "hs_lightning_bolt", "hs_soulfire"].includes(card.name));
        return hasHighValueCard ? "repeat" : (shaCount > 0 ? "sha" : "rescue");
    }

    function triggerSilasMoon(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.silasMoon) || !game.turn || game.turn.currentSeat === seat) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.silasMoonRound === game.round) {
            return;
        }
        hsState.silasMoonRound = game.round;
        const option = chooseSilasMoonOption(game, seat);
        if (option === "repeat") {
            hsState.silasNextRepeat = true;
            logEvent(game, "Hearthstone event.");
            return;
        }
        if (option === "sha") {
            hsState.silasNextShaBuff = true;
            logEvent(game, "Hearthstone event.");
            return;
        }
        hsState.silasRescueReady = true;
        logEvent(game, "Hearthstone event.");
    }

    function applySilasMoonStartTurn(game, seat) {
        const player = game.players[seat];
        if (!player || !hasSkill(player, HEARTHSTONE_SKILL_IDS.silasMoon) || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.silasNextRepeat) {
            game.turn.nextCardRepeatCount = (game.turn.nextCardRepeatCount || 0) + 1;
            hsState.silasNextRepeat = false;
        }
        if (hsState.silasNextShaBuff) {
            game.turn.shaLimit = (game.turn.shaLimit || 1) + 1;
            game.turn.shaDamageBonus = (game.turn.shaDamageBonus || 0) + 1;
            hsState.silasNextShaBuff = false;
        }
    }

    function trySilasMoonRescue(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.silasMoon)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (!hsState.silasRescueReady || player.hp > 0) {
            return false;
        }
        hsState.silasRescueReady = false;
        player.hp = 1;
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function queueAutoEffect(game, effect) {
        if (!effect) {
            return;
        }
        const hsGameState = getGameHsState(game);
        if (!Array.isArray(hsGameState.autoQueue)) {
            hsGameState.autoQueue = [];
        }
        hsGameState.autoQueue.push(effect);
    }

    function queueFinishTurnSequence(game, seat) {
        const lastUsedCard = game.turn && game.turn.currentSeat === seat ? game.turn.lastUsedCard || null : null;
        const vargoths = game.players.filter((player) => player && player.alive && hasSkill(player, HEARTHSTONE_SKILL_IDS.vargothEcho));
        if (lastUsedCard && vargoths.length > 0) {
            vargoths.forEach((player) => {
                queueAutoEffect(game, {
                    type: "vargoth-recast",
                    sourceSeat: player.seat,
                    turnSeat: seat,
                    cardName: lastUsedCard.cardName,
                    targetSeats: (lastUsedCard.targetSeats || []).slice(),
                    effectCard: lastUsedCard.effectCard || null,
                    drawAfterReplay: player.seat === seat
                });
            });
        }
        queueAutoEffect(game, { type: "complete-turn-finish", seat });
    }

    function returnValanyrFromDiscardAtTurnEnd(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !Array.isArray(game.discard) || game.discard.length === 0) {
            return;
        }
        const returning = [];
        game.discard = game.discard.filter((card) => {
            if (!card || card.name !== "hs_valanyr" || card.valanyrOwnerSeat !== seat) {
                return true;
            }
            returning.push(card);
            return false;
        });
        if (returning.length === 0) {
            return;
        }
        gainCards(game, seat, returning, "瓦兰奈尔");
        const hsState = getPlayerHsState(player);
        returning.forEach((card) => {
            if (!hsState.frozenCardIds.includes(card.id)) {
                hsState.frozenCardIds.push(card.id);
            }
            delete hsState.frozenCardMeta[card.id];
        });
        logEvent(game, `${player.name} 在回合结束时收回了【瓦兰奈尔】，并使其冻结。`);
    }

    function completeQueuedTurnFinish(game, seat) {
        const player = game.players[seat];
        discardRemainingFaithCards(game, seat);
        discardRemainingTwinspellCards(game, seat);
        clearExpiredTurnStatuses(game, seat);
        if (player) {
            const hsState = getPlayerHsState(player);
            hsState.zyrellaMode = null;
            hsState.guldanHandBurnActive = false;
            hsState.cloudShieldReady = hasEquippedArmorNamed(player, "hs_cloud_round_shield");
        }
        returnValanyrFromDiscardAtTurnEnd(game, seat);
        if (player && player.alive && hasSkill(player, "biyue")) {
            drawCards(game, seat, 1);
            logEvent(game, `${player.name} triggers Biyue.`);
        }
        if (resolveHagathaHexAtTurnEnd(game, seat)) {
            getGameHsState(game).pendingTurnFinishSeat = seat;
            return;
        }
        applyGuldanSoulSplitDraw(game, seat);
        game.players.forEach((target) => {
            if (!target || !target.alive || target.seat === seat || !hasSkill(target, HEARTHSTONE_SKILL_IDS.kazzakBlade)) {
                return;
            }
            if (game.players[seat].turnFlags.shaUsed || game.players[seat].hand.length === 0) {
                return;
            }
            const discarded = takeRandomCards(game, seat, 1);
            if (discarded.length > 0) {
                moveCardsToDiscard(game, discarded, seat, "kazzak-blade");
                getPlayerHsState(target).kazzakBladeCount += 1;
                logEvent(game, `${target.name} gains 1 Blade from Dragonblade.`);
            }
        });
        triggerMarrowgarReforge(game);
        advanceTurn(game);
    }

    function queuePendingAutoPlayTarget(game, effect, playMode, sourceText = "") {
        const player = game.players[effect.sourceSeat];
        if (!player || player.isAI) {
            return false;
        }
        const pending = buildAutoPlayTargetPending(game, effect.sourceSeat, effect.cardName, {
            playMode,
            sourceText,
            autoEffect: { ...effect }
        });
        if (!pending) {
            return false;
        }
        game.pending = pending;
        return true;
    }

    function resolveQueuedRepeatCardEffect(game, effect, targetSeats) {
        const player = game.players[effect.sourceSeat];
        if (!player || !canPlayerAct(player) || !game.turn || game.turn.currentSeat !== effect.sourceSeat) {
            return true;
        }
        if (Array.isArray(targetSeats) && targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
            return true;
        }
        logEvent(game, "Hearthstone event.");
        trackPlayedCard(game, effect.sourceSeat, effect.cardName, effect.effectCard || null);
        rememberTurnCardUsage(game, effect.sourceSeat, effect.cardName, targetSeats || [], effect.effectCard || null);
        if (CARD_META[effect.cardName] && CARD_META[effect.cardName].type === "trick" && hasSkill(player, "jizhi")) {
            drawCards(game, effect.sourceSeat, 1);
            logEvent(game, "Hearthstone event.");
        }
        resolveCardEffect(
            game,
            effect.sourceSeat,
            effect.cardName,
            (targetSeats || []).slice(),
            effect.damageBonus || 0,
            effect.effectCard || null,
            effect.options || {}
        );
        return true;
    }

    function resolveQueuedVargothRecastEffect(game, effect, targetSeats) {
        const player = game.players[effect.sourceSeat];
        const meta = CARD_META[effect.cardName];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.vargothEcho) || !meta) {
            return true;
        }
        if (meta.targets > 0 && !validateTargetList(game, effect.sourceSeat, effect.cardName, targetSeats)) {
            return true;
        }
        logEvent(game, "Hearthstone event.");
        if (meta.type === "equip") {
            const slot = meta.subtype === "weapon" ? "weapon" : null;
            if (!slot) {
                return true;
            }
            const replayedWeapon = {
                id: createId("vargoth"),
                name: effect.cardName,
                suit: "spade",
                number: effect.effectCard && effect.effectCard.number ? effect.effectCard.number : 1,
                color: effect.effectCard && effect.effectCard.color ? effect.effectCard.color : "black"
            };
            equipWeaponCard(game, effect.sourceSeat, replayedWeapon, "event");
            trackPlayedCard(game, effect.sourceSeat, effect.cardName, effect.effectCard || null);
            rememberTurnCardUsage(game, effect.sourceSeat, effect.cardName, [], effect.effectCard || null);
            triggerWeaponEquipEffects(game, effect.sourceSeat, replayedWeapon);
        } else {
            const sourceCardName = getCardSourceName(effect.cardName);
            const damageBonus = consumeDamageBoost(game, effect.sourceSeat, effect.cardName);
            const nextShaBonus = sourceCardName === "sha" ? consumeNextShaDamageBonus(game) : 0;
            const lunarBonus = sourceCardName === "sha" && game.turn && game.turn.currentSeat === effect.sourceSeat ? (game.turn.shaDamageBonus || 0) : 0;
            const shaModifiers = sourceCardName === "sha" ? getShaSkillModifiers(game, effect.sourceSeat) : { forceDamage: false, damageBonus: 0 };
            const totalDamageBonus = damageBonus + shaModifiers.damageBonus + nextShaBonus + lunarBonus;
            trackPlayedCard(game, effect.sourceSeat, effect.cardName, effect.effectCard || null);
            rememberTurnCardUsage(game, effect.sourceSeat, effect.cardName, targetSeats, effect.effectCard || null);
            if (meta.type === "trick" && hasSkill(player, "jizhi")) {
                drawCards(game, effect.sourceSeat, 1);
                logEvent(game, "Hearthstone event.");
            }
            resolveCardEffect(
                game,
                effect.sourceSeat,
                effect.cardName,
                targetSeats,
                totalDamageBonus,
                effect.effectCard || null,
                { ...shaModifiers }
            );
        }
        if (effect.drawAfterReplay && player.alive) {
            drawCards(game, effect.sourceSeat, 1);
            logEvent(game, "Hearthstone event.");
        }
        return true;
    }

    function runQueuedAutoEffect(game) {
        const hsGameState = getGameHsState(game);
        if (!Array.isArray(hsGameState.autoQueue) || hsGameState.autoQueue.length === 0) {
            return false;
        }
        const effect = hsGameState.autoQueue.shift();
        if (!effect) {
            return false;
        }
        if (effect.type === "immediate-cast-card") {
            const player = game.players[effect.seat];
            if (!player || !player.alive) {
                return true;
            }
            const card = player.hand.find((item) => item.id === effect.cardId);
            if (!card) {
                return true;
            }
            forceCastOrDiscardCard(game, effect.seat, card, effect.sourceText, {
                allowManualTargetSelection: true,
                playMode: "hand-card"
            });
            return true;
        }
        if (effect.type === "repeat-card") {
            if (queuePendingAutoPlayTarget(game, effect, "repeat-card", "重复释放")) {
                return true;
            }
            return resolveQueuedRepeatCardEffect(game, effect, effect.targetSeats || []);
        }
        if (effect.type === "rune-spear-cast") {
            const player = game.players[effect.sourceSeat];
            if (!player || !player.alive) {
                return true;
            }
            logEvent(game, `${player.name} 触发了【符文之矛】。`);
            resolveImmediateDrawAndCast(game, effect.sourceSeat, 2, "符文之矛");
            return true;
        }
        if (effect.type === "vargoth-recast") {
            const targetSeats = chooseReplayTargetSeats(game, effect.sourceSeat, effect.cardName, effect.targetSeats || []);
            if (queuePendingAutoPlayTarget(game, { ...effect, targetSeats }, "vargoth-recast", "重新释放")) {
                return true;
            }
            return resolveQueuedVargothRecastEffect(game, effect, targetSeats);
        }
        if (effect.type === "cthun-assemble") {
            useCthunWhisper(game, effect.seat, { free: true });
            return true;
        }
        if (effect.type === "resume-turn-start") {
            continueStartedTurn(game, effect.seat);
            return true;
        }
        if (effect.type === "complete-turn-finish") {
            completeQueuedTurnFinish(game, effect.seat);
            return true;
        }
        return false;
    }

    function clearExpiredTurnStatuses(game, turnSeat) {
        game.players.forEach((player) => {
            if (!player) {
                return;
            }
            const hsState = getPlayerHsState(player);
            if (hsState.nextDamageImmuneTurnSeat === turnSeat) {
                hsState.nextDamageImmuneTurnSeat = null;
            }
            if (hsState.shaUntargetableTurnSeat === turnSeat) {
                hsState.shaUntargetableTurnSeat = null;
            }
        });
    }

    function grantNextDamageImmunityForTurn(game, targetSeat, turnSeat, label) {
        if (typeof turnSeat !== "number") {
            return;
        }
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return;
        }
        const hsState = getPlayerHsState(target);
        hsState.nextDamageImmuneTurnSeat = turnSeat;
        logEvent(game, "Hearthstone event.");
    }

    function grantShaUntargetableForTurn(game, targetSeat, turnSeat, label) {
        if (typeof turnSeat !== "number") {
            return;
        }
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return;
        }
        const hsState = getPlayerHsState(target);
        hsState.shaUntargetableTurnSeat = turnSeat;
        logEvent(game, "Hearthstone event.");
    }

    function applyOverload(game, seat, amount, label) {
        if (amount <= 0) {
            return;
        }
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        const hsState = getPlayerHsState(player);
        hsState.overloadDebt = (hsState.overloadDebt || 0) + amount;
        logEvent(game, "Hearthstone event.");
    }
