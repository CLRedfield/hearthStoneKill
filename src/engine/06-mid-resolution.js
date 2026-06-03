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
            if (pending.reason === "endTurn") {
                triggerKelthuzadRecycle(game, actorSeat, removed.length);
            }
            if (pending.reason === "endTurn") {
                triggerKelthuzadRecycle(game, actorSeat, removed.length);
            }
            if (pending.reason === "endTurn") {
                triggerKelthuzadRecycle(game, actorSeat, removed.length);
            }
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
        /*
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
                moveCardsToDiscard(game, removed, actorSeat, "閺冪姴娼ユ稉宥嗘噮");
                logEvent(game, "Hearthstone event.");
                game.pending = canResumePending(game, pending.resume) ? pending.resume : null;
                return okResult();
            }
            if (action.type === "pass") {
                game.pending = null;
                dealDamage(game, pending.sourceSeat, pending.targetSeat, 1, "閺冪姴娼ユ稉宥嗘噮", pending.resume);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            return failResult("Invalid action.");
        }
        */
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
                        damage: pending.damage
                    };
                    return okResult();
                }
            }
            if (action.type === "pass") {
                if (pending.type === "sha-response") {
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.targetSeat, pending.damage, "鏉€");
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    const reason = pending.cardName === "nanman" ? "鍗楄洰鍏ヤ镜" : "涓囩榻愬彂";
                    const nextPending = buildNextAoePending(pending);
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.seat, 1, reason, nextPending);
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
                    dealDamage(game, sourceSeat, loserSeat, pending.damage, "鍐虫枟");
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
            }
            return failResult("Invalid action.");
        }
        return failResult("Invalid action.");
    }

    function removeDiscardCardById(game, cardId) {
        if (!cardId) {
            return null;
        }
        const index = game.discard.findIndex((card) => card.id === cardId);
        if (index === -1) {
            return null;
        }
        return game.discard.splice(index, 1)[0];
    }

    function drawJudgeCard(game) {
        ensureDeck(game);
        if (game.deck.length === 0) {
            return null;
        }
        const card = game.deck.pop();
        game.discard.push(card);
        recordTurnDiscardedCards(game, [card]);
        return card;
    }

    function buildYijiPending(game, seat, cardIds, resumePending = null) {
        const validCardIds = (cardIds || []).filter(Boolean);
        const hasOtherPlayer = game.players.some((player) => player.alive && player.seat !== seat);
        if (validCardIds.length === 0 || !hasOtherPlayer) {
            return resumePending;
        }
        return {
            type: "yiji",
            seat,
            cardIds: validCardIds,
            resume: resumePending
        };
    }

    function dealDamage(game, sourceSeat, targetSeat, amount, reason, resumePending = null, damageCard = null) {
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return;
        }
        amount = absorbDamageWithShields(game, targetSeat, amount);
        if (amount <= 0) {
            return;
        }
        target.hp -= amount;
        const sourceName = typeof sourceSeat === "number" ? game.players[sourceSeat].name : "绯荤粺";
        logEvent(game, "Hearthstone event.");

        let chainedPending = resumePending;

        if (hasSkill(target, "jianxiong")) {
            const gained = damageCard ? removeDiscardCardById(game, damageCard.id) : null;
            if (gained) {
                gainCards(game, targetSeat, [gained], "濂搁泟");
                logEvent(game, "Hearthstone event.");
            }
        }

        if (hasSkill(target, "fankui") && typeof sourceSeat === "number") {
            const source = game.players[sourceSeat];
            if (source && source.alive && source.hand.length > 0) {
                const stolen = takeRandomCards(game, sourceSeat, 1);
                gainCards(game, targetSeat, stolen, "鍙嶉");
                logEvent(game, "Hearthstone event.");
            }
        }

        if (hasSkill(target, "ganglie") && typeof sourceSeat === "number") {
            const source = game.players[sourceSeat];
            const judgeCard = drawJudgeCard(game);
            if (source && source.alive && judgeCard) {
                if (isBlack(judgeCard)) {
                    if (source.hand.length > 0) {
                        const thrown = takeRandomCards(game, sourceSeat, 1);
                        moveCardsToDiscard(game, thrown, sourceSeat, "鍒氱儓");
                        logEvent(game, "Hearthstone event.");
                    }
                } else {
                    logEvent(game, "Hearthstone event.");
                    dealDamage(game, targetSeat, sourceSeat, 1, "鍒氱儓", chainedPending);
                    if (game.pending) {
                        chainedPending = game.pending;
                        game.pending = null;
                    }
                }
            }
        }

        if (hasSkill(target, "yiji")) {
            const drawn = drawCards(game, targetSeat, 2);
            logEvent(game, "Hearthstone event.");
            chainedPending = buildYijiPending(game, targetSeat, drawn.map((card) => card.id), chainedPending);
        }

        if (target.hp <= 0) {
            setPendingRescue(game, targetSeat, sourceSeat, chainedPending);
            return;
        }
        if (chainedPending) {
            game.pending = chainedPending;
        }
    }

    function resolveCardEffect(game, sourceSeat, cardName, targetSeats, damageBonus, effectCard = null, options = {}) {
        if (cardName === "sha") {
            const targetSeat = targetSeats[0];
            if (options.forceDamage) {
                dealDamage(game, sourceSeat, targetSeat, 1 + damageBonus, "鏉€", null, effectCard);
                return;
            }
            game.pending = {
                type: "sha-response",
                seat: targetSeat,
                sourceSeat,
                targetSeat,
                responseCard: "shan",
                required: hasSkill(game.players[sourceSeat], "wushuang") ? 2 : 1,
                damage: 1 + damageBonus,
                damageCard: effectCard
            };
            return;
        }
        if (cardName === "tao") {
            recoverHp(game, sourceSeat, 1);
            return;
        }
        if (cardName === "juedou") {
            const targetSeat = targetSeats[0];
            game.pending = {
                type: "duel-response",
                seat: targetSeat,
                otherSeat: sourceSeat,
                responseCard: "sha",
                required: hasSkill(game.players[sourceSeat], "wushuang") ? 2 : 1,
                damage: 1 + damageBonus,
                damageCard: effectCard
            };
            return;
        }
        if (cardName === "guohe") {
            const targetSeat = targetSeats[0];
            const discarded = takeRandomCards(game, targetSeat, 1);
            if (discarded.length > 0) {
                game.discard.push(...discarded);
                logEvent(game, "Hearthstone event.");
            }
            return;
        }
        if (cardName === "shunshou") {
            const targetSeat = targetSeats[0];
            const stolen = takeRandomCards(game, targetSeat, 1);
            if (stolen.length > 0) {
                gainCards(game, sourceSeat, stolen, "椤烘墜鐗电緤");
                logEvent(game, "Hearthstone event.");
            }
            return;
        }
        if (cardName === "nanman" || cardName === "wanjian") {
            const queue = game.players.filter((player) => player.alive && player.seat !== sourceSeat).map((player) => player.seat);
            if (queue.length === 0) {
                return;
            }
            game.pending = {
                type: "aoe-response",
                seat: queue[0],
                sourceSeat,
                responseCard: cardName === "nanman" ? "sha" : "shan",
                required: 1,
                damage: 1,
                cardName,
                damageCard: effectCard,
                queue: queue.slice(1)
            };
            return;
        }
        if (cardName === "wuzhong") {
            drawCards(game, sourceSeat, 2);
        }
    }

    function handleSkillAction(game, seat, action) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return failResult("Invalid action.");
        }
        if (action.skillId === "rende") {
            if (!hasSkill(player, "rende")) {
                return failResult("Invalid action.");
            }
            if (player.turnFlags.rendeCount >= 2) {
                return failResult("Invalid action.");
            }
            if (!action.cardIds || action.cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const cards = removeCardsByIds(game, seat, action.cardIds);
            if (cards.length !== 1) {
                return failResult("Invalid action.");
            }
            gainCards(game, action.targetSeat, cards, "浠佸痉");
            player.turnFlags.rendeCount += 1;
            logEvent(game, "Hearthstone event.");
            if (player.turnFlags.rendeCount >= 2 && player.hp < player.maxHp) {
                recoverHp(game, seat, 1);
                logEvent(game, "Hearthstone event.");
            }
            return okResult();
        }
        if (action.skillId === "zhiheng") {
            if (!hasSkill(player, "zhiheng")) {
                return failResult("Invalid action.");
            }
            if (player.turnFlags.zhihengUsed) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length < 1 || cardIds.length > player.hand.length) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== cardIds.length) {
                return failResult("Invalid action.");
            }
            player.turnFlags.zhihengUsed = true;
            moveCardsToDiscard(game, removed, seat, "鍒惰　");
            drawCards(game, seat, removed.length);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === "kurou") {
            if (!hasSkill(player, "kurou")) {
                return failResult("Invalid action.");
            }
            if (player.hp <= 1) {
                return failResult("Invalid action.");
            }
            player.hp -= 1;
            drawCards(game, seat, 2);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === "qingnang") {
            if (!hasSkill(player, "qingnang")) {
                return failResult("Invalid action.");
            }
            if (player.turnFlags.qingnangUsed) {
                return failResult("Invalid action.");
            }
            if (!action.cardIds || action.cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            if (game.players[action.targetSeat].hp >= game.players[action.targetSeat].maxHp) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, action.cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            player.turnFlags.qingnangUsed = true;
            moveCardsToDiscard(game, removed, seat, "闈掑泭");
            recoverHp(game, action.targetSeat, 1, seat);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.serenaPoison) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.serenaPoison)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length !== 3) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== 3) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "姝规瘨");
            const target = game.players[action.targetSeat];
            const beforeHp = player.hp;
            const tempHp = player.hp;
            const tempMaxHp = player.maxHp;
            player.hp = Math.min(target.hp, target.maxHp);
            player.maxHp = target.maxHp;
            target.hp = Math.min(tempHp, tempMaxHp);
            target.maxHp = tempMaxHp;
            const playerWeapons = getEquippedWeapons(player);
            const targetWeapons = getEquippedWeapons(target);
            setEquippedWeapons(player, targetWeapons);
            setEquippedWeapons(target, playerWeapons);
            player.hp = player.maxHp;
            target.hp = target.maxHp;
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            const gained = Math.max(0, player.hp - beforeHp);
            if (gained > 0) {
                drawCards(game, seat, gained);
                logEvent(game, "Hearthstone event.");
            }
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nefarianRoar) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nefarianRoar)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            getPlayerHsState(player).lowRoarTargetSeat = action.targetSeat;
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.mutanusDevour) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.mutanusDevour)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (targetSeats.length !== 2) {
                return failResult("Invalid action.");
            }
            const donor = game.players[targetSeats[0]];
            const shieldOwner = game.players[targetSeats[1]];
            if (!donor || !shieldOwner || !donor.alive || !shieldOwner.alive || donor.seat === shieldOwner.seat) {
                return failResult("Invalid action.");
            }
            if (donor.hand.length === 0) {
                return failResult("Invalid action.");
            }
            const stolen = takeRandomCards(game, donor.seat, 1);
            if (stolen.length === 0) {
                return failResult("Invalid action.");
            }
            getPlayerHsState(shieldOwner).shields.push(stolen[0]);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.midaLight) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.midaLight)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (player.hp <= 2) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            if (targetSeats.length !== 2) {
                return failResult("Invalid action.");
            }
            if (targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "鍏夋槑鑳介噺");
            recoverHp(game, targetSeats[0], 1, seat);
            drawCards(game, targetSeats[1], 1);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.modresFireEye) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.modresFireEye)) {
                return failResult("Invalid action.");
            }
            const hsState = getPlayerHsState(player);
            if (hsState.fireEyeCards.length < 5) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const spent = hsState.fireEyeCards.splice(0, 5);
            game.discard.push(...spent);
            logEvent(game, "Hearthstone event.");
            dealDamage(game, seat, action.targetSeat, 10, "鐏溂");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.illuciaRift) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.illuciaRift)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            swapHandsBetweenPlayers(game, seat, action.targetSeat);
            getGameHsState(game).activeHandSwap = { sourceSeat: seat, targetSeat: action.targetSeat };
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.patchwerkBerserk) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.patchwerkBerserk)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            dealDamage(game, seat, action.targetSeat, 1, "鐙傛毚");
            if (game.status === "playing" && player.alive) {
                dealDamage(game, action.targetSeat, seat, 1, "鐙傛毚");
            }
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.loathebMist) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.loathebMist)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const targetHsState = getPlayerHsState(game.players[action.targetSeat]);
            if (!targetHsState.toxicMistSources.includes(seat)) {
                targetHsState.toxicMistSources.push(seat);
            }
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.lanathelSiphon) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.lanathelSiphon)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (targetSeats.length !== 2 || targetSeats[0] === targetSeats[1]) {
                return failResult("Invalid action.");
            }
            if (targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                return failResult("Invalid action.");
            }
            const highestSeats = getHighestMaxHpSeats(game);
            const lowestSeats = getLowestHpSeats(game);
            if (!highestSeats.includes(targetSeats[0]) || !lowestSeats.includes(targetSeats[1])) {
                return failResult("Invalid action.");
            }
            const donor = game.players[targetSeats[0]];
            const receiver = game.players[targetSeats[1]];
            donor.maxHp = Math.max(1, donor.maxHp - 1);
            donor.hp = Math.min(donor.hp, donor.maxHp);
            receiver.maxHp += 1;
            recoverHp(game, receiver.seat, 1, seat);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.lanathelBloodDrink) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.lanathelBloodDrink)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length < 1) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== cardIds.length) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "楗");
            drawCards(game, seat, removed.length);
            if (Math.floor(removed.length / 2) > 0) {
                recoverHp(game, seat, Math.floor(removed.length / 2));
            }
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.kelthuzadFrost) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadFrost)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const targetHsState = getPlayerHsState(game.players[action.targetSeat]);
            targetHsState.nextTurnHandLimitAdjust = Math.min(targetHsState.nextTurnHandLimitAdjust || 0, -4);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.zyrellaFaith) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaFaith)) {
                return failResult("Invalid action.");
            }
            const hsState = getPlayerHsState(player);
            if (hsState.faithUsed) {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(hsState.faithCards) || hsState.faithCards.length === 0) {
                return failResult("Invalid action.");
            }
            const restored = hsState.faithCards.splice(0);
            player.hand.push(...restored);
            hsState.faithBorrowedCardIds = restored.map((card) => card.id);
            hsState.faithUsed = true;
            hsState.zyrellaMode = null;
            player.skills = [];
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.natalieVoid) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.natalieVoid)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(action.cardIds) || action.cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, action.cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "铏氭棤");
            const discardedCount = discardTargetCardsBySuit(game, seat, action.targetSeat, removed[0].suit, "铏氭棤");
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.lokholarFreeze) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.lokholarFreeze)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (targetSeats.length < 1 || targetSeats.length > 3) {
                return failResult("Invalid action.");
            }
            if (targetSeats.some((targetSeat) => targetSeat === seat || !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                return failResult("Invalid action.");
            }
            const freezeCount = Math.max(player.hand.length - 1, 0);
            if (freezeCount <= 0) {
                return failResult("Invalid action.");
            }
            markSkillUsed(player, action.skillId);
            queueFreezeChoiceSequence(game, seat, targetSeats, freezeCount, "鍐板皝", { sourceSeat: seat });
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.yshaarjCorrupt) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(action.cardIds) || action.cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, action.cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "鑵愯殌");
            player.turnFlags.yshaarjCorruptNumber = removed[0].number;
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.tessScavenge) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.tessScavenge)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const chosen = chooseBestDiscardCardForSeat(game, seat);
            if (!chosen) {
                return failResult("Invalid action.");
            }
            const gained = removeDiscardCardById(game, chosen.id);
            if (!gained) {
                return failResult("Invalid action.");
            }
            gainCards(game, seat, [gained], "缈绘壘");
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.silasSpin) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.silasSpin)) {
                return failResult("Invalid action.");
            }
            if ((player.turnFlags.silasSpinCount || 0) >= 3) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const target = game.players[action.targetSeat];
            if (target.hand.length === 0) {
                return failResult("Invalid action.");
            }
            const stolenCard = target.hand
                .slice()
                .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)[0];
            const stolen = removeCardsByIds(game, target.seat, [stolenCard.id]);
            if (stolen.length !== 1) {
                return failResult("Invalid action.");
            }
            gainCards(game, seat, stolen, "鏃嬭浆");
            const giveCard = player.hand
                .slice()
                .sort((a, b) => scoreCardForSeat(game, seat, a) - scoreCardForSeat(game, seat, b) || a.number - b.number)[0];
            if (!giveCard) {
                return failResult("Invalid action.");
            }
            const gifted = removeCardsByIds(game, seat, [giveCard.id]);
            if (gifted.length !== 1) {
                return failResult("Invalid action.");
            }
            gainCards(game, target.seat, gifted, "鏃嬭浆");
            player.turnFlags.silasSpinCount = (player.turnFlags.silasSpinCount || 0) + 1;
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.guldanFelFire) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.guldanFelFire)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Fel Fire has already been used this turn.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length !== 2) {
                return failResult("Fel Fire requires discarding exactly 2 cards.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Choose another living target.");
            }
            const target = game.players[action.targetSeat];
            const weapons = getEquippedWeapons(target).slice().sort((a, b) => getWeaponRange(b) - getWeaponRange(a) || b.number - a.number);
            if (weapons.length === 0) {
                return failResult("The target has no weapon to seize.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== 2) {
                return failResult("The selected discard cards were not found.");
            }
            moveCardsToDiscard(game, removed, seat, "guldan-fel-fire");
            const seized = removeEquippedWeaponById(target, weapons[0].id);
            if (!seized) {
                return failResult("Failed to seize the target weapon.");
            }
            getPlayerHsState(player).felFireCards.push(seized);
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} uses Fel Fire on ${target.name}, seizing [${CARD_META[seized.name] ? CARD_META[seized.name].label : seized.name}].`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.guldanSoulSplit) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.guldanSoulSplit)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Soul Split has already been used this turn.");
            }
            if (typeof action.targetSeat !== "number" || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Choose a living target.");
            }
            const target = game.players[action.targetSeat];
            const targetHsState = getPlayerHsState(target);
            targetHsState.guldanSoulSplitPendingDraw = (targetHsState.guldanSoulSplitPendingDraw || 0) + 4;
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} uses Soul Split on ${target.name}.`);
            dealDamage(game, seat, target.seat, 1, "guldan-soul-split");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.cthunWhisper) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunWhisper)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Whisper has already been used this turn.");
            }
            if (!game.players.some((target) => target.alive && target.seat !== seat)) {
                return failResult("There is no other living target.");
            }
            if (!useCthunWhisper(game, seat)) {
                return failResult("Failed to resolve Whisper.");
            }
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nzothAbyss) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothAbyss)) {
                return failResult("You do not have this skill.");
            }
            const hsState = getPlayerHsState(player);
            const mode = chooseNzothAbyssMode(player);
            if (!mode) {
                return failResult("There are not enough Sink cards to use Abyss.");
            }
            if (mode === "big") {
                const chosen = SUIT_ORDER
                    .map((suit) => hsState.nzothSinkCards.find((card) => card.suit === suit))
                    .filter(Boolean)
                    .slice(0, 4);
                const removed = removeNzothSinkCardsByIds(player, chosen.map((card) => card.id));
                game.discard.push(...removed);
                drawCards(game, seat, 2);
                recoverHp(game, seat, 2, seat);
                const targetSeat = chooseBestEnemySeats(game, seat, 1)[0];
                if (typeof targetSeat === "number") {
                    dealDamage(game, seat, targetSeat, 2, "nzoth-abyss");
                }
                logEvent(game, `${player.name} consumes ${removed.length} Sink cards for Abyss.`);
                return okResult();
            }
            const bestGroup = SUIT_ORDER
                .map((suit) => ({
                    suit,
                    cards: hsState.nzothSinkCards.filter((card) => card.suit === suit)
                }))
                .filter((group) => group.cards.length >= 2)
                .sort((a, b) => b.cards.length - a.cards.length)[0];
            if (!bestGroup) {
                return failResult("There are not enough matching Sink cards.");
            }
            const removed = removeNzothSinkCardsByIds(player, bestGroup.cards.slice(0, 2).map((card) => card.id));
            game.discard.push(...removed);
            drawCards(game, seat, 1);
            logEvent(game, `${player.name} consumes 2 ${bestGroup.suit} Sink cards for Abyss.`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nzothEssence) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothEssence)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Essence has already been used this turn.");
            }
            if (player.hand.length === 0) {
                return failResult("You need at least 1 hand card to set Essence.");
            }
            const hsState = getPlayerHsState(player);
            hsState.nzothEssenceSuit = choosePreferredSuit(player.hand);
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} sets Essence to ${hsState.nzothEssenceSuit}.`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nzothAwaken) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothAwaken)) {
                return failResult("You do not have this skill.");
            }
            const hsState = getPlayerHsState(player);
            if (hsState.nzothAwakenUsed) {
                return failResult("Awaken has already been used.");
            }
            if (player.maxHp <= 1) {
                return failResult("You cannot reduce max HP any further.");
            }
            hsState.nzothAwakenUsed = true;
            hsState.nzothAwakenActive = true;
            player.maxHp = Math.max(1, player.maxHp - 1);
            player.hp = Math.min(player.hp, player.maxHp);
            recoverHp(game, seat, 1, seat, { ignoreNzothAwaken: true });
            logEvent(game, `${player.name} uses Awaken and twists all healing until the next turn.`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.alleriaArrow) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.alleriaArrow)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Arrow has already been used this turn.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Choose another living target.");
            }
            const target = game.players[action.targetSeat];
            const markedCard = chooseAlleriaMarkedCard(game, seat, target.seat);
            if (!markedCard) {
                return failResult("The target has no card to discard.");
            }
            const removedMark = removeChosenCardFromPlayer(game, target.seat, markedCard);
            if (removedMark.length !== 1) {
                return failResult("Failed to discard the marked card.");
            }
            moveCardsToDiscard(game, removedMark, target.seat, "alleria-arrow-mark");
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} uses Arrow on ${target.name}, discarding a marked card with number ${removedMark[0].number}.`);
            const plan = findBestAlleriaPlan(game, seat, target.seat, removedMark[0].number);
            if (!plan) {
                return okResult();
            }
            const spent = removeCardsByIds(game, seat, plan.cardIds);
            if (spent.length !== plan.cardIds.length) {
                moveCardsToDiscard(game, spent, seat, "alleria-arrow");
                return okResult();
            }
            moveCardsToDiscard(game, spent, seat, "alleria-arrow");
            if (plan.outcome === "damage") {
                logEvent(game, `${target.name} chooses to take damage from Arrow.`);
                dealDamage(game, seat, target.seat, plan.cardCount, "alleria-arrow");
            } else {
                logEvent(game, `${target.name} lets ${player.name} draw cards from Arrow.`);
                drawCards(game, seat, plan.cardCount + 3);
            }
            return okResult();
        }
        return failResult("Invalid action.");
    }
