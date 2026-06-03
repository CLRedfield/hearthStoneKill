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
