    function getLocalPrompt(game, localSeat) {
        if (!game || localSeat === null) {
            return "请先开始一局游戏。";
        }
        if (game.status === "finished") {
            return `牌局结束，胜利方：${game.winner}。`;
        }
        if (game.pending) {
            if (game.pending.seat === localSeat) {
                if (game.pending.type === "choose-player-cards") {
                    const choiceContext = getPendingChoiceContext(game, localSeat);
                    const ownerText = choiceContext
                        ? (choiceContext.owner.seat === localSeat ? "你自己" : choiceContext.owner.name)
                        : "目标角色";
                    if (game.pending.effect === "freeze") {
                        return `请选择 ${ownerText} 的 ${game.pending.required} 张手牌进行冻结。`;
                    }
                    if (game.pending.effect === "gain") {
                        return `请选择 ${ownerText} 的 ${game.pending.required} 张牌获得。`;
                    }
                    return `请选择 ${ownerText} 的 ${game.pending.required} 张牌弃置。`;
                }
                if (game.pending.type === "discard") {
                    return `你需要弃置 ${game.pending.count} 张手牌。`;
                }
                if (game.pending.type === "rescue") {
                    return `请决定是否对 ${game.players[game.pending.targetSeat].name} 使用【桃】。`;
                }
                if (game.pending.type === "yiji") {
                    return "请先选择要交出的遗计牌，再选择目标。";
                }
                if (game.pending.type === "counterspell-response") {
                    return `【${CARD_META[game.pending.cardName].label}】即将对你生效，是否打出【法术反制】？`;
                }
                if (game.pending.type === "lokara-response") {
                    return "你需要对自己打出 1 张【杀】，否则会受到【无坚不摧】造成的 1 点强制伤害。";
                }
                return `请打出 ${game.pending.required} 张【${CARD_META[game.pending.responseCard].label}】。`;
            }
            if (game.pending.type === "choose-player-cards") {
                return `等待 ${game.players[game.pending.seat].name} 选择目标牌。`;
            }
            if (game.pending.type === "lokara-response") {
                return `等待 ${game.players[game.pending.seat].name} 对自己打出【杀】。`;
            }
            return `等待 ${game.players[game.pending.seat].name} 响应。`;
        }
        if (game.turn.currentSeat !== localSeat) {
            return `等待 ${game.players[game.turn.currentSeat].name} 出牌。`;
        }
        if (state.ui.pendingUsage && state.ui.pendingUsage.type === "card" && state.ui.pendingUsage.asCard === "hs_reckless_charge") {
            const primarySeat = state.ui.selectedTargets[0];
            const forcedTargets = typeof primarySeat === "number"
                ? getRecklessChargeForcedTargetSeats(game, localSeat, primarySeat)
                : [];
            if (state.ui.selectedTargets.length === 0) {
                return "请先选择要被命令打出【杀】的角色。";
            }
            if (forcedTargets.length === 0) {
                return "该角色没有合法【杀】目标，确认后将直接受到 1 点伤害。";
            }
            return "请再选择该角色这张【杀】的目标。";
        }
        return "轮到你出牌了。先点手牌，再选择用法和目标。";
    }

    function canActivateSkill(game, localSeat, skillId) {
        if (!game || game.status !== "playing" || game.pending || game.turn.currentSeat !== localSeat) {
            return false;
        }
        const player = game.players[localSeat];
        if (skillId === "rende") {
            return player.turnFlags.rendeCount < 2 && player.hand.length > 0 && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (skillId === "zhiheng") {
            return !player.turnFlags.zhihengUsed && player.hand.length > 0;
        }
        if (skillId === "kurou") {
            return player.hp > 1;
        }
        if (skillId === "qingnang") {
            return !player.turnFlags.qingnangUsed && player.hand.length > 0 && game.players.some((target) => target.alive && target.hp < target.maxHp);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.serenaPoison)) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length >= 3 && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.nefarianRoar)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.mutanusDevour)) {
            const donors = game.players.filter((target) => target.alive && target.hand.length > 0 && target.seat !== localSeat);
            return !player.turnFlags.skillUsage[skillId] && donors.length > 0 && game.players.some((target) => target.alive);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.midaLight)) {
            return !player.turnFlags.skillUsage[skillId] && player.hp > 2 && player.hand.length > 0 && game.players.filter((target) => target.alive).length >= 2;
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.illuciaRift)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.modresFireEye)) {
            const stored = player.hearthstone && Array.isArray(player.hearthstone.fireEyeCards) ? player.hearthstone.fireEyeCards.length : 0;
            return stored >= 5 && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.patchwerkBerserk)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.loathebMist)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.lanathelSiphon)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.filter((target) => target.alive).length >= 2;
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.lanathelBloodDrink)) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length > 0;
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.kelthuzadFrost)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.zyrellaFaith)) {
            const hsState = player.hearthstone || {};
            return !hsState.faithUsed && Array.isArray(hsState.faithCards) && hsState.faithCards.length > 0;
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.natalieVoid)) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length > 0 && game.players.some((target) => target.alive);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.lokholarFreeze)) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length >= 2 && game.players.some((target) => target.alive && target.seat !== localSeat);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.tessScavenge)) {
            return !player.turnFlags.skillUsage[skillId] && Array.isArray(game.discard) && game.discard.length > 0;
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.silasSpin)) {
            return (player.turnFlags.silasSpinCount || 0) < 3 && game.players.some((target) => target.alive && target.seat !== localSeat && target.hand.length > 0);
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt)) {
            return !player.turnFlags.skillUsage[skillId] && player.hand.length > 0;
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.alleriaArrow)) {
            return !player.turnFlags.skillUsage[skillId]
                && game.players.some((target) => target.alive && target.seat !== localSeat && (target.hand.length > 0 || (target.equipment && (target.equipment.weapon || target.equipment.armor))));
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.guldanFelFire)) {
            return !player.turnFlags.skillUsage[skillId]
                && player.hand.length >= 2
                && game.players.some((target) => {
                    if (!target.alive || target.seat === localSeat) {
                        return false;
                    }
                    const extraWeapons = target.hearthstone && Array.isArray(target.hearthstone.extraWeapons) ? target.hearthstone.extraWeapons.length : 0;
                    return Boolean(target.equipment && (target.equipment.weapon || target.equipment.armor)) || extraWeapons > 0;
                });
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.guldanSoulSplit)) {
            return !player.turnFlags.skillUsage[skillId] && game.players.some((target) => target.alive);
        }
        if (typeof canActivateHearthstoneBossSkill === "function") {
            const bossActive = canActivateHearthstoneBossSkill(game, localSeat, skillId);
            if (typeof bossActive === "boolean") {
                return bossActive;
            }
        }
        return false;
    }

    function renderUsageOptions(game, localSeat) {
        if (!game || localSeat === null) {
            return `<div class="tiny-note">暂无可操作项。</div>`;
        }
        const player = game.players[localSeat];
        if (!player.alive) {
            return `<div class="tiny-note">你已阵亡，当前无法操作。</div>`;
        }
        if (game.status !== "playing") {
            return `<div class="tiny-note">本局已结束。</div>`;
        }
        if (game.pending) {
            if (game.pending.seat !== localSeat) {
                return `<div class="tiny-note">等待其他玩家响应中。</div>`;
            }
            if (game.pending.type === "choose-player-cards") {
                const choiceAction = getChoosePlayerCardsActionText(game.pending);
                const choiceCardText = game.pending.effect === "freeze" ? "手牌" : "目标牌";
                return `<div class="usage-chip active">请选择 ${game.pending.required} 张${choiceCardText}进行${choiceAction}</div>`;
            }
            if (game.pending.type === "discard") {
                return `<div class="usage-chip active">请选择 ${game.pending.count} 张手牌弃置</div>`;
            }
            if (game.pending.type === "rescue") {
                return `<div class="usage-chip active">请选择一张【桃】进行救援</div>`;
            }
            if (game.pending.type === "yiji") {
                return `<div class="usage-chip active">请选择 1-${game.pending.cardIds.length} 张遗计牌并选择一名其他角色</div>`;
            }
            if (game.pending.type === "lokara-response") {
                return `<div class="usage-chip active">请选择 1 张【杀】对自己响应【无坚不摧】</div>`;
            }
            return `<div class="usage-chip active">请选择 ${game.pending.required} 张【${CARD_META[game.pending.responseCard].label}】</div>`;
        }
        if (game.turn.currentSeat !== localSeat) {
            return `<div class="tiny-note">当前不是你的出牌阶段。</div>`;
        }
        const usage = state.ui.pendingUsage;
        if (usage && usage.type === "skill") {
            const rule = getSkillRule(game, localSeat, usage.skillId);
            const parts = [`${getSkillMetaEntry(getGameFormatId(game), usage.skillId).name} 已选中`];
            if (isSameSkill(usage.skillId, HEARTHSTONE_SKILL_IDS.midaLight)) {
                parts.push("先选回复目标，再选摸牌目标");
            } else if (isSameSkill(usage.skillId, HEARTHSTONE_SKILL_IDS.lanathelSiphon)) {
                parts.push("先选高体力目标，再选低体力目标");
            }
            const { minTargets, maxTargets } = getRuleTargetRange(rule);
            if (rule.maxCards > 0) {
                parts.push(`选牌 ${state.ui.selectedCardIds.length}/${rule.maxCards}`);
            }
            if (maxTargets > 0) {
                parts.push(minTargets === maxTargets
                    ? `目标 ${state.ui.selectedTargets.length}/${maxTargets}`
                    : `目标 ${state.ui.selectedTargets.length}/${minTargets}-${maxTargets}`);
            }
            return `<div class="usage-chip active">${parts.join(" · ")}</div>`;
        }
        if (state.ui.selectedCardIds.length !== 1) {
            return `<div class="tiny-note">选中一张手牌后，这里会显示它的可用方式。</div>`;
        }
        const cardId = state.ui.selectedCardIds[0];
        const card = player.hand.find((item) => item.id === cardId);
        if (!card) {
            return `<div class="tiny-note">未找到该手牌。</div>`;
        }
        const modes = getPlayableModesForCard(game, localSeat, card);
        if (modes.length === 0) {
            return `<div class="tiny-note">这张牌当前没有可用方式。</div>`;
        }
        return modes.map((mode) => `
            <button class="usage-chip ${state.ui.pendingUsage && state.ui.pendingUsage.asCard === mode ? "active" : ""}" data-action="select-usage" data-as-card="${mode}">
                ${mode === card.name ? `使用【${CARD_META[mode].label}】` : `将【${CARD_META[card.name].label}】当【${CARD_META[mode].label}】使用`}
            </button>
        `).join("");
    }

    function renderActionButtons(game, localSeat) {
        if (!game || localSeat === null) {
            return `<button class="button secondary" disabled>暂无操作</button>`;
        }
        if (game.status === "finished") {
            return game.mode === "single"
                ? `<button class="button" data-action="exit-local">返回首页</button>`
                : `<button class="button secondary" data-action="leave-room">离开房间</button>`;
        }
        if (game.pending) {
            if (game.pending.seat !== localSeat) {
                return `<button class="button secondary" disabled>等待中</button>`;
            }
            const readyAction = buildActionFromSelection();
            if (game.pending.type === "choose-player-cards") {
                const confirmLabel = game.pending.effect === "freeze"
                    ? "确认冻结"
                    : game.pending.effect === "gain"
                        ? "确认获得"
                        : "确认弃置";
                return `
                    <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>${confirmLabel}</button>
                    <button class="button ghost" data-action="cancel-selection">清空选择</button>
                `;
            }
            const confirmLabel = game.pending.type === "discard"
                ? "确认弃牌"
                : game.pending.type === "rescue"
                    ? "打出桃"
                    : game.pending.type === "yiji"
                        ? "交出遗计"
                        : "打出响应";
            const passLabel = game.pending.type === "discard"
                ? "未选够"
                : game.pending.type === "yiji"
                    ? "全部保留"
                    : "放弃";
            return `
                <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>${confirmLabel}</button>
                <button class="button secondary" data-action="pass-pending">${passLabel}</button>
                <button class="button ghost" data-action="cancel-selection">清空选择</button>
            `;
        }
        if (game.turn.currentSeat !== localSeat) {
            return `<button class="button secondary" disabled>等待其他玩家</button>`;
        }
        const readyAction = buildActionFromSelection();
        return `
            <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>确认执行</button>
            <button class="button secondary" data-action="end-turn">结束回合</button>
            <button class="button ghost" data-action="cancel-selection">清空选择</button>
        `;
    }

    function selectUsageForCard(asCard) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return;
        }
        const cardId = state.ui.selectedCardIds[0];
        const card = game.players[localSeat].hand.find((item) => item.id === cardId);
        if (!card) {
            return;
        }
        const modes = getPlayableModesForCard(game, localSeat, card);
        if (!modes.includes(asCard)) {
            return;
        }
        const meta = CARD_META[asCard];
        state.ui.pendingUsage = {
            type: "card",
            cardId,
            asCard,
            needsTarget: cardNeedsTarget(asCard)
        };
        state.ui.selectedTargets = [];
        render();
    }

    function getSeatBattlefieldPosition(displayIndex, totalSeats) {
        const angle = (Math.PI / 2) + (displayIndex / totalSeats) * Math.PI * 2;
        return {
            left: 50 + Math.cos(angle) * 38,
            top: 50 + Math.sin(angle) * 32
        };
    }

    function getRecklessChargeSelectionState(game, localSeat) {
        const primarySeat = state.ui.selectedTargets[0];
        if (typeof primarySeat !== "number") {
            return { primarySeat: null, forcedTargets: [], requiredTargets: 1 };
        }
        const forcedTargets = getRecklessChargeForcedTargetSeats(game, localSeat, primarySeat);
        return {
            primarySeat,
            forcedTargets,
            requiredTargets: forcedTargets.length > 0 ? 2 : 1
        };
    }

    function renderTargetingVisual(game, displayPlayers) {
        const effect = state.ui.activeVisualEffect;
        if (!effect || effect.type !== "targeted-card" || typeof effect.sourceSeat !== "number" || !Array.isArray(effect.targetSeats) || effect.targetSeats.length === 0) {
            return "";
        }
        const sourceEntry = displayPlayers.find(({ player }) => player.seat === effect.sourceSeat);
        if (!sourceEntry) {
            return "";
        }
        const sourcePosition = getSeatBattlefieldPosition(sourceEntry.displayIndex, game.players.length);
        const targetEntries = effect.targetSeats
            .map((targetSeat) => displayPlayers.find(({ player }) => player.seat === targetSeat))
            .filter(Boolean);
        if (targetEntries.length === 0) {
            return "";
        }
        const meta = CARD_META[effect.cardName] || {};
        const lineHtml = targetEntries.map((entry) => {
            const position = getSeatBattlefieldPosition(entry.displayIndex, game.players.length);
            return `<line x1="${sourcePosition.left}" y1="${sourcePosition.top}" x2="${position.left}" y2="${position.top}" class="battle-visual-line"></line>`;
        }).join("");
        const sourceName = game.players[effect.sourceSeat] ? game.players[effect.sourceSeat].name : "未知角色";
        const targetText = targetEntries.map(({ player }) => player.name).join("、");
        return `
            <div class="battle-visual-card">${escapeHtml(meta.label || effect.cardName)}</div>
            <svg class="battle-visual-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                ${lineHtml}
            </svg>
            <div class="battle-visual-caption">${escapeHtml(`${sourceName} -> ${targetText}`)}</div>
        `;
    }

    function renderSeat(game, player, displayIndex, targetable) {
        const position = getSeatBattlefieldPosition(displayIndex, game.players.length);
        const isSelf = getLocalSeat(game) === player.seat;
        const isCurrent = game.turn && game.turn.currentSeat === player.seat && game.status === "playing";
        const isTargetable = targetable.includes(player.seat);
        const isSelectedTarget = state.ui.selectedTargets.includes(player.seat);
        const isInspected = state.ui.inspectedSeat === player.seat;
        const showIdentity = getGameBattleModeId(game) === "2v2" || player.revealedIdentity || isSelf || game.status === "finished";
        const seatClasses = ["seat", "inspectable", isSelf ? "self" : "", isCurrent ? "active" : "", isTargetable ? "targetable" : "", isSelectedTarget ? "selected-target" : "", isInspected ? "inspected" : "", !player.alive ? "dead" : ""].filter(Boolean).join(" ");
        const hpDots = Array.from({ length: player.maxHp }, (_, index) => `<span class="hp-dot ${index < Math.max(player.hp, 0) ? "filled" : ""}"></span>`).join("");
        const status = !player.alive ? "已阵亡" : game.pending && game.pending.seat === player.seat ? "等待响应" : isCurrent ? "当前行动" : "待机";
        const hsState = player.hearthstone || {};
        const shieldCount = Array.isArray(hsState.shields) ? hsState.shields.length : 0;
        const lowRoarText = typeof hsState.lowRoarTargetSeat === "number" && game.players[hsState.lowRoarTargetSeat]
            ? `低吼：${game.players[hsState.lowRoarTargetSeat].name}`
            : "";
        const toxicMistCount = Array.isArray(hsState.toxicMistSources)
            ? hsState.toxicMistSources.filter((seat) => game.players[seat] && game.players[seat].alive).length
            : 0;
        const toxicMistText = toxicMistCount > 0 ? `毒雾 ${toxicMistCount}` : "";
        const cardLimitText = typeof hsState.cardUseLimit === "number" ? `出牌上限 ${hsState.cardUseLimit}` : "";
        const fireEyeCount = Array.isArray(hsState.fireEyeCards) ? hsState.fireEyeCards.length : 0;
        const faithCount = Array.isArray(hsState.faithCards) ? hsState.faithCards.length : 0;
        const twinspellCount = Array.isArray(hsState.twinspellCards) ? hsState.twinspellCards.length : 0;
        const tessDiscardCount = Array.isArray(hsState.tessUsedDiscard) ? hsState.tessUsedDiscard.length : 0;
        const corruptText = player.turnFlags && player.turnFlags.yshaarjCorruptNumber ? `腐蚀 ${player.turnFlags.yshaarjCorruptNumber}` : "";
        const tessDiscardText = tessDiscardCount > 0 ? `藏牌 ${tessDiscardCount}` : "";
        const moonText = hsState.silasRescueReady
            ? "月之救援"
            : hsState.silasNextShaBuff
                ? "月之猎杀"
                : hsState.silasNextRepeat
                    ? "月之回响"
                    : "";
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.filter(Boolean) : [];
        const weaponCards = []
            .concat(player.equipment && player.equipment.weapon ? [player.equipment.weapon] : [])
            .concat(extraWeapons);
        const armorCard = player.equipment && player.equipment.armor ? player.equipment.armor : null;
        const handLimitAdjustText = hsState.handLimitAdjust < 0
            ? `手牌上限修正 ${hsState.handLimitAdjust}`
            : hsState.nextTurnHandLimitAdjust < 0
                ? `下回合手牌上限修正 ${hsState.nextTurnHandLimitAdjust}`
                : "";
        const weaponText = weaponCards.length > 0
            ? `武器：${weaponCards.map((card) => CARD_META[card.name] ? CARD_META[card.name].label : card.name).join(" / ")}`
            : "";
        const armorText = armorCard ? `防具：${CARD_META[armorCard.name] ? CARD_META[armorCard.name].label : armorCard.name}` : "";
        const bossStatusLines = typeof getHearthstoneBossSeatStatusLines === "function"
            ? getHearthstoneBossSeatStatusLines(game, player)
            : [];
        const attr = `data-action="inspect-seat" data-seat="${player.seat}" data-targetable="${isTargetable ? "1" : "0"}"`;
        return `
            <div class="${seatClasses}" style="left:${position.left}%;top:${position.top}%;" ${attr}>
                <div class="seat-head">
                    <div class="seat-title">
                        <div class="seat-name">${escapeHtml(player.name)}</div>
                        <div class="seat-general">${escapeHtml(player.generalName)}</div>
                    </div>
                    ${showIdentity ? `<span class="identity-badge">${IDENTITY_LABELS[player.identity]}</span>` : ""}
                </div>
                <div class="seat-stats">
                    <span>${player.kingdom}</span>
                    <span>手牌 ${player.hand.length}</span>
                    <span>${player.connected === false ? "离线" : "在线"}</span>
                </div>
                <div class="hp-row">${hpDots}</div>
                ${weaponText ? `<div class="status-line">${escapeHtml(weaponText)}</div>` : ""}
                ${armorText ? `<div class="status-line">${escapeHtml(armorText)}</div>` : ""}
                ${shieldCount > 0 ? `<div class="status-line">护盾 ${shieldCount}</div>` : ""}
                ${fireEyeCount > 0 ? `<div class="status-line">火眼 ${fireEyeCount}</div>` : ""}
                ${faithCount > 0 ? `<div class="status-line">信仰 ${faithCount}</div>` : ""}
                ${twinspellCount > 0 ? `<div class="status-line">双生法术 ${twinspellCount}</div>` : ""}
                ${tessDiscardText ? `<div class="status-line">${escapeHtml(tessDiscardText)}</div>` : ""}
                ${lowRoarText ? `<div class="status-line">${escapeHtml(lowRoarText)}</div>` : ""}
                ${toxicMistText ? `<div class="status-line">${escapeHtml(toxicMistText)}</div>` : ""}
                ${cardLimitText ? `<div class="status-line">${escapeHtml(cardLimitText)}</div>` : ""}
                ${handLimitAdjustText ? `<div class="status-line">${escapeHtml(handLimitAdjustText)}</div>` : ""}
                ${corruptText ? `<div class="status-line">${escapeHtml(corruptText)}</div>` : ""}
                ${moonText ? `<div class="status-line">${escapeHtml(moonText)}</div>` : ""}
                ${bossStatusLines.map((text) => `<div class="status-line">${escapeHtml(text)}</div>`).join("")}
                <div class="status-line">${status}</div>
            </div>
        `;
    }

    function renderHandCard(card, selected, frozen = false) {
        const meta = CARD_META[card.name];
        const typeText = meta.type === "basic" ? "基本牌" : meta.type === "trick" ? "锦囊牌" : "装备牌";
        const classes = ["card", cardColor(card), selected ? "selected" : "", frozen ? "disabled" : ""].filter(Boolean).join(" ");
        return `
            <button class="${classes}" data-action="toggle-card" data-card-id="${card.id}" ${frozen ? "disabled" : ""}>
                <div class="card-suit">
                    <span>${SUIT_ICONS[card.suit]} ${card.number}</span>
                    <span>${card.color === "red" ? "红" : "黑"}</span>
                </div>
                <div class="card-name">${meta.label}</div>
                <div class="card-type">${typeText}</div>
                <div class="card-text">${frozen ? "本回合被冻结，暂时不能使用或打出。" : meta.description}</div>
            </button>
        `;
    }

    function getPendingChoiceEntryLabel(entry) {
        if (!entry) {
            return "未选择目标牌";
        }
        if (entry.hidden) {
            return "【背面手牌】";
        }
        const meta = entry.card && CARD_META[entry.card.name] ? CARD_META[entry.card.name] : null;
        const prefix = entry.zone === "weapon"
            ? "武器·"
            : entry.zone === "armor"
                ? "防具·"
                : entry.zone === "mount"
                    ? "坐骑·"
                    : "";
        return `【${prefix}${meta ? meta.label : entry.card.name}】`;
    }

    function getAutoPlayPendingUsageText(pending) {
        if (!pending) {
            return "尚未确定用途";
        }
        const meta = CARD_META[pending.cardName];
        const label = meta ? meta.label : pending.cardName;
        const modeText = pending.playMode === "vargoth-recast"
            ? "重新释放"
            : pending.playMode === "repeat-card"
                ? "重复释放"
                : "立即释放";
        return pending.sourceText ? `${modeText}：${label}（${pending.sourceText}）` : `${modeText}：${label}`;
    }

    function getLocalPrompt(game, localSeat) {
        if (!game || localSeat === null) {
            return "请先开始一局游戏。";
        }
        if (game.status === "finished") {
            return `牌局结束，胜利方：${game.winner}。`;
        }
        if (game.pending) {
            if (game.pending.seat === localSeat) {
                if (game.pending.type === "auto-play-target") {
                    const meta = CARD_META[game.pending.cardName];
                    const label = meta ? meta.label : game.pending.cardName;
                    return game.pending.sourceText
                        ? `请选择【${label}】的目标（${game.pending.sourceText}）。`
                        : `请选择【${label}】的目标。`;
                }
                if (game.pending.type === "choose-player-cards") {
                    const choiceContext = getPendingChoiceContext(game, localSeat);
                    const ownerText = choiceContext
                        ? (choiceContext.owner.seat === localSeat ? "你自己" : choiceContext.owner.name)
                        : "目标角色";
                    if (game.pending.effect === "freeze") {
                        return `请选择 ${ownerText} 的 ${game.pending.required} 张手牌进行冻结。`;
                    }
                    if (game.pending.effect === "gain") {
                        return `请选择 ${ownerText} 的 ${game.pending.required} 张牌获得。`;
                    }
                    return `请选择 ${ownerText} 的 ${game.pending.required} 张牌弃置。`;
                }
                if (game.pending.type === "discard") {
                    return `你需要弃置 ${game.pending.count} 张手牌。`;
                }
                if (game.pending.type === "rescue") {
                    return `请决定是否对 ${game.players[game.pending.targetSeat].name} 使用【桃】。`;
                }
                if (game.pending.type === "yiji") {
                    return "请先选择要交出的遗计牌，再选择目标。";
                }
                if (game.pending.type === "counterspell-response") {
                    return `【${CARD_META[game.pending.cardName].label}】即将对你生效，是否打出【法术反制】？`;
                }
                if (game.pending.type === "lokara-response") {
                    return "你需要对自己打出 1 张【杀】，否则会受到【无坚不摧】造成的 1 点强制伤害。";
                }
                return `请打出 ${game.pending.required} 张【${CARD_META[game.pending.responseCard].label}】。`;
            }
            if (game.pending.type === "auto-play-target") {
                return `等待 ${game.players[game.pending.seat].name} 为自动释放选择目标。`;
            }
            if (game.pending.type === "choose-player-cards") {
                return `等待 ${game.players[game.pending.seat].name} 选择目标牌。`;
            }
            if (game.pending.type === "lokara-response") {
                return `等待 ${game.players[game.pending.seat].name} 对自己打出【杀】。`;
            }
            return `等待 ${game.players[game.pending.seat].name} 响应。`;
        }
        if (game.turn.currentSeat !== localSeat) {
            return `等待 ${game.players[game.turn.currentSeat].name} 出牌。`;
        }
        return "轮到你出牌了。先点手牌，再选择用法和目标。";
    }

    function renderUsageOptions(game, localSeat) {
        if (!game || localSeat === null) {
            return `<div class="tiny-note">暂无可操作项。</div>`;
        }
        const player = game.players[localSeat];
        if (!player.alive) {
            return `<div class="tiny-note">你已阵亡，当前无法操作。</div>`;
        }
        if (game.status !== "playing") {
            return `<div class="tiny-note">本局已结束。</div>`;
        }
        if (game.pending) {
            if (game.pending.seat !== localSeat) {
                return `<div class="tiny-note">等待其他玩家响应中。</div>`;
            }
            if (game.pending.type === "auto-play-target") {
                const meta = CARD_META[game.pending.cardName];
                const label = meta ? meta.label : game.pending.cardName;
                return `<div class="usage-chip active">请选择 ${game.pending.requiredTargets} 名角色，结算【${label}】</div>`;
            }
            if (game.pending.type === "choose-player-cards") {
                const choiceAction = getChoosePlayerCardsActionText(game.pending);
                const choiceCardText = game.pending.effect === "freeze" ? "手牌" : "目标牌";
                return `<div class="usage-chip active">请选择 ${game.pending.required} 张${choiceCardText}进行${choiceAction}</div>`;
            }
            if (game.pending.type === "discard") {
                return `<div class="usage-chip active">请选择 ${game.pending.count} 张手牌弃置</div>`;
            }
            if (game.pending.type === "rescue") {
                return `<div class="usage-chip active">请选择一张【桃】进行救援</div>`;
            }
            if (game.pending.type === "yiji") {
                return `<div class="usage-chip active">请选择 1-${game.pending.cardIds.length} 张遗计牌并选择一名其他角色</div>`;
            }
            if (game.pending.type === "lokara-response") {
                return `<div class="usage-chip active">请选择 1 张【杀】对自己响应【无坚不摧】</div>`;
            }
            return `<div class="usage-chip active">请选择 ${game.pending.required} 张【${CARD_META[game.pending.responseCard].label}】</div>`;
        }
        if (game.turn.currentSeat !== localSeat) {
            return `<div class="tiny-note">当前不是你的出牌阶段。</div>`;
        }
        const usage = state.ui.pendingUsage;
        if (usage && usage.type === "skill") {
            const rule = getSkillRule(game, localSeat, usage.skillId);
            const parts = [`${getSkillMetaEntry(getGameFormatId(game), usage.skillId).name} 已选中`];
            if (isSameSkill(usage.skillId, HEARTHSTONE_SKILL_IDS.midaLight)) {
                parts.push("先选回复目标，再选摸牌目标");
            } else if (isSameSkill(usage.skillId, HEARTHSTONE_SKILL_IDS.lanathelSiphon)) {
                parts.push("先选高体力目标，再选低体力目标");
            }
            const { minTargets, maxTargets } = getRuleTargetRange(rule);
            if (rule.maxCards > 0) {
                parts.push(`选牌 ${state.ui.selectedCardIds.length}/${rule.maxCards}`);
            }
            if (maxTargets > 0) {
                parts.push(minTargets === maxTargets
                    ? `目标 ${state.ui.selectedTargets.length}/${maxTargets}`
                    : `目标 ${state.ui.selectedTargets.length}/${minTargets}-${maxTargets}`);
            }
            return `<div class="usage-chip active">${parts.join(" · ")}</div>`;
        }
        if (state.ui.selectedCardIds.length !== 1) {
            return `<div class="tiny-note">选中一张手牌后，这里会显示它的可用方式。</div>`;
        }
        const cardId = state.ui.selectedCardIds[0];
        const card = player.hand.find((item) => item.id === cardId);
        if (!card) {
            return `<div class="tiny-note">未找到该手牌。</div>`;
        }
        const modes = getPlayableModesForCard(game, localSeat, card);
        if (modes.length === 0) {
            return `<div class="tiny-note">这张牌当前没有可用方式。</div>`;
        }
        return modes.map((mode) => `
            <button class="usage-chip ${state.ui.pendingUsage && state.ui.pendingUsage.asCard === mode ? "active" : ""}" data-action="select-usage" data-as-card="${mode}">
                ${mode === card.name ? `使用【${CARD_META[mode].label}】` : `将【${CARD_META[card.name].label}】当【${CARD_META[mode].label}】使用`}
            </button>
        `).join("");
    }

    function renderActionButtons(game, localSeat) {
        if (!game || localSeat === null) {
            return `<button class="button secondary" disabled>暂无操作</button>`;
        }
        if (game.status === "finished") {
            return game.mode === "single"
                ? `<button class="button" data-action="exit-local">返回首页</button>`
                : `<button class="button secondary" data-action="leave-room">离开房间</button>`;
        }
        if (game.pending) {
            if (game.pending.seat !== localSeat) {
                return `<button class="button secondary" disabled>等待中</button>`;
            }
            const readyAction = buildActionFromSelection();
            if (game.pending.type === "auto-play-target") {
                return `
                    <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>确认目标</button>
                    <button class="button ghost" data-action="cancel-selection">清空选择</button>
                `;
            }
            if (game.pending.type === "choose-player-cards") {
                const confirmLabel = game.pending.effect === "freeze"
                    ? "确认冻结"
                    : game.pending.effect === "gain"
                        ? "确认获得"
                        : "确认弃置";
                return `
                    <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>${confirmLabel}</button>
                    <button class="button ghost" data-action="cancel-selection">清空选择</button>
                `;
            }
            const confirmLabel = game.pending.type === "discard"
                ? "确认弃牌"
                : game.pending.type === "rescue"
                    ? "打出桃"
                    : game.pending.type === "yiji"
                        ? "交出遗计"
                        : "打出响应";
            const passLabel = game.pending.type === "discard"
                ? "未选够"
                : game.pending.type === "yiji"
                    ? "全部保留"
                    : "放弃";
            return `
                <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>${confirmLabel}</button>
                <button class="button secondary" data-action="pass-pending">${passLabel}</button>
                <button class="button ghost" data-action="cancel-selection">清空选择</button>
            `;
        }
        if (game.turn.currentSeat !== localSeat) {
            return `<button class="button secondary" disabled>等待其他玩家</button>`;
        }
        const readyAction = buildActionFromSelection();
        return `
            <button class="button" data-action="confirm-selection" ${readyAction ? "" : "disabled"}>确认执行</button>
            <button class="button secondary" data-action="end-turn">结束回合</button>
            <button class="button ghost" data-action="cancel-selection">清空选择</button>
        `;
    }

    function renderGame() {
        const game = getCurrentGame();
        if (!game) {
            return `
                <section class="screen">
                    <section class="panel">
                        <h3>当前没有正在进行中的牌局</h3>
                        <p>请先开始单人游戏，或进入多人房间后再开始对局。</p>
                    </section>
                </section>
            `;
        }
        const localSeat = getLocalSeat(game);
        const localPlayer = typeof localSeat === "number" ? game.players[localSeat] : null;
        const prompt = getLocalPrompt(game, localSeat);
        const displayPlayers = game.players
            .map((player) => ({
                player,
                displayIndex: localSeat === null ? player.seat : (player.seat - localSeat + game.players.length) % game.players.length
            }))
            .sort((a, b) => a.displayIndex - b.displayIndex);
        const targetable = getTargetableSeats(game, localSeat);
        const formatLabel = getFormatConfig(getGameFormatId(game)).label;
        const battleModeLabel = getBattleModeLabel(getGameBattleModeId(game));
        const pendingChoice = getPendingChoiceContext(game, localSeat);
        const inspectedSeat = getInspectedSeat(game, localSeat);
        const inspectedPlayer = typeof inspectedSeat === "number" ? game.players[inspectedSeat] : null;
        const inspectedIdentityText = inspectedPlayer
            ? ((getGameBattleModeId(game) === "2v2" || inspectedPlayer.revealedIdentity || inspectedSeat === localSeat || game.status === "finished")
                ? IDENTITY_LABELS[inspectedPlayer.identity]
                : "身份未明")
            : "";
        const choiceOwnerText = pendingChoice
            ? pendingChoice.owner.seat === localSeat
                ? "你的"
                : `${escapeHtml(pendingChoice.owner.name)} 的`
            : "";
        const choiceActionText = pendingChoice ? getChoosePlayerCardsActionText(pendingChoice.pending) : "";
        return `
            <section class="screen">
                <div class="game-layout">
                    <div>
                        <section class="battlefield">
                            ${displayPlayers.map(({ player, displayIndex }) => renderSeat(game, player, displayIndex, targetable)).join("")}
                            ${renderTargetingVisual(game, displayPlayers)}
                            ${renderBattleOverview(game, formatLabel, battleModeLabel)}
                            <div class="center-console">
                                <div class="center-head">
                                    <h3>战场提示</h3>
                                </div>
                                ${game.status === "finished" ? `<div class="winner-banner">胜利方：${escapeHtml(game.winner)}</div>` : ""}
                                <div class="tiny-note">点击角色可查看其技能、装备和坐骑；若正在选目标，也会同步完成目标选择。</div>
                            </div>
                        </section>
                        <section class="hand-area">
                            <div class="hand-header">
                                <h3 style="margin:0;color:var(--gold-soft);">你的手牌</h3>
                                <div class="tiny-note">${localPlayer ? `${escapeHtml(localPlayer.name)} · ${localPlayer.generalName} · ${IDENTITY_LABELS[localPlayer.identity]}` : "观战中"}</div>
                            </div>
                            <div class="hand-strip">
                                ${localPlayer ? localPlayer.hand.map((card) => renderHandCard(card, state.ui.selectedCardIds.includes(card.id), isFrozenCard(game, localSeat, card.id))).join("") : `<div class="tiny-note">当前没有可见手牌。</div>`}
                            </div>
                        </section>
                        ${pendingChoice ? `
                            <section class="hand-area">
                                <div class="hand-header">
                                    <h3 style="margin:0;color:var(--gold-soft);">待选目标牌</h3>
                                    <div class="tiny-note">从 ${choiceOwnerText}牌中选择 ${pendingChoice.pending.required} 张进行${choiceActionText}</div>
                                </div>
                                <div class="hand-strip">
                                    ${pendingChoice.cards.map((entry) => renderHandCard(entry.card, state.ui.selectedCardIds.includes(entry.id), false, { hidden: entry.hidden, zone: entry.zone })).join("")}
                                </div>
                            </section>
                        ` : ""}
                    </div>
                    <aside class="action-panel">
                        <section class="subpanel">
                            <h3>当前提示</h3>
                            <div class="prompt-text">${escapeHtml(prompt)}</div>
                        </section>
                        <section class="subpanel">
                            <h3>角色详情</h3>
                            ${inspectedPlayer ? `
                                <div class="detail-hero">
                                    <div class="detail-name">${escapeHtml(inspectedPlayer.name)}</div>
                                    <div class="detail-meta">${escapeHtml(`${inspectedPlayer.generalName} · ${inspectedIdentityText}`)}</div>
                                </div>
                            ` : `<div class="tiny-note">请选择一名角色查看详情。</div>`}
                            <div class="loadout-panel">${renderSkillButtons(game, localSeat, inspectedSeat)}</div>
                        </section>
                        <section class="subpanel">
                            <h3>出牌方式</h3>
                            <div class="usage-list">${renderUsageOptions(game, localSeat)}</div>
                        </section>
                        <section class="subpanel">
                            <h3>选择信息</h3>
                            ${renderSelectionSummary(game, localSeat)}
                        </section>
                        <section class="subpanel">
                            <h3>操作</h3>
                            <div class="button-row">${renderActionButtons(game, localSeat)}</div>
                        </section>
                        <section class="subpanel log-panel">
                            <h3>结算记录</h3>
                            <div class="log-list">${game.log.map((entry) => `<div class="log-item">${escapeHtml(entry.text)}</div>`).join("")}</div>
                        </section>
                    </aside>
                </div>
            </section>
        `;
    }

    function renderSelectionSummary(game, localSeat) {
        const pendingChoice = getPendingChoiceContext(game, localSeat);
        const pending = game && game.pending && game.pending.seat === localSeat ? game.pending : null;
        if (pending && pending.type === "auto-play-target") {
            const meta = CARD_META[pending.cardName];
            const cardLabel = meta ? meta.label : pending.cardName;
            const targetText = state.ui.selectedTargets.length > 0
                ? state.ui.selectedTargets.map((seat) => game.players[seat].name).join("、")
                : "未选择目标";
            return `
                <div class="selection-summary">
                    <div class="summary-box"><strong>自动牌：</strong>${escapeHtml(`【${cardLabel}】`)}</div>
                    <div class="summary-box"><strong>目标：</strong>${escapeHtml(targetText)}</div>
                    <div class="summary-box"><strong>用途：</strong>${escapeHtml(getAutoPlayPendingUsageText(pending))}</div>
                </div>
            `;
        }
        const selectedPool = pendingChoice
            ? pendingChoice.cards
            : (typeof localSeat === "number" ? game.players[localSeat].hand : []);
        const selectedCards = selectedPool.filter((item) => state.ui.selectedCardIds.includes(item.id));
        const selectedLabel = pendingChoice ? "目标牌" : "手牌";
        const selectedCardText = selectedCards.length > 0
            ? selectedCards.map((item) => pendingChoice
                ? getPendingChoiceEntryLabel(item)
                : `【${CARD_META[item.name] ? CARD_META[item.name].label : item.name}】`).join("、")
            : `未选择${selectedLabel}`;
        const targetLabel = pendingChoice ? "牌主" : "目标";
        const targetText = pendingChoice
            ? (pendingChoice.owner.seat === localSeat ? "你自己" : pendingChoice.owner.name)
            : (state.ui.selectedTargets.length > 0 ? state.ui.selectedTargets.map((seat) => game.players[seat].name).join("、") : "未选择目标");
        const usage = pendingChoice
            ? `当前操作：${getChoosePlayerCardsActionText(pendingChoice.pending)}`
            : (state.ui.pendingUsage
                ? state.ui.pendingUsage.type === "card"
                    ? `即将使用：${CARD_META[state.ui.pendingUsage.asCard].label}`
                    : `技能：${getSkillMetaEntry(getGameFormatId(game), state.ui.pendingUsage.skillId).name}`
                : "尚未确定用途");
        if (state.ui.pendingUsage
            && state.ui.pendingUsage.type === "card"
            && state.ui.pendingUsage.asCard === "hs_reckless_charge") {
            const recklessState = getRecklessChargeSelectionState(game, localSeat);
            const commandTargetText = state.ui.selectedTargets[0] !== undefined ? game.players[state.ui.selectedTargets[0]].name : "未选择被命令角色";
            const forcedTargetText = state.ui.selectedTargets[1] !== undefined
                ? game.players[state.ui.selectedTargets[1]].name
                : recklessState.primarySeat !== null && recklessState.forcedTargets.length === 0
                    ? "无合法【杀】目标（将直接受伤）"
                    : "未选择【杀】目标";
            return `
                <div class="selection-summary">
                    <div class="summary-box"><strong>${selectedLabel}：</strong>${escapeHtml(selectedCardText)}</div>
                    <div class="summary-box"><strong>被命令角色：</strong>${escapeHtml(commandTargetText)}</div>
                    <div class="summary-box"><strong>【杀】目标：</strong>${escapeHtml(forcedTargetText)}</div>
                    <div class="summary-box"><strong>用途：</strong>${escapeHtml("即将使用：横冲直撞（先选角色，再选其【杀】目标）")}</div>
                </div>
            `;
        }
        return `
            <div class="selection-summary">
                <div class="summary-box"><strong>${selectedLabel}：</strong>${escapeHtml(selectedCardText)}</div>
                <div class="summary-box"><strong>${targetLabel}：</strong>${escapeHtml(targetText)}</div>
                <div class="summary-box"><strong>用途：</strong>${escapeHtml(usage)}</div>
            </div>
        `;
    }

    function toggleCardSelection(cardId) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return;
        }
        const pendingChoice = getPendingChoiceContext(game, localSeat);
        if (pendingChoice) {
            if (!pendingChoice.cards.some((entry) => entry.id === cardId)) {
                return;
            }
            const limit = getPendingSelectionLimit(game, localSeat);
            if (state.ui.selectedCardIds.includes(cardId)) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.filter((id) => id !== cardId);
            } else if (state.ui.selectedCardIds.length < limit) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.concat(cardId);
            } else {
                state.ui.selectedCardIds = state.ui.selectedCardIds.slice(1).concat(cardId);
            }
            state.ui.pendingUsage = null;
            state.ui.selectedTargets = [];
            render();
            return;
        }
        const hand = game.players[localSeat].hand;
        if (!hand.some((card) => card.id === cardId)) {
            return;
        }
        if (isFrozenCard(game, localSeat, cardId)) {
            return;
        }
        if (game.pending && game.pending.seat === localSeat) {
            if (game.pending.type === "auto-play-target") {
                return;
            }
            if (game.pending.type === "yiji" && !game.pending.cardIds.includes(cardId)) {
                return;
            }
            const limit = getPendingSelectionLimit(game, localSeat);
            if (state.ui.selectedCardIds.includes(cardId)) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.filter((id) => id !== cardId);
            } else if (state.ui.selectedCardIds.length < limit) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.concat(cardId);
            } else {
                state.ui.selectedCardIds = state.ui.selectedCardIds.slice(1).concat(cardId);
            }
            if (game.pending.type !== "yiji") {
                state.ui.selectedTargets = [];
            }
            render();
            return;
        }
        const usage = state.ui.pendingUsage;
        if (usage && usage.type === "skill") {
            const rule = getSkillRule(game, localSeat, usage.skillId);
            if (state.ui.selectedCardIds.includes(cardId)) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.filter((id) => id !== cardId);
            } else if (state.ui.selectedCardIds.length < rule.maxCards) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.concat(cardId);
            }
            render();
            return;
        }
        state.ui.selectedCardIds = state.ui.selectedCardIds.includes(cardId) ? [] : [cardId];
        state.ui.pendingUsage = null;
        state.ui.selectedTargets = [];
        render();
    }

    function getTargetableSeats(game, localSeat) {
        if (!game || localSeat === null) {
            return [];
        }
        if (game.pending && game.pending.seat === localSeat && game.pending.type === "auto-play-target") {
            return (game.pending.validTargets || []).slice();
        }
        if (game.pending && game.pending.seat === localSeat && game.pending.type === "choose-player-cards") {
            return [];
        }
        if (game.pending && game.pending.seat === localSeat && game.pending.type === "yiji") {
            if (state.ui.selectedCardIds.length === 0) {
                return [];
            }
            return game.players.filter((player) => player.alive && player.seat !== localSeat).map((player) => player.seat);
        }
        const usage = state.ui.pendingUsage;
        if (!usage) {
            return [];
        }
        if (usage.type === "card") {
            if (usage.asCard === "hs_reckless_charge") {
                if (state.ui.selectedTargets.length === 0) {
                    return getValidTargetSeats(game, localSeat, usage.asCard);
                }
                return getRecklessChargeForcedTargetSeats(game, localSeat, state.ui.selectedTargets[0]);
            }
            return usage.needsTarget ? getValidTargetSeats(game, localSeat, usage.asCard) : [];
        }
        return getSkillRule(game, localSeat, usage.skillId).validTargets;
    }

    function buildActionFromSelection() {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return null;
        }
        if (game.pending && game.pending.seat === localSeat) {
            if (game.pending.type === "auto-play-target") {
                return state.ui.selectedTargets.length === game.pending.requiredTargets
                    ? { type: "chooseTargets", targetSeats: state.ui.selectedTargets.slice() }
                    : null;
            }
            if (game.pending.type === "choose-player-cards") {
                return state.ui.selectedCardIds.length === game.pending.required
                    ? { type: "chooseCards", cardIds: state.ui.selectedCardIds.slice() }
                    : null;
            }
            if (game.pending.type === "discard") {
                return state.ui.selectedCardIds.length === game.pending.count ? { type: "discard", cardIds: state.ui.selectedCardIds.slice() } : null;
            }
            if (game.pending.type === "rescue") {
                return state.ui.selectedCardIds.length === 1 ? { type: "rescue", cardId: state.ui.selectedCardIds[0] } : null;
            }
            if (game.pending.type === "yiji") {
                return state.ui.selectedCardIds.length >= 1 && state.ui.selectedTargets.length === 1
                    ? { type: "yiji", cardIds: state.ui.selectedCardIds.slice(), targetSeat: state.ui.selectedTargets[0] }
                    : null;
            }
            return state.ui.selectedCardIds.length === game.pending.required ? { type: "respond", cardIds: state.ui.selectedCardIds.slice() } : null;
        }
        const usage = state.ui.pendingUsage;
        if (!usage) {
            return null;
        }
        if (usage.type === "card") {
            const requiredTargetCount = usage.asCard === "hs_reckless_charge"
                ? getRecklessChargeSelectionState(game, localSeat).requiredTargets
                : 1;
            if (usage.needsTarget && state.ui.selectedTargets.length !== requiredTargetCount) {
                return null;
            }
            return { type: "playCard", cardId: usage.cardId, asCard: usage.asCard, targetSeats: usage.needsTarget ? state.ui.selectedTargets.slice() : [] };
        }
        const rule = getSkillRule(game, localSeat, usage.skillId);
        const { minTargets, maxTargets } = getRuleTargetRange(rule);
        if (state.ui.selectedCardIds.length < rule.minCards || state.ui.selectedCardIds.length > rule.maxCards) {
            return null;
        }
        if (state.ui.selectedTargets.length < minTargets || state.ui.selectedTargets.length > maxTargets) {
            return null;
        }
        const action = { type: "activateSkill", skillId: usage.skillId };
        if (rule.maxCards > 0) {
            action.cardIds = state.ui.selectedCardIds.slice();
        }
        if (maxTargets === 1 && state.ui.selectedTargets.length === 1) {
            action.targetSeat = state.ui.selectedTargets[0];
        } else if (state.ui.selectedTargets.length > 0) {
            action.targetSeats = state.ui.selectedTargets.slice();
        }
        return action;
    }

    function toggleTarget(seat) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return false;
        }
        if (game.pending && game.pending.seat === localSeat && game.pending.type === "auto-play-target") {
            const validTargets = getTargetableSeats(game, localSeat);
            if (!validTargets.includes(seat)) {
                return false;
            }
            const maxTargets = game.pending.requiredTargets || 1;
            if (maxTargets > 1) {
                if (state.ui.selectedTargets.includes(seat)) {
                    state.ui.selectedTargets = state.ui.selectedTargets.filter((item) => item !== seat);
                } else if (state.ui.selectedTargets.length < maxTargets) {
                    state.ui.selectedTargets = state.ui.selectedTargets.concat(seat);
                } else {
                    state.ui.selectedTargets = state.ui.selectedTargets.slice(1).concat(seat);
                }
            } else {
                state.ui.selectedTargets = state.ui.selectedTargets.includes(seat) ? [] : [seat];
            }
            render();
            return true;
        }
        const usage = state.ui.pendingUsage;
        if (usage && usage.type === "card" && usage.asCard === "hs_reckless_charge") {
            const primaryTargets = getValidTargetSeats(game, localSeat, usage.asCard);
            if (state.ui.selectedTargets.length === 0) {
                if (!primaryTargets.includes(seat)) {
                    return false;
                }
                state.ui.selectedTargets = [seat];
                render();
                return true;
            }
            const primarySeat = state.ui.selectedTargets[0];
            const forcedTargets = getRecklessChargeForcedTargetSeats(game, localSeat, primarySeat);
            if (forcedTargets.includes(seat)) {
                state.ui.selectedTargets = state.ui.selectedTargets[1] === seat ? [primarySeat] : [primarySeat, seat];
                render();
                return true;
            }
            if (primaryTargets.includes(seat)) {
                state.ui.selectedTargets = [seat];
                render();
                return true;
            }
            return false;
        }
        if (!getTargetableSeats(game, localSeat).includes(seat)) {
            return false;
        }
        if (usage && usage.type === "skill") {
            const rule = getSkillRule(game, localSeat, usage.skillId);
            const { maxTargets } = getRuleTargetRange(rule);
            if (maxTargets > 1) {
                if (state.ui.selectedTargets.includes(seat)) {
                    state.ui.selectedTargets = state.ui.selectedTargets.filter((item) => item !== seat);
                } else if (state.ui.selectedTargets.length < maxTargets) {
                    state.ui.selectedTargets = state.ui.selectedTargets.concat(seat);
                } else {
                    state.ui.selectedTargets = state.ui.selectedTargets.slice(1).concat(seat);
                }
                render();
                return true;
            }
        }
        state.ui.selectedTargets = state.ui.selectedTargets.includes(seat) ? [] : [seat];
        render();
        return true;
    }

    function renderHandCard(card, selected, frozen = false, options = {}) {
        const meta = CARD_META[card.name];
        const hidden = Boolean(options.hidden);
        if (hidden) {
            const classes = ["card", "card-back", selected ? "selected" : ""].filter(Boolean).join(" ");
            return `
                <button class="${classes}" data-action="toggle-card" data-card-id="${card.id}">
                    <div class="card-suit">
                        <span>未知</span>
                        <span>手牌</span>
                    </div>
                    <div class="card-name">手牌背面</div>
                    <div class="card-type">内容隐藏</div>
                    <div class="card-text">这是对手的手牌，当前只展示背面。选中后会按效果结算。</div>
                </button>
            `;
        }
        const typeText = meta.type === "basic" ? "基本牌" : meta.type === "trick" ? "锦囊牌" : "装备牌";
        const classes = ["card", cardColor(card), selected ? "selected" : "", frozen ? "disabled" : ""].filter(Boolean).join(" ");
        return `
            <button class="${classes}" data-action="toggle-card" data-card-id="${card.id}" ${frozen ? "disabled" : ""}>
                <div class="card-suit">
                    <span>${SUIT_ICONS[card.suit]} ${card.number}</span>
                    <span>${card.color === "red" ? "红" : "黑"}</span>
                </div>
                <div class="card-name">${meta.label}</div>
                <div class="card-type">${typeText}</div>
                <div class="card-text">${frozen ? "本回合被冻结，暂时不能使用或打出。" : meta.description}</div>
            </button>
        `;
    }
