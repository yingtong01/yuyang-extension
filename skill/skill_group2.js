(function(){

    // ==================================
    // 获取无名杀运行环境
    // ==================================

    const env=window.yunyangExtension;

    const lib=env.lib;
    const game=env.game;
    const ui=env.ui;
    const get=env.get;
    const ai=env.ai;
    const _status=env._status;


    // ==================================
    // 第二组武将技能
    // ==================================

    //袁毅仁技能组
    lib.translate.yun_dangshi="挡什";
    lib.translate.yun_dangshi_info="锁定技，当你使用牌指定多目标角色后，被指定的角色重铸装备区里所有牌；当你被其他角色指定为唯一目标后，你重铸装备区所有牌。";

    lib.skill.yun_dangshi={
        forced:true,
        locked:true,
        trigger:{
            global:"useCardToPlayered",
        },

        filter(event,player){
            // 情况1：自己使用牌指定多个目标
            if(event.player==player){
                return event.targets.length>1;
            }
            // 情况2：自己成为其他角色使用牌的唯一目标
            if(event.player!=player){
                return (
                    event.targets.length==1 &&
                    event.targets[0]==player
                );
            }
            return false;
        },

        async content(event,trigger,player){
            var targets=[];
            // 自己使用多目标牌：所有目标重铸装备
            if(trigger.player==player){
                targets=trigger.targets;
            }
            // 自己成为唯一目标：自己重铸装备
            else{
                targets=[player];
            }
            // 防止重复角色
            targets=targets.unique();
            player.logSkill("yun_dangshi",targets);
            // 依次重铸装备
            for(var target of targets){
                var cards=target.getCards("e");
                if(cards.length){
                    target.logSkill("yun_dangshi");
                    await target.recast(cards);
                }
            }
        },
    };

    lib.translate.yun_yijian='毅坚';
    lib.translate.yun_yijian_info='当你受到伤害后，你可以进行一次判定，若为红色，你使用的下一张牌指定目标数+X，若为黑色，当前回合角色手牌上限-X(X为你已损失的体力值)';

    lib.skill.yun_yijian = {
        trigger: {
            player: "damageAfter",
        },
        direct: true,

        async cost(event, trigger, player) {
            const result = await player.chooseBool(
                "是否发动【毅坚】进行判定？"
            )
            .set("ai", () => true)
            .forResult();
            event.cost_data = result;
        },

        async content(event, trigger, player) {
            let choose = await player.chooseBool(
                "是否发动【毅坚】进行判定？"
            )
            .set("ai", () => true)
            .forResult();

            if (!choose.bool) {
                return;
            }

            let judgeEvent = player.judge();
            let result = await judgeEvent.forResult();

            let X = player.maxHp - player.hp;

            if (X <= 0) {
                return;
            }

            if (result.color == "red") {
                player.storage.yun_yijian_add = X;

                player.addTempSkill("yun_yijian_add");

                player.popup("目标+" + X);
            }
            else {
                let current = _status.currentPhase;

                if (current && current.isIn()) {
                    let X = player.maxHp - player.hp;

                    if (X > 0) {
                        current.storage.yun_yijian_limit = X;

                        current.addTempSkill(
                            "yun_yijian_limit",
                            "phaseAfter"
                        );

                        player.logSkill("yun_yijian", current);
                    }
                }
            }
        },

        group: ["yun_yijian_add"],
        "_priority": 0,
    };

    // 子技能：红色判定后，增加使用牌的目标数量
    lib.skill.yun_yijian_add = {
        charlotte: true,

        mod: {
            selectTarget(card, player, range) {
                // 没有记录，不修改
                if (!player.storage.yun_yijian_add) {
                    return;
                }

                // 无限目标牌不修改，例如万箭、南蛮
                if (range[1] == -1) {
                    return;
                }

                // 增加目标数量
                range[1] += player.storage.yun_yijian_add;
            },
        },

        trigger: {
            player: "useCardAfter",
        },

        forced: true,
        popup: false,

        async content(event, trigger, player) {
            // 删除记录
            delete player.storage.yun_yijian_add;

            // 删除技能
            player.removeSkill("yun_yijian_add");
        },

        sub: true,
        sourceSkill: "yun_yijian",
    };

    // 独立辅助技能：黑色判定后，减少当前回合角色的手牌上限
    lib.skill.yun_yijian_limit = {
        charlotte: true,

        mod: {
            maxHandcard(player, num) {
                return Math.max(
                    0,
                    num - player.storage.yun_yijian_limit
                );
            },
        },

        onremove(player) {
            delete player.storage.yun_yijian_limit;
        },
    };


    //胡晶晶技能组
    lib.translate.yun_shichun = "嗜醇";
    lib.translate.yun_shichun_info = "当你使用【酒】后，你可以摸一张牌；当其他角色使用【酒】后，若此牌进入弃牌堆，你可以获得之。";

    // 主技能
    lib.skill.yun_shichun = {
        audio: 2,

        group: [
            "yun_shichun_self",
            "yun_shichun_other",
        ],
    };

    // 子技能：自己使用酒后摸牌
    lib.skill.yun_shichun_self = {
        trigger: {
            player: "useCard",
        },

        filter(event, player) {
            return event.card.name == "jiu";
        },

        async content(event, trigger, player) {
            await player.draw();
        },

        sub: true,
        sourceSkill: "yun_shichun",
    };

    // 子技能：其他角色使用酒后获得
    lib.skill.yun_shichun_other = {
        trigger: {
            global: "useCardAfter",
        },

        filter(event, player) {
            // 排除自己使用酒的情况
            if (event.player == player) {
                return false;
            }

            // 必须是酒，且至少有一张牌仍在弃牌堆
            return event.card.name == "jiu" && event.cards.someInD();
        },

        async content(event, trigger, player) {
            const result = await player.chooseBool(
                "是否发动【嗜醇】获得【酒】？"
            ).forResult();

            if (result.bool) {
                await player.gain(
                    trigger.cards.filterInD(),
                    "gain2"
                );
            }
        },

        sub: true,
        sourceSkill: "yun_shichun",
    };

    lib.translate.yun_cuanjian = "攒艰";
    lib.translate.yun_cuanjian_info = "当你使用的【杀】被【闪】响应后，你可以弃置一张红色牌，然后对该角色造成一点伤害。";

    // 技能主体
    lib.skill.yun_cuanjian = {
        audio: 2,

        trigger: {
            player: "shaMiss",
        },

        filter(event, player) {
            // 必须有存活的目标角色
            if (!event.target || !event.target.isIn()) {
                return false;
            }

            // 必须有红色牌可以弃置
            return player.countCards("he", card => {
                return get.color(card) == "red";
            }) > 0;
        },

        async content(event, trigger, player) {
            const target = trigger.target;

            const result = await player.chooseToDiscard(
                "he",
                "是否弃置一张红色牌发动【攒艰】？",
                card => get.color(card) == "red"
            )
            .set("ai", card => {
                return 6 - get.value(card);
            })
            .forResult();

            if (!result.bool) {
                return;
            }

            player.logSkill("yun_cuanjian", target);

            await target.damage();
        },

        "_priority": 0,
    };

    //刘彧聪技能组

    lib.translate.yun_miaobi='妙笔';
    lib.translate.yun_miaobi_info='出牌阶段，当你使用一张非延时类锦囊牌结算结束后，你可以将该锦囊牌置于一位目标角色的武将牌上，称为‘笔’。武将牌上有‘笔’的角色的准备阶段，该角色选择一项：1.交给你一张锦囊牌；2.你对其依次使用所有‘笔’。然后移除所有‘笔’';

    lib.skill.yun_miaobi = {
        mark: true,
        marktext: "笔",

        intro: {
            content(storage, player) {
                if (!storage || storage.length == 0) {
                    return "暂无【笔】";
                }

                return "【笔】：" + storage.map(card => {
                    return get.translation(card);
                }).join("、");
            },
        },

        group: [
            "yun_miaobi_record",
            "yun_miaobi_prepare",
        ],
    };

    // 子技能：记录锦囊牌为【笔】
    lib.skill.yun_miaobi_record = {
        trigger: {
            player: "useCardAfter",
        },

        filter(event, player) {
            // 必须是自己的出牌阶段
            if (_status.currentPhase != player) {
                return false;
            }

            // 必须是普通锦囊牌，排除延时锦囊
            if (get.type(event.card) != "trick") {
                return false;
            }

            if (get.info(event.card).subtype == "delay") {
                return false;
            }

            // 必须有实体牌和目标
            if (!event.cards || !event.cards.length) {
                return false;
            }

            if (!event.targets || event.targets.length == 0) {
                return false;
            }

            return true;
        },

        async content(event, trigger, player) {
            // 选择一名本次牌的目标角色
            const result = await player.chooseTarget(
                "选择一名角色，将此牌作为【笔】",
                (card, player, target) => {
                    const trigger = _status.event.getTrigger();
                    return trigger.targets.includes(target);
                }
            )
            .set("ai", target => {
                return get.attitude(_status.event.player, target);
            })
            .forResult();

            if (!result.bool) {
                return;
            }

            const target = result.targets[0];

            player.logSkill("yun_miaobi", target);

            // 初始化目标角色的【笔】记录
            if (!target.storage.yun_miaobi) {
                target.storage.yun_miaobi = [];
            }

            // 将本次使用的实体牌置入目标角色的扩展区
            await target.addToExpansion(
                trigger.cards,
                "giveAuto"
            )
            .set("gaintag", "yun_miaobi");

            // 更新记录并显示标记
            target.storage.yun_miaobi = target.getExpansions("yun_miaobi");
            target.markSkill("yun_miaobi");
        },

        sub: true,
        sourceSkill: "yun_miaobi",
    };

    // 子技能：准备阶段处理【笔】
    lib.skill.yun_miaobi_prepare = {
        trigger: {
            global: "phaseZhunbeiBegin",
        },

        forced: true,

        filter(event, player) {
            const target = event.player;
            return target.getExpansions("yun_miaobi").length > 0;
        },

        async content(event, trigger, player) {
            const target = trigger.player;

            // 查找拥有【妙笔】的角色
            const owner = game.findPlayer(current => {
                return current.hasSkill("yun_miaobi");
            });

            if (!owner) {
                return;
            }

            // 检查目标角色是否有锦囊牌
            const tricks = target.getCards("h", card => {
                return get.type(card) == "trick";
            });

            // 没有锦囊牌时，强制使用所有【笔】
            if (tricks.length == 0) {
                let pens = target.getExpansions("yun_miaobi");

                if (!pens.length) {
                    return;
                }

                // 复制列表，避免结算过程中列表变化影响遍历
                pens = pens.slice();

                for (let card of pens) {
                    await owner.useCard(card, target);
                }

                // 使用完成后，清除剩余【笔】
                const remain = target.getExpansions("yun_miaobi").slice();

                if (remain.length) {
                    game.cardsDiscard(remain);
                }

                target.unmarkSkill("yun_miaobi");
                return;
            }

            // 有锦囊牌时，选择处理方式
            const result = await target.chooseControl(
                "交给" + get.translation(owner) + "一张锦囊牌",
                "令" + get.translation(owner) + "使用所有【笔】"
            )
            .set("prompt", "请选择【妙笔】效果")
            .forResult();

            if (result.index == 0) {
                // 交给【妙笔】拥有者一张锦囊牌
                const cardResult = await target.chooseCard(
                    "h",
                    true,
                    "选择一张锦囊牌"
                )
                .set("filterCard", card => get.type(card) == "trick")
                .forResult();

                await owner.gain(
                    cardResult.cards,
                    target,
                    "giveAuto"
                );
            }
            else {
                // 令拥有者使用所有【笔】
                let pens = target.getExpansions("yun_miaobi");

                if (!pens.length) {
                    return;
                }

                pens = pens.slice();

                for (let card of pens) {
                    // 如果该牌已经离开扩展区，则跳过
                    if (!target.getExpansions("yun_miaobi").includes(card)) {
                        continue;
                    }

                    // 无目标牌直接使用，有目标牌指定目标角色
                    if (get.info(card).selectTarget == -1) {
                        await owner.useCard(card);
                    }
                    else {
                        await owner.useCard(card, target);
                    }
                }

                // 使用完成后，清除剩余【笔】
                const remain = target.getExpansions("yun_miaobi").slice();

                if (remain.length) {
                    game.cardsDiscard(remain);
                }

                target.unmarkSkill("yun_miaobi");
            }

            // 最终清除标记和记录
            target.unmarkSkill("yun_miaobi");
            delete target.storage.yun_miaobi;
        },

        sub: true,
        sourceSkill: "yun_miaobi",
    };

    lib.translate.yun_huixin='慧心';
    lib.translate.yun_huixin_info='当你于回合内使用锦囊牌后，你本回合内使用牌无距离限制。当你于回合外使用锦囊牌后，你可以摸一张牌';

    lib.skill.yun_huixin={
        group:[
            "yun_huixin_trigger",
            "yun_huixin_draw",
        ],

        subSkill:{
            trigger:{
                trigger:{
                    player:"useCard",
                },
                forced:true,
                popup:false,

                filter(event,player){
                    //锦囊牌
                    if(get.type2(event.card)!="trick"){
                        return false;
                    }
                    //自己的回合
                    if(_status.currentPhase!=player){
                        return false;
                    }
                    return true;
                },

                async content(event,trigger,player){
                    player.addTempSkill(
                        "yun_huixin_range",
                        "phaseAfter"
                    );
                },
            },
            range:{
                mod:{
                    targetInRange(card,player,target){
                        return true;
                    },
                },
            },
            draw:{
                trigger:{
                    player:"useCard",
                },
                direct:true,
                filter(event,player){
                    //必须是锦囊牌
                    if(get.type2(event.card)!="trick"){
                        return false;
                    }
                    //必须是回合外使用
                    if(_status.currentPhase==player){
                        return false;
                    }
                    return true;
                },

                async content(event,trigger,player){
                    let result=await player.chooseBool(
                        "是否发动【慧心】摸一张牌？"
                    )
                    .forResult();

                    if(result.bool){
                        player.logSkill(
                            "yun_huixin"
                        );
                        player.draw();
                    }
                },
            },
        }
    };

    //王鹤立技能组

    lib.translate.yun_bilian='避练';
    lib.translate.yun_bilian_info='每回合限一次，当你成为黑色牌目标时，你可以弃置一张手牌，然后取消你为此牌目标';

    lib.skill.yun_bilian={
        group:[
            "yun_bilian_use",
            "yun_bilian_clear",
        ],

        subSkill:{
            use:{
                trigger:{
                    target:"useCardToTarget",
                },
                direct:true,
                filter(event,player){
                    if(!event.targets.includes(player)){
                        return false;
                    }
                    if(get.color(event.card)!="black"){
                        return false;
                    }
                    if(player.countCards("h")==0){
                        return false;
                    }
                    if(player.storage.yun_bilian_used){
                        return false;
                    }
                    return true;
                },
                async content(event,trigger,player){
                    let choose=await player.chooseBool(
                        "是否发动【避练】，弃置一张手牌取消此牌目标？"
                    )
                    .forResult();
                    if(!choose.bool){
                        return;
                    }
                    let discard=await player.chooseToDiscard(
                        "h",
                        1,
                        true,
                        "弃置一张手牌发动【避练】"
                    )
                    .forResult();
                    if(!discard.bool){
                        return;
                    }
                    player.storage.yun_bilian_used=true;
                    player.logSkill(
                        "yun_bilian"
                    );
                    trigger.getParent()
                    .excluded.add(player);
                },
            },

            clear:{
                trigger:{
                    global:"phaseBegin",
                },
                forced:true,
                popup:false,

                content(event,trigger,player){
                    delete player.storage.yun_bilian_used;
                },
            },
        },
    };

    lib.translate.yun_tongju='通举';
    lib.translate.yun_tongju_info='当你受到伤害后，你可以与一名其他角色同时展示所有手牌，比较你们手牌中相同花色的数目，若少于三种，你摸一张牌；若不少于三种，你对其造成一点伤害，然后其可以对攻击范围内一名角色发动此技能';

    lib.skill.yun_tongju={
        trigger:{
            player:"damageEnd",
        },
        direct:true,
        async content(event,trigger,player){
            //记录本次通举链已经参与过的角色
            let list=[
                player
            ];
            await lib.skill.yun_tongju.compareTongju(
                player,
                list
            );
        },

        //========================
        // 核心比较函数
        // player:
        // 当前发动通举的角色
        //
        // list:
        // 本次链已经参与过的角色
        //========================

        async compareTongju(player,list){
            let result=
            await player.chooseTarget(
                "选择一名角色比较手牌花色",
                function(card,player,target){
                    let list=
                    _status.event.tongjuList;
                    return target!=player
                    &&
                    !list.includes(target);
                }
            )
            .set(
                "tongjuList",
                list
            )
            .forResult();
            if(!result.bool){
                return;
            }
            let target=result.targets[0];

            //加入链记录
            list.push(target);
            player.logSkill(
                "yun_tongju",
                target
            );

            //计算共同花色数量
            let same=
            lib.skill.yun_tongju.getSameSuit(
                player,
                target
            );

            //少于三种
            if(same<3){
                await player.draw();
                return;
            }

            //不少于三种
            await target.damage(player);

            //继续传递
            await lib.skill.yun_tongju.nextTongju(
                target,
                list
            );
        },
        //========================
        // 计算双方共同花色
        //========================
        getSameSuit(player,target){
            let suits1=[];
            let suits2=[];
            for(let card of player.getCards("h")){
                let suit=get.suit(card);
                if(!suits1.includes(suit)){
                    suits1.push(suit);
                }
            }
            for(let card of target.getCards("h")){
                let suit=get.suit(card);
                if(!suits2.includes(suit)){
                    suits2.push(suit);
                }
            }
            let num=0;
            for(let suit of suits1){
                if(suits2.includes(suit)){
                    num++;
                }
            }
            return num;
        },

        //========================
        // 下一轮传递
        //========================

        async nextTongju(player,list){
            let can=
            game.hasPlayer(function(target){
                return target!=player
                &&
                player.inRange(target)
                &&
                !list.includes(target);
            });
            if(!can){
                return;
            }

            let choose=
            await player.chooseBool(
                "是否继续发动【通举】？"
            )
            .forResult();
            if(!choose.bool){
                return;
            }

            await lib.skill.yun_tongju.compareTongju(
                player,
                list
            );
        },
    };

    //董艺萌技能组

    lib.translate.yun_wenjing='温静';
    lib.translate.yun_wenjing_info='锁定技，攻击范围内不含有你的其他角色不能对你使用牌';

    lib.skill.yun_wenjing={
        mod:{
            targetEnabled(card,player,target){
                //目标不是自己技能拥有者
                if(!target.hasSkill("yun_wenjing")){
                    return;
                }
                //自己不能成为自己的目标
                if(player==target){
                    return;
                }
                //攻击范围内包含目标，可以正常使用
                if(player.inRange(target)){
                    return;
                }
                //攻击范围内不包含目标，禁止指定
                return false;
            },
        },
    };

    lib.translate.yun_huizhong='慧中';
    lib.translate.yun_huizhong_info='当你于回合外不因此技能失去一张手牌后，你可以进行一次判定，若为基本牌，你获得之，若为装备牌，你使用之，若为锦囊牌，你可以用一张牌替换之';

    lib.skill.yun_huizhong={
        trigger:{
            global:"loseAfter",
        },
        direct:true,
        filter(event,player){
            //只检测自己失去的牌
            if(event.player!=player){
                return false;
            }
            //自己的回合不触发
            if(_status.currentPhase==player){
                return false;
            }
            //没有失去手牌
            if(!event.hs || event.hs.length==0){
                return false;
            }
            //技能自己造成的不触发
            if(player.storage.yun_huizhong == true){
                return false;
            }
            return true;
        },

        async content(event,trigger,player){
            //失去的手牌数量
            let cards=trigger.hs.slice();
            //逐张处理
            for(let card of cards){
                let choose=
                await player.chooseBool(
                    "是否发动【慧中】？"
                )
                .forResult();
                if(!choose.bool){
                    continue;
                }
                //================
                //判定
                //================
                let result=
                await player.judge()
                .forResult();
                let judgeCard=result.card;
                if(!judgeCard){
                    continue;
                }
                let type=get.type(judgeCard);
                //基本牌
                if(type=="basic"){
                    await player.gain(
                        judgeCard,
                        "gain2"
                    );
                    continue;
                }
                //装备牌
                if(type=="equip"){
                    await player.chooseUseTarget(
                        judgeCard,
                        true
                    );
                    continue;
                }
                //锦囊牌
                if(type=="trick"){
                    player.storage.yun_huizhong=true;
                    try{
                        let discard=
                        await player.chooseToDiscard(
                            "he",
                            true,
                            "弃置一张牌获得判定牌"
                        )
                        .forResult();
                        if(discard.bool){
                            await player.gain(
                                judgeCard,
                                "gain2"
                            );
                        }
                    }
                    finally{
                        delete player.storage.yun_huizhong;
                    }
                }
            }
        },
    };

    lib.translate.yun_miaohan='妙涵';
    lib.translate.yun_miaohan_info='限定技，当你处于濒死状态时，你可以弃置所有手牌，然后回复一点体力';

    lib.skill.yun_miaohan={
        audio:2,
        enable:"chooseToUse",
        limited:true,
        skillAnimation:true,
        animationColor:"water",

        filter(event,player){
            if(event.type!="dying"){
                return false;
            }
            if(event.dying!=player){
                return false;
            }
            if(player.countCards("h")==0){
                return false;
            }
            return true;
        },

        async content(event,trigger,player){
            //发动限定技
            player.awakenSkill(
                event.name
            );
            //弃置所有手牌
            await player.discard(
                player.getCards("h")
            );
            //回复一点体力
            await player.recover();
        },
        mark:true,
        marktext:"限",
        intro:{
            content:"limited",
        },
    };

    //郑纬峙技能组

    lib.translate.yun_daizheng='怠政';
    lib.translate.yun_daizheng_info='当其他角色的黑桃牌因弃置或判定进入弃牌堆时，你可以将其置于武将牌上。一名其他角色的回合开始前，你可以移除武将牌上一张牌，令其交给你一张牌，然后本回合你移出游戏';

    lib.skill.yun_daizheng={
        mark:true,
        intro:{
            content(storage,player){
                let cards=
                    player.getExpansions("yun_daizheng");
                if(!cards || cards.length==0){
                    return "暂无【怠政牌】";
                }
                return "【怠政牌】："+
                    cards.map(function(card){
                        return get.translation(card);
                    }).join("、");
            },
        },
        group: [
            "yun_daizheng_discard",
            "yun_daizheng_judge",
            "yun_daizheng_use",
        ],

        subSkill:{
            //========================
            // 弃置黑桃牌
            //========================
            discard:{
                trigger:{
                    global:"loseAfter",
                },
                direct:true,
                filter(event,player){
                    //必须是弃置进入弃牌堆
                    if(event.type!="discard"){
                        return false;
                    }
                    if(event.getlx===false){
                        return false;
                    }
                    let cards=event.cards.slice(0);
                    //排除自己失去的牌
                    let evt=event.getl(player);
                    if(evt && evt.cards){
                        cards.removeArray(evt.cards);
                    }
                    return cards.some(card=>{
                        return (
                            card.original!="j"
                            &&
                            get.suit(card,event.player)=="spade"
                            &&
                            get.position(card,true)=="d"
                        );
                    });
                },

                async content(event,trigger,player){
                    let cards=trigger.cards.slice(0);
                    let evt=trigger.getl(player);
                    if(evt && evt.cards){
                        cards.removeArray(evt.cards);
                    }

                    cards=cards.filter(card=>{
                        return (
                            card.original!="j"
                            &&
                            get.suit(card,trigger.player)=="spade"
                            &&
                            get.position(card,true)=="d"
                        );
                    });

                    if(!cards.length){
                        return;
                    }
                    let result=
                    await player.chooseButton(
                        [
                            "【怠政】：选择要置于武将牌上的牌",
                            cards
                        ],
                        [1,cards.length]
                    )
                    .set("ai",button=>{

                        return get.value(
                            button.link,
                            _status.event.player,
                            "raw"
                        );

                    })
                    .forResult();
                    if(!result.bool){
                        return;
                    }
                    player.logSkill(
                        "yun_daizheng"
                    );
                    await player.addToExpansion(
                        result.links,
                        "giveAuto"
                    )
                    .set(
                        "gaintag",
                        "yun_daizheng"
                    );
                    player.markSkill(
                        "yun_daizheng"
                    );
                },
                sub:true,
                sourceSkill:"yun_daizheng",
            },

            //========================
            // 判定牌进入弃牌堆
            //========================

            judge:{
                trigger:{
                    global:"cardsDiscardAfter",
                },
                direct:true,
                filter(event,player){
                    let evt=
                    event.getParent().relatedEvent;
                    //不是判定造成的
                    if(!evt || evt.name!="judge"){
                        return false;
                    }
                    //自己判定不触发
                    if(evt.player==player){
                        return false;
                    }
                    if(!event.cards || !event.cards.length){
                        return false;
                    }
                    let card=event.cards[0];
                    if(get.position(card,true)!="d"){
                        return false;
                    }
                    return get.suit(card)=="spade";
                },
                async content(event,trigger,player){
                    let cards=
                    trigger.cards.filter(card=>{
                        return (
                            get.position(card,true)=="d"
                            &&
                            get.suit(card)=="spade"
                        );
                    });
                    if(!cards.length){
                        return;
                    }
                    let result=
                    await player.chooseButton(
                        [
                            "【怠政】：选择要置于武将牌上的牌",
                            cards
                        ],
                        [1,cards.length]
                    )
                    .set("ai",button=>{
                        return get.value(
                            button.link,
                            _status.event.player,
                            "raw"
                        );

                    })
                    .forResult();
                    if(!result.bool){
                        return;
                    }
                    player.logSkill(
                        "yun_daizheng"
                    );
                    await player.addToExpansion(
                        result.links,
                        "giveAuto"
                    )
                    .set(
                        "gaintag",
                        "yun_daizheng"
                    );
                    player.markSkill(
                        "yun_daizheng"
                    );
                },
                sub:true,
                sourceSkill:"yun_daizheng",
            },

            use:{
                trigger:{
                    global: "phaseBefore",
                },
                direct:true,
                filter(event,player){
                    //自己的回合不触发
                    if(event.player==player){
                        return false;
                    }
                    //没有怠政牌不能发动
                    if(
                        player.getExpansions("yun_daizheng").length==0
                    ){
                        return false;
                    }
                    return true;
                },
                async content(event,trigger,player){
                    let target=trigger.player;
                    //询问是否发动
                    let choose=
                    await player.chooseBool(
                        "是否发动【怠政】，令"+
                        get.translation(target)+
                        "交给你一张牌？"
                    )
                    .set("ai",function(){
                        return true;

                    })
                    .forResult();
                    if(!choose.bool){
                        return;
                    }
                    player.logSkill(
                        "yun_daizheng",
                        target
                    );
                    //读取怠政牌
                    let cards=
                    player.getExpansions(
                        "yun_daizheng"
                    );
                    if(!cards.length){
                        return;
                    }
                    //选择移除哪张怠政牌
                    let result=
                    await player.chooseButton(
                        [
                            "移除一张【怠政牌】",
                            cards
                        ],
                        true
                    )
                    .forResult();
                    if(!result.bool){
                        return;
                    }
                    let remove=result.links[0];
                    //移除怠政牌
                    await player.loseToDiscardpile(
                        remove
                    );
                    player.markSkill(
                        "yun_daizheng"
                    );
                    //目标选择一张牌交给你
                    let give=
                    await target.chooseCard(
                        "he",
                        true,
                        "选择一张牌交给"+
                        get.translation(player)
                    )
                    .set("ai",function(card){
                        return -get.value(card);
                    })
                    .forResult();
                    if(give.bool){
                        await player.gain(
                            give.cards,
                            target,
                            "giveAuto"
                        );
                        player.storage.yun_daizheng_target=
                            target;
                        //记录自己离场
                        player.storage.yun_daizheng_out=true;
                        //真正移出游戏
                        console.log("准备移出",target);
                        player.out();
                        console.log("准备移出",target);
                    }
                },
                sub:true,
                sourceSkill:"yun_daizheng",
            },
        },
    };

    lib.skill.yun_daizheng_return = {
        // 监听全场角色的回合结束，不依赖郑纬峙本人是否在场
        trigger: {
            global: "phaseAfter",
        },

        // 强制触发，不弹出发动询问
        forced: true,

        // 不显示额外的技能发动提示
        popup: false,

        // 全局辅助技能，不作为普通可获得技能使用
        charlotte: true,

        filter: function (event, player) {
            // 获取所有可能处于游戏中的角色，包括移出游戏的角色
            var players = game.players.concat(
                game.dead || [],
                game.outplayers || []
            );

            // 只要存在一个因【怠政】移出游戏、
            // 且记录的目标正好是当前回合角色的角色，就触发
            return players.some(function (current) {
                return current &&
                    current.storage &&
                    current.storage.yun_daizheng_out &&
                    current.storage.yun_daizheng_target == event.player;
            });
        },

        content: function() {
            // 获取所有可能需要检查的角色
            var players = game.players.concat(
                game.dead || [],
                game.outplayers || []
            );

            // 找到需要返回游戏的郑纬峙
            var target = players.find(function(current) {
                return current &&
                    current.storage &&
                    current.storage.yun_daizheng_out &&
                    current.storage.yun_daizheng_target == trigger.player;
            });

            if (target) {

                // 清除【怠政】状态
                delete target.storage.yun_daizheng_out;
                delete target.storage.yun_daizheng_target;

                // 让郑纬峙返回游戏
                target.in();

                game.log(target, "因【怠政】返回了游戏");
            }
        },
    };

    // 注册【怠政】专属全局监听技能
    // 必须在 yun_daizheng_return 定义之后执行
    game.addGlobalSkill("yun_daizheng_return");

    lib.translate.yun_wangshi='罔释';
    lib.translate.yun_wangshi_info='每轮限一次，一名其他角色的回合开始阶段，你可以令其视为使用一张【调虎离山】';

    lib.skill.yun_wangshi={
        mark:true,
        group:[
            "yun_wangshi_clear",
        ],
        intro:{
            content:"本轮已发动",
        },
        trigger:{
            global:"phaseBegin",
        },
        direct:true,
        filter(event,player){
            return event.player!=player
            &&
            !player.storage.yun_wangshi;
        },
        async content(event,trigger,player){
            let result=
            await player.chooseBool(
                "是否令"+
                get.translation(trigger.player)+
                "视为使用【调虎离山】"
            )
            .forResult();
            if(!result.bool){
                return;
            }
            player.storage.yun_wangshi=true;
            player.markSkill(
                "yun_wangshi"
            );
            let target=
            await trigger.player.chooseTarget(
                [1,2],
                "选择【调虎离山】目标",
                true
            )
            .set("filterTarget",function(card,player,target){
                return target!=player;
            })
            .set("ai",function(target){
                return get.effect(
                    target,
                    {
                        name:"diaohulishan"
                    },
                    _status.event.player,
                    _status.event.player
                );
            })
            .forResult();
            if(target.bool){
                await trigger.player.useCard(
                    {
                        name:"diaohulishan",
                    },
                    target.targets
                );
            }
        },

        subSkill:{
            clear:{
                trigger:{
                    global:"roundStart",
                },
                silent:true,
                content(){
                    player.storage.yun_wangshi=false;
                    player.unmarkSkill(
                        "yun_wangshi"
                    );
                },
            },
        },
    };

    lib.translate.yun_yiti='翳替';
    lib.translate.yun_yiti_info='当有角色死亡或移出游戏时，除你以外的场上所有角色依次交给下家一张牌。当你死亡后，杀死你的角色获得此技能';

    lib.skill.yun_yiti={
        group:[
            "yun_yiti_die",
            "yun_yiti_diaohulishan",
            "yun_yiti_transfer",
        ],

        subSkill:{
            //死亡触发
            die:{
                trigger:{
                    global:"dieAfter",
                },
                forced:true,
                filter(event,player){
                    //自己死亡不触发
                    if(!player.isAlive()){
                        return false;
                    }
                    return true;
                },
                content(){
                    game.log(
                        "翳替：检测到角色死亡"
                    );
                    "step 0"
                    event.list=[];
                    let current=player.next;
                    while(current!=player){
                        event.list.push(current);
                        current=current.next;
                    }
                    event.index=0;

                    "step 1"
                    if(event.index>=event.list.length){
                        event.finish();
                        return;
                    }
                    event.current=event.list[event.index];
                    if(!event.current.countCards("he")){
                        event.goto(3);
                    }
                    else{
                        event.current.chooseCard(
                            "he",
                            true,
                            "翳替：请交给下家一张牌"
                        );
                    }

                    "step 2"
                    if(result.bool){
                        event.current.next.gain(
                            result.cards,
                            event.current,
                            "giveAuto"
                        );
                    }

                    "step 3"
                    event.index++;
                    event.goto(1);
                },
                sourceSkill:"yun_yiti",
            },

            //调虎离山触发
            // 调虎离山触发
            diaohulishan: {
                trigger: {
                    global: "useCardAfter",
                },

                forced: true,

                filter: function(event, player) {
                    // 必须是调虎离山
                    if (!event.card || event.card.name != "diaohulishan") {
                        return false;
                    }

                    // 检查本次调虎离山的目标
                    // 只有确实移出游戏的角色才满足条件
                    if (!event.targets || !event.targets.length) {
                        return false;
                    }

                    return event.targets.some(function(target) {
                        return target && target.isOut();
                    });
                },

                content: function() {
                    "step 0"

                    event.list = [];
                    let current = player.next;

                    while (current != player) {
                        event.list.push(current);
                        current = current.next;
                    }

                    event.index = 0;

                    "step 1"

                    if (event.index >= event.list.length) {
                        event.finish();
                        return;
                    }

                    event.current = event.list[event.index];

                    if (!event.current.countCards("he")) {
                        event.goto(3);
                    }
                    else {
                        event.current.chooseCard(
                            "he",
                            true,
                            "翳替：请交给下家一张牌"
                        );
                    }

                    "step 2"

                    if (result.bool) {
                        event.current.next.gain(
                            result.cards,
                            event.current,
                            "giveAuto"
                        );
                    }

                    "step 3"

                    event.index++;
                    event.goto(1);
                },

                sourceSkill: "yun_yiti",
            },

            //技能传承
            transfer:{
                trigger:{
                    player:"die",
                },
                forced:true,
                forceDie:true,
                skillAnimation:true,
                animationColor:"gray",
                filter:function(event,player){
                    return event.source&&event.source.isIn();
                },
                logTarget:"source",
                content:function(){
                    trigger.source.addSkills("yun_yiti");
                    game.log(
                        trigger.source,
                        "获得了技能",
                        "#g【翳替】"
                    );
                },
            },
        },
    };

    //张晶技能组

    lib.translate.yun_mobian='莫辩';
    lib.translate.yun_mobian_info='当其他角色响应你的牌时，你可以令其对你造成一点伤害，然后此响应牌无效';

    lib.skill.yun_mobian={
        audio:2,
        // 两个子技能
        group:[
            "yun_mobian_respond",
            "yun_mobian_use",
        ],
        subSkill:{
            respond:{
                sub:true,
                trigger:{
                    global:"respond",
                },
                direct:true,
                filter:function(event,player){
                    var evt=event.getParent(2);
                    if(!evt) return false;                    
                    if(evt.getParent().player!=player){
                        return false;
                    }
                    if(event.player==player){
                        return false;
                    }
                    return true;
                },

                content(){
                    "step 0"
                    event.respondPlayer=trigger.player;
                    event.respondCard=trigger.card;
                    event.useEvent=trigger.respondTo[1];
                    player.chooseBool(
                        "是否发动【莫辩】，令"+
                        get.translation(event.respondPlayer)+
                        "对你造成1点伤害，然后此牌再次结算？"
                    ).set("ai",function(){
                        return true;
                    });

                    "step 1"
                    if(!result.bool){
                        event.finish();
                        return;
                    }
                    // 响应者对你造成1点伤害
                    player.damage(event.respondPlayer);  

                    "step 2"
                    // 原牌再次结算
                    if(event.useEvent){
                        var card=event.useEvent;
                        player.useCard(
                            card,
                            event.respondPlayer,
                            false
                        );
                    }
                },
            },

            //==============================
            // 子技能②
            // 处理杀、无懈
            //==============================
            use:{
                sub:true,
                trigger:{
                    global:"useCard",
                },
                direct:true,
                filter:function(event,player){
                    if(event.player==player){
                        return false;
                    }
                    if(!event.respondTo){
                        return false;
                    }
                    var evt;           
                    for(var i=1;i<=6;i++){
                        var parent=event.getParent(i);
                        if(!parent) continue;
                        if(parent.name=="useCard"){
                            evt=parent;
                            break;
                        }
                    }
                    if(!evt){
                        return false;
                    }
                    if(evt.player!=player){
                        return false;
                    }
                    if(!evt.card){
                        return false;
                    }
                    return true;
                },

                content(){
                    "step 0"
                    event.respondPlayer=trigger.player;
                    event.respondCard=trigger.card;
                    event.useEvent=trigger.respondTo[1];
                    player.chooseBool(
                        "是否发动【莫辩】，令"+
                        get.translation(event.respondPlayer)+
                        "对你造成1点伤害，然后此牌再次结算？"
                    ).set("ai",function(){
                        return true;
                    });
                    "step 1"
                    if(!result.bool){
                        event.finish();
                        return;
                    }
                    // 响应者对你造成1点伤害
                    player.damage(event.respondPlayer);     

                    "step 2"
                    // 原牌再次结算
                    if(event.useEvent){
                        var card=event.useEvent;
                        player.useCard(
                            card,
                            event.respondPlayer,
                            false
                        );
                    }
                },
            },
        },
    };

    lib.translate.yun_fanshi='反噬';
    lib.translate.yun_fanshi_info='当你受到伤害后，你可以与伤害来源拼点，若你赢，你回复一点体力，若你没赢，你弃置X张牌，然后伤害来源弃置X/2（向下取整）张牌（X为你拼点没赢的次数）。';

    lib.skill.yun_fanshi={
        audio:true,
        trigger:{
            player:"damageEnd",
        },
        filter:function(event,player){
            // 必须有明确的伤害来源，且不能是自己
            if(!event.source||event.source==player){
                return false;
            }

            // 伤害来源必须仍然在场，双方都必须有手牌才能拼点
            return event.source.isIn()&&
                player.countCards("h")>0&&
                event.source.countCards("h")>0;
        },

        content:function(){
            "step 0"
            player.chooseBool(
                "是否发动【反噬】与"+
                get.translation(trigger.source)+
                "拼点？"
            ).set("ai",function(){
                return true;
            });

            "step 1"
            if(result.bool){
                player.chooseToCompare(trigger.source);
            }
            else{
                event.finish();
            }

            "step 2"
            if(result.bool){
                player.recover();
                event.finish();
            }
            else{
                event.num=
                player.storage.yun_compare_fail_count||0;
            }

            "step 3"
            if(event.num>0){
                player.chooseToDiscard(
                    event.num,
                    "he",
                    true,
                    "弃置"+event.num+"张牌"
                );
                var num2=Math.floor(event.num/2);
                if(num2>0){
                    trigger.source.chooseToDiscard(
                        num2,
                        "he",
                        true,
                        "弃置"+num2+"张牌"
                    );
                }
            }
        },
    };

    lib.translate.yun_yuetan='月谈';
    lib.translate.yun_yuetan_info='昂扬技，当你使用一张锦囊牌后，你可以与其他所有角色同时拼点，没赢的角色交给赢的角色一张牌，否则受到赢的角色造成的一点伤害。激昂：你回复三点体力';

    lib.skill.yun_yuetan={
        audio:true,
        trigger:{
            player:"useCardAfter",
        },
        direct:true,
        filter:function(event,player){
            // 只限制锦囊牌
            if(get.type(event.card)!="trick"){
                return false;
            }
            if(player.hasSkill("yun_yuetan_cd")){
                return false;
            }
            // 必须存在可拼点目标
            return game.hasPlayer(function(current){
                return current!=player&&player.canCompare(current);
            });
        },

        content:function(){
            "step 0"
            player.chooseBool(
                get.prompt("yun_yuetan"),
                "与其他角色进行拼点"
            ).set("ai",function(){
                return true;
            });

            "step 1"
            if(!result.bool){
                event.finish();
                return;
            }
            // 获取所有可以拼点的角色
            player.addSkill("yun_yuetan_cd");
            event.targets=game.filterPlayer(function(current){
                return current!=player&&player.canCompare(current);
            });
            player.logSkill("yun_yuetan",event.targets);

            "step 2"
            // 多目标分别拼点
            var next=player.chooseToCompare(event.targets);
            next.callback=lib.skill.yun_yuetan.callback;
        },
        
        callback:function(){
            // 记录本次拼点的赢家和输家
            var winner=event.winner;
            var loser;

            // 判断是否平局
            // 平局时 event.winner 不存在，不需要计算输家
            if(!winner){
                event.tie=true;
            }
            else{
                event.tie=false;

                // 根据赢家判断输家
                if(winner==player){
                    loser=target;
                }
                else{
                    loser=player;
                }
            }

            "step 0"
            // ==============================
            // 第一步：处理平局和正常拼点
            // ==============================

            if(event.tie){
                // 平局：张晶受到1点无来源伤害
                // 不传递伤害来源参数
                if(player&&player.isIn()){
                    player.damage();
                }
            }
            else{
                // 正常拼点：先检查赢家和输家是否仍然在场
                if(!winner||!winner.isIn()||!loser||!loser.isIn()){
                    event.finish();
                }
                else if(loser.countCards("he")){
                    // 输家有牌：选择一张牌交给赢家
                    loser.chooseCard(
                        "he",
                        "将一张牌交给"+
                        get.translation(winner)+
                        "，否则受到其造成的1点伤害"
                    ).set("ai",function(card){
                        // 优先交出价值较低的牌
                        return 6-get.value(card);
                    });
                }
                else{
                    // 输家没有牌：直接标记为受到伤害
                    event.damage=true;

                    // 跳过下一步，避免访问不存在的 result.bool
                    event.goto(2);
                }
            }

            "step 1"
            // ==============================
            // 第二步：处理选择结果或平局的另一方
            // ==============================

            if(event.tie){
                // 平局：对方也受到1点无来源伤害
                if(target&&target.isIn()){
                    target.damage();
                }
            }
            else{
                // 正常拼点：检查是否成功选择了牌
                if(result&&result.bool&&result.cards&&result.cards.length){
                    // 将输家选择的牌交给赢家
                    winner.gain(result.cards,loser,"giveAuto");
                }
                else{
                    // 没有交牌，标记为受到伤害
                    event.damage=true;
                }
            }

            "step 2"
            // ==============================
            // 第三步：处理正常拼点中的伤害
            // ==============================

            // 平局伤害已经在前两步分别处理，这里不再重复执行
            if(!event.tie&&event.damage){
                // 再次检查双方是否仍然在场
                if(winner&&winner.isIn()&&loser&&loser.isIn()){
                    // 输家受到赢家造成的1点伤害
                    loser.damage(winner);
                }
            }
        },


        subSkill:{
            cd:{
                charlotte:true,
                mark:true,
                init:function(player){
                    player.storage.yun_yuetan_cd=0;
                },
                intro:{
                    content:"回复进度：#/3",
                },
                trigger:{
                    player:"recoverAfter",
                },
                forced:true,
                popup:false,
                content:function(){
                    player.addMark(
                        "yun_yuetan_cd",
                        trigger.num,
                        false
                    );
                    if(player.countMark("yun_yuetan_cd")>=3){
                        player.removeSkill("yun_yuetan_cd");
                        player.popup("月谈");
                        game.log(
                            player,
                            "恢复了技能",
                            "#g【月谈】"
                        );
                    }
                },
            }
        }
    };

    lib.translate.yun_wuwei='无畏';
    lib.translate.yun_wuwei_info='主公技，你手牌上限+X（X为你拼点没赢的次数）';

    lib.skill.yun_wuwei={
        zhuSkill:true,
        mod:{
            maxHandcard:function(player,num){
                return num+
                (player.storage.yun_compare_fail_count||0);
            },
        },
    };

    lib.skill.yun_compare_fail_count={
        charlotte:true,
        mark:true,
        marktext:'败',
            intro:{
                content:"拼点未胜次数：#",
            },
            init:function(player){
                player.storage.yun_compare_fail_count=0;
            },
        trigger:{
            global:[
                "chooseToCompareAfter",
                "compareMultipleAfter",
            ],
        },
        forced:true,
        popup:false,
        content:function(){
            var lose=false;
            if(trigger.player==player){
                lose=trigger.num1<=trigger.num2;
            }
            else{
                lose=trigger.num1>=trigger.num2;
            }

            if(lose){
                player.storage.yun_compare_fail_count=
                (player.storage.yun_compare_fail_count||0)+1;
            }
        },
    };

    //章一诺技能组

    lib.translate.yun_keyin='氪音';
    lib.translate.yun_keyin_info='出牌阶段限一次，你可以失去一点体力，然后选择X名角色，这些角色依次判定，根据花色执行以下效果：红桃，你回复一点体力；方片，你摸两张牌；梅花，弃两张牌；黑桃，翻面。（X为你当前体力值）';

    lib.skill.yun_keyin={
        audio:true,
        enable:"phaseUse",
        usable:1,
        filter:function(event,player){
            if(player.hp<=0){
                return false;
            }
            return game.countPlayer()>0;
        },
        content:function(){
            "step 0"
            player.loseHp();

            "step 1"
            event.num=player.hp;
            player.chooseTarget(
                "选择"+event.num+"名角色",
                [1,event.num],
                true,
                function(card,player,target){
                    return true;
                }
            );

            "step 2"
            event.targets=result.targets;
            event.index=0;

            "step 3"
            if(event.index>=event.targets.length){
                event.finish();
                return;
            }
            event.current=event.targets[event.index];
            event.current.judge();

            "step 4"
            switch(get.suit(result.card)){
                case "heart":
                    player.recover();
                    break;
                case "diamond":
                    player.draw(2);
                    break;
                case "club":
                    event.current.chooseToDiscard(
                        2,
                        "he",
                        true
                    );
                    break;
                case "spade":
                    event.current.turnOver();
                    break;
            }
            event.index++;
            event.goto(3);
        },
    };

    lib.translate.yun_chongji='冲击';
    lib.translate.yun_chongji_info='当你使用【杀】指定目标后，你可以与目标角色拼点，若你赢，此【杀】不计入次数限制，若你没赢，你失去一点体力上限';

    lib.skill.yun_chongji={
        audio:true,
        trigger:{
            player:"useCardToPlayered",
        },
        direct:true,
        filter:function(event,player){
            if(!event.isFirstTarget){
                return false;
            }
            if(event.card.name!="sha"){
                return false;
            }
            return event.targets.some(function(target){
                return player.canCompare(target);
            });
        },
        content:function(){
            "step 0"
            player.chooseTarget(
                get.prompt("yun_chongji"),
                "选择此【杀】的一名目标角色进行拼点",
                function(card,player,target){
                    var evt=_status.event.getTrigger();
                    return evt.targets.includes(target)
                    && player.canCompare(target);
                }
            ).set("ai",function(target){
                return -get.attitude(_status.event.player,target);
            });

            "step 1"
            if(result.bool){
                event.target=result.targets[0];
                player.logSkill(
                    "yun_chongji",
                    event.target
                );
                player.chooseToCompare(event.target);
            }
            else{
                event.finish();
            }

            "step 2"
            if(result.bool){
                var evt=trigger.getParent();
                if(evt.addCount!==false){
                    evt.addCount=false;
                    evt.player.getStat().card.sha--;
                }
            }
            else{
                player.loseMaxHp();
            }
        },
    };

    //黄飞畅技能组

    lib.translate.yun_ranji='染疾';
    lib.translate.yun_ranji_info='当你被指定为一张牌目标后，直至该回合结束，其他角色无法对你使用牌';

    lib.skill.yun_ranji={
        audio:true,
        trigger:{
            target:"useCardToPlayered",
        },
        forced:true,
        content:function(){
            player.addTempSkill(
                "yun_ranji_block"
            );

        },
        subSkill:{
            block:{
                charlotte:true,
                mod:{
                    targetEnabled:function(card,player,target){
                        // 目标不是染疾拥有者，不限制
                        if(!target.hasSkill("yun_ranji_block")){
                            return;
                        }
                        // 自己不能限制自己
                        if(player==target){
                            return;
                        }
                        // 其他角色不能选择该角色为目标
                        return false;
                    },
                },
                sub:true,
                sourceSkill:"yun_ranji",
            },
        },
    };

    lib.translate.yun_gongzi='公子';
    lib.translate.yun_gongzi_info='一名其他角色的结束阶段，若你与其手牌数相同，你可以获得其全部手牌，然后交给其等量手牌';

    lib.skill.yun_gongzi={
        audio:true,
        trigger:{
            global:"phaseJieshuBegin",
        },
        direct:true,
        filter:function(event,player){
            // 不能是自己结束阶段
            if(event.player==player){
                return false;
            }
            // 手牌数不同
            if(player.countCards("h")!=event.player.countCards("h")){
                return false;
            }
            // 没有手牌无法交换
            if(event.player.countCards("h")==0){
                return false;
            }
            return true;
        },
        content:function(){
            "step 0"
            player.chooseBool(
                "是否发动【公子】获得"+
                get.translation(trigger.player)+
                "的全部手牌并交给其等量手牌？"
            );

            "step 1"
            if(result.bool){
                event.target=trigger.player;
                event.num=event.target.countCards("h");
                player.logSkill(
                    "yun_gongzi",
                    event.target
                );
                player.gain(
                    event.target.getCards("h"),
                    event.target,
                    "giveAuto"
                );
            }
            else{
                event.finish();
            }

            "step 2"
            if(event.num>0){
                player.chooseCard(
                    "h",
                    event.num,
                    true,
                    "交给"+get.translation(event.target)+event.num+"张牌"
                );
            }

            "step 3"
            if(result.cards){
                player.give(
                    result.cards,
                    event.target
                );
            }
        },
    };



    console.log("【郧阳扩展】第二组技能文件加载成功");

})();