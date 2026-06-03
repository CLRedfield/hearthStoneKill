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
