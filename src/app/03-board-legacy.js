    function renderSeat(game, player, displayIndex, targetable) {
        const angle = (Math.PI / 2) + (displayIndex / game.players.length) * Math.PI * 2;
        const left = 50 + Math.cos(angle) * 38;
        const top = 50 + Math.sin(angle) * 32;
        const isSelf = getLocalSeat(game) === player.seat;
        const isCurrent = game.turn && game.turn.currentSeat === player.seat && game.status === "playing";
        const isTargetable = targetable.includes(player.seat);
        const isSelectedTarget = state.ui.selectedTargets.includes(player.seat);
        const showIdentity = player.revealedIdentity || isSelf || game.status === "finished";
        const seatClasses = ["seat", isSelf ? "self" : "", isCurrent ? "active" : "", isTargetable ? "targetable" : "", isSelectedTarget ? "selected-target" : "", !player.alive ? "dead" : ""].filter(Boolean).join(" ");
        const hpDots = Array.from({ length: player.maxHp }, (_, index) => `<span class="hp-dot ${index < Math.max(player.hp, 0) ? "filled" : ""}"></span>`).join("");
        const status = !player.alive ? "已阵亡" : game.pending && game.pending.seat === player.seat ? "等待响应" : isCurrent ? "行动中" : "待机";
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
            ? "月影救援"
            : hsState.silasNextShaBuff
                ? "月影杀"
                : hsState.silasNextRepeat
                    ? "月影复读"
                    : "";
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.filter(Boolean) : [];
        const weaponCards = []
            .concat(player.equipment && player.equipment.weapon ? [player.equipment.weapon] : [])
            .concat(extraWeapons);
        const armorCard = player.equipment && player.equipment.armor ? player.equipment.armor : null;
        const handLimitAdjustText = hsState.handLimitAdjust < 0
            ? `手牌上限 ${hsState.handLimitAdjust}`
            : hsState.nextTurnHandLimitAdjust < 0
                ? `下回合手牌上限 ${hsState.nextTurnHandLimitAdjust}`
                : "";
        const weaponText = weaponCards.length > 0
            ? `武器 ${weaponCards.map((card) => CARD_META[card.name] ? CARD_META[card.name].label : card.name).join(" / ")}`
            : "";
        const armorText = armorCard ? `防具 ${CARD_META[armorCard.name] ? CARD_META[armorCard.name].label : armorCard.name}` : "";
        const bossStatusLines = typeof getHearthstoneBossSeatStatusLines === "function"
            ? getHearthstoneBossSeatStatusLines(game, player)
            : [];
        const attr = isTargetable ? `data-action="pick-target" data-seat="${player.seat}"` : "";
        return `
            <div class="${seatClasses}" style="left:${left}%;top:${top}%;" ${attr}>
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
                ${faithCount > 0 ? `<div class="status-line">信徒 ${faithCount}</div>` : ""}
                ${twinspellCount > 0 ? `<div class="status-line">双生 ${twinspellCount}</div>` : ""}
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

    function renderLobby() {
        const room = state.room;
        if (!room) {
            return `
                <section class="screen">
                    <section class="panel">
                        <h3>正在连接房间...</h3>
                        <p>请稍候，正在读取房间数据。</p>
                    </section>
                </section>
            `;
        }
        const format = getFormatConfig(getRoomFormatId(room));
        const battleModeLabel = getBattleModeLabel(getRoomBattleModeId(room));
        const orderedPlayers = getOrderedRoomPlayers(room);
        const rows = [];
        for (let i = 0; i < room.capacity; i += 1) {
            const player = orderedPlayers.find((item) => item.seat === i);
            if (player) {
                rows.push(`
                    <div class="player-row">
                        <div class="avatar-medal">${i + 1}</div>
                        <div>
                            <div class="player-name">${escapeHtml(player.name)}</div>
                            <div class="player-meta">
                                <span class="room-chip">${player.uid === room.hostUid ? "房主" : "房客"}</span>
                                <span class="room-chip">${player.connected === false ? "离线" : "在线"}</span>
                            </div>
                        </div>
                        <div class="muted">${player.uid === state.profile.uid ? "你" : ""}</div>
                    </div>
                `);
            } else {
                rows.push(`
                    <div class="player-row waiting">
                        <div class="avatar-medal">${i + 1}</div>
                        <div>
                            <div class="player-name">等待玩家加入</div>
                            <div class="player-meta"><span class="room-chip">空位</span></div>
                        </div>
                        <div class="muted">-</div>
                    </div>
                `);
            }
        }
        const full = orderedPlayers.length === room.capacity;
        const localSelection = room.selection ? room.selection[state.profile.uid] : null;
        const side = room.status === "selecting"
            ? `
                <div class="panel">
                    <h3>选将阶段</h3>
                    <p>所有玩家选将完成后，牌局会自动开始。</p>
                    ${
                        localSelection && !localSelection.chosen
                            ? `<div class="draft-grid">${localSelection.candidates.map((generalId) => renderGeneralCard(generalId, true)).join("")}</div>`
                            : `<p>${localSelection && localSelection.chosen ? `你已选择：${escapeHtml(getGeneral(localSelection.chosen).name)}` : "等待武将分配..."}</p>`
                    }
                </div>
            `
            : `
                <div class="panel">
                    <h3>大厅控制</h3>
                    <p>房间号：<strong>${escapeHtml(room.code)}</strong></p>
                    <p class="tiny-note">玩法模式：${format.label} · ${battleModeLabel}</p>
                    <div class="button-row">
                        <button class="button secondary" data-action="copy-room">复制房间号</button>
                        ${room.hostUid === state.profile.uid ? `<button class="button" data-action="start-room-draft" ${full ? "" : "disabled"}>开始选将</button>` : ""}
                    </div>
                    <p class="tiny-note">${full ? "人数已满，可以开始。" : `当前 ${orderedPlayers.length}/${room.capacity}，需要满员后开始。`}</p>
                </div>
            `;
        return `
            <section class="screen">
                <section class="hero">
                    <h2>房间 ${escapeHtml(room.code)}</h2>
                    <p>${room.status === "selecting" ? "正在选将，所有玩家确认后会自动开局。" : "等待房主开始。房间满员后进入选将。"} 当前模式：${format.label} · ${battleModeLabel}。</p>
                </section>
                <section class="lobby-grid">
                    <div class="panel">
                        <h3>房间成员</h3>
                        <div class="player-list">${rows.join("")}</div>
                    </div>
                    ${side}
                </section>
            </section>
        `;
    }

    function renderGeneralCard(generalId, selectable) {
        const general = getGeneral(generalId);
        const color = getKingdomColor(general.kingdom);
        return `
            <div class="general-card">
                <div class="general-header">
                    <div>
                        <div class="general-name">${escapeHtml(general.name)}</div>
                        ${general.nickname ? `<div class="tiny-note">${escapeHtml(general.nickname)}</div>` : ""}
                        <div class="player-meta">
                            <span class="kingdom-chip" style="border-color:${color}55;color:${color};">${general.kingdom}</span>
                            <span class="room-chip">${general.hp} 血</span>
                        </div>
                    </div>
                    ${selectable ? `<button class="button" data-action="choose-general" data-general-id="${general.id}">选择</button>` : ""}
                </div>
                <div class="general-skills">
                    ${general.skills.map((skillId) => {
                        const meta = getSkillMetaEntry(general.format || "standard", skillId);
                        return `<div class="general-skill"><strong>${meta.name}</strong><br>${meta.desc}</div>`;
                    }).join("")}
                </div>
            </div>
        `;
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
            return !player.turnFlags.kurouUsed && player.hp > 1;
        }
        if (skillId === "qingnang") {
            return !player.turnFlags.qingnangUsed && player.hand.length > 0 && game.players.some((target) => target.alive && target.hp < target.maxHp);
        }
        return false;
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
                            ${renderBattleOverview(game, formatLabel, battleModeLabel)}
                            <div class="center-console">
                                <div class="center-head">
                                    <h3>战场提示</h3>
                                </div>
                                ${game.status === "finished" ? `<div class="winner-banner">胜利方：${escapeHtml(game.winner)}</div>` : ""}
                                <div class="tiny-note">点击角色选目标，右侧查看装备、技能、结算记录和当前操作。</div>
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
                                    ${pendingChoice.cards.map((card) => renderHandCard(card, state.ui.selectedCardIds.includes(card.id), false)).join("")}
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
                            <h3>装备 / 坐骑 / 技能</h3>
                            <div class="loadout-panel">${renderSkillButtons(game, localSeat)}</div>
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

    function renderBattleOverview(game, formatLabel, battleModeLabel) {
        const modeSummary = `${formatLabel} · ${battleModeLabel}`;
        return `
            <div class="battle-overview">
                <div class="battle-overview-head">
                    <h3>牌局概览</h3>
                    <div class="center-meta">${modeSummary} · 第 ${game.round} 轮</div>
                </div>
                <div class="status-grid battle-status-grid">
                    <div class="status-card">
                        <span class="status-label">模式</span>
                        <strong>${modeSummary}</strong>
                    </div>
                    <div class="status-card">
                        <span class="status-label">轮次</span>
                        <strong>第 ${game.round} 轮</strong>
                    </div>
                    <div class="status-card">
                        <span class="status-label">牌堆剩余</span>
                        <strong>${game.deck.length} 张</strong>
                    </div>
                    <div class="status-card">
                        <span class="status-label">弃牌堆</span>
                        <strong>${game.discard.length} 张</strong>
                    </div>
                </div>
                ${game.status === "finished" ? `<div class="winner-banner side-winner">胜利方：${escapeHtml(game.winner)}</div>` : ""}
            </div>
        `;
    }

    function renderSeat(game, player, displayIndex, targetable) {
        const angle = (Math.PI / 2) + (displayIndex / game.players.length) * Math.PI * 2;
        const left = 50 + Math.cos(angle) * 38;
        const top = 50 + Math.sin(angle) * 32;
        const isSelf = getLocalSeat(game) === player.seat;
        const isCurrent = game.turn && game.turn.currentSeat === player.seat && game.status === "playing";
        const isTargetable = targetable.includes(player.seat);
        const isSelectedTarget = state.ui.selectedTargets.includes(player.seat);
        const showIdentity = player.revealedIdentity || isSelf || game.status === "finished";
        const seatClasses = ["seat", isSelf ? "self" : "", isCurrent ? "active" : "", isTargetable ? "targetable" : "", isSelectedTarget ? "selected-target" : "", !player.alive ? "dead" : ""].filter(Boolean).join(" ");
        const hpDots = Array.from({ length: player.maxHp }, (_, index) => `<span class="hp-dot ${index < Math.max(player.hp, 0) ? "filled" : ""}"></span>`).join("");
        const status = !player.alive ? "已阵亡" : game.pending && game.pending.seat === player.seat ? "等待响应" : isCurrent ? "当前行动" : "待机";
        const attr = isTargetable ? `data-action="pick-target" data-seat="${player.seat}"` : "";
        const shieldCount = player.hearthstone && player.hearthstone.shields ? player.hearthstone.shields.length : 0;
        const lowRoarText = player.hearthstone && typeof player.hearthstone.lowRoarTargetSeat === "number"
            ? `低吼：${game.players[player.hearthstone.lowRoarTargetSeat].name}`
            : "";
        return `
            <div class="${seatClasses}" style="left:${left}%;top:${top}%;" ${attr}>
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
                ${shieldCount > 0 ? `<div class="status-line">护盾 ${shieldCount}</div>` : ""}
                ${lowRoarText ? `<div class="status-line">${escapeHtml(lowRoarText)}</div>` : ""}
                <div class="status-line">${status}</div>
            </div>
        `;
    }

    function renderHandCard(card, selected, frozen = false) {
        return "";
    }

    function renderUsageOptions(game, localSeat) {
        return "";
    }

    function getPlayerMountCards(player) {
        if (!player) {
            return [];
        }
        const hsState = player.hearthstone || {};
        const equipmentMount = player.equipment && player.equipment.mount ? [player.equipment.mount] : [];
        const extraMounts = Array.isArray(hsState.mounts) ? hsState.mounts.filter(Boolean) : [];
        return equipmentMount.concat(extraMounts);
    }

    function getCardTooltipText(card) {
        const meta = card && CARD_META[card.name] ? CARD_META[card.name] : null;
        if (!meta) {
            return "";
        }
        const lines = [];
        if (meta.description) {
            lines.push(meta.description);
        }
        if (meta.flavor) {
            lines.push(`风味：${meta.flavor}`);
        }
        return lines.join("\n");
    }

    function renderInfoChip(label, description, options = {}) {
        const classes = ["info-chip", options.active ? "active" : "", options.disabled ? "disabled" : "", options.placeholder ? "placeholder" : ""].filter(Boolean).join(" ");
        const tooltipAttr = description ? ` data-tooltip="${escapeHtml(description)}"` : "";
        const actionAttr = options.action && !options.disabled ? ` data-action="${options.action}"` : "";
        const skillAttr = options.skillId ? ` data-skill-id="${options.skillId}"` : "";
        if (options.asButton) {
            return `<button type="button" class="${classes}"${tooltipAttr}${actionAttr}${skillAttr}>${escapeHtml(label)}</button>`;
        }
        return `<span class="${classes}"${tooltipAttr}>${escapeHtml(label)}</span>`;
    }

    function renderSkillButtons(game, localSeat, inspectSeat = localSeat) {
        if (!game || inspectSeat === null || !game.players[inspectSeat]) {
            return `<div class="tiny-note">请选择一名角色查看详情。</div>`;
        }
        const player = game.players[inspectSeat];
        const hsState = player.hearthstone || {};
        const allowSkillActivation = typeof localSeat === "number" && inspectSeat === localSeat;
        const weaponCards = []
            .concat(player.equipment && player.equipment.weapon ? [player.equipment.weapon] : [])
            .concat(Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.filter(Boolean) : []);
        const armorCards = player.equipment && player.equipment.armor ? [player.equipment.armor] : [];
        const mountCards = getPlayerMountCards(player);
        const equipmentHtml = weaponCards.concat(armorCards).length > 0
            ? weaponCards.concat(armorCards).map((card) => {
                const meta = CARD_META[card.name] || {};
                const prefix = meta.subtype === "armor" ? "防具" : "武器";
                return renderInfoChip(`${prefix}·${meta.label || card.name}`, getCardTooltipText(card));
            }).join("")
            : renderInfoChip("暂无装备", "", { placeholder: true });
        const mountHtml = mountCards.length > 0
            ? mountCards.map((card) => {
                const meta = CARD_META[card.name] || {};
                return renderInfoChip(`坐骑·${meta.label || card.name}`, getCardTooltipText(card));
            }).join("")
            : renderInfoChip("暂无坐骑", "", { placeholder: true });
        const skillHtml = player.skills.length > 0 ? player.skills.map((skillId) => {
            const meta = getSkillMetaEntry(getGameFormatId(game), skillId);
            const description = [meta.active ? "主动技能" : "技能", meta.desc || "暂无说明。"].join("\n");
            if (!meta.active || !allowSkillActivation) {
                return renderInfoChip(meta.name, description);
            }
            const canUse = canActivateSkill(game, localSeat, skillId);
            return renderInfoChip(meta.name, description, {
                asButton: true,
                action: "activate-skill",
                skillId,
                active: canUse,
                disabled: !canUse
            });
        }).join("") : renderInfoChip("暂无技能", "", { placeholder: true });
        return `
            <div class="loadout-groups">
                <div class="loadout-group">
                    <h4>装备</h4>
                    <div class="loadout-list">${equipmentHtml}</div>
                </div>
                <div class="loadout-group">
                    <h4>坐骑</h4>
                    <div class="loadout-list">${mountHtml}</div>
                </div>
                <div class="loadout-group">
                    <h4>技能</h4>
                    <div class="loadout-list">${skillHtml}</div>
                </div>
            </div>
        `;
    }

    function renderSelectionSummary(game, localSeat) {
        const pendingChoice = getPendingChoiceContext(game, localSeat);
        const selectedPool = pendingChoice
            ? pendingChoice.cards
            : (typeof localSeat === "number" ? game.players[localSeat].hand : []);
        const selectedCards = selectedPool.filter((card) => state.ui.selectedCardIds.includes(card.id));
        const selectedLabel = pendingChoice ? "目标牌" : "手牌";
        const selectedCardText = selectedCards.length > 0 ? selectedCards.map((card) => `【${CARD_META[card.name].label}】`).join("、") : `未选择${selectedLabel}`;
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
        return `
            <div class="selection-summary">
                <div class="summary-box"><strong>${selectedLabel}：</strong>${escapeHtml(selectedCardText)}</div>
                <div class="summary-box"><strong>${targetLabel}：</strong>${escapeHtml(targetText)}</div>
                <div class="summary-box"><strong>用途：</strong>${escapeHtml(usage)}</div>
            </div>
        `;
    }

    function renderActionButtons(game, localSeat) {
        return "";
    }

    function renderBusyMask() {
        return `<div class="busy-mask"><div class="busy-box">${escapeHtml(state.busyMessage)}</div></div>`;
    }

    function renderToast() {
        return `<div class="toast-wrap"><div class="toast">${escapeHtml(state.toast)}</div></div>`;
    }

    function getPendingSelectionLimit(game, localSeat) {
        if (!game || !game.pending || game.pending.seat !== localSeat) {
            return 1;
        }
        if (game.pending.type === "choose-player-cards") {
            return game.pending.required;
        }
        if (game.pending.type === "discard") {
            return game.pending.count;
        }
        if (game.pending.type === "rescue") {
            return 1;
        }
        if (game.pending.type === "yiji") {
            return game.pending.cardIds.length;
        }
        return game.pending.required;
    }

    function toggleCardSelection(cardId) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return;
        }
        const pendingChoice = getPendingChoiceContext(game, localSeat);
        if (pendingChoice) {
            if (!pendingChoice.cards.some((card) => card.id === cardId)) {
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
            if (usage.needsTarget && state.ui.selectedTargets.length !== 1) {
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
