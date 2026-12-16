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
    // 第一组武将技能
    // ==================================

    //王威技能组
    lib.skill.yun_wuquan={
        forced:true,
        locked:true,
        trigger:{
            global:'useCardToTarget',
        },
        filter:function(event,player){
            if (!event.targets) return false;
            if (event.player == player) return false;
            if (event.targets.contains(player)) return false;
            if (get.info(event.card).multitarget) return false;
            var type = get.type(event.card);
            if (type != 'basic' && type != 'trick') return false;
            if (event.targets.length !== 1) return false;
            var from = event.player;
            var to   = player;
            // 攻击范围 = 武器范围 + 坐骑修正等；这里直接用 get.distance 的“攻击距离”计算
            if (get.distance(from, to, 'attack') > from.getAttackRange()) return false;
            return true;
        },
        content:function(){
            trigger.getParent().targets.add(player);
            trigger.player.line(player, 'green');
        },
    };

    lib.translate.yun_wuquan='无权';
    lib.translate.yun_wuquan_info='锁定技，当其他角色成为基本牌或普通锦囊牌的唯一目标时，若你在牌的使用者攻击范围内，你也成为此牌目标';

    lib.skill.yun_gongxuan={
        enable:"phaseUse",
        usable:1,
        filter(event, player) {
            return game.hasPlayer(current => current.countCards("h") > 0);
        },
        filterTarget(card, player, target) {
            return target.countCards("h") > 0;
        },
        selectTarget: -1,
        multitarget: true,
        multiline: true,
        async content(event, trigger, player) {
            /* 1. 找出所有有手牌的人（按 seat 顺序，可自己加过滤条件） */
            const targetsOL = game.filterPlayer(cur => cur.countCards('h') > 0).sortBySeat();

            /* 2. 如果没人有手牌，技能直接结束 */
            if (!targetsOL.length) return;

            /* 3. 所有人同时选 1 张手牌（true = 必须选） */
            const next = player.chooseCardOL(targetsOL, 'h', true, '技能“公选”：展示一张手牌');
            next._args.remove('glow_result');          // 去掉客户端高亮提示
            const resultAll = await next.forResult();

            /* 4. 如果有人取消，技能结束 */
            if (!resultAll) return;

            /* 5. 一次性展示所有牌 ---------- */
            const cards = [];                           // 最终要展示的所有牌
            for (let r of resultAll) cards.addArray(r.cards);

            // 一次性把 cards 亮给所有人看，用 player 或者任意一名角色都行
            await player.showCards(cards, '技能“公选”：展示的手牌');
            
            /* 6. 计算最大点数 ---------- */
            const max = cards.map(i => get.number(i)).maxBy(i => i);

            /* 7. 找出所有点数为 max 的角色（可能不止 1 个） */
            const maxNumPlayers = targetsOL.filter((cur, idx) => {
                // resultAll[idx] 对应的就是 targetsOL[idx] 的选牌结果
                return resultAll[idx] && resultAll[idx].cards.some(card => get.number(card) === max);
            });

            /* 8. 所有点数最大的角色获得【无权】，本轮结束时移除 */
            const winners = targetsOL.filter((cur, idx) =>
                resultAll[idx] && resultAll[idx].cards.some(card => get.number(card) === max)
            );

            winners.forEach(winner => {
                    winner.addTempSkill("yun_wuquan", { global: "roundEnd" });
            });
        }
    };

    lib.translate.yun_gongxuan='公选';
    lib.translate.yun_gongxuan_info='出牌阶段限一次，你可以令所有角色展示一张手牌，点数最大的角色获得技能“无权”（锁定技，当其他角色成为基本牌或普通锦囊牌的唯一目标时，若你在牌的使用者攻击范围内，你也成为此牌目标）直至本轮结束';

    lib.skill.yun_zishi={
        // 【修改】主技能只监听这一个时机
        trigger:{
            player:"useCardToPlayered",
        },
        // 绑定子技能
        group:["yun_zishi_clear"],
        // 保留你原来的设置
        subActive:true,
        filter:function(event,player,name){
            if(player.storage.yun_zishi_used) return false;
            if(!player.isPhaseUsing()) return false;
            if(event.card.name!="sha") return false;
            if(event.targets.length!==1) return false;
            return player.hasCard(function(card){
                return get.type(card)==="equip";
            },"he");
        },

        content:function(){
            "step 0";
            var target=trigger.target;

            player.chooseCard(
                "自恃：是否交给 "+get.translation(target)+" 任意数量的装备牌？",
                [1,Infinity],
                function(card){
                    return get.type(card)==="equip";
                },
                "he"
            ).set("ai",function(card){
                var player=_status.event.player;
                var target=_status.event.getParent().target;
                if(get.attitude(player,target)<0){
                    return 1;
                }
                return 0;
            });

            "step 1";
            if(result.bool&&result.cards.length){
                player.storage.yun_zishi_used=true;

                var target=trigger.target;
                var cards=result.cards;

                player.give(cards,target);

                var cardUse=trigger.getParent();
                if(typeof cardUse.baseDamage!=="number"){
                    cardUse.baseDamage=1;
                }
                cardUse.baseDamage+=cards.length;

                player.logSkill("yun_zishi",target);
            }
        },
        "_priority":0,
    };
    // ==================================
    // 自恃：子技能，清除使用次数标记
    // ==================================
    lib.skill.yun_zishi_clear={
        trigger:{
            player:"phaseUseAfter",
        },
        forced:true,
        popup:false,
        forcedLog:false,

        filter:function(event,player){
            return player.storage.yun_zishi_used===true;
        },

        content:function(){
            delete player.storage.yun_zishi_used;
        },

        // 标明其所属主技能
        sub:true,
        sourceSkill:"yun_zishi",
    };

    lib.translate.yun_zishi="自恃";
    lib.translate.yun_zishi_info="出牌阶段限一次，当你使用【杀】指定唯一目标后，你可以交给目标角色任意数量张装备牌，若如此做，此【杀】伤害+X(X为你此次交给其的装备牌数量)";

    lib.skill.yun_duoqi={
        zhuSkill: true, // 声明为主公技
        unique: true, 
        // 监听全局所有会导致装备区卡牌变动的时机
        trigger: {
            global: ["loseAfter", "equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"] 
        },
        
        filter: function(event, player) {
            return game.hasPlayer(function(current) {
                if (current === player) return false;             // 排除自己
                if (current.group !== player.group) return false; // 必须是同势力队友
                var evt = event.getl(current);
                // 【修改】去掉了“必须进弃牌堆”的过滤。只要他的装备区（es）失去了牌，就满足触发条件
                return evt && evt.es && evt.es.length > 0;
            });
        },
        
        content: function() {
            "step 0"
            // 找到失去装备的同势力队友们
            var targets = game.filterPlayer(function(current) {
                if (current === player) return false;
                if (current.group !== player.group) return false;
                var evt = trigger.getl(current);
                return evt && evt.es && evt.es.length > 0;
            });
            
            if (targets.length === 0) {
                event.finish();
                return;
            }
            
            // 【修改】直接收集该队友失去的全部装备牌，不管它们现在在哪里
            var cards = [];
            for (var i = 0; i < targets.length; i++) {
                var evt = trigger.getl(targets[i]);
                if (evt && evt.es) {
                    // 【解释】直接用 concat 将失去的装备卡全部打包，不再进行位置校验
                    cards.addArray(evt.es); 
                }
            }
            
            if (cards.length === 0) {
                event.finish();
                return;
            }
            
            event.targets = targets; // 暂存目标
            
            // 呼出卡牌选择面板，让主公挑选想夺取哪张
            player.chooseButton(["夺器：选择要获得的装备牌", cards], [1, cards.length])
            .set("ai", function(button) {
                return get.value(button.link, _status.event.player, "raw");
            });
            
            "step 1"
            if (result.bool) {
                player.logSkill('yun_duoqi', event.targets);
                // 【核心解释】player.gain 具有极高优先级。
                // 哪怕这张牌此时在敌人的手牌里、或者已经被丢进了弃牌堆，主公都会强行将其“夺取”并拉入自己手牌中。
                player.gain(result.links, "gain2", "log");
            }
        }
    };

    lib.translate.yun_duoqi='夺器';
    lib.translate.yun_duoqi_info='主公技，与你同势力的其他角色失去装备区里的牌时，你可以获得之';

    //胡卓凡技能组

    lib.skill.yun_touchou={
        trigger:{
            global:"phaseZhunbeiBegin",
        },

        filter(event,player){
            return event.player!=player&&player.countCards("h")>0;
        },

        content(){
            "step 0"
            // 弃置一张手牌
            player.chooseToDiscard(true,"弃一张手牌",1,"h");

            "step 1"
            if(!result.bool){
                event.finish();
                return;
            }

            // 记录弃置的牌
            event.discardCard=result.cards[0];

            // 统一使用二级类型进行判断
            // 普通锦囊牌和延时锦囊牌均按锦囊牌处理
            event.discardType=get.type2(event.discardCard,false);

            const typeMap={
                basic:"基本牌",
                trick:"锦囊牌",
                equip:"装备牌",
            };

            event.typeText=typeMap[event.discardType]||"牌";

            // 记录目标角色
            event.target=trigger.player;

            // 令目标角色选择交牌或受到伤害
            event.target.chooseControl(
                "交一张"+event.typeText,
                "受到 1 点伤害"
            ).set(
                "prompt",
                get.translation(player)+"发动了“头筹”，请选择一项"
            );

            "step 2"
            if(result.control==="受到 1 点伤害"){
                event.target.damage(1);
                event.finish();
            }
            else{
                event.target.chooseCard(
                    "he",
                    1,
                    "请选择一张"+event.typeText+"交给"+get.translation(player),
                    function(card){
                        // 使用二级类型比较，兼容延时锦囊牌
                        return get.type2(card,false)===_status.event.discardType;
                    }
                ).set(
                    "discardType",
                    event.discardType
                ).set(
                    "ai",
                    get.unuseful2
                );
            }

            "step 3"
            if(result.bool&&result.cards&&result.cards.length){
                // 目标角色交出符合类型的牌
                event.target.give(result.cards,player);
            }
            else{
                // 无法交牌则受到一点伤害
                event.target.damage(1);
            }
        },
    };

    lib.translate.yun_touchou="头筹";
    lib.translate.yun_touchou_info="其他角色的准备阶段，你可以弃置一张手牌，令该角色选择一项：1.交给你一张与弃置牌类型相同的牌；2.你对其造成一点伤害";


    //高跃嘉技能组

    
    lib.skill.yun_banzhi = {
        trigger: {
            player: "phaseZhunbeiBegin"
        },

        filter: function(event, player) {
            // 场上必须存在至少一名有手牌的角色
            return game.hasPlayer(function(current) {
                return current.countCards("h") > 0;
            });
        },

        content: function() {
            "step 0"
            // 1. 询问是否发动技能
            player.chooseBool("是否发动【班制】令所有有手牌的角色展示一张手牌？")
                .set("frequent", true);

            "step 1"
            if (result.bool) {
                game.log(player, "发动了", "#g【班制】");

                // 获取所有有手牌的角色，并按照座次排序
                event.targets = game.filterPlayer(function(current) {
                    return current.countCards("h") > 0;
                }).sortBySeat();

                // 保存展示信息
                event.dict = [];
                event.num = 0;
            } else {
                event.finish();
            }

            "step 2"
            // 2. 依次令所有有手牌的角色选择一张手牌
            if (event.num < event.targets.length) {
                var current = event.targets[event.num];

                current.chooseCard("h", true, "请展示一张手牌用于【班制】比点")
                    .set("ai", function(card) {
                        // AI倾向于选择点数较大的牌
                        return get.number(card);
                    });
            } else {
                // 所有人选择完毕，进入统一展示阶段
                event.goto(4);
            }

            "step 3"
            // 记录当前角色选择的牌
            if (result.bool && result.cards && result.cards.length > 0) {
                var card = result.cards[0];
                var current = event.targets[event.num];

                event.dict.push({
                    player: current,
                    card: card,
                    num: get.number(card)
                });
            }

            event.num++;
            event.goto(2);

            "step 4"
            // 3. 计算最大点数，并整理统一展示所需的数据
            var cardsToShow = [];
            var playersToShow = [];

            var max_num = -1;

            for (var i = 0; i < event.dict.length; i++) {
                var info = event.dict[i];

                cardsToShow.push(info.card);
                playersToShow.push(info.player);

                if (info.num > max_num) {
                    max_num = info.num;
                }
            }

            // 找出所有最大点数的角色
            event.max_targets = [];

            for (var i = 0; i < event.dict.length; i++) {
                if (event.dict[i].num === max_num) {
                    event.max_targets.push(event.dict[i].player);
                }
            }

            event.max_targets.sortBySeat();

            // 4. 为统一展示界面生成唯一编号
            event.videoId = lib.status.videoId++;

            // 生成全局提示条的唯一编号
            event.noticeId = "yun_banzhi_notice_" + event.videoId;

            // 整理所有目标角色的名称
            var targetNames = [];

            for (var i = 0; i < event.max_targets.length; i++) {
                targetNames.push(get.translation(event.max_targets[i]));
            }

            // 在所有客户端创建全局提示条
            game.broadcastAll(function(id, text) {
                // 如果提示条不存在，就创建一个
                var node = document.getElementById(id);

                if (!node) {
                    node = document.createElement("div");
                    node.id = id;

                    // 设置提示条样式
                    node.style.cssText = [
                        "position:fixed",
                        "top:30%",
                        "left:50%",
                        "transform:translateX(-50%)",
                        "z-index:99999",
                        "min-width:260px",
                        "max-width:80vw",
                        "padding:12px 24px",
                        "border:2px solid #d6b46a",
                        "border-radius:8px",
                        "background:rgba(25,25,25,0.92)",
                        "color:#ffffff",
                        "font-size:18px",
                        "font-weight:bold",
                        "text-align:center",
                        "line-height:1.7",
                        "white-space:pre-line",
                        "box-shadow:0 3px 12px rgba(0,0,0,0.5)",
                        "pointer-events:none"
                    ].join(";");

                    document.body.appendChild(node);
                }

                // 更新提示内容
                node.textContent = text;
            }, event.noticeId,
                "【班制】目标确认\n以下角色成为本次技能目标：\n" +
                targetNames.join("、") 
            );

            // 在所有客户端创建统一展示界面
            game.broadcastAll(function(players, cards, id, source) {
                // 使用引擎原生方式创建卡牌展示界面
                var dialog = ui.create.dialog(
                    get.translation(source) + "发动了【班制】——展示所有手牌",
                    cards
                );

                dialog.videoId = id;

                // 为每张牌标注对应角色的名称
                for (var i = 0; i < players.length; i++) {
                    var name = get.translation(players[i]);

                    if (dialog.buttons[i]) {
                        var info = dialog.buttons[i].querySelector(".info");

                        if (info) {
                            // 不覆盖原有卡牌信息，只追加角色名称
                            info.insertAdjacentHTML("beforeend", "<br>" + name);
                        }
                    }
                }
            }, playersToShow, cardsToShow, event.videoId, player);

            // 5. 全场提示最大点数的角色
            game.log(
                "#g【班制】",
                "展示的手牌点数最大（",
                "#y" + max_num + "点",
                "），以下角色成为目标：",
                event.max_targets
            );

            // 保存并添加目标角色的头像高亮
            game.broadcastAll(function(targets, source) {
                targets.forEach(function(target) {
                    // 保存原来的头像样式
                    target._yun_banzhi_old_outline = target.style.outline;
                    target._yun_banzhi_old_outlineOffset = target.style.outlineOffset;

                    // 添加绿色轮廓
                    target.style.outline = "3px solid #00ff66";
                    target.style.outlineOffset = "2px";

                    // 弹出提示并添加连线
                    target.popup("班制目标");
                    source.line(target, "green");
                });
            }, event.max_targets, player);

            // 初始化目标角色结算计数器
            event.target_num = 0;

            // 等待约5秒
            game.delayx(5);

            "step 5"
            // 6. 关闭统一展示界面
            game.broadcastAll("closeDialog", event.videoId);

            // 目标角色依次进行选择
            if (event.target_num < event.max_targets.length) {
                var target = event.max_targets[event.target_num];

                // 获取当前执行角色名称
                var currentName = get.translation(target);

                // 将当前角色切换为橙色，其他目标仍然保持绿色
                game.broadcastAll(function(targets, current, id, text) {
                    targets.forEach(function(target) {
                        if (target === current) {
                            // 当前执行角色：橙色高亮
                            target.style.outline = "3px solid #ff9800";
                            target.style.outlineOffset = "3px";

                            target.popup("当前执行【班制】");
                        } else {
                            // 其他目标角色：保持绿色高亮
                            target.style.outline = "3px solid #00ff66";
                            target.style.outlineOffset = "2px";
                        }
                    });

                    // 更新全场提示
                    var node = document.getElementById(id);

                    if (node) {
                        node.textContent = text;
                    }
                }, event.max_targets, target, event.noticeId,
                    "【班制】当前执行角色：" + currentName +
                    "\n请该角色选择执行方式"
                );

                var x = target.getDamagedHp();
                event.x_val = x;

                var y = x + 1;

                var prompt1 = "失去1点体力，获得" + y + "名角色各一张牌，然后各还一张";
                var prompt2 = "令" + get.translation(player) + "摸" + x + "张牌";

                target.chooseControl("opt1", "opt2")
                    .set("choiceList", [prompt1, prompt2])
                    .set("ai", function() {
                        // 目标AI抉择逻辑
                        var att = get.attitude(
                            _status.event.player,
                            _status.event.skillOwner
                        );

                        if (_status.event.x_val === 0) return "opt2";
                        if (att > 0) return "opt2";
                        if (_status.event.player.hp > 1) return "opt1";

                        return "opt2";
                    })
                    .set("x_val", x)
                    .set("skillOwner", player)
                    .set("prompt", "请选择执行一项");
            } else {
                // 所有目标结算完毕
                event.goto(13);
            }

            "step 6"
            // 7. 根据目标角色的选择执行相应效果
            var target = event.max_targets[event.target_num];
            var x = event.x_val;
            var y = x + 1;

            if (result.control === "opt1") {
                // 向所有客户端公布当前角色的选择
                game.broadcastAll(function(id, text) {
                    var node = document.getElementById(id);

                    if (node) {
                        node.textContent = text;
                    }
                }, event.noticeId,
                    "【班制】执行结果\n" +
                    get.translation(target) +
                    "选择了方案一：失去1点体力，获得其他角色的牌，然后各还一张。"
                );

                game.log(target, "选择了第一项");

                // 失去1点体力
                target.loseHp(1);

                // 统计其他有牌角色的数量
                var valid_num = game.filterPlayer(function(current) {
                    return current !== target && current.countCards("he") > 0;
                }).length;

                var select_num = Math.min(y, valid_num);

                if (select_num > 0) {
                    target.chooseTarget(
                        true,
                        "选择" + select_num + "名角色，各获得其一张牌（稍后各还一张）",
                        select_num,
                        function(card, player, current) {
                            return current !== player && current.countCards("he") > 0;
                        }
                    ).set("ai", function(current) {
                        // 优先选择敌方角色
                        return get.attitude(_status.event.player, current) < 0 ? 1 : 0;
                    });
                } else {
                    // 没有角色可以被抢牌
                    event.goto(12);
                }
            } else {
                // 向所有客户端公布当前角色的选择
                game.broadcastAll(function(id, text) {
                    var node = document.getElementById(id);

                    if (node) {
                        node.textContent = text;
                    }
                }, event.noticeId,
                    "【班制】执行结果\n" +
                    get.translation(target) +
                    "选择了方案二：令" +
                    get.translation(player) +
                    "摸" + x + "张牌。"
                );

                game.log(target, "选择了", "#y第二项");

                if (x > 0) {
                    player.draw(x);
                }

                // 稍作停顿，让全场能够看清选择结果
                game.delayx(3);

                event.goto(12);
            }

            "step 7"
            // 8. 记录需要获得牌的角色
            if (result.bool && result.targets) {
                event.stolen_targets = result.targets.sortBySeat();
                event.stolen_idx = 0;

                game.log(
                    event.max_targets[event.target_num],
                    "选择了",
                    event.stolen_targets
                );
            } else {
                event.goto(12);
            }

            "step 8"
            // 9. 依次获得其他角色的牌
            if (event.stolen_idx < event.stolen_targets.length) {
                var target = event.max_targets[event.target_num];
                var current_stolen = event.stolen_targets[event.stolen_idx];

                if (current_stolen.countCards("he") > 0) {
                    target.gainPlayerCard(current_stolen, "he", true);
                }
            } else {
                // 抢牌结束，准备还牌
                event.stolen_idx = 0;
                event.goto(10);
            }

            "step 9"
            // 继续抢下一名角色的牌
            event.stolen_idx++;
            event.goto(8);

            "step 10"
            // 10. 依次将牌还给对应角色
            if (event.stolen_idx < event.stolen_targets.length) {
                var target = event.max_targets[event.target_num];
                var current_stolen = event.stolen_targets[event.stolen_idx];

                if (target.countCards("he") > 0) {
                    target.chooseCard(
                        "he",
                        true,
                        "请选择还给 " + get.translation(current_stolen) + " 的一张牌"
                    ).set("ai", function(card) {
                        // 给队友还价值较高的牌，给敌人还价值较低的牌
                        var att = get.attitude(
                            _status.event.player,
                            _status.event.target
                        );

                        return att > 0 ? 10 - get.value(card) : -get.value(card);
                    }).set("target", current_stolen);
                } else {
                    // 没有牌可还，跳过该角色
                    event.stolen_idx++;
                    event.goto(10);
                }
            } else {
                // 全部还牌结束
                event.goto(12);
            }

            "step 11"
            // 11. 将选择的牌交还给对应角色
            if (result.bool && result.cards && result.cards.length > 0) {
                var target = event.max_targets[event.target_num];
                var current_stolen = event.stolen_targets[event.stolen_idx];

                target.give(result.cards, current_stolen);
            }

            event.stolen_idx++;
            event.goto(10);

            "step 12"
            // 当前目标角色结算完毕
            event.target_num++;

            if (event.target_num < event.max_targets.length) {
                // 继续结算下一个最大点数角色
                event.goto(5);
            } else {
                // 所有目标结算结束
                event.goto(13);
            }

            "step 13"
            // 12. 恢复所有目标角色原来的头像样式
            game.broadcastAll(function(targets) {
                targets.forEach(function(target) {
                    target.style.outline =
                        target._yun_banzhi_old_outline || "";

                    target.style.outlineOffset =
                        target._yun_banzhi_old_outlineOffset || "";

                    delete target._yun_banzhi_old_outline;
                    delete target._yun_banzhi_old_outlineOffset;
                });
            }, event.max_targets);

            // 关闭所有客户端的全局提示条
            game.broadcastAll(function(id) {
                var node = document.getElementById(id);

                if (node && node.parentNode) {
                    node.parentNode.removeChild(node);
                }
            }, event.noticeId);

            event.finish();
        }
    };


    lib.translate.yun_banzhi='班制';
    lib.translate.yun_banzhi_info='准备阶段限一次，你可以令所有角色展示一张手牌，点数最大的角色选择一项执行：1.失去一点体力，获得X名角色各一张牌，然后依次还给这些角色各一张牌；2.令你摸X张牌（X为目标角色已损失的体力值）';

    lib.skill.yun_fujia={
        trigger:{
            player:'phaseZhunbeiBegin'
        },
        filter(event,player){
            if(event.player == player && player.countCards("he")>0 && player.hp<player.maxHp){
                return true;
            }
            else{
                return false;
            }
        },
        forced:false,
        content:function(){
            'step 0'
            player.chooseToDiscard(1,'he',false).set('prompt','请弃置一张牌');

            'step 1'
            if (!result.bool) {
                event.finish();
                return;
            }
            player.chooseTarget(
                [1, player.maxHp - player.hp],
                true,
                '请选择至多' + (player.maxHp - player.hp) + '名有装备的角色',
                function (card, player, target) {
                    return target.countCards('e') > 0;
                }
            ).set('ai', function (target) {
                // AI：优先选装备多且对自己态度差的人
                return target.countCards('e') * (1 - get.attitude(player, target));
            });

            'step 2'
            if (!result.bool || !result.targets.length) {
                event.finish();
                return;
            }
            // 按逆时针座次重新排序
            var order = game.players.slice(0);
            var index = order.indexOf(player);
            order = order.concat(order);
            order = order.slice(index, index + order.length / 2);
            event.targets = order.filter(function (tar) {
                return result.targets.includes(tar);
            });
            event.num = 0;
            event.goto(3);   // 跳到 step 3 开始逐个拿牌

            'step 3'
            var target = event.targets[event.num];
            player.choosePlayerCard(
                target,
                'e',
                true,
                1,
                '请选择一张' + get.translation(target) + '的装备牌并获取'
            ).set('ai', function (button) {
                return get.value(button.link);        // AI 拿价值最高的
            });

            'step 4'
            if (result.bool && result.links && result.links.length) {
                player.gain(result.links, 'gain2');
                game.log(player, '获得了', result.links);
            }
            event.num++;
            if (event.num < event.targets.length) {
                event.goto(3);   // 还有下一位，继续挑装备
            }
        }
    };

    lib.translate.yun_fujia='富甲';
    lib.translate.yun_fujia_info='准备阶段，你可以弃置一张牌，然后获得X名角色装备区各一张牌，（X为你已损失的体力值）';


    //谭博文技能组

    lib.skill.yun_poji={
        locked:true,
        forced:true,
        // 关联全局主动技能
        global:"yun_poji_global",
        mod:{
            // 当你处于濒死状态时，不能对自己使用【桃】
            targetEnabled:function(card,player,target){
                if(
                    card.name==="tao"
                    &&player===target
                    &&player.hasSkill("yun_poji")
                    &&player.hp<=0
                ){
                    return false;
                }
            },
        },
    };

    lib.skill.yun_poji_global={
        enable:"phaseUse",
        silent:true,
        filter:function(event,player){
            // 必须有【桃】
            if(!player.hasCard(function(card){
                return card.name==="tao";
            },"h")){
                return false;
            }

            // 场上存在其他受伤且拥有破疾的角色
            return game.hasPlayer(function(current){
                return current.hasSkill("yun_poji")
                    &&current!==player
                    &&current.hp!==current.maxHp;
            });
        },

        filterCard:function(card,player){
            return card.name==="tao";
        },

        selectCard:1,
        position:"h",

        filterTarget:function(card,player,target){
            return target.hasSkill("yun_poji")
                &&target!==player
                &&target.hp!==target.maxHp;
        },

        selectTarget:1,
        prompt:"选择一张手牌中的【桃】，对受伤的【破疾】角色使用。",

        content:function(){
            player.useCard(cards,target);
        },

        ai:{
            order:7.5,
            result:{
                target:function(player,target){
                    return get.effect(
                        target,
                        {name:"tao"},
                        player,
                        player
                    );
                },
            },
        },
    };

    lib.translate.yun_poji="破疾";
    lib.translate.yun_poji_info='锁定技，当你处于濒死状态时，你不能对自己使用【桃】；其他角色的出牌阶段，若你体力值不等于体力上限，其可以对你使用【桃】';
    lib.translate.yun_poji_global='破疾';
    lib.translate.yun_poji_global_info='出牌阶段，你可以对其他受伤的“破疾”角色使用【桃】';


    lib.skill.yun_cunze={
        trigger: {
            player: "recoverAfter"
        },
        forced: true,
        silent: true, // 开启静默触发，由我们在代码中精确控制什么时候连线、弹框和写日志
        content: function() {
            "step 0"
            var source = trigger.source || player;
            if (source.isAlive()) {
                source.chooseBool('是否发动【存泽】摸两张牌？').set('ai', function() {
                    return true;
                });
            } else {
                event.goto(2);
            }
            
            "step 1"
            if (result.bool) {
                var source = trigger.source || player;
                player.line(source, 'green');       // 【新增】强制在屏幕上绘制绿色连线，指明谁在摸牌
                source.popup('yun_cunze');          // 【修改】在摸牌人头上弹出“存泽”气泡
                player.logSkill('yun_cunze', source); // 在左下角打印标准发动日志
                event.logged = true;
                source.draw(2);                     // 执行摸牌
                game.delay(0.5);                    // 【新增】延迟0.5秒，确保连线和飞牌动画播放完毕，不被下一步顶掉
            }
            
            "step 2"
            player.chooseBool('是否发动【存泽】进行一次判定？').set('ai', function() {
                return true;
            });
            
            "step 3"
            if (result.bool) {
                // 如果前面因为没有摸牌而没有播放过特效，在这里补上发动特效
                if (!event.logged) {
                    player.logSkill('yun_cunze');
                }
                player.judge();
            } else {
                event.finish();
            }
            
            "step 4"
            if (result && result.color === 'red') {
                event.judgeResult = result;
                player.chooseTarget('是否将判定牌 ' + get.translation(result.card) + ' 交给一名角色？', true).set('ai', function(target) {
                    var player = _status.event.player;
                    var att = get.attitude(player, target);
                    if (att > 0) return att;
                    return 0;
                });
            } else {
                event.finish();
            }
            
            "step 5"
            if (result.bool && result.targets.length) {
                var target = result.targets[0];
                var card = event.judgeResult.card;
                target.gain(card, 'gain2');
            }
        }
    };

    lib.translate.yun_cunze='存泽';
    lib.translate.yun_cunze_info='当你回复一点体力时，令你回复体力的角色可以摸两张牌，然后你可以进行一次判定，若结果为红色，你可以将此判定牌交给一名角色';

    lib.skill.yun_zhuansheng={
        trigger: { global: "roundStart" },
        priority: 10,
        seatRelated: "changeSeat",
        filter: function(event, player) {
            return player.isAlive() && !event.yun_zhuansheng_triggered;
        },
        content: function() {
            "step 0"
            // 【修正】使用 identity == 'zhu' 来判断，这是所有版本都通用的逻辑
            event.isZhu = (player.identity == 'zhu'); 
            
            var prompt = event.isZhu ? '是否发动【转胜】互换两名角色的座次？' : '是否发动【转胜】与一名角色互换座次？';
            
            player.chooseTarget(prompt, function(card, player, target) {
                if (event.isZhu) return target !== player;
                // 【修正】使用 target.identity == 'zhu'
                return target !== player && target.identity !== 'zhu';
            }, event.isZhu ? 2 : 1).set('ai', function(target) { return 0; });
            
            "step 1"
            if (result.bool && result.targets.length) {
                trigger.yun_zhuansheng_triggered = true;
                var targets = result.targets;
                
                var t1 = targets[0];
                var t2 = event.isZhu ? targets[1] : player;
                
                player.line(targets, 'blue');
                player.logSkill('yun_zhuansheng', targets);
                
                game.broadcastAll(function(target1, target2) {
                    game.swapSeat(target1, target2);
                }, t1, t2);
                
                game.players.sort(function(a, b) {
                    return a.getSeatNum() - b.getSeatNum();
                });
                game.arrangePlayers();
                
                game.delay(0.5);
            }
        }
    };

    lib.translate.yun_zhuansheng='转胜';
    lib.translate.yun_zhuansheng_info='每轮开始时，你可以与一名非主公角色互换座次，若你为主公，你可以交换两名其他角色的座次';

    lib.skill.yun_yuxing={
        juexingji: true,
        forced: true,
        skillAnimation: true,
        animationColor: "fire",
        derivation: "yun_zhuansheng",
        trigger: { player: "phaseZhunbeiBegin" },
        
        filter: function(event, player) {
            return !player.storage.yun_yuxing_awakened && (player.storage.yun_yuxing || 0) >= 3;
        },
        
        content: function() {
            player.storage.yun_yuxing_awakened = true;
            player.removeMark("yun_yuxing");
            
            // 尝试播放觉醒动画
            try { player.awakenSkill("yun_yuxing"); } catch(e) {}
            
            // 【核心修正】正确参数顺序：[获得的技能], [失去的技能]
            player.changeSkills(["yun_zhuansheng"], ["yun_cunze"]);
            
            // 可选：如果你不需要再进行计数了，也可以把计数技能也一并失去
            // player.changeSkills(["yun_zhuansheng"], ["yun_cunze", "yun_yuxing_mark"]);
            
            event.finish();
        },
    };
    lib.skill.yun_yuxing_mark={
        hidden: true,
        forced: true,
        trigger: { global: "recoverEnd" },
        filter: function(event, player) {
            // 1. 判断是否是针对我的回复
            if (event.player !== player && (!event.targets || !event.targets.includes(player))) return false;
            // 2. 只有回复量 > 0 才计数
            return (event.num || 1) > 0;
        },
        content: function() {
            // 【核心修改】直接判断是否已经处理过这次事件，防止重复累加
            if (event.processed) return; 
            event.processed = true;

            if (player.storage.yun_yuxing === undefined) player.storage.yun_yuxing = 0;
            
            // 【核心修改】我们只加 1 点，而不是加 event.num
            // 因为 event.num 在某些结算下会返回异常的大数值，且我们要的是“回复体力次数/点数”
            player.storage.yun_yuxing += 1;
            
            // 覆盖更新标记
            player.removeMark("yun_yuxing");
            player.addMark("yun_yuxing", player.storage.yun_yuxing);            
            console.log("当前回复体力总计:", player.storage.yun_yuxing);
        }
    };

    lib.translate.yun_yuxing='愈醒';
    lib.translate.yun_yuxing_info='觉醒技，准备阶段，若你已经至少回复过三点体力，你失去‘存泽’，获得‘转胜’（每轮开始时，你可以与一名非主公角色互换座次，若你为主公，你可以交换两名其他角色的座次）';

    //黄健技能组

    lib.skill.yun_sandi={
        trigger:{
            player:["useCard","respond"],
        },

        // 回合结束清除本回合发动标记
        group:["yun_sandi_clear"],

        filter:function(event,player){
            // 本回合已经发动过
            if(player.storage.yun_sandi_used_turn) return false;

            // 这里只统计本回合历史，而不是整局历史
            var num=player.getHistory("useCard").length+
                    player.getHistory("respond").length;

            // 恰好第三张牌时发动
            return num==3;
        },

        content:function(){
            "step 0"

            // 选择攻击范围内的一名角色
            player.chooseTarget(
                "三弟：你可以将一张牌作为“傅”置于一名攻击范围内角色的武将牌上",
                function(card,player,target){
                    return player.inRange(target);
                }
            ).set("ai",function(target){
                var player=_status.event.player;

                // 默认优先给敌人
                return -get.attitude(player,target);
            });

            "step 1"
            if(result.bool){
                event.target=result.targets[0];
                player.chooseCard(
                    "he",
                    "选择一张牌作为“傅”"
                ).set("ai",function(card){
                    return 5-get.value(card);
                });
            }
            else{
                event.finish();
            }

            "step 2"
            if(result.bool){
                var target=event.target;
                player.logSkill("yun_sandi",target);
                // 本回合不能再次发动
                player.storage.yun_sandi_used_turn=true;
                // 将牌置于武将牌上
                target.addToExpansion(result.cards,player,"give")
                    .gaintag.add("yun_sandi_target");
                // 直接记录技能拥有者
                target.storage.yun_sandi_source=player;
                // 添加子技能
                target.addSkill("yun_sandi_target");
            }
        },

        subSkill:{
            //----------------------------------------------------------------
            // 回合结束清除标记
            //----------------------------------------------------------------
            clear:{
                trigger:{
                    player:"phaseEnd",
                },
                forced:true,
                popup:false,
                silent:true,

                content:function(){
                    delete player.storage.yun_sandi_used_turn;
                },
                sub:true,
            },
            //----------------------------------------------------------------
            // “傅”
            //----------------------------------------------------------------
            target:{
                mark:true,
                intro:{
                    content:"expansion",
                    markcount:"expansion",
                },
                trigger:{
                    player:"useCard",
                },
                forced:true,
                filter:function(event,player){
                    // 获取所有“傅”
                    var cards=player.getExpansions("yun_sandi_target");
                    if(!cards.length) return false;
                    // 使用牌的类型
                    var type=get.type(event.card);
                    // 判断是否存在同类型“傅”
                    for(var i=0;i<cards.length;i++){
                        if(get.type(cards[i])==type){
                            return true;
                        }
                    }
                    return false;
                },

                content:function(){
                    // 找到拥有三弟的人
                    var source=player.storage.yun_sandi_source;
                    if(source&&source.isIn()){
                        source.logSkill("yun_sandi",player);
                        source.draw();
                    }
                },

                onremove:function(player,skill){
                    // 技能移除时弃置所有“傅”
                    var cards=player.getExpansions(skill);
                    if(cards.length){
                        player.loseToDiscardpile(cards);
                    }
                    delete player.storage.yun_sandi_source;
                },
                sub:true,
            },
        },
    };

    lib.translate.yun_sandi="三弟";
    lib.translate.yun_sandi_info="当你在一个回合内使用或打出三张牌时，你可以将一张牌置于攻击范围内的一名角色武将牌上，称为‘傅’。当存在‘傅’的角色使用与‘傅’类型相同的牌时，你摸一张牌。";
    lib.translate.yun_sandi_target="傅";
    lib.translate.yun_sandi_target_info="你的武将牌上存有‘傅’牌。当你使用与该牌类型相同（基本、锦囊、装备）的牌时，拥有【三弟】的角色摸一张牌。";
    lib.translate.yun_sandi_target_save="傅";
    lib.translate.yun_sandi_target_char="傅";

    //张星江技能组

    lib.skill.yun_shuchang={
        audio: 2,
        // 使用牌或打出牌时检测
        trigger: {
            player: ["useCard", "respond"],
        },
        direct: true,
        filter(event, player) {
            // 当前牌点数
            var current = lib.skill.yun_mingshi.getNumber(player,event.card);
            if (typeof current != "number") return false;
            // 本回合上一张牌点数
            const last = player.storage.yun_shuchang_last;
            // 第一张牌不能发动
            if (typeof last != "number") return false;
            // 倍数或因数
            return current % last == 0 || last % current == 0;
        },

        async content(event, trigger, player) {
            const result = await player.chooseBool(
                "###是否发动【数场】？###摸一张牌"
            ).set("ai", () => true).forResult();
            if (result.bool) {
                player.logSkill("yun_shuchang");
                await player.draw();
            }
        },

        group: [
            "yun_shuchang_record",
            "yun_shuchang_clear",
        ],

        subSkill: {

            //================================================
            // 记录本回合上一张牌
            //================================================
            record: {
                trigger: {
                    player: ["useCardAfter", "respondAfter"],
                },
                forced: true,
                popup: false,
                silent: true,

                content() {
                    const num = lib.skill.yun_mingshi.getNumber(player,trigger.card);
                    if (typeof num == "number") {
                        // 更新上一张牌点数
                        player.storage.yun_shuchang_last = num;
                        // 显示Mark
                        player.markSkill("yun_shuchang_record");
                    }
                    else {
                        delete player.storage.yun_shuchang_last;
                        player.unmarkSkill("yun_shuchang_record");
                    }
                },

                mark: true,
                intro: {
                    content(storage, player) {
                        const num = player.storage.yun_shuchang_last;
                        if (typeof num != "number") {
                            return "本回合暂无上一张牌";
                        }
                        return "本回合上一张牌点数：" + get.translation(num);
                    },
                },
                sub: true,
            },

            //================================================
            // 回合真正结束后清除记录
            //================================================
            clear: {
                trigger: {
                    global: "phaseAfter",
                },
                forced: true,
                popup: false,
                silent: true,

                content() {
                    delete player.storage.yun_shuchang_last;
                    player.unmarkSkill("yun_shuchang_record");
                },

                sub: true,
            },
        },

        onremove(player) {
            delete player.storage.yun_shuchang_last;
            player.unmarkSkill("yun_shuchang_record");
        },

        ai: {
            threaten: 1.3,
        },
    };

    lib.translate.yun_shuchang='数场';
    lib.translate.yun_shuchang_info='当你于一个回合内使用或打出的牌的点数是上一张的倍数或因数时，你可以摸一张牌';

    lib.skill.yun_mingshi={
        // 主公技
        zhuSkill: true,
        unique: true,
        // 出牌阶段限一次
        enable: "phaseUse",
        usable: 1,
        // 放这里
        getNumber(player, card) {
            var num = get.number(card, player);
            if (
                card.storage &&
                typeof card.storage.yun_mingshi_number == "number"
            ) {
                return card.storage.yun_mingshi_number;
            }
            return num;
        },

        filter(event, player) {
            return player.countCards("h") > 0;
        },

        content: function () {
            "step 0"
            // 选择一张手牌
            player.chooseCard("h", "请选择一张手牌发动【名师】")
            .set("ai", function (card) {
                return 6 - get.value(card);
            });

            "step 1"
            if (!result.bool) {
                event.finish();
                return;
            }

            event.card = result.cards[0];

            // 可选择的点数
            var list = [];
            for (var i = 1; i <= 13; i++) {
                list.push(i);
            }

            player.chooseControl(list)
            .set("prompt", "请选择要修改成的点数")
            .set("ai", function () {
                return 13;
            });

            "step 2"
            var number = result.control;

            // 保存数据
            event.card.storage.yun_mingshi_number = number;
            player.storage.yun_mingshi = {
                card:event.card,
                number:number,
            };

            player.logSkill("yun_mingshi");
            game.log(
                player,
                "将",
                event.card,
                "本回合点数视为",
                "#y" + get.strNumber(number)
            );

            // 显示Mark
            player.markSkill("yun_mingshi");
        },

        intro: {
            content: function (storage, player) {
                if (!storage) return "当前没有修改牌";
                return "【" +
                    get.translation(storage.card) +
                    "】点数视为 " +
                    get.strNumber(storage.number);
            },
        },

        mark: true,
        group: ["yun_mingshi_clear",'yun_mingshi_compare'],

        subSkill: {
            //========================
            // 回合结束恢复
            //========================
            clear: {
                trigger: {
                    global: "phaseAfter",
                },
                forced: true,
                popup: false,
                silent: true,
                filter(event, player) {
                    return event.player == player;
                },

                content() {
                    if(player.storage.yun_mingshi){
                        var card=player.storage.yun_mingshi.card;
                        if(card.storage){
                            delete card.storage.yun_mingshi_number;
                        }
                    }

                    delete player.storage.yun_mingshi;
                    player.unmarkSkill("yun_mingshi");
                },
                sub: true,
            },

            compare: {
                trigger: {
                    player: "compare",
                    target: "compare",
                },
                forced: true,
                popup: false,
                silent: true,

                filter: function (event, player) {
                    var storage = player.storage.yun_mingshi;
                    if (!storage) return false;
                    if (event.player == player) {
                        return event.card1 == storage.card;
                    }
                    return event.card2 == storage.card;
                },

                content: function () {
                    var storage = player.storage.yun_mingshi;
                    game.log(
                        player,
                        "的拼点牌点数视为",
                        "#y" + get.strNumber(storage.number)
                    );

                    if (trigger.player == player) {
                        trigger.num1 = storage.number;
                    }
                    else {
                        trigger.num2 = storage.number;
                    }
                },
                sub: true,
            },
        },
    };

    lib.translate.yun_mingshi='名师';
    lib.translate.yun_mingshi_info='主公技，出牌阶段限一次，你可以改变你的一张手牌的点数';

    //柏非桐技能组

    lib.skill.yun_shenyun={
        audio: 2,
        // 出牌阶段使用牌时触发
        trigger: {
            player: "useCard",
        },
        direct: true,
        filter(event, player) {
            // 当前必须是自己的回合
            if(player != _status.currentPhase){
                return false;
            }
            // 没有上一张牌记录
            if (!player.storage.yun_shenyun_last) {
                return false;
            }
            // 当前牌类型
            var currentType = get.type2(event.card);
            // 上一张牌类型
            var lastType = player.storage.yun_shenyun_last;
            // 类型相同
            return currentType == lastType;
        },

        content() {
            "step 0"
            player.chooseBool(
                "神韵：是否摸一张牌？"
            )
            .set("ai", function () {
                return true;
            });

            "step 1"
            if (result.bool) {
                player.logSkill("yun_shenyun");
                player.draw();
            }
        },

        group: [
            "yun_shenyun_record",
            "yun_shenyun_clear",
        ],

        subSkill:{
            //================================
            // 记录上一张使用牌类型
            //================================
            record:{
                trigger:{
                    player:"useCardAfter",
                },
                forced:true,
                popup:false,
                silent:true,
                content(){
                    var type=get.type2(trigger.card);
                    if(type){
                        player.storage.yun_shenyun_last=type;
                        player.markSkill("yun_shenyun_record");

                    }
                    else{
                        delete player.storage.yun_shenyun_last;
                        player.unmarkSkill("yun_shenyun_record");
                    }
                },
                sub:true,
            },
            //================================
            // 回合结束清除
            //================================
            clear:{
                trigger:{
                    global:"phaseAfter",
                },
                forced:true,
                popup:false,
                silent:true,

                content(){
                    delete player.storage.yun_shenyun_last;
                    player.unmarkSkill("yun_shenyun");
                    player.unmarkSkill("yun_shenyun_record");
                },
                sub:true,
            },
        },

        onremove(player){
            delete player.storage.yun_shenyun_last;
            player.unmarkSkill("yun_shenyun_record");
        },

        ai:{
            threaten:1.2,
        },
    };

    lib.translate.yun_shenyun='神韵';
    lib.translate.yun_shenyun_info='出牌阶段，当你使用一张牌与上一张牌类型相同时，你可以摸一张牌';

    lib.skill.yun_tiaoyin={
        audio:2,
        trigger:{
            global:"judge",
        },
        direct:true,
        filter:function(event,player){
            return player.countCards("h")>0;
        },
        content:function(){
            "step 0"
            player.chooseToDiscard(
                "h",
                get.prompt2("yun_tiaoyin")
            );

            "step 1"
            if(!result.bool){
                event.finish();
                return;
            }

            var cards=[];
            game.filterPlayer(function(current){
                var list=current.getCards("ej");

                // 去掉正在生效的判定牌
                if(current==trigger.player){
                    list.remove(trigger.player.judging[0]);
                }

                cards.addArray(list);
            });

            if(cards.length==0){
                event.finish();
                return;
            }

            event.cards=cards;

            player.chooseButton(
                ["选择一张牌代替判定牌",cards],
                true
            );

            "step 2"
            if(result.bool){
                var card=result.links[0];
                // 将原区域的牌弃置（装备效果立即失效）
                game.cardsDiscard(card);
                // 原判定牌进入弃牌堆
                game.cardsDiscard(trigger.player.judging[0]);
                // 替换判定牌
                trigger.player.judging[0]=card;
                // 加入判定流程
                trigger.orderingCards.addArray([card]);

                game.log(
                    player,
                    "发动了技能",
                    "【调音】"
                );
                game.log(
                    trigger.player,
                    "的判定牌改为",
                    card
                );
                game.delay(2);
            }
        },

        ai:{
            rejudge:true,
            tag:{
                rejudge:1,
            },
        },
    };

    lib.translate.yun_tiaoyin='调音';
    lib.translate.yun_tiaoyin_info='当一名角色的判定牌生效前，你可以弃置一张手牌，然后选择场上的一张牌代替此判定牌';

    //张芷健技能组

    lib.skill.yun_paishi={
        trigger:{
            global:"phaseEnd",
        },

        filter:function(event,player){
            var num=0;
            player.getHistory("lose",function(evt){
                if(evt.cards2){
                    num+=evt.cards2.length;
                }
            });
            return num>=2;
        },

        direct:true,
        content:function(){
            "step 0"
            player.chooseTarget(
                "牌师：选择一名其他角色",
                function(card,player,target){
                    return target!=player&&target.countCards("h");
                }
            ).set("ai",function(target){
                return -get.attitude(player,target);
            });

            "step 1"
            if(!result.bool){
                event.finish();
                return;
            }
            event.target=result.targets[0];
            //观看目标手牌
            player.viewHandcards(event.target);
            //统计花色数量
            var cards=event.target.getCards("h");
            var suits=[];

            for(var i=0;i<cards.length;i++){
                var suit=get.suit(cards[i]);
                if(suit!="none"&&!suits.includes(suit)){
                    suits.push(suit);
                }
            }

            event.suitNum=suits.length;
            game.log(
                "【牌师】",
                event.target,
                "手牌共有",
                event.suitNum,
                "种花色"
            );

            "step 2"
            if(event.suitNum==1){
                player.chooseButton(
                    ["选择获得一张手牌", event.target.getCards("h")],
                    true
                );
            }
            else if(event.suitNum==2){
                event.target.damage();
                event.finish();
            }
            else if(event.suitNum==3){
                event.target.turnOver();
                event.finish();
            }
            else if(event.suitNum==4){
                event.target.chooseTarget(
                    "选择一名角色，与其交换手牌",
                    true,
                    function(card,player,target){
                        return target!=player;
                    }
                ).set("ai",function(target){
                    return -get.attitude(_status.event.player,target);
                });
            }
            else{
                // 三种、四种花色下一模块实现
                event.finish();
            }

            "step 3"
            if(event.suitNum==1&&result.bool){
                var card=result.links[0];
                player.gain(card,event.target);
                player.$gain2(card);
            }

            "step 4"
            if(event.suitNum==4&&result.bool){
                event.target.swapHandcards(result.targets[0]);
            }

        },
    };

    lib.translate.yun_paishi='牌师';
    lib.translate.yun_paishi_info=' 若你于一个回合内失去过不少于两张牌，你可以在该结束阶段观看一名其他角色的手牌，根据其手牌中的花色数执行以下效果：一种：获得其一张手牌；两种，对其造成一点伤害；三种，令其翻面；四种，其选择与一名角色交换手牌';

    
    lib.skill.yun_neiheng={
        audio:2,
        trigger:{
            player:"damageEnd",
        },
        direct:true,
        group:["yun_neiheng_die"],

        content:function(){
            "step 0"
            player.chooseTarget(
                get.prompt("yun_neiheng"),
                "弃置一名角色的一张牌",
                function(card,player,target){
                    return target.countDiscardableCards(player,"he")>0;
                }
            ).set("ai",function(target){
                return -get.attitude(player,target);
            });

            "step 1"
            if(!result.bool){
                event.finish();
                return;
            }

            event.target=result.targets[0];

            // 显示技能发动者、技能名称及目标
            player.logSkill("yun_neiheng",event.target);

            // 全局日志说明发动关系
            game.log(
                player,
                "对",
                event.target,
                "发动了技能",
                "#g【内衡】"
            );

            // 在发动者与目标之间绘制绿色连线
            player.line(event.target,"green");

            // 弃置目标角色的一张牌
            player.discardPlayerCard(
                event.target,
                "he",
                true
            );

            "step 2"
            if(!result.bool){
                event.finish();
                return;
            }

            var card=result.cards[0];

            // 若弃置的不是装备牌，目标角色摸一张牌
            if(get.type(card)!="equip"){
                event.target.draw();
            }
        },
    };


    lib.skill.yun_neiheng_die={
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
            trigger.source.addSkills("yun_neiheng");
            game.log(
                trigger.source,
                "获得了技能",
                "#g【内衡】"
            );
        },
    };

    lib.translate.yun_neiheng='内衡';
    lib.translate.yun_neiheng_info='当你受到伤害后，你可以弃置一名角色一张牌，若此牌不为装备牌，该角色摸一张牌。当你死亡后，杀死你的角色获得此技能';

    //白成毅技能组

    lib.skill.yun_pingshi={
        audio:2,
        // 关联两个子技能
        group:[
            "yun_pingshi_respond",
            "yun_pingshi_use",
        ],
    };
    
    lib.skill.yun_pingshi_respond={
        sub:true,
        sourceSkill:"yun_pingshi",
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
            if(get.color(evt.card)!="red"){
                return false;
            }
            return true;
        },

        content:function(){
            "step 0";
            player.chooseTarget(
                get.prompt("yun_pingshi"),
                "弃置一名其他角色的一张牌",
                function(card,player,target){
                    return target!=player&&target.countDiscardableCards(player,"he");
                }
            ).set("ai",function(target){
                return -get.attitude(_status.event.player,target);
            });

            "step 1";
            if(result.bool){
                player.logSkill("yun_pingshi",result.targets);
                player.discardPlayerCard(result.targets[0],"he",true);
            }
        },
    };

    lib.skill.yun_pingshi_use={
        sub:true,
        sourceSkill:"yun_pingshi",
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
            if(get.color(evt.card)!="red"){
                return false;
            }
            return true;
        },

        content:function(){
            "step 0";
            player.chooseTarget(
                get.prompt("yun_pingshi"),
                "弃置一名其他角色的一张牌",
                function(card,player,target){
                    return target!=player&&target.countDiscardableCards(player,"he");
                }
            ).set("ai",function(target){
                return -get.attitude(_status.event.player,target);
            });

            "step 1";
            if(result.bool){
                player.logSkill("yun_pingshi",result.targets);
                player.discardPlayerCard(result.targets[0],"he",true);
            }
        },
    };

    lib.translate.yun_pingshi="乒士";
    lib.translate.yun_pingshi_info="当你使用的红色手牌被其他角色响应后，你可以弃置一名其他角色的一张牌";

    lib.skill.yun_qiangyi={
        group:["yun_qiangyi_record","yun_qiangyi_clear"],    

        subSkill:{
            //========================
            // 记录牌类型并触发技能
            //========================
            record:{
                trigger:{
                    global:"useCard",
                },
                forced:true,
                popup:false,

                // async写法
                async content(event,trigger,player){
                    //========================
                    // 当前使用牌的角色
                    //========================
                    var target=trigger.player;

                    //========================
                    // 第一次使用牌时建立记录
                    //========================
                    if(!target.storage.yun_qiangyi){
                        target.storage.yun_qiangyi={
                            basic:false,
                            trick:false,
                            equip:false,
                            triggered:false,
                        };
                    }
                    var storage=target.storage.yun_qiangyi;

                    //========================
                    // 记录本次使用牌类型
                    //========================
                    var type=get.type2(trigger.card);

                    if(type=="basic"){
                        storage.basic=true;
                    }
                    else if(type=="trick"){
                        storage.trick=true;
                    }
                    else if(type=="equip"){
                        storage.equip=true;
                    }

                    //========================
                    // 已经发动过则结束
                    //========================
                    if(storage.triggered) return;

                    //========================
                    // 统计已经使用了几种类型
                    //========================
                    var num=0;

                    if(storage.basic) num++;
                    if(storage.trick) num++;
                    if(storage.equip) num++;

                    //========================
                    // 没达到三种直接结束
                    //========================
                    if(num<3) return;

                    //========================
                    // 本回合标记已经触发
                    //========================
                    storage.triggered=true;

                    //========================
                    // 找到所有拥有【强忆】的角色
                    //========================
                    var list=game.filterPlayer(function(current){
                        return current.hasSkill("yun_qiangyi");
                    });

                    //========================
                    // 依次询问每一个拥有技能的人
                    //========================
                    for(var current of list){

                        // await 相当于 step1~step2
                        // 会停在这里等待玩家点击"确定/取消"
                        var result=await current.chooseBool("是否发动【强忆】，摸一张牌？")
                        .set("ai",function(){
                            return true;
                        })
                        .forResult();

                        //========================
                        // 点确定
                        //========================
                        if(result.bool){

                            current.logSkill("yun_qiangyi");

                            // 摸一张牌
                            await current.draw();
                        }
                    }
                },
            },

            //========================
            // 回合结束清空记录
            //========================
            clear:{
                trigger:{
                    global:"phaseAfter",
                },
                forced:true,
                popup:false,
                silent:true,

                content:function(){
                    delete trigger.player.storage.yun_qiangyi;
                },
            },
        },
    };

    lib.translate.yun_qiangyi='强忆';
    lib.translate.yun_qiangyi_info='当一名角色在一个回合内使用三种类型的牌后，你可以摸一张牌';
    
    console.log("【郧阳更新】第一组技能文件加载成功");

})();