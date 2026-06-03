(function () {
    "use strict";

    window.SGS = window.SGS || {};

    const {
        MAX_LOG,
        CARD_META,
        IDENTITY_LABELS,
        HEARTHSTONE_SKILL_IDS,
        createId,
        shuffle,
        buildDeck,
        createGamePlayers,
        hasSkill,
        freshTurnFlags,
        isRed,
        isBlack,
        normalizeBattleModeId,
        getBattleModeConfig,
        getIdentityAttitudeValue
    } = window.SGS;

    function getGameHsState(game) {
        if (!game.hearthstone) {
            game.hearthstone = {
                activeHandSwap: null,
                usedCardTypes: { basic: 0, trick: 0, equip: 0 },
                nextShaDamageBonus: 0,
                reassemblyWatchers: [],
                octosariDeathrattle: null,
                autoQueue: [],
                pendingTurnFinishSeat: null
            };
        }
        if (typeof game.hearthstone.pendingTurnFinishSeat !== "number" && game.hearthstone.pendingTurnFinishSeat !== null) {
            game.hearthstone.pendingTurnFinishSeat = null;
        }
        return game.hearthstone;
    }

    function getGameBattleMode(game) {
        const requestedMode = game && game.battleMode ? game.battleMode : "identity";
        const normalizedMode = normalizeBattleModeId(requestedMode);
        const fixedCapacity = getBattleModeConfig(normalizedMode).fixedCapacity;
        if (fixedCapacity && game && game.capacity !== fixedCapacity) {
            return "identity";
        }
        return normalizedMode;
    }

    function getPlayerHsState(player) {
        if (!player.hearthstone) {
            player.hearthstone = {
                shields: [],
                frozenCardIds: [],
                frozenCardMeta: {},
                extraWeapons: [],
                lowRoarTargetSeat: null,
                nextTurnCardUseLimit: null,
                cardUseLimit: null,
                nextTurnHandLimitAdjust: 0,
                handLimitAdjust: 0,
                overloadDebt: 0,
                nextDamageImmuneTurnSeat: null,
                shaUntargetableTurnSeat: null,
                hagathaHex: null,
                bottledLightning: null,
                guldanHandCurse: null,
                corruptionCurse: null,
                guldanHandBurnActive: false,
                corruptionNoHealActive: false,
                guldanSoulSplitPendingDraw: 0,
                felFireCards: [],
                marrowgarSkipTurn: false,
                cthunShatterCount: 0,
                cthunEyeChargeCount: 0,
                cthunAssembled: false,
                nzothSinkCards: [],
                nzothEssenceSuit: null,
                nzothAwakenActive: false,
                nzothAwakenUsed: false,
                azsharaRelicsOwned: [],
                toxicMistSources: [],
                ghostPlayActive: false,
                deathResolved: false,
                fireEyeCards: [],
                faithCards: [],
                faithBorrowedCardIds: [],
                faithUsed: false,
                twinspellCards: [],
                twinspellBorrowedCardIds: [],
                tessUsedDiscard: [],
                silasMoonRound: 0,
                silasNextRepeat: false,
                silasNextShaBuff: false,
                silasRescueReady: false,
                zyrellaMode: null,
                resurrectionArmorRound: 0,
                resurrectionArmorOffTurnDamage: 0,
                blastShieldDodgeRound: 0,
                cloudShieldReady: false
            };
        }
        if (!player.hearthstone.frozenCardMeta || typeof player.hearthstone.frozenCardMeta !== "object") {
            player.hearthstone.frozenCardMeta = {};
        }
        if (!Array.isArray(player.hearthstone.extraWeapons)) {
            player.hearthstone.extraWeapons = [];
        }
        if (!Array.isArray(player.hearthstone.felFireCards)) {
            player.hearthstone.felFireCards = [];
        }
        if (typeof player.hearthstone.guldanSoulSplitPendingDraw !== "number") {
            player.hearthstone.guldanSoulSplitPendingDraw = 0;
        }
        if (typeof player.hearthstone.cthunShatterCount !== "number") {
            player.hearthstone.cthunShatterCount = 0;
        }
        if (typeof player.hearthstone.cthunEyeChargeCount !== "number") {
            player.hearthstone.cthunEyeChargeCount = 0;
        }
        if (typeof player.hearthstone.cthunAssembled !== "boolean") {
            player.hearthstone.cthunAssembled = false;
        }
        if (typeof player.hearthstone.yoggGuardShanCount !== "number") {
            player.hearthstone.yoggGuardShanCount = 0;
        }
        if (typeof player.hearthstone.yoggGuardCounterCount !== "number") {
            player.hearthstone.yoggGuardCounterCount = 0;
        }
        if (typeof player.hearthstone.yoggAwakened !== "boolean") {
            player.hearthstone.yoggAwakened = false;
        }
        if (typeof player.hearthstone.yoggWheelActive !== "boolean") {
            player.hearthstone.yoggWheelActive = false;
        }
        if (typeof player.hearthstone.magtheridonAwakened !== "boolean") {
            player.hearthstone.magtheridonAwakened = false;
        }
        if (typeof player.hearthstone.magtheridonImmuneActive !== "boolean") {
            player.hearthstone.magtheridonImmuneActive = false;
        }
        if (typeof player.hearthstone.magtheridonDamageRound !== "number") {
            player.hearthstone.magtheridonDamageRound = 0;
        }
        if (typeof player.hearthstone.magtheridonAbyssUsed !== "boolean") {
            player.hearthstone.magtheridonAbyssUsed = false;
        }
        if (typeof player.hearthstone.kazzakBladeCount !== "number") {
            player.hearthstone.kazzakBladeCount = 0;
        }
        if (typeof player.hearthstone.kazzakShadowUsed !== "boolean") {
            player.hearthstone.kazzakShadowUsed = false;
        }
        if (typeof player.hearthstone.kazzakSoulUsed !== "boolean") {
            player.hearthstone.kazzakSoulUsed = false;
        }
        if (typeof player.hearthstone.jaraxxusAshSourceSeat !== "number" && player.hearthstone.jaraxxusAshSourceSeat !== null) {
            player.hearthstone.jaraxxusAshSourceSeat = null;
        }
        if (typeof player.hearthstone.kaelthasMarkedSeat !== "number" && player.hearthstone.kaelthasMarkedSeat !== null) {
            player.hearthstone.kaelthasMarkedSeat = null;
        }
        if (typeof player.hearthstone.kaelthasMarkedCardId !== "string" && player.hearthstone.kaelthasMarkedCardId !== null) {
            player.hearthstone.kaelthasMarkedCardId = null;
        }
        if (!Array.isArray(player.hearthstone.nzothSinkCards)) {
            player.hearthstone.nzothSinkCards = [];
        }
        if (typeof player.hearthstone.nzothEssenceSuit !== "string" && player.hearthstone.nzothEssenceSuit !== null) {
            player.hearthstone.nzothEssenceSuit = null;
        }
        if (typeof player.hearthstone.nzothAwakenActive !== "boolean") {
            player.hearthstone.nzothAwakenActive = false;
        }
        if (typeof player.hearthstone.nzothAwakenUsed !== "boolean") {
            player.hearthstone.nzothAwakenUsed = false;
        }
        if (!Array.isArray(player.hearthstone.azsharaRelicsOwned)) {
            player.hearthstone.azsharaRelicsOwned = [];
        }
        if (typeof player.hearthstone.marrowgarSkipTurn !== "boolean") {
            player.hearthstone.marrowgarSkipTurn = false;
        }
        if (!player.hearthstone.hagathaHex || typeof player.hearthstone.hagathaHex !== "object") {
            player.hearthstone.hagathaHex = null;
        }
        if (!player.hearthstone.bottledLightning || typeof player.hearthstone.bottledLightning !== "object") {
            player.hearthstone.bottledLightning = null;
        }
        if (!player.hearthstone.guldanHandCurse || typeof player.hearthstone.guldanHandCurse !== "object") {
            player.hearthstone.guldanHandCurse = null;
        }
        if (!player.hearthstone.corruptionCurse || typeof player.hearthstone.corruptionCurse !== "object") {
            player.hearthstone.corruptionCurse = null;
        }
        if (typeof player.hearthstone.guldanHandBurnActive !== "boolean") {
            player.hearthstone.guldanHandBurnActive = false;
        }
        if (typeof player.hearthstone.corruptionNoHealActive !== "boolean") {
            player.hearthstone.corruptionNoHealActive = false;
        }
        if (typeof player.hearthstone.resurrectionArmorRound !== "number") {
            player.hearthstone.resurrectionArmorRound = 0;
        }
        if (typeof player.hearthstone.resurrectionArmorOffTurnDamage !== "number") {
            player.hearthstone.resurrectionArmorOffTurnDamage = 0;
        }
        if (typeof player.hearthstone.blastShieldDodgeRound !== "number") {
            player.hearthstone.blastShieldDodgeRound = 0;
        }
        if (typeof player.hearthstone.cloudShieldReady !== "boolean") {
            player.hearthstone.cloudShieldReady = false;
        }
        return player.hearthstone;
    }

    const SUIT_ORDER = ["spade", "heart", "club", "diamond"];
    const CTHUN_SHATTER_CARD_TYPES = [
        { name: "hs_cthun_heart", suit: "heart" },
        { name: "hs_cthun_eye", suit: "spade" },
        { name: "hs_cthun_torso", suit: "diamond" },
        { name: "hs_cthun_mouth", suit: "club" }
    ];
    const CTHUN_SHATTER_CARD_IDS = CTHUN_SHATTER_CARD_TYPES.map((entry) => entry.name);
    const AZSHARA_RELIC_CARD_IDS = ["hs_azshara_tideblade", "hs_azshara_tome", "hs_azshara_pearl"];

    function createVirtualCard(cardName, suit = "spade", number = 1) {
        return {
            id: createId(cardName),
            name: cardName,
            suit,
            number,
            color: suit === "heart" || suit === "diamond" ? "red" : "black"
        };
    }

    function isCthunShatterCard(cardName) {
        return CTHUN_SHATTER_CARD_IDS.includes(cardName);
    }

    function getCthunOwnerSeat(game, card, fallbackSeat = null) {
        if (card && typeof card.cthunOwnerSeat === "number" && game.players[card.cthunOwnerSeat]) {
            return card.cthunOwnerSeat;
        }
        if (typeof fallbackSeat === "number" && game.players[fallbackSeat] && hasSkill(game.players[fallbackSeat], HEARTHSTONE_SKILL_IDS.cthunShatter)) {
            return fallbackSeat;
        }
        const owner = game.players.find((player) => player && hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunShatter));
        return owner ? owner.seat : null;
    }

    function progressCthunAssembly(game, ownerSeat) {
        const owner = typeof ownerSeat === "number" ? game.players[ownerSeat] : null;
        if (!owner) {
            return;
        }
        const hsState = getPlayerHsState(owner);
        hsState.cthunShatterCount = (hsState.cthunShatterCount || 0) + 1;
        logEvent(game, `${owner.name} resolves a Shatter (${hsState.cthunShatterCount}/4).`);
        if (!hsState.cthunAssembled && hsState.cthunShatterCount >= 4) {
            hsState.cthunAssembled = true;
            queueAutoEffect(game, { type: "cthun-assemble", seat: ownerSeat });
            logEvent(game, `${owner.name}'s C'Thun is assembled.`);
        }
    }

    function resolveCthunShatterEffect(game, card, triggerSeat = null, triggerText = "draw") {
        if (!card || !isCthunShatterCard(card.name)) {
            return false;
        }
        const ownerSeat = getCthunOwnerSeat(game, card, triggerSeat);
        const owner = typeof ownerSeat === "number" ? game.players[ownerSeat] : null;
        if (!owner) {
            return true;
        }
        logEvent(game, `${CARD_META[card.name].label} resolves from ${triggerText}.`);
        progressCthunAssembly(game, ownerSeat);
        if (card.name === "hs_cthun_heart") {
            owner.maxHp += 1;
            logEvent(game, `${owner.name} gains +1 max HP from [${CARD_META[card.name].label}].`);
            recoverHp(game, ownerSeat, 1, ownerSeat);
            return true;
        }
        if (card.name === "hs_cthun_eye") {
            const created = Array.from({ length: 3 }, (_, index) => Object.assign(
                createVirtualCard("hs_charge", SUIT_ORDER[index % SUIT_ORDER.length], 11 - index),
                { cthunOwnerSeat: ownerSeat, cthunEyeCharge: true }
            ));
            gainCards(game, ownerSeat, created, "cthun-eye");
            const hsState = getPlayerHsState(owner);
            hsState.cthunEyeChargeCount = (hsState.cthunEyeChargeCount || 0) + 3;
            logEvent(game, `${owner.name} gains 3 distant Charges from [${CARD_META[card.name].label}].`);
            return true;
        }
        if (card.name === "hs_cthun_torso") {
            recoverHp(game, ownerSeat, 2, ownerSeat);
            return true;
        }
        if (card.name === "hs_cthun_mouth") {
            drawCards(game, ownerSeat, 3);
            return true;
        }
        return true;
    }

    function isGhostPlayActive(player) {
        return Boolean(player && player.hearthstone && player.hearthstone.ghostPlayActive);
    }

    function canPlayerAct(player) {
        return Boolean(player && (player.alive || isGhostPlayActive(player)));
    }

    function hasReachedCardUseLimit(game, seat) {
        const player = game.players[seat];
        if (!player || !game.turn || game.turn.currentSeat !== seat || isGhostPlayActive(player)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        return typeof hsState.cardUseLimit === "number" && (player.turnFlags.cardsUsed || 0) >= hsState.cardUseLimit;
    }

    function getPendingTargetSeat(pending) {
        if (!pending) {
            return null;
        }
        if (typeof pending.targetSeat === "number") {
            return pending.targetSeat;
        }
        if (typeof pending.seat === "number" && (pending.type === "sha-response" || pending.type === "duel-response" || pending.type === "lokara-response")) {
            return pending.seat;
        }
        return null;
    }

    function canResumePending(game, pending) {
        if (!pending) {
            return false;
        }
        const targetSeat = getPendingTargetSeat(pending);
        if (typeof targetSeat !== "number") {
            return true;
        }
        return Boolean(game.players[targetSeat] && game.players[targetSeat].alive);
    }

    function chooseZyrellaMode(game, seat) {
        const player = game.players[seat];
        if (!player || !hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaHolyTouch) || !hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaVoidSpike)) {
            return null;
        }
        const hasHealingCard = player.hand.some((card) => getCardSourceName(card.name) === "tao" || card.name === "hs_linked_heal");
        const hasEnemy = game.players.some((target) => target.alive && getAttitude(game, seat, target.seat) < 0);
        if (hasHealingCard && hasEnemy) {
            return "void";
        }
        return player.hp < player.maxHp ? "holy" : "holy";
    }

    function prepareZyrellaModeForTurn(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        const hsState = getPlayerHsState(player);
        hsState.zyrellaMode = chooseZyrellaMode(game, seat);
        if (hsState.zyrellaMode === "holy") {
            logEvent(game, `${player.name} chooses Holy Touch for this turn.`);
        } else if (hsState.zyrellaMode === "void") {
            logEvent(game, `${player.name} chooses Void Spike for this turn.`);
        }
    }

    function isZyrellaModeActive(game, seat, mode) {
        const player = game.players[seat];
        if (!player || !player.alive || !game.turn || game.turn.currentSeat !== seat) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (mode === "holy") {
            return hsState.zyrellaMode === "holy" && hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaHolyTouch);
        }
        if (mode === "void") {
            return hsState.zyrellaMode === "void" && hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaVoidSpike);
        }
        return false;
    }

    function triggerZyrellaVoidSpike(game, seat, recoveredAmount) {
        if (!isZyrellaModeActive(game, seat, "void") || recoveredAmount <= 0) {
            return;
        }
        const player = game.players[seat];
        logEvent(game, "Hearthstone event.");
        game.players.forEach((target) => {
            if (!target.alive || target.seat === seat) {
                return;
            }
            dealDamage(game, seat, target.seat, recoveredAmount, "铏氱┖涔嬪埡");
        });
    }

    function getEquippedWeapons(player) {
        if (!player || !player.equipment) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        const weapons = [];
        if (player.equipment.weapon) {
            weapons.push(player.equipment.weapon);
        }
        if (Array.isArray(hsState.extraWeapons) && hsState.extraWeapons.length > 0) {
            weapons.push(...hsState.extraWeapons.filter(Boolean));
        }
        return weapons;
    }

    function getEquippedArmor(player) {
        if (!player || !player.equipment) {
            return null;
        }
        return player.equipment.armor || null;
    }

    function getEquippedMounts(player) {
        if (!player || !player.equipment) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        const mounts = [];
        if (player.equipment.mount) {
            mounts.push(player.equipment.mount);
        }
        if (Array.isArray(hsState.mounts) && hsState.mounts.length > 0) {
            mounts.push(...hsState.mounts.filter(Boolean));
        }
        return mounts;
    }

    function getAllEquippedCards(player) {
        const equipped = getEquippedWeapons(player).slice();
        const armor = getEquippedArmor(player);
        if (armor) {
            equipped.push(armor);
        }
        const mounts = getEquippedMounts(player);
        if (mounts.length > 0) {
            equipped.push(...mounts);
        }
        return equipped;
    }

    function setEquippedWeapons(player, weapons) {
        if (!player || !player.equipment) {
            return;
        }
        const hsState = getPlayerHsState(player);
        const normalized = (weapons || []).filter(Boolean);
        player.equipment.weapon = normalized[0] || null;
        hsState.extraWeapons = normalized.slice(1);
    }

    function removeEquippedWeaponById(player, cardId) {
        if (!player || !cardId) {
            return null;
        }
        const weapons = getEquippedWeapons(player);
        const index = weapons.findIndex((card) => card && card.id === cardId);
        if (index === -1) {
            return null;
        }
        const [removed] = weapons.splice(index, 1);
        setEquippedWeapons(player, weapons);
        return removed || null;
    }

    function removeEquippedArmorById(player, cardId) {
        if (!player || !player.equipment || !cardId) {
            return null;
        }
        const armor = getEquippedArmor(player);
        if (!armor || armor.id !== cardId) {
            return null;
        }
        player.equipment.armor = null;
        return armor;
    }

    function setEquippedMounts(player, mounts) {
        if (!player || !player.equipment) {
            return;
        }
        const hsState = getPlayerHsState(player);
        const normalized = (mounts || []).filter(Boolean);
        player.equipment.mount = normalized[0] || null;
        hsState.mounts = normalized.slice(1);
    }

    function removeEquippedMountById(player, cardId) {
        if (!player || !cardId) {
            return null;
        }
        const mounts = getEquippedMounts(player);
        const index = mounts.findIndex((card) => card && card.id === cardId);
        if (index === -1) {
            return null;
        }
        const [removed] = mounts.splice(index, 1);
        setEquippedMounts(player, mounts);
        return removed || null;
    }

    function takeWeaponFromPlayer(player) {
        if (!player) {
            return null;
        }
        const weapons = getEquippedWeapons(player);
        if (weapons.length === 0) {
            return null;
        }
        const removed = weapons.shift();
        setEquippedWeapons(player, weapons);
        return removed || null;
    }

    function takeArmorFromPlayer(player) {
        if (!player || !player.equipment || !player.equipment.armor) {
            return null;
        }
        const removed = player.equipment.armor;
        player.equipment.armor = null;
        return removed || null;
    }

    function takeEquipmentFromPlayer(player) {
        return takeWeaponFromPlayer(player) || takeArmorFromPlayer(player);
    }

    function getWeaponRange(card) {
        return card && CARD_META[card.name] && CARD_META[card.name].range ? CARD_META[card.name].range : 1;
    }

    function getEquippedWeaponByName(player, cardName) {
        return getEquippedWeapons(player).find((card) => card && card.name === cardName) || null;
    }

    function hasEquippedWeaponNamed(player, cardName) {
        return Boolean(getEquippedWeaponByName(player, cardName));
    }

    function hasEquippedArmorNamed(player, cardName) {
        const armor = getEquippedArmor(player);
        return Boolean(armor && armor.name === cardName);
    }

    function prepareEquippedCardState(card) {
        if (!card) {
            return card;
        }
        if (card.name === "hs_tower_shield" && typeof card.towerShieldGuardRemaining !== "number") {
            card.towerShieldGuardRemaining = 4;
        }
        if (card.name === "hs_azzinoth_shield" && typeof card.azzinothShieldChargesRemaining !== "number") {
            card.azzinothShieldChargesRemaining = 2;
        }
        if (card.name === "hs_frozen_guard" && !Array.isArray(card.frozenShieldBlockedSuits)) {
            card.frozenShieldBlockedSuits = ["heart", "spade", "club"];
        }
        return card;
    }

    function getPlayerHandLimit(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return 0;
        }
        let limit = Math.max(player.hp, 0);
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.patchwerkDullness)) {
            limit = 4;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.vardisInfuse)) {
            limit = 12;
        }
        return Math.max(0, limit + (getPlayerHsState(player).handLimitAdjust || 0));
    }

    function getEffectiveShaLimit(game, seat) {
        if (!game.turn || game.turn.currentSeat !== seat) {
            return 0;
        }
        const player = game.players[seat];
        if (!player) {
            return 0;
        }
        if (hasEquippedWeaponNamed(player, "hs_susas")) {
            return Number.MAX_SAFE_INTEGER;
        }
        let limit = game.turn.shaLimit || 1;
        if (hasEquippedWeaponNamed(player, "hs_sulfuras")) {
            limit += 1;
        }
        return limit;
    }

    function equipWeaponCard(game, seat, weaponCard, sourceText = "") {
        const player = game.players[seat];
        if (!player || !weaponCard) {
            return [];
        }
        prepareEquippedCardState(weaponCard);
        const weapons = getEquippedWeapons(player);
        const limit = hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarBones) ? 2 : 1;
        if (limit <= 1) {
            setEquippedWeapons(player, [weaponCard]);
            if (weapons.length > 0) {
                moveCardsToDiscard(game, weapons, seat, sourceText || "replace-weapon");
            }
            return weapons;
        }
        weapons.push(weaponCard);
        weapons.sort((a, b) => getWeaponRange(b) - getWeaponRange(a) || b.number - a.number);
        const kept = weapons.slice(0, limit);
        const discarded = weapons.slice(limit);
        setEquippedWeapons(player, kept);
        if (discarded.length > 0) {
            moveCardsToDiscard(game, discarded, seat, sourceText || "replace-weapon");
        }
        return discarded;
    }

    function equipArmorCard(game, seat, armorCard, sourceText = "") {
        const player = game.players[seat];
        if (!player || !player.equipment || !armorCard) {
            return null;
        }
        prepareEquippedCardState(armorCard);
        const previous = player.equipment.armor;
        player.equipment.armor = armorCard;
        if (previous) {
            moveCardsToDiscard(game, [previous], seat, sourceText || "replace-armor");
        }
        return previous || null;
    }

    function injectCthunShatters(game) {
        const owners = game.players.filter((player) => player && hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunShatter));
        if (owners.length === 0) {
            return;
        }
        const shatters = [];
        owners.forEach((owner) => {
            CTHUN_SHATTER_CARD_TYPES.forEach((type) => {
                for (let index = 0; index < 3; index += 1) {
                    shatters.push(Object.assign(
                        createVirtualCard(type.name, type.suit, index + 1),
                        { cthunOwnerSeat: owner.seat }
                    ));
                }
            });
        });
        game.deck = shuffle(game.deck.concat(shatters));
    }

    function addNzothSinkCards(game, seat, cards, sourceText = "") {
        const player = game.players[seat];
        if (!player || !player.alive || !Array.isArray(cards) || cards.length === 0) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        hsState.nzothSinkCards.push(...cards);
        if (sourceText) {
            logEvent(game, `${player.name} stores ${cards.length} card(s) as Sink from ${sourceText}.`);
        }
        return cards;
    }

    function captureCardsForNzoth(game, cards, ownerSeat, sourceText = "") {
        const validCards = (cards || []).filter(Boolean);
        if (validCards.length === 0) {
            return [];
        }
        if (typeof ownerSeat === "number") {
            const owner = game.players[ownerSeat];
            if (owner && owner.alive && hasSkill(owner, HEARTHSTONE_SKILL_IDS.nzothSink) && sourceText !== "闃典骸") {
                addNzothSinkCards(game, ownerSeat, validCards, sourceText || "sink");
                return [];
            }
        }
        const essenceOwner = game.players.find((player) => player && player.alive && getPlayerHsState(player).nzothEssenceSuit);
        if (!essenceOwner) {
            return validCards;
        }
        const essenceSuit = getPlayerHsState(essenceOwner).nzothEssenceSuit;
        const captured = validCards.filter((card) => card.suit === essenceSuit);
        if (captured.length > 0) {
            addNzothSinkCards(game, essenceOwner.seat, captured, `essence-${essenceSuit}`);
        }
        return validCards.filter((card) => card.suit !== essenceSuit);
    }

    function chooseBestAzsharaBottomPlan(game, seat, cards) {
        const scored = (cards || [])
            .map((card) => ({ card, score: scoreCardForSeat(game, seat, card) }))
            .sort((a, b) => b.score - a.score || b.card.number - a.card.number);
        const keep = scored.filter((entry, index) => entry.score >= 7 || index < 2).map((entry) => entry.card);
        const discard = cards.filter((card) => !keep.some((entry) => entry.id === card.id));
        return { keep, discard };
    }

    function applyAzsharaBottom(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.azsharaBottom) || game.deck.length === 0) {
            return;
        }
        const bottomCards = game.deck.splice(0, Math.min(3, game.deck.length));
        if (bottomCards.length === 0) {
            return;
        }
        const plan = chooseBestAzsharaBottomPlan(game, seat, bottomCards);
        if (plan.discard.length > 0) {
            game.discard.push(...plan.discard);
        }
        if (plan.keep.length > 0) {
            game.deck.push(...plan.keep.reverse());
        }
        logEvent(game, "Hearthstone event.");
    }

    function grantAzsharaRelic(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.azsharaRelic)) {
            return null;
        }
        const hsState = getPlayerHsState(player);
        const nextRelicId = AZSHARA_RELIC_CARD_IDS.find((cardId) => !hsState.azsharaRelicsOwned.includes(cardId));
        if (!nextRelicId) {
            return null;
        }
        hsState.azsharaRelicsOwned.push(nextRelicId);
        const relicCard = createVirtualCard(nextRelicId, SUIT_ORDER[hsState.azsharaRelicsOwned.length % SUIT_ORDER.length], 13 - hsState.azsharaRelicsOwned.length);
        gainCards(game, seat, [relicCard], "azshara-relic");
        logEvent(game, `${player.name} gains [${CARD_META[nextRelicId].label}] from Relic.`);
        return relicCard;
    }

    function findAnyActiveNzothAwaken(game) {
        return game.players.find((player) => player && player.alive && getPlayerHsState(player).nzothAwakenActive) || null;
    }

    function choosePreferredSuit(cards) {
        const counts = new Map();
        (cards || []).forEach((card) => {
            counts.set(card.suit, (counts.get(card.suit) || 0) + 1);
        });
        return SUIT_ORDER
            .slice()
            .sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0))[0] || "spade";
    }

    function chooseLowestValueCardIds(game, seat, count) {
        const player = game.players[seat];
        if (!player || count <= 0) {
            return [];
        }
        return player.hand
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, a) - scoreCardForSeat(game, seat, b) || a.number - b.number)
            .slice(0, count)
            .map((card) => card.id);
    }

    function chooseMostWoundedAllySeat(game, seat) {
        const source = game.players[seat];
        return game.players
            .filter((target) => target.alive && getAttitude(game, seat, target.seat) >= 0 && target.hp < target.maxHp)
            .sort((a, b) => (a.hp - b.hp) || (b.maxHp - a.maxHp) || (a.seat - b.seat))[0]?.seat ?? source?.seat ?? null;
    }

    function chooseBestAutoTargetsForCard(game, seat, cardName) {
        const meta = CARD_META[cardName];
        if (!meta || meta.targets === 0) {
            return [];
        }
        const validTargets = getValidTargetSeats(game, seat, cardName);
        if (validTargets.length === 0) {
            return [];
        }
        if (cardName === "hs_reckless_charge") {
            const primarySeat = chooseBestEnemySeats(game, seat, 1)[0] ?? validTargets[0];
            if (typeof primarySeat !== "number") {
                return [];
            }
            const forcedTargets = getValidTargetSeats(game, primarySeat, "sha")
                .filter((targetSeat) => targetSeat !== primarySeat)
                .sort((seatA, seatB) => {
                    const attitudeDelta = getAttitude(game, seat, seatA) - getAttitude(game, seat, seatB);
                    if (attitudeDelta !== 0) {
                        return attitudeDelta;
                    }
                    return game.players[seatA].hp - game.players[seatB].hp || seatA - seatB;
                });
            return forcedTargets.length > 0 ? [primarySeat, forcedTargets[0]] : [primarySeat];
        }
        if (isCardSource(cardName, "tao")) {
            const allySeat = chooseMostWoundedAllySeat(game, seat);
            return typeof allySeat === "number" && validTargets.includes(allySeat) ? [allySeat] : [validTargets[0]];
        }
        const preferred = chooseBestEnemySeats(game, seat, Math.max(1, meta.targets || 1), cardName === "guohe" || cardName === "shunshou");
        return preferred.length > 0 ? preferred.slice(0, meta.targets || 1) : validTargets.slice(0, meta.targets || 1);
    }

    function buildAutoPlayTargetPending(game, seat, cardName, options = {}) {
        const player = game.players[seat];
        const meta = CARD_META[cardName];
        if (!player || !meta || typeof meta.targets !== "number" || meta.targets <= 0) {
            return null;
        }
        const validTargets = getValidTargetSeats(game, seat, cardName);
        if (validTargets.length < meta.targets) {
            return null;
        }
        return {
            type: "auto-play-target",
            seat,
            playMode: options.playMode || "hand-card",
            cardId: options.cardId || null,
            cardName,
            requiredTargets: meta.targets,
            validTargets,
            sourceText: options.sourceText || "",
            autoEffect: options.autoEffect || null
        };
    }

    function playCardImmediatelyIfPossible(game, seat, card, options = {}) {
        if (!card) {
            return false;
        }
        const modes = getPlayableModesForCard(game, seat, card);
        if (modes.length === 0) {
            return false;
        }
        const rankedModes = modes.slice().sort((a, b) => {
            const aMeta = CARD_META[a];
            const bMeta = CARD_META[b];
            const aScore = isCardSource(a, "sha") ? 6 : aMeta && aMeta.type === "trick" ? 5 : isCardSource(a, "tao") ? 4 : 3;
            const bScore = isCardSource(b, "sha") ? 6 : bMeta && bMeta.type === "trick" ? 5 : isCardSource(b, "tao") ? 4 : 3;
            return bScore - aScore;
        });
        const asCard = rankedModes[0];
        const player = game.players[seat];
        const meta = CARD_META[asCard];
        if ((options.allowManualTargetSelection ?? true)
            && player
            && !player.isAI
            && meta
            && typeof meta.targets === "number"
            && meta.targets > 0) {
            const pending = buildAutoPlayTargetPending(game, seat, asCard, {
                playMode: options.playMode || "hand-card",
                cardId: card.id,
                sourceText: options.sourceText || "",
                autoEffect: options.autoEffect || null
            });
            if (pending) {
                game.pending = pending;
                return true;
            }
        }
        const targetSeats = chooseBestAutoTargetsForCard(game, seat, asCard);
        const result = handlePlayCardAction(game, seat, {
            type: "playCard",
            cardId: card.id,
            asCard,
            targetSeats
        });
        return result.ok;
    }

    function triggerKaelthasArcane(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.kaelthasArcane)) {
            return;
        }
        if (player.hp < player.maxHp) {
            recoverHp(game, seat, 1, seat, { ignoreNzothAwaken: true });
            logEvent(game, `${player.name}'s Arcane restores 1 HP.`);
            return;
        }
        const target = chooseBestEnemySeats(game, seat, 1)[0];
        const enemy = typeof target === "number" ? game.players[target] : null;
        if (!enemy || enemy.hand.length === 0) {
            return;
        }
        const marked = enemy.hand
            .slice()
            .sort((a, b) => scoreCardForSeat(game, target, b) - scoreCardForSeat(game, target, a) || b.number - a.number)[0];
        const hsState = getPlayerHsState(player);
        hsState.kaelthasMarkedSeat = target;
        hsState.kaelthasMarkedCardId = marked.id;
        logEvent(game, `${player.name} marks a card in ${enemy.name}'s hand with Arcane.`);
    }

    function maybeTriggerKaelthasMarkedFireball(game, ownerSeat, playedCard) {
        game.players.forEach((player) => {
            if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.kaelthasArcane)) {
                return;
            }
            const hsState = getPlayerHsState(player);
            if (hsState.kaelthasMarkedSeat === ownerSeat && hsState.kaelthasMarkedCardId === playedCard.id) {
                hsState.kaelthasMarkedSeat = null;
                hsState.kaelthasMarkedCardId = null;
                resolveCardEffect(game, player.seat, "hs_fireball", [ownerSeat], 0, null, {});
                logEvent(game, `${player.name}'s Arcane turns the marked card into Fireball.`);
            }
        });
    }

    function takeUpToCardsFromPlayer(game, seat, count) {
        const player = game.players[seat];
        if (!player || count <= 0) {
            return [];
        }
        const taken = [];
        if (player.hand.length > 0) {
            const fromHand = takeRandomCards(game, seat, Math.min(count, player.hand.length));
            taken.push(...fromHand);
        }
        while (taken.length < count) {
            const equipment = takeEquipmentFromPlayer(player);
            if (!equipment) {
                break;
            }
            taken.push(equipment);
        }
        return taken;
    }

    function findCardIdsWithNumberSum(cards, target, start = 0, picked = []) {
        if (target === 0) {
            return picked.slice();
        }
        if (target < 0 || start >= cards.length) {
            return null;
        }
        for (let index = start; index < cards.length; index += 1) {
            const result = findCardIdsWithNumberSum(cards, target - cards[index].number, index + 1, picked.concat(cards[index].id));
            if (result) {
                return result;
            }
        }
        return null;
    }

    function forceCastOrDiscardCard(game, seat, card, sourceText, options = {}) {
        if (!card) {
            return false;
        }
        if (playCardImmediatelyIfPossible(game, seat, card, {
            allowManualTargetSelection: options.allowManualTargetSelection,
            playMode: options.playMode || "hand-card",
            sourceText,
            autoEffect: options.autoEffect || null
        })) {
            return true;
        }
        const removed = removeCardsByIds(game, seat, [card.id]);
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, sourceText);
            logEvent(game, `${game.players[seat].name} discards [${CARD_META[removed[0].name] ? CARD_META[removed[0].name].label : removed[0].name}] because it cannot be resolved immediately.`);
        }
        return false;
    }

    function resolveImmediateDrawAndCast(game, seat, count, sourceText) {
        const drawn = drawCards(game, seat, count);
        drawn.forEach((card) => {
            if (card) {
                queueAutoEffect(game, {
                    type: "immediate-cast-card",
                    seat,
                    cardId: card.id,
                    sourceText
                });
            }
        });
        return drawn;
    }

    function getAliveSeatCount(game) {
        return game.players.filter((player) => player && player.alive).length;
    }

    function chooseBestRagnarosJudgementPlan(game, seat, results) {
        const evaluate = (entries) => {
            const minValue = Math.min(...entries.map((entry) => entry.value));
            const lowestSeats = entries.filter((entry) => entry.value === minValue).map((entry) => entry.seat);
            let score = 0;
            lowestSeats.forEach((targetSeat) => {
                const attitude = getAttitude(game, seat, targetSeat);
                const target = game.players[targetSeat];
                if (attitude < 0) {
                    score += 12 + Math.max(0, 4 - (target ? target.hp : 4));
                } else if (targetSeat === seat) {
                    score -= 16;
                } else {
                    score -= 10;
                }
            });
            return { score, lowestSeats };
        };
        let best = { adjustSeat: null, adjust: 0, entries: results.map((entry) => ({ ...entry })), ...evaluate(results) };
        results.forEach((entry) => {
            [-3, 3].forEach((adjust) => {
                const entries = results.map((item) => ({
                    ...item,
                    value: item.seat === entry.seat ? Math.max(1, Math.min(13, item.value + adjust)) : item.value
                }));
                const candidate = { adjustSeat: entry.seat, adjust, entries, ...evaluate(entries) };
                if (candidate.score > best.score) {
                    best = candidate;
                }
            });
        });
        return best;
    }

    function chooseYoggCounterSeat(game, sourceSeat, cardName, targetSeats) {
        const meta = CARD_META[cardName];
        if (!meta || meta.type !== "trick") {
            return null;
        }
        const currentSeat = game.turn ? game.turn.currentSeat : null;
        const candidateSeats = new Set(targetSeats || []);
        if ((cardName === "nanman" || cardName === "wanjian") && typeof currentSeat === "number") {
            game.players.forEach((player) => {
                if (player && player.alive && player.seat !== sourceSeat) {
                    candidateSeats.add(player.seat);
                }
            });
        }
        const candidates = Array.from(candidateSeats)
            .map((seat) => game.players[seat])
            .filter((player) => player && player.alive && player.seat !== currentSeat && hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggGuard));
        const target = candidates.find((player) => getPlayerHsState(player).yoggGuardCounterCount > 0);
        return target ? target.seat : null;
    }

    function getPlayerCardCount(player) {
        if (!player) {
            return 0;
        }
        return player.hand.length + getAllEquippedCards(player).length;
    }

    function triggerKelthuzadRecycle(game, discardedSeat, discardCount) {
        if (discardCount <= 0) {
            return;
        }
        const source = game.players[discardedSeat];
        if (!source || !source.alive) {
            return;
        }
        const kel = game.players.find((player) => player.alive && player.seat !== discardedSeat && hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadRecycle));
        if (!kel) {
            return;
        }
        const gifted = takeUpToCardsFromPlayer(game, discardedSeat, discardCount);
        if (gifted.length === 0) {
            return;
        }
        gainCards(game, kel.seat, gifted, "鍥炴敹");
        logEvent(game, "Hearthstone event.");
    }

    function maybeTriggerKelthuzadRebirth(game, seat) {
        const currentSeat = game.turn ? game.turn.currentSeat : null;
        const rebirthOwner = game.players.find((player) => player.alive && hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadRebirth)
            && (player.seat === currentSeat || seat === currentSeat));
        if (!rebirthOwner) {
            return false;
        }
        if (rebirthOwner.seat !== seat && getAttitude(game, rebirthOwner.seat, seat) < 0) {
            return false;
        }
        const target = game.players[seat];
        if (!target) {
            return false;
        }
        target.hp = 1;
        target.turnFlags = freshTurnFlags();
        const hsState = getPlayerHsState(target);
        hsState.deathResolved = false;
        hsState.ghostPlayActive = false;
        drawCards(game, seat, 4);
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function freezeHandCards(game, targetSeat, count, reason) {
        let frozenCount = 0;
        for (let index = 0; index < count; index += 1) {
            if (!freezeRandomHandCard(game, targetSeat, reason)) {
                break;
            }
            frozenCount += 1;
        }
        return frozenCount;
    }

    function storeZyrellaFaithCard(game, seat, card, asCard) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaFaith)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.faithUsed || hsState.faithBorrowedCardIds.includes(card.id)) {
            return false;
        }
        const meta = CARD_META[card.name];
        if (!meta || !isBlack(card) || (meta.type !== "basic" && meta.type !== "trick")) {
            return false;
        }
        hsState.faithCards.push(card);
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function discardRemainingFaithCards(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (!Array.isArray(hsState.faithBorrowedCardIds) || hsState.faithBorrowedCardIds.length === 0) {
            return;
        }
        const removed = removeCardsByIds(game, seat, hsState.faithBorrowedCardIds);
        hsState.faithBorrowedCardIds = [];
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, "淇″緬");
            logEvent(game, "Hearthstone event.");
        }
    }

    function discardRemainingTwinspellCards(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (!Array.isArray(hsState.twinspellBorrowedCardIds) || hsState.twinspellBorrowedCardIds.length === 0) {
            return;
        }
        const removed = removeCardsByIds(game, seat, hsState.twinspellBorrowedCardIds);
        hsState.twinspellBorrowedCardIds = [];
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, "鍙岀敓榄旀硶");
            logEvent(game, "Hearthstone event.");
        }
    }

    function storeKhadgarTwinspellCard(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.khadgarTwinspell)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.twinspellBorrowedCardIds.includes(card.id)) {
            return false;
        }
        const meta = CARD_META[card.name];
        if (!meta || (meta.type !== "basic" && meta.type !== "trick")) {
            return false;
        }
        hsState.twinspellCards.push(card);
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function borrowKhadgarTwinspellCards(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.khadgarTwinspell)) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (!Array.isArray(hsState.twinspellCards) || hsState.twinspellCards.length === 0) {
            return;
        }
        const restored = hsState.twinspellCards.splice(0);
        player.hand.push(...restored);
        hsState.twinspellBorrowedCardIds = restored.map((card) => card.id);
        logEvent(game, "Hearthstone event.");
    }

    function clearBorrowedCardTracking(player, cards) {
        if (!player || !Array.isArray(cards) || cards.length === 0) {
            return;
        }
        const hsState = getPlayerHsState(player);
        const removedIds = new Set(cards.map((card) => card.id));
        if (Array.isArray(hsState.faithBorrowedCardIds) && hsState.faithBorrowedCardIds.length > 0) {
            hsState.faithBorrowedCardIds = hsState.faithBorrowedCardIds.filter((cardId) => !removedIds.has(cardId));
        }
        if (Array.isArray(hsState.twinspellBorrowedCardIds) && hsState.twinspellBorrowedCardIds.length > 0) {
            hsState.twinspellBorrowedCardIds = hsState.twinspellBorrowedCardIds.filter((cardId) => !removedIds.has(cardId));
        }
    }

    function rememberTurnCardUsage(game, seat, cardName, targetSeats = [], effectCard = null) {
        if (!game.turn) {
            return;
        }
        game.turn.lastUsedCard = {
            seat,
            cardName,
            targetSeats: (targetSeats || []).slice(),
            effectCard
        };
    }

    function scoreCardForSeat(game, seat, card) {
        const player = game.players[seat];
        let score = scoreDeckCardForPlayer(player, card);
        if (isCardSource(card.name, "tao")) {
            score += player && player.hp < player.maxHp ? 4 + (player.maxHp - player.hp) : 3;
        }
        if (isCardSource(card.name, "shan") && player && player.hp <= 2) {
            score += 2;
        }
        if (isCardSource(card.name, "sha")) {
            score += 1;
        }
        if (CARD_META[card.name] && CARD_META[card.name].type === "trick") {
            score += 1;
        }
        return score;
    }

    function storeTessUsedCard(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || (!hasSkill(player, HEARTHSTONE_SKILL_IDS.tessScavenge) && !hasSkill(player, HEARTHSTONE_SKILL_IDS.tessDiscover))) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        hsState.tessUsedDiscard.push(card);
        return true;
    }

    function chooseBestDiscardCardForSeat(game, seat) {
        const player = game.players[seat];
        if (!player || !Array.isArray(game.discard) || game.discard.length === 0) {
            return null;
        }
        return game.discard
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)[0] || null;
    }

    function chooseLowestValueCardForSeat(game, seat, cards) {
        if (!Array.isArray(cards) || cards.length === 0) {
            return null;
        }
        return cards
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, a) - scoreCardForSeat(game, seat, b) || a.number - b.number)[0] || null;
    }

    function removeChosenCardFromPlayer(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card) {
            return [];
        }
        if (player.hand.some((item) => item.id === card.id)) {
            return removeCardsByIds(game, seat, [card.id]);
        }
        const removedWeapon = removeEquippedWeaponById(player, card.id);
        if (removedWeapon) {
            return [removedWeapon];
        }
        const removedArmor = removeEquippedArmorById(player, card.id);
        if (removedArmor) {
            return [removedArmor];
        }
        const removedMount = removeEquippedMountById(player, card.id);
        if (removedMount) {
            return [removedMount];
        }
        return [];
    }

    function chooseAlleriaMarkedCard(game, sourceSeat, targetSeat) {
        const target = game.players[targetSeat];
        if (!target) {
            return null;
        }
        const lowestHandCard = chooseLowestValueCardForSeat(game, targetSeat, target.hand);
        if (lowestHandCard) {
            return lowestHandCard;
        }
        const weapons = getEquippedWeapons(target);
        if (weapons.length > 0) {
            return weapons
                .slice()
                .sort((a, b) => getWeaponRange(b) - getWeaponRange(a) || b.number - a.number)[0];
        }
        const armor = getEquippedArmor(target);
        if (armor) {
            return armor;
        }
        const mounts = getEquippedMounts(target);
        if (mounts.length > 0) {
            return mounts[0];
        }
        return null;
    }

    function chooseAlleriaTargetOutcome(game, sourceSeat, targetSeat, cardCount) {
        const target = game.players[targetSeat];
        if (!target) {
            return "draw";
        }
        const attitude = getAttitude(game, targetSeat, sourceSeat);
        if (attitude >= 0) {
            return "draw";
        }
        if (cardCount >= target.hp) {
            return "draw";
        }
        if (cardCount <= 2) {
            return "damage";
        }
        return target.hp <= cardCount + 1 ? "draw" : "damage";
    }

    function findBestAlleriaPlan(game, seat, targetSeat, markNumber) {
        const player = game.players[seat];
        const target = game.players[targetSeat];
        if (!player || !target || markNumber <= 0 || player.hand.length === 0) {
            return null;
        }
        const cards = player.hand.slice();
        let bestPlan = null;
        function evaluate(indices, sum) {
            if (indices.length === 0 || sum % markNumber !== 0) {
                return;
            }
            const chosenCards = indices.map((index) => cards[index]);
            const discardCost = chosenCards.reduce((total, card) => total + scoreCardForSeat(game, seat, card), 0);
            const outcome = chooseAlleriaTargetOutcome(game, seat, targetSeat, chosenCards.length);
            let score = outcome === "damage"
                ? chosenCards.length * 18 + (chosenCards.length >= target.hp ? 24 : 0)
                : (chosenCards.length + 3) * 10;
            score -= discardCost * 2;
            if (!bestPlan || score > bestPlan.score || (score === bestPlan.score && discardCost < bestPlan.discardCost)) {
                bestPlan = {
                    cardIds: chosenCards.map((card) => card.id),
                    cardCount: chosenCards.length,
                    outcome,
                    score,
                    discardCost
                };
            }
        }
        function dfs(index, chosenIndices, sum) {
            if (index >= cards.length) {
                evaluate(chosenIndices, sum);
                return;
            }
            dfs(index + 1, chosenIndices, sum);
            chosenIndices.push(index);
            dfs(index + 1, chosenIndices, sum + cards[index].number);
            chosenIndices.pop();
        }
        dfs(0, [], 0);
        return bestPlan && bestPlan.score > 0 ? bestPlan : null;
    }

    function triggerDawngraspThaw(game, sourceSeat, targetSeat, thawedCard) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !source.alive || !target.alive || !thawedCard) {
            return;
        }
        const attitude = getAttitude(game, targetSeat, sourceSeat);
        if (attitude < 0 && target.hand.length > 1) {
            const discarded = removeCardsByIds(game, targetSeat, [thawedCard.id]);
            if (discarded.length > 0) {
                moveCardsToDiscard(game, discarded, targetSeat, "濂ユ暟");
                const giftCard = chooseLowestValueCardForSeat(game, targetSeat, target.hand);
                if (giftCard) {
                    const gifted = removeCardsByIds(game, targetSeat, [giftCard.id]);
                    if (gifted.length > 0) {
                        gainCards(game, sourceSeat, gifted, "濂ユ暟");
                        logEvent(game, "Hearthstone event.");
                        return;
                    }
                }
            }
        }
        drawCards(game, sourceSeat, 2);
        logEvent(game, "Hearthstone event.");
    }

    function chooseBestMechathunKillTargetSeat(game, seat) {
        const enemySeat = chooseBestEnemySeats(game, seat, 1)[0];
        if (typeof enemySeat === "number") {
            return enemySeat;
        }
        const fallback = game.players.find((target) => target.alive && target.seat !== seat);
        return fallback ? fallback.seat : null;
    }

    function isMechathunReady(player) {
        if (!player) {
            return false;
        }
        const hasEquipment = targetHasAnyEquipment(player);
        return player.hand.length === 0 && !hasEquipment;
    }

    function triggerMechathunEnd(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.mechathunEnd) || !isMechathunReady(player)) {
            return false;
        }
        const targetSeat = chooseBestMechathunKillTargetSeat(game, seat);
        if (typeof targetSeat !== "number") {
            return false;
        }
        logEvent(game, "Hearthstone event.");
        killPlayer(game, targetSeat, seat);
        return true;
    }

    function prepareTessDiscoverDeck(game, seat, count) {
        const player = game.players[seat];
        if (!player || !player.alive || count <= 0 || !hasSkill(player, HEARTHSTONE_SKILL_IDS.tessDiscover) || game.deck.length === 0) {
            return;
        }
        const peekCount = Math.min(count + 1, game.deck.length);
        const peeked = game.deck.splice(-peekCount);
        peeked.sort((a, b) => scoreDeckCardForPlayer(player, a) - scoreDeckCardForPlayer(player, b));
        const drawCount = Math.min(count, peeked.length);
        const chosen = peeked.slice(-drawCount);
        const deferred = peeked.slice(0, peeked.length - drawCount);
        if (deferred.length > 0) {
            game.deck.unshift(...deferred);
        }
        if (chosen.length > 0) {
            game.deck.push(...chosen);
        }
        logEvent(game, "Hearthstone event.");
    }

    function chooseTyrandeMeteorTarget(game, seat, suit) {
        const player = game.players[seat];
        if (!player || !player.turnFlags) {
            return null;
        }
        const targetCounts = player.turnFlags.tyrandeMeteorCounts || {};
        const candidates = game.players
            .filter((target) => target.alive && target.seat !== seat && (targetCounts[target.seat] || 0) < 3)
            .map((target) => {
                const matchingCards = target.hand.filter((card) => card.suit === suit);
                const hostility = -getAttitude(game, seat, target.seat);
                const lowestMatchValue = matchingCards.length > 0
                    ? Math.min(...matchingCards.map((card) => scoreCardForSeat(game, target.seat, card)))
                    : 0;
                let score = (3 - (targetCounts[target.seat] || 0)) * 3;
                if (hostility > 0) {
                    score += hostility * 20;
                    score += matchingCards.length === 0 ? 24 : Math.max(0, 8 - lowestMatchValue);
                    score += Math.max(0, 4 - target.hp) * 4;
                } else {
                    score += matchingCards.length > 0 ? 8 - lowestMatchValue : -30;
                    score += getAttitude(game, seat, target.seat) * 4;
                }
                return { seat: target.seat, score };
            })
            .sort((a, b) => b.score - a.score);
        return candidates.length > 0 ? candidates[0].seat : null;
    }

    function triggerTyrandeMeteor(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.tyrandeMeteor) || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        const targetSeat = chooseTyrandeMeteorTarget(game, seat, card.suit);
        if (typeof targetSeat !== "number") {
            return;
        }
        if (!player.turnFlags.tyrandeMeteorCounts) {
            player.turnFlags.tyrandeMeteorCounts = {};
        }
        player.turnFlags.tyrandeMeteorCounts[targetSeat] = (player.turnFlags.tyrandeMeteorCounts[targetSeat] || 0) + 1;
        const target = game.players[targetSeat];
        const matchingCards = target.hand
            .filter((targetCard) => targetCard.suit === card.suit)
            .sort((a, b) => scoreCardForSeat(game, targetSeat, a) - scoreCardForSeat(game, targetSeat, b) || a.number - b.number);
        if (matchingCards.length > 0) {
            const giveCard = matchingCards[0];
            const shouldGive = getAttitude(game, targetSeat, seat) >= 0 || target.hp <= 2 || scoreCardForSeat(game, targetSeat, giveCard) <= 6;
            if (shouldGive) {
                const removed = removeCardsByIds(game, targetSeat, [giveCard.id]);
                if (removed.length > 0) {
                    gainCards(game, seat, removed, "event");
                    logEvent(game, "Hearthstone event.");
                    return;
                }
            }
        }
        logEvent(game, "Hearthstone event.");
        dealDamage(game, seat, targetSeat, 1, "event");
    }

    function chooseSilasMoonOption(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return "repeat";
        }
        const shaCount = player.hand.filter((card) => isCardSource(card.name, "sha")).length;
        const woundedEnemies = game.players.filter((target) => target.alive && target.seat !== seat && getAttitude(game, seat, target.seat) < 0 && target.hp <= 2);
        if (player.hp <= 2) {
            return "rescue";
        }
        if (shaCount > 0 && woundedEnemies.length > 0) {
            return "sha";
        }
        const hasHighValueCard = player.hand.some((card) => ["wuzhong", "juedou", "guohe", "shunshou", "hs_fireball", "hs_frostbolt", "hs_lightning_bolt", "hs_soulfire"].includes(card.name));
        return hasHighValueCard ? "repeat" : (shaCount > 0 ? "sha" : "rescue");
    }

    function triggerSilasMoon(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.silasMoon) || !game.turn || game.turn.currentSeat === seat) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.silasMoonRound === game.round) {
            return;
        }
        hsState.silasMoonRound = game.round;
        const option = chooseSilasMoonOption(game, seat);
        if (option === "repeat") {
            hsState.silasNextRepeat = true;
            logEvent(game, "Hearthstone event.");
            return;
        }
        if (option === "sha") {
            hsState.silasNextShaBuff = true;
            logEvent(game, "Hearthstone event.");
            return;
        }
        hsState.silasRescueReady = true;
        logEvent(game, "Hearthstone event.");
    }

    function applySilasMoonStartTurn(game, seat) {
        const player = game.players[seat];
        if (!player || !hasSkill(player, HEARTHSTONE_SKILL_IDS.silasMoon) || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.silasNextRepeat) {
            game.turn.nextCardRepeatCount = (game.turn.nextCardRepeatCount || 0) + 1;
            hsState.silasNextRepeat = false;
        }
        if (hsState.silasNextShaBuff) {
            game.turn.shaLimit = (game.turn.shaLimit || 1) + 1;
            game.turn.shaDamageBonus = (game.turn.shaDamageBonus || 0) + 1;
            hsState.silasNextShaBuff = false;
        }
    }

    function trySilasMoonRescue(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.silasMoon)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        if (!hsState.silasRescueReady || player.hp > 0) {
            return false;
        }
        hsState.silasRescueReady = false;
        player.hp = 1;
        logEvent(game, "Hearthstone event.");
        return true;
    }

    function queueAutoEffect(game, effect) {
        if (!effect) {
            return;
        }
        const hsGameState = getGameHsState(game);
        if (!Array.isArray(hsGameState.autoQueue)) {
            hsGameState.autoQueue = [];
        }
        hsGameState.autoQueue.push(effect);
    }

    function queueFinishTurnSequence(game, seat) {
        const lastUsedCard = game.turn && game.turn.currentSeat === seat ? game.turn.lastUsedCard || null : null;
        const vargoths = game.players.filter((player) => player && player.alive && hasSkill(player, HEARTHSTONE_SKILL_IDS.vargothEcho));
        if (lastUsedCard && vargoths.length > 0) {
            vargoths.forEach((player) => {
                queueAutoEffect(game, {
                    type: "vargoth-recast",
                    sourceSeat: player.seat,
                    turnSeat: seat,
                    cardName: lastUsedCard.cardName,
                    targetSeats: (lastUsedCard.targetSeats || []).slice(),
                    effectCard: lastUsedCard.effectCard || null,
                    drawAfterReplay: player.seat === seat
                });
            });
        }
        queueAutoEffect(game, { type: "complete-turn-finish", seat });
    }

    function returnValanyrFromDiscardAtTurnEnd(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !Array.isArray(game.discard) || game.discard.length === 0) {
            return;
        }
        const returning = [];
        game.discard = game.discard.filter((card) => {
            if (!card || card.name !== "hs_valanyr" || card.valanyrOwnerSeat !== seat) {
                return true;
            }
            returning.push(card);
            return false;
        });
        if (returning.length === 0) {
            return;
        }
        gainCards(game, seat, returning, "瓦兰奈尔");
        const hsState = getPlayerHsState(player);
        returning.forEach((card) => {
            if (!hsState.frozenCardIds.includes(card.id)) {
                hsState.frozenCardIds.push(card.id);
            }
            delete hsState.frozenCardMeta[card.id];
        });
        logEvent(game, `${player.name} 在回合结束时收回了【瓦兰奈尔】，并使其冻结。`);
    }

    function completeQueuedTurnFinish(game, seat) {
        const player = game.players[seat];
        discardRemainingFaithCards(game, seat);
        discardRemainingTwinspellCards(game, seat);
        clearExpiredTurnStatuses(game, seat);
        if (player) {
            const hsState = getPlayerHsState(player);
            hsState.zyrellaMode = null;
            hsState.guldanHandBurnActive = false;
            hsState.cloudShieldReady = hasEquippedArmorNamed(player, "hs_cloud_round_shield");
        }
        returnValanyrFromDiscardAtTurnEnd(game, seat);
        if (player && player.alive && hasSkill(player, "biyue")) {
            drawCards(game, seat, 1);
            logEvent(game, `${player.name} triggers Biyue.`);
        }
        if (resolveHagathaHexAtTurnEnd(game, seat)) {
            getGameHsState(game).pendingTurnFinishSeat = seat;
            return;
        }
        applyGuldanSoulSplitDraw(game, seat);
        game.players.forEach((target) => {
            if (!target || !target.alive || target.seat === seat || !hasSkill(target, HEARTHSTONE_SKILL_IDS.kazzakBlade)) {
                return;
            }
            if (game.players[seat].turnFlags.shaUsed || game.players[seat].hand.length === 0) {
                return;
            }
            const discarded = takeRandomCards(game, seat, 1);
            if (discarded.length > 0) {
                moveCardsToDiscard(game, discarded, seat, "kazzak-blade");
                getPlayerHsState(target).kazzakBladeCount += 1;
                logEvent(game, `${target.name} gains 1 Blade from Dragonblade.`);
            }
        });
        triggerMarrowgarReforge(game);
        advanceTurn(game);
    }

    function queuePendingAutoPlayTarget(game, effect, playMode, sourceText = "") {
        const player = game.players[effect.sourceSeat];
        if (!player || player.isAI) {
            return false;
        }
        const pending = buildAutoPlayTargetPending(game, effect.sourceSeat, effect.cardName, {
            playMode,
            sourceText,
            autoEffect: { ...effect }
        });
        if (!pending) {
            return false;
        }
        game.pending = pending;
        return true;
    }

    function resolveQueuedRepeatCardEffect(game, effect, targetSeats) {
        const player = game.players[effect.sourceSeat];
        if (!player || !canPlayerAct(player) || !game.turn || game.turn.currentSeat !== effect.sourceSeat) {
            return true;
        }
        if (Array.isArray(targetSeats) && targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
            return true;
        }
        logEvent(game, "Hearthstone event.");
        trackPlayedCard(game, effect.sourceSeat, effect.cardName, effect.effectCard || null);
        rememberTurnCardUsage(game, effect.sourceSeat, effect.cardName, targetSeats || [], effect.effectCard || null);
        if (CARD_META[effect.cardName] && CARD_META[effect.cardName].type === "trick" && hasSkill(player, "jizhi")) {
            drawCards(game, effect.sourceSeat, 1);
            logEvent(game, "Hearthstone event.");
        }
        resolveCardEffect(
            game,
            effect.sourceSeat,
            effect.cardName,
            (targetSeats || []).slice(),
            effect.damageBonus || 0,
            effect.effectCard || null,
            effect.options || {}
        );
        return true;
    }

    function resolveQueuedVargothRecastEffect(game, effect, targetSeats) {
        const player = game.players[effect.sourceSeat];
        const meta = CARD_META[effect.cardName];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.vargothEcho) || !meta) {
            return true;
        }
        if (meta.targets > 0 && !validateTargetList(game, effect.sourceSeat, effect.cardName, targetSeats)) {
            return true;
        }
        logEvent(game, "Hearthstone event.");
        if (meta.type === "equip") {
            const slot = meta.subtype === "weapon" ? "weapon" : null;
            if (!slot) {
                return true;
            }
            const replayedWeapon = {
                id: createId("vargoth"),
                name: effect.cardName,
                suit: "spade",
                number: effect.effectCard && effect.effectCard.number ? effect.effectCard.number : 1,
                color: effect.effectCard && effect.effectCard.color ? effect.effectCard.color : "black"
            };
            equipWeaponCard(game, effect.sourceSeat, replayedWeapon, "event");
            trackPlayedCard(game, effect.sourceSeat, effect.cardName, effect.effectCard || null);
            rememberTurnCardUsage(game, effect.sourceSeat, effect.cardName, [], effect.effectCard || null);
            triggerWeaponEquipEffects(game, effect.sourceSeat, replayedWeapon);
        } else {
            const sourceCardName = getCardSourceName(effect.cardName);
            const damageBonus = consumeDamageBoost(game, effect.sourceSeat, effect.cardName);
            const nextShaBonus = sourceCardName === "sha" ? consumeNextShaDamageBonus(game) : 0;
            const lunarBonus = sourceCardName === "sha" && game.turn && game.turn.currentSeat === effect.sourceSeat ? (game.turn.shaDamageBonus || 0) : 0;
            const shaModifiers = sourceCardName === "sha" ? getShaSkillModifiers(game, effect.sourceSeat) : { forceDamage: false, damageBonus: 0 };
            const totalDamageBonus = damageBonus + shaModifiers.damageBonus + nextShaBonus + lunarBonus;
            trackPlayedCard(game, effect.sourceSeat, effect.cardName, effect.effectCard || null);
            rememberTurnCardUsage(game, effect.sourceSeat, effect.cardName, targetSeats, effect.effectCard || null);
            if (meta.type === "trick" && hasSkill(player, "jizhi")) {
                drawCards(game, effect.sourceSeat, 1);
                logEvent(game, "Hearthstone event.");
            }
            resolveCardEffect(
                game,
                effect.sourceSeat,
                effect.cardName,
                targetSeats,
                totalDamageBonus,
                effect.effectCard || null,
                { ...shaModifiers }
            );
        }
        if (effect.drawAfterReplay && player.alive) {
            drawCards(game, effect.sourceSeat, 1);
            logEvent(game, "Hearthstone event.");
        }
        return true;
    }

    function runQueuedAutoEffect(game) {
        const hsGameState = getGameHsState(game);
        if (!Array.isArray(hsGameState.autoQueue) || hsGameState.autoQueue.length === 0) {
            return false;
        }
        const effect = hsGameState.autoQueue.shift();
        if (!effect) {
            return false;
        }
        if (effect.type === "immediate-cast-card") {
            const player = game.players[effect.seat];
            if (!player || !player.alive) {
                return true;
            }
            const card = player.hand.find((item) => item.id === effect.cardId);
            if (!card) {
                return true;
            }
            forceCastOrDiscardCard(game, effect.seat, card, effect.sourceText, {
                allowManualTargetSelection: true,
                playMode: "hand-card"
            });
            return true;
        }
        if (effect.type === "repeat-card") {
            if (queuePendingAutoPlayTarget(game, effect, "repeat-card", "重复释放")) {
                return true;
            }
            return resolveQueuedRepeatCardEffect(game, effect, effect.targetSeats || []);
        }
        if (effect.type === "rune-spear-cast") {
            const player = game.players[effect.sourceSeat];
            if (!player || !player.alive) {
                return true;
            }
            logEvent(game, `${player.name} 触发了【符文之矛】。`);
            resolveImmediateDrawAndCast(game, effect.sourceSeat, 2, "符文之矛");
            return true;
        }
        if (effect.type === "vargoth-recast") {
            const targetSeats = chooseReplayTargetSeats(game, effect.sourceSeat, effect.cardName, effect.targetSeats || []);
            if (queuePendingAutoPlayTarget(game, { ...effect, targetSeats }, "vargoth-recast", "重新释放")) {
                return true;
            }
            return resolveQueuedVargothRecastEffect(game, effect, targetSeats);
        }
        if (effect.type === "cthun-assemble") {
            useCthunWhisper(game, effect.seat, { free: true });
            return true;
        }
        if (effect.type === "resume-turn-start") {
            continueStartedTurn(game, effect.seat);
            return true;
        }
        if (effect.type === "complete-turn-finish") {
            completeQueuedTurnFinish(game, effect.seat);
            return true;
        }
        return false;
    }

    function clearExpiredTurnStatuses(game, turnSeat) {
        game.players.forEach((player) => {
            if (!player) {
                return;
            }
            const hsState = getPlayerHsState(player);
            if (hsState.nextDamageImmuneTurnSeat === turnSeat) {
                hsState.nextDamageImmuneTurnSeat = null;
            }
            if (hsState.shaUntargetableTurnSeat === turnSeat) {
                hsState.shaUntargetableTurnSeat = null;
            }
        });
    }

    function grantNextDamageImmunityForTurn(game, targetSeat, turnSeat, label) {
        if (typeof turnSeat !== "number") {
            return;
        }
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return;
        }
        const hsState = getPlayerHsState(target);
        hsState.nextDamageImmuneTurnSeat = turnSeat;
        logEvent(game, "Hearthstone event.");
    }

    function grantShaUntargetableForTurn(game, targetSeat, turnSeat, label) {
        if (typeof turnSeat !== "number") {
            return;
        }
        const target = game.players[targetSeat];
        if (!target || !target.alive) {
            return;
        }
        const hsState = getPlayerHsState(target);
        hsState.shaUntargetableTurnSeat = turnSeat;
        logEvent(game, "Hearthstone event.");
    }

    function applyOverload(game, seat, amount, label) {
        if (amount <= 0) {
            return;
        }
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        const hsState = getPlayerHsState(player);
        hsState.overloadDebt = (hsState.overloadDebt || 0) + amount;
        logEvent(game, "Hearthstone event.");
    }
    function applySpecialShanResponseEffects(game, actorSeat, sourceSeat, cards) {
        if (!Array.isArray(cards) || cards.length === 0) {
            return;
        }
        const currentTurnSeat = game.turn ? game.turn.currentSeat : null;
        if (cards.some((card) => card && card.name === "hs_evasive_maneuver")) {
            grantNextDamageImmunityForTurn(game, actorSeat, currentTurnSeat, "鏆傞伩閿嬭姃");
        }
        if (cards.some((card) => card && card.name === "hs_shadow_cloak")) {
            grantShaUntargetableForTurn(game, actorSeat, currentTurnSeat, "鏆楀奖鏂楃");
        }
    }

    function discardRandomCardFromSourceByTarget(game, targetSeat, sourceSeat, reason) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !source.alive) {
            return 0;
        }
        const removed = takeUpToCardsFromPlayer(game, sourceSeat, 1);
        if (removed.length === 0) {
            return 0;
        }
        moveCardsToDiscard(game, removed, sourceSeat, reason);
        logEvent(game, "Hearthstone event.");
        return removed.length;
    }

    function getCardSourceName(cardName) {
        const meta = CARD_META[cardName];
        return meta && meta.source ? meta.source : cardName;
    }

    function isCardSource(cardName, sourceName) {
        return getCardSourceName(cardName) === sourceName;
    }

    function targetHasAnyEquipment(player) {
        return getAllEquippedCards(player).length > 0;
    }

    function freezeRandomHandCard(game, targetSeat, reason = "freeze", options = {}) {
        const target = game.players[targetSeat];
        if (!target || !target.alive || target.hand.length === 0) {
            return null;
        }
        if (hasSkill(target, HEARTHSTONE_SKILL_IDS.dawngraspIceFire)) {
            logEvent(game, `${target.name} is immune to freeze from Ice Fire.`);
            return null;
        }
        const hsState = getPlayerHsState(target);
        const candidates = target.hand.filter((card) => !hsState.frozenCardIds.includes(card.id));
        if (candidates.length === 0) {
            return null;
        }
        const frozen = shuffle(candidates)[0];
        hsState.frozenCardIds.push(frozen.id);
        if (!hsState.frozenCardMeta || typeof hsState.frozenCardMeta !== "object") {
            hsState.frozenCardMeta = {};
        }
        hsState.frozenCardMeta[frozen.id] = {
            sourceSeat: typeof options.sourceSeat === "number" ? options.sourceSeat : null,
            reason,
            byDawngrasp: Boolean(options.byDawngrasp)
        };
        logEvent(game, `${target.name} has 1 hand card frozen by [${reason}].`);
        return frozen;
    }

    function freezeChosenHandCard(game, targetSeat, cardId, reason = "freeze", options = {}) {
        const target = game.players[targetSeat];
        if (!target || !target.alive || !cardId) {
            return null;
        }
        if (hasSkill(target, HEARTHSTONE_SKILL_IDS.dawngraspIceFire)) {
            logEvent(game, `${target.name} is immune to freeze from Ice Fire.`);
            return null;
        }
        const hsState = getPlayerHsState(target);
        if (hsState.frozenCardIds.includes(cardId)) {
            return null;
        }
        const frozen = target.hand.find((card) => card.id === cardId);
        if (!frozen) {
            return null;
        }
        hsState.frozenCardIds.push(frozen.id);
        if (!hsState.frozenCardMeta || typeof hsState.frozenCardMeta !== "object") {
            hsState.frozenCardMeta = {};
        }
        hsState.frozenCardMeta[frozen.id] = {
            sourceSeat: typeof options.sourceSeat === "number" ? options.sourceSeat : null,
            reason,
            byDawngrasp: Boolean(options.byDawngrasp)
        };
        logEvent(game, `${target.name} has 1 hand card frozen by [${reason}].`);
        return frozen;
    }

    function getAttackCardTotalDamage(game, sourceSeat, targetSeat, cardName, damageBonus) {
        let totalDamage = 1 + (damageBonus || 0);
        if (cardName === "hs_soulfire" || cardName === "hs_lightning_bolt") {
            totalDamage += 1;
        }
        if (cardName === "hs_azshara_tideblade") {
            totalDamage += 1;
        }
        if (cardName === "hs_backstab" && game.players[targetSeat] && game.players[targetSeat].hp === game.players[targetSeat].maxHp) {
            totalDamage += 1;
        }
        if (cardName === "hs_fireball" && targetHasAnyEquipment(game.players[targetSeat])) {
            totalDamage += 1;
        }
        if (hasSkill(game.players[sourceSeat], HEARTHSTONE_SKILL_IDS.tyrandeArrow) && game.players[targetSeat] && game.players[targetSeat].hand.length > 5) {
            totalDamage += 1;
        }
        return totalDamage;
    }

    function queueSoulfireDiscardChoice(game, sourceSeat, targetSeat) {
        const resumePending = game.pending || null;
        game.pending = null;
        if (!queueChoosePlayerCardsPending(game, targetSeat, sourceSeat, 1, "discard", {
            reasonText: "soulfire",
            sourceSeat: targetSeat,
            resume: resumePending
        }) && resumePending) {
            game.pending = resumePending;
        }
    }

    function applyAttackCardAfterDamage(game, cardName, sourceSeat, targetSeat, dealtAmount) {
        if (dealtAmount <= 0) {
            if (cardName === "hs_soulfire") {
                queueSoulfireDiscardChoice(game, sourceSeat, targetSeat);
            }
            return;
        }
        const source = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (source && source.alive && hasSkill(source, HEARTHSTONE_SKILL_IDS.hagathaSacrifice) && isCardSource(cardName, "sha")) {
            drawCards(game, sourceSeat, 1);
            logEvent(game, `${source.name} ????????????? 1 ???`);
        }
        if (cardName === "hs_frostbolt") {
            const resumePending = game.pending || null;
            game.pending = null;
            if (!queueChoosePlayerCardsPending(game, sourceSeat, targetSeat, 1, "freeze", {
                reasonText: "frostbolt",
                sourceSeat,
                resume: resumePending
            }) && resumePending) {
                game.pending = resumePending;
            }
        }
        if (cardName === "hs_soulfire") {
            queueSoulfireDiscardChoice(game, sourceSeat, targetSeat);
        }
        triggerPostShaWeaponEffects(game, sourceSeat, targetSeat);
    }

    function triggerHagathaSacrifice(game, seat, reasonText) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.hagathaSacrifice)) {
            return;
        }
        drawCards(game, seat, 1);
        if (reasonText) {
            logEvent(game, `${player.name} ??????${reasonText}? 1 ???`);
        }
    }

    function storeHagathaHexCard(game, sourceSeat, targetSeat, card, cardName, damage) {
        const target = game.players[targetSeat];
        const source = game.players[sourceSeat];
        if (!target || !source || !card) {
            return;
        }
        const targetHsState = getPlayerHsState(target);
        if (targetHsState.yoggWheelActive || targetHsState.magtheridonImmuneActive) {
            logEvent(game, `${target.name} is immune to this damage.`);
            return 0;
        }
        if (damageCard && hasSkill(target, HEARTHSTONE_SKILL_IDS.ragnarosFlameBody) && isRed(damageCard)) {
            logEvent(game, `${target.name} ignores damage from a red card.`);
            return 0;
        }
        if (targetHsState.hagathaHex && targetHsState.hagathaHex.card) {
            moveCardsToDiscard(game, [targetHsState.hagathaHex.card], targetSeat, "hagatha-hex-replaced");
        }
        targetHsState.hagathaHex = {
            sourceSeat,
            card,
            cardName,
            damage
        };
        logEvent(game, `${source.name} ??????${CARD_META[cardName] ? CARD_META[cardName].label : "?"}?? ${target.name} ???`);
    }

    function resolveHagathaHexAtTurnEnd(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        hsState.cloudShieldReady = false;
        const stored = hsState.hagathaHex;
        if (!stored || !stored.card || typeof stored.sourceSeat !== "number") {
            hsState.hagathaHex = null;
            return false;
        }
        hsState.hagathaHex = null;
        moveCardsToDiscard(game, [stored.card], seat, "hagatha-hex");
        const source = game.players[stored.sourceSeat];
        if (!source || !source.alive) {
            return false;
        }
        logEvent(game, `${player.name} ????????????????`);
        const dealtAmount = dealDamage(game, stored.sourceSeat, seat, Math.max(1, stored.damage || 2), "hagatha-hex", null, stored.card);
        if (dealtAmount > 0 && isCardSource(stored.cardName || stored.card.name, "sha")) {
            applyAttackCardAfterDamage(game, stored.cardName || stored.card.name, stored.sourceSeat, seat, dealtAmount);
        }
        return Boolean(game.pending);
    }

    function applyGuldanSoulSplitDraw(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        const hsState = getPlayerHsState(player);
        const pendingDraw = hsState.guldanSoulSplitPendingDraw || 0;
        if (pendingDraw <= 0) {
            return;
        }
        hsState.guldanSoulSplitPendingDraw = 0;
        drawCards(game, seat, pendingDraw);
        logEvent(game, `${player.name} ???????????????? ${pendingDraw} ???`);
    }

    function triggerMarrowgarReforge(game) {
        game.players.forEach((player) => {
            if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge) || player.hp >= player.maxHp) {
                return;
            }
            recoverHp(game, player.seat, player.maxHp - player.hp);
            logEvent(game, `${player.name} ????????????????`);
        });
    }

    function isSkillUsedThisTurn(player, skillId) {
        return Boolean(player && player.turnFlags && player.turnFlags.skillUsage && player.turnFlags.skillUsage[skillId]);
    }

    function markSkillUsed(player, skillId) {
        if (!player || !player.turnFlags) {
            return;
        }
        if (!player.turnFlags.skillUsage) {
            player.turnFlags.skillUsage = {};
        }
        player.turnFlags.skillUsage[skillId] = true;
    }

    function createGameState(lobbyPlayers, generalIds, capacity, mode, format = "standard", battleMode = "identity") {
        const normalizedBattleMode = normalizeBattleModeId(battleMode);
        const fixedCapacity = getBattleModeConfig(normalizedBattleMode).fixedCapacity;
        const finalCapacity = fixedCapacity || capacity;
        const game = {
            id: createId("game"),
            mode,
            format,
            battleMode: normalizedBattleMode,
            capacity: finalCapacity,
            status: "playing",
            round: 1,
            players: createGamePlayers(
                lobbyPlayers.slice(0, finalCapacity),
                generalIds.slice(0, finalCapacity),
                finalCapacity,
                normalizedBattleMode
            ),
            deck: buildDeck(format),
            discard: [],
            log: [],
            visualEffect: null,
            pending: null,
            turn: null,
            winner: null,
            version: 1,
            createdAt: Date.now(),
            hearthstone: {
                activeHandSwap: null,
                usedCardTypes: { basic: 0, trick: 0, equip: 0 },
                nextShaDamageBonus: 0,
                reassemblyWatchers: [],
                octosariDeathrattle: null,
                autoQueue: []
            }
        };

        injectCthunShatters(game);
        game.players.forEach((player) => {
            const openingHandSize = normalizedBattleMode === "2v2" && player.seat === 3 ? 5 : 4;
            drawCards(game, player.seat, openingHandSize, { silent: true });
        });

        logEvent(game, "Hearthstone event.");
        logEvent(game, "Hearthstone event.");
        startTurn(game, 0);
        continueHearthstoneAutoEffects(game);
        return game;
    }

    function ensureDeck(game) {
        if (game.deck.length === 0 && game.discard.length > 0) {
            game.deck = shuffle(game.discard.splice(0));
            logEvent(game, "Hearthstone event.");
        }
    }

    function drawCards(game, seat, count, options = {}) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        if (!options.ignoreOverload && (hsState.overloadDebt || 0) > 0 && count > 0) {
            const reduced = Math.min(count, hsState.overloadDebt);
            hsState.overloadDebt -= reduced;
            count -= reduced;
            if (reduced > 0 && !options.silent) {
                logEvent(game, "Hearthstone event.");
            }
        }
        if (!options.skipTessDiscover && count > 0) {
            prepareTessDiscoverDeck(game, seat, count);
        }
        const drawn = [];
        for (let i = 0; i < count; i += 1) {
            ensureDeck(game);
            if (game.deck.length === 0) {
                break;
            }
            const card = game.deck.pop();
            player.hand.push(card);
            drawn.push(card);
            if (game.turn && game.turn.currentSeat === seat) {
                player.turnFlags.cardsDrawnThisTurn = (player.turnFlags.cardsDrawnThisTurn || 0) + 1;
            }
            if (isCthunShatterCard(card.name)) {
                const removed = removeCardsByIds(game, seat, [card.id]);
                if (removed.length > 0) {
                    game.discard.push(...removed);
                    resolveCthunShatterEffect(game, removed[0], seat, "draw");
                } else {
                    resolveCthunShatterEffect(game, card, seat, "draw");
                }
            }
        }
        if (drawn.length > 0 && !options.silent) {
            logEvent(game, `${player.name} 摸了 ${drawn.length} 张牌。`);
        }
        discardBurnedCardsFromHand(game, seat, drawn);
        return drawn;
    }

    function recoverHp(game, seat, amount, sourceSeat, options = {}) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return 0;
        }
        const awakenOwner = !options.ignoreNzothAwaken ? findAnyActiveNzothAwaken(game) : null;
        if (awakenOwner && amount > 0) {
            logEvent(game, `${player.name} takes ${amount} damage instead of recovering HP because of Awaken.`);
            dealDamage(game, awakenOwner.seat, seat, amount, "nzoth-awaken");
            return 0;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.corruptionNoHealActive && amount > 0) {
            logEvent(game, `${player.name} 受到【腐蚀术】影响，本回合前无法被治疗。`);
            return 0;
        }
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + amount);
        const recovered = player.hp - before;
        if (recovered > 0) {
            if (typeof sourceSeat === "number") {
                logEvent(game, `${game.players[sourceSeat].name} helps ${player.name} recover ${recovered} HP.`);
            } else {
                logEvent(game, `${player.name} recovers ${recovered} HP.`);
            }
            triggerZyrellaVoidSpike(game, seat, recovered);
            if (hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge)
                && before <= 0
                && player.hp === 1
                && game.turn
                && game.turn.currentSeat === seat) {
                hsState.marrowgarSkipTurn = true;
                logEvent(game, `${player.name} will skip the rest of this turn because of Reforge.`);
            }
        }
        return recovered;
    }

    function swapHandsBetweenPlayers(game, seatA, seatB) {
        const playerA = game.players[seatA];
        const playerB = game.players[seatB];
        if (!playerA || !playerB) {
            return;
        }
        const temp = playerA.hand;
        playerA.hand = playerB.hand;
        playerB.hand = temp;
    }

    function restoreIlluciaSwap(game, sourceSeat) {
        const state = getGameHsState(game);
        const swap = state.activeHandSwap;
        if (!swap || swap.sourceSeat !== sourceSeat) {
            return;
        }
        if (game.players[swap.sourceSeat].alive && game.players[swap.targetSeat].alive) {
            swapHandsBetweenPlayers(game, swap.sourceSeat, swap.targetSeat);
            logEvent(game, "Hearthstone event.");
        } else {
            logEvent(game, "Hearthstone event.");
        }
        state.activeHandSwap = null;
    }

    function thawFrozenHandCards(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.frozenCardIds.length > 0) {
            const thawedCards = hsState.frozenCardIds
                .map((cardId) => ({
                    card: player.hand.find((item) => item.id === cardId) || null,
                    meta: hsState.frozenCardMeta && hsState.frozenCardMeta[cardId] ? hsState.frozenCardMeta[cardId] : null
                }))
                .filter((entry) => entry.card && entry.meta && entry.meta.byDawngrasp && typeof entry.meta.sourceSeat === "number");
            hsState.frozenCardIds = [];
            hsState.frozenCardMeta = {};
            thawedCards.forEach((entry) => {
                triggerDawngraspThaw(game, entry.meta.sourceSeat, seat, entry.card);
            });
            logEvent(game, `${player.name} 手牌中的冻结牌已解冻。`);
        }
    }

    function clearStartOfTurnEffects(game, seat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.corruptionNoHealActive) {
            hsState.corruptionNoHealActive = false;
            logEvent(game, `${player.name} 身上的【腐蚀术】禁疗效果结束了。`);
        }
        if (hsState.guldanHandBurnActive) {
            hsState.guldanHandBurnActive = false;
        }
        const appliedCardLimit = typeof hsState.nextTurnCardUseLimit === "number" ? hsState.nextTurnCardUseLimit : null;
        hsState.cardUseLimit = appliedCardLimit;
        hsState.nextTurnCardUseLimit = null;
        hsState.handLimitAdjust = typeof hsState.nextTurnHandLimitAdjust === "number" ? hsState.nextTurnHandLimitAdjust : 0;
        hsState.nextTurnHandLimitAdjust = 0;
        if (hsState.handLimitAdjust < 0) {
            logEvent(game, "Hearthstone event.");
        }
        if (typeof hsState.lowRoarTargetSeat === "number") {
            hsState.lowRoarTargetSeat = null;
            logEvent(game, "Hearthstone event.");
        }
        if (hsState.nzothEssenceSuit) {
            logEvent(game, `${player.name}'s Essence on ${hsState.nzothEssenceSuit} ends.`);
            hsState.nzothEssenceSuit = null;
        }
        if (hsState.nzothAwakenActive) {
            hsState.nzothAwakenActive = false;
            logEvent(game, `${player.name}'s Awaken effect ends.`);
        }
        if (hsState.magtheridonImmuneActive) {
            hsState.magtheridonImmuneActive = false;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggGuard)) {
            hsState.yoggGuardShanCount = hsState.yoggAwakened ? 2 : 1;
            hsState.yoggGuardCounterCount = hsState.yoggAwakened ? 2 : 1;
        }
        game.players.forEach((target) => {
            if (!target) {
                return;
            }
            const targetHsState = getPlayerHsState(target);
            if (targetHsState.jaraxxusAshSourceSeat === seat) {
                targetHsState.jaraxxusAshSourceSeat = null;
            }
        });
        let clearedMist = false;
        game.players.forEach((target) => {
            if (!target) {
                return;
            }
            const targetHsState = getPlayerHsState(target);
            if (!Array.isArray(targetHsState.toxicMistSources) || !targetHsState.toxicMistSources.includes(seat)) {
                return;
            }
            targetHsState.toxicMistSources = targetHsState.toxicMistSources.filter((sourceSeat) => sourceSeat !== seat);
            clearedMist = true;
        });
        if (clearedMist) {
            logEvent(game, "Hearthstone event.");
        }
        if (typeof hsState.cardUseLimit === "number") {
            logEvent(game, "Hearthstone event.");
        }
        const armor = getEquippedArmor(player);
        if (armor && armor.name === "hs_frozen_guard" && Array.isArray(armor.frozenShieldBlockedSuits) && armor.frozenShieldBlockedSuits.includes("heart")) {
            armor.frozenShieldBlockedSuits = armor.frozenShieldBlockedSuits.filter((suit) => suit !== "heart");
            logEvent(game, `${player.name} 的【凝冰护盾】失去了对红桃【杀】的免疫。`);
        }
    }

    function findLowRoarCollectorSeat(game, ownerSeat) {
        if (typeof ownerSeat !== "number") {
            return null;
        }
        const collector = game.players.find((player) => {
            if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.nefarianRoar)) {
                return false;
            }
            return getPlayerHsState(player).lowRoarTargetSeat === ownerSeat;
        });
        return collector ? collector.seat : null;
    }

    function processSpecialDiscardedCards(game, cards, ownerSeat) {
        const processed = [];
        (cards || []).filter(Boolean).forEach((card) => {
            if (card.name === "hs_kingsbane") {
                game.deck.push(card);
                logEvent(game, "【弑君】没有留在弃牌堆，而是回到了牌堆顶。");
                return;
            }
            if (card.name === "hs_valanyr") {
                card.valanyrOwnerSeat = typeof ownerSeat === "number" ? ownerSeat : null;
                const owner = typeof ownerSeat === "number" ? game.players[ownerSeat] : null;
                if (owner && owner.alive) {
                    drawCards(game, ownerSeat, 1);
                    logEvent(game, `${owner.name} 因【瓦兰奈尔】进入弃牌堆摸了 1 张牌。`);
                }
            }
            processed.push(card);
        });
        return processed;
    }

    function moveCardsToDiscard(game, cards, ownerSeat, sourceText = "") {
        const validCards = (cards || []).filter(Boolean);
        if (validCards.length === 0) {
            return [];
        }
        if (typeof ownerSeat === "number") {
            const owner = game.players[ownerSeat];
            clearBorrowedCardTracking(owner, validCards);
            if (owner && owner.alive && hasSkill(owner, HEARTHSTONE_SKILL_IDS.modresFireEye)) {
                const hsState = getPlayerHsState(owner);
                const fireEyeCards = validCards.filter((card) => isCardSource(card.name, "sha"));
                if (fireEyeCards.length > 0) {
                    hsState.fireEyeCards.push(...fireEyeCards);
                    logEvent(game, "Hearthstone event.");
                }
                const normalCards = validCards.filter((card) => !isCardSource(card.name, "sha"));
                if (normalCards.length === 0) {
                    return [];
                }
                const collectorSeat = findLowRoarCollectorSeat(game, ownerSeat);
                if (typeof collectorSeat === "number") {
                    gainCards(game, collectorSeat, normalCards, sourceText || "浣庡惣");
                    logEvent(game, "Hearthstone event.");
                    return [];
                }
                const redirectedCards = captureCardsForNzoth(game, normalCards, ownerSeat, sourceText);
                const finalCards = processSpecialDiscardedCards(game, redirectedCards, ownerSeat);
                game.discard.push(...finalCards);
                recordTurnDiscardedCards(game, finalCards);
                return finalCards;
            }
        }
        const collectorSeat = findLowRoarCollectorSeat(game, ownerSeat);
        if (typeof collectorSeat === "number") {
            gainCards(game, collectorSeat, validCards, sourceText || "浣庡惣");
            logEvent(game, "Hearthstone event.");
            return [];
        }
        const redirectedCards = captureCardsForNzoth(game, validCards, ownerSeat, sourceText);
        const finalCards = processSpecialDiscardedCards(game, redirectedCards, ownerSeat);
        game.discard.push(...finalCards);
        recordTurnDiscardedCards(game, finalCards);
        return finalCards;
    }

    function recordTurnDiscardedCards(game, cards) {
        if (!game || !game.turn || !Array.isArray(game.turn.discardedCardIds)) {
            return;
        }
        const seen = new Set(game.turn.discardedCardIds);
        (cards || []).filter(Boolean).forEach((card) => {
            if (!card || !card.id || seen.has(card.id)) {
                return;
            }
            seen.add(card.id);
            game.turn.discardedCardIds.push(card.id);
        });
    }

    function handleLoseLastHandTrigger(game, seat, beforeCount) {
        const player = game.players[seat];
        if (!player || !player.alive) {
            return;
        }
        if (beforeCount > 0 && player.hand.length === 0 && hasSkill(player, "lianying")) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
        }
    }

    function removeCardsByIds(game, seat, cardIds) {
        const player = game.players[seat];
        if (!player) {
            return [];
        }
        const idSet = new Set(cardIds);
        const removed = [];
        const beforeCount = player.hand.length;
        player.hand = player.hand.filter((card) => {
            if (idSet.has(card.id)) {
                removed.push(card);
                return false;
            }
            return true;
        });
        if (removed.length > 0) {
            const hsState = getPlayerHsState(player);
            const removedIds = new Set(removed.map((card) => card.id));
            if (Array.isArray(hsState.frozenCardIds) && hsState.frozenCardIds.length > 0) {
                hsState.frozenCardIds = hsState.frozenCardIds.filter((cardId) => !removedIds.has(cardId));
            }
            if (hsState.frozenCardMeta && typeof hsState.frozenCardMeta === "object") {
                removed.forEach((card) => {
                    delete hsState.frozenCardMeta[card.id];
                });
            }
            handleLoseLastHandTrigger(game, seat, beforeCount);
        }
        return removed;
    }

    function takeRandomCards(game, seat, count) {
        const player = game.players[seat];
        if (!player || player.hand.length === 0) {
            return [];
        }
        const chosen = shuffle(player.hand).slice(0, Math.min(count, player.hand.length));
        return removeCardsByIds(game, seat, chosen.map((card) => card.id));
    }

    function gainCards(game, seat, cards, sourceText) {
        const player = game.players[seat];
        if (!player || !player.alive || cards.length === 0) {
            return;
        }
        player.hand.push(...cards);
        if (sourceText) {
            logEvent(game, `${player.name} 获得了 ${cards.length} 张牌。`);
        }
        discardBurnedCardsFromHand(game, seat, cards);
    }

    function discardBurnedCardsFromHand(game, seat, cards) {
        const player = game.players[seat];
        if (!player || !player.alive || !Array.isArray(cards) || cards.length === 0) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        if (!hsState.guldanHandBurnActive) {
            return [];
        }
        const burnIds = cards
            .filter((card) => card && player.hand.some((item) => item.id === card.id))
            .map((card) => card.id);
        if (burnIds.length === 0) {
            return [];
        }
        const removed = removeCardsByIds(game, seat, burnIds);
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, seat, "古尔丹之手");
            logEvent(game, `${player.name} 受到【古尔丹之手】影响，获得的 ${removed.length} 张牌被直接弃置。`);
        }
        return removed;
    }

    function absorbDamageWithShields(game, targetSeat, amount) {
        const target = game.players[targetSeat];
        if (!target || amount <= 0) {
            return amount;
        }
        const hsState = getPlayerHsState(target);
        if (!hsState.shields || hsState.shields.length === 0) {
            return amount;
        }
        let prevented = 0;
        while (amount > 0 && hsState.shields.length > 0) {
            const shieldCard = hsState.shields.shift();
            moveCardsToDiscard(game, [shieldCard], targetSeat, "鍚炲櫖鎶ょ浘");
            prevented += 1;
            amount -= 1;
        }
        if (prevented > 0) {
            drawCards(game, targetSeat, prevented);
            logEvent(game, "Hearthstone event.");
        }
        return amount;
    }

    function applyYshaarjCorruptEffect(game, seat, card) {
        const player = game.players[seat];
        if (!player || !card || !hasSkill(player, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt)) {
            return;
        }
        const corruptNumber = player.turnFlags ? player.turnFlags.yshaarjCorruptNumber : null;
        if (!corruptNumber || !game.turn || game.turn.currentSeat !== seat) {
            return;
        }
        if (card.number >= corruptNumber) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
            return;
        }
        game.turn.shaLimit = (game.turn.shaLimit || 1) + 1;
        logEvent(game, "Hearthstone event.");
    }

    function trackPlayedCard(game, seat, cardName, card = null) {
        const player = game.players[seat];
        const meta = CARD_META[cardName];
        if (!player || !meta) {
            return;
        }
        player.turnFlags.cardsUsed = (player.turnFlags.cardsUsed || 0) + 1;
        if (!Array.isArray(player.turnFlags.usedCardNames)) {
            player.turnFlags.usedCardNames = [];
        }
        player.turnFlags.usedCardNames.push(cardName);
        const hsGameState = getGameHsState(game);
        if (hsGameState.usedCardTypes[meta.type] !== undefined) {
            hsGameState.usedCardTypes[meta.type] += 1;
        }
        if (meta.type === "trick" && hasSkill(player, HEARTHSTONE_SKILL_IDS.azsharaRelic)) {
            player.turnFlags.azsharaTrickCount = (player.turnFlags.azsharaTrickCount || 0) + 1;
            if (player.turnFlags.azsharaTrickCount % 3 === 0) {
                grantAzsharaRelic(game, seat);
            }
        }
        applyYshaarjCorruptEffect(game, seat, card);
        triggerTyrandeMeteor(game, seat, card);
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.edwinMiracle) && player.turnFlags.cardsUsed % 2 === 0) {
            drawCards(game, seat, 1);
            logEvent(game, "Hearthstone event.");
        }
        checkMidaReassembly(game);
    }

    function getShaSkillModifiers(game, seat) {
        const player = game.players[seat];
        const result = {
            forceDamage: false,
            damageBonus: 0
        };
        if (!player) {
            return result;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.lokholarReborn) && player.hp <= 2) {
            result.damageBonus += 1;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.edwinCombo) && (player.turnFlags.cardsUsed || 0) >= 3) {
            result.forceDamage = true;
            if ((player.turnFlags.cardsUsed || 0) >= 7) {
                result.damageBonus += 3;
            }
        }
        return result;
    }

    function getAttitude(game, seatA, seatB) {
        if (seatA === seatB) {
            return 10;
        }
        const source = game.players[seatA];
        const target = game.players[seatB];
        if (!source || !target || !target.alive) {
            return 0;
        }
        return getIdentityAttitudeValue(getGameBattleMode(game), source.identity, target.identity);
    }

    function chooseBestHealTarget(game, sourceSeat) {
        const source = game.players[sourceSeat];
        if (!source) {
            return null;
        }
        const candidates = game.players
            .filter((target) => target.alive)
            .map((target) => ({
                seat: target.seat,
                score: (target.seat === sourceSeat && target.hp < target.maxHp ? 1000 : 0)
                    + (getAttitude(game, sourceSeat, target.seat) >= 0 ? 200 : 0)
                    + (target.maxHp - target.hp) * 20
                    - target.hp
            }))
            .sort((a, b) => b.score - a.score);
        return candidates.length > 0 ? candidates[0].seat : null;
    }

    function triggerMidaVoidEnergy(game, sourceSeat, amount) {
        const player = game.players[sourceSeat];
        if (!player || !player.alive || amount <= 0 || !hasSkill(player, HEARTHSTONE_SKILL_IDS.midaVoid) || player.hp > 2) {
            return;
        }
        const targetSeat = chooseBestHealTarget(game, sourceSeat);
        if (typeof targetSeat !== "number") {
            return;
        }
        logEvent(game, "Hearthstone event.");
        recoverHp(game, targetSeat, amount, sourceSeat);
    }

    function registerNextShaDamageBonus(game, amount, label) {
        if (amount <= 0) {
            return;
        }
        const hsGameState = getGameHsState(game);
        hsGameState.nextShaDamageBonus = (hsGameState.nextShaDamageBonus || 0) + amount;
        logEvent(game, "Hearthstone event.");
    }

    function consumeNextShaDamageBonus(game) {
        const hsGameState = getGameHsState(game);
        const bonus = hsGameState.nextShaDamageBonus || 0;
        hsGameState.nextShaDamageBonus = 0;
        return bonus;
    }

    function queueMidaReassembly(game, seat) {
        const player = game.players[seat];
        if (!player || !hasSkill(player, HEARTHSTONE_SKILL_IDS.midaRebuild)) {
            return;
        }
        const hsGameState = getGameHsState(game);
        hsGameState.reassemblyWatchers = (hsGameState.reassemblyWatchers || []).filter((item) => item.seat !== seat);
        hsGameState.reassemblyWatchers.push({
            seat,
            basicAtDeath: hsGameState.usedCardTypes.basic,
            trickAtDeath: hsGameState.usedCardTypes.trick
        });
        logEvent(game, "Hearthstone event.");
    }

    function checkMidaReassembly(game) {
        const hsGameState = getGameHsState(game);
        if (!Array.isArray(hsGameState.reassemblyWatchers) || hsGameState.reassemblyWatchers.length === 0) {
            return;
        }
        const survivors = [];
        hsGameState.reassemblyWatchers.forEach((watcher) => {
            const player = game.players[watcher.seat];
            if (!player || player.alive || game.status !== "playing") {
                return;
            }
            const basicDelta = hsGameState.usedCardTypes.basic - watcher.basicAtDeath;
            const trickDelta = hsGameState.usedCardTypes.trick - watcher.trickAtDeath;
            if (basicDelta < 10 || trickDelta < 10) {
                survivors.push(watcher);
                return;
            }
            const hsState = getPlayerHsState(player);
            player.alive = true;
            player.hp = player.maxHp;
            player.turnFlags = freshTurnFlags();
            hsState.ghostPlayActive = false;
            hsState.deathResolved = false;
            drawCards(game, watcher.seat, 4);
            logEvent(game, "Hearthstone event.");
        });
        hsGameState.reassemblyWatchers = survivors;
    }
    function getHighestMaxHpSeats(game) {
        const alivePlayers = game.players.filter((player) => player.alive);
        if (alivePlayers.length === 0) {
            return [];
        }
        const highest = Math.max(...alivePlayers.map((player) => player.maxHp));
        return alivePlayers.filter((player) => player.maxHp === highest).map((player) => player.seat);
    }

    function getLowestHpSeats(game) {
        const alivePlayers = game.players.filter((player) => player.alive);
        if (alivePlayers.length === 0) {
            return [];
        }
        const lowest = Math.min(...alivePlayers.map((player) => player.hp));
        return alivePlayers.filter((player) => player.hp === lowest).map((player) => player.seat);
    }

    function chooseBestWoundedAllySeat(game, seat, options = {}) {
        const excludeSeat = typeof options.excludeSeat === "number" ? options.excludeSeat : null;
        const woundedAllies = game.players
            .filter((target) => target.alive && target.hp < target.maxHp && target.seat !== excludeSeat)
            .filter((target) => getAttitude(game, seat, target.seat) >= 0)
            .sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp) || a.hp - b.hp || a.hand.length - b.hand.length);
        return woundedAllies.length > 0 ? woundedAllies[0].seat : null;
    }

    function chooseBestEnemySeats(game, seat, count, options = {}) {
        const requireCards = Boolean(options.requireCards);
        return game.players
            .filter((target) => target.alive && target.seat !== seat && getAttitude(game, seat, target.seat) < 0)
            .filter((target) => !requireCards || target.hand.length > 0 || targetHasAnyEquipment(target))
            .sort((a, b) => {
                const cardDiff = (b.hand.length + getAllEquippedCards(b).length) - (a.hand.length + getAllEquippedCards(a).length);
                if (cardDiff !== 0) {
                    return cardDiff;
                }
                return a.hp - b.hp || b.maxHp - a.maxHp;
            })
            .slice(0, count)
            .map((target) => target.seat);
    }

    function useCthunWhisper(game, seat, options = {}) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunWhisper)) {
            return false;
        }
        const hsState = getPlayerHsState(player);
        const upgraded = Boolean(hsState.cthunAssembled);
        const trickCost = upgraded ? 3 : 1;
        const damage = upgraded ? 2 : 1;
        game.players.forEach((target) => {
            if (!target || !target.alive || target.seat === seat) {
                return;
            }
            const trickCards = target.hand
                .filter((card) => CARD_META[card.name] && CARD_META[card.name].type === "trick")
                .sort((a, b) => scoreCardForSeat(game, target.seat, a) - scoreCardForSeat(game, target.seat, b) || a.number - b.number)
                .slice(0, trickCost);
            if (trickCards.length === trickCost) {
                const removed = removeCardsByIds(game, target.seat, trickCards.map((card) => card.id));
                moveCardsToDiscard(game, removed, target.seat, "cthun-whisper");
                logEvent(game, `${target.name} discards ${removed.length} trick card(s) to answer Whisper.`);
                return;
            }
            dealDamage(game, seat, target.seat, damage, "cthun-whisper");
        });
        if (!options.free) {
            markSkillUsed(player, HEARTHSTONE_SKILL_IDS.cthunWhisper);
        }
        logEvent(game, `${player.name} resolves Whisper${upgraded ? " (Assembled)" : ""}.`);
        return true;
    }

    function chooseNzothAbyssMode(player) {
        const hsState = getPlayerHsState(player);
        const sinkCards = Array.isArray(hsState.nzothSinkCards) ? hsState.nzothSinkCards : [];
        const suitGroups = SUIT_ORDER.map((suit) => sinkCards.filter((card) => card.suit === suit)).filter((group) => group.length > 0);
        if (suitGroups.length >= 4) {
            return "big";
        }
        if (suitGroups.some((group) => group.length >= 2)) {
            return "small";
        }
        return null;
    }

    function removeNzothSinkCardsByIds(player, cardIds) {
        const hsState = getPlayerHsState(player);
        const idSet = new Set(cardIds);
        const removed = [];
        hsState.nzothSinkCards = hsState.nzothSinkCards.filter((card) => {
            if (idSet.has(card.id)) {
                removed.push(card);
                return false;
            }
            return true;
        });
        return removed;
    }

    function chooseReplayTargetSeats(game, sourceSeat, cardName, preferredTargets = []) {
        const meta = CARD_META[cardName];
        if (!meta || meta.type === "equip" || meta.targets === 0 || cardName === "tao" || cardName === "wuzhong" || cardName === "nanman" || cardName === "wanjian") {
            return [];
        }
        const preferred = Array.from(new Set(preferredTargets || []));
        if (validateTargetList(game, sourceSeat, cardName, preferred)) {
            return preferred;
        }
        const validTargets = getValidTargetSeats(game, sourceSeat, cardName);
        if (validTargets.length === 0) {
            return [];
        }
        if (cardName === "hs_linked_heal") {
            const allySeat = validTargets
                .filter((targetSeat) => getAttitude(game, sourceSeat, targetSeat) >= 0)
                .sort((seatA, seatB) => {
                    const a = game.players[seatA];
                    const b = game.players[seatB];
                    return (b.maxHp - b.hp) - (a.maxHp - a.hp) || a.hp - b.hp;
                })[0];
            return typeof allySeat === "number" ? [allySeat] : [validTargets[0]];
        }
        const requireCards = cardName === "guohe" || cardName === "shunshou";
        const enemySeat = chooseBestEnemySeats(game, sourceSeat, 1, { requireCards }).find((targetSeat) => validTargets.includes(targetSeat));
        return typeof enemySeat === "number" ? [enemySeat] : [validTargets[0]];
    }

    function discardUpToCardsFromPlayer(game, seat, count, sourceText = "") {
        const player = game.players[seat];
        if (!player || count <= 0) {
            return 0;
        }
        let total = 0;
        const fromHand = takeRandomCards(game, seat, count);
        if (fromHand.length > 0) {
            moveCardsToDiscard(game, fromHand, seat, sourceText);
            total += fromHand.length;
        }
        while (total < count) {
            const equipment = takeEquipmentFromPlayer(player);
            if (!equipment) {
                break;
            }
            moveCardsToDiscard(game, [equipment], seat, sourceText);
            total += 1;
        }
        return total;
    }

    function collectDiscardablePlayerCards(player) {
        if (!player) {
            return [];
        }
        const hsState = getPlayerHsState(player);
        const collected = [];
        if (player.hand.length > 0) {
            collected.push(...player.hand.splice(0));
        }
        const weapons = getEquippedWeapons(player);
        if (weapons.length > 0) {
            collected.push(...weapons);
            setEquippedWeapons(player, []);
        }
        if (player.equipment && player.equipment.armor) {
            collected.push(player.equipment.armor);
            player.equipment.armor = null;
        }
        if (hsState.hagathaHex && hsState.hagathaHex.card) {
            collected.push(hsState.hagathaHex.card);
            hsState.hagathaHex = null;
        }
        if (hsState.bottledLightning && hsState.bottledLightning.card) {
            collected.push(hsState.bottledLightning.card);
            hsState.bottledLightning = null;
        }
        if (hsState.guldanHandCurse && hsState.guldanHandCurse.card) {
            collected.push(hsState.guldanHandCurse.card);
            hsState.guldanHandCurse = null;
        }
        if (hsState.corruptionCurse && hsState.corruptionCurse.card) {
            collected.push(hsState.corruptionCurse.card);
            hsState.corruptionCurse = null;
        }
        if (hsState.felFireCards.length > 0) {
            collected.push(...hsState.felFireCards.splice(0));
        }
        if (hsState.nzothSinkCards.length > 0) {
            collected.push(...hsState.nzothSinkCards.splice(0));
        }
        if (hsState.shields.length > 0) {
            collected.push(...hsState.shields.splice(0));
        }
        if (hsState.fireEyeCards.length > 0) {
            collected.push(...hsState.fireEyeCards.splice(0));
        }
        if (hsState.faithCards.length > 0) {
            collected.push(...hsState.faithCards.splice(0));
        }
        if (hsState.twinspellCards.length > 0) {
            collected.push(...hsState.twinspellCards.splice(0));
        }
        if (hsState.tessUsedDiscard.length > 0) {
            collected.push(...hsState.tessUsedDiscard.splice(0));
        }
        hsState.faithBorrowedCardIds = [];
        hsState.twinspellBorrowedCardIds = [];
        return collected;
    }

    function collectPlayerCards(player) {
        const collected = collectDiscardablePlayerCards(player);
        if (!player) {
            return collected;
        }
        const hsState = getPlayerHsState(player);
        hsState.guldanHandBurnActive = false;
        hsState.corruptionNoHealActive = false;
        return collected;
    }

    function discardTargetCardsBySuit(game, sourceSeat, targetSeat, suit, sourceText = "") {
        const target = game.players[targetSeat];
        if (!target) {
            return 0;
        }
        const cardIds = target.hand.filter((card) => card.suit === suit).map((card) => card.id);
        const removed = removeCardsByIds(game, targetSeat, cardIds);
        let total = 0;
        if (removed.length > 0) {
            moveCardsToDiscard(game, removed, targetSeat, sourceText);
            total += removed.length;
        }
        const suitedWeapons = getEquippedWeapons(target).filter((card) => card.suit === suit);
        suitedWeapons.forEach((weapon) => {
            const removed = removeEquippedWeaponById(target, weapon.id);
            if (!removed) {
                return;
            }
            moveCardsToDiscard(game, [removed], targetSeat, sourceText);
            total += 1;
        });
        const armor = getEquippedArmor(target);
        if (armor && armor.suit === suit) {
            const removed = removeEquippedArmorById(target, armor.id);
            if (removed) {
                moveCardsToDiscard(game, [removed], targetSeat, sourceText);
                total += 1;
            }
        }
        return total;
    }

    function triggerBrukanElementalPower(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, HEARTHSTONE_SKILL_IDS.brukanElements)) {
            return;
        }
        const judgeCard = resolveJudgement(game, seat, "鍏冪礌涔嬪姏");
        if (!judgeCard) {
            return;
        }
        if (judgeCard.suit === "heart") {
            recoverHp(game, seat, 2);
            const allySeat = chooseBestWoundedAllySeat(game, seat, { excludeSeat: seat });
            if (typeof allySeat === "number") {
                recoverHp(game, allySeat, 2, seat);
            }
            logEvent(game, "Hearthstone event.");
            return;
        }
        if (judgeCard.suit === "club") {
            drawCards(game, seat, 3);
            logEvent(game, "Hearthstone event.");
            return;
        }
        if (judgeCard.suit === "spade") {
            const enemySeats = chooseBestEnemySeats(game, seat, 2);
            enemySeats.forEach((targetSeat) => {
                dealDamage(game, seat, targetSeat, 2, "鍏冪礌涔嬪姏");
            });
            logEvent(game, "Hearthstone event.");
            return;
        }
        const discardTargets = chooseBestEnemySeats(game, seat, 3, { requireCards: true });
        discardTargets.forEach((targetSeat) => {
            const removed = discardUpToCardsFromPlayer(game, targetSeat, 2, "鍏冪礌涔嬪姏");
            if (removed > 0) {
                logEvent(game, "Hearthstone event.");
            }
        });
        logEvent(game, "Hearthstone event.");
    }

    function handleShaNoDamage(game, sourceSeat, targetSeat, cardName = null) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !source.alive) {
            return;
        }
        if (hasSkill(source, HEARTHSTONE_SKILL_IDS.octosariSuppress)) {
            const targetHsState = getPlayerHsState(target);
            targetHsState.nextTurnCardUseLimit = typeof targetHsState.nextTurnCardUseLimit === "number"
                ? Math.min(targetHsState.nextTurnCardUseLimit, 2)
                : 2;
            logEvent(game, "Hearthstone event.");
        }
        if (isZyrellaModeActive(game, sourceSeat, "holy")) {
            logEvent(game, "Hearthstone event.");
            recoverHp(game, sourceSeat, 1);
        }
        if (cardName === "hs_soulfire") {
            queueSoulfireDiscardChoice(game, sourceSeat, targetSeat);
        }
        triggerPostShaWeaponEffects(game, sourceSeat, targetSeat);
    }

    function consumeToxicMistCosts(game, seat, playedCard) {
        const player = game.players[seat];
        if (!player) {
            return okResult();
        }
        const activeSources = Array.from(new Set((getPlayerHsState(player).toxicMistSources || []).filter((sourceSeat) => {
            const source = game.players[sourceSeat];
            return Boolean(source && source.alive);
        })));
        for (let index = 0; index < activeSources.length; index += 1) {
            const sourceSeat = activeSources[index];
            const source = game.players[sourceSeat];
            const candidate = player.hand
                .filter((card) => card.id !== playedCard.id && card.number > playedCard.number)
                .sort((a, b) => a.number - b.number || a.id.localeCompare(b.id))[0];
            if (!candidate) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, [candidate.id]);
            moveCardsToDiscard(game, removed, seat, "姣掗浘");
            logEvent(game, "Hearthstone event.");
        }
        return okResult();
    }

    function drawCardsIgnoringAlive(game, seat, count) {
        const player = game.players[seat];
        if (!player) {
            return [];
        }
        const drawn = [];
        for (let index = 0; index < count; index += 1) {
            ensureDeck(game);
            if (game.deck.length === 0) {
                break;
            }
            const card = game.deck.pop();
            player.hand.push(card);
            drawn.push(card);
        }
        if (drawn.length > 0) {
            logEvent(game, "Hearthstone event.");
        }
        return drawn;
    }

    function chooseOctosariGiftTargetSeat(game, seat) {
        const candidates = game.players
            .filter((target) => target.alive && target.seat !== seat)
            .sort((a, b) => {
                const attitudeDiff = getAttitude(game, seat, b.seat) - getAttitude(game, seat, a.seat);
                if (attitudeDiff !== 0) {
                    return attitudeDiff;
                }
                return a.hp - b.hp || a.hand.length - b.hand.length;
            });
        return candidates.length > 0 ? candidates[0].seat : null;
    }

    function getOctosariGiftCardIds(game, seat) {
        const player = game.players[seat];
        if (!player || player.hand.length === 0) {
            return [];
        }
        const cards = player.hand
            .slice()
            .filter((card) => {
                const meta = CARD_META[card.name];
                const modes = getPlayableModesForCard(game, seat, card);
                return card.name === "tao"
                    || card.name === "shan"
                    || (meta && meta.type === "equip")
                    || modes.length === 0
                    || modes.every((mode) => mode === "tao" || (CARD_META[mode] && CARD_META[mode].type === "equip"));
            })
            .sort((a, b) => {
                const aPriority = a.name === "tao" ? 0 : a.name === "shan" ? 1 : 2;
                const bPriority = b.name === "tao" ? 0 : b.name === "shan" ? 1 : 2;
                return aPriority - bPriority || a.number - b.number;
            });
        const giftCount = Math.min(cards.length, Math.max(1, Math.floor(player.hand.length / 2)));
        return cards.slice(0, giftCount).map((card) => card.id);
    }

    function scoreOctosariTarget(game, seat, targetSeat, mode) {
        const player = game.players[seat];
        const target = game.players[targetSeat];
        if (!player || !target) {
            return -999;
        }
        const attitude = getAttitude(game, seat, targetSeat);
        if (attitude >= 0) {
            return -999;
        }
        let score = (target.maxHp - target.hp) * 2 + (4 - target.hp) * 3 + target.hand.length;
        if (mode === "guohe" || mode === "shunshou") {
            score += target.hand.length * 2;
        }
        if (mode === "juedou") {
            score += Math.max(0, player.hand.length - target.hand.length);
        }
        return score;
    }

    function chooseOctosariAction(game, seat) {
        const player = game.players[seat];
        if (!player || player.hand.length === 0) {
            return null;
        }
        let best = null;
        player.hand.forEach((card) => {
            const modes = getPlayableModesForCard(game, seat, card).filter((mode) => mode !== "tao" && !(CARD_META[mode] && CARD_META[mode].type === "equip"));
            modes.forEach((mode) => {
                if (mode === "wuzhong") {
                    if (!best || best.score < 12) {
                        best = { action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score: 12 };
                    }
                    return;
                }
                if (mode === "nanman" || mode === "wanjian") {
                    const score = game.players.reduce((total, target) => {
                        if (!target.alive || target.seat === seat) {
                            return total;
                        }
                        return total + (getAttitude(game, seat, target.seat) < 0 ? 2 : -2);
                    }, 6);
                    if (!best || score > best.score) {
                        best = { action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [] }, score };
                    }
                    return;
                }
                getValidTargetSeats(game, seat, mode).forEach((targetSeat) => {
                    const score = scoreOctosariTarget(game, seat, targetSeat, mode);
                    if (!best || score > best.score) {
                        best = { action: { type: "playCard", cardId: card.id, asCard: mode, targetSeats: [targetSeat] }, score };
                    }
                });
            });
        });
        return best && best.score > -100 ? best.action : null;
    }

    function finalizePlayerDeath(game, seat, sourceSeat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        if (hsState.deathResolved) {
            return;
        }
        hsState.deathResolved = true;
        hsState.ghostPlayActive = false;
        const hsGameState = getGameHsState(game);
        if (hsGameState.octosariDeathrattle && hsGameState.octosariDeathrattle.seat === seat) {
            hsGameState.octosariDeathrattle = null;
        }
        game.players.forEach((target) => {
            if (!target) {
                return;
            }
            const targetHsState = getPlayerHsState(target);
            targetHsState.toxicMistSources = (targetHsState.toxicMistSources || []).filter((item) => item !== seat);
        });
        const killer = typeof sourceSeat === "number" ? game.players[sourceSeat] : null;
        if (killer && killer.alive && hasSkill(killer, HEARTHSTONE_SKILL_IDS.natalieAbsorb)) {
            const captured = collectPlayerCards(player);
            if (captured.length > 0) {
                gainCards(game, sourceSeat, captured, "鍚告敹");
            }
            killer.maxHp += player.maxHp;
            killer.hp = killer.maxHp;
            logEvent(game, "Hearthstone event.");
        } else {
            const ownedCards = collectPlayerCards(player);
            if (ownedCards.length > 0) {
                moveCardsToDiscard(game, ownedCards, seat, "闃典骸");
            }
        }
        queueMidaReassembly(game, seat);
        logEvent(game, "Hearthstone event.");
        if (getGameBattleMode(game) === "identity" && typeof sourceSeat === "number") {
            if (killer && killer.alive && player.identity === "rebel") {
                drawCards(game, sourceSeat, 3);
                logEvent(game, "Hearthstone event.");
            }
            if (killer && killer.alive && killer.identity === "lord" && player.identity === "loyalist") {
                if (killer.hand.length > 0) {
                    moveCardsToDiscard(game, killer.hand.splice(0), sourceSeat, "璇潃蹇犺嚕");
                }
                logEvent(game, "Hearthstone event.");
            }
        }
        const winner = determineWinner(game);
        if (winner) {
            endGame(game, winner);
            return;
        }
        maybeAdvanceIfCurrentDead(game);
    }

    function continueOctosariDeathrattle(game) {
        const hsGameState = getGameHsState(game);
        const deathrattle = hsGameState.octosariDeathrattle;
        if (!deathrattle || game.pending || game.status !== "playing") {
            return;
        }
        const player = game.players[deathrattle.seat];
        if (!player) {
            hsGameState.octosariDeathrattle = null;
            return;
        }
        let safety = 0;
        while (game.status === "playing" && !game.pending && player.hand.length > 0 && safety < 24) {
            safety += 1;
            const action = chooseOctosariAction(game, deathrattle.seat);
            if (!action) {
                break;
            }
            const result = handlePlayCardAction(game, deathrattle.seat, action);
            if (!result.ok) {
                break;
            }
        }
        if (!game.pending) {
            finalizePlayerDeath(game, deathrattle.seat, deathrattle.sourceSeat);
        }
    }

    function startOctosariDeathrattle(game, seat, sourceSeat) {
        const player = game.players[seat];
        if (!player) {
            return;
        }
        const hsState = getPlayerHsState(player);
        hsState.ghostPlayActive = true;
        getGameHsState(game).octosariDeathrattle = { seat, sourceSeat };
        drawCardsIgnoringAlive(game, seat, 12);
        const giftTargetSeat = chooseOctosariGiftTargetSeat(game, seat);
        if (typeof giftTargetSeat === "number") {
            const giftIds = getOctosariGiftCardIds(game, seat);
            if (giftIds.length > 0) {
                const gifted = removeCardsByIds(game, seat, giftIds);
                gainCards(game, giftTargetSeat, gifted, "浜¤");
                logEvent(game, "Hearthstone event.");
            }
        }
        logEvent(game, "Hearthstone event.");
        continueOctosariDeathrattle(game);
    }

    function continueHearthstoneAutoEffects(game) {
        while (game.status === "playing" && !game.pending) {
            const hsGameState = getGameHsState(game);
            if (typeof hsGameState.pendingTurnFinishSeat === "number") {
                const resumeSeat = hsGameState.pendingTurnFinishSeat;
                hsGameState.pendingTurnFinishSeat = null;
                completeQueuedTurnFinish(game, resumeSeat);
                continue;
            }
            const currentSeat = game.turn ? game.turn.currentSeat : null;
            const currentPlayer = typeof currentSeat === "number" ? game.players[currentSeat] : null;
            if (currentPlayer && getPlayerHsState(currentPlayer).marrowgarSkipTurn) {
                getPlayerHsState(currentPlayer).marrowgarSkipTurn = false;
                requestEndTurn(game);
                continue;
            }
            if (runQueuedAutoEffect(game)) {
                continue;
            }
            continueOctosariDeathrattle(game);
            break;
        }
    }
    function localizeSuitName(suit) {
        return {
            spade: "黑桃",
            heart: "红桃",
            club: "梅花",
            diamond: "方片"
        }[suit] || suit;
    }

    function localizeInlineToken(token) {
        if (!token) {
            return token;
        }
        if (CARD_META[token]) {
            return CARD_META[token].label;
        }
        return {
            system: "系统",
            draw: "摸牌",
            sink: "沉落",
            "replace-weapon": "替换武器",
            "cthun-whisper": "低语",
            "guldan-fel-fire": "邪火",
            "guldan-soul-split": "灵魂分流",
            "alleria-arrow": "利箭",
            "ice-fire": "冰火",
            "kazzak-cleave": "顺劈斩",
            "ragnaros-judgement": "审判烈焰",
            "lightning-bolt": "闪电箭",
            frostbolt: "寒冰箭",
            soulfire: "灵魂之火",
            guard: "护心",
            holy: "圣光",
            void: "虚空",
            "?": "技能效果"
        }[token] || localizeSuitName(token);
    }

    function localizeEngineText(text) {
        if (!text) {
            return text;
        }

        const exactMap = {
            "Hearthstone event.": "炉石效果结算。",
            "Invalid action.": "无效操作。",
            "Unknown action.": "未知操作。",
            "You do not have this skill.": "你没有这个技能。",
            "Fel Fire has already been used this turn.": "本回合已使用过【邪火】。",
            "Fel Fire requires discarding exactly 2 cards.": "发动【邪火】需要恰好弃置2张牌。",
            "Choose another living target.": "请选择另一名存活角色。",
            "The target has no weapon to seize.": "目标没有可夺取的武器。",
            "The selected discard cards were not found.": "没有找到所选的弃置牌。",
            "Failed to seize the target weapon.": "夺取目标武器失败。",
            "Soul Split has already been used this turn.": "本回合已使用过【灵魂分流】。",
            "Choose a living target.": "请选择一名存活角色。",
            "Whisper has already been used this turn.": "本回合已使用过【低语】。",
            "There is no other living target.": "场上没有其他存活角色。",
            "Failed to resolve Whisper.": "【低语】结算失败。",
            "There are not enough Sink cards to use Abyss.": "沉落牌数量不足，无法发动【深渊】。",
            "There are not enough matching Sink cards.": "没有足够的同花色沉落牌。",
            "Essence has already been used this turn.": "本回合已使用过【精华】。",
            "You need at least 1 hand card to set Essence.": "设置【精华】至少需要1张手牌。",
            "Awaken has already been used.": "【苏醒】已经使用过了。",
            "You cannot reduce max HP any further.": "你的体力上限不能再降低了。",
            "Arrow has already been used this turn.": "本回合已使用过【利箭】。",
            "The target has no card to discard.": "目标没有可弃置的牌。",
            "Failed to discard the marked card.": "弃置标记牌失败。",
            "The current player cannot play a card.": "当前行动角色不能出牌。",
            "That card was not found in hand.": "手牌中未找到这张牌。",
            "That card cannot be used that way right now.": "这张牌当前不能以这种方式使用。",
            "The selected targets are invalid.": "所选目标无效。",
            "Sleep prevents this player from using cards.": "休眠效果阻止该角色使用牌。",
            "Failed to play the selected card.": "打出所选卡牌失败。",
            "Only weapon equipment is supported right now.": "当前只支持装备武器牌。",
            "The acting character is invalid.": "行动角色无效。"
        };
        if (exactMap[text]) {
            return exactMap[text];
        }

        let match = text.match(/^(.+) counters \[(.+)\] with Guard\.$/);
        if (match) {
            return `${match[1]}用【护心】抵消了【${match[2]}】。`;
        }
        match = text.match(/^(.+) uses a virtual Dodge from Guard\.$/);
        if (match) {
            return `${match[1]}发动【护心】，视为打出了一张【闪】。`;
        }
        match = text.match(/^(.+) resolves a Shatter \((\d+)\/4\)\.$/);
        if (match) {
            return `${match[1]}结算了一次【破碎】（${match[2]}/4）。`;
        }
        match = text.match(/^(.+)'s C'Thun is assembled\.$/);
        if (match) {
            return `${match[1]}的克苏恩已组装完成。`;
        }
        match = text.match(/^(.+) resolves from (.+)\.$/);
        if (match) {
            return `【${match[1]}】因${localizeInlineToken(match[2])}而结算。`;
        }
        match = text.match(/^(.+) gains \+1 max HP from \[(.+)\]\.$/);
        if (match) {
            return `${match[1]}因【${match[2]}】获得了1点体力上限。`;
        }
        match = text.match(/^(.+) gains 3 distant Charges from \[(.+)\]\.$/);
        if (match) {
            return `${match[1]}因【${match[2]}】获得了3张远程【冲锋】。`;
        }
        match = text.match(/^(.+) chooses Holy Touch for this turn\.$/);
        if (match) {
            return `${match[1]}本回合选择了【神圣之触】。`;
        }
        match = text.match(/^(.+) chooses Void Spike for this turn\.$/);
        if (match) {
            return `${match[1]}本回合选择了【虚空之刺】。`;
        }
        match = text.match(/^(.+) gains \[(.+)\] from Relic\.$/);
        if (match) {
            return `${match[1]}从遗物中获得了【${match[2]}】。`;
        }
        match = text.match(/^(.+) stores (\d+) card\(s\) as Sink from (.+)\.$/);
        if (match) {
            return `${match[1]}因${localizeInlineToken(match[3])}将 ${match[2]} 张牌作为“沉落”收存。`;
        }
        match = text.match(/^(.+)'s Arcane restores 1 HP\.$/);
        if (match) {
            return `${match[1]}的【奥数】回复了1点体力。`;
        }
        match = text.match(/^(.+) marks a card in (.+)'s hand with Arcane\.$/);
        if (match) {
            return `${match[1]}用【奥数】标记了${match[2]}手中的一张牌。`;
        }
        match = text.match(/^(.+)'s Arcane turns the marked card into Fireball\.$/);
        if (match) {
            return `${match[1]}的【奥数】将被标记的牌转化成了【火球术】。`;
        }
        match = text.match(/^(.+) discards \[(.+)\] because it cannot be resolved immediately\.$/);
        if (match) {
            return `${match[1]}弃置了【${match[2]}】，因为它当前无法立即结算。`;
        }
        match = text.match(/^(.+) triggers Biyue\.$/);
        if (match) {
            return `${match[1]}触发了【闭月】。`;
        }
        match = text.match(/^(.+) gains 1 Blade from Dragonblade\.$/);
        if (match) {
            return `${match[1]}因【龙王战刃】获得了1枚战刃标记。`;
        }
        match = text.match(/^(.+) is immune to freeze from Ice Fire\.$/);
        if (match) {
            return `${match[1]}免疫了【冰火】带来的冻结效果。`;
        }
        match = text.match(/^(.+) has 1 hand card frozen by \[(.+)\]\.$/);
        if (match) {
            return `${match[1]}有1张手牌因【${localizeInlineToken(match[2])}】被冻结。`;
        }
        match = text.match(/^(.+) is immune to this damage\.$/);
        if (match) {
            return `${match[1]}免疫了这次伤害。`;
        }
        match = text.match(/^(.+) ignores damage from a red card\.$/);
        if (match) {
            return `${match[1]}无视了来自红色牌的伤害。`;
        }
        match = text.match(/^(.+) takes (\d+) damage instead of recovering HP because of Awaken\.$/);
        if (match) {
            return `${match[1]}因【苏醒】改为受到 ${match[2]} 点伤害，而不是回复体力。`;
        }
        match = text.match(/^(.+) helps (.+) recover (\d+) HP\.$/);
        if (match) {
            return `${match[1]}帮助${match[2]}回复了 ${match[3]} 点体力。`;
        }
        match = text.match(/^(.+) recovers (\d+) HP\.$/);
        if (match) {
            return `${match[1]}回复了 ${match[2]} 点体力。`;
        }
        match = text.match(/^(.+) will skip the rest of this turn because of Reforge\.$/);
        if (match) {
            return `${match[1]}因【骸骨重铸】将跳过本回合剩余阶段。`;
        }
        match = text.match(/^(.+)'s frozen hand cards thawed\.$/);
        if (match) {
            return `${match[1]}被冻结的手牌恢复了正常。`;
        }
        match = text.match(/^(.+)'s Essence on (.+) ends\.$/);
        if (match) {
            return `${match[1]}的【精华】${localizeSuitName(match[2])}效果结束了。`;
        }
        match = text.match(/^(.+)'s Awaken effect ends\.$/);
        if (match) {
            return `${match[1]}的【苏醒】效果结束了。`;
        }
        match = text.match(/^(.+) discards (\d+) trick card\(s\) to answer Whisper\.$/);
        if (match) {
            return `${match[1]}弃置了 ${match[2]} 张锦囊牌来响应【低语】。`;
        }
        match = text.match(/^(.+) resolves Whisper(?: \((Assembled)\))?\.$/);
        if (match) {
            return `${match[1]}发动了【低语】${match[2] ? "（已组装）" : ""}。`;
        }
        match = text.match(/^(.+)'s Hand of Fate awakens\.$/);
        if (match) {
            return `${match[1]}的【命运之手】觉醒了。`;
        }
        match = text.match(/^(.+) spends 1 Blade to draw 2 cards\.$/);
        if (match) {
            return `${match[1]}消耗了1枚战刃标记并摸了2张牌。`;
        }
        match = text.match(/^(.+) uses Fel Fire on (.+), seizing \[(.+)\]\.$/);
        if (match) {
            return `${match[1]}对${match[2]}发动【邪火】，夺取了【${match[3]}】。`;
        }
        match = text.match(/^(.+) uses Soul Split on (.+)\.$/);
        if (match) {
            return `${match[1]}对${match[2]}发动了【灵魂分流】。`;
        }
        match = text.match(/^(.+) consumes (\d+) Sink cards for Abyss\.$/);
        if (match) {
            return `${match[1]}为发动【深渊】消耗了 ${match[2]} 张沉落牌。`;
        }
        match = text.match(/^(.+) consumes 2 (.+) Sink cards for Abyss\.$/);
        if (match) {
            return `${match[1]}为发动【深渊】消耗了2张${localizeSuitName(match[2])}沉落牌。`;
        }
        match = text.match(/^(.+) sets Essence to (.+)\.$/);
        if (match) {
            return `${match[1]}将【精华】设定为${localizeSuitName(match[2])}。`;
        }
        match = text.match(/^(.+) uses Awaken and twists all healing until the next turn\.$/);
        if (match) {
            return `${match[1]}发动了【苏醒】，直到下回合开始前所有回复都会被扭转。`;
        }
        match = text.match(/^(.+) uses Arrow on (.+), discarding a marked card with number (\d+)\.$/);
        if (match) {
            return `${match[1]}对${match[2]}发动【利箭】，弃置了一张点数为 ${match[3]} 的标记牌。`;
        }
        match = text.match(/^(.+) chooses to take damage from Arrow\.$/);
        if (match) {
            return `${match[1]}选择承受【利箭】造成的伤害。`;
        }
        match = text.match(/^(.+) lets (.+) draw cards from Arrow\.$/);
        if (match) {
            return `${match[1]}选择让${match[2]}因【利箭】摸牌。`;
        }
        match = text.match(/^(.+) draws 1 fewer card because of Flesh to Ash\.$/);
        if (match) {
            return `${match[1]}因【血肉成灰】少摸了1张牌。`;
        }
        match = text.match(/^(.+) equips \[(.+)\]\.$/);
        if (match) {
            return `${match[1]}装备了【${match[2]}】。`;
        }
        match = text.match(/^(.+) uses \[(.+)\](?: on (.+))?\.$/);
        if (match) {
            return `${match[1]}使用了【${match[2]}】${match[3] ? `，目标为${match[3]}` : ""}。`;
        }
        match = text.match(/^(.+) triggers Jizhi\.$/);
        if (match) {
            return `${match[1]}触发了【集智】。`;
        }
        match = text.match(/^(.+) makes this Kill deal forced damage\.$/);
        if (match) {
            return `${match[1]}令这张【杀】造成强制伤害。`;
        }
        match = text.match(/^(.+) gains \+(\d+) damage for this Kill\.$/);
        if (match) {
            return `${match[1]}令这张【杀】伤害 +${match[2]}。`;
        }
        match = text.match(/^Spores grant this Kill \+(\d+) damage\.$/);
        if (match) {
            return `【孢子】令这张【杀】伤害 +${match[1]}。`;
        }
        match = text.match(/^Lunar Eclipse grants this Kill \+(\d+) damage\.$/);
        if (match) {
            return `【月蚀】令这张【杀】伤害 +${match[1]}。`;
        }
        match = text.match(/^(.+) triggers the combo effect of Eviscerate\.$/);
        if (match) {
            return `${match[1]}触发了【刺骨】的连击效果。`;
        }
        match = text.match(/^(.+)'s Fel repeats the card and draws 2 cards\.$/);
        if (match) {
            return `${match[1]}的【邪能】重放了此牌，并摸了2张牌。`;
        }
        match = text.match(/^(.+) returns the used Kill to hand in a frozen state\.$/);
        if (match) {
            return `${match[1]}将用过的【杀】以冻结状态收回了手牌。`;
        }
        match = text.match(/^(.+)'s Ice Fire adds 1 damage\.$/);
        if (match) {
            return `${match[1]}的【冰火】使本次伤害 +1。`;
        }
        match = text.match(/^(.+) deals (\d+) damage to (.+) \((.+)\)\.$/);
        if (match) {
            return `${localizeInlineToken(match[1])}对${match[3]}造成了 ${match[2]} 点伤害（${localizeInlineToken(match[4])}）。`;
        }
        match = text.match(/^(.+)'s Smash triggered\.$/);
        if (match) {
            return `${match[1]}触发了【猛击】。`;
        }
        match = text.match(/^(.+)'s Volley refreshed Arrow\.$/);
        if (match) {
            return `${match[1]}的【箭雨】刷新了【利箭】。`;
        }
        match = text.match(/^(.+) gains dormant immunity after taking damage\.$/);
        if (match) {
            return `${match[1]}在受伤后获得了休眠免疫。`;
        }
        match = text.match(/^(.+) spends 1 Blade for Cleave\.$/);
        if (match) {
            return `${match[1]}消耗了1枚战刃标记来发动【顺劈斩】。`;
        }
        match = text.match(/^(.+) gains \+1 Kill damage and \+1 Kill use this turn\.$/);
        if (match) {
            return `${match[1]}本回合获得了【杀】伤害 +1 且可额外使用1次【杀】。`;
        }
        match = text.match(/^(.+) will repeat the next card they use\.$/);
        if (match) {
            return `${match[1]}下次使用的牌将会额外结算一次。`;
        }
        match = text.match(/^(.+) loses 1 card to Guohe\.$/);
        if (match) {
            return `${match[1]}因【过河拆桥】失去了1张牌。`;
        }
        match = text.match(/^(.+) steals 1 card from (.+)\.$/);
        if (match) {
            return `${match[1]}从${match[2]}处获得了1张牌。`;
        }

        match = text.match(/^You can use at most (\d+) cards this turn\.$/);
        if (match) {
            return `本回合最多只能使用 ${match[1]} 张牌。`;
        }

        return text;
    }

    function failResult(message) {
        return { ok: false, message: localizeEngineText(message) };
    }

    function logEvent(game, text) {
        game.log.unshift({ id: createId("log"), text: localizeEngineText(text) });
        if (game.log.length > MAX_LOG) {
            game.log = game.log.slice(0, MAX_LOG);
        }
    }

    function setGameVisualEffect(game, effect) {
        if (!game || !effect) {
            return;
        }
        game.visualEffect = {
            id: createId("fx"),
            createdAt: Date.now(),
            ...effect
        };
    }

    function getAliveSeats(game) {
        return game.players.filter((player) => player.alive).map((player) => player.seat);
    }

    function getNextAliveSeat(game, fromSeat) {
        const aliveSeats = getAliveSeats(game);
        if (aliveSeats.length === 0) {
            return null;
        }
        const sorted = aliveSeats.slice().sort((a, b) => a - b);
        for (let i = 0; i < sorted.length; i += 1) {
            if (sorted[i] > fromSeat) {
                return sorted[i];
            }
        }
        return sorted[0];
    }

    function getDistance(game, fromSeat, toSeat) {
        const aliveSeats = getAliveSeats(game).sort((a, b) => a - b);
        const fromIndex = aliveSeats.indexOf(fromSeat);
        const toIndex = aliveSeats.indexOf(toSeat);
        if (fromIndex === -1 || toIndex === -1) {
            return Number.POSITIVE_INFINITY;
        }
        const diff = Math.abs(fromIndex - toIndex);
        return Math.min(diff, aliveSeats.length - diff);
    }

    function getAttackRange(player) {
        return hasSkill(player, "mashu") ? 2 : 1;
    }

    function pickTuxiTargetSeat(game, seat) {
        const enemies = game.players
            .filter((player) => player.alive && player.seat !== seat && player.hand.length > 0)
            .filter((player) => getAttitude(game, seat, player.seat) < 0)
            .sort((a, b) => b.hand.length - a.hand.length || a.hp - b.hp);
        return enemies.length > 0 ? enemies[0].seat : null;
    }

    function canUseShaThisTurn(game, seat) {
        const player = game.players[seat];
        if (isGhostPlayActive(player)) {
            return true;
        }
        if (getPlayerHsState(player).cthunEyeChargeCount > 0) {
            return true;
        }
        if (hasSkill(player, "paoxiao")) {
            return true;
        }
        return game.turn && game.turn.shaUsed < 1;
    }

    function cardCanBeTarget(game, sourceSeat, targetSeat, cardName) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        if (!source || !target || !canPlayerAct(source) || !target.alive || sourceSeat === targetSeat) {
            return false;
        }
        if (hasSkill(target, "kongcheng") && target.hand.length === 0 && (cardName === "sha" || cardName === "juedou")) {
            return false;
        }
        if (cardName === "sha") {
            return getDistance(game, sourceSeat, targetSeat) <= getAttackRange(source);
        }
        if (cardName === "shunshou") {
            return target.hand.length > 0 && getDistance(game, sourceSeat, targetSeat) <= 1;
        }
        if (cardName === "guohe") {
            return target.hand.length > 0;
        }
        if (cardName === "juedou") {
            return true;
        }
        return true;
    }

    function getValidTargetSeats(game, seat, cardName) {
        return game.players
            .filter((player) => player.alive && player.seat !== seat)
            .filter((player) => cardCanBeTarget(game, seat, player.seat, cardName))
            .map((player) => player.seat);
    }

    function getPlayableModesForCard(game, seat, card) {
        const player = game.players[seat];
        const modes = new Set();
        if (!player || !player.alive) {
            return [];
        }
        if (card.name === "sha" && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (card.name === "tao" && player.hp < player.maxHp) {
            modes.add("tao");
        }
        if (card.name === "juedou" && getValidTargetSeats(game, seat, "juedou").length > 0) {
            modes.add("juedou");
        }
        if (card.name === "guohe" && getValidTargetSeats(game, seat, "guohe").length > 0) {
            modes.add("guohe");
        }
        if (card.name === "shunshou" && getValidTargetSeats(game, seat, "shunshou").length > 0) {
            modes.add("shunshou");
        }
        if (card.name === "nanman") {
            modes.add("nanman");
        }
        if (card.name === "wanjian") {
            modes.add("wanjian");
        }
        if (card.name === "wuzhong") {
            modes.add("wuzhong");
        }
        if (hasSkill(player, "wusheng") && isRed(card) && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (hasSkill(player, "longdan") && card.name === "shan" && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (hasSkill(player, "qixi") && isBlack(card) && getValidTargetSeats(game, seat, "guohe").length > 0) {
            modes.add("guohe");
        }
        return Array.from(modes);
    }

    function cardCanRespond(player, card, responseName) {
        if (card.name === responseName) {
            return true;
        }
        if (responseName === "sha") {
            if (hasSkill(player, "wusheng") && isRed(card)) {
                return true;
            }
            if (hasSkill(player, "longdan") && card.name === "shan") {
                return true;
            }
        }
        if (responseName === "shan") {
            if (hasSkill(player, "longdan") && card.name === "sha") {
                return true;
            }
            if (hasSkill(player, "qingguo") && isBlack(card)) {
                return true;
            }
            if (hasSkill(player, HEARTHSTONE_SKILL_IDS.modresFireEye) && card.name === "sha") {
                return true;
            }
        }
        return false;
    }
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
            if (pending.reason === "endTurn") {
                triggerKelthuzadRecycle(game, actorSeat, removed.length);
            }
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
                if (!card || card.name !== "tao") {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, [action.cardId]);
                game.discard.push(...removed);
                recoverHp(game, pending.targetSeat, 1, actorSeat);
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
        /*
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
                moveCardsToDiscard(game, removed, actorSeat, "閺冪姴娼ユ稉宥嗘噮");
                logEvent(game, "Hearthstone event.");
                game.pending = canResumePending(game, pending.resume) ? pending.resume : null;
                return okResult();
            }
            if (action.type === "pass") {
                game.pending = null;
                dealDamage(game, pending.sourceSeat, pending.targetSeat, 1, "閺冪姴娼ユ稉宥嗘噮", pending.resume);
                maybeAdvanceIfCurrentDead(game);
                return okResult();
            }
            return failResult("Invalid action.");
        }
        */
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
                game.discard.push(...removed);
                logEvent(game, "Hearthstone event.");
                if (pending.type === "sha-response") {
                    game.pending = null;
                    logEvent(game, "Hearthstone event.");
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    advanceAoeQueue(game);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const currentResponder = pending.seat;
                    const nextResponder = pending.otherSeat;
                    game.pending = {
                        type: "duel-response",
                        seat: nextResponder,
                        otherSeat: currentResponder,
                        responseCard: "sha",
                        required: hasSkill(game.players[currentResponder], "wushuang") ? 2 : 1,
                        damage: pending.damage
                    };
                    return okResult();
                }
            }
            if (action.type === "pass") {
                if (pending.type === "sha-response") {
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.targetSeat, pending.damage, "鏉€");
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    const reason = pending.cardName === "nanman" ? "鍗楄洰鍏ヤ镜" : "涓囩榻愬彂";
                    const nextPending = buildNextAoePending(pending);
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.seat, 1, reason, nextPending);
                    if (!game.pending) {
                        game.pending = nextPending;
                    }
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const loserSeat = pending.seat;
                    const sourceSeat = pending.otherSeat;
                    game.pending = null;
                    dealDamage(game, sourceSeat, loserSeat, pending.damage, "鍐虫枟");
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
            }
            return failResult("Invalid action.");
        }
        return failResult("Invalid action.");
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
        recordTurnDiscardedCards(game, [card]);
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
        amount = absorbDamageWithShields(game, targetSeat, amount);
        if (amount <= 0) {
            return;
        }
        target.hp -= amount;
        const sourceName = typeof sourceSeat === "number" ? game.players[sourceSeat].name : "绯荤粺";
        logEvent(game, "Hearthstone event.");

        let chainedPending = resumePending;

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
            const judgeCard = drawJudgeCard(game);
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

        if (target.hp <= 0) {
            setPendingRescue(game, targetSeat, sourceSeat, chainedPending);
            return;
        }
        if (chainedPending) {
            game.pending = chainedPending;
        }
    }

    function resolveCardEffect(game, sourceSeat, cardName, targetSeats, damageBonus, effectCard = null, options = {}) {
        if (cardName === "sha") {
            const targetSeat = targetSeats[0];
            if (options.forceDamage) {
                dealDamage(game, sourceSeat, targetSeat, 1 + damageBonus, "鏉€", null, effectCard);
                return;
            }
            game.pending = {
                type: "sha-response",
                seat: targetSeat,
                sourceSeat,
                targetSeat,
                responseCard: "shan",
                required: hasSkill(game.players[sourceSeat], "wushuang") ? 2 : 1,
                damage: 1 + damageBonus,
                damageCard: effectCard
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
                damage: 1 + damageBonus,
                damageCard: effectCard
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
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length < 1 || cardIds.length > player.hand.length) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== cardIds.length) {
                return failResult("Invalid action.");
            }
            player.turnFlags.zhihengUsed = true;
            moveCardsToDiscard(game, removed, seat, "鍒惰　");
            drawCards(game, seat, removed.length);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === "kurou") {
            if (!hasSkill(player, "kurou")) {
                return failResult("Invalid action.");
            }
            if (player.hp <= 1) {
                return failResult("Invalid action.");
            }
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
            moveCardsToDiscard(game, removed, seat, "闈掑泭");
            recoverHp(game, action.targetSeat, 1, seat);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.serenaPoison) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.serenaPoison)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length !== 3) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== 3) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "姝规瘨");
            const target = game.players[action.targetSeat];
            const beforeHp = player.hp;
            const tempHp = player.hp;
            const tempMaxHp = player.maxHp;
            player.hp = Math.min(target.hp, target.maxHp);
            player.maxHp = target.maxHp;
            target.hp = Math.min(tempHp, tempMaxHp);
            target.maxHp = tempMaxHp;
            const playerWeapons = getEquippedWeapons(player);
            const targetWeapons = getEquippedWeapons(target);
            setEquippedWeapons(player, targetWeapons);
            setEquippedWeapons(target, playerWeapons);
            player.hp = player.maxHp;
            target.hp = target.maxHp;
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            const gained = Math.max(0, player.hp - beforeHp);
            if (gained > 0) {
                drawCards(game, seat, gained);
                logEvent(game, "Hearthstone event.");
            }
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nefarianRoar) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nefarianRoar)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            getPlayerHsState(player).lowRoarTargetSeat = action.targetSeat;
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.mutanusDevour) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.mutanusDevour)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (targetSeats.length !== 2) {
                return failResult("Invalid action.");
            }
            const donor = game.players[targetSeats[0]];
            const shieldOwner = game.players[targetSeats[1]];
            if (!donor || !shieldOwner || !donor.alive || !shieldOwner.alive || donor.seat === shieldOwner.seat) {
                return failResult("Invalid action.");
            }
            if (donor.hand.length === 0) {
                return failResult("Invalid action.");
            }
            const stolen = takeRandomCards(game, donor.seat, 1);
            if (stolen.length === 0) {
                return failResult("Invalid action.");
            }
            getPlayerHsState(shieldOwner).shields.push(stolen[0]);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.midaLight) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.midaLight)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (player.hp <= 2) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            if (targetSeats.length !== 2) {
                return failResult("Invalid action.");
            }
            if (targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "鍏夋槑鑳介噺");
            recoverHp(game, targetSeats[0], 1, seat);
            drawCards(game, targetSeats[1], 1);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.modresFireEye) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.modresFireEye)) {
                return failResult("Invalid action.");
            }
            const hsState = getPlayerHsState(player);
            if (hsState.fireEyeCards.length < 5) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const spent = hsState.fireEyeCards.splice(0, 5);
            game.discard.push(...spent);
            logEvent(game, "Hearthstone event.");
            dealDamage(game, seat, action.targetSeat, 10, "鐏溂");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.illuciaRift) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.illuciaRift)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            swapHandsBetweenPlayers(game, seat, action.targetSeat);
            getGameHsState(game).activeHandSwap = { sourceSeat: seat, targetSeat: action.targetSeat };
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.patchwerkBerserk) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.patchwerkBerserk)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            dealDamage(game, seat, action.targetSeat, 1, "鐙傛毚");
            if (game.status === "playing" && player.alive) {
                dealDamage(game, action.targetSeat, seat, 1, "鐙傛毚");
            }
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.loathebMist) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.loathebMist)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const targetHsState = getPlayerHsState(game.players[action.targetSeat]);
            if (!targetHsState.toxicMistSources.includes(seat)) {
                targetHsState.toxicMistSources.push(seat);
            }
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.lanathelSiphon) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.lanathelSiphon)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (targetSeats.length !== 2 || targetSeats[0] === targetSeats[1]) {
                return failResult("Invalid action.");
            }
            if (targetSeats.some((targetSeat) => !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                return failResult("Invalid action.");
            }
            const highestSeats = getHighestMaxHpSeats(game);
            const lowestSeats = getLowestHpSeats(game);
            if (!highestSeats.includes(targetSeats[0]) || !lowestSeats.includes(targetSeats[1])) {
                return failResult("Invalid action.");
            }
            const donor = game.players[targetSeats[0]];
            const receiver = game.players[targetSeats[1]];
            donor.maxHp = Math.max(1, donor.maxHp - 1);
            donor.hp = Math.min(donor.hp, donor.maxHp);
            receiver.maxHp += 1;
            recoverHp(game, receiver.seat, 1, seat);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.lanathelBloodDrink) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.lanathelBloodDrink)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length < 1) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== cardIds.length) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "楗");
            drawCards(game, seat, removed.length);
            if (Math.floor(removed.length / 2) > 0) {
                recoverHp(game, seat, Math.floor(removed.length / 2));
            }
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.kelthuzadFrost) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.kelthuzadFrost)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const targetHsState = getPlayerHsState(game.players[action.targetSeat]);
            targetHsState.nextTurnHandLimitAdjust = Math.min(targetHsState.nextTurnHandLimitAdjust || 0, -4);
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.zyrellaFaith) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.zyrellaFaith)) {
                return failResult("Invalid action.");
            }
            const hsState = getPlayerHsState(player);
            if (hsState.faithUsed) {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(hsState.faithCards) || hsState.faithCards.length === 0) {
                return failResult("Invalid action.");
            }
            const restored = hsState.faithCards.splice(0);
            player.hand.push(...restored);
            hsState.faithBorrowedCardIds = restored.map((card) => card.id);
            hsState.faithUsed = true;
            hsState.zyrellaMode = null;
            player.skills = [];
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.natalieVoid) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.natalieVoid)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(action.cardIds) || action.cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, action.cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "铏氭棤");
            const discardedCount = discardTargetCardsBySuit(game, seat, action.targetSeat, removed[0].suit, "铏氭棤");
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.lokholarFreeze) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.lokholarFreeze)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const targetSeats = Array.from(new Set(action.targetSeats || []));
            if (targetSeats.length < 1 || targetSeats.length > 3) {
                return failResult("Invalid action.");
            }
            if (targetSeats.some((targetSeat) => targetSeat === seat || !game.players[targetSeat] || !game.players[targetSeat].alive)) {
                return failResult("Invalid action.");
            }
            const freezeCount = Math.max(player.hand.length - 1, 0);
            if (freezeCount <= 0) {
                return failResult("Invalid action.");
            }
            markSkillUsed(player, action.skillId);
            queueFreezeChoiceSequence(game, seat, targetSeats, freezeCount, "鍐板皝", { sourceSeat: seat });
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.yshaarjCorrupt) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.yshaarjCorrupt)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            if (!Array.isArray(action.cardIds) || action.cardIds.length !== 1) {
                return failResult("Invalid action.");
            }
            const removed = removeCardsByIds(game, seat, action.cardIds);
            if (removed.length !== 1) {
                return failResult("Invalid action.");
            }
            moveCardsToDiscard(game, removed, seat, "鑵愯殌");
            player.turnFlags.yshaarjCorruptNumber = removed[0].number;
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.tessScavenge) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.tessScavenge)) {
                return failResult("Invalid action.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Invalid action.");
            }
            const chosen = chooseBestDiscardCardForSeat(game, seat);
            if (!chosen) {
                return failResult("Invalid action.");
            }
            const gained = removeDiscardCardById(game, chosen.id);
            if (!gained) {
                return failResult("Invalid action.");
            }
            gainCards(game, seat, [gained], "缈绘壘");
            markSkillUsed(player, action.skillId);
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.silasSpin) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.silasSpin)) {
                return failResult("Invalid action.");
            }
            if ((player.turnFlags.silasSpinCount || 0) >= 3) {
                return failResult("Invalid action.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Invalid action.");
            }
            const target = game.players[action.targetSeat];
            if (target.hand.length === 0) {
                return failResult("Invalid action.");
            }
            const stolenCard = target.hand
                .slice()
                .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)[0];
            const stolen = removeCardsByIds(game, target.seat, [stolenCard.id]);
            if (stolen.length !== 1) {
                return failResult("Invalid action.");
            }
            gainCards(game, seat, stolen, "鏃嬭浆");
            const giveCard = player.hand
                .slice()
                .sort((a, b) => scoreCardForSeat(game, seat, a) - scoreCardForSeat(game, seat, b) || a.number - b.number)[0];
            if (!giveCard) {
                return failResult("Invalid action.");
            }
            const gifted = removeCardsByIds(game, seat, [giveCard.id]);
            if (gifted.length !== 1) {
                return failResult("Invalid action.");
            }
            gainCards(game, target.seat, gifted, "鏃嬭浆");
            player.turnFlags.silasSpinCount = (player.turnFlags.silasSpinCount || 0) + 1;
            logEvent(game, "Hearthstone event.");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.guldanFelFire) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.guldanFelFire)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Fel Fire has already been used this turn.");
            }
            const cardIds = Array.from(new Set(action.cardIds || []));
            if (cardIds.length !== 2) {
                return failResult("Fel Fire requires discarding exactly 2 cards.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Choose another living target.");
            }
            const target = game.players[action.targetSeat];
            const weapons = getEquippedWeapons(target).slice().sort((a, b) => getWeaponRange(b) - getWeaponRange(a) || b.number - a.number);
            if (weapons.length === 0) {
                return failResult("The target has no weapon to seize.");
            }
            const removed = removeCardsByIds(game, seat, cardIds);
            if (removed.length !== 2) {
                return failResult("The selected discard cards were not found.");
            }
            moveCardsToDiscard(game, removed, seat, "guldan-fel-fire");
            const seized = removeEquippedWeaponById(target, weapons[0].id);
            if (!seized) {
                return failResult("Failed to seize the target weapon.");
            }
            getPlayerHsState(player).felFireCards.push(seized);
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} uses Fel Fire on ${target.name}, seizing [${CARD_META[seized.name] ? CARD_META[seized.name].label : seized.name}].`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.guldanSoulSplit) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.guldanSoulSplit)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Soul Split has already been used this turn.");
            }
            if (typeof action.targetSeat !== "number" || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Choose a living target.");
            }
            const target = game.players[action.targetSeat];
            const targetHsState = getPlayerHsState(target);
            targetHsState.guldanSoulSplitPendingDraw = (targetHsState.guldanSoulSplitPendingDraw || 0) + 4;
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} uses Soul Split on ${target.name}.`);
            dealDamage(game, seat, target.seat, 1, "guldan-soul-split");
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.cthunWhisper) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.cthunWhisper)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Whisper has already been used this turn.");
            }
            if (!game.players.some((target) => target.alive && target.seat !== seat)) {
                return failResult("There is no other living target.");
            }
            if (!useCthunWhisper(game, seat)) {
                return failResult("Failed to resolve Whisper.");
            }
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nzothAbyss) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothAbyss)) {
                return failResult("You do not have this skill.");
            }
            const hsState = getPlayerHsState(player);
            const mode = chooseNzothAbyssMode(player);
            if (!mode) {
                return failResult("There are not enough Sink cards to use Abyss.");
            }
            if (mode === "big") {
                const chosen = SUIT_ORDER
                    .map((suit) => hsState.nzothSinkCards.find((card) => card.suit === suit))
                    .filter(Boolean)
                    .slice(0, 4);
                const removed = removeNzothSinkCardsByIds(player, chosen.map((card) => card.id));
                game.discard.push(...removed);
                drawCards(game, seat, 2);
                recoverHp(game, seat, 2, seat);
                const targetSeat = chooseBestEnemySeats(game, seat, 1)[0];
                if (typeof targetSeat === "number") {
                    dealDamage(game, seat, targetSeat, 2, "nzoth-abyss");
                }
                logEvent(game, `${player.name} consumes ${removed.length} Sink cards for Abyss.`);
                return okResult();
            }
            const bestGroup = SUIT_ORDER
                .map((suit) => ({
                    suit,
                    cards: hsState.nzothSinkCards.filter((card) => card.suit === suit)
                }))
                .filter((group) => group.cards.length >= 2)
                .sort((a, b) => b.cards.length - a.cards.length)[0];
            if (!bestGroup) {
                return failResult("There are not enough matching Sink cards.");
            }
            const removed = removeNzothSinkCardsByIds(player, bestGroup.cards.slice(0, 2).map((card) => card.id));
            game.discard.push(...removed);
            drawCards(game, seat, 1);
            logEvent(game, `${player.name} consumes 2 ${bestGroup.suit} Sink cards for Abyss.`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nzothEssence) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothEssence)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Essence has already been used this turn.");
            }
            if (player.hand.length === 0) {
                return failResult("You need at least 1 hand card to set Essence.");
            }
            const hsState = getPlayerHsState(player);
            hsState.nzothEssenceSuit = choosePreferredSuit(player.hand);
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} sets Essence to ${hsState.nzothEssenceSuit}.`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.nzothAwaken) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.nzothAwaken)) {
                return failResult("You do not have this skill.");
            }
            const hsState = getPlayerHsState(player);
            if (hsState.nzothAwakenUsed) {
                return failResult("Awaken has already been used.");
            }
            if (player.maxHp <= 1) {
                return failResult("You cannot reduce max HP any further.");
            }
            hsState.nzothAwakenUsed = true;
            hsState.nzothAwakenActive = true;
            player.maxHp = Math.max(1, player.maxHp - 1);
            player.hp = Math.min(player.hp, player.maxHp);
            recoverHp(game, seat, 1, seat, { ignoreNzothAwaken: true });
            logEvent(game, `${player.name} uses Awaken and twists all healing until the next turn.`);
            return okResult();
        }
        if (action.skillId === HEARTHSTONE_SKILL_IDS.alleriaArrow) {
            if (!hasSkill(player, HEARTHSTONE_SKILL_IDS.alleriaArrow)) {
                return failResult("You do not have this skill.");
            }
            if (isSkillUsedThisTurn(player, action.skillId)) {
                return failResult("Arrow has already been used this turn.");
            }
            if (typeof action.targetSeat !== "number" || action.targetSeat === seat || !game.players[action.targetSeat] || !game.players[action.targetSeat].alive) {
                return failResult("Choose another living target.");
            }
            const target = game.players[action.targetSeat];
            const markedCard = chooseAlleriaMarkedCard(game, seat, target.seat);
            if (!markedCard) {
                return failResult("The target has no card to discard.");
            }
            const removedMark = removeChosenCardFromPlayer(game, target.seat, markedCard);
            if (removedMark.length !== 1) {
                return failResult("Failed to discard the marked card.");
            }
            moveCardsToDiscard(game, removedMark, target.seat, "alleria-arrow-mark");
            markSkillUsed(player, action.skillId);
            logEvent(game, `${player.name} uses Arrow on ${target.name}, discarding a marked card with number ${removedMark[0].number}.`);
            const plan = findBestAlleriaPlan(game, seat, target.seat, removedMark[0].number);
            if (!plan) {
                return okResult();
            }
            const spent = removeCardsByIds(game, seat, plan.cardIds);
            if (spent.length !== plan.cardIds.length) {
                moveCardsToDiscard(game, spent, seat, "alleria-arrow");
                return okResult();
            }
            moveCardsToDiscard(game, spent, seat, "alleria-arrow");
            if (plan.outcome === "damage") {
                logEvent(game, `${target.name} chooses to take damage from Arrow.`);
                dealDamage(game, seat, target.seat, plan.cardCount, "alleria-arrow");
            } else {
                logEvent(game, `${target.name} lets ${player.name} draw cards from Arrow.`);
                drawCards(game, seat, plan.cardCount + 3);
            }
            return okResult();
        }
        return failResult("Invalid action.");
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
            required: pending.required,
            damage: pending.damage,
            cardName: pending.cardName,
            damageCard: pending.damageCard,
            passEffect: pending.passEffect,
            followUp: pending.followUp,
            reasonText: pending.reasonText,
            queue: pending.queue.slice(1)
        };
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
                if (!card || card.name !== "tao") {
                    return failResult("Invalid action.");
                }
                const removed = removeCardsByIds(game, actorSeat, [action.cardId]);
                game.discard.push(...removed);
                recoverHp(game, pending.targetSeat, 1, actorSeat);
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
                game.discard.push(...removed);
                logEvent(game, "Hearthstone event.");
                if (pending.type === "sha-response") {
                    game.pending = null;
                    logEvent(game, "Hearthstone event.");
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    advanceAoeQueue(game);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const currentResponder = pending.seat;
                    const nextResponder = pending.otherSeat;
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
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.targetSeat, pending.damage, "鏉€", null, pending.damageCard);
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "aoe-response") {
                    const reason = pending.cardName === "nanman" ? "鍗楄洰鍏ヤ镜" : "涓囩榻愬彂";
                    const nextPending = buildNextAoePending(pending);
                    game.pending = null;
                    dealDamage(game, pending.sourceSeat, pending.seat, pending.damage, reason, nextPending, pending.damageCard);
                    if (!game.pending) {
                        game.pending = nextPending;
                    }
                    maybeAdvanceIfCurrentDead(game);
                    return okResult();
                }
                if (pending.type === "duel-response") {
                    const loserSeat = pending.seat;
                    const sourceSeat = pending.otherSeat;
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

    function scoreDeckCardForPlayer(player, card) {
        const weight = {
            tao: 10,
            shan: 8,
            sha: 7,
            wuzhong: 9,
            nanman: 7,
            wanjian: 7,
            juedou: 7,
            zhuge: 8,
            qinglong: 7,
            qinggang: 7,
            fangtian: 7
        }[card.name] || 5;
        if (player.hp <= 2 && card.name === "tao") {
            return weight + 4;
        }
        return weight;
    }

    function applyGuanxing(game, seat) {
        const player = game.players[seat];
        if (!player || !player.alive || !hasSkill(player, "guanxing") || game.deck.length === 0) {
            return;
        }
        const count = Math.min(5, game.deck.length);
        const peeked = game.deck.splice(-count);
        peeked.sort((a, b) => scoreDeckCardForPlayer(player, a) - scoreDeckCardForPlayer(player, b));
        game.deck.push(...peeked);
        logEvent(game, "Hearthstone event.");
    }

    function resolveJudgement(game, seat, reason) {
        const judgeCard = drawJudgeCard(game);
        if (!judgeCard) {
            return null;
        }
        logEvent(game, "Hearthstone event.");
        if (isCthunShatterCard(judgeCard.name)) {
            resolveCthunShatterEffect(game, judgeCard, seat, "judge");
        }
        return judgeCard;
    }

    function gainJudgementCardIfNeeded(game, seat, judgeCard) {
        const player = game.players[seat];
        if (!player || !judgeCard || !hasSkill(player, "tiandu")) {
            return;
        }
        const gained = removeDiscardCardById(game, judgeCard.id);
        if (gained) {
            gainCards(game, seat, [gained], "澶╁");
            logEvent(game, "Hearthstone event.");
        }
    }

    function getAttackRange(player) {
        const weapons = getEquippedWeapons(player);
        let range = weapons.length > 0 ? Math.max(...weapons.map((weapon) => {
            if (weapon && weapon.name === "hs_warglaives_of_azzinoth") {
                return player.turnFlags ? (player.turnFlags.cardsDrawnThisTurn || 0) : 0;
            }
            return getWeaponRange(weapon);
        })) : 1;
        if (hasSkill(player, "mashu")) {
            range += 1;
        }
        return range;
    }

    function canUseShaThisTurn(game, seat) {
        const player = game.players[seat];
        if (isGhostPlayActive(player)) {
            return true;
        }
        if (hasSkill(player, "paoxiao")) {
            return true;
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.hagathaHex)) {
            return true;
        }
        if (getEquippedWeapons(player).some((weapon) => weapon.name === "zhuge")) {
            return true;
        }
        return game.turn && game.turn.shaUsed < getEffectiveShaLimit(game, seat);
    }

    function cardCanBeTarget(game, sourceSeat, targetSeat, cardName) {
        const source = game.players[sourceSeat];
        const target = game.players[targetSeat];
        const meta = CARD_META[cardName];
        if (!source || !target || !canPlayerAct(source) || !target.alive) {
            return false;
        }
        if (meta && meta.targets === 0) {
            return false;
        }
        if (sourceSeat === targetSeat) {
            return Boolean(meta && meta.selfTargetAllowed);
        }
        if (meta && meta.type === "trick" && meta.targets > 0 && sourceSeat !== targetSeat && hasEquippedArmorNamed(target, "hs_protective_robe")) {
            return false;
        }
        if (hasSkill(target, "kongcheng") && target.hand.length === 0 && (isCardSource(cardName, "sha") || cardName === "juedou")) {
            return false;
        }
        if (hasSkill(target, "qianxun") && cardName === "shunshou") {
            return false;
        }
        if (isCardSource(cardName, "sha") && getPlayerHsState(target).shaUntargetableTurnSeat === (game.turn ? game.turn.currentSeat : null)) {
            return false;
        }
        if (isCardSource(cardName, "sha")) {
            if (cardName === "hs_charge" && getPlayerHsState(source).cthunEyeChargeCount > 0) {
                return true;
            }
            return getDistance(game, sourceSeat, targetSeat) <= getAttackRange(source);
        }
        if (cardName === "shunshou") {
            if (target.hand.length === 0) {
                return false;
            }
            if (hasSkill(source, "qicai")) {
                return true;
            }
            return getDistance(game, sourceSeat, targetSeat) <= 1;
        }
        if (cardName === "guohe") {
            return target.hand.length > 0 || targetHasAnyEquipment(target);
        }
        if (cardName === "juedou") {
            return true;
        }
        if (cardName === "hs_mind_vision" || cardName === "hs_evil_whispers") {
            return getPlayerCardCount(target) > 0;
        }
        if (cardName === "hs_bottled_lightning") {
            return sourceSeat === targetSeat || source.hand.length > 1;
        }
        if (cardName === "hs_duel" || cardName === "hs_reckless_charge" || cardName === "hs_guldan_hand" || cardName === "hs_corruption") {
            return true;
        }
        return true;
    }

    function getValidTargetSeats(game, seat, cardName) {
        return game.players
            .filter((player) => player.alive && (player.seat !== seat || (CARD_META[cardName] && CARD_META[cardName].selfTargetAllowed)))
            .filter((player) => cardCanBeTarget(game, seat, player.seat, cardName))
            .map((player) => player.seat);
    }

    function getShadowstepCandidates(game, seat, excludeCardId = null) {
        if (!game || !game.turn || game.turn.currentSeat !== seat || !Array.isArray(game.turn.discardedCardIds)) {
            return [];
        }
        const discardedIds = new Set(game.turn.discardedCardIds.filter(Boolean));
        if (excludeCardId) {
            discardedIds.delete(excludeCardId);
        }
        return (game.discard || []).filter((card) => card && discardedIds.has(card.id));
    }

    function chooseShadowstepCardForSeat(game, seat, excludeCardId = null) {
        const candidates = getShadowstepCandidates(game, seat, excludeCardId);
        if (candidates.length === 0) {
            return null;
        }
        return candidates
            .slice()
            .sort((a, b) => scoreCardForSeat(game, seat, b) - scoreCardForSeat(game, seat, a) || b.number - a.number)[0] || null;
    }

    function getPlayableModesForCard(game, seat, card) {
        const player = game.players[seat];
        const modes = new Set();
        const meta = CARD_META[card.name];
        if (!player || !canPlayerAct(player) || !meta) {
            return [];
        }
        if (getPlayerHsState(player).frozenCardIds.includes(card.id)) {
            return [];
        }
        if (hasReachedCardUseLimit(game, seat)) {
            return [];
        }
        if (meta.type === "equip") {
            if (card.name !== "hs_thousand_truths_blade" || (game.turn && game.turn.currentSeat === seat && (player.turnFlags.cardsUsed || 0) === 6)) {
                modes.add(card.name);
            }
        }
        if (meta.type === "trick" && meta.targets === 0 && !meta.reactiveOnly && !isCardSource(card.name, "sha") && !isCardSource(card.name, "jiu")) {
            if (card.name !== "hs_shadowstep" || chooseShadowstepCardForSeat(game, seat)) {
                modes.add(card.name);
            }
        }
        if (meta.type === "trick" && typeof meta.targets === "number" && meta.targets > 0 && getValidTargetSeats(game, seat, card.name).length > 0) {
            if (card.name !== "hs_generous_gift" || player.hand.length > 1) {
                modes.add(card.name);
            }
        }
        const actualShaMode = card.name === "hs_charge" && hasEquippedWeaponNamed(player, "hs_sulfuras") ? "hs_fireball" : card.name;
        const canUseShaCard = isCardSource(card.name, "sha")
            && ((card.name === "hs_charge" && getPlayerHsState(player).cthunEyeChargeCount > 0) || canUseShaThisTurn(game, seat));
        if (canUseShaCard && getValidTargetSeats(game, seat, actualShaMode).length > 0) {
            modes.add(actualShaMode);
        }
        if (isCardSource(card.name, "tao")
            && !hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge)
            && card.name !== "hs_linked_heal"
            && player.hp < player.maxHp) {
            modes.add(card.name);
        }
        if (isCardSource(card.name, "jiu") && game.turn && game.turn.currentSeat === seat) {
            modes.add(card.name);
        }
        if (card.name === "hs_linked_heal"
            && !hasSkill(player, HEARTHSTONE_SKILL_IDS.marrowgarReforge)
            && getValidTargetSeats(game, seat, card.name).length > 0) {
            const hasHealValue = player.hp < player.maxHp
                || game.players.some((target) => target.alive && target.seat !== seat && target.hp < target.maxHp);
            if (hasHealValue) {
                modes.add(card.name);
            }
        }
        if (card.name === "hs_generous_gift" && player.hand.length > 1 && getValidTargetSeats(game, seat, card.name).length > 0) {
            modes.add("hs_generous_gift");
        }
        if (hasSkill(player, "wusheng") && isRed(card) && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (hasSkill(player, "longdan") && card.name === "shan" && canUseShaThisTurn(game, seat) && getValidTargetSeats(game, seat, "sha").length > 0) {
            modes.add("sha");
        }
        if (hasSkill(player, "qixi") && isBlack(card) && getValidTargetSeats(game, seat, "guohe").length > 0) {
            modes.add("guohe");
        }
        return Array.from(modes);
    }

    function cardCanRespond(player, card, responseName) {
        if (getPlayerHsState(player).frozenCardIds.includes(card.id)) {
            return false;
        }
        if (responseName === "shan" && hasEquippedArmorNamed(player, "hs_tower_shield")) {
            return false;
        }
        if (responseName === "trick") {
            return Boolean(CARD_META[card.name] && CARD_META[card.name].type === "trick");
        }
        if (card.name === responseName || isCardSource(card.name, responseName)) {
            return true;
        }
        if (responseName === "sha") {
            if (hasSkill(player, "wusheng") && isRed(card)) {
                return true;
            }
            if (hasSkill(player, "longdan") && isCardSource(card.name, "shan")) {
                return true;
            }
        }
        if (responseName === "shan") {
            if (hasSkill(player, "longdan") && isCardSource(card.name, "sha")) {
                return true;
            }
            if (hasSkill(player, "qingguo") && isBlack(card)) {
                return true;
            }
            if (hasSkill(player, HEARTHSTONE_SKILL_IDS.modresFireEye) && isCardSource(card.name, "sha")) {
                return true;
            }
        }
        if (responseName === "tao" && hasSkill(player, "jijiu") && isRed(card)) {
            return true;
        }
        return false;
    }

    function performDrawPhase(game, seat) {
        const player = game.players[seat];
        const hsState = getPlayerHsState(player);
        applyGuanxing(game, seat);
        if (hasSkill(player, "luoshen")) {
            while (true) {
                const judgeCard = resolveJudgement(game, seat, "娲涚");
                if (!judgeCard) {
                    break;
                }
                if (isBlack(judgeCard)) {
                    const gained = removeDiscardCardById(game, judgeCard.id);
                    if (gained) {
                        gainCards(game, seat, [gained], "娲涚");
                    }
                } else {
                    break;
                }
            }
        }
        let drawCount = 2;
        if (getGameBattleMode(game) === "2v2" && game.round === 1 && seat === 0) {
            drawCount = 1;
            logEvent(game, `${player.name} 作为虎队先手，首回合改为摸 1 张牌。`);
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonSleep) && !hsState.magtheridonAwakened) {
            drawCount = Math.min(drawCount, 1);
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
        if (typeof hsState.jaraxxusAshSourceSeat === "number") {
            drawCount = Math.max(0, drawCount - 1);
            logEvent(game, `${player.name} draws 1 fewer card because of Flesh to Ash.`);
        }
        drawCards(game, seat, drawCount);
    }

    function validateTargetList(game, seat, cardName, targetSeats) {
        const meta = CARD_META[cardName];
        const validTargets = getValidTargetSeats(game, seat, cardName);
        const uniqueTargets = Array.from(new Set(targetSeats || []));
        if (cardName === "hs_reckless_charge") {
            if (uniqueTargets.length < 1 || uniqueTargets.length > 2) {
                return false;
            }
            const primarySeat = uniqueTargets[0];
            if (!validTargets.includes(primarySeat)) {
                return false;
            }
            if (uniqueTargets.length === 1) {
                return true;
            }
            const forcedTargets = getValidTargetSeats(game, primarySeat, "sha")
                .filter((targetSeat) => targetSeat !== primarySeat);
            return forcedTargets.includes(uniqueTargets[1]);
        }
        if (meta && typeof meta.targets === "number") {
            return uniqueTargets.length === meta.targets && uniqueTargets.every((targetSeat) => validTargets.includes(targetSeat));
        }
        if (meta && meta.type === "equip") {
            return uniqueTargets.length === 0;
        }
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
        if (!canPlayerAct(player)) {
            return failResult("The current player cannot play a card.");
        }
        const card = player.hand.find((item) => item.id === action.cardId);
        if (!card) {
            return failResult("That card was not found in hand.");
        }
        const meta = CARD_META[action.asCard];
        const modes = getPlayableModesForCard(game, seat, card);
        if (!modes.includes(action.asCard)) {
            return failResult("That card cannot be used that way right now.");
        }
        if (!validateTargetList(game, seat, action.asCard, action.targetSeats)) {
            return failResult("The selected targets are invalid.");
        }
        const sourceCardName = getCardSourceName(action.asCard);
        const hsState = getPlayerHsState(player);
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonSleep) && !hsState.magtheridonAwakened) {
            return failResult("Sleep prevents this player from using cards.");
        }
        if (hasReachedCardUseLimit(game, seat)) {
            return failResult(`You can use at most ${hsState.cardUseLimit} cards this turn.`);
        }
        const toxicMistResult = consumeToxicMistCosts(game, seat, card);
        if (!toxicMistResult.ok) {
            return toxicMistResult;
        }
        const used = removeCardsByIds(game, seat, [card.id]);
        if (used.length === 0) {
            return failResult("Failed to play the selected card.");
        }
        if (meta && meta.type === "equip") {
            if (meta.subtype === "weapon") {
                equipWeaponCard(game, seat, used[0], "equip-replace");
                logEvent(game, `${player.name} equips [${meta.label}].`);
                trackPlayedCard(game, seat, action.asCard, used[0]);
                rememberTurnCardUsage(game, seat, action.asCard, [], used[0]);
                triggerWeaponEquipEffects(game, seat, used[0]);
                return okResult();
            }
            if (meta.subtype === "armor") {
                equipArmorCard(game, seat, used[0], "equip-replace");
                logEvent(game, `${player.name} equips [${meta.label}].`);
                trackPlayedCard(game, seat, action.asCard, used[0]);
                rememberTurnCardUsage(game, seat, action.asCard, [], used[0]);
                return okResult();
            }
            if (!meta.subtype) {
                player.hand.push(...used);
                return failResult("This equipment subtype is not supported right now.");
            }
        }
        const hagathaStoresSha = sourceCardName === "sha"
            && hasSkill(player, HEARTHSTONE_SKILL_IDS.hagathaHex)
            && Array.isArray(action.targetSeats)
            && action.targetSeats.length === 1;
        const storedByFaith = !hagathaStoresSha && storeZyrellaFaithCard(game, seat, used[0], action.asCard);
        const storedByTwinspell = !hagathaStoresSha && !storedByFaith && storeKhadgarTwinspellCard(game, seat, used[0]);
        const storedByTess = !hagathaStoresSha && !storedByFaith && !storedByTwinspell && storeTessUsedCard(game, seat, used[0]);
        if (!hagathaStoresSha && !storedByFaith && !storedByTwinspell && !storedByTess) {
            moveCardsToDiscard(game, [used[0]], seat, `use-${action.asCard}`);
        }
        if (sourceCardName === "sha") {
            if (game.turn && game.turn.currentSeat === seat) {
                game.turn.shaUsed += 1;
            }
            if (action.asCard === "hs_charge" && hsState.cthunEyeChargeCount > 0) {
                hsState.cthunEyeChargeCount -= 1;
            }
            player.turnFlags.shaUsed = true;
        }
        const cardsUsedBeforePlay = player.turnFlags.cardsUsed || 0;
        const kaelRepeat = hasSkill(player, HEARTHSTONE_SKILL_IDS.kaelthasFel) && ((cardsUsedBeforePlay + 1) % 3 === 0);
        const repeatThisCard = Boolean((game.turn && game.turn.currentSeat === seat && game.turn.nextCardRepeatCount > 0 && action.asCard !== "hs_solar_eclipse") || kaelRepeat);
        if (game.turn && game.turn.currentSeat === seat && game.turn.nextCardRepeatCount > 0 && action.asCard !== "hs_solar_eclipse") {
            game.turn.nextCardRepeatCount -= 1;
        }
        let useLogText = `${player.name} 使用了【${CARD_META[action.asCard].label}】`;
        if (action.asCard === "hs_reckless_charge") {
            const primaryTarget = typeof action.targetSeats[0] === "number" ? game.players[action.targetSeats[0]] : null;
            const forcedTarget = typeof action.targetSeats[1] === "number" ? game.players[action.targetSeats[1]] : null;
            if (primaryTarget && forcedTarget) {
                useLogText += `，指定 ${primaryTarget.name}，并令其对 ${forcedTarget.name} 打出【杀】。`;
            } else if (primaryTarget) {
                useLogText += `，目标为 ${primaryTarget.name}。`;
            } else {
                useLogText += "。";
            }
        } else {
            const targetText = (action.targetSeats || []).map((targetSeat) => game.players[targetSeat].name).join("、");
            useLogText += targetText ? `，目标为 ${targetText}。` : "。";
        }
        logEvent(game, useLogText);
        trackPlayedCard(game, seat, action.asCard, used[0]);
        rememberTurnCardUsage(game, seat, action.asCard, action.targetSeats || [], used[0]);
        maybeTriggerKaelthasMarkedFireball(game, seat, used[0]);
        if (sourceCardName === "sha") {
            triggerHagathaSacrifice(game, seat, "using Kill");
        }
        if (CARD_META[action.asCard].type === "trick" && hasSkill(player, "jizhi")) {
            drawCards(game, seat, 1);
            logEvent(game, `${player.name} triggers Jizhi.`);
        }
        const damageBonus = consumeDamageBoost(game, seat, action.asCard);
        const nextShaBonus = sourceCardName === "sha" ? consumeNextShaDamageBonus(game) : 0;
        const lunarBonus = sourceCardName === "sha" && game.turn ? (game.turn.shaDamageBonus || 0) : 0;
        const shaModifiers = sourceCardName === "sha" ? getShaSkillModifiers(game, seat) : { forceDamage: false, damageBonus: 0 };
        if (sourceCardName === "sha" && shaModifiers.forceDamage) {
            logEvent(game, `${player.name} makes this Kill deal forced damage.`);
        }
        if (sourceCardName === "sha" && shaModifiers.damageBonus > 0) {
            logEvent(game, `${player.name} gains +${shaModifiers.damageBonus} damage for this Kill.`);
        }
        if (sourceCardName === "sha" && nextShaBonus > 0) {
            logEvent(game, `Spores grant this Kill +${nextShaBonus} damage.`);
        }
        if (sourceCardName === "sha" && lunarBonus > 0) {
            logEvent(game, `Lunar Eclipse grants this Kill +${lunarBonus} damage.`);
        }
        const effectOptions = { ...shaModifiers };
        if (action.asCard === "hs_eviscerate" && cardsUsedBeforePlay >= 1) {
            effectOptions.forceDamage = true;
            logEvent(game, `${player.name} triggers the combo effect of Eviscerate.`);
        }
        const totalDamageBonus = damageBonus + shaModifiers.damageBonus + nextShaBonus + lunarBonus;
        if (hagathaStoresSha) {
            if (action.asCard === "hs_lightning_bolt") {
                applyOverload(game, seat, 1, "lightning-bolt");
            }
            const delayedDamage = getAttackCardTotalDamage(game, seat, action.targetSeats[0], action.asCard, totalDamageBonus) + 1;
            storeHagathaHexCard(game, seat, action.targetSeats[0], used[0], action.asCard, delayedDamage);
            return okResult();
        }
        resolveCardEffect(game, seat, action.asCard, action.targetSeats || [], totalDamageBonus, used[0], effectOptions);
        if (kaelRepeat) {
            drawCards(game, seat, 2);
            logEvent(game, `${player.name}'s Fel repeats the card and draws 2 cards.`);
            triggerKaelthasArcane(game, seat);
        }
        if (repeatThisCard) {
            queueAutoEffect(game, {
                type: "repeat-card",
                sourceSeat: seat,
                cardName: action.asCard,
                targetSeats: (action.targetSeats || []).slice(),
                damageBonus: totalDamageBonus,
                effectCard: used[0],
                options: effectOptions
            });
        }
        if (sourceCardName === "sha" && hasSkill(player, HEARTHSTONE_SKILL_IDS.patchwerkSlaughter)) {
            const returned = removeDiscardCardById(game, used[0].id);
            if (returned) {
                player.hand.push(returned);
                if (!hsState.frozenCardIds.includes(returned.id)) {
                    hsState.frozenCardIds.push(returned.id);
                }
                logEvent(game, `${player.name} returns the used Kill to hand in a frozen state.`);
            }
        }
        return okResult();
    }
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
