    function getLocalPrompt(game, localSeat) {
        if (!game || localSeat === null) {
            return "请先开始一局游戏。";
        }
        return "请选择一张牌、一个技能，或结束回合。";
    }

    function render() {
        sanitizeUiForCurrentState();
        syncUiVisualEffect(getCurrentGame());
        appRoot.innerHTML = `
            <div class="shell">
                ${renderTopbar()}
                <main class="main">
                    ${renderScreen()}
                </main>
                ${state.busyMessage ? renderBusyMask() : ""}
                ${state.toast ? renderToast() : ""}
            </div>
        `;
    }

    function getFormatNotice(formatId) {
        const format = getFormatConfig(formatId);
        if (format.id === "hearthstone") {
            const cardText = format.cardsReady
                ? "炉石杀独立牌池已接入。"
                : "炉石杀牌池结构已预留，当前仍在逐步补完。";
            const warningText = HEARTHSTONE_IMPORT_WARNINGS.length > 0 ? ` ${HEARTHSTONE_IMPORT_WARNINGS.join(" ")}` : "";
            return `${format.description} 已导入 ${getGeneralPool(format.id).length} 名武将。${cardText}${warningText}`;
        }
        return format.description;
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
                    <button class="button ghost" data-action="nav-home">棣栭〉</button>
                    <button class="button ghost" data-action="nav-rules">瑙勫垯</button>
                    ${inRoom ? `<button class="button danger" data-action="leave-room">閫€鍑烘埧闂?/button>` : ""}
                    ${inLocalGame ? `<button class="button danger" data-action="exit-local">閫€鍑哄崟鏈?/button>` : ""}
                </div>
            </header>
        `;
    }

    function renderScreen() {
        if (state.screen === "single") {
            return renderSingleSetup();
        }
        if (state.screen === "single-draft") {
            return renderSingleDraft();
        }
        if (state.screen === "multi") {
            return renderMultiSetup();
        }
        if (state.screen === "rules") {
            return renderRules();
        }
        if (state.screen === "lobby") {
            return renderLobby();
        }
        if (state.screen === "game") {
            return renderGame();
        }
        return renderHome();
    }

    function renderHome() {
        return `
            <section class="screen">
                <section class="hero">
                    <h2>鏍囧噯鐗堜笌鐐夌煶鏉€鍙屾ā寮忥紝鏀寔鍗曟満涓庤仈鏈?/h2>
                    <p>褰撳墠鐗堟湰淇濈暀浜嗘爣鍑嗚韩浠藉眬鐨勫畬鏁存祦绋嬶紝骞舵柊澧炰簡鐐夌煶鏉€妯″紡鍏ュ彛銆傜倝鐭虫潃宸茬粡鎷ユ湁鐙珛姝﹀皢姹犱笌鐙珛鐗屾睜缁撴瀯锛岀瓑浣犲悗缁粰鎴戝崱鐗屾暟鎹悗锛屽氨鍙互鐩存帴鍒囨崲鎴愮湡姝ｇ殑鐐夌煶鏉€鐗屾睜銆?/p>
                </section>
                <section class="menu-grid">
                    <button class="menu-card" data-action="open-single">
                        <div class="eyebrow">SOLO</div>
                        <h3>鍗曚汉娓告垙</h3>
                        <p>浣犳壆婕斾竴鍚嶇湡浜虹帺瀹讹紝鍏朵綑搴т綅鐢?AI 鎿嶄綔銆傛敮鎸?4-8 浜哄眬锛屽苟鍙湪鏍囧噯鐗堜笌鐐夌煶鏉€涔嬮棿鍒囨崲銆?/p>
                        <div class="card-footer">
                            <span class="tag">鍙屾ā寮?/span>
                            <span class="tag">AI 瀵规垬</span>
                            <span class="tag">鍗虫椂寮€灞€</span>
                        </div>
                    </button>
                    <button class="menu-card" data-action="open-multi">
                        <div class="eyebrow">ONLINE</div>
                        <h3>澶氫汉娓告垙</h3>
                        <p>鏀寔鍒涙埧銆佸姞鍏ユ埧闂淬€佸疄鏃跺悓姝ュ嚭鐗屼笌鍝嶅簲銆傚缓鎴挎椂鍙寚瀹氭爣鍑嗙増鎴栫倝鐭虫潃锛屽苟鍚屾缁欐墍鏈夌帺瀹躲€?/p>
                        <div class="card-footer">
                            <span class="tag">鍒涙埧鑱旀満</span>
                            <span class="tag">妯″紡鍚屾</span>
                            <span class="tag">Firebase 鍚屾</span>
                        </div>
                    </button>
                    <button class="menu-card" data-action="nav-rules">
                        <div class="eyebrow">RULEBOOK</div>
                        <h3>瑙勫垯璇存槑</h3>
                        <p>鏌ョ湅韬唤鍒嗛厤銆佸洖鍚堟祦绋嬨€佺墝缁勩€佸凡瀹炵幇姝﹀皢涓庢妧鑳借鏄庯紝蹇€熺啛鎮夎繖涓綉椤电増鏍囧噯鐗堝疄鐜般€?/p>
                        <div class="card-footer">
                            <span class="tag">瑙勫垯</span>
                            <span class="tag">鐗屾睜</span>
                            <span class="tag">姝﹀皢鎶€鑳?/span>
                        </div>
                    </button>
                </section>
            </section>
        `;
    }

    function renderSingleSetup() {
        const format = getFormatConfig(state.singleConfig.format);
        const options = [4, 5, 6, 7, 8]
            .map((size) => `<option value="${size}" ${size === state.singleConfig.size ? "selected" : ""}>${size} 浜哄眬</option>`)
            .join("");
        const formatOptions = renderFormatOptions(state.singleConfig.format);
        return `
            <section class="screen">
                <section class="hero">
                    <h2>鍗曚汉娓告垙璁剧疆</h2>
                    <p>浣犲皢鍥哄畾鍧愬湪 1 鍙蜂綅锛屽叾浣欎綅缃敱 AI 濉厖銆傚厛閫夌帺娉曟ā寮忥紝鍐嶈繘鍏ラ€夊皢闃舵锛汚I 浼氫粠鍚屼竴妯″紡鐨勬灏嗘睜涓殢鏈洪€夊皢銆?/p>
                </section>
                <section class="field-grid">
                    <div class="panel">
                        <h3>鍩烘湰璁剧疆</h3>
                        <div class="field">
                            <label>浣犵殑鏄电О</label>
                            <input class="input" data-model="playerName" value="${escapeHtml(state.profile.name)}" maxlength="12" placeholder="请输入昵称">
                        </div>
                        <div class="field">
                            <label>瀵瑰眬浜烘暟</label>
                            <select class="select" data-model="singleSize">${options}</select>
                        </div>
                        <div class="field">
                            <label>鐜╂硶妯″紡</label>
                            <select class="select" data-model="singleFormat">${formatOptions}</select>
                        </div>
                        <p class="tiny-note">${escapeHtml(getFormatNotice(format.id))}</p>
                        <div class="button-row">
                            <button class="button" data-action="begin-single-draft">寮€濮嬮€夊皢</button>
                            <button class="button secondary" data-action="nav-home">杩斿洖棣栭〉</button>
                        </div>
                    </div>
                    <div class="panel">
                        <h3>鐜╂硶璇存槑</h3>
                        <p>鍗曟満妯″紡浣跨敤鍜岃仈鏈虹浉鍚岀殑鐗屽眬寮曟搸锛屽寘鎷韩浠藉垎閰嶃€佸洖鍚堟祦绋嬨€佸搷搴旂粨绠椼€佹繏姝绘眰妗冧笌鑳滆礋鍒ゅ畾銆侫I 浼氭牴鎹韩浠藉拰鐗屽娍鑷姩鍑虹墝銆?/p>
                        <p>${format.id === "hearthstone" ? "炉石杀模式当前重点是独立武将与技能联动。" : "你可以先在单机模式熟悉牌组、技能和武将节奏，再进入多人房间联机。"}</p>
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
        return `
            <section class="screen">
                <section class="hero">
                    <h2>${format.label}閫夊皢</h2>
                    <p>AI 姝﹀皢宸茬粡鎸夊綋鍓嶆ā寮忛殢鏈哄垎閰嶅畬鎴愶紝浣犲彲浠ヤ粠涓嬮潰鐨勫€欓€夋灏嗛噷浠婚€変竴鍚嶄綔涓烘湰灞€瑙掕壊銆?/p>
                </section>
                <section class="panel">
                    <h3>鍊欓€夋灏?/h3>
                    <div class="draft-grid">${state.singleDraft.humanCandidates.map((generalId) => renderGeneralCard(generalId, true)).join("")}</div>
                    <div class="tiny-note" style="margin-top:16px;">${format.label}褰撳墠鍙€夋灏嗗叡 ${getGeneralPool(format.id).length} 鍚嶏紝鎶€鑳戒互鍗￠潰涓嬫柟璇存槑涓哄噯銆?/div>
                </section>
            </section>
        `;
    }

    function renderMultiSetup() {
        const format = getFormatConfig(state.multiConfig.format);
        const options = [4, 5, 6, 7, 8]
            .map((size) => `<option value="${size}" ${size === state.multiConfig.createSize ? "selected" : ""}>${size} 浜烘埧</option>`)
            .join("");
        const formatOptions = renderFormatOptions(state.multiConfig.format);
        return `
            <section class="screen">
                <section class="hero">
                    <h2>澶氫汉鍒涙埧鑱旀満</h2>
                    <p>澶氫汉妯″紡浣跨敤 Firebase Realtime Database 鍋氱姸鎬佸悓姝ャ€傚缓鎴挎椂浼氬悓鏃堕攣瀹氱帺娉曟ā寮忥紝鍔犲叆鐨勭帺瀹朵細鍏变韩鍚屼竴濂楁灏嗘睜涓庣墝姹犻厤缃€?/p>
                </section>
                <section class="field-grid">
                    <div class="panel">
                        <h3>鍒涘缓鎴块棿</h3>
                        <div class="field">
                            <label>浣犵殑鏄电О</label>
                            <input class="input" data-model="playerName" value="${escapeHtml(state.profile.name)}" maxlength="12" placeholder="请输入昵称">
                        </div>
                        <div class="field">
                            <label>鎴块棿浜烘暟</label>
                            <select class="select" data-model="multiCreateSize">${options}</select>
                        </div>
                        <div class="field">
                            <label>鐜╂硶妯″紡</label>
                            <select class="select" data-model="multiFormat">${formatOptions}</select>
                        </div>
                        <div class="button-row">
                            <button class="button" data-action="create-room">鍒涘缓鎴块棿</button>
                        </div>
                        <p class="tiny-note">${escapeHtml(getFormatNotice(format.id))}</p>
                    </div>
                    <div class="panel">
                        <h3>鍔犲叆鎴块棿</h3>
                        <div class="field">
                            <label>鎴块棿鍙?/label>
                            <input class="input" data-model="joinCode" value="${escapeHtml(state.multiConfig.joinCode)}" placeholder="渚嬪 A1B2C3">
                        </div>
                        <div class="button-row">
                            <button class="button secondary" data-action="join-room">鍔犲叆鎴块棿</button>
                            <button class="button ghost" data-action="nav-home">杩斿洖棣栭〉</button>
                        </div>
                        <p class="tiny-note">濡傛灉鑱旀満澶辫触锛岃纭 Firebase 閰嶇疆鍜屾暟鎹簱璇诲啓鏉冮檺鍏佽璁块棶 rooms/* 銆傚姞鍏ュ悗浼氳嚜鍔ㄨ鍙栨埧闂村綋鍓嶆ā寮忋€?/p>
                    </div>
                </section>
            </section>
        `;
    }

    function renderGeneralRuleList(formatId) {
        return getGeneralPool(formatId).map((general) => {
            const color = getKingdomColor(general.kingdom);
            return `
                <div class="general-mini">
                    <h5>${escapeHtml(general.name)} <span class="kingdom-chip" style="border-color:${color}55;">${general.kingdom} ${general.hp} 血</span></h5>
                    <p>${general.skills.map((skillId) => {
                        const meta = getSkillMetaEntry(general.format || formatId, skillId);
                        return `${meta.name}：${meta.desc}`;
                    }).join(" ")}</p>
                </div>
            `;
        }).join("");
    }

    function renderRules() {
        const identityRows = Object.entries(IDENTITY_LAYOUTS)
            .map(([size, layout]) => `<div class="rule-item"><strong>${size} 人局：</strong>${layout.map((id) => IDENTITY_LABELS[id]).join("、")}</div>`)
            .join("");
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
                    <h2>瑙勫垯涓庡疄鐜拌鏄?/h2>
                    <p>褰撳墠椤圭洰宸茬粡鏀寔鏍囧噯鐗堜笌鐐夌煶鏉€涓ゅ妯″紡銆傛爣鍑嗙増缁存寔鐜版湁瀹屾暣娴佺▼锛岀倝鐭虫潃宸叉帴鍏ョ嫭绔嬫灏嗘睜涓庣嫭绔嬬墝姹犻厤缃彛锛屽悗缁彧闇€缁х画琛ュ崱鐗屼笌鎶€鑳藉疄鐜板嵆鍙€?/p>
                </section>
                <section class="rules-grid">
                    <article class="rule-card">
                        <h3>韬唤閰嶇疆</h3>
                        <div class="rule-list">${identityRows}</div>
                    </article>
                    <article class="rule-card">
                        <h3>鍥炲悎娴佺▼</h3>
                        <div class="rule-list">
                            <div class="rule-item"><strong>1.</strong> 鎽哥墝闃舵锛氬熀纭€鎽?2锛岄儴鍒嗘灏嗕細棰濆鏀瑰啓鎽哥墝銆?/div>
                            <div class="rule-item"><strong>2.</strong> 鍑虹墝闃舵锛氫娇鐢ㄥ熀纭€鐗屻€侀敠鍥婄墝鍜屼富鍔ㄦ妧鑳斤紝閮ㄥ垎鎶€鑳藉彲灏嗘墜鐗岃浆鍖栦负鍏朵粬鍗＄墝銆?/div>
                            <div class="rule-item"><strong>3.</strong> 寮冪墝闃舵锛氳嫢鎵嬬墝鏁板ぇ浜庝綋鍔涘€硷紝鍒欏純鍒颁笂闄愶紱鍚曡挋鐨勩€愬厠宸便€戜細璺宠繃姝ゆ楠ゃ€?/div>
                            <div class="rule-item"><strong>4.</strong> 婵掓缁撶畻锛氬綋瑙掕壊浣撳姏涓嶅ぇ浜?0 鏃讹紝鍏ㄥ満杞祦姹傛锛屾湭琚晳鍥炲垯闃典骸銆?/div>
                        </div>
                    </article>
                    <article class="rule-card">
                        <h3>鏍囧噯鐗堢墝姹?/h3>
                        <div class="rule-list">
                            ${standardCardRows}
                        </div>
                    </article>
                    <article class="rule-card">
                        <h3>鐐夌煶鏉€鐗屾睜</h3>
                        <div class="rule-list">
                            <div class="rule-item"><strong>褰撳墠宸插疄瑁咃細</strong>娌荤枟鏈€佽仈缁撴不鐤椼€侀棯閬裤€佸啿閿嬨€佺伀鐞冩湳銆佸瘨鍐扮銆?/div>
                            ${hearthstoneCardRows}
                        </div>
                    </article>
                    <article class="rule-card">
                        <h3>鑱旀満璇存槑</h3>
                        <div class="rule-list">
                            <div class="rule-item">澶氫汉妯″紡鏀寔鍒涙埧銆佸鍒舵埧闂村彿銆佸姞鍏ユ埧闂淬€佸疄鏃剁姸鎬佸悓姝ャ€?/div>
                            <div class="rule-item">鎴块棿鏀寔 4 浜哄眬鍜?5-8 浜烘埧闂达紝婊″憳鍚庣敱鎴夸富鍙戣捣閫夊皢銆?/div>
                            <div class="rule-item">褰撳墠瀹炵幇涓哄墠绔?+ Firebase 鎴块棿鍚屾锛岄粯璁ら€傚悎鏈嬪弸灞€鎴栧悓瀛﹀眬蹇€熻仈鏈恒€?/div>
                        </div>
                    </article>
                </section>
                <section class="panel" style="margin-top:24px;">
                    <h3>鏍囧噯鐗堟灏?/h3>
                    <div class="general-list">${standardGenerals}</div>
                </section>
                <section class="panel" style="margin-top:24px;">
                    <h3>鐐夌煶鏉€姝﹀皢</h3>
                    <p class="tiny-note">当前已导入 ${getGeneralPool("hearthstone").length} 名炉石杀武将。${HEARTHSTONE_IMPORT_WARNINGS.join(" ")}</p>
                    <div class="general-list">${hearthstoneGenerals}</div>
                </section>
            </section>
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
                    <p class="tiny-note">玩法模式：${format.label}</p>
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
                    <p>${room.status === "selecting" ? "正在选将，所有玩家确认后会自动开局。" : "等待房主开始。房间满员后进入选将。"} 当前模式：${format.label}。</p>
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
        return `
            <section class="screen">
                <div class="game-layout">
                    <div>
                        <section class="battlefield">
                            ${displayPlayers.map(({ player, displayIndex }) => renderSeat(game, player, displayIndex, targetable)).join("")}
                            <div class="center-console">
                                <div class="center-head">
                                    <h3>战局信息</h3>
                                    <div class="center-meta">${getFormatConfig(getGameFormatId(game)).label} · 第 ${game.round} 轮 · 牌堆 ${game.deck.length} · 弃牌 ${game.discard.length}</div>
                                </div>
                                ${game.status === "finished" ? `<div class="winner-banner">胜利方：${escapeHtml(game.winner)}</div>` : ""}
                                <div class="log-list">${game.log.map((entry) => `<div class="log-item">${escapeHtml(entry.text)}</div>`).join("")}</div>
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
                    </div>
                    <aside class="action-panel">
                        <section class="subpanel">
                            <h3>当前提示</h3>
                            <div class="prompt-text">${escapeHtml(prompt)}</div>
                        </section>
                        <section class="subpanel">
                            <h3>技能</h3>
                            <div class="skill-list">${renderSkillButtons(game, localSeat)}</div>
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
                    </aside>
                </div>
            </section>
        `;
    }

    function renderSkillButtons(game, localSeat) {
        if (!game || localSeat === null) {
            return `<div class="tiny-note">暂无技能。</div>`;
        }
        const player = game.players[localSeat];
        return player.skills.map((skillId) => {
            const meta = getSkillMetaEntry(getGameFormatId(game), skillId);
            if (!meta.active) {
                return `<span class="skill-chip" title="${escapeHtml(meta.desc)}">${meta.name}</span>`;
            }
            return `<button class="skill-chip" data-action="activate-skill" data-skill-id="${skillId}" ${canActivateSkill(game, localSeat, skillId) ? "" : "disabled"} title="${escapeHtml(meta.desc)}">${meta.name}</button>`;
        }).join("");
    }

    function renderSelectionSummary(game, localSeat) {
        const selectedCards = typeof localSeat === "number" ? game.players[localSeat].hand.filter((card) => state.ui.selectedCardIds.includes(card.id)) : [];
        const selectedCardText = selectedCards.length > 0 ? selectedCards.map((card) => `【${CARD_META[card.name].label}】`).join("、") : "未选择手牌";
        const targetText = state.ui.selectedTargets.length > 0 ? state.ui.selectedTargets.map((seat) => game.players[seat].name).join("、") : "未选择目标";
        const usage = state.ui.pendingUsage
            ? state.ui.pendingUsage.type === "card"
                ? `即将使用：${CARD_META[state.ui.pendingUsage.asCard].label}`
                : `技能：${getSkillMetaEntry(getGameFormatId(game), state.ui.pendingUsage.skillId).name}`
            : "尚未确定用途";
        return `
            <div class="selection-summary">
                <div class="summary-box"><strong>手牌：</strong>${escapeHtml(selectedCardText)}</div>
                <div class="summary-box"><strong>目标：</strong>${escapeHtml(targetText)}</div>
                <div class="summary-box"><strong>用途：</strong>${escapeHtml(usage)}</div>
            </div>
        `;
    }

    function renderUsageOptions(game, localSeat) {
        if (!game || localSeat === null) {
            return `<div class="tiny-note">暂无可操作项。</div>`;
        }
        const player = game.players[localSeat];
        if (!player.alive || game.status !== "playing") {
            return `<div class="tiny-note">本局已结束。</div>`;
        }
        if (game.pending) {
            if (game.pending.seat !== localSeat) {
                return `<div class="tiny-note">等待其他玩家响应中。</div>`;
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
