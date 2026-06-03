(function () {
    "use strict";

    const appRoot = document.getElementById("app");
    const {
        STORAGE_KEYS,
        CANDIDATES_PER_PLAYER,
        SUIT_ICONS,
        KINGDOM_COLORS,
        IDENTITY_LABELS,
        IDENTITY_LAYOUTS,
        BATTLE_MODE_CONFIGS,
        CARD_META,
        SKILL_META,
        GAME_FORMATS,
        HEARTHSTONE_SKILL_IDS,
        HEARTHSTONE_IMPORT_WARNINGS,
        sanitizeName,
        createId,
        randomRoomCode,
        shuffle,
        escapeHtml,
        cardColor,
        normalizeBattleModeId,
        getFormatConfig,
        getBattleModeConfig,
        getCardMetaSet,
        getGeneralPool,
        getSkillMetaSet,
        getGeneral,
        hasSkill,
        getHearthstoneBossSkillRule,
        canActivateHearthstoneBossSkill,
        getHearthstoneBossSeatStatusLines,
        createSingleDraft,
        createGameState,
        getValidTargetSeats,
        getPlayableModesForCard,
        applyGameAction,
        getAiAction
    } = window.SGS;

    const state = {
        screen: "home",
        profile: loadProfile(),
        singleConfig: { size: 4, format: "standard", battleMode: "identity" },
        multiConfig: { createSize: 4, joinCode: "", format: "standard", battleMode: "identity" },
        singleDraft: null,
        localGame: null,
        roomCode: null,
        room: null,
        roomListener: null,
        toastTimer: null,
        aiTimer: null,
        effectTimer: null,
        busyMessage: "",
        toast: "",
        ui: freshUiState()
    };

    function getGameFormatId(game) {
        return game && game.format ? game.format : "standard";
    }

    function getRoomFormatId(room) {
        return room && room.format ? room.format : "standard";
    }

    function getGameBattleModeId(game) {
        return normalizeBattleModeId(game && game.battleMode ? game.battleMode : "identity");
    }

    function getRoomBattleModeId(room) {
        return normalizeBattleModeId(room && room.battleMode ? room.battleMode : "identity");
    }

    function getBattleModeLabel(battleModeId) {
        return getBattleModeConfig(battleModeId).label;
    }

    function getAvailableSizesForBattleMode(battleModeId) {
        const fixedCapacity = getBattleModeConfig(battleModeId).fixedCapacity;
        return fixedCapacity ? [fixedCapacity] : [4, 5, 6, 7, 8];
    }

    function renderBattleModeOptions(selectedBattleMode) {
        return Object.values(BATTLE_MODE_CONFIGS)
            .map((mode) => `<option value="${mode.id}" ${mode.id === selectedBattleMode ? "selected" : ""}>${mode.label}</option>`)
            .join("");
    }

    function getBattleModeNotice(battleModeId) {
        const modeId = normalizeBattleModeId(battleModeId);
        if (modeId === "2v2") {
            return "2v2 固定 4 人，顺序为虎队1、龙队1、龙队2、虎队2；虎队1首回合只摸 1 张，虎队2开局额外多 1 张手牌。";
        }
        return "身份局采用主公、忠臣、反贼、内奸的标准胜负规则。";
    }

    function getSkillMetaEntry(formatId, skillId) {
        const meta = getSkillMetaSet(formatId)[skillId] || SKILL_META[skillId];
        return meta || { name: skillId, active: false, desc: "Skill description pending." };
    }

    function cardNeedsTarget(asCard) {
        const meta = CARD_META[asCard];
        if (!meta || meta.type === "equip") {
            return false;
        }
        if (typeof meta.targets === "number") {
            return meta.targets > 0;
        }
        return !["tao", "nanman", "wanjian", "wuzhong"].includes(asCard);
    }

    function getKingdomColor(kingdom) {
        return KINGDOM_COLORS[kingdom] || "#f7dcb0";
    }

    function isSameSkill(skillId, expectedSkillId) {
        return skillId === expectedSkillId;
    }

    function getRuleTargetRange(rule) {
        const minTargets = typeof rule.minTargets === "number"
            ? rule.minTargets
            : (typeof rule.targetCount === "number" ? rule.targetCount : 0);
        const maxTargets = typeof rule.maxTargets === "number" ? rule.maxTargets : minTargets;
        return { minTargets, maxTargets };
    }

    function getSkillRule(game, localSeat, skillId) {
        const player = game && typeof localSeat === "number" ? game.players[localSeat] : null;
        if (!player) {
            return { minCards: 0, maxCards: 0, targetCount: 0, validTargets: [] };
        }
        if (skillId === "zhiheng") {
            return { minCards: 1, maxCards: player.hand.length, targetCount: 0, validTargets: [] };
        }
        if (skillId === "kurou") {
            return { minCards: 0, maxCards: 0, targetCount: 0, validTargets: [] };
        }
        if (skillId === "rende") {
            return {
                minCards: 1,
                maxCards: 1,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (skillId === "qingnang") {
            return {
                minCards: 1,
                maxCards: 1,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.hp < target.maxHp).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.serenaPoison)) {
            return {
                minCards: 3,
                maxCards: 3,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.nefarianRoar)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.mutanusDevour)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 2,
                validTargets: game.players.filter((target) => target.alive).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.midaLight)) {
            return {
                minCards: 1,
                maxCards: 1,
                targetCount: 2,
                validTargets: game.players.filter((target) => target.alive).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.illuciaRift)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.modresFireEye)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.patchwerkBerserk)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.loathebMist)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.lanathelSiphon)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 2,
                validTargets: game.players.filter((target) => target.alive).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.lanathelBloodDrink)) {
            return {
                minCards: 1,
                maxCards: player.hand.length,
                targetCount: 0,
                validTargets: []
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.kelthuzadFrost)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.zyrellaFaith)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 0,
                validTargets: []
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.natalieVoid)) {
            return {
                minCards: 1,
                maxCards: 1,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.lokholarFreeze)) {
            const validTargets = game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat);
            return {
                minCards: 0,
                maxCards: 0,
                minTargets: validTargets.length > 0 ? 1 : 0,
                maxTargets: Math.min(3, validTargets.length),
                validTargets
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.tessScavenge)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 0,
                validTargets: []
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.silasSpin)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive && target.seat !== localSeat).map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt)) {
            return {
                minCards: 1,
                maxCards: 1,
                targetCount: 0,
                validTargets: []
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.alleriaArrow)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players
                    .filter((target) => target.alive && target.seat !== localSeat && (target.hand.length > 0 || (target.equipment && (target.equipment.weapon || target.equipment.armor))))
                    .map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.guldanFelFire)) {
            return {
                minCards: 2,
                maxCards: 2,
                targetCount: 1,
                validTargets: game.players
                    .filter((target) => target.alive && target.seat !== localSeat && Boolean(target.hearthstone && Array.isArray(target.hearthstone.extraWeapons)
                        ? (((target.equipment && target.equipment.weapon ? 1 : 0) + (target.equipment && target.equipment.armor ? 1 : 0)) + target.hearthstone.extraWeapons.length)
                        : ((target.equipment && target.equipment.weapon ? 1 : 0) + (target.equipment && target.equipment.armor ? 1 : 0))))
                    .map((target) => target.seat)
            };
        }
        if (isSameSkill(skillId, HEARTHSTONE_SKILL_IDS.guldanSoulSplit)) {
            return {
                minCards: 0,
                maxCards: 0,
                targetCount: 1,
                validTargets: game.players.filter((target) => target.alive).map((target) => target.seat)
            };
        }
        if (typeof getHearthstoneBossSkillRule === "function") {
            const bossRule = getHearthstoneBossSkillRule(game, localSeat, skillId);
            if (bossRule) {
                return bossRule;
            }
        }
        return { minCards: 0, maxCards: 0, targetCount: 0, validTargets: [] };
    }

    function isFrozenCard(game, seat, cardId) {
        const player = game && typeof seat === "number" ? game.players[seat] : null;
        return Boolean(player && player.hearthstone && player.hearthstone.frozenCardIds && player.hearthstone.frozenCardIds.includes(cardId));
    }

    function renderFormatOptions(selectedFormat) {
        return Object.values(GAME_FORMATS)
            .map((format) => `<option value="${format.id}" ${format.id === selectedFormat ? "selected" : ""}>${format.label}</option>`)
            .join("");
    }

    function freshUiState(previous = null) {
        return {
            selectedCardIds: [],
            selectedTargets: [],
            pendingUsage: null,
            inspectedSeat: previous && typeof previous.inspectedSeat === "number" ? previous.inspectedSeat : null,
            activeVisualEffect: previous && previous.activeVisualEffect ? previous.activeVisualEffect : null,
            seenVisualEffectIds: previous && Array.isArray(previous.seenVisualEffectIds) ? previous.seenVisualEffectIds.slice(-20) : []
        };
    }

    function getRecklessChargeForcedTargetSeats(game, sourceSeat, actorSeat) {
        if (!game || typeof actorSeat !== "number" || !game.players[actorSeat] || !game.players[actorSeat].alive) {
            return [];
        }
        return getValidTargetSeats(game, actorSeat, "sha")
            .filter((seat) => seat !== actorSeat);
    }

    function getDefaultInspectedSeat(game, localSeat) {
        if (!game) {
            return null;
        }
        if (typeof localSeat === "number" && game.players[localSeat]) {
            return localSeat;
        }
        return game.players.find((player) => player)?.seat ?? null;
    }

    function getInspectedSeat(game, localSeat) {
        if (!game) {
            return null;
        }
        if (typeof state.ui.inspectedSeat === "number" && game.players[state.ui.inspectedSeat]) {
            return state.ui.inspectedSeat;
        }
        return getDefaultInspectedSeat(game, localSeat);
    }

    function syncUiVisualEffect(game) {
        if (!game || !game.visualEffect || !game.visualEffect.id) {
            return;
        }
        const effect = game.visualEffect;
        if (state.ui.seenVisualEffectIds.includes(effect.id)) {
            return;
        }
        if (typeof effect.createdAt === "number" && Date.now() - effect.createdAt > 3000) {
            state.ui.seenVisualEffectIds = state.ui.seenVisualEffectIds.concat(effect.id).slice(-20);
            return;
        }
        state.ui.seenVisualEffectIds = state.ui.seenVisualEffectIds.concat(effect.id).slice(-20);
        state.ui.activeVisualEffect = { ...effect, startedAt: Date.now() };
        clearTimeout(state.effectTimer);
        state.effectTimer = setTimeout(() => {
            if (state.ui.activeVisualEffect && state.ui.activeVisualEffect.id === effect.id) {
                state.ui.activeVisualEffect = null;
                render();
            }
        }, 1100);
    }

    function getVisiblePlayerCards(player, viewerSeat = null) {
        if (!player) {
            return [];
        }
        const hsState = player.hearthstone || {};
        const extraWeapons = Array.isArray(hsState.extraWeapons) ? hsState.extraWeapons.filter(Boolean) : [];
        const extraMounts = Array.isArray(hsState.mounts) ? hsState.mounts.filter(Boolean) : [];
        const handEntries = player.hand.map((card) => ({
            id: card.id,
            card,
            zone: "hand",
            hidden: player.seat !== viewerSeat
        }));
        const weaponEntries = []
            .concat(player.equipment && player.equipment.weapon ? [player.equipment.weapon] : [])
            .concat(extraWeapons)
            .map((card) => ({
                id: card.id,
                card,
                zone: "weapon",
                hidden: false
            }));
        const armorEntries = (player.equipment && player.equipment.armor ? [player.equipment.armor] : [])
            .map((card) => ({
                id: card.id,
                card,
                zone: "armor",
                hidden: false
            }));
        const mountEntries = []
            .concat(player.equipment && player.equipment.mount ? [player.equipment.mount] : [])
            .concat(extraMounts)
            .map((card) => ({
                id: card.id,
                card,
                zone: "mount",
                hidden: false
            }));
        return handEntries.concat(weaponEntries, armorEntries, mountEntries);
    }

    function getPendingChoiceContext(game, localSeat) {
        if (!game || !game.pending || game.pending.type !== "choose-player-cards" || game.pending.seat !== localSeat) {
            return null;
        }
        const owner = game.players[game.pending.ownerSeat];
        if (!owner) {
            return null;
        }
        const candidateIds = new Set(game.pending.candidateIds || []);
        return {
            pending: game.pending,
            owner,
            cards: getVisiblePlayerCards(owner, localSeat).filter((entry) => candidateIds.has(entry.id))
        };
    }

    function getChoosePlayerCardsActionText(pending) {
        if (!pending || pending.type !== "choose-player-cards") {
            return "";
        }
        if (pending.effect === "freeze") {
            return "冻结";
        }
        if (pending.effect === "gain") {
            return "获得";
        }
        return "弃置";
    }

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
            console.warn("璇诲彇鏈湴妗ｆ澶辫触:", error);
        }
        const profile = { uid: createId("player"), name: "鐜╁" };
        localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
        return profile;
    }

    function saveProfile(profile) {
        state.profile = { uid: profile.uid, name: sanitizeName(profile.name) };
        localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(state.profile));
    }

    function scheduleAiIfNeeded() {
        clearTimeout(state.aiTimer);
        const game = state.localGame;
        if (!game || state.screen !== "game" || game.mode !== "single" || game.status !== "playing") {
            return;
        }
        state.aiTimer = setTimeout(() => {
            const liveGame = state.localGame;
            if (!liveGame || state.screen !== "game" || liveGame.mode !== "single" || liveGame.status !== "playing") {
                return;
            }
            const next = getAiAction(liveGame);
            const currentSeat = liveGame.turn ? liveGame.turn.currentSeat : null;
            if (!next) {
                if (!liveGame.pending && typeof currentSeat === "number" && liveGame.players[currentSeat] && liveGame.players[currentSeat].isAI) {
                    const fallback = applyGameAction(liveGame, currentSeat, { type: "endTurn" });
                    if (!fallback.ok) {
                        console.warn("AI fallback endTurn failed:", fallback.message);
                    }
                    render();
                    scheduleAiIfNeeded();
                }
                return;
            }
            const result = applyGameAction(liveGame, next.seat, next.action);
            if (!result.ok) {
                console.warn("AI action failed:", result.message);
                if (!liveGame.pending && liveGame.turn && liveGame.turn.currentSeat === next.seat && liveGame.players[next.seat] && liveGame.players[next.seat].isAI) {
                    const fallback = applyGameAction(liveGame, next.seat, { type: "endTurn" });
                    if (!fallback.ok) {
                        console.warn("AI fallback endTurn failed:", fallback.message);
                    }
                }
            }
            render();
            scheduleAiIfNeeded();
        }, 850);
    }

    async function ensureRealtimeReady() {
        if (!window.database) {
            return { ok: false, message: "未检测到 Firebase，请确认 firebase-config.js 已正确加载。" };
        }
        if (typeof window.ensureFirebaseReady === "function") {
            await window.ensureFirebaseReady();
        }
        return { ok: true };
    }

    function isPermissionDeniedError(error) {
        const code = String(error && (error.code || error.message || "")).toLowerCase();
        return code.includes("permission_denied") || code.includes("permission denied");
    }

    function isAnonymousAuthDisabledError(error) {
        return String((error && error.code) || "").toLowerCase() === "auth/operation-not-allowed";
    }

    function getRealtimeErrorText(actionText, error) {
        if (window.firebaseSession && window.firebaseSession.error && isAnonymousAuthDisabledError(window.firebaseSession.error)) {
            return `${actionText}失败：当前 Firebase 项目没有开启匿名登录，请在 Authentication 中启用 Anonymous。`;
        }
        if (isPermissionDeniedError(error)) {
            return `${actionText}失败：Realtime Database 拒绝了 rooms/* 的读写，请检查数据库规则。`;
        }
        if (error && error.message) {
            return `${actionText}失败：${error.message}`;
        }
        return `${actionText}失败，请检查 Firebase 配置和数据库规则。`;
    }

    async function runTransaction(path, updater) {
        await ensureRealtimeReady();
        return new Promise((resolve, reject) => {
            window.database.ref(path).transaction(updater, (error, committed, snapshot) => {
                if (error) {
                    reject(error);
                } else {
                    resolve({ committed, snapshot });
                }
            }, false);
        });
    }

    function getOrderedRoomPlayers(room) {
        return Object.values(room.players || {}).sort((a, b) => a.seat - b.seat);
    }

    function normalizeRoomPlayers(room) {
        const ordered = getOrderedRoomPlayers(room);
        const players = {};
        ordered.forEach((player, index) => {
            players[player.uid] = { ...player, seat: index, isHost: index === 0 };
        });
        room.players = players;
        room.hostUid = ordered.length > 0 ? ordered[0].uid : null;
    }

    function buildRoomObject(code, capacity, formatId, battleModeId) {
        const normalizedBattleMode = normalizeBattleModeId(battleModeId);
        const fixedCapacity = getBattleModeConfig(normalizedBattleMode).fixedCapacity;
        return {
            code,
            format: getFormatConfig(formatId).id,
            battleMode: normalizedBattleMode,
            status: "lobby",
            capacity: fixedCapacity || capacity,
            hostUid: state.profile.uid,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            players: {
                [state.profile.uid]: {
                    uid: state.profile.uid,
                    name: state.profile.name,
                    seat: 0,
                    isHost: true,
                    connected: true
                }
            },
            selection: null,
            game: null
        };
    }

    function getCurrentGame() {
        if (state.localGame) {
            return state.localGame;
        }
        if (state.room && state.room.game) {
            return state.room.game;
        }
        return null;
    }

    function getLocalSeat(game) {
        if (!game) {
            return null;
        }
        if (game.mode === "single") {
            return 0;
        }
        const player = game.players.find((item) => item.uid === state.profile.uid);
        return player ? player.seat : null;
    }

    function setBusy(text) {
        state.busyMessage = text;
        render();
    }

    function clearBusy() {
        state.busyMessage = "";
        render();
    }

    function showToast(text) {
        state.toast = text;
        clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => {
            state.toast = "";
            render();
        }, 2400);
        render();
    }

    function resetSelection() {
        state.ui = freshUiState(state.ui);
    }

    function sanitizeUiForCurrentState() {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            state.ui = freshUiState(state.ui);
            return;
        }
        const handIds = new Set(game.players[localSeat].hand.map((card) => card.id));
        const pendingChoice = getPendingChoiceContext(game, localSeat);
        if (pendingChoice) {
            const candidateIds = new Set(pendingChoice.cards.map((entry) => entry.id));
            state.ui.selectedCardIds = state.ui.selectedCardIds.filter((cardId) => candidateIds.has(cardId));
            state.ui.pendingUsage = null;
            state.ui.selectedTargets = [];
        } else if (game.pending && game.pending.seat === localSeat && game.pending.type === "auto-play-target") {
            const validTargets = new Set(game.pending.validTargets || []);
            state.ui.selectedCardIds = [];
            state.ui.pendingUsage = null;
            state.ui.selectedTargets = state.ui.selectedTargets
                .filter((seat) => validTargets.has(seat))
                .slice(0, game.pending.requiredTargets || 0);
        } else {
            state.ui.selectedCardIds = state.ui.selectedCardIds.filter((cardId) => handIds.has(cardId));
        }
        if (game.pending) {
            if (game.pending.seat !== localSeat) {
                state.ui = freshUiState(state.ui);
                state.ui.inspectedSeat = getInspectedSeat(game, localSeat);
                return;
            }
        } else if (game.status !== "playing" || game.turn.currentSeat !== localSeat) {
            state.ui = freshUiState(state.ui);
            state.ui.inspectedSeat = getInspectedSeat(game, localSeat);
            return;
        }
        if (state.ui.pendingUsage) {
            if (state.ui.pendingUsage.type === "card" && !handIds.has(state.ui.pendingUsage.cardId)) {
                state.ui.pendingUsage = null;
                state.ui.selectedTargets = [];
            }
            if (state.ui.pendingUsage.type === "skill") {
                const skillId = state.ui.pendingUsage.skillId;
                if (!hasSkill(game.players[localSeat], skillId)) {
                    state.ui.pendingUsage = null;
                    state.ui.selectedTargets = [];
                }
            }
        }
        if (state.ui.pendingUsage && state.ui.pendingUsage.type === "card" && state.ui.pendingUsage.asCard === "hs_reckless_charge") {
            const primarySeat = state.ui.selectedTargets[0];
            const primaryTargets = getValidTargetSeats(game, localSeat, "hs_reckless_charge");
            if (!primaryTargets.includes(primarySeat)) {
                state.ui.selectedTargets = [];
            } else if (state.ui.selectedTargets.length > 1) {
                const forcedTargets = getRecklessChargeForcedTargetSeats(game, localSeat, primarySeat);
                state.ui.selectedTargets = forcedTargets.includes(state.ui.selectedTargets[1])
                    ? [primarySeat, state.ui.selectedTargets[1]]
                    : [primarySeat];
            }
        }
        state.ui.inspectedSeat = getInspectedSeat(game, localSeat);
    }

    function startSingleGame(generalId) {
        if (!state.singleDraft) {
            return;
        }
        const size = state.singleDraft.size;
        const lobbyPlayers = [{ uid: state.profile.uid, name: state.profile.name, isAI: false, connected: true }];
        for (let i = 1; i < size; i += 1) {
            lobbyPlayers.push({ uid: createId("ai"), name: `AI-${i}`, isAI: true, connected: true });
        }
        const generalIds = [generalId].concat(state.singleDraft.aiGenerals.slice(0, size - 1));
        state.localGame = createGameState(lobbyPlayers, generalIds, size, "single", state.singleDraft.format, state.singleDraft.battleMode);
        state.singleDraft = null;
        state.screen = "game";
        resetSelection();
        render();
        scheduleAiIfNeeded();
    }
    function exitLocalGame() {
        state.localGame = null;
        state.singleDraft = null;
        state.screen = "home";
        clearTimeout(state.aiTimer);
        resetSelection();
        render();
    }

    async function createRoom(capacity, formatId, battleModeId) {
        const ready = await ensureRealtimeReady();
        if (!ready.ok) {
            showToast(ready.message);
        }
    }

    async function joinRoom(roomCode) {
        const ready = await ensureRealtimeReady();
        if (!ready.ok) {
            showToast(ready.message);
        }
    }

    function enterRoom(code) {
        if (state.roomListener) {
            window.database.ref(`rooms/${state.roomCode}`).off("value", state.roomListener);
            state.roomListener = null;
        }
        state.roomCode = code;
        state.room = null;
        state.screen = "lobby";
        resetSelection();
        const listener = (snapshot) => {
            const room = snapshot.val();
            state.room = room;
            if (!room) {
                state.roomCode = null;
                state.screen = "home";
                render();
                showToast("房间已关闭。");
                return;
            }
            state.screen = room.status === "playing" || room.status === "finished" ? "game" : "lobby";
            sanitizeUiForCurrentState();
            render();
        };
        state.roomListener = listener;
        window.database.ref(`rooms/${code}`).on("value", listener);
        window.database.ref(`rooms/${code}/players/${state.profile.uid}/connected`).onDisconnect().set(false);
        window.database.ref(`rooms/${code}/players/${state.profile.uid}/connected`).set(true);
        render();
    }

    async function createRoom(capacity, formatId, battleModeId) {
        const ready = await ensureRealtimeReady();
        if (!ready.ok) {
            showToast(ready.message);
            return;
        }
        saveProfile({ ...state.profile, name: sanitizeName(state.profile.name) });
        setBusy("正在创建房间...");
        try {
            for (let attempt = 0; attempt < 6; attempt += 1) {
                const code = randomRoomCode();
                const result = await runTransaction(`rooms/${code}`, (current) => {
                    if (current) {
                        return;
                    }
                    return buildRoomObject(code, capacity, formatId, battleModeId);
                });
                if (result.committed) {
                    const entered = await enterRoom(code);
                    if (!entered) {
                        return;
                    }
                    clearBusy();
                    showToast(`房间 ${code} 已创建。`);
                    return;
                }
            }
            showToast("创建房间失败，请重试。");
        } catch (error) {
            console.error(error);
            showToast(getRealtimeErrorText("创建房间", error));
        } finally {
            clearBusy();
        }
    }

    async function joinRoom(roomCode) {
        const ready = await ensureRealtimeReady();
        if (!ready.ok) {
            showToast(ready.message);
            return;
        }
        const code = roomCode.trim().toUpperCase();
        if (!code) {
            showToast("请输入房间号。");
            return;
        }
        saveProfile({ ...state.profile, name: sanitizeName(state.profile.name) });
        setBusy("正在加入房间...");
        let reason = "";
        try {
            const result = await runTransaction(`rooms/${code}`, (room) => {
                if (!room) {
                    reason = "房间不存在。";
                    return;
                }
                if (room.status !== "lobby") {
                    reason = "房间已开始游戏或不在大厅状态。";
                    return;
                }
                room.players = room.players || {};
                if (room.players[state.profile.uid]) {
                    room.players[state.profile.uid].connected = true;
                    room.players[state.profile.uid].name = state.profile.name;
                    return room;
                }
                if (Object.keys(room.players).length >= room.capacity) {
                    reason = "房间已满。";
                    return;
                }
                room.players[state.profile.uid] = {
                    uid: state.profile.uid,
                    name: state.profile.name,
                    seat: Object.keys(room.players).length,
                    isHost: false,
                    connected: true
                };
                room.updatedAt = Date.now();
                normalizeRoomPlayers(room);
                return room;
            });
            if (!result.committed) {
                showToast(reason || "加入房间失败。");
                return;
            }
            const entered = await enterRoom(code);
            if (!entered) {
                return;
            }
            showToast(`已加入房间 ${code}。`);
        } catch (error) {
            console.error(error);
            showToast(getRealtimeErrorText("加入房间", error));
        } finally {
            clearBusy();
        }
    }

    async function enterRoom(code) {
        const ready = await ensureRealtimeReady();
        if (!ready.ok) {
            showToast(ready.message);
            return false;
        }
        if (state.roomListener) {
            window.database.ref(`rooms/${state.roomCode}`).off("value", state.roomListener);
            state.roomListener = null;
        }
        const roomRef = window.database.ref(`rooms/${code}`);
        const connectedRef = window.database.ref(`rooms/${code}/players/${state.profile.uid}/connected`);
        state.roomCode = code;
        state.room = null;
        state.screen = "lobby";
        resetSelection();
        const listener = (snapshot) => {
            const room = snapshot.val();
            state.room = room;
            if (!room) {
                state.roomCode = null;
                state.screen = "home";
                render();
                showToast("房间已关闭。");
                return;
            }
            state.screen = room.status === "playing" || room.status === "finished" ? "game" : "lobby";
            sanitizeUiForCurrentState();
            render();
        };
        state.roomListener = listener;
        roomRef.on("value", listener, (error) => {
            console.error(error);
            roomRef.off("value", listener);
            if (state.roomCode === code) {
                state.roomListener = null;
                state.roomCode = null;
                state.room = null;
                state.screen = "home";
                render();
            }
            showToast(getRealtimeErrorText("读取房间", error));
        });
        try {
            await connectedRef.onDisconnect().set(false);
            await connectedRef.set(true);
        } catch (error) {
            console.error(error);
            roomRef.off("value", listener);
            state.roomListener = null;
            state.roomCode = null;
            state.room = null;
            state.screen = "home";
            render();
            showToast(getRealtimeErrorText("进入房间", error));
            return false;
        }
        render();
        return true;
    }

    async function leaveRoom() {
        if (!state.roomCode || !window.database) {
            state.roomCode = null;
            state.room = null;
            state.screen = "home";
            render();
            return;
        }
        const code = state.roomCode;
        try {
            await runTransaction(`rooms/${code}`, (room) => {
                if (!room) {
                    return room;
                }
                room.players = room.players || {};
                if (room.status === "lobby" || room.status === "selecting") {
                    delete room.players[state.profile.uid];
                    if (Object.keys(room.players).length === 0) {
                        return null;
                    }
                    if (room.status === "selecting") {
                        room.status = "lobby";
                        room.selection = null;
                    }
                    normalizeRoomPlayers(room);
                    room.updatedAt = Date.now();
                    return room;
                }
                if (room.players[state.profile.uid]) {
                    room.players[state.profile.uid].connected = false;
                }
                room.updatedAt = Date.now();
                return room;
            });
        } catch (error) {
            console.error(error);
        }
        if (state.roomListener) {
            window.database.ref(`rooms/${code}`).off("value", state.roomListener);
            state.roomListener = null;
        }
        state.roomCode = null;
        state.room = null;
        state.screen = "home";
        resetSelection();
        render();
    }

    async function startRoomDraft() {
        if (!state.roomCode || !state.room) {
            return;
        }
        const players = getOrderedRoomPlayers(state.room);
        if (players.length !== state.room.capacity) {
            showToast("房间人数未满。");
            return;
        }
        let reason = "";
        setBusy("正在发放武将...");
        try {
            const result = await runTransaction(`rooms/${state.roomCode}`, (room) => {
                if (!room || room.status !== "lobby" || room.hostUid !== state.profile.uid) {
                    reason = "只有房主可以开始。";
                    return;
                }
                const orderedPlayers = getOrderedRoomPlayers(room);
                if (orderedPlayers.length !== room.capacity) {
                    reason = "人数未满。";
                    return;
                }
                const pool = shuffle(getGeneralPool(getRoomFormatId(room)).map((general) => general.id));
                const selection = {};
                orderedPlayers.forEach((player, index) => {
                    selection[player.uid] = {
                        candidates: pool.slice(index * CANDIDATES_PER_PLAYER, index * CANDIDATES_PER_PLAYER + CANDIDATES_PER_PLAYER),
                        chosen: null
                    };
                });
                room.status = "selecting";
                room.selection = selection;
                room.updatedAt = Date.now();
                return room;
            });
            if (!result.committed) {
                showToast(reason || "发放武将失败。");
            }
        } catch (error) {
            console.error(error);
            showToast("发放武将失败。");
        } finally {
            clearBusy();
        }
    }

    async function chooseRoomGeneral(generalId) {
        if (!state.roomCode || !state.room || !state.room.selection) {
            return;
        }
        let reason = "";
        try {
            const result = await runTransaction(`rooms/${state.roomCode}`, (room) => {
                if (!room || room.status !== "selecting") {
                    reason = "当前不在选将阶段。";
                    return;
                }
                const personal = room.selection[state.profile.uid];
                if (!personal) {
                    reason = "没有找到你的选将信息。";
                    return;
                }
                if (!personal.candidates.includes(generalId)) {
                    reason = "这个武将不在你的候选列表中。";
                    return;
                }
                personal.chosen = generalId;
                const everyoneChosen = Object.values(room.selection).every((entry) => entry.chosen);
                if (everyoneChosen) {
                    const orderedPlayers = getOrderedRoomPlayers(room).map((player) => ({
                        uid: player.uid,
                        name: player.name,
                        connected: player.connected !== false,
                        isAI: false
                    }));
                    const generals = orderedPlayers.map((player) => room.selection[player.uid].chosen);
                    room.game = createGameState(
                        orderedPlayers,
                        generals,
                        room.capacity,
                        "multi",
                        getRoomFormatId(room),
                        getRoomBattleModeId(room)
                    );
                    room.status = "playing";
                    room.selection = null;
                }
                room.updatedAt = Date.now();
                return room;
            });
            if (!result.committed) {
                showToast(reason || "选将失败。");
            }
        } catch (error) {
            console.error(error);
            showToast("选将失败。");
        }
    }

    async function applyRoomAction(action) {
        if (!state.roomCode || !state.room) {
            return;
        }
        let reason = "";
        try {
            await runTransaction(`rooms/${state.roomCode}`, (room) => {
                if (!room || !room.game) {
                    reason = "房间内没有进行中的牌局。";
                    return;
                }
                const seat = room.game.players.findIndex((player) => player.uid === state.profile.uid);
                if (seat === -1) {
                    reason = "未找到你的座位。";
                    return;
                }
                const result = applyGameAction(room.game, seat, action);
                if (!result.ok) {
                    reason = result.message;
                    return;
                }
                room.updatedAt = Date.now();
                if (room.players && room.players[state.profile.uid]) {
                    room.players[state.profile.uid].connected = true;
                }
                return room;
            });
            if (reason) {
                showToast(reason);
            }
        } catch (error) {
            console.error(error);
            showToast("联机操作失败。");
        }
    }

    function dispatchAction(action) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return;
        }
        if (game.mode === "single") {
            const result = applyGameAction(state.localGame, localSeat, action);
            if (!result.ok) {
                showToast(result.message);
                return;
            }
            resetSelection();
            render();
            scheduleAiIfNeeded();
            return;
        }
        applyRoomAction(action);
        resetSelection();
        render();
    }

    function getPendingSelectionLimit(game, localSeat) {
        if (!game || !game.pending || game.pending.seat !== localSeat) {
            return 1;
        }
        if (game.pending.type === "discard") {
            return game.pending.count;
        }
        if (game.pending.type === "rescue") {
            return 1;
        }
        return game.pending.required;
    }

    function toggleCardSelection(cardId) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return;
        }
        const hand = game.players[localSeat].hand;
        if (!hand.some((card) => card.id === cardId)) {
            return;
        }
        if (game.pending && game.pending.seat === localSeat) {
            const limit = getPendingSelectionLimit(game, localSeat);
            if (state.ui.selectedCardIds.includes(cardId)) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.filter((id) => id !== cardId);
            } else if (state.ui.selectedCardIds.length < limit) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.concat(cardId);
            } else {
                state.ui.selectedCardIds = state.ui.selectedCardIds.slice(1).concat(cardId);
            }
            render();
            return;
        }
        const usage = state.ui.pendingUsage;
        if (usage && usage.type === "skill" && usage.skillId === "zhiheng") {
            if (state.ui.selectedCardIds.includes(cardId)) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.filter((id) => id !== cardId);
            } else if (state.ui.selectedCardIds.length < 2) {
                state.ui.selectedCardIds = state.ui.selectedCardIds.concat(cardId);
            }
            render();
            return;
        }
        if (usage && usage.type === "skill" && (usage.skillId === "rende" || usage.skillId === "qingnang")) {
            state.ui.selectedCardIds = state.ui.selectedCardIds.includes(cardId) ? [] : [cardId];
            render();
            return;
        }
        state.ui.selectedCardIds = state.ui.selectedCardIds.includes(cardId) ? [] : [cardId];
        state.ui.pendingUsage = null;
        state.ui.selectedTargets = [];
        render();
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
        state.ui.pendingUsage = {
            type: "card",
            cardId,
            asCard,
            needsTarget: !["tao", "nanman", "wanjian", "wuzhong"].includes(asCard)
        };
        state.ui.selectedTargets = [];
        render();
    }

    function activateSkill(skillId) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        const rule = game && localSeat !== null ? getSkillRule(game, localSeat, skillId) : { minCards: 0 };
        state.ui.pendingUsage = { type: "skill", skillId };
        state.ui.selectedTargets = [];
        if (rule.minCards === 0) {
            state.ui.selectedCardIds = [];
        }
        render();
    }

    function getTargetableSeats(game, localSeat) {
        if (!game || localSeat === null) {
            return [];
        }
        const usage = state.ui.pendingUsage;
        if (!usage) {
            return [];
        }
        if (usage.type === "card") {
            return usage.needsTarget ? getValidTargetSeats(game, localSeat, usage.asCard) : [];
        }
        if (usage.skillId === "rende") {
            return game.players.filter((player) => player.alive && player.seat !== localSeat).map((player) => player.seat);
        }
        if (usage.skillId === "qingnang") {
            return game.players.filter((player) => player.alive && player.hp < player.maxHp).map((player) => player.seat);
        }
        return [];
    }

    function toggleTarget(seat) {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!getTargetableSeats(game, localSeat).includes(seat)) {
            return;
        }
        if (game && game.pending && game.pending.seat === localSeat && game.pending.type === "auto-play-target") {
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
            return;
        }
        const usage = state.ui.pendingUsage;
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
                return;
            }
        }
        state.ui.selectedTargets = [seat];
        render();
    }

    function buildActionFromSelection() {
        const game = getCurrentGame();
        const localSeat = getLocalSeat(game);
        if (!game || localSeat === null) {
            return null;
        }
        if (game.pending && game.pending.seat === localSeat) {
            if (game.pending.type === "discard") {
                return state.ui.selectedCardIds.length === game.pending.count ? { type: "discard", cardIds: state.ui.selectedCardIds.slice() } : null;
            }
            if (game.pending.type === "rescue") {
                return state.ui.selectedCardIds.length === 1 ? { type: "rescue", cardId: state.ui.selectedCardIds[0] } : null;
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
        if (usage.skillId === "zhiheng" && state.ui.selectedCardIds.length >= 1 && state.ui.selectedCardIds.length <= 2) {
            return { type: "activateSkill", skillId: "zhiheng", cardIds: state.ui.selectedCardIds.slice() };
        }
        if (usage.skillId === "kurou") {
            return { type: "activateSkill", skillId: "kurou" };
        }
        if (usage.skillId === "rende" && state.ui.selectedCardIds.length === 1 && state.ui.selectedTargets.length === 1) {
            return { type: "activateSkill", skillId: "rende", cardIds: state.ui.selectedCardIds.slice(), targetSeat: state.ui.selectedTargets[0] };
        }
        if (usage.skillId === "qingnang" && state.ui.selectedCardIds.length === 1 && state.ui.selectedTargets.length === 1) {
            return { type: "activateSkill", skillId: "qingnang", cardIds: state.ui.selectedCardIds.slice(), targetSeat: state.ui.selectedTargets[0] };
        }
        return null;
    }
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
