(function () {
    "use strict";

    window.SGS = window.SGS || {};

    const { CARD_META, SUIT_ICONS, HEARTHSTONE_SKILL_IDS, hasSkill } = window.SGS;

    function getCardLabel(card) {
        if (!card) {
            return "";
        }
        return CARD_META[card.name] ? CARD_META[card.name].label : card.name;
    }

    function getHearthstoneBossSeatStatusLines(game, player) {
        if (!game || !player) {
            return [];
        }
        const hsState = player.hearthstone || {};
        const lines = [];
        if (hsState.hagathaHex && hsState.hagathaHex.card) {
            lines.push(`Hex ${getCardLabel(hsState.hagathaHex.card)}`);
        }
        if (hsState.guldanSoulSplitPendingDraw > 0) {
            lines.push(`Soul Split +${hsState.guldanSoulSplitPendingDraw}`);
        }
        if (Array.isArray(hsState.felFireCards) && hsState.felFireCards.length > 0) {
            lines.push(`Fel Fire ${hsState.felFireCards.length}`);
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.yoggGuard)) {
            if (hsState.yoggAwakened) {
                lines.push(`Guard ${hsState.yoggGuardShanCount || 0}/${hsState.yoggGuardCounterCount || 0} Awakened`);
            } else if ((hsState.yoggGuardShanCount || 0) > 0 || (hsState.yoggGuardCounterCount || 0) > 0) {
                lines.push(`Guard ${hsState.yoggGuardShanCount || 0}/${hsState.yoggGuardCounterCount || 0}`);
            }
        }
        if (hasSkill(player, HEARTHSTONE_SKILL_IDS.magtheridonSleep)) {
            lines.push(hsState.magtheridonAwakened ? "Awake" : (hsState.magtheridonImmuneActive ? "Dormant Immune" : "Dormant"));
        }
        if ((hsState.kazzakBladeCount || 0) > 0) {
            lines.push(`Blade ${hsState.kazzakBladeCount}`);
        }
        if (typeof hsState.jaraxxusAshSourceSeat === "number" && game.players[hsState.jaraxxusAshSourceSeat]) {
            lines.push(`Ash from ${game.players[hsState.jaraxxusAshSourceSeat].name}`);
        }
        if (hsState.cthunAssembled) {
            lines.push("C'Thun Assembled");
        } else if (hsState.cthunShatterCount > 0) {
            lines.push(`Shatter ${hsState.cthunShatterCount}/4`);
        }
        if (Array.isArray(hsState.nzothSinkCards) && hsState.nzothSinkCards.length > 0) {
            lines.push(`Sink ${hsState.nzothSinkCards.length}`);
        }
        if (hsState.nzothEssenceSuit) {
            lines.push(`Essence ${SUIT_ICONS[hsState.nzothEssenceSuit] || hsState.nzothEssenceSuit}`);
        }
        if (hsState.nzothAwakenActive) {
            lines.push("Awaken");
        }
        if (Array.isArray(hsState.azsharaRelicsOwned) && hsState.azsharaRelicsOwned.length > 0) {
            lines.push(`Relic ${hsState.azsharaRelicsOwned.length}`);
        }
        const readyForMechathun = player.hand.length === 0
            && !player.equipment?.weapon
            && (!Array.isArray(hsState.extraWeapons) || hsState.extraWeapons.length === 0)
            && player.skills.includes(HEARTHSTONE_SKILL_IDS.mechathunEnd);
        if (readyForMechathun) {
            lines.push("End Ready");
        }
        return lines;
    }

    Object.assign(window.SGS, { getHearthstoneBossSeatStatusLines });
})();
