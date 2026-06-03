(function () {
    window.installHearthstoneBossEnginePatch = function installHearthstoneBossEnginePatch(ctx) {
        const {
            CARD_META,
            HEARTHSTONE_SKILL_IDS,
            getPlayerHsState,
            hasSkill,
            isSkillUsedThisTurn,
            markSkillUsed,
            resolveJudgement,
            chooseBestRagnarosJudgementPlan,
            getAttitude,
            getAliveSeatCount,
            resolveImmediateDrawAndCast,
            removeCardsByIds,
            moveCardsToDiscard,
            drawCards,
            getPlayerCardCount,
            getEquippedWeapons,
            setEquippedWeapons,
            chooseBestEnemySeats,
            recoverHp,
            freezeRandomHandCard,
            chooseLowestValueCardIds,
            scoreCardForSeat,
            forceCastOrDiscardCard,
            takeUpToCardsFromPlayer,
            handleShaNoDamage,
            advanceAoeQueue,
            maybeAdvanceIfCurrentDead,
            logEvent,
            chooseYoggCounterSeat,
            triggerMidaVoidEnergy,
            gameRoundGetter
        } = ctx;

        const originalResolveCardEffectHs = ctx.getResolveCardEffect();
        ctx.setResolveCardEffect(function patchedResolveCardEffect(game, sourceSeat, cardName, targetSeats, damageBonus, effectCard = null, options = {}) {
            const counterSeat = chooseYoggCounterSeat(game, sourceSeat, cardName, targetSeats || []);
            if (typeof counterSeat === "number") {
                const target = game.players[counterSeat];
                const hsState = getPlayerHsState(target);
                if (hsState.yoggGuardCounterCount > 0) {
                    hsState.yoggGuardCounterCount -= 1;
                    logEvent(game, `${target.name} counters [${CARD_META[cardName] ? CARD_META[cardName].label : cardName}] with Guard.`);
                    return;
                }
            }
            return originalResolveCardEffectHs(game, sourceSeat, cardName, targetSeats, damageBonus, effectCard, options);
        });

        const originalDealDamageHs = ctx.getDealDamage();
        ctx.setDealDamage(function patchedDealDamage(game, sourceSeat, targetSeat, amount, reason, resumePending = null, damageCard = null) {
            const target = game.players[targetSeat];
            if (!target || !target.alive) {
                return 0;
            }
            const targetHsState = getPlayerHsState(target);
            const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
            const isRedDamageCard = Boolean(damageCard) && (damageCard.color === "red" || damageCard.suit === "heart" || damageCard.suit === "diamond");
            if (targetHsState.yoggWheelActive || targetHsState.magtheridonImmuneActive) {
                logEvent(game, `${target.name} is immune to this damage.`);
                if (reason === "杀" && typeof sourceSeat === "number") {
                    handleShaNoDamage(game, sourceSeat, targetSeat);
                }
                return 0;
            }
            if (isRedDamageCard && hasSkill(target, HEARTHSTONE_SKILL_IDS.ragnarosFlameBody)) {
                logEvent(game, `${target.name} ignores damage from a red card.`);
                if (reason === "杀" && typeof sourceSeat === "number") {
                    handleShaNoDamage(game, sourceSeat, targetSeat);
                }
                return 0;
            }
            const hpBefore = target.hp;
            const dealt = originalDealDamageHs(game, sourceSeat, targetSeat, amount, reason, resumePending, damageCard);
            const actualDamage = Math.max(0, Math.min(hpBefore, hpBefore - Math.max(0, target.hp)));
            const round = gameRoundGetter(game);
            if (actualDamage > 0 && hasSkill(target, HEARTHSTONE_SKILL_IDS.magtheridonSleep) && !targetHsState.magtheridonAwakened && targetHsState.magtheridonDamageRound !== round) {
                targetHsState.magtheridonDamageRound = round;
                targetHsState.magtheridonImmuneActive = true;
                logEvent(game, `${target.name} gains dormant immunity after taking damage.`);
            }
            if (actualDamage > 0 && typeof sourceSeat === "number") {
                triggerMidaVoidEnergy(game, sourceSeat, actualDamage);
            }
            if (actualDamage > 0 && reason === "杀" && source && source.alive && hasSkill(source, HEARTHSTONE_SKILL_IDS.kazzakCleave)) {
                const sourceHsState = getPlayerHsState(source);
                if (sourceHsState.kazzakBladeCount > 0) {
                    sourceHsState.kazzakBladeCount -= 1;
                    originalDealDamageHs(game, sourceSeat, targetSeat, 1, "kazzak-cleave", null, null);
                    logEvent(game, `${source.name} spends 1 Blade for Cleave.`);
                }
            }
            return dealt;
        });

        const originalHandleSkillActionHs = ctx.getHandleSkillAction();
        ctx.setHandleSkillAction(function patchedHandleSkillAction(game, seat, action) {
            const player = game.players[seat];
            if (!player || !player.alive) {
                return { ok: false, message: "行动角色无效。" };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.ragnarosJudgement) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.ragnarosJudgement) || isSkillUsedThisTurn(player, action.skillId)) {
                    return { ok: false, message: "【审判烈焰】当前不可用。" };
                }
                const targetSeats = Array.from(new Set(action.targetSeats || []));
                if (targetSeats.length !== 3 || targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                    return { ok: false, message: "请选择恰好3名存活角色。" };
                }
                const results = targetSeats.map((targetSeat) => {
                    const judgeCard = resolveJudgement(game, targetSeat, "ragnaros-judgement");
                    return { seat: targetSeat, value: judgeCard ? judgeCard.number : 0 };
                });
                const plan = chooseBestRagnarosJudgementPlan(game, seat, results);
                const enemyLowest = plan.lowestSeats
                    .filter((targetSeat) => getAttitude(game, seat, targetSeat) < 0)
                    .sort((a, b) => (game.players[a].hp - game.players[b].hp) || (game.players[a].hand.length - game.players[b].hand.length))[0];
                markSkillUsed(player, action.skillId);
                if (typeof enemyLowest === "number") {
                    ctx.getDealDamage()(game, seat, enemyLowest, 2, "ragnaros-judgement");
                }
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.yoggWheel) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggWheel) || isSkillUsedThisTurn(player, action.skillId)) {
                    return { ok: false, message: "【命运之轮】当前不可用。" };
                }
                const hsState = getPlayerHsState(player);
                hsState.yoggWheelActive = true;
                markSkillUsed(player, action.skillId);
                if (hsState.yoggAwakened) {
                    resolveImmediateDrawAndCast(game, seat, getAliveSeatCount(game), "yogg-wheel");
                } else {
                    for (let offset = 0; offset < game.players.length; offset += 1) {
                        const targetSeat = (seat + offset) % game.players.length;
                        if (game.players[targetSeat] && game.players[targetSeat].alive) {
                            resolveImmediateDrawAndCast(game, targetSeat, 1, "yogg-wheel");
                        }
                    }
                }
                hsState.yoggWheelActive = false;
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.magtheridonWake) {
                const hsState = getPlayerHsState(player);
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonWake) || hsState.magtheridonAwakened) {
                    return { ok: false, message: "【唤醒】当前不可用。" };
                }
                const cardIds = Array.from(new Set(action.cardIds || []));
                const cards = cardIds.map((cardId) => player.hand.find((card) => card.id === cardId));
                if (cards.length < 1 || cards.some((card) => !card) || cards.reduce((sum, card) => sum + card.number, 0) !== 24) {
                    return { ok: false, message: "发动【唤醒】需要弃置点数和为24的牌。" };
                }
                const removed = removeCardsByIds(game, seat, cardIds);
                moveCardsToDiscard(game, removed, seat, "magtheridon-wake");
                hsState.magtheridonAwakened = true;
                hsState.magtheridonImmuneActive = false;
                game.players.forEach((target) => {
                    if (target && target.alive && target.seat !== seat) {
                        ctx.getDealDamage()(game, seat, target.seat, 1, "magtheridon-wake");
                    }
                });
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.magtheridonAbyssRoar) {
                const hsState = getPlayerHsState(player);
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonAbyssRoar) || hsState.magtheridonAbyssUsed) {
                    return { ok: false, message: "【深渊之吼】当前不可用。" };
                }
                hsState.magtheridonAbyssUsed = true;
                const oneHpSeats = [];
                const drawSeats = [];
                game.players.forEach((target) => {
                    if (!target || !target.alive || target.seat === seat) {
                        return;
                    }
                    const preferDraw = getAttitude(game, seat, target.seat) < 0 ? target.hp <= 2 || target.hand.length <= target.hp : target.hp <= 2;
                    if (preferDraw) {
                        drawSeats.push(target.seat);
                        drawCards(game, target.seat, target.hp);
                    } else {
                        oneHpSeats.push(target.seat);
                        target.hp = Math.min(target.hp, 1);
                    }
                });
                const optionOneScore = drawSeats.reduce((sum, targetSeat) => sum + getPlayerCardCount(game.players[targetSeat]), 0) - oneHpSeats.length * 2;
                if (optionOneScore > Math.max(0, player.hand.length - 1) && player.maxHp > 2) {
                    player.maxHp = Math.max(1, player.maxHp - 2);
                    player.hp = Math.min(player.hp, player.maxHp);
                    oneHpSeats.forEach((targetSeat) => {
                        game.players[targetSeat].hp = game.players[targetSeat].maxHp;
                    });
                    drawSeats.forEach((targetSeat) => {
                        const target = game.players[targetSeat];
                        const removedCards = removeCardsByIds(game, targetSeat, target.hand.map((card) => card.id));
                        moveCardsToDiscard(game, removedCards, targetSeat, "magtheridon-abyss-roar");
                        const weapons = getEquippedWeapons(target);
                        if (weapons.length > 0) {
                            setEquippedWeapons(target, []);
                            moveCardsToDiscard(game, weapons, targetSeat, "magtheridon-abyss-roar");
                        }
                    });
                } else {
                    const removedCards = removeCardsByIds(game, seat, player.hand.map((card) => card.id));
                    moveCardsToDiscard(game, removedCards, seat, "magtheridon-abyss-roar");
                    const weapons = getEquippedWeapons(player);
                    if (weapons.length > 0) {
                        setEquippedWeapons(player, []);
                        moveCardsToDiscard(game, weapons, seat, "magtheridon-abyss-roar");
                    }
                }
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.malchezaarAbyssfire) || isSkillUsedThisTurn(player, action.skillId) || player.hand.length === 0) {
                    return { ok: false, message: "【深渊火】当前不可用。" };
                }
                const enemySeat = chooseBestEnemySeats(game, seat, 1)[0];
                const effects = [
                    { score: 5 - player.hand.length, apply: () => drawCards(game, seat, 2) },
                    { score: player.maxHp - player.hp, apply: () => recoverHp(game, seat, 1, seat) },
                    { score: typeof enemySeat === "number" ? 4 : -10, apply: () => typeof enemySeat === "number" && ctx.getDealDamage()(game, seat, enemySeat, 1, "malchezaar-abyssfire") },
                    { score: typeof enemySeat === "number" && game.players[enemySeat].hand.length > 0 ? 3 : -10, apply: () => typeof enemySeat === "number" && freezeRandomHandCard(game, enemySeat, "malchezaar-abyssfire", { sourceSeat: seat }) }
                ];
                effects.sort((a, b) => b.score - a.score)[0].apply();
                const discardId = chooseLowestValueCardIds(game, seat, 1)[0];
                if (discardId) {
                    moveCardsToDiscard(game, removeCardsByIds(game, seat, [discardId]), seat, "malchezaar-abyssfire");
                }
                markSkillUsed(player, action.skillId);
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.malchezaarArrowRain) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.malchezaarArrowRain) || isSkillUsedThisTurn(player, action.skillId)) {
                    return { ok: false, message: "【暗影箭雨】当前不可用。" };
                }
                const targetSeats = Array.from(new Set(action.targetSeats || []));
                if (targetSeats.length < 1 || targetSeats.length > 3 || targetSeats.some((targetSeat) => targetSeat === seat || !game.players[targetSeat] || !game.players[targetSeat].alive || game.players[targetSeat].hand.length === 0)) {
                    return { ok: false, message: "请选择1到3名有效目标。" };
                }
                const revealed = [];
                targetSeats.forEach((targetSeat) => {
                    game.players[targetSeat].hand
                        .slice()
                        .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)
                        .slice(0, 2)
                        .forEach((card) => revealed.push({ ownerSeat: targetSeat, card }));
                });
                const candidate = revealed
                    .slice(0, 4)
                    .sort((a, b) => scoreCardForSeat(game, seat, b.card) - scoreCardForSeat(game, seat, a.card) || b.card.number - a.card.number)[0];
                if (!candidate) {
                    return { ok: false, message: "没有可继续结算的明置牌。" };
                }
                const taken = removeCardsByIds(game, candidate.ownerSeat, [candidate.card.id]);
                if (taken.length !== 1) {
                    return { ok: false, message: "夺取明置牌失败。" };
                }
                player.hand.push(taken[0]);
                forceCastOrDiscardCard(game, seat, taken[0], "malchezaar-arrow-rain");
                markSkillUsed(player, action.skillId);
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.malchezaarBloodhowl) || player.turnFlags.skillUsage[action.skillId]) {
                    return { ok: false, message: "【血吼】当前不可用。" };
                }
                if (!Array.isArray(action.cardIds) || action.cardIds.length !== 2 || getEquippedWeapons(player).length === 0 || typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                    return { ok: false, message: "发动【血吼】需要2张手牌、1把武器和1名有效目标。" };
                }
                const removed = removeCardsByIds(game, seat, action.cardIds);
                if (removed.length !== 2) {
                    return { ok: false, message: "移除所选手牌失败。" };
                }
                moveCardsToDiscard(game, removed, seat, "malchezaar-bloodhowl");
                const weapons = getEquippedWeapons(player);
                setEquippedWeapons(player, weapons.slice(1));
                moveCardsToDiscard(game, [weapons[0]], seat, "malchezaar-bloodhowl");
                player.turnFlags.skillUsage[action.skillId] = true;
                ctx.getDealDamage()(game, seat, action.targetSeat, 2, "malchezaar-bloodhowl");
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.kazzakShadow) {
                const hsState = getPlayerHsState(player);
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.kazzakShadow) || hsState.kazzakShadowUsed) {
                    return { ok: false, message: "【群体暗影】当前不可用。" };
                }
                hsState.kazzakShadowUsed = true;
                game.players.forEach((target) => {
                    if (!target || !target.alive || target.seat === seat) {
                        return;
                    }
                    const count = getPlayerCardCount(target);
                    const shouldDiscard = count >= 2 && (getAttitude(game, target.seat, seat) < 0 || count >= 4);
                    if (shouldDiscard) {
                        moveCardsToDiscard(game, takeUpToCardsFromPlayer(game, target.seat, 2), target.seat, "kazzak-shadow");
                    } else {
                        hsState.kazzakBladeCount += 1;
                    }
                });
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.kazzakSoul) {
                const hsState = getPlayerHsState(player);
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.kazzakSoul) || hsState.kazzakSoulUsed || player.maxHp <= 1 || hsState.kazzakBladeCount < 6) {
                    return { ok: false, message: "【捕获灵魂】当前不可用。" };
                }
                hsState.kazzakSoulUsed = true;
                hsState.kazzakBladeCount -= 6;
                player.maxHp -= 1;
                player.hp = Math.min(player.hp, player.maxHp);
                let discardChoosers = 0;
                game.players.forEach((target) => {
                    if (!target || !target.alive || target.seat === seat) {
                        return;
                    }
                    const discardNeed = 4 + discardChoosers;
                    const cardCount = getPlayerCardCount(target);
                    const preferDiscard = cardCount >= discardNeed && (target.hp > 2 || getAttitude(game, target.seat, seat) < 0);
                    if (preferDiscard) {
                        moveCardsToDiscard(game, takeUpToCardsFromPlayer(game, target.seat, discardNeed), target.seat, "kazzak-soul");
                        discardChoosers += 1;
                    } else {
                        ctx.getDealDamage()(game, seat, target.seat, 2, "kazzak-soul");
                    }
                });
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.jaraxxusLightning) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.jaraxxusLightning) || isSkillUsedThisTurn(player, action.skillId) || player.hand.length === 0) {
                    return { ok: false, message: "【魔能闪电】当前不可用。" };
                }
                const targetSeats = Array.from(new Set(action.targetSeats || []));
                if (targetSeats.length !== 2 || targetSeats.some((targetSeat) => targetSeat === seat || !game.players[targetSeat] || !game.players[targetSeat].alive || game.players[targetSeat].hand.length === 0)) {
                    return { ok: false, message: "请为【魔能闪电】选择2名有效目标。" };
                }
                const order = [seat].concat(targetSeats);
                let previousNumber = 0;
                order.forEach((targetSeat, index) => {
                    const actor = game.players[targetSeat];
                    if (!actor || !actor.alive || actor.hand.length === 0) {
                        return;
                    }
                    const greaterCards = actor.hand.filter((card) => card.number > previousNumber);
                    const primary = (greaterCards.length > 0 ? greaterCards : actor.hand)
                        .slice()
                        .sort((a, b) => a.number - b.number || scoreCardForSeat(game, targetSeat, a) - scoreCardForSeat(game, targetSeat, b))[0];
                    moveCardsToDiscard(game, removeCardsByIds(game, targetSeat, [primary.id]), targetSeat, "jaraxxus-lightning");
                    const currentNumber = primary.number;
                    if (index > 0 && currentNumber < previousNumber && actor.hand.length > 0) {
                        const extraId = chooseLowestValueCardIds(game, targetSeat, 1)[0];
                        if (extraId) {
                            moveCardsToDiscard(game, removeCardsByIds(game, targetSeat, [extraId]), targetSeat, "jaraxxus-lightning");
                        }
                    }
                    previousNumber = currentNumber;
                });
                markSkillUsed(player, action.skillId);
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.jaraxxusAsh) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.jaraxxusAsh) || isSkillUsedThisTurn(player, action.skillId) || typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                    return { ok: false, message: "【血肉成灰】当前不可用。" };
                }
                getPlayerHsState(game.players[action.targetSeat]).jaraxxusAshSourceSeat = seat;
                markSkillUsed(player, action.skillId);
                return { ok: true };
            }
            if (action.skillId === HEARTHSTONE_SKILL_IDS.jaraxxusInferno) {
                if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.jaraxxusInferno) || player.turnFlags.skillUsage[action.skillId]) {
                    return { ok: false, message: "【炼狱】当前不可用。" };
                }
                player.turnFlags.skillUsage[action.skillId] = true;
                game.players.forEach((target) => {
                    if (!target || !target.alive || target.seat === seat) {
                        return;
                    }
                    const lost = Math.max(0, target.hp - 2);
                    target.hp = Math.min(target.hp, 2);
                    if (lost > 0) {
                        drawCards(game, target.seat, lost * 2);
                    }
                });
                return { ok: true };
            }
            return originalHandleSkillActionHs(game, seat, action);
        });

        const originalResolvePendingActionHs = ctx.getResolvePendingAction();
        ctx.setResolvePendingAction(function patchedResolvePendingAction(game, actorSeat, action) {
            const pending = game.pending;
            if (pending && pending.seat === actorSeat && (pending.type === "sha-response" || pending.type === "aoe-response") && pending.responseCard === "shan" && pending.required === 1 && action.type === "pass") {
                const player = game.players[actorSeat];
                const hsState = player ? getPlayerHsState(player) : null;
                const currentSeat = game.turn ? game.turn.currentSeat : null;
                if (player && player.alive && hsState && hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggGuard) && actorSeat !== currentSeat && hsState.yoggGuardShanCount > 0) {
                    hsState.yoggGuardShanCount -= 1;
                    logEvent(game, `${player.name} uses a virtual Dodge from Guard.`);
                    if (pending.type === "sha-response") {
                        game.pending = null;
                        handleShaNoDamage(game, pending.sourceSeat, pending.targetSeat);
                        return { ok: true };
                    }
                    advanceAoeQueue(game);
                    maybeAdvanceIfCurrentDead(game);
                    return { ok: true };
                }
            }
            return originalResolvePendingActionHs(game, actorSeat, action);
        });
    };
})();
