const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadSgs(rootDir) {
    const sandbox = {
        console,
        Math,
        Date,
        JSON,
        Array,
        Object,
        String,
        Number,
        Boolean,
        RegExp,
        Set,
        Map,
        WeakMap,
        WeakSet,
        Symbol,
        parseInt,
        parseFloat,
        isNaN,
        Infinity,
        NaN,
        structuredClone,
        setTimeout,
        clearTimeout
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    [
        "js/hearthstone-data.js",
        "js/hearthstone-boss-engine.js",
        "js/data.js",
        "js/hearthstone-boss-ui-rules.js",
        "js/hearthstone-boss-ui-status.js",
        "js/engine.js",
        "js/hearthstone-boss-ai.js",
        "js/ai.js"
    ].forEach((relativePath) => {
        const filePath = path.join(rootDir, relativePath);
        const code = fs.readFileSync(filePath, "utf8");
        vm.runInContext(code, sandbox, { filename: filePath });
    });
    return sandbox.window.SGS;
}

let nextCardId = 1;

function makeCard(name, number = 1, suit = "spade") {
    return {
        id: `smoke_${nextCardId++}`,
        name,
        number,
        suit,
        color: suit === "heart" || suit === "diamond" ? "red" : "black"
    };
}

function createGame(SGS, heroId) {
    const generalIds = [heroId, "liubei", "caocao", "sunquan"];
    const lobbyPlayers = generalIds.map((generalId, index) => ({
        uid: `player_${index}`,
        name: `P${index}`,
        generalId,
        isAI: false,
        connected: true
    }));
    const game = SGS.createGameState(lobbyPlayers, generalIds, generalIds.length, "single", "hearthstone");
    game.status = "playing";
    game.pending = null;
    game.log = [];
    game.turn.currentSeat = 0;
    game.players.forEach((player, index) => {
        player.identity = index === 0 ? "lord" : "rebel";
        player.revealedIdentity = true;
        player.alive = true;
        player.connected = true;
        player.isAI = false;
        player.hand = [];
        player.equipment = { weapon: null };
        player.turnFlags = SGS.freshTurnFlags();
        player.hp = player.maxHp;
        player.hearthstone.shields = [];
        player.hearthstone.frozenCardIds = [];
        player.hearthstone.frozenCardMeta = {};
        player.hearthstone.extraWeapons = [];
        player.hearthstone.hagathaHex = null;
        player.hearthstone.guldanSoulSplitPendingDraw = 0;
        player.hearthstone.felFireCards = [];
        player.hearthstone.yoggWheelActive = false;
        player.hearthstone.yoggAwakened = false;
        player.hearthstone.yoggGuardShanCount = 0;
        player.hearthstone.yoggGuardCounterCount = 0;
        player.hearthstone.magtheridonAwakened = false;
        player.hearthstone.magtheridonImmuneActive = false;
        player.hearthstone.magtheridonDamageRound = 0;
        player.hearthstone.magtheridonAbyssUsed = false;
        player.hearthstone.kazzakBladeCount = 0;
        player.hearthstone.kazzakShadowUsed = false;
        player.hearthstone.kazzakSoulUsed = false;
        player.hearthstone.jaraxxusAshSourceSeat = null;
        player.hearthstone.nzothSinkCards = [];
        player.hearthstone.nzothEssenceSuit = null;
        player.hearthstone.nzothAwakenActive = false;
        player.hearthstone.nzothAwakenUsed = false;
        player.hearthstone.azsharaRelicsOwned = [];
    });
    return game;
}

function runAiCheck(SGS, game, expectedSkillId) {
    game.players[0].isAI = true;
    const aiChoice = SGS.getAiAction(game);
    game.players[0].isAI = false;
    assert.ok(aiChoice, `expected AI action for ${expectedSkillId}`);
    assert.equal(aiChoice.seat, 0, `expected AI seat 0 for ${expectedSkillId}`);
    assert.equal(aiChoice.action.type, "activateSkill", `expected AI to activate skill ${expectedSkillId}`);
    assert.equal(aiChoice.action.skillId, expectedSkillId, `expected AI skill ${expectedSkillId}`);
}

function runCase(SGS, testCase) {
    const game = createGame(SGS, testCase.heroId);
    testCase.setup(game, SGS);

    const rule = SGS.getHearthstoneBossSkillRule(game, 0, testCase.skillId);
    assert.ok(rule, `${testCase.name}: expected button rule`);
    if (typeof testCase.ruleCheck === "function") {
        testCase.ruleCheck(rule);
    }
    assert.equal(SGS.canActivateHearthstoneBossSkill(game, 0, testCase.skillId), true, `${testCase.name}: button should be enabled`);

    if (testCase.aiSkillId) {
        runAiCheck(SGS, game, testCase.aiSkillId);
    }

    const action = typeof testCase.action === "function" ? testCase.action(game, SGS) : testCase.action;
    const result = SGS.applyGameAction(game, 0, action);
    assert.ok(result && result.ok, `${testCase.name}: ${result && result.message ? result.message : "action failed"}`);
    testCase.verify(game, result, SGS);
}

const rootDir = path.resolve(__dirname, "..");
const SGS = loadSgs(rootDir);
const HS = SGS.HEARTHSTONE_SKILL_IDS;

const TEST_CASES = [
    {
        name: "ragnarosJudgement",
        heroId: "hs:拉格纳罗斯",
        skillId: HS.ragnarosJudgement,
        aiSkillId: HS.ragnarosJudgement,
        setup(game) {
            game.players[1].hp = 2;
            game.players[2].hp = 3;
        },
        action: { type: "activateSkill", skillId: HS.ragnarosJudgement, targetSeats: [0, 1, 2] },
        ruleCheck(rule) {
            assert.equal(rule.minTargets, 3);
            assert.equal(rule.maxTargets, 3);
        },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.ragnarosJudgement], true);
        }
    },
    {
        name: "yoggWheel",
        heroId: "hs:尤格萨隆",
        skillId: HS.yoggWheel,
        aiSkillId: HS.yoggWheel,
        setup(game) {
            game.players.forEach((player) => {
                player.hp = Math.max(1, player.maxHp - 1);
            });
            game.deck = Array.from({ length: 8 }, () => makeCard("tao", 5, "heart"));
        },
        action: { type: "activateSkill", skillId: HS.yoggWheel },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.yoggWheel], true);
            assert.ok(game.log.length > 0);
        }
    },
    {
        name: "magtheridonWake",
        heroId: "hs:玛瑟里顿",
        skillId: HS.magtheridonWake,
        aiSkillId: HS.magtheridonWake,
        setup(game) {
            game.players[0].hand = [makeCard("sha", 12, "spade"), makeCard("shan", 12, "heart")];
        },
        action(game) {
            return { type: "activateSkill", skillId: HS.magtheridonWake, cardIds: game.players[0].hand.map((card) => card.id) };
        },
        ruleCheck(rule) {
            assert.equal(rule.minCards, 1);
        },
        verify(game) {
            assert.equal(game.players[0].hearthstone.magtheridonAwakened, true);
        }
    },
    {
        name: "magtheridonAbyssRoar",
        heroId: "hs:玛瑟里顿",
        skillId: HS.magtheridonAbyssRoar,
        aiSkillId: HS.magtheridonAbyssRoar,
        setup(game) {
            game.players[0].hearthstone.magtheridonAwakened = true;
            game.players[0].turnFlags.skillUsage[HS.magtheridonWake] = true;
        },
        action: { type: "activateSkill", skillId: HS.magtheridonAbyssRoar },
        verify(game) {
            assert.equal(game.players[0].hearthstone.magtheridonAbyssUsed, true);
        }
    },
    {
        name: "malchezaarAbyssfire",
        heroId: "hs:玛克扎尔",
        skillId: HS.malchezaarAbyssfire,
        aiSkillId: HS.malchezaarAbyssfire,
        setup(game) {
            game.players[0].hand = [makeCard("sha", 7, "club")];
        },
        action: { type: "activateSkill", skillId: HS.malchezaarAbyssfire },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.malchezaarAbyssfire], true);
        }
    },
    {
        name: "malchezaarArrowRain",
        heroId: "hs:玛克扎尔",
        skillId: HS.malchezaarArrowRain,
        aiSkillId: HS.malchezaarArrowRain,
        setup(game) {
            game.players[1].hand = [makeCard("sha", 10, "spade"), makeCard("shan", 11, "club")];
            game.players[2].hand = [makeCard("tao", 9, "heart"), makeCard("wuzhong", 8, "diamond")];
            game.players[3].hand = [makeCard("guohe", 12, "spade")];
        },
        action: { type: "activateSkill", skillId: HS.malchezaarArrowRain, targetSeats: [1, 2, 3] },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.malchezaarArrowRain], true);
        }
    },
    {
        name: "malchezaarBloodhowl",
        heroId: "hs:玛克扎尔",
        skillId: HS.malchezaarBloodhowl,
        aiSkillId: HS.malchezaarBloodhowl,
        setup(game) {
            game.players[0].hand = [makeCard("sha", 7, "spade"), makeCard("shan", 6, "club")];
            game.players[0].equipment.weapon = makeCard("zhuge", 1, "club");
            game.players[0].turnFlags.skillUsage[HS.malchezaarAbyssfire] = true;
            game.players[0].turnFlags.skillUsage[HS.malchezaarArrowRain] = true;
            game.players[1].hp = 2;
        },
        action(game) {
            return {
                type: "activateSkill",
                skillId: HS.malchezaarBloodhowl,
                cardIds: game.players[0].hand.map((card) => card.id),
                targetSeat: 1
            };
        },
        ruleCheck(rule) {
            assert.equal(rule.minCards, 2);
            assert.equal(rule.targetCount, 1);
        },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.malchezaarBloodhowl], true);
            assert.ok(game.players[1].hp <= 0 || game.players[1].hp <= 2);
        }
    },
    {
        name: "kazzakShadow",
        heroId: "hs:卡扎克",
        skillId: HS.kazzakShadow,
        aiSkillId: HS.kazzakShadow,
        setup(game) {
            game.players[1].hand = [makeCard("sha", 3, "spade"), makeCard("shan", 4, "club")];
            game.players[2].hand = [makeCard("tao", 5, "heart")];
        },
        action: { type: "activateSkill", skillId: HS.kazzakShadow },
        verify(game) {
            assert.equal(game.players[0].hearthstone.kazzakShadowUsed, true);
            assert.ok(game.players[0].hearthstone.kazzakBladeCount >= 1);
        }
    },
    {
        name: "kazzakSoul",
        heroId: "hs:卡扎克",
        skillId: HS.kazzakSoul,
        aiSkillId: HS.kazzakSoul,
        setup(game) {
            game.players[0].hearthstone.kazzakShadowUsed = true;
            game.players[0].hearthstone.kazzakBladeCount = 6;
            game.players[1].hand = [
                makeCard("sha", 3, "spade"),
                makeCard("shan", 4, "club"),
                makeCard("tao", 5, "heart"),
                makeCard("wuzhong", 6, "diamond"),
                makeCard("guohe", 7, "spade")
            ];
        },
        action: { type: "activateSkill", skillId: HS.kazzakSoul },
        verify(game) {
            assert.equal(game.players[0].hearthstone.kazzakSoulUsed, true);
            assert.equal(game.players[0].maxHp, 3);
        }
    },
    {
        name: "jaraxxusLightning",
        heroId: "hs:加拉克苏斯",
        skillId: HS.jaraxxusLightning,
        aiSkillId: HS.jaraxxusLightning,
        setup(game) {
            game.players[0].hand = [makeCard("sha", 4, "spade")];
            game.players[1].hand = [makeCard("shan", 6, "club")];
            game.players[2].hand = [makeCard("tao", 7, "heart")];
        },
        action: { type: "activateSkill", skillId: HS.jaraxxusLightning, targetSeats: [1, 2] },
        ruleCheck(rule) {
            assert.equal(rule.minTargets, 2);
        },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.jaraxxusLightning], true);
            assert.equal(game.players[0].hand.length, 0);
        }
    },
    {
        name: "jaraxxusAsh",
        heroId: "hs:加拉克苏斯",
        skillId: HS.jaraxxusAsh,
        aiSkillId: HS.jaraxxusAsh,
        setup(game) {
            game.players[0].turnFlags.skillUsage[HS.jaraxxusLightning] = true;
            game.players[1].hand = [makeCard("sha", 8, "spade")];
        },
        action: { type: "activateSkill", skillId: HS.jaraxxusAsh, targetSeat: 1 },
        verify(game) {
            assert.equal(game.players[1].hearthstone.jaraxxusAshSourceSeat, 0);
        }
    },
    {
        name: "jaraxxusInferno",
        heroId: "hs:加拉克苏斯",
        skillId: HS.jaraxxusInferno,
        aiSkillId: HS.jaraxxusInferno,
        setup(game) {
            game.players[0].turnFlags.skillUsage[HS.jaraxxusLightning] = true;
            game.players[0].turnFlags.skillUsage[HS.jaraxxusAsh] = true;
            game.players[1].hp = 4;
            game.players[2].hp = 3;
            game.players[3].hp = 2;
        },
        action: { type: "activateSkill", skillId: HS.jaraxxusInferno },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.jaraxxusInferno], true);
            assert.ok(game.players.slice(1).every((player) => player.hp <= 2));
        }
    },
    {
        name: "cthunWhisper",
        heroId: "hs:克苏恩",
        skillId: HS.cthunWhisper,
        aiSkillId: HS.cthunWhisper,
        setup(game) {
            game.players[1].hand = [makeCard("sha", 3, "spade")];
            game.players[2].hand = [makeCard("shan", 4, "club")];
        },
        action: { type: "activateSkill", skillId: HS.cthunWhisper },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.cthunWhisper], true);
        }
    },
    {
        name: "nzothEssence",
        heroId: "hs:恩佐斯",
        skillId: HS.nzothEssence,
        aiSkillId: HS.nzothEssence,
        setup(game) {
            game.players[0].hand = [makeCard("sha", 9, "spade"), makeCard("tao", 10, "heart")];
            game.players[0].hp = 4;
            game.players[0].hearthstone.nzothAwakenUsed = true;
        },
        action: { type: "activateSkill", skillId: HS.nzothEssence },
        verify(game) {
            assert.equal(game.players[0].turnFlags.skillUsage[HS.nzothEssence], true);
            assert.ok(game.players[0].hearthstone.nzothEssenceSuit);
        }
    },
    {
        name: "nzothAbyss",
        heroId: "hs:恩佐斯",
        skillId: HS.nzothAbyss,
        aiSkillId: HS.nzothAbyss,
        setup(game) {
            game.players[0].hearthstone.nzothAwakenUsed = true;
            game.players[0].turnFlags.skillUsage[HS.nzothEssence] = true;
            game.players[0].hand = [];
            game.players[0].hp = 3;
            game.players[1].hp = 4;
            game.players[0].hearthstone.nzothSinkCards = [
                makeCard("sha", 3, "spade"),
                makeCard("shan", 4, "heart"),
                makeCard("tao", 5, "club"),
                makeCard("wuzhong", 6, "diamond")
            ];
        },
        action: { type: "activateSkill", skillId: HS.nzothAbyss },
        verify(game) {
            assert.equal(game.players[0].hearthstone.nzothSinkCards.length, 0);
        }
    },
    {
        name: "nzothAwaken",
        heroId: "hs:恩佐斯",
        skillId: HS.nzothAwaken,
        aiSkillId: HS.nzothAwaken,
        setup(game) {
            game.players[0].hp = 2;
        },
        action: { type: "activateSkill", skillId: HS.nzothAwaken },
        verify(game) {
            assert.equal(game.players[0].hearthstone.nzothAwakenUsed, true);
            assert.equal(game.players[0].maxHp, 4);
        }
    }
];

