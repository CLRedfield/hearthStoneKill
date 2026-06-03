    function placeDelayedTrickCard(game, targetSeat, stateKey, card, sourceText) {
        const target = game.players[targetSeat];
        if (!target || !card) {
            return false;
        }
        const hsState = getPlayerHsState(target);
        const existing = hsState[stateKey];
        if (existing && existing.card) {
            moveCardsToDiscard(game, [existing.card], targetSeat, `${sourceText}-replace`);
        }
        hsState[stateKey] = {
            card,
            sourceSeat: game.turn ? game.turn.currentSeat : null
        };
        return true;
    }

    function transferBottledLightning(game, seat, card) {
        const nextSeat = getNextAliveSeat(game, seat);
        if (typeof nextSeat !== "number" || nextSeat === seat) {
            moveCardsToDiscard(game, [card], seat, "瓶装闪电");
            return;
        }
        placeDelayedTrickCard(game, nextSeat, "bottledLightning", card, "瓶装闪电");
        logEvent(game, `【瓶装闪电】转移到了 ${game.players[nextSeat].name} 的判定状态。`);
    }

    function resolveStartOfTurnDelayedEffects(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || game.status !== "playing" || !game.turn || game.turn.currentSeat !== seat) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.bottledLightning && hsState.bottledLightning.card) {
            const stored = hsState.bottledLightning;
            hsState.bottledLightning = null;
            const judgeCard = resolveJudgement(game, seat, "瓶装闪电");
            gainJudgementCardIfNeeded(game, seat, judgeCard);
            if (!judgeCard) {
                moveCardsToDiscard(game, [stored.card], seat, "瓶装闪电");
            } else if (isBlack(judgeCard)) {
                moveCardsToDiscard(game, [stored.card], seat, "瓶装闪电");
                logEvent(game, `${player.name} 的【瓶装闪电】判定为黑色，受到 3 点强制伤害。`);
                dealDamage(game, null, seat, 3, "瓶装闪电");
                if (game.pending || game.status !== "playing" || !game.players[seat] || !game.players[seat].alive) {
                    return false;
                }
            } else {
                logEvent(game, `${player.name} 的【瓶装闪电】判定为红色，转移给下一名角色。`);
                transferBottledLightning(game, seat, stored.card);
            }
        }
        if (hsState.guldanHandCurse && hsState.guldanHandCurse.card) {
            const stored = hsState.guldanHandCurse;
            hsState.guldanHandCurse = null;
            const judgeCard = resolveJudgement(game, seat, "古尔丹之手");
            gainJudgementCardIfNeeded(game, seat, judgeCard);
            moveCardsToDiscard(game, [stored.card], seat, "古尔丹之手");
            if (judgeCard && judgeCard.suit === "club") {
                hsState.guldanHandBurnActive = true;
                logEvent(game, `${player.name} 的【古尔丹之手】判定为梅花，本回合加入手牌的牌都会被弃置。`);
            } else {
                game.turn.skipDrawPhase = true;
                logEvent(game, `${player.name} 的【古尔丹之手】生效，跳过摸牌阶段。`);
            }
        }
        if (hsState.corruptionCurse && hsState.corruptionCurse.card) {
            const stored = hsState.corruptionCurse;
            hsState.corruptionCurse = null;
            const judgeCard = resolveJudgement(game, seat, "腐蚀术");
            gainJudgementCardIfNeeded(game, seat, judgeCard);
            moveCardsToDiscard(game, [stored.card], seat, "腐蚀术");
            if (judgeCard && judgeCard.suit === "heart") {
                hsState.corruptionNoHealActive = true;
                logEvent(game, `${player.name} 的【腐蚀术】判定为红桃，直到下个回合开始前无法被治疗。`);
            } else {
                game.turn.skipPlayPhase = true;
                logEvent(game, `${player.name} 的【腐蚀术】生效，跳过出牌阶段。`);
            }
        }
        return game.status === "playing" && !game.pending && game.turn && game.turn.currentSeat === seat && player.alive;
    }

    function continueStartedTurn(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || game.status !== "playing" || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        if (!resolveStartOfTurnDelayedEffects(game, seat)) {
            if (game.pending && game.status === "playing" && game.turn && game.turn.currentSeat === seat) {
                queueAutoEffect(game, { type: "resume-turn-start", seat });
            }
            return;
        }
        if (!game.turn.skipDrawPhase) {
            performDrawPhase(game, seat);
        } else {
            logEvent(game, `${player.name} 跳过了摸牌阶段。`);
        }
        if (game.pending || game.status !== "playing" || !game.turn || game.turn.currentSeat !== seat || !player.alive) {
            continueHearthstoneAutoEffects(game);
            return;
        }
        game.turn.phase = "play";
        triggerBrukanElementalPower(game, seat);
        if (game.pending || game.status !== "playing" || !game.turn || game.turn.currentSeat !== seat || !player.alive) {
            continueHearthstoneAutoEffects(game);
            return;
        }
        if (game.turn.skipPlayPhase) {
            requestEndTurn(game);
        }
        continueHearthstoneAutoEffects(game);
    }

    function startTurn(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || game.status !== "playing") {
            return;
        }
        const hsState = getPlayerHsState(player);
        clearStartOfTurnEffects(game, seat);
        player.turnFlags = freshTurnFlags();
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggAwaken) && !hsState.yoggAwakened && player.hp <= 3 && player.maxHp > 1) {
            hsState.yoggAwakened = true;
            player.maxHp -= 1;
            player.hp = Math.min(player.hp, player.maxHp);
            logEvent(game, `${player.name}'s Hand of Fate awakens.`);
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.kazzakCleave) && hsState.kazzakBladeCount > 0) {
            hsState.kazzakBladeCount -= 1;
            drawCards(game, seat, 2);
            logEvent(game, `${player.name} spends 1 Blade to draw 2 cards.`);
        }
        game.turn = {
            currentSeat: seat,
            phase: "draw",
            shaUsed: 0,
            shaLimit: 1,
            shaDamageBonus: 0,
            nextCardRepeatCount: 0,
            lastUsedCard: null,
            discardedCardIds: [],
            skipDrawPhase: false,
            skipPlayPhase: false,
            damageBoostAvailable: hasSkill(player, "luoyi")
        };
        applyAzsharaBottom(game, seat);
        applySilasMoonStartTurn(game, seat);
        prepareZyrellaModeForTurn(game, seat);
        borrowKhadgarTwinspellCards(game, seat);
        logEvent(game, `第 ${game.round} 轮开始，轮到 ${player.name} 的回合。`);
        continueStartedTurn(game, seat);
    }

    function performDrawPhase(game, seat) {
        const player = game.players[seat];
        let drawCount = 2;
        if (getGameBattleMode(game) === "2v2" && game.round === 1 && seat === 0) {
            drawCount = 1;
            logEvent(game, `${player.name} 作为虎队先手，首回合改为摸 1 张牌。`);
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
        drawCards(game, seat, drawCount);
    }

    function requestEndTurn(game) {
        const player = game.players[game.turn.currentSeat];
        if (!player || !player.alive) {
            maybeAdvanceIfCurrentDead(game);
            return;
        }
        thawFrozenHandCards(game, player.seat);
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonSleep) && !getPlayerHsState(player).magtheridonAwakened) {
            finishTurn(game, player.seat);
            return;
        }
        if (hasSkill(player, "keji") && !player.turnFlags.shaUsed) {
            logEvent(game, `${player.name} 因【克己】跳过了弃牌阶段。`);
            finishTurn(game, player.seat);
            return;
        }
        const limit = getPlayerHandLimit(game, player.seat);
        if (player.hand.length > limit) {
            game.pending = {
                type: "discard",
                seat: player.seat,
                count: player.hand.length - limit,
                reason: "endTurn"
            };
            logEvent(game, `${player.name} 需要在回合结束时弃置 ${player.hand.length - limit} 张牌。`);
            return;
        }
        finishTurn(game, player.seat);
    }

    function finishTurn(game, seat) {
        queueFinishTurnSequence(game, seat);
    }

    function advanceTurn(game) {
        if (game.status !== "playing") {
            return;
        }
        if (game.turn) {
            restoreIlluciaSwap(game, game.turn.currentSeat);
        }
        const nextSeat = getNextAliveSeat(game, game.turn.currentSeat);
        if (nextSeat === null) {
            return;
        }
        if (nextSeat <= game.turn.currentSeat) {
            game.round += 1;
        }
        startTurn(game, nextSeat);
    }

    function determineWinner(game) {
        const alive = game.players.filter((player) => player.alive);
        if (getGameBattleMode(game) === "2v2") {
            const tigerAlive = alive.some((player) => player.identity === "tiger");
            const dragonAlive = alive.some((player) => player.identity === "dragon");
            if (tigerAlive && !dragonAlive) {
                return IDENTITY_LABELS.tiger;
            }
            if (dragonAlive && !tigerAlive) {
                return IDENTITY_LABELS.dragon;
            }
            return null;
        }
        const aliveSet = new Set(alive.map((player) => player.identity));
        const lordAlive = alive.some((player) => player.identity === "lord");
        const spyAlive = alive.some((player) => player.identity === "spy");
        const rebelsAlive = alive.some((player) => player.identity === "rebel");
        if (!lordAlive) {
            if (alive.length === 1 && alive[0].identity === "spy") {
                return IDENTITY_LABELS.spy;
            }
            return IDENTITY_LABELS.rebel;
        }
        if (!rebelsAlive && !spyAlive) {
            return `${IDENTITY_LABELS.lord} / ${IDENTITY_LABELS.loyalist}`;
        }
        if (alive.length === 1 && aliveSet.has("spy")) {
            return IDENTITY_LABELS.spy;
        }
        return null;
    }

    function endGame(game, winner) {
        game.status = "finished";
        game.winner = winner;
        game.pending = null;
        game.players.forEach((player) => {
            player.revealedIdentity = true;
        });
        logEvent(game, `对局结束，胜利方：${winner}`);
    }

    function killPlayer(game, seat, sourceSeat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        player.alive = false;
        player.revealedIdentity = true;
        if (player.hand.length > 0) {
            game.discard.push(...player.hand.splice(0));
        }
        logEvent(game, "Hearthstone event.");
        if (typeof sourceSeat === "number") {
            const killer = game.players[sourceSeat];
            if (killer && killer.alive && player.identity === "rebel") {
                drawCards(game, sourceSeat, 3);
                logEvent(game, "Hearthstone event.");
            }
            if (killer && killer.alive && killer.identity === "lord" && player.identity === "loyalist") {
                if (killer.hand.length > 0) {
                    game.discard.push(...killer.hand.splice(0));
                }
                logEvent(game, "Hearthstone event.");
            }
        }
        const winner = determineWinner(game);
        if (winner) {
            endGame(game, winner);
        }
    }

    function maybeAdvanceIfCurrentDead(game) {
        if (game.status !== "playing" || game.pending || !game.turn) {
            return;
        }
        const current = game.players[game.turn.currentSeat];
        if (current && !current.alive && !isGhostPlayActive(current)) {
            advanceTurn(game);
        }
    }

    function consumeDamageBoost(game, seat, cardName) {
        const player = game.players[seat];
        if (!player || !hasSkill(player, "luoyi") || !game.turn.damageBoostAvailable) {
            return 0;
        }
        if (isCardSource(cardName, "sha") || cardName === "juedou") {
            game.turn.damageBoostAvailable = false;
            logEvent(game, "Hearthstone event.");
            return 1;
        }
        return 0;
    }

    function setPendingRescue(game, targetSeat, sourceSeat, resumePending = null) {
        const target = game.players[targetSeat];
        if (!target || !target.alive || target.hp > 0) {
            return;
        }
        game.pending = {
            type: "rescue",
            seat: targetSeat,
            targetSeat,
            sourceSeat,
            startSeat: targetSeat,
            resume: resumePending
        };
        logEvent(game, "Hearthstone event.");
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
        target.hp -= amount;
        const sourceName = typeof sourceSeat === "number" ? game.players[sourceSeat].name : "绯荤粺";
        logEvent(game, "Hearthstone event.");
        if (hasSkill(target, "jianxiong")) {
            drawCards(game, targetSeat, 1);
            logEvent(game, "Hearthstone event.");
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
            if (source && source.alive && source.hand.length > 0) {
                const thrown = takeRandomCards(game, sourceSeat, 1);
                game.discard.push(...thrown);
                logEvent(game, "Hearthstone event.");
            }
        }
        if (hasSkill(target, "yiji")) {
            drawCards(game, targetSeat, 2);
            logEvent(game, "Hearthstone event.");
        }
        if (target.hp <= 0) {
            setPendingRescue(game, targetSeat, sourceSeat, resumePending);
        }
    }

    function resolveCardEffect(game, sourceSeat, cardName, targetSeats, damageBonus) {
        if (cardName === "sha") {
            const targetSeat = targetSeats[0];
            game.pending = {
                type: "sha-response",
                seat: targetSeat,
                sourceSeat,
                targetSeat,
                responseCard: "shan",
                required: hasSkill(game.players[sourceSeat], "wushuang") ? 2 : 1,
                damage: 1 + damageBonus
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
                damage: 1 + damageBonus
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
                damage: 1,
                cardName,
                queue: queue.slice(1)
            };
            return;
        }
        if (cardName === "wuzhong") {
            drawCards(game, sourceSeat, 2);
        }
    }

    function okResult() {
        return { ok: true };
    }

    function failResult(message) {
        return { ok: false, message };
    }

    function validateTargetList(game, seat, cardName, targetSeats) {
        const validTargets = getValidTargetSeats(game, seat, cardName);
        const uniqueTargets = Array.from(new Set(targetSeats || []));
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
        const card = player.hand.find((item) => item.id === action.cardId);
        if (!card) {
            return failResult("Invalid action.");
        }
        const modes = getPlayableModesForCard(game, seat, card);
        if (!modes.includes(action.asCard)) {
            return failResult("Invalid action.");
        }
        if (!validateTargetList(game, seat, action.asCard, action.targetSeats)) {
            return failResult("Invalid action.");
        }
        const used = removeCardsByIds(game, seat, [card.id]);
        if (used.length === 0) {
            return failResult("Invalid action.");
        }
        game.discard.push(used[0]);
        if (action.asCard === "sha") {
            game.turn.shaUsed += 1;
            player.turnFlags.shaUsed = true;
        }
        const targetText = (action.targetSeats || []).map((targetSeat) => game.players[targetSeat].name).join(", ");
        logEvent(game, "Hearthstone event.");
        if (CARD_META[action.asCard].type === "trick" && hasSkill(player, "jizhi")) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
        }
        const damageBonus = consumeDamageBoost(game, seat, action.asCard);
        resolveCardEffect(game, seat, action.asCard, action.targetSeats || [], damageBonus, used[0]);
        return okResult();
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
            if (!action.cardIds || action.cardIds.length < 1 || action.cardIds.length > 2) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, action.cardIds);
            if (removed.length !== action.cardIds.length) {
                return failResult("Invalid action.");
            }
            player.turnFlags.zhihengUsed = true;
            game.discard.push(...removed);
            drawCards(game, seat, removed.length);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === "kurou") {
            if (!hasSkill(player, "kurou")) {
                return failResult("Invalid action.");
            }
            if (player.turnFlags.kurouUsed) {
                return failResult("Invalid action.");
            }
            if (player.hp <= 1) {
                return failResult("Invalid action.");
            }
            player.turnFlags.kurouUsed = true;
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
            game.discard.push(...removed);
            recoverHp(game, action.targetSeat, 1, seat);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.alleriaArrow) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.alleriaArrow)) {
                return failResult("????????");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("?????????????");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("??????????");
            }
            const target = game.players[action.targetSeat];
            const markedCard = chooseAlleriaMarkedCard(game, seat, target.seat);
            if (!markedCard) {
                return failResult("??????????");
            }
            const removedMark = removeChosenCardFromPlayer(game, target.seat, markedCard);
            if (removedMark.length !== 1) {
                return failResult("?????????");
            }
            moveCardsToDiscard(game, removedMark, target.seat, "??");
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} ???????? ${target.name} ??? 1 ????????${removedMark[0].number} ???`);
            const plan = findBestAlleriaPlan(game, seat, target.seat, removedMark[0].number);
            if (!plan) {
                return okResult();
            }
            const spent = removeCardsByIds(game, seat, plan.cardIds);
            if (spent.length !== plan.cardIds.length) {
                moveCardsToDiscard(game, spent, seat, "??");
                return okResult();
            }
            moveCardsToDiscard(game, spent, seat, "??");
            if (plan.outcome === "damage") {
                logEvent(game, `${target.name} ????????????`);
                dealDamage(game, seat, target.seat, plan.cardCount, "??");
            } else {
                logEvent(game, `${target.name} ??? ${player.name} ???`);
                drawCards(game, seat, plan.cardCount + 3);
            }
            return okResult();
        }
        return failResult("Invalid action.");
    }

    function moveRescueSeat(game, currentSeat) {
        const pending = game.pending;
        const nextSeat = getNextAliveSeat(game, currentSeat);
        if (nextSeat === pending.startSeat) {
            const resume = pending.resume || null;
            if (game.players[pending.targetSeat].hp <= 0) {
                game.pending = null;
                killPlayer(game, pending.targetSeat, pending.sourceSeat);
                if (game.status === "playing" && canResumePending(game, resume)) {
                    game.pending = resume;
                }
            } else {
                game.pending = canResumePending(game, resume) ? resume : null;
            }
            return;
        }
        game.pending.seat = nextSeat;
    }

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
            damage: pending.damage,
            cardName: pending.cardName,
            queue: pending.queue.slice(1)
        };
    }

    function advanceAoeQueue(game) {
        const pending = game.pending;
        if (!pending || pending.type !== "aoe-response") {
            return;
        }
        game.pending = buildNextAoePending(pending);
    }
