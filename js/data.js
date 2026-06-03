(function () {
    "use strict";

    window.SGS = window.SGS || {};

    const STORAGE_KEYS = {
        profile: "sgs-standard-profile"
    };

    const CANDIDATES_PER_PLAYER = 2;
    const MAX_LOG = 28;
    const SUIT_ICONS = {
        spade: "♠",
        heart: "♥",
        club: "♣",
        diamond: "♦"
    };
    const KINGDOM_COLORS = {
        蜀: "#e4a14a",
        魏: "#8fb3ff",
        吴: "#79e39c",
        群: "#f0be8a",
        中立: "#d8c49b",
        天灾: "#87b7ff",
        联盟: "#75d4e8",
        古神: "#b186ff",
        部落: "#ff946d",
        军团: "#99d86f",
        未知: "#d7c9aa"
    };

    const IDENTITY_LABELS = {
        lord: "主公",
        loyalist: "忠臣",
        rebel: "反贼",
        spy: "内奸",
        tiger: "虎队",
        dragon: "龙队"
    };

    const IDENTITY_LAYOUTS = {
        4: ["lord", "loyalist", "rebel", "rebel"],
        5: ["lord", "loyalist", "rebel", "rebel", "spy"],
        6: ["lord", "loyalist", "rebel", "rebel", "rebel", "spy"],
        7: ["lord", "loyalist", "loyalist", "rebel", "rebel", "rebel", "spy"],
        8: ["lord", "loyalist", "loyalist", "rebel", "rebel", "rebel", "rebel", "spy"]
    };

    const BATTLE_MODE_CONFIGS = {
        identity: {
            id: "identity",
            label: "身份局",
            description: "经典身份对局。",
            fixedCapacity: null
        },
        "2v2": {
            id: "2v2",
            label: "2v2（虎队/龙队）",
            description: "固定 4 人，明身份分为虎队与龙队。",
            fixedCapacity: 4
        }
    };

    const TWO_VS_TWO_LAYOUT = ["tiger", "dragon", "dragon", "tiger"];

    const CARD_META = {
        sha: { label: "杀", type: "basic", description: "对攻击范围内一名角色造成 1 点伤害，可被【闪】响应。" },
        shan: { label: "闪", type: "basic", description: "响应【杀】或【万箭齐发】。" },
        tao: { label: "桃", type: "basic", description: "回复 1 点体力；濒死时也可使用。" },
        juedou: { label: "决斗", type: "trick", description: "双方轮流打出【杀】，未打出者受到 1 点伤害。" },
        guohe: { label: "过河拆桥", type: "trick", description: "弃置一名角色的一张牌。" },
        shunshou: { label: "顺手牵羊", type: "trick", description: "获得距离 1 内一名角色的一张牌。" },
        nanman: { label: "南蛮入侵", type: "trick", description: "其他角色需打出【杀】，否则受到 1 点伤害。" },
        wanjian: { label: "万箭齐发", type: "trick", description: "其他角色需打出【闪】，否则受到 1 点伤害。" },
        wuzhong: { label: "无中生有", type: "trick", description: "摸两张牌。" },
        zhuge: { label: "诸葛连弩", type: "equip", subtype: "weapon", range: 1, description: "武器，攻击范围 1；装备后使用【杀】次数不受限制。" },
        cixiong: { label: "雌雄双股剑", type: "equip", subtype: "weapon", range: 2, description: "武器，攻击范围 2。" },
        qinggang: { label: "青釭剑", type: "equip", subtype: "weapon", range: 2, description: "武器，攻击范围 2。" },
        qinglong: { label: "青龙偃月刀", type: "equip", subtype: "weapon", range: 3, description: "武器，攻击范围 3。" },
        zhangba: { label: "丈八蛇矛", type: "equip", subtype: "weapon", range: 3, description: "武器，攻击范围 3。" },
        guanshi: { label: "贯石斧", type: "equip", subtype: "weapon", range: 3, description: "武器，攻击范围 3。" },
        fangtian: { label: "方天画戟", type: "equip", subtype: "weapon", range: 4, description: "武器，攻击范围 4。" },
        qilin: { label: "麒麟弓", type: "equip", subtype: "weapon", range: 5, description: "武器，攻击范围 5。" }
    };

    const SKILL_META = {
        rende: { name: "仁德", active: true, desc: "出牌阶段限两次，你可以交给其他角色一张手牌；第二次发动后回复 1 点体力。" },
        jijiang: { name: "激将", active: false, desc: "主公技，当前原型暂未完整实现。" },
        wusheng: { name: "武圣", active: false, desc: "你可以将红色牌当【杀】使用或打出。" },
        paoxiao: { name: "咆哮", active: false, desc: "你使用【杀】没有次数限制。" },
        guanxing: { name: "观星", active: false, desc: "回合开始时自动整理牌堆顶（当前为简化实现）。" },
        kongcheng: { name: "空城", active: false, desc: "你没有手牌时，不能成为【杀】或【决斗】的目标。" },
        longdan: { name: "龙胆", active: false, desc: "你可以将【杀】当【闪】、【闪】当【杀】使用或打出。" },
        mashu: { name: "马术", active: false, desc: "你计算与其他角色的距离时视为 -1。" },
        tieqi: { name: "铁骑", active: false, desc: "标准技能，当前原型暂未完整实现。" },
        jizhi: { name: "集智", active: false, desc: "你使用锦囊牌后，摸一张牌。" },
        qicai: { name: "奇才", active: false, desc: "你使用锦囊牌时无距离限制。" },
        jianxiong: { name: "奸雄", active: false, desc: "你受到伤害后，获得这张造成伤害的牌。" },
        hujia: { name: "护驾", active: false, desc: "主公技，当前原型暂未完整实现。" },
        fankui: { name: "反馈", active: false, desc: "你受到伤害后，获得伤害来源的一张随机手牌。" },
        guicai: { name: "鬼才", active: false, desc: "判定牌生效前可替换（当前原型暂未完整实现）。" },
        ganglie: { name: "刚烈", active: false, desc: "你受到伤害后，伤害来源判定：黑色则弃置一张随机手牌，红色则受到 1 点伤害。" },
        tuxi: { name: "突袭", active: false, desc: "摸牌阶段，你少摸一张牌并获得一名敌方角色的一张随机手牌。" },
        luoyi: { name: "裸衣", active: false, desc: "你本回合第一张【杀】或【决斗】若造成伤害，伤害 +1。" },
        tiandu: { name: "天妒", active: false, desc: "你的判定牌生效后，获得该判定牌。" },
        yiji: { name: "遗计", active: false, desc: "你受到伤害后，摸两张牌，并可以将其中任意张交给一名其他角色。" },
        qingguo: { name: "倾国", active: false, desc: "你可以将黑色牌当【闪】打出。" },
        luoshen: { name: "洛神", active: false, desc: "摸牌阶段前可连续判定，黑色则获得判定牌（当前为自动简化实现）。" },
        zhiheng: { name: "制衡", active: true, desc: "出牌阶段限一次，你可以弃置任意张手牌，然后摸等量的牌。" },
        jiuyuan: { name: "救援", active: false, desc: "主公技，其他吴势力角色对你使用【桃】时，你额外回复 1 点体力。" },
        qixi: { name: "奇袭", active: false, desc: "你可以将黑色牌当【过河拆桥】使用。" },
        keji: { name: "克己", active: false, desc: "若你本回合未使用【杀】，则跳过弃牌阶段。" },
        kurou: { name: "苦肉", active: true, desc: "出牌阶段不限，失去 1 点体力并摸两张牌。" },
        yingzi: { name: "英姿", active: false, desc: "摸牌阶段额外摸一张牌。" },
        fanjian: { name: "反间", active: false, desc: "标准技能，当前原型暂未完整实现。" },
        qianxun: { name: "谦逊", active: false, desc: "你不能成为【顺手牵羊】的目标。" },
        lianying: { name: "连营", active: false, desc: "失去最后一张手牌后，摸一张牌。" },
        jijiu: { name: "急救", active: false, desc: "非自己的回合内，你可以将红色牌当【桃】使用。" },
        qingnang: { name: "青囊", active: true, desc: "出牌阶段限一次，弃置一张手牌令一名角色回复 1 点体力。" },
        wushuang: { name: "无双", active: false, desc: "你使用【杀】或【决斗】时，对方需额外打出一张对应响应牌。" },
        lijian: { name: "离间", active: false, desc: "标准技能，当前原型暂未完整实现。" },
        biyue: { name: "闭月", active: false, desc: "回合结束时，摸一张牌。" }
    };

    const GENERAL_POOL = [
        { id: "liubei", name: "刘备", kingdom: "蜀", hp: 4, gender: "male", skills: ["rende", "jijiang"] },
        { id: "guanyu", name: "关羽", kingdom: "蜀", hp: 4, gender: "male", skills: ["wusheng"] },
        { id: "zhangfei", name: "张飞", kingdom: "蜀", hp: 4, gender: "male", skills: ["paoxiao"] },
        { id: "zhugeliang", name: "诸葛亮", kingdom: "蜀", hp: 3, gender: "male", skills: ["guanxing", "kongcheng"] },
        { id: "zhaoyun", name: "赵云", kingdom: "蜀", hp: 4, gender: "male", skills: ["longdan"] },
        { id: "machao", name: "马超", kingdom: "蜀", hp: 4, gender: "male", skills: ["mashu", "tieqi"] },
        { id: "huangyueying", name: "黄月英", kingdom: "蜀", hp: 3, gender: "female", skills: ["jizhi", "qicai"] },
        { id: "caocao", name: "曹操", kingdom: "魏", hp: 4, gender: "male", skills: ["jianxiong", "hujia"] },
        { id: "simayi", name: "司马懿", kingdom: "魏", hp: 3, gender: "male", skills: ["fankui", "guicai"] },
        { id: "xiahoudun", name: "夏侯惇", kingdom: "魏", hp: 4, gender: "male", skills: ["ganglie"] },
        { id: "zhangliao", name: "张辽", kingdom: "魏", hp: 4, gender: "male", skills: ["tuxi"] },
        { id: "xuchu", name: "许褚", kingdom: "魏", hp: 4, gender: "male", skills: ["luoyi"] },
        { id: "guojia", name: "郭嘉", kingdom: "魏", hp: 3, gender: "male", skills: ["tiandu", "yiji"] },
        { id: "zhenji", name: "甄姬", kingdom: "魏", hp: 3, gender: "female", skills: ["qingguo", "luoshen"] },
        { id: "sunquan", name: "孙权", kingdom: "吴", hp: 4, gender: "male", skills: ["zhiheng", "jiuyuan"] },
        { id: "ganning", name: "甘宁", kingdom: "吴", hp: 4, gender: "male", skills: ["qixi"] },
        { id: "lvmeng", name: "吕蒙", kingdom: "吴", hp: 4, gender: "male", skills: ["keji"] },
        { id: "huanggai", name: "黄盖", kingdom: "吴", hp: 4, gender: "male", skills: ["kurou"] },
        { id: "zhouyu", name: "周瑜", kingdom: "吴", hp: 3, gender: "male", skills: ["yingzi", "fanjian"] },
        { id: "luxun", name: "陆逊", kingdom: "吴", hp: 3, gender: "male", skills: ["qianxun", "lianying"] },
        { id: "huatuo", name: "华佗", kingdom: "群", hp: 3, gender: "male", skills: ["jijiu", "qingnang"] },
        { id: "lvbu", name: "吕布", kingdom: "群", hp: 4, gender: "male", skills: ["wushuang"] },
        { id: "diaochan", name: "貂蝉", kingdom: "群", hp: 3, gender: "female", skills: ["lijian", "biyue"] }
    ];

    const STANDARD_GENERAL_POOL = GENERAL_POOL.map((general) => ({ ...general, format: "standard" }));

    const DECK_PLAN = [
        { name: "sha", count: 24, suits: ["spade", "club", "heart", "diamond"] },
        { name: "shan", count: 12, suits: ["heart", "diamond", "spade", "club"] },
        { name: "tao", count: 8, suits: ["heart", "diamond"] },
        { name: "juedou", count: 4, suits: ["spade", "club", "heart", "diamond"] },
        { name: "guohe", count: 6, suits: ["spade", "club", "heart", "diamond"] },
        { name: "shunshou", count: 5, suits: ["spade", "club", "diamond", "heart"] },
        { name: "nanman", count: 3, suits: ["club", "heart", "spade"] },
        { name: "wanjian", count: 3, suits: ["heart", "diamond", "spade"] },
        { name: "wuzhong", count: 5, suits: ["heart", "diamond", "club", "spade"] },
        { name: "zhuge", count: 2, suits: ["club", "diamond"], numbers: [1, 1] },
        { name: "cixiong", count: 1, suits: ["spade"], numbers: [2] },
        { name: "qinggang", count: 1, suits: ["spade"], numbers: [6] },
        { name: "qinglong", count: 1, suits: ["spade"], numbers: [5] },
        { name: "zhangba", count: 1, suits: ["spade"], numbers: [12] },
        { name: "guanshi", count: 1, suits: ["diamond"], numbers: [5] },
        { name: "fangtian", count: 1, suits: ["diamond"], numbers: [12] },
        { name: "qilin", count: 1, suits: ["heart"], numbers: [5] }
    ];

    function cloneDeckEntry(entry) {
        return {
            ...entry,
            suits: entry.suits.slice(),
            ...(entry.numbers ? { numbers: entry.numbers.slice() } : {})
        };
    }

    const HEARTHSTONE_SOURCE = window.SGS_HEARTHSTONE || {};
    const HEARTHSTONE_SKILL_IDS = { ...(HEARTHSTONE_SOURCE.skillIds || {}) };
    const HEARTHSTONE_SKILL_META = { ...(HEARTHSTONE_SOURCE.skillMeta || {}) };
    const HEARTHSTONE_GENERAL_POOL = (HEARTHSTONE_SOURCE.generalPool || []).map((general) => ({
        ...general,
        format: "hearthstone"
    }));
    const HEARTHSTONE_CARD_META = Object.keys(HEARTHSTONE_SOURCE.cardMeta || {}).length > 0
        ? { ...HEARTHSTONE_SOURCE.cardMeta }
        : Object.fromEntries(Object.entries(CARD_META).map(([cardId, meta]) => [cardId, { ...meta }]));
    const ALL_CARD_META = {
        ...CARD_META,
        ...HEARTHSTONE_CARD_META
    };
    const HEARTHSTONE_DECK_PLAN = Array.isArray(HEARTHSTONE_SOURCE.deckPlan) && HEARTHSTONE_SOURCE.deckPlan.length > 0
        ? HEARTHSTONE_SOURCE.deckPlan.map(cloneDeckEntry)
        : DECK_PLAN.map(cloneDeckEntry);
    const HEARTHSTONE_IMPORT_WARNINGS = Array.isArray(HEARTHSTONE_SOURCE.importWarnings) ? HEARTHSTONE_SOURCE.importWarnings.slice() : [];

    const GAME_FORMATS = {
        standard: {
            id: "standard",
            label: "标准版",
            description: "经典三国杀身份局与武将池。",
            generalPool: STANDARD_GENERAL_POOL,
            skillMeta: SKILL_META,
            cardMeta: CARD_META,
            deckPlan: DECK_PLAN,
            cardsReady: true
        },
        hearthstone: {
            id: "hearthstone",
            label: "炉石杀",
            description: "独立的炉石杀武将池已接入，卡牌池结构已预留，后续可直接替换。",
            generalPool: HEARTHSTONE_GENERAL_POOL,
            skillMeta: HEARTHSTONE_SKILL_META,
            cardMeta: HEARTHSTONE_CARD_META,
            deckPlan: HEARTHSTONE_DECK_PLAN,
            cardsReady: Array.isArray(HEARTHSTONE_SOURCE.deckPlan) && HEARTHSTONE_SOURCE.deckPlan.length > 0,
            importWarnings: HEARTHSTONE_IMPORT_WARNINGS
        }
    };

    const ALL_GENERALS = Object.values(GAME_FORMATS).reduce((result, format) => result.concat(format.generalPool), []);
    const GENERAL_BY_ID = Object.fromEntries(ALL_GENERALS.map((general) => [general.id, general]));

    function normalizeFormatId(formatId) {
        return GAME_FORMATS[formatId] ? formatId : "standard";
    }

    function getFormatConfig(formatId) {
        return GAME_FORMATS[normalizeFormatId(formatId)];
    }

    function getGeneralPool(formatId = "standard") {
        return getFormatConfig(formatId).generalPool;
    }

    function getCardMetaSet(formatId = "standard") {
        return getFormatConfig(formatId).cardMeta;
    }

    function getSkillMetaSet(formatId = "standard") {
        return getFormatConfig(formatId).skillMeta;
    }

    function sanitizeName(value) {
        const text = String(value || "").trim().replace(/\s+/g, " ");
        return (text || "玩家").slice(0, 12);
    }

    function createId(prefix) {
        return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
    }

    function randomRoomCode() {
        return Math.random().toString(36).slice(2, 8).toUpperCase();
    }

    function shuffle(items) {
        const list = items.slice();
        for (let i = list.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = list[i];
            list[i] = list[j];
            list[j] = temp;
        }
        return list;
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function isRed(card) {
        return card.suit === "heart" || card.suit === "diamond";
    }

    function isBlack(card) {
        return !isRed(card);
    }

    function cardColor(card) {
        return isRed(card) ? "red" : "black";
    }

    function makeCard(name, suit, number, index) {
        return {
            id: `card_${index}`,
            name,
            suit,
            number,
            color: isRed({ suit }) ? "red" : "black"
        };
    }

    function buildDeck(formatId = "standard") {
        const deckPlan = getFormatConfig(formatId).deckPlan;
        const cards = [];
        let index = 1;
        deckPlan.forEach((entry) => {
            for (let i = 0; i < entry.count; i += 1) {
                const suit = entry.suits[i % entry.suits.length];
                const number = entry.numbers ? entry.numbers[i % entry.numbers.length] : (i % 13) + 1;
                cards.push(makeCard(entry.name, suit, number, index));
                index += 1;
            }
        });
        return shuffle(cards);
    }

    function getGeneral(generalId) {
        return GENERAL_BY_ID[generalId];
    }

    function hasSkill(player, skillId) {
        return Boolean(player.skills && player.skills.includes(skillId));
    }

    function freshTurnFlags() {
        return {
            shaUsed: false,
            rendeCount: 0,
            zhihengUsed: false,
            kurouUsed: false,
            qingnangUsed: false,
            fanjianUsed: false,
            lijianUsed: false,
            cardsUsed: 0,
            usedCardNames: [],
            tyrandeMeteorCounts: {},
            silasSpinCount: 0,
            damageDealtThisTurn: 0,
            cardsDrawnThisTurn: 0,
            yshaarjCorruptNumber: null,
            lokaraSmashTriggered: false,
            azsharaTrickCount: 0,
            skillUsage: {}
        };
    }

    function normalizeBattleModeId(battleModeId = "identity") {
        return battleModeId === "2v2" ? "2v2" : "identity";
    }

    function getBattleModeConfig(battleModeId = "identity") {
        return BATTLE_MODE_CONFIGS[normalizeBattleModeId(battleModeId)] || BATTLE_MODE_CONFIGS.identity;
    }

    function areIdentitiesAllied(battleModeId, identityA, identityB) {
        const normalizedBattleMode = normalizeBattleModeId(battleModeId);
        if (!identityA || !identityB) {
            return false;
        }
        if (normalizedBattleMode === "2v2") {
            return identityA === identityB && (identityA === "tiger" || identityA === "dragon");
        }
        if (identityA === "lord" || identityA === "loyalist") {
            return identityB === "lord" || identityB === "loyalist";
        }
        if (identityA === "rebel") {
            return identityB === "rebel";
        }
        return false;
    }

    function getIdentityAttitudeValue(battleModeId, identityA, identityB) {
        if (normalizeBattleModeId(battleModeId) === "2v2") {
            return identityA === identityB ? 4 : -4;
        }
        if (identityA === "spy") {
            return identityB === "lord" ? -2 : -1;
        }
        return areIdentitiesAllied(battleModeId, identityA, identityB) ? 4 : -4;
    }

    function createSingleDraft(size, formatId = "standard", battleModeId = "identity") {
        const normalizedFormat = normalizeFormatId(formatId);
        const normalizedBattleMode = normalizeBattleModeId(battleModeId);
        const battleModeConfig = getBattleModeConfig(normalizedBattleMode);
        const finalSize = battleModeConfig.fixedCapacity || size;
        const generalIds = shuffle(getGeneralPool(normalizedFormat).map((general) => general.id));
        return {
            size: finalSize,
            format: normalizedFormat,
            battleMode: normalizedBattleMode,
            humanCandidates: generalIds.slice(0, 3),
            aiGenerals: generalIds.slice(3, 3 + finalSize - 1)
        };
    }

    function buildIdentityArray(capacity, battleModeId = "identity") {
        if (normalizeBattleModeId(battleModeId) === "2v2") {
            return TWO_VS_TWO_LAYOUT.slice();
        }
        const layout = IDENTITY_LAYOUTS[capacity];
        const others = shuffle(layout.slice(1));
        return ["lord"].concat(others);
    }

    function createGamePlayers(lobbyPlayers, generalIds, capacity, battleModeId = "identity") {
        const normalizedBattleMode = normalizeBattleModeId(battleModeId);
        const identities = buildIdentityArray(capacity, normalizedBattleMode);
        return lobbyPlayers.map((lobbyPlayer, index) => {
            const general = getGeneral(generalIds[index]);
            const identity = identities[index];
            let maxHp = general.hp;
            if (normalizedBattleMode === "identity" && identity === "lord" && capacity >= 5) {
                maxHp += 1;
            }
            return {
                uid: lobbyPlayer.uid,
                name: lobbyPlayer.name,
                seat: index,
                generalId: general.id,
                generalName: general.name,
                generalNickname: general.nickname || "",
                format: general.format || "standard",
                kingdom: general.kingdom,
                gender: general.gender,
                skills: general.skills.slice(),
                identity,
                revealedIdentity: normalizedBattleMode === "2v2" || identity === "lord",
                hp: maxHp,
                maxHp,
                hand: [],
                equipment: {
                    weapon: null,
                    armor: null
                },
                alive: true,
                isAI: Boolean(lobbyPlayer.isAI),
                connected: lobbyPlayer.connected !== false,
                turnFlags: freshTurnFlags(),
                hearthstone: {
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
                    guldanSoulSplitPendingDraw: 0,
                    felFireCards: [],
                    marrowgarSkipTurn: false,
                    cthunShatterCount: 0,
                    cthunEyeChargeCount: 0,
                    cthunAssembled: false,
                    yoggGuardShanCount: 0,
                    yoggGuardCounterCount: 0,
                    yoggAwakened: false,
                    yoggWheelActive: false,
                    magtheridonAwakened: false,
                    magtheridonImmuneActive: false,
                    magtheridonDamageRound: 0,
                    magtheridonAbyssUsed: false,
                    kazzakBladeCount: 0,
                    kazzakShadowUsed: false,
                    kazzakSoulUsed: false,
                    jaraxxusAshSourceSeat: null,
                    kaelthasMarkedSeat: null,
                    kaelthasMarkedCardId: null,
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
                    zyrellaMode: null
                }
            };
        });
    }

    Object.assign(window.SGS, {
        STORAGE_KEYS,
        CANDIDATES_PER_PLAYER,
        MAX_LOG,
        SUIT_ICONS,
        KINGDOM_COLORS,
        IDENTITY_LABELS,
        IDENTITY_LAYOUTS,
        BATTLE_MODE_CONFIGS,
        CARD_META: ALL_CARD_META,
        SKILL_META,
        GENERAL_POOL: STANDARD_GENERAL_POOL,
        GAME_FORMATS,
        HEARTHSTONE_SKILL_IDS,
        HEARTHSTONE_IMPORT_WARNINGS,
        sanitizeName,
        createId,
        randomRoomCode,
        shuffle,
        escapeHtml,
        isRed,
        isBlack,
        cardColor,
        buildDeck,
        normalizeFormatId,
        normalizeBattleModeId,
        getFormatConfig,
        getBattleModeConfig,
        getGeneralPool,
        getCardMetaSet,
        getSkillMetaSet,
        areIdentitiesAllied,
        getIdentityAttitudeValue,
        getGeneral,
        hasSkill,
        freshTurnFlags,
        createSingleDraft,
        buildIdentityArray,
        createGamePlayers
    });
})();
