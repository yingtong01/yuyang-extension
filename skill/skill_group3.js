// 郧阳扩展 - 第三组技能
(function(){
    // 获取扩展运行环境
    const env=window.yunyangExtension;
    const lib=env.lib;
    const game=env.game;
    const ui=env.ui;
    const get=env.get;
    const ai=env.ai;
    const _status=env._status;

    // 第三组技能将在这里注册

    //李鸣凯技能组

    lib.translate.yun_shekong='摄控';
    lib.translate.yun_shekong_info='出牌阶段限一次，你可以弃置一张锦囊牌，然后对攻击范围内的一名角色造成一点伤害';

    lib.skill.yun_shekong={
        audio:true,
        enable:"phaseUse",
        usable:1,
        filterCard:function(card){
            return get.type(card)=="trick";
        },
        position:"h",
        check:function(card){
            return 6-get.value(card);
        },
        filterTarget:function(card,player,target){
            return target!=player
            && player.inRange(target);
        },
        content:function(){
            player.logSkill(
                "yun_shekong",
                target
            );
            player.discard(cards);
            target.damage();
        },
        ai:{
            order:8,
            result:{
                target:function(player,target){
                    return -get.attitude(player,target);
                },
            },
        },
    };

    lib.translate.yun_wuzhi='无止';
    lib.translate.yun_wuzhi_info='锁定技，在你出牌阶段受到过伤害的角色非锁定技失效直至回合结束';

    lib.skill.yun_wuzhi={
        audio:true,
        locked:true,
        trigger:{
            global:"damageEnd",
        },
        forced:true,
        filter:function(event,player){
            // 只在自己的出牌阶段触发
            if(!player.isPhaseUsing()){
                return false;
            }
            // 必须是自己的回合
            if(_status.currentPhase!=player){
                return false;
            }
            return true;
        },
        content:function(){
            if(!player.storage.yun_wuzhi){
                player.storage.yun_wuzhi=[];
            }
            if(!player.storage.yun_wuzhi.includes(trigger.player)){
                player.storage.yun_wuzhi.push(trigger.player);
                trigger.player.addTempSkill("fengyin");
            }
        },
    };
    
    //方天浩技能组

    lib.translate.yun_erfen='二分';
    lib.translate.yun_erfen_info='出牌阶段限一次，你可以选择两名其他角色并弃置X张手牌，令手牌数少的角色弃置手牌数多的角色的一张牌，体力值少的角色对体力值多的角色造成一点伤害（X为两人体力值平均值向下取整）';

    lib.skill.yun_erfen={
        audio:true,
        enable:"phaseUse",
        usable:1,
        filterTarget:function(card,player,target){
            return target!=player;
        },
        selectTarget:2,
        multitarget:true,
        multiline:true,
        content:function(){
            "step 0"
            event.erfen_targets=targets;
            var t1=event.erfen_targets[0];
            var t2=event.erfen_targets[1];
            event.num=Math.floor(
                (t1.hp+t2.hp)/2
            );
            if(player.countCards("h")<event.num){
                game.log(
                    player,
                    "因手牌不足，无法发动",
                    "#g【二分】"
                );
                player.popup("手牌不足");
                //恢复技能使用次数
                if(player.getStat().skill.yun_erfen){
                    player.getStat().skill.yun_erfen--;
                }
                event.finish();
                return;
            }
            player.chooseToDiscard(
                event.num,
                "h",
                "弃置"+event.num+"张手牌"
            );

            "step 1"
            var t1=event.erfen_targets[0];
            var t2=event.erfen_targets[1];
            if(t1.countCards("h")<t2.countCards("h")){
                t1.discardPlayerCard(
                    t2,
                    "h",
                    true
                );
            }
            else if(t2.countCards("h")<t1.countCards("h")){
                t2.discardPlayerCard(
                    t1,
                    "h",
                    true
                );
            }

            "step 2"
            var t1=event.erfen_targets[0];
            var t2=event.erfen_targets[1];
            if(t1.hp<t2.hp){
                t2.damage(t1);
            }
            else if(t2.hp<t1.hp){
                t1.damage(t2);
            }
        },
    };

    lib.translate.yun_jinwen='矜文';
    lib.translate.yun_jinwen_info='当你受到伤害后，你可以选择一项：1.将手牌补至与伤害来源相同，2.令伤害来源将手牌弃至与你相同';

    lib.skill.yun_jinwen={
        audio:true,
        trigger:{
            player:"damageEnd",
        },
        direct:true,
        filter:function(event,player){
            return event.source&&event.source.isIn();
        },
        content:function(){
            "step 0"
            var source=trigger.source;
            player.chooseControl(
                "补充手牌",
                "令其弃牌"
            )
            .set(
                "choiceList",
                [
                    "将手牌补至与"+get.translation(source)+"相同",
                    "令"+get.translation(source)+"将手牌弃至与你相同"
                ]
            )
            .set("ai",function(){
                var player=_status.event.player;
                var source=_status.event.source;
                if(player.countCards("h")<source.countCards("h")){
                    return 0;
                }
                if(source.countCards("h")>player.countCards("h")){
                    return 1;
                }
                return 0;
            })
            .set("source",source);

            "step 1"
            var source=trigger.source;
            if(result.index==0){
                var num=source.countCards("h")-
                player.countCards("h");
                if(num>0){
                    player.draw(num);
                }
            }
            else{
                var num=source.countCards("h")-
                player.countCards("h");
                if(num>0){
                    source.chooseToDiscard(
                        num,
                        "h",
                        true,
                        "将手牌弃至与"+get.translation(player)+"相同"
                    );
                }
            }
        },
    };

    //徐誉珍技能组

    lib.translate.yun_weizhi='微职';
    lib.translate.yun_weizhi_info='当你手牌数为全场最少时，你可以移动场上一张牌';

    lib.skill.yun_weizhi={
        audio:true,
        trigger:{
            player:"loseAfter",
        },
        direct:true,
        filter:function(event,player){
            // 检查event.cards是否存在
            if(!event.cards || !event.cards.length){
                return false;
            }
            // 检查每张牌原来的区域
            for(var i=0;i<event.cards.length;i++){
            }
            var lostHand=false;
            for(var i=0;i<event.cards.length;i++){
                if(event.cards[i].original=="h"){
                    lostHand=true;
                }
            }
            if(!lostHand){
                return false;
            }
            var num=player.countCards("h");
            var hasLess=game.hasPlayer(function(current){
                return current.countCards("h")<num;
            });
            if(hasLess){
                return false;
            }
            return true;
        },
        content:function(){
            "step 0"
            player.chooseBool(
                "是否发动【微职】移动场上一张牌？"
            );

            "step 1"
            if(result.bool){
                player.logSkill("yun_weizhi");
                player.moveCard();
            }
        },
    };

    lib.translate.yun_feifu='飞凫';
    lib.translate.yun_feifu_info='每回合限一次，当你失去装备区的牌时，你可以摸X张牌（X为你装备区空置装备的数量）';

    lib.skill.yun_feifu={
        audio:true,
        // 每回合限一次
        usable:1,
        trigger:{
            player:"loseAfter",
        },
        filter:function(event,player){
            var lostEquip=false;
            // 检查本次失去的牌
            for(var i=0;i<event.cards.length;i++){
                
                // original=="e"表示原本在装备区
                if(event.cards[i].original=="e"){
                    lostEquip=true;
                }
            }
            if(!lostEquip){                
                return false;
            }

            // 计算当前空置装备栏数量
            // 5为标准装备栏数量
            // 减去已有装备
            // 减去被废除的装备栏
            var emptyNum=
                5
                - player.countCards("e")
                - player.countDisabledSlot();
            if(emptyNum<=0){                
                return false;
            }
            return true;
        },
        content:function(){
            // X为当前未装备且未废除的装备栏数量
            var num=
                5
                - player.countCards("e")
                - player.countDisabledSlot();
            player.draw(num);
        },
    };

    lib.translate.yun_tingwei='听委';
    lib.translate.yun_tingwei_info='每回合限一次，当你使用一张锦囊牌结算结束后，你可以废除自己的一个装备栏然后获得此牌';

    lib.skill.yun_tingwei={
        audio:true,
        // 每回合限一次
        usable:1,
        trigger:{
            player:"useCardEnd",
        },
        filter:function(event,player){
            // 必须是锦囊牌
            if(get.type(event.card)!="trick"){
                return false;
            }
            // 必须是自己出牌阶段使用
            if(!player.isPhaseUsing()){
                return false;
            }
            // 确保这张锦囊牌仍然在弃牌堆
            if(!event.cards.filterInD().length){
                return false;
            }
            // 检查是否还有装备栏可以废除
            if(
                !player.hasEnabledSlot(1) &&
                !player.hasEnabledSlot(2) &&
                !player.hasEnabledSlot(5) &&
                !player.hasEnabledSlot("horse")
            ){
                return false;
            }
            return true;
        },
        content:function(){
            "step 0"
            // 选择废除一个装备栏
            player.chooseToDisable(true);

            "step 1"
            if(result.control){
                
            }

            "step 2"
            // 获得刚才使用的锦囊牌
            player.gain(
                trigger.cards.filterInD(),
                "gain2"
            );
            
        },
    };

    //陈红忠技能组        
    lib.translate.yun_shengxiang = '盛享';
    lib.translate.yun_shengxiang_info = '出牌阶段限一次，你可以亮出牌堆顶X/2（向下取整）张牌，然后从你开始，每名角色依次从中获得一张牌，然后置入一张手牌，直至所有角色执行完毕，剩余的牌置入弃牌堆。（X为当前存活角色数量）';

    lib.skill.yun_shengxiang = {
        audio: true,
        enable: "phaseUse",
        usable: 1,
        async content(event, trigger, player) {
            // 创建本次展示区域的唯一编号
            const displayId = "yun_shengxiang_" + lib.status.videoId++;

            // 在所有客户端创建或刷新展示区域
            const updateDisplay = function (cards) {
                // 只传递卡牌的基本信息，避免直接传递牌对象造成同步问题
                const cardData = cards.map(card => ({
                    name: card.name,
                    suit: get.suit(card),
                    number: get.number(card),
                    nature: card.nature || null,
                }));

                game.broadcastAll(function (id, data) {
                    if (!_status.yunShengxiangDisplays) {
                        _status.yunShengxiangDisplays = {};
                    }

                    let display = _status.yunShengxiangDisplays[id];

                    // 第一次更新时创建展示区域
                    if (!display) {
                        const root = document.createElement("div");
                        root.style.cssText = `
                            position: fixed;
                            left: 50%;
                            top: 40%;
                            transform: translate(-50%, -50%);
                            z-index: 1000;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            padding: 12px 24px;
                            border-radius: 12px;
                            background: rgba(0,0,0,0.75);
                            border: 1px solid rgba(255,255,255,0.3);
                            box-shadow: 0 4px 18px rgba(0,0,0,0.4);
                            pointer-events: none;
                            width: max-content;
                            max-width: 95vw;
                            box-sizing: border-box;
                        `;

                        const title = document.createElement("div");
                        title.innerHTML = "【盛享】展示区";
                        title.style.cssText = `
                            position: relative;
                            z-index: 10;
                            flex-shrink: 0;
                            display: block;
                            width: 100%;
                            box-sizing: border-box;
                            color: white;
                            font-size: 17px;
                            font-weight: bold;
                            margin-top: -3px;
                            margin-bottom: 10px;
                            line-height: 24px;
                            text-align: center;
                            white-space: nowrap;
                        `;

                        const list = document.createElement("div");
                        list.style.cssText = `
                            position: relative;
                            z-index: 1;
                            display: flex;
                            flex-direction: row;
                            flex-wrap: nowrap;
                            justify-content: center;
                            align-items: center;
                            gap: 8px;
                            max-width: 90vw;
                            overflow-x: auto;
                            overflow-y: hidden;
                            white-space: nowrap;
                            padding-top: 2px;
                        `;

                        root.appendChild(title);
                        root.appendChild(list);
                        ui.window.appendChild(root);

                        display = {
                            root: root,
                            list: list,
                            cards: [],
                        };

                        _status.yunShengxiangDisplays[id] = display;
                    }

                    // 清理上一次创建的展示副本
                    if (display.cards.length) {
                        game.deleteFakeCards(display.cards);
                    }

                    display.cards = [];
                    display.list.innerHTML = "";

                    // 根据当前真实牌池重新创建全部展示牌
                    for (const info of data) {
                        const fake = game.createFakeCards({
                            name: info.name,
                            suit: info.suit,
                            number: info.number,
                            nature: info.nature,
                        })[0];

                        if (!fake) continue;

                        fake.style.cssText += `
                            position: relative;
                            left: auto;
                            top: auto;
                            width: 90px;
                            height: 126px;
                            min-width: 90px;
                            max-width: 90px;
                            min-height: 126px;
                            max-height: 126px;
                            margin: 0;
                            flex: 0 0 90px;
                        `;

                        display.list.appendChild(fake);
                        display.cards.push(fake);
                    }
                }, displayId, cardData);
            };

            // 关闭展示区域
            const closeDisplay = function () {
                game.broadcastAll(function (id) {
                    const display = _status.yunShengxiangDisplays?.[id];
                    if (!display) return;

                    // 清理所有展示副本
                    if (display.cards.length) {
                        game.deleteFakeCards(display.cards);
                    }

                    // 删除展示区域
                    display.root.remove();
                    delete _status.yunShengxiangDisplays[id];
                }, displayId);
            };

            try {
                // 计算当前存活角色数量的一半，向下取整
                event.num = Math.floor(game.countPlayer() / 2);
                if (event.num <= 0) return;

                // 亮出牌堆顶的牌
                event.cards = get.cards(event.num);
                await game.cardsGotoOrdering(event.cards);

                game.log(player, "发动了【盛享】，展示", event.cards);

                // 创建初始展示区
                updateDisplay(event.cards);
                await game.delay(0.5);

                // 获取从发动者开始的角色顺序
                event.targets = game.filterPlayer(current => current.isIn());
                event.targets.sortBySeat(player);
                event.index = 0;

                // 依次处理每名角色
                while (event.index < event.targets.length) {
                    const target = event.targets[event.index];

                    // 展示区没有牌时，直接处理下一名角色
                    if (!event.cards.length) {
                        event.index++;
                        continue;
                    }

                    // 当前角色选择获得一张展示牌
                    const result = await target.chooseButton(
                        ["【盛享】获得一张展示牌", event.cards],
                        true
                    ).forResult();

                    if (!result.bool || !result.links || !result.links.length) {
                        event.index++;
                        continue;
                    }

                    const card = result.links[0];

                    // 从真实展示牌池中移除该牌
                    event.cards.remove(card);

                    // 当前角色获得牌
                    await target.gain(card, "gain2");

                    // 获得牌后立即同步刷新所有客户端
                    updateDisplay(event.cards);

                    // 当前角色有手牌时，选择一张置入展示区
                    if (target.countCards("h")) {
                        const putResult = await target.chooseCard(
                            "h",
                            true,
                            "【盛享】将一张手牌置入展示区"
                        ).forResult();

                        if (putResult.bool && putResult.cards && putResult.cards.length) {
                            const put = putResult.cards[0];

                            // 将手牌移入中央处理区域
                            await target.lose(put, ui.ordering);

                            // 加入真实展示牌池
                            event.cards.push(put);

                            game.log(target, "将", put, "置入【盛享】展示区");

                            // 置入牌后立即同步刷新所有客户端
                            updateDisplay(event.cards);
                        }
                    }

                    // 处理下一名角色
                    event.index++;
                }

                // 所有角色执行完毕，剩余真实牌进入弃牌堆
                if (event.cards.length) {
                    await game.cardsDiscard(event.cards);
                    event.cards.length = 0;
                }
            } finally {
                // 无论正常结束还是中途出现异常，都清理展示区域
                closeDisplay();
            }
        },
    };





    lib.translate.yun_kuanshu='宽恕';
    lib.translate.yun_kuanshu_info='当你成为一张牌的目标时，你可以失去一点体力，然后此牌对你无效';

    lib.skill.yun_kuanshu={
        audio:true,
        trigger:{
            target:"useCardToTargeted",
        },
        direct:true,
        filter:function(event,player){
            // 必须有牌
            if(!event.card){
                return false;
            }
            // 防止已经被排除
            if(event.getParent().excluded.includes(player)){
                return false;
            }
            // 需要能失去体力
            if(player.hp<=0){
                return false;
            }
            return true;
        },
        content:function(){
            "step 0"
            player.chooseBool(
                "是否失去1点体力，令此牌对你无效？"
            );

            "step 1"
            if(result.bool){
                player.logSkill("yun_kuanshu");

                // 全局显示宽恕效果
                game.broadcastAll(function(target,source){
                    // 显示发动者与目标之间的连线
                    if(source && source!=target){
                        source.line(target,"gold");
                    }

                    // 添加金色高亮描边
                    var oldOutline=target.style.outline;
                    var oldOffset=target.style.outlineOffset;

                    target.style.outline="3px solid #e6b84a";
                    target.style.outlineOffset="2px";

                    // 2秒后恢复原样
                    setTimeout(function(){
                        target.style.outline=oldOutline;
                        target.style.outlineOffset=oldOffset;
                    },2000);
                },player,player);
                // 失去1点体力
                player.loseHp();
                // 此牌结算时跳过自己
                trigger.getParent().excluded.add(player);
            }
        },
    };

    lib.translate.yun_guji='故技';
    lib.translate.yun_guji_info='锁定技，当你失去一点体力后，你废除一名角色的一个装备栏；当你回复一点体力后，你恢复一名角色的一个装备栏';

    lib.skill.yun_guji={
        audio:true,
        trigger:{
            player:[
                "loseHpAfter",
                "recoverAfter",
            ],
        },
        forced:true,
        content:function(){
            "step 0"
            // 失去体力
            if(trigger.name=="loseHp"){
                player.chooseTarget(
                    "选择一名角色废除一个装备栏",
                    function(card,player,target){
                        // 目标必须存在可废除装备栏
                        return target.hasEnabledSlot("equip1") ||
                            target.hasEnabledSlot("equip2") ||
                            target.hasEnabledSlot("equip3") ||
                            target.hasEnabledSlot("equip4") ||
                            target.hasEnabledSlot("equip5");
                    }
                );
            }
            // 回复体力
            else{
                player.chooseTarget(
                    "选择一名角色恢复一个装备栏",
                    function(card,player,target){
                        // 目标必须存在被废除的装备栏
                        return target.hasDisabledSlot();
                    }
                );
            }

            "step 1"
            // 没有符合条件的角色
            if(!result.bool){
                event.finish();
                return;
            }
            var target=result.targets[0];
            // 失去体力 → 废除装备栏
            if(trigger.name=="loseHp"){
                // 全局显示废除装备栏效果
                game.broadcastAll(function(source,target){
                    source.line(target,"fire");

                    var oldOutline=target.style.outline;
                    var oldOffset=target.style.outlineOffset;

                    target.style.outline="3px solid #e67e22";
                    target.style.outlineOffset="2px";

                    setTimeout(function(){
                        target.style.outline=oldOutline;
                        target.style.outlineOffset=oldOffset;
                    },2000);
                },player,target);

                target.chooseToDisable(true);
            }
            // 回复体力 → 恢复装备栏
            else{

                // 全局显示恢复装备栏效果
                game.broadcastAll(function(source,target){
                    source.line(target,"water");
                    target.popup("故技·恢复");

                    var oldOutline=target.style.outline;
                    var oldOffset=target.style.outlineOffset;

                    target.style.outline="3px solid #3498db";
                    target.style.outlineOffset="2px";

                    setTimeout(function(){
                        target.style.outline=oldOutline;
                        target.style.outlineOffset=oldOffset;
                    },2000);
                },player,target);

                target.chooseToEnable(true);
            }
        },
    };

    lib.translate.yun_yinu='溢怒';
    lib.translate.yun_yinu_info='主公技，锁定技，你对装备数大于你的角色造成的伤害+X（X为其与你装备数之差）。';

    lib.skill.yun_yinu={
        audio:true,
        // 主公技
        zhuSkill:true,
        trigger:{
            source:"damageBegin",
        },
        forced:true,
        filter:function(event,player){
            // 必须有伤害目标
            if(!event.player){
                return false;
            }
            // 目标装备数必须大于自己
            if(event.player.countCards("e") <= player.countCards("e")){
                return false;
            }
            return true;
        },
        content:function(){
            // 计算装备差值
            var num=
                trigger.player.countCards("e")
                -
                player.countCards("e");
            // 增加伤害
            trigger.num+=num;
            player.logSkill(
                "yun_yinu",
                trigger.player
            );
        },
    };

    //陈奇技能组

    lib.translate.yun_yuyi='羽翼';
    lib.translate.yun_yuyi_info='锁定技，你的手牌上限+X（X为你装备区装备数量）';

    lib.skill.yun_yuyi={
        audio:true,
        // 锁定技
        mod:{
            maxHandcard:function(player,num){
                // X为装备区装备数量
                return num + player.countCards("e");
            },
        },
    };
    
    lib.translate.yun_chongxi='冲袭';
    lib.translate.yun_chongxi_info='出牌阶段，你可以弃置一张黑色手牌斌并选择一名有装备的角色，你令该角色选择一项执行：1.弃置装备区所有装备，然后此技能无法再对该角色发动；2.受到一点雷电伤害';

    lib.skill.yun_chongxi={
        audio:true,
        enable:"phaseUse",
        usable:1,
        filter:function(event,player){
            // 必须有黑色手牌
            return player.countCards("h",function(card){
                return get.color(card)=="black";
            })>0;
        },

        filterTarget:function(card,player,target){
            // 不能选择自己
            if(player==target){
                return false;
            }
            // 必须有装备牌
            if(target.countCards("e")==0){
                return false;
            }
            // 之前被禁止发动
            if(player.storage.yun_chongxi_forbid &&
            player.storage.yun_chongxi_forbid.includes(target)){
                return false;
            }
            return true;
        },
        selectTarget:1,
        position:"h",
        filterCard:function(card){
            return get.color(card)=="black";
        },
        selectCard:1,
        check:function(card){
            return 6-get.value(card);
        },
        content:function(){
            "step 0"
            player.discard(event.cards);

            "step 1"
            var target=targets[0];
            target.chooseControl(
                "弃置装备",
                "受到雷电伤害"
            )
            .set("prompt",
                "【冲袭】：请选择一项"
            )
            .set("ai",function(){
                // AI简单判断
                if(_status.event.target.countCards("e")>=2){
                    return "弃置装备";
                }
                return "受到雷电伤害";
            })
            .set("target",target);

            "step 2"
            var target=targets[0];
            if(result.control=="弃置装备"){
                // 弃置所有装备
                target.discard(
                    target.getCards("e")
                );
                // 记录不能再次发动
                if(!player.storage.yun_chongxi_forbid){
                    player.storage.yun_chongxi_forbid=[];
                }
                player.storage.yun_chongxi_forbid.add(target);
                player.markSkill("yun_chongxi_forbid");
            }
            else{
                // 雷电伤害
                target.damage(
                    "thunder"
                );
            }
        },

        marktext:"禁袭",
        intro:{
            content:"不能再对这些角色发动【冲袭】",
        },
    };

    //许静茹技能组

    lib.translate.yun_meizi='魅姿';
    lib.translate.yun_meizi_info='一名女性角色的准备阶段，你可以摸X张牌（X为场上女性角色数量）';

    lib.skill.yun_meizi={
        audio:true,
        trigger:{
            global:"phaseZhunbeiBegin",
        },
        direct:true,
        filter:function(event,player){
            // 准备阶段角色必须为女性
            return event.player.hasSex("female");
        },
        content:function(){
            "step 0"
            // 计算场上女性角色数量
            event.num=
                game.countPlayer(function(current){
                    return current.hasSex("female");
                });
            player.chooseBool(
                "是否发动【魅姿】摸" + event.num + "张牌？"
            )
            .set("ai",function(){
                return true;
            });

            "step 1"
            if(result.bool){
                player.logSkill(
                    "yun_meizi",
                    trigger.player
                );
                player.draw(event.num);
            }
        },
    };

    lib.translate.yun_yueji = '悦己';
    lib.translate.yun_yueji_info = '当你于摸牌阶段外获得牌后，你可以将任意张牌交给任意其他角色，这些角色在本回合内使用这些牌后，选择一项执行：1.更改自己的性别并进入连环状态；2.受到一点火焰伤害';

    // ============================================================
    // 辅助函数：获取一次用牌事件中，所有带有【悦己】标记的实体牌
    // ============================================================
    function getYuejiMarkedCards(event, player) {
        var cards = [];
        // event.cards 通常记录本次使用的实体牌
        if (event.cards && Array.isArray(event.cards)) {
            cards.addArray(event.cards);
        }
        // 兼容直接使用实体牌的情况
        if (event.card) {
            cards.add(event.card);
            // 兼容虚拟牌通过 cards 属性记录实体牌的情况
            if (event.card.cards && Array.isArray(event.card.cards)) {
                cards.addArray(event.card.cards);
            }
        }
        // 只保留真正带有【悦己】标记的牌
        cards = cards.filter(function(card) {
            return card &&
                card.storage &&
                card.storage.yun_yueji === true;
        });
        // 去除重复牌，避免同一张实体牌被重复计算
        cards = cards.unique();
        return cards;
    }
    // ============================================================
    // 【悦己】主技能
    // ============================================================
    lib.skill.yun_yueji = {
        audio: true,
        group: ["yun_yueji_effect", "yun_yueji_clear"],
        trigger: {
            player: "gainAfter",
            global: "loseAsyncAfter",
        },
        direct: true,
        // 失去技能时，清除自己记录的所有【悦己】标记
        onremove: function(player) {
            var cards = player.storage.yun_yueji_cards || [];
            cards.forEach(function(card) {
                if (card && card.storage) {
                    delete card.storage.yun_yueji;
                }
            });
            delete player.storage.yun_yueji_cards;
        },
        filter: function(event, player) {
            // 摸牌阶段获得牌不触发
            var evt = event.getParent("phaseDraw");
            if (evt && evt.player == player) {
                return false;
            }
            // 本次事件没有使自己获得牌，则不触发
            if (!event.getg(player).length) {
                return false;
            }
            return true;
        },
        content: function() {
            "step 0"
            // 获取本次实际获得的牌，仅用于控制台记录
            event.gainCards = trigger.getg(player);
            // 选择任意张牌交给一名其他角色
            player.chooseCardTarget({
                prompt: "【悦己】：选择任意张牌交给一名角色",
                position: "he",
                selectCard: [1, Infinity],
                filterCard: function(card) {
                    return true;
                },
                filterTarget: function(card, player, target) {
                    return target != player;
                },
                ai1: function(card) {
                    return 6 - get.value(card);
                },
                ai2: function(target) {
                    return get.attitude(player, target);
                },
            });

            "step 1"
            // 没有选择牌，则本次技能结束
            if (!result.bool || !result.cards || !result.cards.length) {
                event.finish();
                return;
            }
            // 记录实际选择的牌和接收角色
            event.cards = result.cards.slice();
            event.target = result.targets[0];
            // 将选择的牌交给目标角色
            player.give(event.cards, event.target);

            "step 2"
            // 初始化标记牌记录，避免多次发动时覆盖之前的记录
            if (!player.storage.yun_yueji_cards) {
                player.storage.yun_yueji_cards = [];
            }
            // 只有实际分发出去的牌才会获得【悦己】标记
            event.cards.forEach(function(card) {
                if (!card.storage) {
                    card.storage = {};
                }
                card.storage.yun_yueji = true;
                // 保存实体牌对象，供回合结束时统一清理
                if (!player.storage.yun_yueji_cards.includes(card)) {
                    player.storage.yun_yueji_cards.push(card);
                }
            });
        },

        // ========================================================
        // 子技能
        // ========================================================
        subSkill: {
            // ----------------------------------------------------
            // 使用带有【悦己】标记的牌时触发
            // ----------------------------------------------------
            effect: {
                trigger: {
                    global: "useCard",
                },

                direct: true,

                filter: function(event, player) {
                    var cards = [];

                    // 获取本次使用的实体牌
                    if (event.cards && Array.isArray(event.cards)) {
                        cards.addArray(event.cards);
                    }

                    // 兼容直接使用实体牌的情况
                    if (event.card) {
                        cards.add(event.card);

                        // 兼容虚拟牌包含实体牌的情况
                        if (event.card.cards && Array.isArray(event.card.cards)) {
                            cards.addArray(event.card.cards);
                        }
                    }

                    // 检查是否存在带有【悦己】标记的牌
                    for (var i = 0; i < cards.length; i++) {
                        var card = cards[i];

                        if (card &&
                            card.storage &&
                            card.storage.yun_yueji === true) {
                            return true;
                        }
                    }

                    return false;
                },

                content: function() {
                    "step 0"

                    // 记录使用者
                    event.yuejiUser = trigger.player;

                    // 获取本次使用中带有【悦己】标记的实体牌
                    event.yuejiCards = [];
                    var cards = [];

                    if (trigger.cards && Array.isArray(trigger.cards)) {
                        cards.addArray(trigger.cards);
                    }

                    if (trigger.card) {
                        cards.add(trigger.card);

                        if (trigger.card.cards && Array.isArray(trigger.card.cards)) {
                            cards.addArray(trigger.card.cards);
                        }
                    }

                    // 筛选带有【悦己】标记的牌
                    for (var i = 0; i < cards.length; i++) {
                        var card = cards[i];

                        if (card &&
                            card.storage &&
                            card.storage.yun_yueji === true &&
                            !event.yuejiCards.includes(card)) {
                            event.yuejiCards.push(card);
                        }
                    }

                    // 向全体玩家显示【悦己】发动提示
                    game.log(
                        event.yuejiUser,
                        "触发了",
                        "#g【悦己】"
                    );

                    // 让使用者选择效果
                    event.yuejiUser.chooseControl(
                        "改变性别并进入连环",
                        "受到1点火焰伤害"
                    ).set(
                        "prompt",
                        "【悦己】：请选择一项"
                    );

                    "step 1"

                    // 使用者已经离场则不执行效果
                    if (!event.yuejiUser || !event.yuejiUser.isIn()) {
                        event.finish();
                        return;
                    }

                    if (result.control == "改变性别并进入连环") {
                        // 根据当前性别进行切换
                        var sex;

                        if (event.yuejiUser.sex == "male") {
                            sex = "female";
                        }
                        else {
                            sex = "male";
                        }

                        // 同步修改性别
                        game.broadcastAll(function(target, sex) {
                            target.sex = sex;
                        }, event.yuejiUser, sex);

                        // 游戏日志说明
                        game.log(
                            event.yuejiUser,
                            "选择了",
                            "#g改变性别并进入连环"
                        );

                        // 画面内显示执行效果
                        event.yuejiUser.popup("改变性别并进入连环");

                        // 进入连环状态
                        event.yuejiUser.link(true);
                    }
                    else if (result.control == "受到1点火焰伤害") {
                        // 游戏日志说明
                        game.log(
                            event.yuejiUser,
                            "选择了",
                            "#g受到1点火焰伤害"
                        );

                        // 画面内显示执行效果
                        event.yuejiUser.popup("受到1点火焰伤害");

                        // 受到一点火焰伤害
                        event.yuejiUser.damage("fire");
                    }

                    // 注意：不删除标记，继续保留到当前回合结束
                },
            },
            // ----------------------------------------------------
            // 当前回合结束时，清除所有【悦己】标记
            // ----------------------------------------------------
            clear: {
                trigger: {
                    global: "phaseAfter",
                },

                forced: true,
                popup: false,
                silent: true,
                forceDie: true,

                // 只在存在待清理标记牌时执行
                filter: function(event, player) {
                    return player.storage.yun_yueji_cards &&
                        player.storage.yun_yueji_cards.length > 0;
                },

                content: function() {
                    // 获取此前记录的所有标记牌
                    var cards = player.storage.yun_yueji_cards || [];
                    // 逐张清除标记
                    cards.forEach(function(card) {
                        if (card && card.storage) {
                            delete card.storage.yun_yueji;
                        }
                    });
                    // 清空记录
                    delete player.storage.yun_yueji_cards;
                },
            },
        },
    };

    //李响技能组

    lib.translate.yun_zhuwen='属文';
    lib.translate.yun_zhuwen_info='每当你使用锦囊牌造成一点伤害后，或者受到锦囊牌造成的伤害后，你可以将该锦囊牌置于武将牌上，称为‘文’。当你成为与‘文’同名牌的目标后，你摸一张牌';

    lib.skill.yun_zhuwen={
        audio:true,
        // 显示武将牌上的【文】
        mark:true,
        marktext:"文",
        intro:{
            content:"expansion",
        },
        group:[
            "yun_zhuwen_target",
        ],
        trigger:{
            player:"damageEnd",
            source:"damageEnd",
        },
        direct:true,
        filter:function(event,player){
            // 必须有造成伤害的牌
            if(!event.card){
                return false;
            }
            // 必须是锦囊牌
            if(get.type(event.card)!="trick"){
                return false;
            }
            // 牌必须还在弃牌堆等可移动区域
            if(!event.cards || !event.cards.filterInD().length){
                return false;
            }
            return true;
        },
        content:function(){
            "step 0"
            player.chooseBool(
                "是否将"+get.translation(trigger.card)+"置为【文】"
            );

            "step 1"
            if(!result.bool){
                return;
            }
            // 找到该锦囊牌
            var cards=trigger.cards.filterInD();
            if(!cards.length){
                return;
            }
            // 放到武将牌上
            player.addToExpansion(
                cards,
                "gain"
            )
            .gaintag
            .add("yun_zhuwen");
            // 更新标记显示
            player.markSkill("yun_zhuwen");
        },

        subSkill:{
            target:{
                trigger:{
                    global:"useCardToTargeted",
                },
                forced:true,
                filter:function(event,player){
                    // 检测自己是否为目标
                    if(event.target!=player){
                        return false;

                    }
                    // 获取武将牌上的【文】
                    var cards=
                        player.getExpansions("yun_zhuwen");
                    // 没有【文】
                    if(!cards.length){
                        return false;
                    }
                    // 检测使用的牌是否与【文】同名
                    return cards.some(function(card){
                        return card.name==event.card.name;
                    });
                },

                content:function(){
                    player.draw();
                },
            },
        },
    };

    lib.translate.yun_kesu='克苏';
    lib.translate.yun_kesu_info='觉醒技，准备阶段，若你的‘文’不少于三张，你失去一点体力上限，然后获得技能‘创游’';

    lib.skill.yun_kesu={
        audio:true,
        skillAnimation:true,
        animationColor:"thunder",
        juexingji:true,
        trigger:{
            player:"phaseZhunbeiBegin",
        },
        forced:true,
        filter:function(event,player){
            return player.getExpansions("yun_zhuwen").length>=3;
        },
        content:function(){
            player.awakenSkill("yun_kesu");
            player.loseMaxHp();
            player.addSkill("yun_chuangyou");
        },
    };

    lib.translate.yun_chuangyou='创游';
    lib.translate.yun_chuangyou_info='出牌阶段，你可以将一张‘文’当作任意普通锦囊使用';

    lib.skill.yun_chuangyou={
        audio:true,
        enable:"phaseUse",
        filter:function(event,player){
            // 必须至少有一张“文”
            return player.getExpansions("yun_zhuwen").length>0;
        },
        async content(event,trigger,player){
            // 第一步：选择一张“文”
            var result=await player.chooseButton([
                "创游：选择一张“文”",
                player.getExpansions("yun_zhuwen"),
                "hidden"
            ]).set("filterButton",function(button){
                // 只能选择自己武将牌上的“文”
                return _status.event.player.getExpansions("yun_zhuwen").includes(button.link);
            }).forResult();
            if(!result.bool){
                return;
            }
            var wen=result.links[0];
            // 第二步：整理所有普通锦囊
            var list=[];
            for(var i=0;i<lib.inpile.length;i++){
                var name=lib.inpile[i];
                if(get.type(name)=="trick"){
                    list.push(["锦囊","",name]);
                }
            }
            // 选择一个锦囊
            var result2=await player.chooseButton([
                "创游：选择要使用的锦囊",
                [list,"vcard"]
            ]).set("filterButton",function(button){
                var name=button.link[2];
                // 使用“文”作为实体牌生成虚拟锦囊
                var card=get.autoViewAs({
                    name:name
                },[wen]);
                // 直接检查这个锦囊是否存在可使用目标
                return player.hasUseTarget(card);
            }).forResult();
            if(!result2.bool){
                return;
            }
            var name=result2.links[0][2];
            // 将“文”视为选择的锦囊
            var card=get.autoViewAs({
                name:name
            },[wen]);
            // 正式使用这张锦囊
            await player.chooseUseTarget(card,true);
            // 使用完成后清理“文”
            if(player.getExpansions("yun_zhuwen").includes(wen)){
                await player.loseToDiscardpile(wen);
            }
        },
    };

    //胡晓岚技能组

    lib.translate.yun_suanfu='算赋';
    lib.translate.yun_suanfu_info='当你受到1点伤害后，你可以进行一次判定。若此次判定牌与上一张判定牌的点数保持单调关系，你可以继续判定，直到点数不再保持单调关系。然后你获得此次判定的所有牌';

    
    lib.skill.yun_suanfu = {
        trigger: {
            player: "damageEnd",
        },
        direct: true,

        async content(event, trigger, player) {

            // 每次发动创建一个独立的展示区域编号
            const displayId = "yun_suanfu_" + lib.status.videoId++;

            // 更新所有玩家客户端的判定展示区域
            const updateDisplay = function (card, index, oldCard) {
                game.broadcastAll(function (id, card, index, oldCard) {

                    // 初始化展示区域管理对象
                    if (!_status.yunSuanfuDisplays) {
                        _status.yunSuanfuDisplays = {};
                    }

                    let display = _status.yunSuanfuDisplays[id];

                    // 第一次展示时创建整个展示区域
                    if (!display) {
                        const root = document.createElement("div");

                        root.style.cssText = `
                            position: fixed;
                            left: 50%;
                            bottom: 50%;
                            transform: translateX(-50%);
                            z-index: 1000;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            padding: 10px 16px;
                            border-radius: 12px;
                            background: rgba(0,0,0,0.68);
                            border: 1px solid rgba(255,255,255,0.25);
                            box-shadow: 0 4px 18px rgba(0,0,0,0.35);
                            pointer-events: none;
                            max-width: 90vw;
                        `;

                        // 展示区域标题
                        const title = document.createElement("div");
                        title.innerHTML = "【算赋】连续判定";
                        title.style.cssText = `
                            color: #ffffff;
                            font-size: 16px;
                            font-weight: bold;
                            margin-bottom: 8px;
                            text-shadow: 0 1px 3px #000;

                            width: 180px;
                            min-width: 180px;
                            height: 30px;
                            min-height: 30px;
                            line-height: 30px;
                            text-align: center;
                            white-space: nowrap;
                        `;

                        // 横向排列卡牌的容器
                        const list = document.createElement("div");
                        list.style.cssText = `
                            display: flex;
                            flex-direction: row;
                            align-items: center;
                            justify-content: center;
                            gap: 10px;
                            max-width: 85vw;
                            overflow-x: auto;
                        `;

                        root.appendChild(title);
                        root.appendChild(list);
                        ui.window.appendChild(root);

                        display = {
                            root: root,
                            list: list,
                            slots: [],
                            cards: [],
                        };

                        _status.yunSuanfuDisplays[id] = display;
                    }

                    // 获取当前判定位置
                    let slot = display.slots[index];

                    if (!slot) {
                        slot = document.createElement("div");

                        slot.style.cssText = `
                            position: relative;
                            width: 90px;
                            height: 126px;
                            flex: 0 0 90px;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                        `;

                        display.slots[index] = slot;
                        display.list.appendChild(slot);
                    }

                    // 设置展示牌的尺寸和样式
                    const prepareFakeCard = function (fake) {
                        fake.classList.add("yun-suanfu-fake-card");

                        fake.style.cssText += `
                            position: relative;
                            left: auto;
                            top: auto;
                            width: 90px;
                            height: 126px;
                            min-width: 90px;
                            max-width: 90px;
                            min-height: 126px;
                            max-height: 126px;
                            box-sizing: border-box;
                            margin: 0;
                            flex: 0 0 90px;
                        `;
                    };

                    // 创建最终判定牌的展示副本
                    const addFinalCard = function () {
                        const fake = game.createFakeCards(card)[0];

                        prepareFakeCard(fake);
                        slot.appendChild(fake);
                        display.cards.push(fake);

                        // 新牌翻转进入展示位置
                        if (typeof fake.animate == "function") {
                            fake.animate(
                                [
                                    {
                                        opacity: 0,
                                        transform: "translateY(-18px) rotateY(90deg) scale(0.85)",
                                    },
                                    {
                                        opacity: 1,
                                        transform: "translateY(0) rotateY(0deg) scale(1)",
                                    },
                                ],
                                {
                                    duration: 420,
                                    easing: "ease-out",
                                }
                            );
                        }
                    };

                    // 如果存在原判定牌，先展示原牌，再动画替换
                    if (oldCard) {
                        const oldFake = game.createFakeCards(oldCard)[0];

                        prepareFakeCard(oldFake);
                        slot.appendChild(oldFake);
                        display.cards.push(oldFake);

                        // 原牌短暂停留后淡出
                        if (typeof oldFake.animate == "function") {
                            const animation = oldFake.animate(
                                [
                                    {
                                        opacity: 1,
                                        transform: "rotateY(0deg) scale(1)",
                                    },
                                    {
                                        opacity: 0,
                                        transform: "rotateY(-90deg) scale(0.85)",
                                    },
                                ],
                                {
                                    duration: 220,
                                    delay: 180,
                                    easing: "ease-in",
                                    fill: "forwards",
                                }
                            );

                            animation.onfinish = function () {
                                game.deleteFakeCards(oldFake);
                                display.cards.remove(oldFake);

                                // 原牌离场后，最终判定牌进入同一位置
                                addFinalCard();
                            };
                        }
                        else {
                            // 兼容不支持动画的情况
                            game.deleteFakeCards(oldFake);
                            display.cards.remove(oldFake);
                            addFinalCard();
                        }
                    }
                    else {
                        // 普通判定：直接增加一张新牌
                        addFinalCard();
                    }

                }, displayId, card, index, oldCard || null);
            };

            // 关闭展示区域并清理展示用的假牌
            const closeDisplay = function () {
                game.broadcastAll(function (id) {
                    const display = _status.yunSuanfuDisplays?.[id];

                    if (!display) return;

                    // 删除所有展示用的假牌
                    game.deleteFakeCards(display.cards);

                    // 收起展示区域
                    if (typeof display.root.animate == "function") {
                        const animation = display.root.animate(
                            [
                                {
                                    opacity: 1,
                                    transform: "translate(-50%, 0)",
                                },
                                {
                                    opacity: 0,
                                    transform: "translate(-50%, 15px)",
                                },
                            ],
                            {
                                duration: 300,
                                easing: "ease-in",
                                fill: "forwards",
                            }
                        );

                        animation.onfinish = function () {
                            display.root.remove();
                        };
                    }
                    else {
                        display.root.remove();
                    }

                    delete _status.yunSuanfuDisplays[id];

                }, displayId);
            };

            for (let i = 0; i < trigger.num; i++) {

                const useSkill = await player.chooseControl("发动", "不发动")
                    .set("prompt", "是否发动【算赋】？")
                    .set("ai", function () {
                        return "发动";
                    })
                    .forResult();

                if (useSkill.control != "发动") continue;

                // 本轮符合收集规则的牌
                event.cards = [];

                // 本轮所有判定结果
                event.judgeCards = [];

                event.direction = 0;

                while (true) {

                    const judgeEvent = player.judge(function (card) {
                        return 1;
                    });

                    // 等待本次判定及所有改判效果完成
                    const result = await judgeEvent.forResult();

                    if (!result?.card) break;

                    const card = result.card;

                    // 记录所有最终判定结果
                    event.judgeCards.push(card);

                    // 从判定事件中寻找原判定牌
                    // 如果没有改判，通常不会存在与最终结果不同的牌
                    const oldCard = judgeEvent.orderingCards?.find(function (current) {
                        return current !== card;
                    }) || null;

                    // 实时更新全体玩家的展示区域
                    updateDisplay(card, event.judgeCards.length - 1, oldCard);

                    // 保留原有的点数趋势判断
                    if (event.cards.length == 0) {
                        event.cards.push(card);
                    }
                    else {
                        const last = event.cards[event.cards.length - 1];
                        const lastNumber = get.number(last);
                        const currentNumber = get.number(card);

                        // 第一次出现不同点数时确定趋势
                        if (event.direction == 0) {
                            if (currentNumber > lastNumber) {
                                event.direction = 1;
                            }
                            else if (currentNumber < lastNumber) {
                                event.direction = -1;
                            }

                            event.cards.push(card);
                        }

                        // 递增趋势：允许相等或增加
                        else if (event.direction == 1) {
                            if (currentNumber < lastNumber) {
                                break;
                            }

                            event.cards.push(card);
                        }

                        // 递减趋势：允许相等或减少
                        else if (event.direction == -1) {
                            if (currentNumber > lastNumber) {
                                break;
                            }

                            event.cards.push(card);
                        }
                    }

                    const again = await player.chooseControl("继续判定", "停止判定")
                        .set("prompt", "是否继续发动【算赋】？")
                        .set("ai", function () {
                            return "继续判定";
                        })
                        .forResult();

                    if (again.control != "继续判定") break;
                }

                // 等待最后一次改判动画完成
                await game.delay(0.7);

                // 只获得符合单调规则且仍在弃牌堆中的牌
                if (event.cards.length) {
                    const gainCards = event.cards.filterInD("d");

                    if (gainCards.length) {
                        await player.gain(gainCards, "gain2");
                    }
                }

                // 获得牌后再收起展示区域
                await game.delay(0.3);
                closeDisplay();
            }
        },
    };


    lib.translate.yun_yiqu='易取';
    lib.translate.yun_yiqu_info='你的回合外，当有牌因弃置或判定而进入弃牌堆时，你可以用一张相同点数的牌替换之';

    lib.skill.yun_yiqu={
        group:[
            "yun_yiqu_discard",
            "yun_yiqu_judge",
        ],
        subSkill:{
            discard:{
                trigger:{
                    global:"loseAfter",
                },
                direct:true,
                filter(event,player){
                    // 只在自己的回合外触发
                    if(_status.currentPhase==player){
                        return false;
                    }
                    // 必须是因弃置而失去的牌
                    if(event.type!="discard"){
                        return false;
                    }
                    if(event.getlx===false){
                        return false;
                    }
                    let cards=event.cards.slice(0);
                    // 排除自己失去的牌
                    let evt=event.getl(player);
                    if(evt&&evt.cards){
                        cards.removeArray(evt.cards);
                    }
                    // 必须有牌真正进入弃牌堆，且自己有相同点数的牌
                    return cards.some(card=>{
                        return get.position(card,true)=="d"&&player.countCards("he",mycard=>{
                            return get.number(mycard)==get.number(card);
                        })>0;
                    });
                },
                async content(event,trigger,player){
                    let cards=trigger.cards.slice(0);
                    // 排除自己失去的牌
                    let evt=trigger.getl(player);
                    if(evt&&evt.cards){
                        cards.removeArray(evt.cards);
                    }
                    // 筛选真正进入弃牌堆且自己有同点数牌的牌
                    cards=cards.filter(card=>{
                        return get.position(card,true)=="d"&&player.countCards("he",mycard=>{
                            return get.number(mycard)==get.number(card);
                        })>0;
                    });
                    if(!cards.length){
                        return;
                    }
                    // 选择要替换的弃牌
                    let result=await player.chooseButton([
                        "【易取】：选择要替换的牌",
                        cards,
                    ]).set("ai",button=>{
                        return get.value(button.link,"raw");
                    }).forResult();
                    if(!result.bool){
                        return;
                    }
                    let card=result.links[0];
                    // 选择自己的一张相同点数的牌
                    let replace=await player.chooseCard(
                        "he",
                        "选择一张与"+get.translation(card)+"点数相同的牌替换之",
                        (mycard)=>{
                            return get.number(mycard)==get.number(card);
                        }
                    ).set("ai",mycard=>{
                        return -get.value(mycard,"raw");
                    }).forResult();
                    if(!replace.bool){
                        return;
                    }
                    player.logSkill("yun_yiqu");
                    // 将自己的牌弃置，然后获得原牌
                    await player.discard(replace.cards);
                    await player.gain(card,"gain2");
                },
                sub:true,
                sourceSkill:"yun_yiqu",
            },
            judge:{
                trigger:{
                    global:"cardsDiscardAfter",
                },
                direct:true,
                filter(event,player){
                    // 只在自己的回合外触发
                    if(_status.currentPhase==player){
                        return false;
                    }
                    // 必须是判定导致的弃牌
                    let evt=event.getParent().relatedEvent;
                    if(!evt||evt.name!="judge"){
                        return false;
                    }
                    // 自己的判定不触发
                    if(evt.player==player){
                        return false;
                    }
                    if(!event.cards||!event.cards.length){
                        return false;
                    }
                    return event.cards.some(card=>{
                        return get.position(card,true)=="d"&&player.countCards("he",mycard=>{
                            return get.number(mycard)==get.number(card);
                        })>0;
                    });
                },
                async content(event,trigger,player){
                    let cards=trigger.cards.filter(card=>{
                        return get.position(card,true)=="d"&&player.countCards("he",mycard=>{
                            return get.number(mycard)==get.number(card);
                        })>0;
                    });
                    if(!cards.length){
                        return;
                    }
                    // 选择要替换的判定牌
                    let result=await player.chooseButton([
                        "【易取】：选择要替换的牌",
                        cards,
                    ]).set("ai",button=>{
                        return get.value(button.link,"raw");
                    }).forResult();
                    if(!result.bool){
                        return;
                    }
                    let card=result.links[0];
                    // 选择自己的一张相同点数的牌
                    let replace=await player.chooseCard(
                        "he",
                        "选择一张与"+get.translation(card)+"点数相同的牌替换之",
                        (mycard)=>{
                            return get.number(mycard)==get.number(card);
                        }
                    ).set("ai",mycard=>{
                        return -get.value(mycard,"raw");
                    }).forResult();
                    if(!replace.bool){
                        return;
                    }
                    player.logSkill("yun_yiqu");
                    // 将自己的牌弃置，然后获得原判定牌
                    await player.discard(replace.cards);
                    await player.gain(card,"gain2");
                },
                sub:true,
                sourceSkill:"yun_yiqu",
            },
        },
    };

    //李丙杰技能组

    lib.translate.yun_chaoqian='超前';
    lib.translate.yun_chaoqian_info='当你于回合外不因拼点失去手牌后，你可以与攻击范围内的一名角色拼点，若你赢，你对其造成一点伤害，若你没赢，其对你造成一点伤害';

    lib.skill.yun_chaoqian={
        trigger:{
            player:"loseAfter",
        },
        direct:true,
        filter(event,player){
            if(_status.currentPhase==player){
                return false;
            }
            const evt=event.getl(player);
            if(!evt||!evt.hs||!evt.hs.length){
                return false;
            }
            if(event.type=="compare"||event.type=="pindian"){
                return false;
            }
            return game.hasPlayer(target=>{
                return target!=player&&target.isIn()&&player.inRange(target)&&target.countCards("h");
            });
        },
        async cost(event,trigger,player){
            const result=await player.chooseBool("是否发动【超前】？")
                .set("ai",()=>{
                    const player=get.player();
                    return game.hasPlayer(target=>{
                        return target!=player&&target.isIn()&&player.inRange(target)&&target.countCards("h")&&get.attitude(player,target)<0;
                    });
                })
                .forResult();

            if(!result.bool){
                return;
            }

            event.result={
                bool:true,
            };
        },
        async content(event,trigger,player){
            const result=await player.chooseTarget(
                "超前：选择一名角色与其拼点",
                (card,player,target)=>{
                    return target!=player&&target.isIn()&&player.inRange(target)&&target.countCards("h");
                }
            ).set("ai",target=>{
                return get.attitude(get.player(),target)<0;
            }).forResult();

            if(!result.bool||!result.targets||!result.targets.length){
                return;
            }

            const target=result.targets[0];
            player.logSkill("yun_chaoqian",target);
            const compare=await player.chooseToCompare(target).forResult();
            if(compare.bool){
                await target.damage();
            }
            else{
                await player.damage();
            }
        },
        ai:{
            threaten:1.2,
        },
        "_priority":0,
    };

    lib.translate.yun_bupi='不疲';
    lib.translate.yun_bupi_info='每轮限一次，其他角色的回合结束后，若你于此回合内造成过伤害，你可以执行一个额外的回合';

    lib.skill.yun_bupi={
        trigger:{
            global:"phaseAfter",
        },
        round:1,
        direct:true,
        filter(event,player){
            if(event.player==player){
                return false;
            }
            return player.hasHistory("sourceDamage",evt=>{
                return evt.getParent("phase")==event;
            });
        },
        content(){
            "step 0";
            player.chooseControl("发动","不发动")
                .set("prompt","不疲：是否执行一个额外回合？")
                .set("ai",()=> "发动");
            "step 1";
            if(result.control=="发动"){
                player.insertPhase();
            }
        },
        "_priority":0,
    };


    console.log("【郧阳扩展】第三组技能文件加载成功");
})();