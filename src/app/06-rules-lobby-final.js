    function renderRules() {
        const identityRows = Object.entries(IDENTITY_LAYOUTS)
            .map(([size, layout]) => `<div class="rule-item"><strong>${size} 人局：</strong>${layout.map((id) => IDENTITY_LABELS[id]).join("、")}</div>`)
            .join("");
        const teamBattleRow = `<div class="rule-item"><strong>2v2：</strong>固定 4 人，出牌顺序为${IDENTITY_LABELS.tiger}1、${IDENTITY_LABELS.dragon}1、${IDENTITY_LABELS.dragon}2、${IDENTITY_LABELS.tiger}2，全员明身份；${IDENTITY_LABELS.tiger}1 首回合只摸 1 张，${IDENTITY_LABELS.tiger}2 开局额外多 1 张手牌。</div>`;
        const standardCardRows = Object.entries(getCardMetaSet("standard"))
            .map(([, meta]) => `<div class="rule-item"><strong>【${meta.label}】</strong> ${meta.description}</div>`)
            .join("");
        const hearthstoneCardRows = Object.entries(getCardMetaSet("hearthstone"))
            .map(([, meta]) => `<div class="rule-item"><strong>【${meta.label}】</strong> ${meta.description}</div>`)
            .join("");
        const standardGenerals = renderGeneralRuleList("standard");
        const hearthstoneGenerals = renderGeneralRuleList("hearthstone");
        return `
            <section class="screen">
                <section class="hero">
                    <h2>规则与实现说明</h2>
                    <p>当前项目已经支持标准版与炉石杀两套玩法。标准版流程较完整，炉石杀则采用独立武将、技能与牌池，并保留继续扩展的空间。下面展示当前网页版本已经接入的主要规则与数据。</p>
                </section>
                <section class="rules-grid">
                    <article class="rule-card">
                        <h3>身份与队伍</h3>
                        <div class="rule-list">${identityRows}${teamBattleRow}</div>
                    </article>
                    <article class="rule-card">
                        <h3>回合流程</h3>
                        <div class="rule-list">
                            <div class="rule-item"><strong>1.</strong> 摸牌阶段：默认摸 2 张牌，部分武将或炉石技能会改写摸牌数量。</div>
                            <div class="rule-item"><strong>2.</strong> 出牌阶段：使用基本牌、锦囊牌和主动技能，部分技能还能把手牌转化为其他牌。</div>
                            <div class="rule-item"><strong>3.</strong> 弃牌阶段：若手牌数大于当前手牌上限，需要弃置到上限；部分技能会修改或跳过这一阶段。</div>
                            <div class="rule-item"><strong>4.</strong> 濒死结算：当角色体力降到 0 或以下时，全场依次响应【桃】；若无人救援则阵亡。</div>
                        </div>
                    </article>
                    <article class="rule-card">
                        <h3>标准版牌池</h3>
                        <div class="rule-list">
                            ${standardCardRows}
                        </div>
                    </article>
                    <article class="rule-card">
                        <h3>炉石杀牌池</h3>
                        <div class="rule-list">
                            <div class="rule-item"><strong>当前已接入：</strong>以下列出的炉石卡牌与武将技能已可在独立模式中使用，具体效果以下方条目说明为准。</div>
                            ${hearthstoneCardRows}
                        </div>
                    </article>
                    <article class="rule-card">
                        <h3>联机说明</h3>
                        <div class="rule-list">
                            <div class="rule-item">多人模式支持建房、复制房间号、加入房间，以及实时同步出牌与响应。</div>
                            <div class="rule-item">房间支持标准身份局与 2v2 组队模式；2v2 固定为 4 人房间，满员后由房主发起选将并进入游戏。</div>
                            <div class="rule-item">当前联机实现基于前端页面与 Firebase 同步，适合朋友局或同学局快速开打。</div>
                        </div>
                    </article>
                </section>
                <section class="panel" style="margin-top:24px;">
                    <h3>标准版武将</h3>
                    <p class="tiny-note">当前已导入 ${getGeneralPool("standard").length} 名标准版武将。</p>
                    <div class="general-list">${standardGenerals}</div>
                </section>
                <section class="panel" style="margin-top:24px;">
                    <h3>炉石杀武将</h3>
                    <p class="tiny-note">当前已导入 ${getGeneralPool("hearthstone").length} 名炉石杀武将。${HEARTHSTONE_IMPORT_WARNINGS.join(" ")}</p>
                    <div class="general-list">${hearthstoneGenerals}</div>
                </section>
            </section>
        `;
    }

    appRoot.addEventListener("click", async (event) => {
        const target = event.target.closest("[data-action]");
        if (!target) {
            return;
        }
        const action = target.dataset.action;
        if (action === "nav-home") {
            state.screen = state.roomCode ? "lobby" : state.localGame ? "game" : "home";
            render();
            return;
        }
        if (action === "nav-rules") {
            state.screen = "rules";
            render();
            return;
        }
        if (action === "open-single") {
            state.screen = "single";
            render();
            return;
        }
        if (action === "open-multi") {
            state.screen = "multi";
            render();
            return;
        }
        if (action === "begin-single-draft") {
            saveProfile({ ...state.profile, name: sanitizeName(state.profile.name) });
            state.singleDraft = createSingleDraft(Number(state.singleConfig.size), state.singleConfig.format, state.singleConfig.battleMode);
            state.screen = "single-draft";
            render();
            return;
        }
        if (action === "choose-general") {
            const generalId = target.dataset.generalId;
            if (state.screen === "single-draft") {
                startSingleGame(generalId);
            } else {
                chooseRoomGeneral(generalId);
            }
            return;
        }
        if (action === "create-room") {
            createRoom(Number(state.multiConfig.createSize), state.multiConfig.format, state.multiConfig.battleMode);
            return;
        }
        if (action === "join-room") {
            joinRoom(state.multiConfig.joinCode);
            return;
        }
        if (action === "start-room-draft") {
            startRoomDraft();
            return;
        }
        if (action === "copy-room") {
            if (state.roomCode) {
                try {
                    await navigator.clipboard.writeText(state.roomCode);
                    showToast("房间号已复制。");
                } catch (error) {
                    showToast(`房间号：${state.roomCode}`);
                }
            }
            return;
        }
        if (action === "leave-room") {
            leaveRoom();
            return;
        }
        if (action === "exit-local") {
            exitLocalGame();
            return;
        }
        if (action === "toggle-card") {
            toggleCardSelection(target.dataset.cardId);
            return;
        }
        if (action === "select-usage") {
            selectUsageForCard(target.dataset.asCard);
            return;
        }
        if (action === "activate-skill") {
            activateSkill(target.dataset.skillId);
            return;
        }
        if (action === "inspect-seat") {
            const seat = Number(target.dataset.seat);
            const game = getCurrentGame();
            if (!Number.isNaN(seat) && game && game.players[seat]) {
                state.ui.inspectedSeat = seat;
                if (!toggleTarget(seat)) {
                    render();
                }
            }
            return;
        }
        if (action === "pick-target") {
            toggleTarget(Number(target.dataset.seat));
            return;
        }
        if (action === "confirm-selection") {
            const pendingAction = buildActionFromSelection();
            if (!pendingAction) {
                showToast("当前选择还不能执行。");
                return;
            }
            dispatchAction(pendingAction);
            return;
        }
        if (action === "end-turn") {
            dispatchAction({ type: "endTurn" });
            return;
        }
        if (action === "cancel-selection") {
            resetSelection();
            render();
            return;
        }
        if (action === "pass-pending") {
            const game = getCurrentGame();
            if (!game || !game.pending) {
                return;
            }
            if (game.pending.type === "discard") {
                showToast("请先选够要弃置的牌。");
                return;
            }
            dispatchAction({ type: "pass" });
        }
    });

    appRoot.addEventListener("input", (event) => {
        const target = event.target;
        if (!target.dataset || !target.dataset.model) {
            return;
        }
        if (target.dataset.model === "playerName") {
            state.profile.name = sanitizeName(target.value);
        }
        if (target.dataset.model === "joinCode") {
            state.multiConfig.joinCode = target.value.toUpperCase();
        }
    });

    appRoot.addEventListener("change", (event) => {
        const target = event.target;
        if (!target.dataset || !target.dataset.model) {
            return;
        }
        if (target.dataset.model === "singleSize") {
            state.singleConfig.size = Number(target.value);
        }
        if (target.dataset.model === "singleFormat") {
            state.singleConfig.format = target.value;
        }
        if (target.dataset.model === "singleBattleMode") {
            state.singleConfig.battleMode = normalizeBattleModeId(target.value);
            const fixedCapacity = getBattleModeConfig(state.singleConfig.battleMode).fixedCapacity;
            if (fixedCapacity) {
                state.singleConfig.size = fixedCapacity;
            }
        }
        if (target.dataset.model === "multiCreateSize") {
            state.multiConfig.createSize = Number(target.value);
        }
        if (target.dataset.model === "multiFormat") {
            state.multiConfig.format = target.value;
        }
        if (target.dataset.model === "multiBattleMode") {
            state.multiConfig.battleMode = normalizeBattleModeId(target.value);
            const fixedCapacity = getBattleModeConfig(state.multiConfig.battleMode).fixedCapacity;
            if (fixedCapacity) {
                state.multiConfig.createSize = fixedCapacity;
            }
        }
        render();
    });

    window.addEventListener("beforeunload", () => {
        if (state.roomCode && window.database) {
            window.database.ref(`rooms/${state.roomCode}/players/${state.profile.uid}/connected`).set(false);
        }
    });

    render();

})();
