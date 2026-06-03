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
