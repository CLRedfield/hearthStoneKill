    function loadProfile() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.profile);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.uid && parsed.name) {
                    return { uid: parsed.uid, name: sanitizeName(parsed.name) };
                }
            }
        } catch (error) {
            console.warn("读取本地档案失败：", error);
        }
        const profile = { uid: createId("player"), name: "玩家" };
        localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
        return profile;
    }

    function renderTopbar() {
        const inRoom = Boolean(state.roomCode);
        const inLocalGame = Boolean(state.localGame);
        return `
            <header class="topbar">
                <div class="brand">
                    <h1 class="brand-title">杀模式对战台</h1>
                    <div class="brand-subtitle">标准版 / 炉石杀 / 单机与联机一体化网页版本</div>
                </div>
                <div class="top-actions">
                    <span class="tag">当前昵称：${escapeHtml(state.profile.name)}</span>
                    <button class="button ghost" data-action="nav-home">首页</button>
                    <button class="button ghost" data-action="nav-rules">规则</button>
                    ${inRoom ? `<button class="button danger" data-action="leave-room">离开房间</button>` : ""}
                    ${inLocalGame ? `<button class="button danger" data-action="exit-local">退出单机</button>` : ""}
                </div>
            </header>
        `;
    }

    function renderHome() {
        return `
            <section class="screen">
                <section class="hero">
                    <h2>标准版与炉石杀双模式，支持单机与联机</h2>
                    <p>当前网页版本已经支持标准身份局与炉石杀扩展模式。你可以直接单机对战，也可以创建房间与朋友联机；两套模式共用同一套操作界面，但武将池、技能与牌池彼此独立。</p>
                </section>
                <section class="menu-grid">
                    <button class="menu-card" data-action="open-single">
                        <div class="eyebrow">SOLO</div>
                        <h3>单人游戏</h3>
                        <p>你扮演一名真人玩家，其余座位交给 AI。支持 4-8 人对局，并可在标准版与炉石杀之间自由切换。</p>
                        <div class="card-footer">
                            <span class="tag">双模式</span>
                            <span class="tag">AI 对战</span>
                            <span class="tag">即时开局</span>
                        </div>
                    </button>
                    <button class="menu-card" data-action="open-multi">
                        <div class="eyebrow">ONLINE</div>
                        <h3>多人游戏</h3>
                        <p>支持建房、加房、实时同步出牌与响应。创建房间时可指定玩法模式，并同步给所有玩家。</p>
                        <div class="card-footer">
                            <span class="tag">创建联机</span>
                            <span class="tag">模式同步</span>
                            <span class="tag">Firebase 同步</span>
                        </div>
                    </button>
                    <button class="menu-card" data-action="nav-rules">
                        <div class="eyebrow">RULEBOOK</div>
                        <h3>规则说明</h3>
                        <p>查看身份配置、回合流程、牌池内容，以及当前已实现的武将与技能说明，快速熟悉这个网页版本。</p>
                        <div class="card-footer">
                            <span class="tag">规则</span>
                            <span class="tag">牌池</span>
                            <span class="tag">武将技能</span>
                        </div>
                    </button>
                </section>
            </section>
        `;
    }

    function renderSingleSetup() {
        const format = getFormatConfig(state.singleConfig.format);
        const battleModeLabel = getBattleModeLabel(state.singleConfig.battleMode);
        const options = getAvailableSizesForBattleMode(state.singleConfig.battleMode)
            .map((size) => `<option value="${size}" ${size === state.singleConfig.size ? "selected" : ""}>${size} 人局</option>`)
            .join("");
        const formatOptions = renderFormatOptions(state.singleConfig.format);
        const battleModeOptions = renderBattleModeOptions(state.singleConfig.battleMode);
        return `
            <section class="screen">
                <section class="hero">
                    <h2>单人游戏设置</h2>
                    <p>你会固定坐在 1 号位，其余位置由 AI 补齐。先选择玩法模式、对局模式与人数，再进入选将阶段；AI 会从对应模式的武将池中自动分配武将。</p>
                </section>
                <section class="field-grid">
                    <div class="panel">
                        <h3>基础设置</h3>
                        <div class="field">
                            <label>你的昵称</label>
                            <input class="input" data-model="playerName" value="${escapeHtml(state.profile.name)}" maxlength="12" placeholder="请输入昵称">
                        </div>
                        <div class="field">
                            <label>对局人数</label>
                            <select class="select" data-model="singleSize">${options}</select>
                        </div>
                        <div class="field">
                            <label>玩法模式</label>
                            <select class="select" data-model="singleFormat">${formatOptions}</select>
                        </div>
                        <div class="field">
                            <label>对局模式</label>
                            <select class="select" data-model="singleBattleMode">${battleModeOptions}</select>
                        </div>
                        <p class="tiny-note">${escapeHtml(getFormatNotice(format.id))} 当前对局模式：${escapeHtml(battleModeLabel)}。${escapeHtml(getBattleModeNotice(state.singleConfig.battleMode))}</p>
                        <div class="button-row">
                            <button class="button" data-action="begin-single-draft">开始选将</button>
                            <button class="button secondary" data-action="nav-home">返回首页</button>
                        </div>
                    </div>
                    <div class="panel">
                        <h3>玩法说明</h3>
                        <p>单机模式使用和联机一致的牌局逻辑，包括身份分配、回合流程、响应结算、濒死求桃与胜负判定。AI 会根据身份、手牌和场面自动行动。</p>
                        <p>${format.id === "hearthstone" ? "炉石杀模式当前重点是独立武将与技能联动。" : "你可以先在单机模式熟悉牌组、技能和武将节奏，再进入多人房间联机。"} ${getBattleModeNotice(state.singleConfig.battleMode)}</p>
                    </div>
                </section>
            </section>
        `;
    }

    function renderSingleDraft() {
        if (!state.singleDraft) {
            return renderSingleSetup();
        }
        const format = getFormatConfig(state.singleDraft.format);
        const battleModeLabel = getBattleModeLabel(state.singleDraft.battleMode);
        return `
            <section class="screen">
                <section class="hero">
                    <h2>${format.label} ${battleModeLabel}选将</h2>
                    <p>AI 武将已经按当前模式分配完成。你可以从下面的候选武将中选择一名，作为本局的出战角色。</p>
                </section>
                <section class="panel">
                    <h3>候选武将</h3>
                    <div class="draft-grid">${state.singleDraft.humanCandidates.map((generalId) => renderGeneralCard(generalId, true)).join("")}</div>
                    <div class="tiny-note" style="margin-top:16px;">${format.label} · ${battleModeLabel} 当前可选武将共 ${getGeneralPool(format.id).length} 名，技能以卡面下方说明为准。</div>
                </section>
            </section>
        `;
    }

    function renderMultiSetup() {
        const format = getFormatConfig(state.multiConfig.format);
        const battleModeLabel = getBattleModeLabel(state.multiConfig.battleMode);
        const options = getAvailableSizesForBattleMode(state.multiConfig.battleMode)
            .map((size) => `<option value="${size}" ${size === state.multiConfig.createSize ? "selected" : ""}>${size} 人房</option>`)
            .join("");
        const formatOptions = renderFormatOptions(state.multiConfig.format);
        const battleModeOptions = renderBattleModeOptions(state.multiConfig.battleMode);
        return `
            <section class="screen">
                <section class="hero">
                    <h2>多人建房联机</h2>
                    <p>多人模式通过 Firebase Realtime Database 做实时同步。建房时会固定玩法模式与对局模式，加入房间的玩家会共享同一套武将池、牌池与对局状态。</p>
                </section>
                <section class="field-grid">
                    <div class="panel">
                        <h3>创建房间</h3>
                        <div class="field">
                            <label>你的昵称</label>
                            <input class="input" data-model="playerName" value="${escapeHtml(state.profile.name)}" maxlength="12" placeholder="请输入昵称">
                        </div>
                        <div class="field">
                            <label>房间人数</label>
                            <select class="select" data-model="multiCreateSize">${options}</select>
                        </div>
                        <div class="field">
                            <label>玩法模式</label>
                            <select class="select" data-model="multiFormat">${formatOptions}</select>
                        </div>
                        <div class="field">
                            <label>对局模式</label>
                            <select class="select" data-model="multiBattleMode">${battleModeOptions}</select>
                        </div>
                        <div class="button-row">
                            <button class="button" data-action="create-room">创建房间</button>
                        </div>
                        <p class="tiny-note">${escapeHtml(getFormatNotice(format.id))} 当前对局模式：${escapeHtml(battleModeLabel)}。${escapeHtml(getBattleModeNotice(state.multiConfig.battleMode))}</p>
                    </div>
                    <div class="panel">
                        <h3>加入房间</h3>
                        <div class="field">
                            <label>房间号</label>
                            <input class="input" data-model="joinCode" value="${escapeHtml(state.multiConfig.joinCode)}" placeholder="例如 A1B2C3">
                        </div>
                        <div class="button-row">
                            <button class="button secondary" data-action="join-room">加入房间</button>
                            <button class="button ghost" data-action="nav-home">返回首页</button>
                        </div>
                        <p class="tiny-note">如果联机失败，请确认 Firebase 配置与数据库规则已允许访问 rooms/*。加入房间后会自动读取当前房间模式与座位信息。</p>
                    </div>
                </section>
            </section>
        `;
    }
