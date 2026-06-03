    function killPlayer(game, seat, sourceSeat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        if (maybeTriggerKelthuzadRebirth(game, seat)) {
            return;
        }
        const hsState = getPlayerHsState(player);
        player.alive = false;
        player.revealedIdentity = true;
        hsState.deathResolved = false;
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.octosariDeathrattle)) {
            startOctosariDeathrattle(game, seat, sourceSeat);
            return;
        }
        finalizePlayerDeath(game, seat, sourceSeat);
    }

    function dealDamage(game, sourceSeat, targetSeat, amount, reason, resumePending = null, damageCard = null) {
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return 0;
        }
        const targetHsState = getPlayerHsState(target);
        if (game.turn && targetHsState.nextDamageImmuneTurnSeat === game.turn.currentSeat) {
            targetHsState.nextDamageImmuneTurnSeat = null;
            logEvent(game, "Hearthstone event.");
            if (reason === "鏉€") {
                handleShaNoDamage(game, sourceSeat, targetSeat);
            }
            return 0;
        }
        const armorAdjusted = adjustDamageForEquippedArmor(game, sourceSeat, targetSeat, amount, reason, resumePending, damageCard);
        if (armorAdjusted.handled) {
            return 0;
        }
        amount = armorAdjusted.amount;
        amount = absorbDamageWithShields(game, targetSeat, amount);
        if (amount <= 0) {
            if ((damageCard && isCardSource(damageCard.name, "sha")) || reason === "sha" || reason === CARD_META.sha.label) {
                handleShaNoDamage(game, sourceSeat, targetSeat);
            }
            return 0;
        }
        const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (source && source.alive && hasSkill(source, HEARTHSTONE_SKILL_IDS.dawngraspIceFire) && targetHasAnyEquipment(target)) {
            amount += 1;
            logEvent(game, `${source.name}'s Ice Fire adds 1 damage.`);
        }
        target.hp -= amount;
        const sourceName = source ? source.name : "system";
        logEvent(game, `${sourceName} deals ${amount} damage to ${target.name} (${reason}).`);

        let chainedPending = resumePending;

        if (source && source.alive) {
            source.turnFlags.damageDealtThisTurn = (source.turnFlags.damageDealtThisTurn || 0) + amount;
            if (hasSkill(source, HEARTHSTONE_SKILL_IDS.lokaraSmash) && !source.turnFlags.lokaraSmashTriggered && source.turnFlags.damageDealtThisTurn >= 2) {
                source.turnFlags.lokaraSmashTriggered = true;
                drawCards(game, sourceSeat, 2);
                recoverHp(game, sourceSeat, 1);
                logEvent(game, `${source.name}'s Smash triggered.`);
            }
            if (damageCard && hasSkill(source, HEARTHSTONE_SKILL_IDS.alleriaVolley) && isSkillUsedThisTurn(source, HEARTHSTONE_SKILL_IDS.alleriaArrow)) {
                source.turnFlags.skillUsage[HEARTHSTONE_SKILL_IDS.alleriaArrow] = false;
                logEvent(game, `${source.name}'s Volley refreshed Arrow.`);
            }
            if (damageCard && hasSkill(source, HEARTHSTONE_SKILL_IDS.dawngraspIceFire) && sourceSeat !== targetSeat) {
                chainedPending = buildChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "freeze", {
                    reasonText: "ice-fire",
                    sourceSeat,
                    byDawngrasp: true,
                    handOnly: true,
                    excludeFrozen: true,
                    resume: chainedPending
                }) || chainedPending;
            }
        }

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
            const judgeCard = resolveJudgement(game, targetSeat, "鍒氱儓");
            gainJudgementCardIfNeeded(game, targetSeat, judgeCard);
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
        if (hasSkill(target, HEARTHSTONE_SKILL_IDS.loathebSpore)) {
            // repaired malformed template line
        }
                if (hasSkill(target, HEARTHSTONE_SKILL_IDS.magtheridonSleep)
            && !targetHsState.magtheridonAwakened
            && targetHsState.magtheridonDamageRound !== game.round) {
            targetHsState.magtheridonDamageRound = game.round;
            targetHsState.magtheridonImmuneActive = true;
            logEvent(game, `${target.name} gains dormant immunity after taking damage.`);
        }
        if (reason === "?" && typeof sourceSeat === "number") {
            triggerMidaVoidEnergy(game, sourceSeat, amount);
            if (source && source.alive && hasSkill(source, HEARTHSTONE_SKILL_IDS.kazzakCleave) && getPlayerHsState(source).kazzakBladeCount > 0) {
                getPlayerHsState(source).kazzakBladeCount -= 1;
                dealDamage(game, sourceSeat, targetSeat, 1, "kazzak-cleave");
                logEvent(game, `${source.name} spends 1 Blade for Cleave.`);
            }
        }
        triggerMechathunEnd(game, targetSeat);
        triggerSilasMoon(game, targetSeat);
        if (amount > 0
            && reason !== "nzoth-awaken"
            && source
            && source.alive
            && hasEquippedWeaponNamed(source, "hs_world_tree_twig")
            && target.alive) {
            const recovered = recoverHp(game, targetSeat, 3, sourceSeat);
            if (recovered > 0) {
                logEvent(game, `${source.name} 的【世界树嫩枝】令 ${target.name} 回复了 ${recovered} 点体力。`);
            }
        }

        if (target.hp <= 0) {
            if (trySilasMoonRescue(game, targetSeat)) {
                if (chainedPending) {
                    game.pending = chainedPending;
                }
                return amount;
            }
            setPendingRescue(game, targetSeat, sourceSeat, chainedPending);
            return amount;
        }
        if (chainedPending) {
            game.pending = chainedPending;
        }
        return amount;
    }

    function hasCounterspellCard(player) {
        return Boolean(player && player.alive && player.hand.some((card) => cardCanRespond(player, card, "hs_counterspell")));
    }

    function getNextAliveSeat(game, seat) {
        if (!game || !Array.isArray(game.players) || game.players.length <= 1) {
            return null;
        }
        for (let step = 1; step < game.players.length; step += 1) {
            const nextSeat = (seat + step) % game.players.length;
            const target = game.players[nextSeat];
            if (target && target.alive) {
                return nextSeat;
            }
        }
        return null;
    }

    function countShaCardsInHand(player) {
        if (!player || !Array.isArray(player.hand)) {
            return 0;
        }
        return player.hand.filter((card) => card && isCardSource(card.name, "sha")).length;
    }

    function getPendingOwnerCards(game, ownerSeat, candidateIds = null) {
        const owner = game.players[ownerSeat];
        if (!owner) {
            return [];
        }
        const extraWeapons = owner.hearthstone && Array.isArray(owner.hearthstone.extraWeapons)
            ? owner.hearthstone.extraWeapons.filter(Boolean)
            : [];
        const extraMounts = owner.hearthstone && Array.isArray(owner.hearthstone.mounts)
            ? owner.hearthstone.mounts.filter(Boolean)
            : [];
        const cards = owner.hand
            .concat(owner.equipment && owner.equipment.weapon ? [owner.equipment.weapon] : [])
            .concat(extraWeapons)
            .concat(owner.equipment && owner.equipment.armor ? [owner.equipment.armor] : [])
            .concat(owner.equipment && owner.equipment.mount ? [owner.equipment.mount] : [])
            .concat(extraMounts);
        if (!Array.isArray(candidateIds)) {
            return cards;
        }
        const idSet = new Set(candidateIds);
        return cards.filter((card) => idSet.has(card.id));
    }

    function buildChoosePlayerCardsPending(game, seat, ownerSeat, required, effect, options = {}) {
        const owner = game.players[ownerSeat];
        if (!owner || !owner.alive) {
            return null;
        }
        let candidates = getPendingOwnerCards(game, ownerSeat);
        if (options.handOnly) {
            candidates = owner.hand.slice();
        }
        if (options.excludeFrozen) {
            const hsState = getPlayerHsState(owner);
            candidates = candidates.filter((card) => !hsState.frozenCardIds.includes(card.id));
        }
        if (typeof options.filter === "function") {
            candidates = candidates.filter((card) => options.filter(card, owner));
        }
        const count = Math.min(required, candidates.length);
        if (count <= 0) {
            return null;
        }
        return {
            type: "choose-player-cards",
            seat,
            ownerSeat,
            required: count,
            candidateIds: candidates.map((card) => card.id),
            effect,
            reasonText: options.reasonText || "",
            sourceSeat: typeof options.sourceSeat === "number" ? options.sourceSeat : null,
            receiverSeat: typeof options.receiverSeat === "number" ? options.receiverSeat : null,
            byDawngrasp: Boolean(options.byDawngrasp),
            resume: options.resume || null
        };
    }

    function queueChoosePlayerCardsPending(game, seat, ownerSeat, required, effect, options = {}) {
        const pending = buildChoosePlayerCardsPending(game, seat, ownerSeat, required, effect, options);
        if (!pending) {
            return false;
        }
        game.pending = pending;
        return true;
    }

    function queueFreezeChoiceSequence(game, sourceSeat, targetSeats, freezeCount, reasonText, options = {}) {
        let resume = options.resume || null;
        targetSeats.slice().reverse().forEach((targetSeat) => {
            const pending = buildChoosePlayerCardsPending(game, sourceSeat, targetSeat, freezeCount, "freeze", {
                reasonText,
                sourceSeat: typeof options.sourceSeat === "number" ? options.sourceSeat : sourceSeat,
                byDawngrasp: Boolean(options.byDawngrasp),
                handOnly: true,
                excludeFrozen: true,
                resume
            });
            if (pending) {
                resume = pending;
            }
        });
        if (resume && resume.type === "choose-player-cards") {
            game.pending = resume;
            return true;
        }
        return false;
    }

    function applyChosenPendingCards(game, pending, cardIds) {
        const owner = game.players[pending.ownerSeat];
        if (!owner) {
            return { ok: false, message: "无效操作。" };
        }
        const availableCards = getPendingOwnerCards(game, pending.ownerSeat, pending.candidateIds);
        const selectedCards = cardIds
            .map((cardId) => availableCards.find((card) => card.id === cardId))
            .filter(Boolean);
        if (selectedCards.length !== cardIds.length) {
            return { ok: false, message: "无效操作。" };
        }
        if (pending.effect === "freeze") {
            const frozen = selectedCards
                .map((card) => freezeChosenHandCard(game, pending.ownerSeat, card.id, pending.reasonText || "freeze", {
                    sourceSeat: pending.sourceSeat,
                    byDawngrasp: pending.byDawngrasp
                }))
                .filter(Boolean);
            return frozen.length === selectedCards.length
                ? { ok: true, nextPending: null }
                : { ok: false, message: "无效操作。" };
        }
        const removed = [];
        selectedCards.forEach((card) => {
            const taken = removeChosenCardFromPlayer(game, pending.ownerSeat, card);
            removed.push(...taken);
        });
        if (removed.length !== selectedCards.length) {
            return { ok: false, message: "无效操作。" };
        }
        if (pending.effect === "gain") {
            gainCards(game, pending.receiverSeat, removed, pending.reasonText || "gain");
            return { ok: true, nextPending: null };
        }
        moveCardsToDiscard(game, removed, pending.ownerSeat, pending.reasonText || "discard");
        if (pending.effect === "evil-whispers" && removed[0] && CARD_META[removed[0].name] && CARD_META[removed[0].name].type === "trick") {
            const followUp = buildChoosePlayerCardsPending(game, pending.seat, pending.ownerSeat, 1, "discard", {
                reasonText: pending.reasonText || "邪恶低语",
                sourceSeat: pending.sourceSeat,
                resume: pending.resume
            });
            return { ok: true, nextPending: followUp };
        }
        return { ok: true, nextPending: null };
    }

    function resolveMindVisionEffect(game, sourceSeat, targetSeat) {
        queueChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "gain", {
            reasonText: "心灵视界",
            sourceSeat,
            receiverSeat: sourceSeat
        });
    }

    function resolveEvilWhispersEffect(game, sourceSeat, targetSeat) {
        queueChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "evil-whispers", {
            reasonText: "邪恶低语",
            sourceSeat
        });
    }

    function resolveTreeOfLifeEffect(game, sourceSeat) {
        game.players.forEach((player) => {
            if (!player || !player.alive || player.hp >= player.maxHp) {
                return;
            }
            recoverHp(game, player.seat, player.maxHp - player.hp, sourceSeat);
        });
        logEvent(game, "【生命之树】恢复了所有角色的生命值。");
    }

    function resolveBottledLightningEffect(game, sourceSeat, targetSeat, effectCard = null) {
        const source = game.players[sourceSeat];
        const storedCard = effectCard ? removeDiscardCardById(game, effectCard.id) : null;
        if (!source || !storedCard) {
            return;
        }
        if (targetSeat !== sourceSeat) {
            const extraCard = chooseLowestValueCardForSeat(game, sourceSeat, source.hand);
            if (!extraCard) {
                moveCardsToDiscard(game, [storedCard], sourceSeat, "瓶装闪电");
                return;
            }
            const extraRemoved = removeCardsByIds(game, sourceSeat, [extraCard.id]);
            moveCardsToDiscard(game, extraRemoved, sourceSeat, "瓶装闪电");
            logEvent(game, `${source.name} 额外弃置了 1 张牌来使用【瓶装闪电】。`);
        }
        if (placeDelayedTrickCard(game, targetSeat, "bottledLightning", storedCard, "瓶装闪电")) {
            logEvent(game, `${source.name} 将【瓶装闪电】置于 ${game.players[targetSeat].name} 的判定状态。`);
        } else {
            moveCardsToDiscard(game, [storedCard], sourceSeat, "瓶装闪电");
        }
    }

    function resolveHearthstoneDuelEffect(game, sourceSeat, targetSeat, effectCard = null) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !source.alive || !target || !target.alive) {
            return;
        }
        const sourceShaCount = countShaCardsInHand(source) + 1;
        const targetShaCount = countShaCardsInHand(target);
        logEvent(game, `${source.name} 的【决斗】比较结果：${source.name} 视为有 ${sourceShaCount} 张【杀】，${target.name} 有 ${targetShaCount} 张【杀】。`);
        if (sourceShaCount < targetShaCount) {
            dealDamage(game, sourceSeat, sourceSeat, 1, "决斗", null, effectCard);
        } else if (targetShaCount < sourceShaCount) {
            dealDamage(game, sourceSeat, targetSeat, 1, "决斗", null, effectCard);
        } else {
            logEvent(game, `${source.name} 与 ${target.name} 的【决斗】比拼平手，没有角色受伤。`);
        }
    }

    function getForcedShaTargetSeats(game, sourceSeat, actorSeat) {
        return getValidTargetSeats(game, actorSeat, "sha")
            .filter((seat) => seat !== actorSeat)
            .sort((seatA, seatB) => {
                const attitudeDelta = getAttitude(game, sourceSeat, seatA) - getAttitude(game, sourceSeat, seatB);
                if (attitudeDelta !== 0) {
                    return attitudeDelta;
                }
                return game.players[seatA].hp - game.players[seatB].hp || seatA - seatB;
            });
    }

    function chooseForcedShaTargetSeat(game, sourceSeat, actorSeat) {
        return getForcedShaTargetSeats(game, sourceSeat, actorSeat)[0] ?? null;
    }

    function resolveRecklessChargeEffect(game, sourceSeat, targetSeat, effectCard = null, resumePending = null, forcedTargetSeatOverride = null) {
        const forcedTargetSeat = typeof forcedTargetSeatOverride === "number"
            ? forcedTargetSeatOverride
            : chooseForcedShaTargetSeat(game, sourceSeat, targetSeat);
        if (typeof forcedTargetSeat !== "number") {
            logEvent(game, `${game.players[sourceSeat].name} 对 ${game.players[targetSeat].name} 使用【横冲直撞】，但其没有合法的【杀】目标，改为直接受到 1 点伤害。`);
            dealDamage(game, sourceSeat, targetSeat, 1, "横冲直撞", resumePending || null, effectCard);
            return;
        }
        logEvent(game, `${game.players[sourceSeat].name} 对 ${game.players[targetSeat].name} 使用【横冲直撞】，指定其对 ${game.players[forcedTargetSeat].name} 打出【杀】。`);
        game.pending = {
            type: "force-sha-response",
            seat: targetSeat,
            sourceSeat,
            targetSeat,
            forcedTargetSeat,
            responseCard: "sha",
            required: 1,
            cardName: "hs_reckless_charge",
            damageCard: effectCard,
            resume: resumePending || null
        };
    }

    function resolveGuldanHandEffect(game, sourceSeat, targetSeat, effectCard = null) {
        const storedCard = effectCard ? removeDiscardCardById(game, effectCard.id) : null;
        if (!storedCard) {
            return;
        }
        if (placeDelayedTrickCard(game, targetSeat, "guldanHandCurse", storedCard, "古尔丹之手")) {
            logEvent(game, `${game.players[sourceSeat].name} 将【古尔丹之手】置于 ${game.players[targetSeat].name} 的判定状态。`);
        } else {
            moveCardsToDiscard(game, [storedCard], sourceSeat, "古尔丹之手");
        }
    }

    function resolveCorruptionEffect(game, sourceSeat, targetSeat, effectCard = null) {
        const storedCard = effectCard ? removeDiscardCardById(game, effectCard.id) : null;
        if (!storedCard) {
            return;
        }
        if (placeDelayedTrickCard(game, targetSeat, "corruptionCurse", storedCard, "腐蚀术")) {
            logEvent(game, `${game.players[sourceSeat].name} 将【腐蚀术】置于 ${game.players[targetSeat].name} 的判定状态。`);
        } else {
            moveCardsToDiscard(game, [storedCard], sourceSeat, "腐蚀术");
        }
    }

    function resolveCounterspellableTrick(game, pending) {
        const source = game.players[pending.sourceSeat];
        const target = game.players[pending.targetSeat];
        if (!source || !source.alive || !target || !target.alive) {
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "guohe") {
            if (!queueChoosePlayerCardsPending(game, pending.sourceSeat, pending.targetSeat, 1, "discard", {
                reasonText: "过河拆桥",
                sourceSeat: pending.sourceSeat,
                resume: pending.resume || null
            }) && pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "shunshou") {
            if (!queueChoosePlayerCardsPending(game, pending.sourceSeat, pending.targetSeat, 1, "gain", {
                reasonText: "顺手牵羊",
                sourceSeat: pending.sourceSeat,
                receiverSeat: pending.sourceSeat,
                resume: pending.resume || null
            }) && pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "juedou") {
            game.pending = {
                type: "duel-response",
                seat: pending.targetSeat,
                otherSeat: pending.sourceSeat,
                responseCard: "sha",
                required: hasSkill(game.players[pending.sourceSeat], "wushuang") ? 2 : 1,
                damage: pending.damage,
                damageCard: pending.damageCard
            };
            return;
        }
        if (pending.cardName === "hs_mind_vision") {
            resolveMindVisionEffect(game, pending.sourceSeat, pending.targetSeat);
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "hs_evil_whispers") {
            resolveEvilWhispersEffect(game, pending.sourceSeat, pending.targetSeat);
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "hs_duel") {
            resolveHearthstoneDuelEffect(game, pending.sourceSeat, pending.targetSeat, pending.damageCard);
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "hs_reckless_charge") {
            resolveRecklessChargeEffect(
                game,
                pending.sourceSeat,
                pending.targetSeat,
                pending.damageCard,
                pending.resume || null,
                pending.forcedTargetSeat
            );
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "hs_bottled_lightning") {
            resolveBottledLightningEffect(game, pending.sourceSeat, pending.targetSeat, pending.damageCard);
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "hs_guldan_hand") {
            resolveGuldanHandEffect(game, pending.sourceSeat, pending.targetSeat, pending.damageCard);
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
            return;
        }
        if (pending.cardName === "hs_corruption") {
            resolveCorruptionEffect(game, pending.sourceSeat, pending.targetSeat, pending.damageCard);
            if (pending.resume && !game.pending) {
                game.pending = pending.resume;
            }
        }
    }

    function maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, damageCard = null, extra = {}) {
        const target = game.players[targetSeat];
        if (!target || !target.alive || !hasCounterspellCard(target)) {
            return false;
        }
        game.pending = {
            type: "counterspell-response",
            seat: targetSeat,
            sourceSeat,
            targetSeat,
            cardName,
            responseCard: "hs_counterspell",
            required: 1,
            damageCard,
            ...extra
        };
        return true;
    }

    function resolveCardEffect(game, sourceSeat, cardName, targetSeats, damageBonus, effectCard = null, options = {}) {
        if (typeof sourceSeat === "number" && Array.isArray(targetSeats) && targetSeats.length > 0) {
            const shownTargets = cardName === "hs_reckless_charge"
                ? targetSeats.slice(0, 1)
                : targetSeats.slice();
            setGameVisualEffect(game, {
                type: "targeted-card",
                sourceSeat,
                targetSeats: shownTargets,
                cardName
            });
        }
        if (isCardSource(cardName, "sha")) {
            const targetSeat = targetSeats[0];
            if (typeof targetSeat === "number" && game.players[targetSeat] && hasSkill(game.players[targetSeat], HEARTHSTONE_SKILL_IDS.hagathaSacrifice)) {
                triggerHagathaSacrifice(game, targetSeat, "becoming the target of Kill");
            }
            let totalDamage = getAttackCardTotalDamage(game, sourceSeat, targetSeat, cardName, damageBonus);
            if (cardName === "hs_lightning_bolt") {
                applyOverload(game, sourceSeat, 1, "lightning-bolt");
            }
            if (options.forceDamage) {
                const dealtAmount = dealDamage(game, sourceSeat, targetSeat, totalDamage, "?", options.resumePending || null, effectCard);
                applyAttackCardAfterDamage(game, cardName, sourceSeat, targetSeat, dealtAmount);
                return;
            }
            game.pending = {
                type: "sha-response",
                seat: targetSeat,
                sourceSeat,
                targetSeat,
                responseCard: "shan",
                required: hasSkill(game.players[sourceSeat], "wushuang") ? 2 : 1,
                damage: totalDamage,
                damageCard: effectCard,
                cardName,
                resume: options.resumePending || null
            };
            if (hasSkill(game.players[sourceSeat], HEARTHSTONE_SKILL_IDS.lokaraUnbreakable)) {
                game.pending = {
                    type: "lokara-response",
                    seat: targetSeat,
                    sourceSeat,
                    targetSeat,
                    responseCard: "sha",
                    required: 1,
                    resume: game.pending
                };
            }
            return;
        }
        if (cardName === "hs_azshara_tome") {
            drawCards(game, sourceSeat, 3);
            return;
        }
        if (cardName === "hs_lunar_eclipse") {
            if (game.turn && game.turn.currentSeat === sourceSeat) {
                game.turn.shaLimit = (game.turn.shaLimit || 1) + 1;
                game.turn.shaDamageBonus = (game.turn.shaDamageBonus || 0) + 1;
                logEvent(game, `${game.players[sourceSeat].name} gains +1 Kill damage and +1 Kill use this turn.`);
            }
            return;
        }
        if (cardName === "hs_azshara_pearl") {
            recoverHp(game, sourceSeat, 2);
            drawCards(game, sourceSeat, 1);
            return;
        }
        if (cardName === "hs_solar_eclipse") {
            if (game.turn && game.turn.currentSeat === sourceSeat) {
                game.turn.nextCardRepeatCount = (game.turn.nextCardRepeatCount || 0) + 1;
                logEvent(game, `${game.players[sourceSeat].name} will repeat the next card they use.`);
            }
            return;
        }
        if (cardName === "tao" || cardName === "hs_healing_touch") {
            recoverHp(game, sourceSeat, 1);
            return;
        }
        if (cardName === "hs_linked_heal") {
            recoverHp(game, sourceSeat, 1);
            recoverHp(game, targetSeats[0], 1, sourceSeat);
            return;
        }
        if (cardName === "hs_mind_vision") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            resolveMindVisionEffect(game, sourceSeat, targetSeat);
            return;
        }
        if (cardName === "hs_evil_whispers") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            resolveEvilWhispersEffect(game, sourceSeat, targetSeat);
            return;
        }
        if (cardName === "hs_tree_of_life") {
            resolveTreeOfLifeEffect(game, sourceSeat);
            return;
        }
        if (cardName === "hs_bottled_lightning") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            resolveBottledLightningEffect(game, sourceSeat, targetSeat, effectCard);
            return;
        }
        if (cardName === "hs_duel") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            resolveHearthstoneDuelEffect(game, sourceSeat, targetSeat, effectCard);
            return;
        }
        if (cardName === "hs_reckless_charge") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard, { forcedTargetSeat: targetSeats[1] })) {
                return;
            }
            resolveRecklessChargeEffect(game, sourceSeat, targetSeat, effectCard, options.resumePending || null, targetSeats[1]);
            return;
        }
        if (cardName === "hs_guldan_hand") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            resolveGuldanHandEffect(game, sourceSeat, targetSeat, effectCard);
            return;
        }
        if (cardName === "hs_corruption") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            resolveCorruptionEffect(game, sourceSeat, targetSeat, effectCard);
            return;
        }
        if (cardName === "hs_arcane_intellect") {
            drawCards(game, sourceSeat, 2);
            return;
        }
        if (cardName === "hs_shadowstep") {
            const chosen = chooseShadowstepCardForSeat(game, sourceSeat, effectCard ? effectCard.id : null);
            if (!chosen) {
                return;
            }
            const gained = removeDiscardCardById(game, chosen.id);
            if (gained) {
                gainCards(game, sourceSeat, [gained], "暗影步");
                logEvent(game, `${game.players[sourceSeat].name} 用【暗影步】收回了【${CARD_META[gained.name] ? CARD_META[gained.name].label : gained.name}】。`);
            }
            return;
        }
        if (cardName === "hs_fan_of_knives") {
            game.players.forEach((player) => {
                if (!player || !player.alive || player.seat === sourceSeat) {
                    return;
                }
                dealDamage(game, sourceSeat, player.seat, 1, "刀扇", null, effectCard);
            });
            drawCards(game, sourceSeat, 1);
            return;
        }
        if (cardName === "hs_odd_victory") {
            game.players.forEach((player) => {
                if (!player || !player.alive || player.hp % 2 === 0) {
                    return;
                }
                dealDamage(game, sourceSeat, player.seat, 1, "除奇制胜", null, effectCard);
            });
            return;
        }
        if (cardName === "hs_shadow_word_devour") {
            const queue = game.players.filter((player) => player.alive && player.seat !== sourceSeat).map((player) => player.seat);
            if (queue.length === 0) {
                return;
            }
            game.pending = {
                type: "aoe-response",
                seat: queue[0],
                sourceSeat,
                responseCard: "sha",
                required: 1,
                damage: 1,
                cardName,
                damageCard: effectCard,
                passEffect: "dealDamage",
                reasonText: "暗言术：噬",
                queue: queue.slice(1)
            };
            return;
        }
        if (cardName === "hs_mad_disaster") {
            const queue = game.players.filter((player) => player.alive && player.seat !== sourceSeat).map((player) => player.seat);
            if (queue.length === 0) {
                return;
            }
            game.pending = {
                type: "aoe-response",
                seat: queue[0],
                sourceSeat,
                responseCard: "sha",
                required: 1,
                damage: 0,
                cardName,
                damageCard: effectCard,
                passEffect: "reveal-hand",
                followUp: "self-charge",
                reasonText: "疯狂之灾祸",
                queue: queue.slice(1)
            };
            return;
        }
        if (cardName === "hs_generous_gift") {
            const targetSeat = targetSeats[0];
            const giftCard = chooseLowestValueCardForSeat(game, sourceSeat, game.players[sourceSeat].hand);
            if (giftCard) {
                const gifted = removeCardsByIds(game, sourceSeat, [giftCard.id]);
                if (gifted.length > 0) {
                    gainCards(game, targetSeat, gifted, "慷慨大方");
                    logEvent(game, `${game.players[sourceSeat].name} 将 1 张牌交给了 ${game.players[targetSeat].name}。`);
                }
            }
            drawCards(game, sourceSeat, 3);
            return;
        }
        if (cardName === "juedou") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard, { damage: 1 + damageBonus })) {
                return;
            }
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
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            queueChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "discard", {
                reasonText: "过河拆桥",
                sourceSeat
            });
            return;
        }
        if (cardName === "shunshou") {
            const targetSeat = targetSeats[0];
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, cardName, effectCard)) {
                return;
            }
            queueChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "gain", {
                reasonText: "顺手牵羊",
                sourceSeat,
                receiverSeat: sourceSeat
            });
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

    function chooseKingsbaneBackstabTargetSeat(game, seat) {
        return getValidTargetSeats(game, seat, "hs_backstab")
            .sort((seatA, seatB) => {
                const attitudeDelta = getAttitude(game, seat, seatA) - getAttitude(game, seat, seatB);
                if (attitudeDelta !== 0) {
                    return attitudeDelta;
                }
                const hpDelta = game.players[seatA].hp - game.players[seatB].hp;
                if (hpDelta !== 0) {
                    return hpDelta;
                }
                const equipDelta = (targetHasAnyEquipment(game.players[seatB]) ? 1 : 0) - (targetHasAnyEquipment(game.players[seatA]) ? 1 : 0);
                if (equipDelta !== 0) {
                    return equipDelta;
                }
                return seatA - seatB;
            })[0] ?? null;
    }

    function chooseRhokdelarDiscardCards(game, seat) {
        const player = game.players[seat];
        if (!player || player.hand.length < 3) {
            return [];
        }
        const bySuit = {};
        player.hand.forEach((card) => {
            if (!card) {
                return;
            }
            if (!bySuit[card.suit]) {
                bySuit[card.suit] = [];
            }
            bySuit[card.suit].push(card);
        });
        const suitChoices = Object.keys(bySuit).map((suit) => ({
            suit,
            card: bySuit[suit]
                .slice()
                .sort((a, b) => scoreCardForSeat(game, seat, a) - scoreCardForSeat(game, seat, b) || a.number - b.number)[0]
        })).filter((entry) => entry.card);
        if (suitChoices.length < 3) {
            return [];
        }
        return suitChoices
            .sort((a, b) => scoreCardForSeat(game, seat, a.card) - scoreCardForSeat(game, seat, b.card) || a.card.number - b.card.number)
            .slice(0, 3)
            .map((entry) => entry.card);
    }

    function queueForcedShaResponse(game, sourceSeat, actorSeat, cardName, damageCard = null, resumePending = null, forcedTargetSeatOverride = null) {
        const label = CARD_META[cardName] ? CARD_META[cardName].label : cardName;
        const forcedTargetSeat = typeof forcedTargetSeatOverride === "number"
            ? forcedTargetSeatOverride
            : chooseForcedShaTargetSeat(game, sourceSeat, actorSeat);
        if (typeof forcedTargetSeat !== "number") {
            logEvent(game, `${game.players[sourceSeat].name} 对 ${game.players[actorSeat].name} 使用【${label}】，但其没有合法的【杀】目标，改为直接受到 1 点伤害。`);
            dealDamage(game, sourceSeat, actorSeat, 1, label, resumePending, damageCard);
            if (!game.pending && resumePending) {
                game.pending = resumePending;
            }
            return false;
        }
        logEvent(game, `${game.players[sourceSeat].name} 对 ${game.players[actorSeat].name} 使用【${label}】，指定其对 ${game.players[forcedTargetSeat].name} 打出【杀】。`);
        game.pending = {
            type: "force-sha-response",
            seat: actorSeat,
            sourceSeat,
            targetSeat: actorSeat,
            forcedTargetSeat,
            responseCard: "sha",
            required: 1,
            cardName,
            damageCard,
            resume: resumePending
        };
        return true;
    }

    function applyShaTargetWeaponEffects(game, sourceSeat, targetSeat) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !source.alive || !target || !target.alive) {
            return;
        }
        if (!hasEquippedWeaponNamed(source, "hs_thousand_truths_blade")) {
            return;
        }
        const discarded = collectDiscardablePlayerCards(target);
        if (discarded.length === 0) {
            return;
        }
        moveCardsToDiscard(game, discarded, targetSeat, "万千箴言剑");
        logEvent(game, `${source.name} 的【万千箴言剑】弃掉了 ${target.name} 的所有牌。`);
    }

    function triggerWeaponEquipEffects(game, seat, weaponCard) {
        const player = game.players[seat];
        if (!player || !player.alive || !weaponCard) {
            return;
        }
        if (weaponCard.name === "hs_kingsbane") {
            const targetSeat = chooseKingsbaneBackstabTargetSeat(game, seat);
            if (typeof targetSeat === "number") {
                trackPlayedCard(game, seat, "hs_backstab", weaponCard);
                rememberTurnCardUsage(game, seat, "hs_backstab", [targetSeat], weaponCard);
                logEvent(game, `${player.name} 装备【弑君】后，视为对 ${game.players[targetSeat].name} 使用了【背刺】。`);
                resolveCardEffect(game, seat, "hs_backstab", [targetSeat], 0, weaponCard);
            }
            return;
        }
        if (weaponCard.name === "hs_rhokdelar") {
            const limit = getPlayerHandLimit(game, seat);
            if (player.hand.length >= limit) {
                return;
            }
            const discardCards = chooseRhokdelarDiscardCards(game, seat);
            if (discardCards.length !== 3) {
                return;
            }
            const removed = removeCardsByIds(game, seat, discardCards.map((card) => card.id));
            if (removed.length !== 3) {
                return;
            }
            moveCardsToDiscard(game, removed, seat, "伦鲁迪洛尔");
            const drawCount = Math.max(0, limit - player.hand.length);
            if (drawCount > 0) {
                drawCards(game, seat, drawCount);
            }
            logEvent(game, `${player.name} 发动【伦鲁迪洛尔】，弃掉了 3 张不同花色的牌并将手牌补至上限。`);
        }
    }

    function triggerPostShaWeaponEffects(game, sourceSeat, targetSeat) {
        const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (!source || !source.alive) {
            return;
        }
        const runeSpear = getEquippedWeaponByName(source, "hs_rune_spear");
        if (runeSpear) {
            runeSpear.runeSpearTriggerCount = (runeSpear.runeSpearTriggerCount || 0) + 1;
            queueAutoEffect(game, { type: "rune-spear-cast", sourceSeat });
            logEvent(game, `${source.name} 的【符文之矛】触发了第 ${runeSpear.runeSpearTriggerCount} 次效果。`);
            if (runeSpear.runeSpearTriggerCount >= 3) {
                const broken = removeEquippedWeaponById(source, runeSpear.id);
                if (broken) {
                    moveCardsToDiscard(game, [broken], sourceSeat, "符文之矛");
                    logEvent(game, `${source.name} 的【符文之矛】损坏并进入了弃牌堆。`);
                }
            }
        }
        const target = typeof targetSeat === "number" ? game.players[targetSeat] : null;
        if (!target || !target.alive || !hasEquippedWeaponNamed(source, "hs_supercollider")) {
            return;
        }
        const resumePending = game.pending || null;
        game.pending = null;
        queueForcedShaResponse(game, sourceSeat, targetSeat, "hs_supercollider", null, resumePending);
    }

    function tryInvalidateShanWithSilverLance(game, pending, responseCards) {
        if (!pending || pending.type !== "sha-response") {
            return false;
        }
        const source = typeof pending.sourceSeat === "number" ? game.players[pending.sourceSeat] : null;
        if (!source || !source.alive || !hasEquippedWeaponNamed(source, "hs_silver_lance")) {
            return false;
        }
        const shanNumber = (responseCards || [])
            .filter(Boolean)
            .reduce((highest, card) => Math.max(highest, card.number || 0), 0);
        const judgeCard = resolveJudgement(game, pending.sourceSeat, "白银之枪");
        gainJudgementCardIfNeeded(game, pending.sourceSeat, judgeCard);
        if (!judgeCard) {
            return false;
        }
        if ((judgeCard.number || 0) > shanNumber) {
            logEvent(game, `${source.name} 的【白银之枪】判定成功，【闪】无效。`);
            return true;
        }
        logEvent(game, `${source.name} 的【白银之枪】判定未能压过【闪】。`);
        return false;
    }

    function resolveCthunMaskEffect(game, sourceSeat, effectCard = null) {
        const queue = game.players.filter((player) => player.alive && player.seat !== sourceSeat).map((player) => player.seat);
        if (queue.length === 0) {
            return;
        }
        game.pending = {
            type: "aoe-response",
            seat: queue[0],
            sourceSeat,
            responseCard: "trick",
            required: 1,
            damage: 1,
            cardName: "hs_cthun_mask",
            damageCard: effectCard,
            reasonText: "克苏恩面具",
            queue: queue.slice(1)
        };
    }

    function resolveRecklessChargeEffect(game, sourceSeat, targetSeat, effectCard = null, resumePending = null, forcedTargetSeatOverride = null) {
        queueForcedShaResponse(game, sourceSeat, targetSeat, "hs_reckless_charge", effectCard, resumePending, forcedTargetSeatOverride);
    }

    function breakEquippedArmor(game, seat, armor, sourceText = "") {
        const player = game.players[seat];
        if (!player || !armor) {
            return null;
        }
        const removed = removeEquippedArmorById(player, armor.id);
        if (!removed) {
            return null;
        }
        moveCardsToDiscard(game, [removed], seat, sourceText || (CARD_META[removed.name] ? CARD_META[removed.name].label : removed.name));
        return removed;
    }

    function adjustDamageForEquippedArmor(game, sourceSeat, targetSeat, amount, reason, resumePending = null, damageCard = null) {
        const target = game.players[targetSeat];
        if (!target || amount <= 0) {
            return { handled: false, amount };
        }
        const armor = getEquippedArmor(target);
        if (!armor) {
            return { handled: false, amount };
        }
        const hsState = getPlayerHsState(target);
        const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;

        if (armor.name === "hs_blast_shield" && damageCard && !damageCard.blastShieldVirtual && source && source.alive) {
            const virtualCharge = Object.assign(
                createVirtualCard("hs_charge", damageCard.suit || "spade", damageCard.number || 1),
                { blastShieldVirtual: true }
            );
            logEvent(game, `${target.name} 的【防爆护盾】将伤害转化成了一次【冲锋】。`);
            resolveCardEffect(game, sourceSeat, "hs_charge", [targetSeat], 0, virtualCharge, { resumePending });
            return { handled: true, amount: 0 };
        }

        if (armor.name === "hs_frozen_guard"
            && damageCard
            && isCardSource(damageCard.name, "sha")
            && Array.isArray(armor.frozenShieldBlockedSuits)
            && armor.frozenShieldBlockedSuits.includes(damageCard.suit)) {
            logEvent(game, `${target.name} 的【凝冰护盾】免疫了这次【杀】。`);
            return { handled: false, amount: 0 };
        }

        if (armor.name === "hs_azzinoth_shield" && (armor.azzinothShieldChargesRemaining || 0) > 0) {
            armor.azzinothShieldChargesRemaining -= 1;
            logEvent(game, `${target.name} 的【埃辛诺斯盾】免疫了这次伤害。`);
            if (armor.azzinothShieldChargesRemaining <= 0) {
                breakEquippedArmor(game, targetSeat, armor, "埃辛诺斯盾");
                logEvent(game, `${target.name} 的【埃辛诺斯盾】损坏了。`);
            }
            return { handled: false, amount: 0 };
        }

        if (armor.name === "hs_cloud_round_shield" && hsState.cloudShieldReady) {
            hsState.cloudShieldReady = false;
            logEvent(game, `${target.name} 的【淡云圆盾】免疫了这次伤害。`);
            return { handled: false, amount: 0 };
        }

        if (armor.name === "hs_tower_shield" && (armor.towerShieldGuardRemaining || 0) > 0) {
            const prevented = Math.min(amount, armor.towerShieldGuardRemaining);
            armor.towerShieldGuardRemaining -= prevented;
            amount -= prevented;
            if (prevented > 0) {
                logEvent(game, `${target.name} 的【塔盾】抵消了 ${prevented} 点伤害。`);
            }
            if (armor.towerShieldGuardRemaining <= 0) {
                breakEquippedArmor(game, targetSeat, armor, "塔盾");
                logEvent(game, `${target.name} 的【塔盾】损坏了。`);
            }
        }

        if (armor.name === "hs_unmovable_shield") {
            const reduced = Math.floor(amount / 2);
            if (reduced !== amount) {
                logEvent(game, `${target.name} 的【无可撼动盾】将伤害降到了 ${reduced}。`);
            }
            amount = reduced;
        }

        if (armor.name === "hs_resurrection_armor") {
            if (amount > 1) {
                amount = 1;
                logEvent(game, `${target.name} 的【复活之甲】将单次伤害压到了 1 点。`);
            }
            if (!game.turn || game.turn.currentSeat !== targetSeat) {
                if (hsState.resurrectionArmorRound !== game.round) {
                    hsState.resurrectionArmorRound = game.round;
                    hsState.resurrectionArmorOffTurnDamage = 0;
                }
                const remaining = Math.max(0, 3 - hsState.resurrectionArmorOffTurnDamage);
                if (amount > remaining) {
                    amount = remaining;
                    logEvent(game, `${target.name} 的【复活之甲】限制了回合外的累计伤害。`);
                }
                hsState.resurrectionArmorOffTurnDamage += amount;
            }
        }

        return { handled: false, amount };
    }

    function isPendingShanBlockedByWarglaives(game, pending, actorSeat) {
        if (!pending || pending.type !== "sha-response" || pending.responseCard !== "shan") {
            return false;
        }
        const source = typeof pending.sourceSeat === "number" ? game.players[pending.sourceSeat] : null;
        const target = typeof actorSeat === "number" ? game.players[actorSeat] : null;
        if (!source || !target || !source.alive || !target.alive || !game.turn || game.turn.currentSeat !== source.seat) {
            return false;
        }
        if (!hasEquippedWeaponNamed(source, "hs_warglaives_of_azzinoth")) {
            return false;
        }
        return target.hand.length < getAttackRange(source);
    }

    function maybeAutoUseBlastShieldDodge(game) {
        const pending = game.pending;
        if (!pending || (pending.type !== "sha-response" && pending.type !== "aoe-response") || pending.responseCard !== "shan") {
            return false;
        }
        const target = game.players[pending.seat];
        if (!target || !target.alive || !hasEquippedArmorNamed(target, "hs_blast_shield")) {
            return false;
        }
        const hsState = getPlayerHsState(target);
        if (game.turn && game.turn.currentSeat === target.seat) {
            return false;
        }
        if (hsState.blastShieldDodgeRound === game.round) {
            return false;
        }
        hsState.blastShieldDodgeRound = game.round;
        logEvent(game, `${target.name} 发动【防爆护盾】，凭空使用了【闪避】。`);
        if (pending.type === "sha-response") {
            game.pending = pending.resume || null;
            handleShaNoDamage(game, pending.sourceSeat, pending.targetSeat, pending.cardName || (pending.damageCard && pending.damageCard.name) || null);
            return true;
        }
        advanceAoeQueue(game);
        maybeAdvanceIfCurrentDead(game);
        return true;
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
                const canRescue = Boolean(card) && cardCanRespond(player, card, "tao");
                if (!canRescue) {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, [action.cardId]);
                moveCardsToDiscard(game, removed, actorSeat, "鏁戞彺");
                let recoverAmount = 1;
                const target = game.players[pending.targetSeat];
                if (target && hasSkill(target, "jiuyuan") && target.identity === "lord" && player.kingdom === "吴" && actorSeat !== pending.targetSeat) {
                    recoverAmount += 1;
                }
                recoverHp(game, pending.targetSeat, recoverAmount, actorSeat);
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
        if (pending.type === "counterspell-response") {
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
                moveCardsToDiscard(game, removed, actorSeat, "法术反制");
                logEvent(game, `${game.players[actorSeat].name} 打出了【法术反制】，抵消了【${CARD_META[pending.cardName].label}】。`);
                game.pending = pending.resume || null;
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            if (action.type === "pass") {
                game.pending = null;
                resolveCounterspellableTrick(game, pending);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            return failResult("Invalid action.");
        }
        if (pending.type === "force-sha-response") {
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
                moveCardsToDiscard(game, removed, actorSeat, "横冲直撞");
                logEvent(game, `${game.players[actorSeat].name} 因【横冲直撞】对 ${game.players[pending.forcedTargetSeat].name} 打出了一张【杀】。`);
                game.pending = pending.resume || null;
                resolveCardEffect(game, actorSeat, "sha", [pending.forcedTargetSeat], 0, removed[0]);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            if (action.type === "pass") {
                logEvent(game, `${game.players[actorSeat].name} 未响应【横冲直撞】打出【杀】，将受到 1 点伤害。`);
                game.pending = pending.resume || null;
                dealDamage(game, pending.sourceSeat, actorSeat, 1, "横冲直撞", null, pending.damageCard);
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
                moveCardsToDiscard(game, removed, actorSeat, "鍝嶅簲");
                if (pending.type === "sha-response") {
                    const responseLabel = CARD_META[pending.responseCard] ? CARD_META[pending.responseCard].label : pending.responseCard;
                    const sourceLabel = CARD_META[pending.cardName || (pending.damageCard && pending.damageCard.name) || "sha"]
                        ? CARD_META[pending.cardName || (pending.damageCard && pending.damageCard.name) || "sha"].label
                        : "杀";
                    logEvent(game, `${game.players[actorSeat].name} 打出了【${responseLabel}】，成功响应了【${sourceLabel}】。`);
                } else if (pending.type === "aoe-response") {
                    const responseLabel = CARD_META[pending.responseCard] ? CARD_META[pending.responseCard].label : pending.responseCard;
                    logEvent(game, `${game.players[actorSeat].name} 打出了【${responseLabel}】，完成了对【${CARD_META[pending.cardName].label}】的响应。`);
                } else {
                    logEvent(game, `${game.players[actorSeat].name} 在【决斗】中打出了【杀】。`);
                }
                if (pending.type === "sha-response") {
                    game.pending = pending.resume || null;
                    handleShaNoDamage(game, pending.sourceSeat, pending.targetSeat, pending.cardName || (pending.damageCard && pending.damageCard.name) || null);
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    if (pending.followUp === "self-charge") {
                        const nextPending = buildNextAoePending(pending);
                        const forcedTargetSeat = getNextAliveSeat(game, actorSeat);
                        game.pending = null;
                        if (typeof forcedTargetSeat === "number" && forcedTargetSeat !== actorSeat) {
                            logEvent(game, `${game.players[actorSeat].name} 视为对 ${game.players[forcedTargetSeat].name} 使用了【冲锋】。`);
                            resolveCardEffect(game, actorSeat, "hs_charge", [forcedTargetSeat], 0, null, { resumePending: nextPending });
                            if (!game.pending && nextPending) {
                                game.pending = nextPending;
                            }
                        } else {
                            game.pending = nextPending;
                        }
                        maybeAdvanceIfCurrentDead(game);
                        return okResult();
                    }
                    advanceAoeQueue(game);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const currentResponder = pending.seat;
                    const nextResponder = pending.otherSeat;
                    logEvent(game, `【决斗】继续，轮到 ${game.players[nextResponder].name} 打出【杀】。`);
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
                    logEvent(game, `${game.players[pending.targetSeat].name} 未打出【闪】，此次【杀】命中。`);
                    game.pending = null;
                    const dealtAmount = dealDamage(game, pending.sourceSeat, pending.targetSeat, pending.damage, "鏉€", pending.resume || null, pending.damageCard);
                    applyAttackCardAfterDamage(game, pending.cardName || "sha", pending.sourceSeat, pending.targetSeat, dealtAmount);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    const reason = pending.reasonText || (pending.cardName === "nanman" ? "鍗楄洰鍏ヤ镜" : "涓囩榻愬彂");
                    const nextPending = buildNextAoePending(pending);
                    game.pending = null;
                    if (pending.passEffect === "reveal-hand") {
                        const target = game.players[pending.seat];
                        const revealText = target.hand.length > 0
                            ? target.hand.map((card) => `【${CARD_META[card.name] ? CARD_META[card.name].label : card.name}】`).join("、")
                            : "（空手牌）";
                        logEvent(game, `${target.name} 展示了手牌：${revealText}。`);
                        game.pending = nextPending;
                    } else {
                        dealDamage(game, pending.sourceSeat, pending.seat, pending.damage, reason, nextPending, pending.damageCard);
                        if (!game.pending) {
                            game.pending = nextPending;
                        }
                    }
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const loserSeat = pending.seat;
                    const sourceSeat = pending.otherSeat;
                    logEvent(game, `${game.players[loserSeat].name} 未能继续在【决斗】中打出【杀】。`);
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

    const originalResolvePendingAction = resolvePendingAction;

    resolvePendingAction = function (game, actorSeat, action) {
        const pending = game.pending;
        if (pending && pending.seat === actorSeat) {
            if (pending.type === "auto-play-target") {
                if (action.type !== "chooseTargets") {
                    return failResult("Invalid action.");
                }
                const targetSeats = Array.from(new Set(action.targetSeats || []));
                if (targetSeats.length !== pending.requiredTargets) {
                    return failResult("Invalid action.");
                }
                if (targetSeats.some((targetSeat) => !pending.validTargets.includes(targetSeat))) {
                    return failResult("Invalid action.");
                }
                game.pending = null;
                if (pending.playMode === "hand-card") {
                    return handlePlayCardAction(game, actorSeat, {
                        type: "playCard",
                        cardId: pending.cardId,
                        asCard: pending.cardName,
                        targetSeats
                    });
                }
                if (pending.playMode === "repeat-card") {
                    resolveQueuedRepeatCardEffect(game, pending.autoEffect || {}, targetSeats);
                    return okResult();
                }
                if (pending.playMode === "vargoth-recast") {
                    resolveQueuedVargothRecastEffect(game, pending.autoEffect || {}, targetSeats);
                    return okResult();
                }
                return failResult("Invalid action.");
            }
            if (pending.type === "discard" && pending.reason === "endTurn") {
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
                triggerKelthuzadRecycle(game, actorSeat, removed.length);
                game.pending = null;
                finishTurn(game, actorSeat);
                return okResult();
            }
            if (pending.type === "rescue" && action.type === "rescue") {
                const player = game.players[actorSeat];
                const card = player ? player.hand.find((item) => item.id === action.cardId) : null;
                if (card && actorSeat === pending.targetSeat && isCardSource(card.name, "jiu")) {
                    const removed = removeCardsByIds(game, actorSeat, [action.cardId]);
                    moveCardsToDiscard(game, removed, actorSeat, "鏁戞彺");
                    recoverHp(game, pending.targetSeat, 1, actorSeat);
                    logEvent(game, "Hearthstone event.");
                    if (game.players[pending.targetSeat].hp > 0) {
                        game.pending = canResumePending(game, pending.resume) ? pending.resume || null : null;
                    } else {
                        moveRescueSeat(game, actorSeat);
                    }
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
            }
            if ((pending.type === "sha-response" || pending.type === "aoe-response") && pending.responseCard === "shan" && action.type === "respond") {
                const player = game.players[actorSeat];
                const cardIds = Array.isArray(action.cardIds) ? action.cardIds : [];
                if (cardIds.length === pending.required) {
                    const cards = cardIds.map((cardId) => player.hand.find((item) => item.id === cardId));
                    const hasSpecialShan = cards.some((card) => card && (card.name === "hs_evasive_maneuver" || card.name === "hs_shadow_cloak" || card.name === "hs_ice_barrier"));
                    if (hasSpecialShan) {
                        if (cards.some((card) => !card || !cardCanRespond(player, card, pending.responseCard))) {
                            return failResult("Invalid action.");
                        }
                        const removed = removeCardsByIds(game, actorSeat, cardIds);
                        moveCardsToDiscard(game, removed, actorSeat, "鍝嶅簲");
                        logEvent(game, "Hearthstone event.");
                        applySpecialShanResponseEffects(game, actorSeat, pending.sourceSeat, removed);
                        const hasIceBarrier = removed.some((card) => card && card.name === "hs_ice_barrier");
                        if (pending.type === "sha-response") {
                            game.pending = pending.resume || null;
                            if (hasIceBarrier && typeof pending.sourceSeat === "number") {
                                queueChoosePlayerCardsPending(game, actorSeat, pending.sourceSeat, 1, "freeze", {
                                    reasonText: "瀵掑啺鎶や綋",
                                    sourceSeat: actorSeat,
                                    resume: pending.resume || null,
                                    handOnly: true,
                                    excludeFrozen: true
                                });
                            }
                            logEvent(game, "Hearthstone event.");
                            handleShaNoDamage(game, pending.sourceSeat, pending.targetSeat, pending.cardName || (pending.damageCard && pending.damageCard.name) || null);
                            return okResult();
                        }
                        advanceAoeQueue(game);
                        maybeAdvanceIfCurrentDead(game);
                        return okResult();
                    }
                }
            }
            if (pending.type === "choose-player-cards") {
                if (action.type !== "chooseCards") {
                    return failResult("Invalid action.");
                }
                const cardIds = Array.from(new Set(action.cardIds || []));
                if (cardIds.length !== pending.required) {
                    return failResult("Invalid action.");
                }
                if (cardIds.some((cardId) => !pending.candidateIds.includes(cardId))) {
                    return failResult("Invalid action.");
                }
                const result = applyChosenPendingCards(game, pending, cardIds);
                if (!result.ok) {
                    return failResult(result.message || "Invalid action.");
                }
                game.pending = result.nextPending || (canResumePending(game, pending.resume) ? pending.resume : null);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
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
        }
        return originalResolvePendingAction(game, actorSeat, action);
    };

    const weaponAwareResolveCardEffect = resolveCardEffect;

    resolveCardEffect = function (game, sourceSeat, cardName, targetSeats, damageBonus, effectCard = null, options = {}) {
        let actualCardName = cardName;
        const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (actualCardName === "hs_charge" && source && hasEquippedWeaponNamed(source, "hs_sulfuras")) {
            actualCardName = "hs_fireball";
        }
        if (actualCardName === "hs_cthun_mask") {
            resolveCthunMaskEffect(game, sourceSeat, effectCard);
            return;
        }
        if (isCardSource(actualCardName, "sha")) {
            const targetSeat = Array.isArray(targetSeats) ? targetSeats[0] : null;
            if (typeof targetSeat === "number") {
                applyShaTargetWeaponEffects(game, sourceSeat, targetSeat);
            }
        }
        if (actualCardName === "hs_reckless_charge") {
            const targetSeat = Array.isArray(targetSeats) ? targetSeats[0] : null;
            const forcedTargetSeat = Array.isArray(targetSeats) ? targetSeats[1] : null;
            if (typeof targetSeat !== "number") {
                return;
            }
            setGameVisualEffect(game, {
                type: "targeted-card",
                sourceSeat,
                targetSeats: [targetSeat],
                cardName: actualCardName
            });
            if (maybeQueueCounterspellResponse(game, sourceSeat, targetSeat, actualCardName, effectCard, {
                resume: options.resumePending || null,
                forcedTargetSeat
            })) {
                return;
            }
            resolveRecklessChargeEffect(game, sourceSeat, targetSeat, effectCard, options.resumePending || null, forcedTargetSeat);
            return;
        }
        const result = weaponAwareResolveCardEffect(game, sourceSeat, actualCardName, targetSeats, damageBonus, effectCard, options);
        maybeAutoUseBlastShieldDodge(game);
        return result;
    };

    const weaponAwareResolvePendingAction = resolvePendingAction;

    resolvePendingAction = function (game, actorSeat, action) {
        const pending = game.pending;
        if (pending && pending.seat === actorSeat) {
            if (pending.type === "force-sha-response") {
                const label = CARD_META[pending.cardName] ? CARD_META[pending.cardName].label : pending.cardName;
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
                    if (removed.length !== pending.required) {
                        return failResult("Invalid action.");
                    }
                    moveCardsToDiscard(game, removed, actorSeat, label);
                    game.pending = null;
                    const target = game.players[pending.forcedTargetSeat];
                    if (target && target.alive) {
                        logEvent(game, `${player.name} 因【${label}】对 ${target.name} 使用了【${CARD_META[removed[0].name] ? CARD_META[removed[0].name].label : removed[0].name}】。`);
                        resolveCardEffect(game, actorSeat, removed[0].name, [pending.forcedTargetSeat], 0, removed[0], { resumePending: pending.resume || null });
                    } else if (pending.resume) {
                        game.pending = pending.resume;
                    }
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (action.type === "pass") {
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, actorSeat, 1, label, pending.resume || null, pending.damageCard);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                return failResult("Invalid action.");
            }
            if ((pending.type === "sha-response" || pending.type === "aoe-response") && pending.responseCard === "shan" && action.type === "respond") {
                if (isPendingShanBlockedByWarglaives(game, pending, actorSeat)) {
                    return failResult("埃辛诺斯刃令你无法使用【闪】。");
                }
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
                if (removed.length !== pending.required) {
                    return failResult("Invalid action.");
                }
                moveCardsToDiscard(game, removed, actorSeat, "闪");
                logEvent(game, `${player.name} 打出了【闪】。`);
                applySpecialShanResponseEffects(game, actorSeat, pending.sourceSeat, removed);
                if (pending.type === "sha-response" && tryInvalidateShanWithSilverLance(game, pending, removed)) {
                    game.pending = null;
                    const dealtAmount = dealDamage(
                        game,
                        pending.sourceSeat,
                        pending.targetSeat,
                        pending.damage,
                        CARD_META[pending.cardName] ? CARD_META[pending.cardName].label : "杀",
                        pending.resume || null,
                        pending.damageCard
                    );
                    applyAttackCardAfterDamage(game, pending.cardName || "sha", pending.sourceSeat, pending.targetSeat, dealtAmount);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "sha-response") {
                    game.pending = pending.resume || null;
                    handleShaNoDamage(game, pending.sourceSeat, pending.targetSeat, pending.cardName || (pending.damageCard && pending.damageCard.name) || null);
                    return okResult();
                }
                advanceAoeQueue(game);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
        }
        const result = weaponAwareResolvePendingAction(game, actorSeat, action);
        if (result && result.ok) {
            maybeAutoUseBlastShieldDodge(game);
        }
        return result;
    };

    if (typeof window.installHearthstoneBossEnginePatch === "function") {
        window.installHearthstoneBossEnginePatch({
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
            gameRoundGetter: (game) => game.round,
            getResolveCardEffect: () => resolveCardEffect,
            setResolveCardEffect: (fn) => { resolveCardEffect = fn; },
            getDealDamage: () => dealDamage,
            setDealDamage: (fn) => { dealDamage = fn; },
            getHandleSkillAction: () => handleSkillAction,
            setHandleSkillAction: (fn) => { handleSkillAction = fn; },
            getResolvePendingAction: () => resolvePendingAction,
            setResolvePendingAction: (fn) => { resolvePendingAction = fn; }
        });
    }
    function applyGameAction(game, actorSeat, action) {
        if (!game || game.status !== "playing") {
            return failResult("Invalid action.");
        }
        if (game.pending) {
            const result = resolvePendingAction(game, actorSeat, action);
            if (result.ok) {
                continueHearthstoneAutoEffects(game);
                maybeAdvanceIfCurrentDead(game);
                game.version += 1;
            }
            return result;
        }
        if (!game.turn || game.turn.currentSeat !== actorSeat) {
            return failResult("Invalid action.");
        }
        if (action.type === "endTurn") {
            requestEndTurn(game);
            continueHearthstoneAutoEffects(game);
            maybeAdvanceIfCurrentDead(game);
            game.version += 1;
            return okResult();
        }
        if (game.turn.phase !== "play") {
            return failResult("Invalid action.");
        }
        let result = failResult("Unknown action.");
        if (action.type === "playCard") {
            result = handlePlayCardAction(game, actorSeat, action);
        } else if (action.type === "activateSkill") {
            result = handleSkillAction(game, actorSeat, action);
        }
        if (result.ok) {
            continueHearthstoneAutoEffects(game);
            game.version += 1;
            maybeAdvanceIfCurrentDead(game);
        }
        return result;
    }

    Object.assign(window.SGS, { createGameState, getValidTargetSeats, getPlayableModesForCard, cardCanRespond, applyGameAction, isCardSource });
})();
