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
