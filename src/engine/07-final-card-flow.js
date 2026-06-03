    function buildNextAoePending(pending) {
        if (!pending || pending.type !== "aoe-response") {
            return null;
        }
        if (pending.queue.length === 0) {
            return null;
        }
        return {
            type: "aoe-response",
            seat: pending.queue[0],
            sourceSeat: pending.sourceSeat,
            responseCard: pending.responseCard,
            required: pending.required,
            damage: pending.damage,
            cardName: pending.cardName,
            damageCard: pending.damageCard,
            passEffect: pending.passEffect,
            followUp: pending.followUp,
            reasonText: pending.reasonText,
            queue: pending.queue.slice(1)
        };
    }

    function resolvePendingAction(game, actorSeat, action) {
        const pending = game.pending;
        if (!pending || pending.seat !== actorSeat) {
            return failResult("Invalid action.");
        }
        if (pending.type === "discard") {
            if (action.type !== "discard") {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(action.cardIds) || action.cardIds.length !== pending.count) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, actorSeat, action.cardIds);
            if (removed.length !== pending.count) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, actorSeat, "寮冪墝");
            logEvent(game, "Hearthstone event.");
            game.pending = null;
            if (pending.reason === "endTurn") {
                finishTurn(game, actorSeat);
            }
            return okResult();
        }
        if (pending.type === "rescue") {
            if (action.type === "rescue") {
                const player = game.players[actorSeat];
                const card = player.hand.find((item) => item.id === action.cardId);
                if (!card || card.name !== "tao") {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, [action.cardId]);
                game.discard.push(...removed);
                recoverHp(game, pending.targetSeat, 1, actorSeat);
                logEvent(game, "Hearthstone event.");
                if (game.players[pending.targetSeat].hp > 0) {
                    game.pending = pending.resume || null;
                } else {
                    moveRescueSeat(game, actorSeat);
                }
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            if (action.type === "pass") {
                moveRescueSeat(game, actorSeat);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            return failResult("Invalid action.");
        }
        if (pending.type === "yiji") {
            if (action.type === "yiji") {
                const cardIds = Array.from(new Set(action.cardIds || []));
                if (cardIds.length < 1 || cardIds.some((cardId) => !pending.cardIds.includes(cardId))) {
                    return failResult("Invalid action.");
                }
                if (typeof action.targetSeat !== "number" || action.targetSeat === actorSeat || !game.players[action.targetSeat].alive) {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, cardIds);
                if (removed.length !== cardIds.length) {
                    return failResult("Invalid action.");
                }
                gainCards(game, action.targetSeat, removed, "閬楄");
                logEvent(game, "Hearthstone event.");
                game.pending = pending.resume || null;
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            if (action.type === "pass") {
                game.pending = pending.resume || null;
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            return failResult("Invalid action.");
        }
        if (pending.type === "lokara-response") {
            if (action.type === "respond") {
                const player = game.players[actorSeat];
                const cardIds = Array.isArray(action.cardIds) ? action.cardIds : [];
                if (cardIds.length !== pending.required) {
                    return failResult("Invalid action.");
                }
                const cards = cardIds.map((cardId) => player.hand.find((item) => item.id === cardId));
                if (cards.some((card) => !card || !cardCanRespond(player, card, pending.responseCard))) {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, cardIds);
                moveCardsToDiscard(game, removed, actorSeat, "鏃犲潥涓嶆懅");
                logEvent(game, "Hearthstone event.");
                game.pending = canResumePending(game, pending.resume) ? pending.resume : null;
                return okResult();
            }
            if (action.type === "pass") {
                game.pending = null;
                dealDamage(game, pending.sourceSeat, pending.targetSeat, 1, "鏃犲潥涓嶆懅", pending.resume);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            return failResult("Invalid action.");
        }
        if (pending.type === "sha-response" || pending.type === "aoe-response" || pending.type === "duel-response") {
            if (action.type === "respond") {
                const player = game.players[actorSeat];
                const cardIds = Array.isArray(action.cardIds) ? action.cardIds : [];
                if (cardIds.length !== pending.required) {
                    return failResult("Invalid action.");
                }
                const cards = cardIds.map((cardId) => player.hand.find((item) => item.id === cardId));
                if (cards.some((card) => !card || !cardCanRespond(player, card, pending.responseCard))) {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, cardIds);
                game.discard.push(...removed);
                logEvent(game, "Hearthstone event.");
                if (pending.type === "sha-response") {
                    game.pending = null;
                    logEvent(game, "Hearthstone event.");
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    advanceAoeQueue(game);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const currentResponder = pending.seat;
                    const nextResponder = pending.otherSeat;
                    game.pending = {
                        type: "duel-response",
                        seat: nextResponder,
                        otherSeat: currentResponder,
                        responseCard: "sha",
                        required: hasSkill(game.players[currentResponder], "wushuang") ? 2 : 1,
                        damage: pending.damage,
                        damageCard: pending.damageCard
                    };
                    return okResult();
                }
            }
            if (action.type === "pass") {
                if (pending.type === "sha-response") {
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.targetSeat, pending.damage, "鏉€", null, pending.damageCard);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    const reason = pending.cardName === "nanman" ? "鍗楄洰鍏ヤ镜" : "涓囩榻愬彂";
                    const nextPending = buildNextAoePending(pending);
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.seat, pending.damage, reason, nextPending, pending.damageCard);
                    if (!game.pending) {
                        game.pending = nextPending;
                    }
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const loserSeat = pending.seat;
                    const sourceSeat = pending.otherSeat;
                    game.pending = null;
                    dealDamage(game, sourceSeat, loserSeat, pending.damage, "鍐虫枟", null, pending.damageCard);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
            }
            return failResult("Invalid action.");
        }
        return failResult("Invalid action.");
    }

    function scoreDeckCardForPlayer(player, card) {
        const weight = {
            tao: 10,
            shan: 8,
            sha: 7,
            wuzhong: 9,
            nanman: 7,
            wanjian: 7,
            juedou: 7,
            zhuge: 8,
            qinglong: 7,
            qinggang: 7,
            fangtian: 7
        }[card.name] || 5;
        if (player.hp <= 2 && card.name === "tao") {
            return weight + 4;
        }
        return weight;
    }

    function applyGuanxing(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, "guanxing") || game.deck.length === 0) {
            return;
        }
        const count = Math.min(5, game.deck.length);
        const peeked = game.deck.splice(-count);
        peeked.sort((a, b) => scoreDeckCardForPlayer(player, a) - scoreDeckCardForPlayer(player, b));
        game.deck.push(...peeked);
        logEvent(game, "Hearthstone event.");
    }

    function resolveJudgement(game, seat, reason) {
        const judgeCard = drawJudgeCard(game);
        if (!judgeCard) {
            return null;
        }
        logEvent(game, "Hearthstone event.");
        if (isCthunShatterCard(judgeCard.name)) {
            resolveCthunShatterEffect(game, judgeCard, seat, "judge");
        }
        return judgeCard;
    }

    function gainJudgementCardIfNeeded(game, seat, judgeCard) {
        const player = game.players[seat];
        if (!player || !judgeCard || !hasSkill(player, "tiandu")) {
            return;
        }
        const gained = removeDiscardCardById(game, judgeCard.id);
        if (gained) {
            gainCards(game, seat, [gained], "澶╁");
            logEvent(game, "Hearthstone event.");
        }
    }

    function getAttackRange(player) {
        const weapons = getEquippedWeapons(player);
        let range = weapons.length > 0 ? Math.max(...weapons.map((weapon) => {
            if (weapon && weapon.name === "hs_warglaives_of_azzinoth") {
                return player.turnFlags ? (player.turnFlags.cardsDrawnThisTurn || 0) : 0;
            }
            return getWeaponRange(weapon);
        })) : 1;
        if (hasSkill(player, "mashu")) {
            range += 1;
        }
        return range;
    }

    function canUseShaThisTurn(game, seat) {
        const player = game.players[seat];
        if (isGhostPlayActive(player)) {
            return true;
        }
        if (hasSkill(player, "paoxiao")) {
            return true;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.hagathaHex)) {
            return true;
        }
        if (getEquippedWeapons(player).some((weapon) => weapon.name === "zhuge")) {
            return true;
        }
        return game.turn && game.turn.shaUsed < getEffectiveShaLimit(game, seat);
    }

    function cardCanBeTarget(game, sourceSeat, targetSeat, cardName) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        const meta = CARD_META[cardName];
        if (!source || !target || !canPlayerAct(source) || !target.alive) {
            return false;
        }
        if (meta && meta.targets === 0) {
            return false;
        }
        if (sourceSeat === targetSeat) {
            return Boolean(meta && meta.selfTargetAllowed);
        }
        if (meta && meta.type === "trick" && meta.targets > 0 && sourceSeat !== targetSeat && hasEquippedArmorNamed(target, "hs_protective_robe")) {
            return false;
        }
        if (hasSkill(target, "kongcheng") && target.hand.length === 0 && (isCardSource(cardName, "sha") || cardName === "juedou")) {
            return false;
        }
        if (hasSkill(target, "qianxun") && cardName === "shunshou") {
            return false;
        }
        if (isCardSource(cardName, "sha") && getPlayerHsState(target).shaUntargetableTurnSeat === (game.turn ? game.turn.currentSeat : null)) {
            return false;
        }
        if (isCardSource(cardName, "sha")) {
            if (cardName === "hs_charge" && getPlayerHsState(source).cthunEyeChargeCount > 0) {
                return true;
            }
            return getDistance(game, sourceSeat, targetSeat) <= getAttackRange(source);
        }
        if (cardName === "shunshou") {
            if (target.hand.length === 0) {
                return false;
            }
            if (hasSkill(source, "qicai")) {
                return true;
            }
            return getDistance(game, sourceSeat, targetSeat) <= 1;
        }
        if (cardName === "guohe") {
            return target.hand.length > 0 || targetHasAnyEquipment(target);
        }
        if (cardName === "juedou") {
            return true;
        }
        if (cardName === "hs_mind_vision" || cardName === "hs_evil_whispers") {
            return getPlayerCardCount(target) > 0;
        }
        if (cardName === "hs_bottled_lightning") {
            return sourceSeat === targetSeat || source.hand.length > 1;
        }
        if (cardName === "hs_duel" || cardName === "hs_reckless_charge" || cardName === "hs_guldan_hand" || cardName === "hs_corruption") {
            return true;
        }
        return true;
    }

    function getValidTargetSeats(game, seat, cardName) {
        return game.players
            .filter((player) => player.alive && (player.seat !== seat || (CARD_META[cardName] && CARD_META[cardName].selfTargetAllowed)))
            .filter((player) => cardCanBeTarget(game, seat, player.seat, cardName))
            .map((player) => player.seat);
    }

    function getShadowstepCandidates(game, seat, excludeCardId = null) {
        if (!game || !game.turn || game.turn.currentSeat !== seat || !Array.isArray(game.turn.discardedCardIds)) {
            return [];
        }
        const discardedIds = new Set(game.turn.discardedCardIds.filter(Boolean));
        if (excludeCardId) {
            discardedIds.delete(excludeCardId);
        }
        return (game.discard || []).filter((card) => card && discardedIds.has(card.id));
    }

    function chooseShadowstepCardForSeat(game, seat, excludeCardId = null) {
        const candidates = getShadowstepCandidates(game, seat, excludeCardId);
        if (candidates.length === 0) {
            return null;
        }
        return candidates
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)[0] || null;
    }

    function getPlayableModesForCard(game, seat, card) {
        const player = game.players[seat];
        const modes = new Set();
        const meta = CARD_META[card.name];
        if (!player || !canPlayerAct(player) || !meta) {
            return [];
        }
        if (getPlayerHsState(player).frozenCardIds.includes(card.id)) {
            return [];
        }
        if (hasReachedCardUseLimit(game, seat)) {
            return [];
        }
        if (meta.type === "equip") {
            if (card.name !== "hs_thousand_truths_blade" || (game.turn && game.turn.currentSeat === seat && (player.turnFlags.cardsUsed || 0) === 6)) {
                modes.add(card.name);
            }
        }
        if (meta.type === "trick" && meta.targets === 0 && !meta.reactiveOnly && !isCardSource(card.name, "sha") && !isCardSource(card.name, "jiu")) {
            if (card.name !== "hs_shadowstep" || chooseShadowstepCardForSeat(game, seat)) {
                modes.add(card.name);
            }
        }
        if (meta.type === "trick" && typeof meta.targets === "number" && meta.targets > 0 && getValidTargetSeats(game, seat, card.name).length > 0) {
            if (card.name !== "hs_generous_gift" || player.hand.length > 1) {
                modes.add(card.name);
            }
        }
        const actualShaMode = card.name === "hs_charge" && hasEquippedWeaponNamed(player, "hs_sulfuras") ? "hs_fireball" : card.name;
        const canUseShaCard = isCardSource(card.name, "sha")
            && ((card.name === "hs_charge" && getPlayerHsState(player).cthunEyeChargeCount > 0) || canUseShaThisTurn(game, seat));
        if (canUseShaCard && getValidTargetSeats(game, seat, actualShaMode).length > 0) {
            modes.add(actualShaMode);
        }
        if (isCardSource(card.name, "tao")
            && !hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge)
            && card.name !== "hs_linked_heal"
            && player.hp < player.maxHp) {
            modes.add(card.name);
        }
        if (isCardSource(card.name, "jiu") && game.turn && game.turn.currentSeat === seat) {
            modes.add(card.name);
        }
        if (card.name === "hs_linked_heal"
            && !hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge)
            && getValidTargetSeats(game, seat, card.name).length > 0) {
            const hasHealValue = player.hp < player.maxHp
                || game.players.some((target) => target.alive && target.seat !== seat && target.hp < target.maxHp);
            if (hasHealValue) {
                modes.add(card.name);
            }
        }
        if (card.name === "hs_generous_gift" && player.hand.length > 1 && getValidTargetSeats(game, seat, card.name).length > 0) {
            modes.add("hs_generous_gift");
        }
        if (hasSkill(player, "wusheng") && isRed(card) && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (hasSkill(player, "longdan") && card.name === "shan" && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (hasSkill(player, "qixi") && isBlack(card) && getValidTargetSeats(game, seat, "guohe").length > 0) {
            modes.add("guohe");
        }
        return Array.from(modes);
    }

    function cardCanRespond(player, card, responseName) {
        if (getPlayerHsState(player).frozenCardIds.includes(card.id)) {
            return false;
        }
        if (responseName === "shan" && hasEquippedArmorNamed(player, "hs_tower_shield")) {
            return false;
        }
        if (responseName === "trick") {
            return Boolean(CARD_META[card.name] && CARD_META[card.name].type === "trick");
        }
        if (card.name === responseName || isCardSource(card.name, responseName)) {
            return true;
        }
        if (responseName === "sha") {
            if (hasSkill(player, "wusheng") && isRed(card)) {
                return true;
            }
            if (hasSkill(player, "longdan") && isCardSource(card.name, "shan")) {
                return true;
            }
        }
        if (responseName === "shan") {
            if (hasSkill(player, "longdan") && isCardSource(card.name, "sha")) {
                return true;
            }
            if (hasSkill(player, "qingguo") && isBlack(card)) {
                return true;
            }
            if (hasSkill(player, HEARTHSTONE_SKILL_IDS.modresFireEye) && isCardSource(card.name, "sha")) {
                return true;
            }
        }
        if (responseName === "tao" && hasSkill(player, "jijiu") && isRed(card)) {
            return true;
        }
        return false;
    }

    function performDrawPhase(game, seat) {
        const player = game.players[seat];
        const hsState = getPlayerHsState(player);
        applyGuanxing(game, seat);
        if (hasSkill(player, "luoshen")) {
            while (true) {
                const judgeCard = resolveJudgement(game, seat, "娲涚");
                if (!judgeCard) {
                    break;
                }
                if (isBlack(judgeCard)) {
                    const gained = removeDiscardCardById(game, judgeCard.id);
                    if (gained) {
                        gainCards(game, seat, [gained], "娲涚");
                    }
                } else {
                    break;
                }
            }
        }
        let drawCount = 2;
        if (getGameBattleMode(game) === "2v2" && game.round === 1 && seat === 0) {
            drawCount = 1;
            logEvent(game, `${player.name} 作为虎队先手，首回合改为摸 1 张牌。`);
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonSleep) && !hsState.magtheridonAwakened) {
            drawCount = Math.min(drawCount, 1);
        }
        if (hasEquippedWeaponNamed(player, "hs_aluneth")) {
            drawCount += 2;
            logEvent(game, `${player.name} 的【艾露尼斯】令其额外摸了 2 张牌。`);
        }
        if (hasSkill(player, "yingzi")) {
            drawCount += 1;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.vardisInfuse)) {
            drawCount += 2;
            logEvent(game, "Hearthstone event.");
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.lokholarReborn) && player.hp <= 2) {
            drawCount += 1;
            logEvent(game, "Hearthstone event.");
        }
        if (hasSkill(player, "tuxi")) {
            const targetSeat = pickTuxiTargetSeat(game, seat);
            if (typeof targetSeat === "number" && game.players[targetSeat].hand.length > 0) {
                drawCount = Math.max(1, drawCount - 1);
                const stolen = takeRandomCards(game, targetSeat, 1);
                if (stolen.length > 0) {
                    gainCards(game, seat, stolen, "绐佽");
                    logEvent(game, "Hearthstone event.");
                }
            }
        }
        if (typeof hsState.jaraxxusAshSourceSeat === "number") {
            drawCount = Math.max(0, drawCount - 1);
            logEvent(game, `${player.name} draws 1 fewer card because of Flesh to Ash.`);
        }
        drawCards(game, seat, drawCount);
    }

    function validateTargetList(game, seat, cardName, targetSeats) {
        const meta = CARD_META[cardName];
        const validTargets = getValidTargetSeats(game, seat, cardName);
        const uniqueTargets = Array.from(new Set(targetSeats || []));
        if (cardName === "hs_reckless_charge") {
            if (uniqueTargets.length < 1 || uniqueTargets.length > 2) {
                return false;
            }
            const primarySeat = uniqueTargets[0];
            if (!validTargets.includes(primarySeat)) {
                return false;
            }
            if (uniqueTargets.length === 1) {
                return true;
            }
            const forcedTargets = getValidTargetSeats(game, primarySeat, "sha")
                .filter((targetSeat) => targetSeat !== primarySeat);
            return forcedTargets.includes(uniqueTargets[1]);
        }
        if (meta && typeof meta.targets === "number") {
            return uniqueTargets.length === meta.targets && uniqueTargets.every((targetSeat) => validTargets.includes(targetSeat));
        }
        if (meta && meta.type === "equip") {
            return uniqueTargets.length === 0;
        }
        if (cardName === "tao" || cardName === "wuzhong" || cardName === "nanman" || cardName === "wanjian") {
            return uniqueTargets.length === 0;
        }
        if (uniqueTargets.length !== 1) {
            return false;
        }
        return validTargets.includes(uniqueTargets[0]);
    }

    function handlePlayCardAction(game, seat, action) {
        const player = game.players[seat];
        if (!canPlayerAct(player)) {
            return failResult("The current player cannot play a card.");
        }
        const card = player.hand.find((item) => item.id === action.cardId);
        if (!card) {
            return failResult("That card was not found in hand.");
        }
        const meta = CARD_META[action.asCard];
        const modes = getPlayableModesForCard(game, seat, card);
        if (!modes.includes(action.asCard)) {
            return failResult("That card cannot be used that way right now.");
        }
        if (!validateTargetList(game, seat, action.asCard, action.targetSeats)) {
            return failResult("The selected targets are invalid.");
        }
        const sourceCardName = getCardSourceName(action.asCard);
        const hsState = getPlayerHsState(player);
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonSleep) && !hsState.magtheridonAwakened) {
            return failResult("Sleep prevents this player from using cards.");
        }
        if (hasReachedCardUseLimit(game, seat)) {
            return failResult(`You can use at most ${hsState.cardUseLimit} cards this turn.`);
        }
        const toxicMistResult = consumeToxicMistCosts(game, seat, card);
        if (!toxicMistResult.ok) {
            return toxicMistResult;
        }
        const used = removeCardsByIds(game, seat, [card.id]);
        if (used.length === 0) {
            return failResult("Failed to play the selected card.");
        }
        if (meta && meta.type === "equip") {
            if (meta.subtype === "weapon") {
                equipWeaponCard(game, seat, used[0], "equip-replace");
                logEvent(game, `${player.name} equips [${meta.label}].`);
                trackPlayedCard(game, seat, action.asCard, used[0]);
                rememberTurnCardUsage(game, seat, action.asCard, [], used[0]);
                triggerWeaponEquipEffects(game, seat, used[0]);
                return okResult();
            }
            if (meta.subtype === "armor") {
                equipArmorCard(game, seat, used[0], "equip-replace");
                logEvent(game, `${player.name} equips [${meta.label}].`);
                trackPlayedCard(game, seat, action.asCard, used[0]);
                rememberTurnCardUsage(game, seat, action.asCard, [], used[0]);
                return okResult();
            }
            if (!meta.subtype) {
                player.hand.push(...used);
                return failResult("This equipment subtype is not supported right now.");
            }
        }
        const hagathaStoresSha = sourceCardName === "sha"
            && hasSkill(player, HEARTHSTONE_SKILL_IDS.hagathaHex)
            && Array.isArray(action.targetSeats)
            && action.targetSeats.length === 1;
        const storedByFaith = !hagathaStoresSha && storeZyrellaFaithCard(game, seat, used[0], action.asCard);
        const storedByTwinspell = !hagathaStoresSha && !storedByFaith && storeKhadgarTwinspellCard(game, seat, used[0]);
        const storedByTess = !hagathaStoresSha && !storedByFaith && !storedByTwinspell && storeTessUsedCard(game, seat, used[0]);
        if (!hagathaStoresSha && !storedByFaith && !storedByTwinspell && !storedByTess) {
            moveCardsToDiscard(game, [used[0]], seat, `use-${action.asCard}`);
        }
        if (sourceCardName === "sha") {
            if (game.turn && game.turn.currentSeat === seat) {
                game.turn.shaUsed += 1;
            }
            if (action.asCard === "hs_charge" && hsState.cthunEyeChargeCount > 0) {
                hsState.cthunEyeChargeCount -= 1;
            }
            player.turnFlags.shaUsed = true;
        }
        const cardsUsedBeforePlay = player.turnFlags.cardsUsed || 0;
        const kaelRepeat = hasSkill(player, HEARTHSTONE_SKILL_IDS.kaelthasFel) && ((cardsUsedBeforePlay + 1) % 3 === 0);
        const repeatThisCard = Boolean((game.turn && game.turn.currentSeat === seat && game.turn.nextCardRepeatCount > 0 && action.asCard !== "hs_solar_eclipse") || kaelRepeat);
        if (game.turn && game.turn.currentSeat === seat && game.turn.nextCardRepeatCount > 0 && action.asCard !== "hs_solar_eclipse") {
            game.turn.nextCardRepeatCount -= 1;
        }
        let useLogText = `${player.name} 使用了【${CARD_META[action.asCard].label}】`;
        if (action.asCard === "hs_reckless_charge") {
            const primaryTarget = typeof action.targetSeats[0] === "number" ? game.players[action.targetSeats[0]] : null;
            const forcedTarget = typeof action.targetSeats[1] === "number" ? game.players[action.targetSeats[1]] : null;
            if (primaryTarget && forcedTarget) {
                useLogText += `，指定 ${primaryTarget.name}，并令其对 ${forcedTarget.name} 打出【杀】。`;
            } else if (primaryTarget) {
                useLogText += `，目标为 ${primaryTarget.name}。`;
            } else {
                useLogText += "。";
            }
        } else {
            const targetText = (action.targetSeats || []).map((targetSeat) => game.players[targetSeat].name).join("、");
            useLogText += targetText ? `，目标为 ${targetText}。` : "。";
        }
        logEvent(game, useLogText);
        trackPlayedCard(game, seat, action.asCard, used[0]);
        rememberTurnCardUsage(game, seat, action.asCard, action.targetSeats || [], used[0]);
        maybeTriggerKaelthasMarkedFireball(game, seat, used[0]);
        if (sourceCardName === "sha") {
            triggerHagathaSacrifice(game, seat, "using Kill");
        }
        if (CARD_META[action.asCard].type === "trick" && hasSkill(player, "jizhi")) {
            drawCards(game, seat, 1);
            logEvent(game, `${player.name} triggers Jizhi.`);
        }
        const damageBonus = consumeDamageBoost(game, seat, action.asCard);
        const nextShaBonus = sourceCardName === "sha" ? consumeNextShaDamageBonus(game) : 0;
        const lunarBonus = sourceCardName === "sha" && game.turn ? (game.turn.shaDamageBonus || 0) : 0;
        const shaModifiers = sourceCardName === "sha" ? getShaSkillModifiers(game, seat) : { forceDamage: false, damageBonus: 0 };
        if (sourceCardName === "sha" && shaModifiers.forceDamage) {
            logEvent(game, `${player.name} makes this Kill deal forced damage.`);
        }
        if (sourceCardName === "sha" && shaModifiers.damageBonus > 0) {
            logEvent(game, `${player.name} gains +${shaModifiers.damageBonus} damage for this Kill.`);
        }
        if (sourceCardName === "sha" && nextShaBonus > 0) {
            logEvent(game, `Spores grant this Kill +${nextShaBonus} damage.`);
        }
        if (sourceCardName === "sha" && lunarBonus > 0) {
            logEvent(game, `Lunar Eclipse grants this Kill +${lunarBonus} damage.`);
        }
        const effectOptions = { ...shaModifiers };
        if (action.asCard === "hs_eviscerate" && cardsUsedBeforePlay >= 1) {
            effectOptions.forceDamage = true;
            logEvent(game, `${player.name} triggers the combo effect of Eviscerate.`);
        }
        const totalDamageBonus = damageBonus + shaModifiers.damageBonus + nextShaBonus + lunarBonus;
        if (hagathaStoresSha) {
            if (action.asCard === "hs_lightning_bolt") {
                applyOverload(game, seat, 1, "lightning-bolt");
            }
            const delayedDamage = getAttackCardTotalDamage(game, seat, action.targetSeats[0], action.asCard, totalDamageBonus) + 1;
            storeHagathaHexCard(game, seat, action.targetSeats[0], used[0], action.asCard, delayedDamage);
            return okResult();
        }
        resolveCardEffect(game, seat, action.asCard, action.targetSeats || [], totalDamageBonus, used[0], effectOptions);
        if (kaelRepeat) {
            drawCards(game, seat, 2);
            logEvent(game, `${player.name}'s Fel repeats the card and draws 2 cards.`);
            triggerKaelthasArcane(game, seat);
        }
        if (repeatThisCard) {
            queueAutoEffect(game, {
                type: "repeat-card",
                sourceSeat: seat,
                cardName: action.asCard,
                targetSeats: (action.targetSeats || []).slice(),
                damageBonus: totalDamageBonus,
                effectCard: used[0],
                options: effectOptions
            });
        }
        if (sourceCardName === "sha" && hasSkill(player, HEARTHSTONE_SKILL_IDS.patchwerkSlaughter)) {
            const returned = removeDiscardCardById(game, used[0].id);
            if (returned) {
                player.hand.push(returned);
                if (!hsState.frozenCardIds.includes(returned.id)) {
                    hsState.frozenCardIds.push(returned.id);
                }
                logEvent(game, `${player.name} returns the used Kill to hand in a frozen state.`);
            }
        }
        return okResult();
    }
