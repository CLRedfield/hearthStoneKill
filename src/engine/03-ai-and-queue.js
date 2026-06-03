    function getHighestMaxHpSeats(game) {
        const alivePlayers = game.players.filter((player) => player.alive);
        if (alivePlayers.length === 0) {
            return [];
        }
        const highest = Math.max(...alivePlayers.map((player) => player.maxHp));
        return alivePlayers.filter((player) => player.maxHp === highest).map((player) => player.seat);
    }

    function getLowestHpSeats(game) {
        const alivePlayers = game.players.filter((player) => player.alive);
        if (alivePlayers.length === 0) {
            return [];
        }
        const lowest = Math.min(...alivePlayers.map((player) => player.hp));
        return alivePlayers.filter((player) => player.hp === lowest).map((player) => player.seat);
    }

    function chooseBestWoundedAllySeat(game, seat, options = {}) {
        const excludeSeat = typeof options.excludeSeat === "number" ? options.excludeSeat : null;
        const woundedAllies = game.players
            .filter((target) => target.alive && target.hp < target.maxHp && target.seat !== excludeSeat)
            .filter((target) => getAttitude(game, seat, target.seat) >= 0)
            .sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp) || a.hp - b.hp || a.hand.length - b.hand.length);
        return woundedAllies.length > 0 ? woundedAllies[0].seat : null;
    }

    function chooseBestEnemySeats(game, seat, count, options = {}) {
        const requireCards = Boolean(options.requireCards);
        return game.players
            .filter((target) => target.alive && target.seat !== seat && getAttitude(game, seat, target.seat) < 0)
            .filter((target) => !requireCards || target.hand.length > 0 || targetHasAnyEquipment(target))
            .sort((a, b) => {
                const cardDiff = (b.hand.length + getAllEquippedCards(b).length) - (a.hand.length + getAllEquippedCards(a).length);
                if (cardDiff !== 0) {
                    return cardDiff;
                }
                return a.hp - b.hp || b.maxHp - a.maxHp;
            })
            .slice(0, count)
            .map((target) => target.seat);
    }

    function useCthunWhisper(game, seat, options = {}) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunWhisper)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        const upgraded = Boolean(hsState.cthunAssembled);
        const trickCost = upgraded ? 3 : 1;
        const damage = upgraded ? 2 : 1;
        game.players.forEach((target) => {
            if (!target || !target.alive || target.seat === seat) {
                return;
            }
            const trickCards = target.hand
                .filter((card) => CARD_META[card.name] && CARD_META[card.name].type === "trick")
                .sort((a, b) => scoreCardForSeat(game, target.seat, a) - scoreCardForSeat(game, target.seat, b) || a.number - b.number)
                .slice(0, trickCost);
            if (trickCards.length === trickCost) {
                const removed = removeCardsByIds(game, target.seat, trickCards.map((card) => card.id));
                moveCardsToDiscard(game, removed, target.seat, "cthun-whisper");
                logEvent(game, `${target.name} discards ${removed.length} trick card(s) to answer Whisper.`);
                return;
            }
            dealDamage(game, seat, target.seat, damage, "cthun-whisper");
        });
        if (!options.free) {
            markSkillUsed(player, HEARTHSTONE_SKILL_IDS.cthunWhisper);
        }
        logEvent(game, `${player.name} resolves Whisper${upgraded ? " (Assembled)" : ""}.`);
        return true;
    }

    function chooseNzothAbyssMode(player) {
        const hsState = getPlayerHsState(player);
        const sinkCards = Array.isArray(hsState.nzothSinkCards) ? hsState.nzothSinkCards : [];
        const suitGroups = SUIT_ORDER.map((suit) => sinkCards.filter((card) => card.suit === suit)).filter((group) => group.length > 0);
        if (suitGroups.length >= 4) {
            return "big";
        }
        if (suitGroups.some((group) => group.length >= 2)) {
            return "small";
        }
        return null;
    }

    function removeNzothSinkCardsByIds(player, cardIds) {
        const hsState = getPlayerHsState(player);
        const idSet = new Set(cardIds);
        const removed = [];
        hsState.nzothSinkCards = hsState.nzothSinkCards.filter((card) => {
            if (idSet.has(card.id)) {
                removed.push(card);
                return false;
            }
            return true;
        });
        return removed;
    }

    function chooseReplayTargetSeats(game, sourceSeat, cardName, preferredTargets = []) {
        const meta = CARD_META[cardName];
        if (!meta || meta.type === "equip" || meta.targets === 0 || cardName === "tao" || cardName === "wuzhong" || cardName === "nanman" || cardName === "wanjian") {
            return [];
        }
        const preferred = Array.from(new Set(preferredTargets || []));
        if (validateTargetList(game, sourceSeat, cardName, preferred)) {
            return preferred;
        }
        const validTargets = getValidTargetSeats(game, sourceSeat, cardName);
        if (validTargets.length === 0) {
            return [];
        }
        if (cardName === "hs_linked_heal") {
            const allySeat = validTargets
                .filter((targetSeat) => getAttitude(game, sourceSeat, targetSeat) >= 0)
                .sort((seatA, seatB) => {
                    const a = game.players[seatA];
                    const b = game.players[seatB];
                    return (b.maxHp - b.hp) - (a.maxHp - a.hp) || a.hp - b.hp;
                })[0];
            return typeof allySeat === "number" ? [allySeat] : [validTargets[0]];
        }
        const requireCards = cardName === "guohe" || cardName === "shunshou";
        const enemySeat = chooseBestEnemySeats(game, sourceSeat, 1, { requireCards }).find((targetSeat) => validTargets.includes(targetSeat));
        return typeof enemySeat === "number" ? [enemySeat] : [validTargets[0]];
    }

    function discardUpToCardsFromPlayer(game, seat, count, sourceText = "") {
        const player = game.players[seat];
        if (!player || count <= 0) {
            return 0;
        }
        let total = 0;
        const fromHand = takeRandomCards(game, seat, count);
        if (fromHand.length > 0) {
            moveCardsToDiscard(game, fromHand, seat, sourceText);
            total += fromHand.length;
        }
        while (total < count) {
            const equipment = takeEquipmentFromPlayer(player);
            if (!equipment) {
                break;
            }
            moveCardsToDiscard(game, [equipment], seat, sourceText);
            total += 1;
        }
        return total;
    }

    function collectDiscardablePlayerCards(player) {
        if (!player) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        const collected = [];
        if (player.hand.length > 0) {
            collected.push(...player.hand.splice(0));
        }
        const weapons = getEquippedWeapons(player);
        if (weapons.length > 0) {
            collected.push(...weapons);
            setEquippedWeapons(player, []);
        }
        if (player.equipment && player.equipment.armor) {
            collected.push(player.equipment.armor);
            player.equipment.armor = null;
        }
        if (hsState.hagathaHex && hsState.hagathaHex.card) {
            collected.push(hsState.hagathaHex.card);
            hsState.hagathaHex = null;
        }
        if (hsState.bottledLightning && hsState.bottledLightning.card) {
            collected.push(hsState.bottledLightning.card);
            hsState.bottledLightning = null;
        }
        if (hsState.guldanHandCurse && hsState.guldanHandCurse.card) {
            collected.push(hsState.guldanHandCurse.card);
            hsState.guldanHandCurse = null;
        }
        if (hsState.corruptionCurse && hsState.corruptionCurse.card) {
            collected.push(hsState.corruptionCurse.card);
            hsState.corruptionCurse = null;
        }
        if (hsState.felFireCards.length > 0) {
            collected.push(...hsState.felFireCards.splice(0));
        }
        if (hsState.nzothSinkCards.length > 0) {
            collected.push(...hsState.nzothSinkCards.splice(0));
        }
        if (hsState.shields.length > 0) {
            collected.push(...hsState.shields.splice(0));
        }
        if (hsState.fireEyeCards.length > 0) {
            collected.push(...hsState.fireEyeCards.splice(0));
        }
        if (hsState.faithCards.length > 0) {
            collected.push(...hsState.faithCards.splice(0));
        }
        if (hsState.twinspellCards.length > 0) {
            collected.push(...hsState.twinspellCards.splice(0));
        }
        if (hsState.tessUsedDiscard.length > 0) {
            collected.push(...hsState.tessUsedDiscard.splice(0));
        }
        hsState.faithBorrowedCardIds = [];
        hsState.twinspellBorrowedCardIds = [];
        return collected;
    }

    function collectPlayerCards(player) {
        const collected = collectDiscardablePlayerCards(player);
        if (!player) {
            return collected;
        }
        const hsState = getPlayerHsState(player);
        hsState.guldanHandBurnActive = false;
        hsState.corruptionNoHealActive = false;
        return collected;
    }

    function discardTargetCardsBySuit(game, sourceSeat, targetSeat, suit, sourceText = "") {
        const target = game.players[targetSeat];
        if (!target) {
            return 0;
        }
        const cardIds = target.hand.filter((card) => card.suit === suit).map((card) => card.id);
        const removed = removeCardsByIds(game, targetSeat, cardIds);
        let total = 0;
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, targetSeat, sourceText);
            total += removed.length;
        }
        const suitedWeapons = getEquippedWeapons(target).filter((card) => card.suit === suit);
        suitedWeapons.forEach((weapon) => {
            const removed = removeEquippedWeaponById(target, weapon.id);
            if (!removed) {
                return;
            }
            moveCardsToDiscard(game, [removed], targetSeat, sourceText);
            total += 1;
        });
        const armor = getEquippedArmor(target);
        if (armor && armor.suit === suit) {
            const removed = removeEquippedArmorById(target, armor.id);
            if (removed) {
                moveCardsToDiscard(game, [removed], targetSeat, sourceText);
                total += 1;
            }
        }
        return total;
    }

    function triggerBrukanElementalPower(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.brukanElements)) {
            return;
        }
        const judgeCard = resolveJudgement(game, seat, "鍏冪礌涔嬪姏");
        if (!judgeCard) {
            return;
        }
        if (judgeCard.suit === "heart") {
            recoverHp(game, seat, 2);
            const allySeat = chooseBestWoundedAllySeat(game, seat, { excludeSeat: seat });
            if (typeof allySeat === "number") {
                recoverHp(game, allySeat, 2, seat);
            }
            logEvent(game, "Hearthstone event.");
            return;
        }
        if (judgeCard.suit === "club") {
            drawCards(game, seat, 3);
            logEvent(game, "Hearthstone event.");
            return;
        }
        if (judgeCard.suit === "spade") {
            const enemySeats = chooseBestEnemySeats(game, seat, 2);
            enemySeats.forEach((targetSeat) => {
                dealDamage(game, seat, targetSeat, 2, "鍏冪礌涔嬪姏");
            });
            logEvent(game, "Hearthstone event.");
            return;
        }
        const discardTargets = chooseBestEnemySeats(game, seat, 3, { requireCards: true });
        discardTargets.forEach((targetSeat) => {
            const removed = discardUpToCardsFromPlayer(game, targetSeat, 2, "鍏冪礌涔嬪姏");
            if (removed > 0) {
                logEvent(game, "Hearthstone event.");
            }
        });
        logEvent(game, "Hearthstone event.");
    }

    function handleShaNoDamage(game, sourceSeat, targetSeat, cardName = null) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !source.alive) {
            return;
        }
        if (hasSkill(source, HEARTHSTONE_SKILL_IDS.octosariSuppress)) {
            const targetHsState = getPlayerHsState(target);
            targetHsState.nextTurnCardUseLimit = typeof targetHsState.nextTurnCardUseLimit === "number"
                ? Math.min(targetHsState.nextTurnCardUseLimit, 2)
                : 2;
            logEvent(game, "Hearthstone event.");
        }
        if (isZyrellaModeActive(game, sourceSeat, "holy")) {
            logEvent(game, "Hearthstone event.");
            recoverHp(game, sourceSeat, 1);
        }
        if (cardName === "hs_soulfire") {
            queueSoulfireDiscardChoice(game, sourceSeat, targetSeat);
        }
        triggerPostShaWeaponEffects(game, sourceSeat, targetSeat);
    }

    function consumeToxicMistCosts(game, seat, playedCard) {
        const player = game.players[seat];
        if (!player) {
            return okResult();
        }
        const activeSources = Array.from(new Set((getPlayerHsState(player).toxicMistSources || []).filter((sourceSeat) => {
            const source = game.players[sourceSeat];
            return Boolean(source && source.alive);
        })));
        for (let index = 0; index < activeSources.length; index += 1) {
            const sourceSeat = activeSources[index];
            const source = game.players[sourceSeat];
            const candidate = player.hand
                .filter((card) => card.id !== playedCard.id && card.number > playedCard.number)
                .sort((a, b) => a.number - b.number || a.id.localeCompare(b.id))[0];
            if (!candidate) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, [candidate.id]);
            moveCardsToDiscard(game, removed, seat, "姣掗浘");
            logEvent(game, "Hearthstone event.");
        }
        return okResult();
    }

    function drawCardsIgnoringAlive(game, seat, count) {
        const player = game.players[seat];
        if (!player) {
            return [];
        }
        const drawn = [];
        for (let index = 0; index < count; index += 1) {
            ensureDeck(game);
            if (game.deck.length === 0) {
                break;
            }
            const card = game.deck.pop();
            player.hand.push(card);
            drawn.push(card);
        }
        if (drawn.length > 0) {
            logEvent(game, "Hearthstone event.");
        }
        return drawn;
    }

    function chooseOctosariGiftTargetSeat(game, seat) {
        const candidates = game.players
            .filter((target) => target.alive && target.seat !== seat)
            .sort((a, b) => {
                const attitudeDiff = getAttitude(game, seat, b.seat) - getAttitude(game, seat, a.seat);
                if (attitudeDiff !== 0) {
                    return attitudeDiff;
                }
                return a.hp - b.hp || a.hand.length - b.hand.length;
            });
        return candidates.length > 0 ? candidates[0].seat : null;
    }

    function getOctosariGiftCardIds(game, seat) {
        const player = game.players[seat];
        if (!player || player.hand.length === 0) {
            return [];
        }
        const cards = player.hand
            .slice()
            .filter((card) => {
                const meta = CARD_META[card.name];
                const modes = getPlayableModesForCard(game, seat, card);
                return card.name === "tao"
                    || card.name === "shan"
                    || (meta && meta.type === "equip")
                    || modes.length === 0
                    || modes.every((mode) => mode === "tao" || (CARD_META[mode] && CARD_META[mode].type === "equip"));
            })
            .sort((a, b) => {
                const aPriority = a.name === "tao" ? 0 : a.name === "shan" ? 1 : 2;
                const bPriority = b.name === "tao" ? 0 : b.name === "shan" ? 1 : 2;
                return aPriority - bPriority || a.number - b.number;
            });
        const giftCount = Math.min(cards.length, Math.max(1, Math.floor(player.hand.length / 2)));
        return cards.slice(0, giftCount).map((card) => card.id);
    }

    function scoreOctosariTarget(game, seat, targetSeat, mode) {
        const player = game.players[seat];
        const target = game.players[targetSeat];
        if (!player || !target) {
            return -999;
        }
        const attitude = getAttitude(game, seat, targetSeat);
        if (attitude >= 0) {
            return -999;
        }
        let score = (target.maxHp - target.hp) * 2 + (4 - target.hp) * 3 + target.hand.length;
        if (mode === "guohe" || mode === "shunshou") {
            score += target.hand.length * 2;
        }
        if (mode === "juedou") {
            score += Math.max(0, player.hand.length - target.hand.length);
        }
        return score;
    }

    function chooseOctosariAction(game, seat) {
        const player = game.players[seat];
        if (!player || player.hand.length === 0) {
            return null;
        }
        let best = null;
        player.hand.forEach((card) => {
            const modes = getPlayableModesForCard(game, seat, card).filter((mode) => mode !== "tao" && !(CARD_META[mode] && CARD_META[mode].type === "equip"));
            modes.forEach((mode) => {
                if (mode === "wuzhong") {
                    if (!best || best.score < 12) {
                        best = { action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: 12 };
                    }
                    return;
                }
                if (mode === "nanman" || mode === "wanjian") {
                    const score = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) < 0 ? 2 : -2);
                    }, 6);
                    if (!best || score > best.score) {
                        best = { action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score };
                    }
                    return;
                }
                getValidTargetSeats(game, seat, mode).forEach((targetSeat) => {
                    const score = scoreOctosariTarget(game, seat, targetSeat, mode);
                    if (!best || score > best.score) {
                        best = { action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [targetSeat] }, score };
                    }
                });
            });
        });
        return best && best.score > -100 ? best.action : null;
    }

    function finalizePlayerDeath(game, seat, sourceSeat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.deathResolved) {
            return;
        }
        hsState.deathResolved = true;
        hsState.ghostPlayActive = false;
        const hsGameState = getGameHsState(game);
        if (hsGameState.octosariDeathrattle && hsGameState.octosariDeathrattle.seat === seat) {
            hsGameState.octosariDeathrattle = null;
        }
        game.players.forEach((target) => {
            if (!target) {
                return;
            }
            const targetHsState = getPlayerHsState(target);
            targetHsState.toxicMistSources = (targetHsState.toxicMistSources || []).filter((item) => item !== seat);
        });
        const killer = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (killer && killer.alive && hasSkill(killer, HEARTHSTONE_SKILL_IDS.natalieAbsorb)) {
            const captured = collectPlayerCards(player);
            if (captured.length > 0) {
                gainCards(game, sourceSeat, captured, "鍚告敹");
            }
            killer.maxHp += player.maxHp;
            killer.hp = killer.maxHp;
            logEvent(game, "Hearthstone event.");
        } else {
            const ownedCards = collectPlayerCards(player);
            if (ownedCards.length > 0) {
                moveCardsToDiscard(game, ownedCards, seat, "闃典骸");
            }
        }
        queueMidaReassembly(game, seat);
        logEvent(game, "Hearthstone event.");
        if (getGameBattleMode(game) === "identity" && typeof sourceSeat === "number") {
            if (killer && killer.alive && player.identity === "rebel") {
                drawCards(game, sourceSeat, 3);
                logEvent(game, "Hearthstone event.");
            }
            if (killer && killer.alive && killer.identity === "lord" && player.identity === "loyalist") {
                if (killer.hand.length > 0) {
                    moveCardsToDiscard(game, killer.hand.splice(0), sourceSeat, "璇潃蹇犺嚕");
                }
                logEvent(game, "Hearthstone event.");
            }
        }
        const winner = determineWinner(game);
        if (winner) {
            endGame(game, winner);
            return;
        }
        maybeAdvanceIfCurrentDead(game);
    }

    function continueOctosariDeathrattle(game) {
        const hsGameState = getGameHsState(game);
        const deathrattle = hsGameState.octosariDeathrattle;
        if (!deathrattle || game.pending || game.status !== "playing") {
            return;
        }
        const player = game.players[deathrattle.seat];
        if (!player) {
            hsGameState.octosariDeathrattle = null;
            return;
        }
        let safety = 0;
        while (game.status === "playing" && !game.pending && player.hand.length > 0 && safety < 24) {
            safety += 1;
            const action = chooseOctosariAction(game, deathrattle.seat);
            if (!action) {
                break;
            }
            const result = handlePlayCardAction(game, deathrattle.seat, action);
            if (!result.ok) {
                break;
            }
        }
        if (!game.pending) {
            finalizePlayerDeath(game, deathrattle.seat, deathrattle.sourceSeat);
        }
    }

    function startOctosariDeathrattle(game, seat, sourceSeat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        hsState.ghostPlayActive = true;
        getGameHsState(game).octosariDeathrattle = { seat, sourceSeat };
        drawCardsIgnoringAlive(game, seat, 12);
        const giftTargetSeat = chooseOctosariGiftTargetSeat(game, seat);
        if (typeof giftTargetSeat === "number") {
            const giftIds = getOctosariGiftCardIds(game, seat);
            if (giftIds.length > 0) {
                const gifted = removeCardsByIds(game, seat, giftIds);
                gainCards(game, giftTargetSeat, gifted, "浜¤");
                logEvent(game, "Hearthstone event.");
            }
        }
        logEvent(game, "Hearthstone event.");
        continueOctosariDeathrattle(game);
    }

    function continueHearthstoneAutoEffects(game) {
        while (game.status === "playing" && !game.pending) {
            const hsGameState = getGameHsState(game);
            if (typeof hsGameState.pendingTurnFinishSeat === "number") {
                const resumeSeat = hsGameState.pendingTurnFinishSeat;
                hsGameState.pendingTurnFinishSeat = null;
                completeQueuedTurnFinish(game, resumeSeat);
                continue;
            }
            const currentSeat = game.turn ? game.turn.currentSeat : null;
            const currentPlayer = typeof currentSeat === "number" ? game.players[currentSeat] : null;
            if (currentPlayer && getPlayerHsState(currentPlayer).marrowgarSkipTurn) {
                getPlayerHsState(currentPlayer).marrowgarSkipTurn = false;
                requestEndTurn(game);
                continue;
            }
            if (runQueuedAutoEffect(game)) {
                continue;
            }
            continueOctosariDeathrattle(game);
            break;
        }
    }
