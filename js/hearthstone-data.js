(function () {
    "use strict";

    const HEARTHSTONE_GENERAL_SOURCE = [
        { idSource: "塞瑞娜", name: "塞瑞娜", nickname: "惡毒鷹身人", kingdom: "中立", hp: 3, skills: [{ name: "歹毒", desc: "回合技 你可以弃掉3张牌并与一名角色交换血量牌与装备、奥秘牌，然后你们恢复所有生命。你以此技能每增加1点生命则抽1张牌" }] },
        { idSource: "奈法利安", name: "奈法利安", nickname: "黑翼血環", kingdom: "中立", hp: 3, skills: [{ name: "低吼", desc: "回合技 你可以指定一名角色，直到你的回合开始前获得其所有置入弃牌堆的卡牌" }] },
        { idSource: "穆坦努斯", name: "穆坦努斯", nickname: "吞噬者", kingdom: "中立", hp: 5, skills: [{ name: "吞噬", desc: "回合技 你可以获得一名角色的1张手牌并置于另一名角色武将牌上，称为“盾”，1张“盾”可以抵挡1点伤害；每损坏1张“盾”其拥有者可以抽1张牌" }] },
        { idSource: "米达", name: "米達", nickname: "光暗交織", kingdom: "中立", hp: 4, skills: [{ name: "光明能量", desc: "回合技 你可以弃掉1张牌并指定二名角色，使他们其中一名角色恢复1点生命另一名角色抽1张牌" }, { name: "虚空能量", desc: "锁定技 你的生命值小于等于2时，你无法使用“光明能量”，你的“杀”造成伤害后你可以为一名角色恢复等量的生命值" }, { name: "重组", desc: "锁定技 当你死亡，10张基本牌与10张锦囊牌被使用后，你满生命值复活并抽4张牌" }] },
        { idSource: "八爪巨怪", name: "八爪巨怪", nickname: "紛紛揚沙", kingdom: "中立", hp: 4, skills: [{ name: "抑制", desc: "锁定技 你使用的“杀”未造成伤害后，你指定的角色下回合只能使用2张牌" }, { name: "亡语", desc: "锁定技 当你死亡，抽12张牌，选择一部分交给一名角色，强制使用完剩下的手牌再离开" }] },
        { idSource: "艾德温", name: "艾德温", nickname: "迪菲亞首腦", kingdom: "中立", hp: 4, skills: [{ name: "奇迹", desc: "锁定技 你每使用2张牌则抽1张牌" }, { name: "激化", desc: "锁定技 在一回合中，你使用3张牌后，你的“杀”改为造成等量强制伤害；你使用7张牌后，你的“杀”伤害+3" }] },
        { idSource: "伊露西亚", name: "伊露西亚", nickname: "裂心者", kingdom: "天灾", hp: 3, skills: [{ name: "裂心", desc: "回合技 你可以与一名角色交换手牌，在你回合结束时换回" }] },
        { idSource: "帕奇维克", name: "帕奇维克", nickname: "屠宰机器", kingdom: "天灾", hp: 12, skills: [{ name: "狂暴", desc: "回合技 你可以选择一名角色，你们同时受1点强制伤害" }, { name: "屠杀", desc: "锁定技 你使用的“杀”都会作为冻结的手牌回到手里" }, { name: "迟钝", desc: "锁定技 你的手牌上限为4" }] },
        { idSource: "莫德雷斯", name: "莫德雷斯", nickname: "亡靈之音", kingdom: "天灾", hp: 5, skills: [{ name: "火眼", desc: "锁定技 你使用和弃掉的“杀”都会置于武将牌上，你可以弃掉其中的5张“杀”来造成10点强制伤害\n你的“杀”可当作“闪避”使用" }] },
        { idSource: "玛洛加尔", name: "瑪洛加爾", nickname: "骸骨融合怪", kingdom: "天灾", hp: 3, skills: [{ name: "骸骨重铸", desc: "锁定技 当一名角色的回合结束时，你恢复所有生命；你的“桃”仅能在濒死时使用，且恢复到1点生命时跳过当前回合" }, { name: "骨架", desc: "锁定技 你的“武器”、“防具”都能装备2个" }] },
        { idSource: "洛欧塞布", name: "洛欧塞布", nickname: "沼澤毒菌", kingdom: "天灾", hp: 5, skills: [{ name: "毒雾", desc: "回合技 指定一名角色，使其直到你的下回合开始，使用1张牌前必须弃掉1张点数大于它的牌" }, { name: "孢子", desc: "锁定技 当你受到1次伤害，使下一张被使用的“杀”伤害+1" }] },
        { idSource: "兰娜瑟尔", name: "蘭娜瑟爾", nickname: "鮮血女王", kingdom: "天灾", hp: 3, skills: [{ name: "吸血", desc: "回合技 你可以指定一名生命值上限最多的角色与一名生命值最少的角色，移除生命值最多的角色1点血量上限，增加生命值最少的角色1点生命上限并恢复其1点生命" }, { name: "饮血", desc: "回合技 你可以弃掉n张牌，抽n张牌，恢复n/2(向下取整)点生命" }] },
        { idSource: "克总", name: "克尔苏加德", nickname: "巫妖", kingdom: "天灾", hp: 4, skills: [{ name: "寒霜", desc: "回合技 你可以使一名角色下回合手牌上限-4" }, { name: "回收", desc: "锁定技 当一名角色回合结束时弃牌，他必须给你等同于弃牌数量的牌" }, { name: "重生", desc: "锁定技 当一名角色在自己回合或你的回合死亡，你可以使其具有1点生命复活并抽4张牌" }] },
        { idSource: "泽瑞拉", name: "泽瑞拉", nickname: "虔誠信徒", kingdom: "联盟", hp: 4, skills: [{ name: "神圣之触", desc: "锁定技 在你的回合，当你使用可以造成伤害的牌并未造成伤害后，恢复你1点生命" }, { name: "虚空之刺", desc: "锁定技 在你的回合，当你每恢复1点生命，对所有其他角色造成1点普通伤害\n（在你的回合开始前，选择一个锁定技并只在此回合生效）" }, { name: "信徒", desc: "限定技 你使用的黑色基本或锦囊牌都会置于武将牌上，你可以一回合内将这些牌打出并失去所有技能" }] },
        { idSource: "瓦格斯", name: "瓦格斯", nickname: "幻影法師", kingdom: "联盟", hp: 4, skills: [{ name: "看吧！", desc: "锁定技 在一个回合结束时，你可以选择重新释放此回合中最后1张被使用的牌，如果是你的回合，你还可以抽1张牌" }] },
        { idSource: "泰兰德", name: "泰蘭德", nickname: "月神之力", kingdom: "联盟", hp: 3, skills: [{ name: "流星雨", desc: "锁定技 在你的回合，你每使用1张牌，你可以指定一名角色给你1张同花色牌，否则其受1点强制伤害（每回合最多指定同一名角色3次）" }, { name: "火矢", desc: "锁定技 你的“杀”对手牌数大于5的角色多造成1点普通伤害" }] },
        { idSource: "苔丝", name: "苔丝", nickname: "黑衣獵人", kingdom: "联盟", hp: 4, skills: [{ name: "翻找", desc: "回合技 在你的回合，你可以从弃牌堆中获得1张不是你使用过的牌（你使用的牌放入单独的弃牌堆）" }, { name: "发现", desc: "锁定技 当你抽n张牌时，你可以观看牌库顶n+1张牌并将它们以任意顺序置于牌库顶或牌库底" }] },
        { idSource: "娜塔莉", name: "娜塔莉塞林", nickname: "遺忘之影", kingdom: "联盟", hp: 4, skills: [{ name: "虚无", desc: "回合技 你可以弃掉1张牌并指定1名角色，使其弃掉所有与你弃掉的牌相同花色牌" }, { name: "吸收", desc: "锁定技 当你消灭一名角色，你获得其所有牌并将其血量牌作为生命上限并恢复所有生命" }] },
        { idSource: "卡德加", name: "卡德加", nickname: "守護者", kingdom: "联盟", hp: 4, skills: [{ name: "双生魔法", desc: "锁定技 你使用1张基本或锦囊牌后将其置于武将牌上，在你的下个回合开始后可以使用它们再放入弃牌堆" }] },
        { idSource: "奥蕾莉亚", name: "奧蕾莉亞", nickname: "光明遊俠", kingdom: "联盟", hp: 3, skills: [{ name: "利箭", desc: "回合技 你可以指定1名角色，使其弃掉1张牌，称为“标”，你可以弃掉你n张点数和为“标”倍数的牌，使其抉择：1、其受到n点强制伤害；2、你抽n+3张牌" }, { name: "箭语", desc: "锁定技 当你用卡牌造成伤害后，复原你的“利箭”" }] },
        { idSource: "尤格萨隆", name: "尤格萨隆", nickname: "命運主宰", kingdom: "古神", hp: 5, skills: [{ name: "命运之轮", desc: "回合技 由你开始，每名角色抽1张牌并立即释放（此过程中你免疫所有伤害）" }, { name: "护心", desc: "锁定技 在你回合外的每一轮中，你可以凭空使用1次“闪避”和1次“法术反制”" }, { name: "命运之手", desc: "觉醒技 当你回合开始时，若你的生命值小于等于3，则你可以选择失去1点生命上限，将“命运之轮”改为：“抽n张牌并立即释放（n为场上玩家数）”并将“护心”改为：“在你回合外的每一轮中，你可以凭空使用2次“闪避”和2次“法术反制””" }] },
        { idSource: "亚煞极", name: "亞煞極", nickname: "污染之源", kingdom: "古神", hp: 3, skills: [{ name: "腐蚀", desc: "回合技 你可以弃掉1张牌，称为“腐”，在此回合中你每使用1张点数大于等于“腐”的牌都能抽1张牌\n你每使用1张点数小于“腐”的牌都使“杀”使用次数+1" }] },
        { idSource: "希拉斯", name: "希拉斯暗月", nickname: "暗月之主", kingdom: "古神", hp: 4, skills: [{ name: "旋转", desc: "回合技 你可以观看一名角色的手牌，然后获得其1张牌并给他1张牌（每回合限3次）" }, { name: "月影", desc: "锁定技 当你在回合外首次受到伤害时抉择：1、下回合第1张牌视为使用2次；2、下回合你的“杀”伤害+1且使用次数+1；3、在你濒死时恢复1点生命" }] },
        { idSource: "克苏恩", name: "克苏恩", nickname: "破碎之劫", kingdom: "古神", hp: 4, skills: [{ name: "破碎", desc: "锁定技 开局将12张“破碎”牌洗入牌堆" }, { name: "低语", desc: "回合技 所有其他角色弃掉1张锦囊牌，否则受到1点强制伤害" }, { name: "组合", desc: "觉醒技 当4张“破碎”被抽取时，将“低语”改为：“所有其他角色弃掉3张锦囊牌，否则受到2点强制伤害”并使用1次“低语”" }] },
        { idSource: "拉格纳罗斯", name: "拉格纳罗斯", nickname: "炎魔之王", kingdom: "古神", hp: 5, skills: [{ name: "炎躯", desc: "锁定技 你免疫来自红色牌的伤害" }, { name: "审判烈焰", desc: "回合技 你可以选择3名角色进行判定，你可以使其中一名角色的点数+3或-3，然后你可以对点数最低的一名角色造成2点强制伤害" }] },
        { idSource: "机械克苏恩", name: "機械克蘇恩", nickname: "机械之劫", kingdom: "古神", hp: 3, skills: [{ name: "终结", desc: "锁定技 当你没有手牌、装备、奥秘。且判定区没牌时，你每受1次伤害则消灭一名角色" }] },
        { idSource: "恩佐斯", name: "恩佐斯", nickname: "深淵之神", kingdom: "古神", hp: 5, skills: [{ name: "沉落", desc: "锁定技 你使用的和弃掉的牌都会置于武将牌上，称为“沉”" }, { name: "深渊", desc: "在你的回合，你可以弃掉4张花色不同的“沉”，抽2张牌，恢复你2点生命，造成2点普通伤害；你可以弃掉2张花色相同的沉并抽1张牌" }, { name: "精华", desc: "回合技 你可以指定一种花色，在你的下个回合开始前将所有置入弃牌堆的此花色牌变为“沉”" }, { name: "苏醒", desc: "限定技 直到你的下个回合开始，“生命之树”失效，所有治疗都会对相应角色造成等量强制伤害，你减少1点血量上限，恢复1点生命" }] },
        { idSource: "艾萨拉", name: "艾萨拉女王", nickname: "娜迦領袖", kingdom: "古神", hp: 4, skills: [{ name: "探底", desc: "锁定技 在你的回合开始前，你可以观看牌库底3张牌，并选择将它们置入牌堆顶或弃牌堆" }, { name: "远古圣物", desc: "锁定技 当你在一回合内每使用3张锦囊牌，便获得1张未获得过的“沉落宝藏”牌" }] },
        { idSource: "瓦迪瑞斯邪噬", name: "瓦迪瑞斯", nickname: "邪能之噬", kingdom: "部落", hp: 4, skills: [{ name: "灌魔", desc: "锁定技 你每回合多抽2张牌：你的手牌上限为12张" }] },
        { idSource: "洛克霍拉", name: "洛克霍拉", nickname: "冰雪之王", kingdom: "部落", hp: 5, skills: [{ name: "冰封", desc: "回合技 指定至多三名角色，冻结他们等同于你手牌数-1的手牌" }, { name: "复生", desc: "锁定技 当你生命值小于等于2时，你每回合多抽1张牌，“杀”多造成1点伤害" }] },
        { idSource: "洛卡拉", name: "洛卡拉", nickname: "勇猛戰將", kingdom: "部落", hp: 4, skills: [{ name: "无坚不摧", desc: "锁定技 你对一名角色使用“杀”时，其需要对自己用1张“杀”，否则其受到1点源于你的强制伤害" }, { name: "猛击", desc: "锁定技 当你一回合内造成2点伤害后，抽2张牌，恢复1点生命" }] },
        { idSource: "哈加沙", name: "哈加沙", nickname: "沼澤女巫", kingdom: "部落", hp: 4, skills: [{ name: "蛊惑", desc: "锁定技 你使用的“杀”会放置在你指定角色的装备区或奥秘区（可以顶掉武器、防具、坐骑、奥秘，每人只能有1张），在其回合结束时生效并多造成1点伤害，你每回合使用“杀”不限次数" }, { name: "献祭", desc: "锁定技 当你成为“杀”目标或使用“杀”或你的“杀”生效时，抽1张牌" }] },
        { idSource: "古尔丹", name: "古尔丹", nickname: "夢境毀滅者", kingdom: "部落", hp: 3, skills: [{ name: "邪火", desc: "回合技 弃掉2张牌并将一名角色的装备或武器牌横置，将其视为“古尔丹之手”" }, { name: "灵魂分流", desc: "回合技 使一名角色受到1点强制伤害，并使其在回合结束后抽4张牌" }] },
        { idSource: "晨拥", name: "晨拥", nickname: "元素技師", kingdom: "部落", hp: 3, skills: [{ name: "冰火", desc: "锁定技 你对有装备的角色造成的伤害会+1；你的伤害性牌会再冻结指定目标1张手牌；你的手牌无法被冻结" }, { name: "奥数", desc: "锁定技 你冻结其他角色的每张卡牌解冻时，其抉择：1、使你抽2张牌；2、弃掉这张牌并给你1张牌" }] },
        { idSource: "布鲁坎", name: "布鲁坎", nickname: "元素使者", kingdom: "部落", hp: 4, skills: [{ name: "元素之力", desc: "锁定技 在你回合开始时判定：♥，你和一名角色一起恢复2点生命；♣：抽3张牌；♠：对至多两名角色造成2点普通伤害；♦：弃掉至多3名角色2张牌" }] },
        { idSource: "玛瑟里顿", name: "瑪瑟里頓", nickname: "深淵領主", kingdom: "军团", hp: 7, skills: [{ name: "休眠", desc: "锁定技 你跳过所有出牌阶段和弃牌阶段，你每回合只能抽1张牌，你每轮中受到1次伤害后便在你的回合开始前获得免疫" }, { name: "唤醒", desc: "觉醒技 在你的回合开始时，你可以弃掉n张点数和为24的牌，然后使“休眠”失效，对所有其他角色造成1点强制伤害" }, { name: "深渊之号", desc: "限定技 所有其他角色抉择：1、将生命值变为1；2、抽等同于自己生命值的牌。然后你抉择：1、减少2点生命上限，然后使所有选择“将生命值变为1”的角色恢复所有生命，使所有选择抽牌的角色弃掉所有牌；2、弃掉所有牌" }] },
        { idSource: "玛克扎尔", name: "瑪克紮爾", nickname: "淵獄之主", kingdom: "军团", hp: 4, skills: [{ name: "渊狱火", desc: "回合技 抽1张武将牌，称为“渊”；满足条件时，你可以触发1次这张“渊”的回合技或锁定技，然后你弃掉这张“渊”并弃掉1张牌" }, { name: "暗影箭雨", desc: "回合技 你可以明置最多3名角色的共4张手牌，然后你可以选择其中1张牌并立即使用" }, { name: "血吼", desc: "限定技 你可以弃掉你1张装备中的武器和2张手牌并对一名角色造成2点强制伤害" }] },
        { idSource: "凯尔萨斯", name: "凱爾薩斯", nickname: "逐日之血", kingdom: "军团", hp: 5, skills: [{ name: "邪火", desc: "锁定技 每回合你使用的3n张牌（n为正整数）都视为使用2次，且使用后你可以抽2张牌" }, { name: "“奥”", desc: "锁定技 在一回合中，若1张牌的效果触发2次，你可以抉择：1、将一名角色的1张手牌明置，当这张牌被使用时视为你对他使用1张“火球术”；2、你恢复1点生命" }] },
        { idSource: "卡扎克", name: "卡紮克", nickname: "末日領主", kingdom: "军团", hp: 4, skills: [{ name: "龙王战刃", desc: "锁定技 在一名角色的回合结束时，若该角色在此回合未使用“杀”，则该角色可以弃掉1张牌并使你获得1枚“刃”" }, { name: "顺劈斩", desc: "锁定技 在你的回合开始时，你可以弃掉1枚“刃”并抽2张牌；在你对一名角色使用“杀”并命中后你可以弃掉n枚“刃”并对其造成n点强制伤害" }, { name: "群体暗影", desc: "限定技 所有其他角色抉择：1、弃掉2张牌；2、使你获得1枚“刃”" }, { name: "捕获灵魂", desc: "限定技 你减少1点生命上限，弃掉6枚“刃”，所有其他角色抉择：1、受到2点强制伤害；2、弃掉4+n张牌（n为在此前选择弃牌的人数）" }] },
        { idSource: "加拉克苏斯", name: "加拉克蘇斯", nickname: "艾瑞達之王", kingdom: "军团", hp: 4, skills: [{ name: "魔能闪电", desc: "回合技 指定你与二名角色，你决定顺序，依次弃掉1张点数大于前1张牌的牌，若有人弃牌点数比前1张更小，则需再弃1张牌" }, { name: "血肉成灰", desc: "回合技 指定一名角色，使其在你的回合开始前每次抽牌数量-1" }, { name: "炼狱", desc: "限定技 使所有其他角色生命值变为2，若有角色因此失去生命，则其抽2n张牌（n为其失去的生命值）" }] }
    ];

    const SKILL_IDS = {
        serenaPoison: "hs:塞瑞娜:歹毒",
        nefarianRoar: "hs:奈法利安:低吼",
        mutanusDevour: "hs:穆坦努斯:吞噬",
        midaLight: "hs:米达:光明能量",
        midaVoid: "hs:米达:虚空能量",
        midaRebuild: "hs:米达:重组",
        octosariSuppress: "hs:八爪巨怪:抑制",
        octosariDeathrattle: "hs:八爪巨怪:亡语",
        illuciaRift: "hs:伊露西亚:裂心",
        patchwerkBerserk: "hs:帕奇维克:狂暴",
        patchwerkSlaughter: "hs:帕奇维克:屠杀",
        patchwerkDullness: "hs:帕奇维克:迟钝",
        modresFireEye: "hs:莫德雷斯:火眼",
        loathebMist: "hs:洛欧塞布:毒雾",
        loathebSpore: "hs:洛欧塞布:孢子",
        lanathelSiphon: "hs:兰娜瑟尔:吸血",
        lanathelBloodDrink: "hs:兰娜瑟尔:饮血",
        kelthuzadFrost: "hs:克总:寒霜",
        kelthuzadRecycle: "hs:克总:回收",
        kelthuzadRebirth: "hs:克总:重生",
        zyrellaHolyTouch: "hs:泽瑞拉:神圣之触",
        zyrellaVoidSpike: "hs:泽瑞拉:虚空之刺",
        zyrellaFaith: "hs:泽瑞拉:信徒",
        natalieVoid: "hs:娜塔莉:虚无",
        natalieAbsorb: "hs:娜塔莉:吸收",
        khadgarTwinspell: "hs:卡德加:双生魔法",
        alleriaArrow: "hs:奥蕾莉亚:利箭",
        alleriaVolley: "hs:奥蕾莉亚:箭语",
        yoggWheel: "hs:尤格萨隆:命运之轮",
        yoggGuard: "hs:尤格萨隆:护心",
        yoggAwaken: "hs:尤格萨隆:命运之手",
        vargothEcho: "hs:瓦格斯:看吧！",
        tyrandeMeteor: "hs:泰兰德:流星雨",
        tyrandeArrow: "hs:泰兰德:火矢",
        tessScavenge: "hs:苔丝:翻找",
        tessDiscover: "hs:苔丝:发现",
        yshaarjCorrupt: "hs:亚煞极:腐蚀",
        silasSpin: "hs:希拉斯:旋转",
        silasMoon: "hs:希拉斯:月影",
        cthunShatter: "hs:克苏恩:破碎",
        cthunWhisper: "hs:克苏恩:低语",
        cthunAssemble: "hs:克苏恩:组合",
        ragnarosFlameBody: "hs:拉格纳罗斯:炎躯",
        ragnarosJudgement: "hs:拉格纳罗斯:审判烈焰",
        mechathunEnd: "hs:机械克苏恩:终结",
        nzothSink: "hs:恩佐斯:沉落",
        nzothAbyss: "hs:恩佐斯:深渊",
        nzothEssence: "hs:恩佐斯:精华",
        nzothAwaken: "hs:恩佐斯:苏醒",
        azsharaBottom: "hs:艾萨拉:探底",
        azsharaRelic: "hs:艾萨拉:远古圣物",
        hagathaHex: "hs:哈加沙:蛊惑",
        hagathaSacrifice: "hs:哈加沙:献祭",
        guldanFelFire: "hs:古尔丹:邪火",
        guldanSoulSplit: "hs:古尔丹:灵魂分流",
        marrowgarReforge: "hs:玛洛加尔:骸骨重铸",
        marrowgarBones: "hs:玛洛加尔:骨架",
        dawngraspIceFire: "hs:晨拥:冰火",
        dawngraspArcane: "hs:晨拥:奥数",
        lokholarFreeze: "hs:洛克霍拉:冰封",
        lokholarReborn: "hs:洛克霍拉:复生",
        lokaraUnbreakable: "hs:洛卡拉:无坚不摧",
        lokaraSmash: "hs:洛卡拉:猛击",
        brukanElements: "hs:布鲁坎:元素之力",
        edwinMiracle: "hs:艾德温:奇迹",
        edwinCombo: "hs:艾德温:激化",
        vardisInfuse: "hs:瓦迪瑞斯邪噬:灌魔",
        magtheridonSleep: "hs:玛瑟里顿:休眠",
        magtheridonWake: "hs:玛瑟里顿:唤醒",
        magtheridonAbyssRoar: "hs:玛瑟里顿:深渊之号",
        malchezaarAbyssfire: "hs:玛克扎尔:渊狱火",
        malchezaarArrowRain: "hs:玛克扎尔:暗影箭雨",
        malchezaarBloodhowl: "hs:玛克扎尔:血吼",
        kaelthasFel: "hs:凯尔萨斯:邪火",
        kaelthasArcane: "hs:凯尔萨斯:“奥”",
        kazzakBlade: "hs:卡扎克:龙王战刃",
        kazzakCleave: "hs:卡扎克:顺劈斩",
        kazzakShadow: "hs:卡扎克:群体暗影",
        kazzakSoul: "hs:卡扎克:捕获灵魂",
        jaraxxusLightning: "hs:加拉克苏斯:魔能闪电",
        jaraxxusAsh: "hs:加拉克苏斯:血肉成灰",
        jaraxxusInferno: "hs:加拉克苏斯:炼狱"
    };

    const ACTIVE_SKILL_IDS = new Set([
        SKILL_IDS.serenaPoison,
        SKILL_IDS.nefarianRoar,
        SKILL_IDS.mutanusDevour,
        SKILL_IDS.midaLight,
        SKILL_IDS.illuciaRift,
        SKILL_IDS.patchwerkBerserk,
        SKILL_IDS.modresFireEye,
        SKILL_IDS.loathebMist,
        SKILL_IDS.lanathelSiphon,
        SKILL_IDS.lanathelBloodDrink,
        SKILL_IDS.kelthuzadFrost,
        SKILL_IDS.zyrellaFaith,
        SKILL_IDS.natalieVoid,
        SKILL_IDS.alleriaArrow,
        SKILL_IDS.tessScavenge,
        SKILL_IDS.yshaarjCorrupt,
        SKILL_IDS.silasSpin,
        SKILL_IDS.lokholarFreeze,
        SKILL_IDS.guldanFelFire,
        SKILL_IDS.guldanSoulSplit,
        SKILL_IDS.cthunWhisper,
        SKILL_IDS.ragnarosJudgement,
        SKILL_IDS.nzothAbyss,
        SKILL_IDS.nzothEssence,
        SKILL_IDS.nzothAwaken,
        SKILL_IDS.yoggWheel,
        SKILL_IDS.magtheridonWake,
        SKILL_IDS.magtheridonAbyssRoar,
        SKILL_IDS.malchezaarAbyssfire,
        SKILL_IDS.malchezaarArrowRain,
        SKILL_IDS.malchezaarBloodhowl,
        SKILL_IDS.kazzakShadow,
        SKILL_IDS.kazzakSoul,
        SKILL_IDS.jaraxxusLightning,
        SKILL_IDS.jaraxxusAsh,
        SKILL_IDS.jaraxxusInferno
    ]);

    function makeSkillId(generalIdSource, skillName, index) {
        return `hs:${generalIdSource}:${skillName || `skill-${index + 1}`}`;
    }

    const skillMeta = {};
    const generalPool = HEARTHSTONE_GENERAL_SOURCE.map((general) => {
        const generalId = `hs:${general.idSource}`;
        const skillIds = general.skills.map((skill, index) => {
            const skillId = makeSkillId(general.idSource, skill.name, index);
            skillMeta[skillId] = {
                name: skill.name || `技能${index + 1}`,
                active: ACTIVE_SKILL_IDS.has(skillId),
                desc: skill.desc || "技能说明待补充。"
            };
            return skillId;
        });
        return {
            id: generalId,
            format: "hearthstone",
            sourceId: general.idSource,
            name: general.name || general.idSource,
            nickname: general.nickname || "",
            kingdom: general.kingdom || "未知",
            hp: Number(general.hp) || 4,
            gender: "unknown",
            skills: skillIds
        };
    });

    const CARD_IDS = {
        healingTouch: "hs_healing_touch",
        linkedHeal: "hs_linked_heal",
        dodge: "hs_dodge",
        evasiveManeuver: "hs_evasive_maneuver",
        eviscerate: "hs_eviscerate",
        iceBarrier: "hs_ice_barrier",
        lunarEclipse: "hs_lunar_eclipse",
        lightningBolt: "hs_lightning_bolt",
        solarEclipse: "hs_solar_eclipse",
        soulfire: "hs_soulfire",
        charge: "hs_charge",
        backstab: "hs_backstab",
        fireball: "hs_fireball",
        frostbolt: "hs_frostbolt",
        shadowCloak: "hs_shadow_cloak",
        mindVision: "hs_mind_vision",
        evilWhispers: "hs_evil_whispers",
        treeOfLife: "hs_tree_of_life",
        bottledLightning: "hs_bottled_lightning",
        duel: "hs_duel",
        recklessCharge: "hs_reckless_charge",
        guldanHand: "hs_guldan_hand",
        corruption: "hs_corruption",
        madDisaster: "hs_mad_disaster",
        counterspell: "hs_counterspell",
        fanOfKnives: "hs_fan_of_knives",
        oddVictory: "hs_odd_victory",
        arcaneIntellect: "hs_arcane_intellect",
        shadowstep: "hs_shadowstep",
        shadowWordDevour: "hs_shadow_word_devour",
        generousGift: "hs_generous_gift",
        thousandTruthsBlade: "hs_thousand_truths_blade",
        valanyr: "hs_valanyr",
        kingsbane: "hs_kingsbane",
        sulfuras: "hs_sulfuras",
        worldTreeTwig: "hs_world_tree_twig",
        rhokdelar: "hs_rhokdelar",
        runeSpear: "hs_rune_spear",
        supercollider: "hs_supercollider",
        susas: "hs_susas",
        silverLance: "hs_silver_lance",
        aluneth: "hs_aluneth",
        warglaivesOfAzzinoth: "hs_warglaives_of_azzinoth",
        unmovableShield: "hs_unmovable_shield",
        towerShield: "hs_tower_shield",
        resurrectionArmor: "hs_resurrection_armor",
        protectiveRobe: "hs_protective_robe",
        blastShield: "hs_blast_shield",
        azzinothShield: "hs_azzinoth_shield",
        frozenGuard: "hs_frozen_guard",
        cloudRoundShield: "hs_cloud_round_shield",
        cthunMask: "hs_cthun_mask",
        cthunHeart: "hs_cthun_heart",
        cthunEye: "hs_cthun_eye",
        cthunTorso: "hs_cthun_torso",
        cthunMouth: "hs_cthun_mouth",
        azsharaTideblade: "hs_azshara_tideblade",
        azsharaTome: "hs_azshara_tome",
        azsharaPearl: "hs_azshara_pearl"
    };

    const cardMeta = {
        [CARD_IDS.healingTouch]: {
            label: "治疗术",
            type: "basic",
            source: "tao",
            targets: 0,
            description: "恢复你 1 点生命，或在一名角色濒死时救活一次。"
        },
        [CARD_IDS.linkedHeal]: {
            label: "联结治疗",
            type: "basic",
            source: "tao",
            targets: 1,
            description: "使一名角色和你一起恢复 1 点生命，或在一名角色濒死时救活一次。"
        },
        [CARD_IDS.dodge]: {
            label: "闪避",
            type: "basic",
            source: "shan",
            targets: 0,
            description: "免疫一次普通伤害。"
        },
        [CARD_IDS.evasiveManeuver]: {
            label: "暂避锋芒",
            type: "basic",
            source: "shan",
            targets: 0,
            description: "免疫一次普通伤害，并在当前角色回合内免疫下一次伤害。"
        },
        [CARD_IDS.eviscerate]: {
            label: "刺骨",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 1 点普通伤害；若你本回合此前已使用过其他牌，则改为造成 1 点强制伤害。"
        },
        [CARD_IDS.iceBarrier]: {
            label: "寒冰护体",
            type: "basic",
            source: "shan",
            targets: 0,
            description: "免疫一次普通伤害，然后冻结伤害来源 1 张手牌。"
        },
        [CARD_IDS.lunarEclipse]: {
            label: "月蚀",
            type: "basic",
            source: "jiu",
            targets: 0,
            description: "你此回合的【杀】伤害 +1，且本回合额外可以使用 1 张【杀】；濒死时可救活自己 1 次。"
        },
        [CARD_IDS.lightningBolt]: {
            label: "闪电箭",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 2 点普通伤害；过载 1。"
        },
        [CARD_IDS.solarEclipse]: {
            label: "日蚀",
            type: "basic",
            source: "jiu",
            targets: 0,
            description: "你此回合的下一张牌视为使用两次；濒死时可救活自己 1 次。"
        },
        [CARD_IDS.soulfire]: {
            label: "灵魂之火",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 2 点普通伤害；目标命中后可弃掉你 1 张牌。"
        },
        [CARD_IDS.charge]: {
            label: "冲锋",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 1 点普通伤害。"
        },
        [CARD_IDS.backstab]: {
            label: "背刺",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 1 点普通伤害；若目标满血，则改为造成 2 点普通伤害。"
        },
        [CARD_IDS.fireball]: {
            label: "火球术",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 1 点普通伤害；对有装备的角色改为造成 2 点普通伤害。"
        },
        [CARD_IDS.frostbolt]: {
            label: "寒冰箭",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 1 点普通伤害，并冻结目标 1 张手牌。"
        },
        [CARD_IDS.shadowCloak]: {
            label: "暗影斗篷",
            type: "basic",
            source: "shan",
            targets: 0,
            description: "免疫一次普通伤害，并在此回合内无法被【杀】类牌指定。"
        },
        [CARD_IDS.mindVision]: {
            label: "心灵视界",
            type: "trick",
            source: "special",
            targets: 1,
            description: "获得一名角色的 1 张牌。",
            flavor: "你刚才做的事情我都看见了。"
        },
        [CARD_IDS.evilWhispers]: {
            label: "邪恶低语",
            type: "trick",
            source: "special",
            targets: 1,
            description: "弃掉一名角色的 1 张牌；若弃掉的是锦囊牌，再弃掉其 1 张牌。",
            flavor: "古神低语之际，万物惊叫之时。"
        },
        [CARD_IDS.treeOfLife]: {
            label: "生命之树",
            type: "trick",
            source: "special",
            targets: 0,
            description: "恢复所有角色的所有生命值。",
            flavor: "这棵虽然不是摇钱树，但是却能救好多人的命。"
        },
        [CARD_IDS.bottledLightning]: {
            label: "瓶装闪电",
            type: "trick",
            source: "special",
            targets: 1,
            delayed: true,
            selfTargetAllowed: true,
            description: "指定自己；或额外弃置 1 张牌后指定一名角色。在其回合开始时判定：黑色则受到 3 点强制伤害，红色则转移到下一名角色。"
        },
        [CARD_IDS.duel]: {
            label: "决斗",
            type: "trick",
            source: "special",
            targets: 1,
            description: "与你指定的一名角色比较手牌中的【杀】数量，计算时你视为多 1 张【杀】；【杀】更少的角色受到 1 点强制伤害，平局则都不受伤。"
        },
        [CARD_IDS.recklessCharge]: {
            label: "横冲直撞",
            type: "trick",
            source: "special",
            targets: 1,
            description: "令一名角色使用 1 张【杀】并由你指定目标；若其不使用，则其受到 1 点强制伤害。"
        },
        [CARD_IDS.guldanHand]: {
            label: "古尔丹之手",
            type: "trick",
            source: "special",
            targets: 1,
            delayed: true,
            description: "在目标回合开始时判定：若结果不为梅花，跳过其摸牌阶段；若结果为梅花，其本回合加入手牌的牌都会被弃置。",
            flavor: "转瞬即逝的寒光闪过，漫天飞舞的血花绽放。"
        },
        [CARD_IDS.corruption]: {
            label: "腐蚀术",
            type: "trick",
            source: "special",
            targets: 1,
            delayed: true,
            description: "在目标回合开始时判定：若结果不为红桃，跳过其出牌阶段；若结果为红桃，其在下个回合开始前无法被治疗。",
            flavor: "心灵的腐蚀来自于最初的一些小偷小摸，而在你意识到它之前...嘭！一切化为乌有！"
        },
        [CARD_IDS.madDisaster]: {
            label: "疯狂之灾祸",
            type: "trick",
            source: "special",
            targets: 0,
            description: "所有其他角色需弃置 1 张【杀】；若其弃置，则视为对自己的下一名角色使用 1 张【冲锋】；若未弃置，则展示其手牌。"
        },
        [CARD_IDS.counterspell]: {
            label: "法术反制",
            type: "trick",
            source: "special",
            targets: 0,
            reactiveOnly: true,
            description: "当一张对你生效的锦囊牌即将结算时，可打出并抵消其对你的效果。",
            flavor: "一个会法术反制的法师和一个不会法术反制的法师之间有什么区别？那个不会的法师被炎爆术炸了一脸。"
        },
        [CARD_IDS.fanOfKnives]: {
            label: "刀扇",
            type: "trick",
            source: "special",
            targets: 0,
            description: "对所有其他角色造成 1 点普通伤害，然后摸 1 张牌。",
            flavor: "转瞬即逝的寒光闪过，漫天飞舞的血花绽放。"
        },
        [CARD_IDS.oddVictory]: {
            label: "除奇制胜",
            type: "trick",
            source: "special",
            targets: 0,
            description: "对所有体力值为奇数的角色造成 1 点强制伤害。"
        },
        [CARD_IDS.arcaneIntellect]: {
            label: "奥术智慧",
            type: "trick",
            source: "wuzhong",
            targets: 0,
            description: "摸 2 张牌。",
            flavor: "使用这张牌能让你变得更聪明。面对现实吧：变聪明些对我们大家来说都是好事。"
        },
        [CARD_IDS.shadowstep]: {
            label: "暗影步",
            type: "trick",
            source: "special",
            targets: 0,
            description: "将你本回合进入弃牌堆的一张牌收回手牌。"
        },
        [CARD_IDS.shadowWordDevour]: {
            label: "暗言术：噬",
            type: "trick",
            source: "special",
            targets: 0,
            description: "所有其他角色需弃置 1 张【杀】，否则受到 1 点强制伤害。"
        },
        [CARD_IDS.generousGift]: {
            label: "慷慨大方",
            type: "trick",
            source: "special",
            targets: 1,
            description: "交给一名角色 1 张手牌，然后你摸 3 张牌。"
        },
        [CARD_IDS.thousandTruthsBlade]: {
            label: "万千箴言剑",
            type: "equip",
            subtype: "weapon",
            range: 5,
            description: "武器，攻击范围 5；仅能作为你本回合打出的第 7 张牌使用。当你的【杀】指定一名角色时，弃掉其所有牌。"
        },
        [CARD_IDS.valanyr]: {
            label: "瓦兰奈尔",
            type: "equip",
            subtype: "weapon",
            range: 3,
            description: "武器，攻击范围 3；进入弃牌堆时，你摸 1 张牌。若你回合结束时此牌仍在弃牌堆，则将其收回手牌并冻结。"
        },
        [CARD_IDS.kingsbane]: {
            label: "弑君",
            type: "equip",
            subtype: "weapon",
            range: 3,
            description: "武器，攻击范围 3；装备时视为凭空使用 1 张【背刺】。此牌进入弃牌堆时，改为置于牌堆顶。",
            flavor: "杀死的每一位君王都令它黯然神伤。"
        },
        [CARD_IDS.sulfuras]: {
            label: "萨弗拉斯",
            type: "equip",
            subtype: "weapon",
            range: 4,
            description: "武器，攻击范围 4；你的【冲锋】都视为【火球术】，且你每回合可额外使用 1 张【杀】。",
            flavor: "炎魔之王的战锤"
        },
        [CARD_IDS.worldTreeTwig]: {
            label: "世界树嫩枝",
            type: "equip",
            subtype: "weapon",
            range: 2,
            description: "武器，攻击范围 2；当你对一名角色造成伤害后，令其恢复 3 点生命。"
        },
        [CARD_IDS.rhokdelar]: {
            label: "伦鲁迪洛尔",
            type: "equip",
            subtype: "weapon",
            range: 3,
            description: "武器，攻击范围 3；装备时，你可以弃掉 3 张不同花色的牌，然后将手牌摸至手牌上限。"
        },
        [CARD_IDS.runeSpear]: {
            label: "符文之矛",
            type: "equip",
            subtype: "weapon",
            range: 2,
            description: "武器，攻击范围 2；当你使用【杀】结算后，摸 2 张牌并立即使用。触发 3 次后，此武器损坏。",
            flavor: "当有人问牛头人铁匠这些符文有什么用时，铁匠憨笑着回答：“什么都能做一点……”"
        },
        [CARD_IDS.supercollider]: {
            label: "超级对撞器",
            type: "equip",
            subtype: "weapon",
            range: 2,
            description: "武器，攻击范围 2；当你对一名角色使用【杀】结算后，令其使用 1 张【杀】并由你指定目标；若其不使用，则其受到 1 点强制伤害。"
        },
        [CARD_IDS.susas]: {
            label: "苏萨斯",
            type: "equip",
            subtype: "weapon",
            range: 1,
            description: "武器，攻击范围 1；你使用【杀】没有次数限制。"
        },
        [CARD_IDS.silverLance]: {
            label: "白银之枪",
            type: "equip",
            subtype: "weapon",
            range: 3,
            description: "武器，攻击范围 3；当你的【杀】被【闪】响应后判定，若判定牌点数大于该【闪】，则此次【闪】无效。"
        },
        [CARD_IDS.aluneth]: {
            label: "艾露尼斯",
            type: "equip",
            subtype: "weapon",
            range: 1,
            description: "武器，攻击范围 1；在你的回合开始时，额外摸 2 张牌。",
            flavor: "不可阻挡的奥术之力"
        },
        [CARD_IDS.warglaivesOfAzzinoth]: {
            label: "埃辛诺斯刃",
            type: "equip",
            subtype: "weapon",
            range: 1,
            description: "武器，攻击范围 X；X 等于你本回合摸牌数。在你的回合，手牌数小于你攻击范围的角色无法使用【闪】。"
        },
        [CARD_IDS.unmovableShield]: {
            label: "无可撼动盾",
            type: "equip",
            subtype: "armor",
            description: "防具；你受到的伤害减半，向下取整。"
        },
        [CARD_IDS.towerShield]: {
            label: "塔盾",
            type: "equip",
            subtype: "armor",
            description: "防具；可免疫 4 点伤害，然后损坏。你无法使用【闪】。",
            flavor: "叠最厚的甲，挨最毒的打！"
        },
        [CARD_IDS.resurrectionArmor]: {
            label: "复活之甲",
            type: "equip",
            subtype: "armor",
            description: "防具；你每次最多受到 1 点伤害。在你回合外的一轮中，你最多受到 3 点伤害。"
        },
        [CARD_IDS.protectiveRobe]: {
            label: "防护长袍",
            type: "equip",
            subtype: "armor",
            description: "防具；其他角色的指向性锦囊牌无法指定你。",
            flavor: "警告：防护长袍仅适用于指向性效果，不能有效抵御刀扇，暗言术噬或其他范围攻击。"
        },
        [CARD_IDS.blastShield]: {
            label: "防爆护盾",
            type: "equip",
            subtype: "armor",
            description: "防具；当你将受到源于卡牌的伤害时，改为视为该牌的使用者对你使用 1 张【冲锋】。在你回合外的一轮中，你可凭空使用 1 次【闪避】。"
        },
        [CARD_IDS.azzinothShield]: {
            label: "埃辛诺斯盾",
            type: "equip",
            subtype: "armor",
            description: "防具；免疫 2 次伤害，然后损坏。"
        },
        [CARD_IDS.frozenGuard]: {
            label: "凝冰护盾",
            type: "equip",
            subtype: "armor",
            description: "防具；免疫红桃、黑桃、梅花花色的【杀】。在你的下回合开始时，失去对红桃【杀】的免疫。"
        },
        [CARD_IDS.cloudRoundShield]: {
            label: "淡云圆盾",
            type: "equip",
            subtype: "armor",
            description: "防具；从你回合结束到你回合开始的一轮中，你可以免疫一次伤害。",
            flavor: "有的家伙用它当盾牌，有的家伙用它当飞盘（主要是狗狗）。"
        },
        [CARD_IDS.cthunMask]: {
            label: "克苏恩面具",
            type: "trick",
            source: "special",
            targets: 0,
            description: "所有其他角色弃置 1 张锦囊牌，否则受到 1 点强制伤害。"
        },
        [CARD_IDS.cthunHeart]: {
            label: "克苏恩之心",
            type: "special",
            source: "special",
            targets: 0,
            description: "被抽取或判定时，立即置入弃牌堆；克苏恩增加 1 点生命上限并恢复 1 点生命。"
        },
        [CARD_IDS.cthunEye]: {
            label: "克苏恩之眼",
            type: "special",
            source: "special",
            targets: 0,
            description: "被抽取或判定时，立即置入弃牌堆；克苏恩获得 3 张可无视距离使用的【冲锋】。"
        },
        [CARD_IDS.cthunTorso]: {
            label: "克苏恩之躯",
            type: "special",
            source: "special",
            targets: 0,
            description: "被抽取或判定时，立即置入弃牌堆；克苏恩恢复 2 点生命。"
        },
        [CARD_IDS.cthunMouth]: {
            label: "克苏恩之口",
            type: "special",
            source: "special",
            targets: 0,
            description: "被抽取或判定时，立即置入弃牌堆；克苏恩摸 3 张牌。"
        },
        [CARD_IDS.azsharaTideblade]: {
            label: "沉落宝藏·潮刃",
            type: "basic",
            source: "sha",
            targets: 1,
            description: "造成 2 点普通伤害。"
        },
        [CARD_IDS.azsharaTome]: {
            label: "沉落宝藏·古卷",
            type: "trick",
            source: "wuzhong",
            targets: 0,
            description: "摸 3 张牌。"
        },
        [CARD_IDS.azsharaPearl]: {
            label: "沉落宝藏·珍珠",
            type: "trick",
            source: "tao",
            targets: 0,
            description: "恢复 2 点生命并摸 1 张牌。"
        }
    };

    const deckPlan = [
        { name: CARD_IDS.healingTouch, count: 9, suits: ["heart", "diamond"] },
        { name: CARD_IDS.linkedHeal, count: 3, suits: ["heart", "diamond"] },
        { name: CARD_IDS.dodge, count: 8, suits: ["heart", "diamond", "spade", "club"] },
        { name: CARD_IDS.evasiveManeuver, count: 6, suits: ["heart", "diamond", "spade", "club"] },
        { name: CARD_IDS.eviscerate, count: 4, suits: ["spade", "club", "heart", "diamond"] },
        { name: CARD_IDS.iceBarrier, count: 4, suits: ["heart", "diamond", "spade", "club"] },
        { name: CARD_IDS.lunarEclipse, count: 3, suits: ["heart", "diamond", "club"] },
        { name: CARD_IDS.lightningBolt, count: 5, suits: ["spade", "club", "diamond", "heart"] },
        { name: CARD_IDS.solarEclipse, count: 3, suits: ["heart", "diamond", "club"] },
        { name: CARD_IDS.soulfire, count: 6, suits: ["spade", "club", "heart", "diamond"] },
        { name: CARD_IDS.charge, count: 10, suits: ["spade", "club", "heart", "diamond"] },
        { name: CARD_IDS.backstab, count: 6, suits: ["spade", "club", "heart", "diamond"] },
        { name: CARD_IDS.fireball, count: 6, suits: ["heart", "diamond", "club", "spade"] },
        { name: CARD_IDS.frostbolt, count: 6, suits: ["spade", "club", "diamond", "heart"] },
        { name: CARD_IDS.shadowCloak, count: 6, suits: ["spade", "club", "heart", "diamond"] },
        { name: CARD_IDS.mindVision, count: 6, suits: ["spade", "club", "heart", "diamond"] },
        { name: CARD_IDS.evilWhispers, count: 4, suits: ["spade", "club", "diamond", "heart"] },
        { name: CARD_IDS.treeOfLife, count: 2, suits: ["heart", "diamond"] },
        { name: CARD_IDS.bottledLightning, count: 1, suits: ["spade"] },
        { name: CARD_IDS.duel, count: 3, suits: ["spade", "club", "diamond"] },
        { name: CARD_IDS.recklessCharge, count: 3, suits: ["club", "diamond", "heart"] },
        { name: CARD_IDS.guldanHand, count: 3, suits: ["spade", "club", "diamond"] },
        { name: CARD_IDS.corruption, count: 3, suits: ["heart", "diamond", "club"] }
        ,{ name: CARD_IDS.madDisaster, count: 1, suits: ["spade"] }
        ,{ name: CARD_IDS.counterspell, count: 5, suits: ["spade", "club", "diamond", "heart"] }
        ,{ name: CARD_IDS.fanOfKnives, count: 2, suits: ["club", "spade"] }
        ,{ name: CARD_IDS.oddVictory, count: 2, suits: ["spade", "diamond"] }
        ,{ name: CARD_IDS.arcaneIntellect, count: 2, suits: ["heart", "diamond"] }
        ,{ name: CARD_IDS.shadowstep, count: 2, suits: ["club", "spade"] }
        ,{ name: CARD_IDS.shadowWordDevour, count: 3, suits: ["spade", "club", "diamond"] }
        ,{ name: CARD_IDS.generousGift, count: 2, suits: ["heart", "diamond"] }
        ,{ name: CARD_IDS.thousandTruthsBlade, count: 1, suits: ["heart"], numbers: [5] }
        ,{ name: CARD_IDS.valanyr, count: 1, suits: ["spade"], numbers: [5] }
        ,{ name: CARD_IDS.kingsbane, count: 1, suits: ["diamond"], numbers: [1] }
        ,{ name: CARD_IDS.sulfuras, count: 1, suits: ["spade"], numbers: [2] }
        ,{ name: CARD_IDS.worldTreeTwig, count: 1, suits: ["diamond"], numbers: [1] }
        ,{ name: CARD_IDS.rhokdelar, count: 1, suits: ["diamond"], numbers: [7] }
        ,{ name: CARD_IDS.runeSpear, count: 1, suits: ["spade"], numbers: [2] }
        ,{ name: CARD_IDS.supercollider, count: 1, suits: ["spade"], numbers: [12] }
        ,{ name: CARD_IDS.susas, count: 1, suits: ["club"], numbers: [1] }
        ,{ name: CARD_IDS.silverLance, count: 1, suits: ["spade"], numbers: [1] }
        ,{ name: CARD_IDS.aluneth, count: 1, suits: ["diamond"], numbers: [5] }
        ,{ name: CARD_IDS.warglaivesOfAzzinoth, count: 1, suits: ["club"], numbers: [5] }
        ,{ name: CARD_IDS.unmovableShield, count: 1, suits: ["spade"], numbers: [6] }
        ,{ name: CARD_IDS.towerShield, count: 1, suits: ["club"], numbers: [2] }
        ,{ name: CARD_IDS.resurrectionArmor, count: 1, suits: ["spade"], numbers: [5] }
        ,{ name: CARD_IDS.protectiveRobe, count: 1, suits: ["spade"], numbers: [2] }
        ,{ name: CARD_IDS.blastShield, count: 1, suits: ["club"], numbers: [2] }
        ,{ name: CARD_IDS.azzinothShield, count: 1, suits: ["club"], numbers: [1] }
        ,{ name: CARD_IDS.frozenGuard, count: 1, suits: ["spade"], numbers: [6] }
        ,{ name: CARD_IDS.cloudRoundShield, count: 1, suits: ["club"], numbers: [6] }
        ,{ name: CARD_IDS.cthunMask, count: 3, suits: ["spade", "club", "diamond"] }
    ];

    window.SGS_HEARTHSTONE = {
        generalPool,
        skillMeta,
        skillIds: SKILL_IDS,
        cardMeta,
        deckPlan,
        kingdoms: {
            中立: "#d8c49b",
            天灾: "#87b7ff",
            联盟: "#75d4e8",
            古神: "#b186ff",
            部落: "#ff946d",
            军团: "#99d86f"
        },
        importWarnings: []
    };
})();