TEST_CASES.forEach((testCase) => runCase(SGS, testCase));

{
    const statusGame = createGame(SGS, "hs:尤格萨隆");
    const player = statusGame.players[0];
    player.skills = player.skills.concat([
        HS.magtheridonSleep,
        HS.mechathunEnd
    ]);
    player.hearthstone.hagathaHex = { card: makeCard("sha", 8, "spade") };
    player.hearthstone.guldanSoulSplitPendingDraw = 4;
    player.hearthstone.felFireCards = [makeCard("zhuge", 1, "club")];
    player.hearthstone.yoggAwakened = true;
    player.hearthstone.yoggGuardShanCount = 2;
    player.hearthstone.yoggGuardCounterCount = 2;
    player.hearthstone.magtheridonAwakened = false;
    player.hearthstone.magtheridonImmuneActive = true;
    player.hearthstone.kazzakBladeCount = 3;
    player.hearthstone.jaraxxusAshSourceSeat = 1;
    player.hearthstone.cthunAssembled = true;
    player.hearthstone.nzothSinkCards = [makeCard("sha", 4, "spade")];
    player.hearthstone.nzothEssenceSuit = "heart";
    player.hearthstone.nzothAwakenActive = true;
    player.hearthstone.azsharaRelicsOwned = ["relic"];
    player.hand = [];
    const statusLines = SGS.getHearthstoneBossSeatStatusLines(statusGame, player);
    assert.ok(statusLines.some((line) => line.startsWith("Hex ")));
    assert.ok(statusLines.includes("Soul Split +4"));
    assert.ok(statusLines.some((line) => line.includes("Guard 2/2")));
    assert.ok(statusLines.includes("Dormant Immune"));
    assert.ok(statusLines.includes("C'Thun Assembled"));
    assert.ok(statusLines.includes("Awaken"));
}

console.log(`button-smoke-ok ${TEST_CASES.length}`);
