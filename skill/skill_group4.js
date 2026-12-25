(function(){
    // 获取主扩展提供的运行环境
    const env=window.yunyangExtension;

    const lib=env.lib;
    const game=env.game;
    const ui=env.ui;
    const get=env.get;
    const ai=env.ai;
    const _status=env._status;

    // 后面继续放武将技能定义

    //徐磊技能组

    lib.translate.yun_shijiu='嗜酒';
    lib.translate.yun_shijiu_info='锁定技，你使用【酒】无次数限制。当你处于濒死状态时，其他角色可以弃置一张【酒】，令你回复一点体力';

    lib.skill.yun_shijiu={
        locked:true,
        mod:{
            cardUsable(card,player,num){
                if(card.name=="jiu"){
                    return Infinity;
                }
            },
        },
        trigger:{
            player:"dying",
        },
        forced:true,
        content(){
            "step 0";
            event.targets=game.filterPlayer(target=>{
                return target!=player&&target.countCards("he",card=>card.name=="jiu")>0;
            });

            event.targets=event.targets.filter(target=>{
                return get.attitude(target,player)>0;
            });

            "step 1";
            // 没有符合条件的角色时，直接结束，避免读取上一次的选择结果。
            if(!event.targets.length){
                event.finish();
                return;
            }

            var target=event.targets.shift();

            target.chooseToDiscard(
                "he",
                card=>card.name=="jiu",
                "嗜酒：是否弃置一张【酒】令"+get.translation(player)+"回复1点体力？"
            ).set("ai",card=>{
                return get.attitude(_status.event.player,player)>0?10:-1;
            });

            event.target=target;

            "step 2";
            if(result.bool){
                // 有角色弃置【酒】，徐磊回复1点体力。
                player.recover();

                // 救援成功后结束本次嗜酒事件。
                event.finish();
            }
            else{
                // 当前角色拒绝，继续询问下一名符合条件的角色。
                event.goto(1);
            }
        },
        "_priority":0,
    };

    lib.translate.yun_xiyu='习语';
    lib.translate.yun_xiyu_info='结束阶段，你可以视为使用一张本回合你使用过的基本牌或普通锦囊牌';

    lib.skill.yun_xiyu={
        trigger:{
            player:"phaseJieshuBegin",
        },
        direct:true,
        filter(event,player){
            return player.hasHistory("useCard",evt=>{
                return evt.card&&evt.card.name&&get.type(evt.card)!="equip"&&get.type(evt.card)!="delay";
            });
        },
        content(){
            "step 0";
            var list=[];
            player.getHistory("useCard",evt=>{
                if(evt.card&&evt.card.name&&get.type(evt.card)!="equip"&&get.type(evt.card)!="delay"&&!list.includes(evt.card.name)){
                    list.push(evt.card.name);
                }
            });
            event.cards=list;
            player.chooseButton([
                "习语：选择一张本回合使用过的牌",
                [list,"vcard"],
            ]).set("ai",button=>{
                var player=get.player();
                var name=button.link[2];
                if(name=="tao"){
                    return player.getDamagedHp()+1;
                }
                if(name=="sha"){
                    return 5;
                }
                return get.order({name:name});
            });
            "step 1";
            if(!result.bool){
                event.finish();
                return;
            }
            var name=result.links[0][2];
            player.chooseUseTarget({
                name:name,
            },true);
        },
        "_priority":0,
    };

    lib.translate.yun_lingren='凌人';
    lib.translate.yun_lingren_info='锁定技，手牌数和装备数均小于你的角色不能响应你使用的牌';

    lib.skill.yun_lingren={
        locked:true,
        trigger:{
            player:"useCard",
        },
        forced:true,
        filter(event,player){
            return game.hasPlayer(target=>{
                return target!=player&&
                    target.countCards("h")<player.countCards("h")&&
                    target.countCards("e")<player.countCards("e");
            });
        },
        content(){
            trigger.directHit.addArray(
                game.filterPlayer(target=>{
                    return target!=player&&
                        target.countCards("h")<player.countCards("h")&&
                        target.countCards("e")<player.countCards("e");
                })
            );
        },
        "_priority":0,
    };

    lib.translate.yun_taiman='太慢';
    lib.translate.yun_taiman_info='主公技，你的回合开始时，体力值小于游戏轮数的其他角色非锁定技失效直至回合结束';

    lib.skill.yun_taiman={
        audio:true,
        zhuSkill:true,
        trigger:{
            player:"phaseBegin",
        },
        forced:true,
        content(){
            game.filterPlayer(target=>{
                return target!=player&&target.hp<game.roundNumber;
            }).forEach(target=>{
                target.addTempSkill("fengyin","phaseAfter");
            });
        },
        "_priority":0,
    };

    //李炳坤技能组

    lib.translate.yun_shengkuan='盛款';
    lib.translate.yun_shengkuan_info='出牌阶段限一次，你可以将一张红桃牌当【五谷丰登】使用';

    lib.skill.yun_shengkuan={
        enable:"phaseUse",
        usable:1,
        filterCard(card,player){
            return get.suit(card)=="heart";
        },
        position:"he",
        viewAs:{
            name:"wugu",
        },
        viewAsFilter(player){
            return player.countCards("he",card=>get.suit(card)=="heart")>0;
        },
        prompt:"将一张红桃牌当【五谷丰登】使用",
        check(card){
            return 7-get.value(card);
        },
        "_priority":0,
    };

    lib.translate.yun_jueyan='谲宴';
    lib.translate.yun_jueyan_info='你使用的【五谷丰登】可以减少任意名角色为目标。当【五谷丰登】结算完毕后，未成为目标的角色可以依次弃置一张牌，视为对一名成为目标的角色使用一张【杀】（无距离次数限制）';

    lib.skill.yun_jueyan={
        audio:true,
        trigger:{
            global:"useCardToTarget",
        },
        direct:true,
        filter(event,player){
            // 只处理自己使用的五谷丰登
            if(event.player!=player) return false;
            if(!event.card||event.card.name!="wugu") return false;
            if(!event.targets||event.targets.length<=1) return false;
            return true;
        },
        content(){
            "step 0";
            // useCardToTarget会对每个目标触发，因此同一张五谷只处理一次
            var parent=trigger.getParent();
            if(parent.yun_jueyan_used){
                event.finish();
                return;
            }
            parent.yun_jueyan_used=true;

            // 至少保留一个五谷目标
            player.chooseTarget(
                "谲宴：选择要取消的五谷丰登目标",
                [1,trigger.targets.length-1],
                function(card,player,target){
                    return _status.event.targets.includes(target);
                }
            ).set("targets",trigger.targets.slice())
            .set("ai",function(target){
                var trigger=_status.event.getTrigger();
                return -get.effect(
                    target,
                    trigger.card,
                    trigger.player,
                    _status.event.player
                );
            });

            "step 1";
            if(result.bool){
                player.logSkill("yun_jueyan",result.targets);

                // 排除这些角色的五谷效果
                trigger.getParent().excluded.addArray(result.targets);

                // 直接记录本次五谷最终实际成为目标的角色
                player.storage.yun_jueyan_targets=trigger.targets.filter(target=>{
                    return !result.targets.includes(target);
                });
            }
        },
        group:["yun_jueyan_sha"],
        subSkill:{
            sha:{
                trigger:{
                    player:"useCardAfter",
                },
                forced:true,
                filter(event,player){
                    // 只处理自己使用的五谷丰登
                    if(!event.card||event.card.name!="wugu") return false;

                    // 必须存在前面记录的实际目标
                    if(!player.storage.yun_jueyan_targets) return false;

                    return true;
                },
                async content(event,trigger,player){
                    // 直接读取前面记录的实际五谷目标
                    const targets=player.storage.yun_jueyan_targets
                        .filter(target=>target.isIn())
                        .sortBySeat();

                    // 清除临时记录
                    delete player.storage.yun_jueyan_targets;

                    // 所有没有成为五谷实际目标的角色
                    const players=game
                        .filterPlayer(current=>{
                            return !targets.includes(current);
                        })
                        .sortBySeat();

                    for(const current of players){
                        if(!current.isIn()) continue;

                        // 没有牌就无法发动
                        if(!current.countCards("hes")) continue;

                        // 五谷目标全部死亡后停止
                        const aliveTargets=targets.filter(target=>{
                            return target.isIn();
                        });

                        if(!aliveTargets.length) break;

                        // 可选发动：取消选择即可不发动
                        const result=await current.chooseCardTarget({
                            prompt:`谲宴：是否弃置一张牌，视为对${
                                get.translation(aliveTargets)
                            }中的一名角色使用【杀】？`,
                            position:"hes",

                            // 任意牌都可以弃置
                            filterCard(card){
                                return true;
                            },

                            filterTarget(card,player,target){
                                const targets=get.event("targets");

                                if(!targets.includes(target)){
                                    return false;
                                }

                                // 将选择的牌视为【杀】
                                card=get.autoViewAs(
                                    {name:"sha"},
                                    ui.selected.cards
                                );

                                // 不检查距离
                                return player.canUse(card,target,false);
                            },

                            ai1(card){
                                return 7-get.value(card);
                            },

                            ai2(target){
                                const player=get.player();
                                const card=get.autoViewAs(
                                    {name:"sha"},
                                    ui.selected.cards
                                );
                                return get.effect(target,card,player,player);
                            },

                            targets:aliveTargets,
                        }).set("targets",aliveTargets).forResult();

                        if(result.bool){
                            await current.useCard(
                                get.autoViewAs(
                                    {name:"sha"},
                                    result.cards
                                ),
                                result.cards,
                                result.targets
                            );
                        }
                    }
                },
                sub:true,
                sourceSkill:"yun_jueyan",
            },
        },
        "_priority":0,
    };

    //王铭嘉技能组

    lib.translate.yun_xiexiu='撷秀';
    lib.translate.yun_xiexiu_info='当你于回合外获得牌后，你可以将其‘蓄谋’';

    lib.skill.yun_xiexiu={
        audio:true,
        trigger:{
            player:"gainAfter",
        },
        direct:true,
        filter(event,player){
            // 只在自己的回合外触发
            if(_status.currentPhase==player) return false;

            // 必须确实获得了牌，且判定区没有被废除
            return event.cards&&event.cards.length>0&&!player.isDisabledJudge();
        },
        async content(event,trigger,player){
            // 从本次获得的牌中任意选择要蓄谋的牌，可以选择1张，也可以选择多张
            const result=await player.chooseCardButton(
                "撷秀：选择要蓄谋的牌",
                trigger.cards
            ).set("selectButton",[1,trigger.cards.length]).forResult();

            if(!result.bool||!result.links||!result.links.length) return;

            // 将选择的牌作为蓄谋牌放入判定区
            await player.addJudge(
                {name:"xumou_jsrg"},
                result.links
            );
        },
        "_priority":0,
    };

    lib.translate.yun_lianchong='连憧';
    lib.translate.yun_lianchong_info='当一名角色造成属性伤害后，你可以用牌堆顶的一张牌‘蓄谋’';

    lib.skill.yun_lianchong={
        audio:true,
        trigger:{
            global:"damageEnd",
        },
        direct:true,

        filter(event,player){
            // 必须是属性伤害
            if(!event.hasNature()) return false;

            // 受伤角色必须还在场
            if(!event.player.isIn()) return false;

            // 判定区被废除时无法蓄谋
            if(player.isDisabledJudge()) return false;

            return true;
        },

        async content(event,trigger,player){
            // 直接在 content 中询问是否发动
            const result=await player.chooseBool(
                "连憧：是否用牌堆顶的一张牌蓄谋？"
            ).set("ai",()=>true).forResult();


            if(!result?.bool) return;

            // 获取牌堆顶的一张牌
            const cards=get.cards();


            // 将牌堆顶的牌作为“蓄谋”牌放入判定区
            await player.addJudge(
                {name:"xumou_jsrg"},
                cards
            );

        },

        "_priority":0,
    };

    //郭钰欣技能组

    lib.translate.yun_moyu='默语';
    lib.translate.yun_moyu_info='锁定技，没有受到过你造成伤害的角色不能对你造成伤害。当你对一名其他角色首次造成伤害后，其选择一项：1.重铸装备区所有牌；2.交给你一张手牌';

    lib.skill.yun_moyu={
        audio:true,
        locked:true,

        // 没有受到过你造成伤害的角色不能对你造成伤害
        trigger:{
            global:"damageBegin4",
        },
        forced:true,

        filter(event,player){
            // 必须是其他角色对你造成伤害
            if(event.player!=player) return false;
            if(!event.source||event.source==player) return false;

            // 记录中已经有该角色，说明其以前受到过你的伤害
            if(player.storage.yun_moyu_targets
                && player.storage.yun_moyu_targets.includes(event.source)){
                return false;
            }

            return true;
        },

        content(){
            // 取消这次伤害
            trigger.cancel();
        },

        group:["yun_moyu_firstDamage"],

        subSkill:{
            firstDamage:{
                audio:"yun_moyu",
                trigger:{
                    source:"damageEnd",
                },
                forced:true,

                filter(event,player){
                    // 不能是自己
                    if(event.player==player) return false;

                    // 已经记录过的角色不再触发
                    if(player.storage.yun_moyu_targets
                        && player.storage.yun_moyu_targets.includes(event.player)){
                        return false;
                    }

                    return true;
                },

                async content(event,trigger,player){
                    const target=trigger.player;

                    // 初始化记录
                    if(!player.storage.yun_moyu_targets){
                        player.storage.yun_moyu_targets=[];
                    }

                    // 先记录该角色，防止后续再次触发
                    if(!player.storage.yun_moyu_targets.includes(target)){
                        player.storage.yun_moyu_targets.push(target);
                    }

                    // 目标已经死亡时，不再执行后续选择
                    if(!target.isIn()) return;

                    const hasEquip=target.countCards("e")>0;
                    const hasHand=target.countCards("h")>0;

                    // 两项都无法执行
                    if(!hasEquip&&!hasHand) return;

                    // 只有装备牌时，只能重铸装备
                    if(hasEquip&&!hasHand){
                        await target.recast(target.getCards("e"));
                        return;
                    }

                    // 只有手牌时，只能交给你一张手牌
                    if(!hasEquip&&hasHand){
                        const result=await target.chooseCard(
                            "h",
                            true,
                            "默语：请交给"+get.translation(player)+"一张手牌"
                        ).forResult();

                        if(result?.cards?.length){
                            await target.give(result.cards,player);
                        }
                        return;
                    }

                    // 两项都可以执行时，让目标选择
                    const result=await target.chooseControl(
                        "重铸装备区所有牌",
                        "交给"+get.translation(player)+"一张手牌"
                    ).set("prompt","默语：请选择一项")
                    .set("ai",()=>{
                        const target=get.player();

                        // 没有手牌时选择重铸
                        if(!target.countCards("h")){
                            return "重铸装备区所有牌";
                        }

                        // 没有装备时选择交手牌
                        if(!target.countCards("e")){
                            return "交给"+get.translation(player)+"一张手牌";
                        }

                        // 两项都可以时的AI选择
                        return "重铸装备区所有牌";
                    }).forResult();

                    if(result?.control=="重铸装备区所有牌"){
                        await target.recast(target.getCards("e"));
                    }
                    else{
                        const cards=await target.chooseCard(
                            "h",
                            true,
                            "默语：请交给"+get.translation(player)+"一张手牌"
                        ).forResult();

                        if(cards?.cards?.length){
                            await target.give(cards.cards,player);
                        }
                    }
                },

                sub:true,
                sourceSkill:"yun_moyu",
            },
        },

        "_priority":0,
    };

    lib.translate.yun_nisheng='逆升';
    lib.translate.yun_nisheng_info='觉醒技，准备阶段，若你对所有角色均造成过伤害，你可以选择一项：1.将体力上限增加至全场最高；2.将体力恢复至全场最高；3.将手牌补至全场最多。';

    lib.skill.yun_nisheng={
        audio:true,
        juexingji:true,
        trigger:{
            player:"phaseZhunbeiBegin",
        },
        forced:true,

        filter(event,player){
            // 已经觉醒后，storage 会由引擎记录，不再触发
            const targets=game.filterPlayer(target=>{
                return target!=player;
            });

            if(!targets.length) return false;

            // 必须对所有其他角色都造成过伤害
            return targets.every(target=>{
                return player.storage.yun_nisheng_damage
                    && player.storage.yun_nisheng_damage.includes(target);
            });
        },

        async content(event,trigger,player){
            // 标记觉醒
            player.awakenSkill(event.name);

            // 计算全场最高体力上限、最高体力值、最多手牌数
            const players=game.filterPlayer(target=>target.isIn());
            const maxHp=Math.max(...players.map(target=>target.maxHp));
            const maxHealth=Math.max(...players.map(target=>target.hp));
            const maxHand=Math.max(...players.map(target=>target.countCards("h")));

            // 觉醒后三选一
            const result=await player.chooseControl(
                "将体力上限增加至全场最高",
                "将体力恢复至全场最高",
                "将手牌补至全场最多"
            ).set("prompt","逆升：选择一项").set("ai",()=>{
                const player=get.player();

                if(player.hp<player.maxHp){
                    return "将体力恢复至全场最高";
                }

                if(player.countCards("h")<maxHand){
                    return "将手牌补至全场最多";
                }

                return "将体力上限增加至全场最高";
            }).forResult();

            if(!result?.control) return;

            // ① 将体力上限增加至全场最高
            if(result.control=="将体力上限增加至全场最高"){
                if(player.maxHp<maxHp){
                    player.gainMaxHp(maxHp-player.maxHp);
                }
            }

            // ② 将体力恢复至全场最高
            else if(result.control=="将体力恢复至全场最高"){
                const num=Math.min(
                    maxHealth-player.hp,
                    player.maxHp-player.hp
                );

                if(num>0){
                    await player.recover(num);
                }
            }

            // ③ 将手牌补至全场最多
            else if(result.control=="将手牌补至全场最多"){
                const num=maxHand-player.countCards("h");

                if(num>0){
                    await player.draw(num);
                }
            }
        },

        group:["yun_nisheng_record"],

        subSkill:{
            record:{
                trigger:{
                    source:"damageEnd",
                },
                forced:true,

                filter(event,player){
                    return event.player!=player;
                },

                content(){
                    if(!player.storage.yun_nisheng_damage){
                        player.storage.yun_nisheng_damage=[];
                    }

                    if(!player.storage.yun_nisheng_damage.includes(trigger.player)){
                        player.storage.yun_nisheng_damage.push(trigger.player);
                    }
                },

                sub:true,
                sourceSkill:"yun_nisheng",
            },
        },

        "_priority":0,
    };

    //朱俊豪技能组

    lib.translate.yun_fanshen='翻身';
    lib.translate.yun_fanshen_info='出牌阶段限一次，你可以翻面。当场上有角色翻面后，你可以移动场上一张牌';

    lib.skill.yun_fanshen={
        audio:true,
        enable:"phaseUse",
        usable:1,
        // 出牌阶段限一次，翻面
        content(){
            player.turnOver();
        },
        group:["yun_fanshen_move"],
        subSkill:{
            move:{
                trigger:{
                    global:"turnOverAfter",
                },
                direct:true,
                filter(event,player){
                    // 场上存在可以移动的牌时才能触发
                    return player.canMoveCard();
                },
                async content(event,trigger,player){
                    // 询问是否发动
                    const result=await player.chooseBool(
                        "翻身：是否移动场上的一张牌？"
                    ).set("ai",()=>true).forResult();
                    if(!result?.bool) return;
                    // 再次确认当前仍然存在可以移动的牌
                    if(player.canMoveCard()){
                        await player.moveCard();
                    }
                },
                sub:true,
                sourceSkill:"yun_fanshen",
            },
        },
        "_priority":0,
    };

    lib.translate.yun_xigong='悉工';
    lib.translate.yun_xigong_info='出牌阶段限一次，你可以弃置任意张装备牌，然后令攻击范围内含有你的角色选择一项：1.失去一点体力，然后移除判定区内所有牌；2.交给你等量张牌并回复一点体力；3.摸等量张牌并翻面';

    lib.skill.yun_xigong={
        audio:true,
        enable:"phaseUse",
        usable:1,
        // 出牌阶段必须至少有一张装备牌
        filter(event,player){
            return player.countCards("he",card=>get.type(card)=="equip")>0;
        },
        content(){
            "step 0";
            // 选择任意张装备牌
            player.chooseCard(
                "he",
                true,
                [1,Infinity],
                "悉工：弃置任意张装备牌"
            ).set("filterCard",function(card){
                return get.type(card)=="equip";
            }).set("ai",function(card){
                return 6-get.value(card);
            });

            "step 1";
            if(!result.bool||!result.cards.length){
                event.finish();
                return;
            }
            // X为本次弃置的装备牌数量
            event.num=result.cards.length;
            // 弃置这些装备牌
            player.discard(result.cards);
            // 找出攻击范围内包含你的其他角色
            event.players=game.filterPlayer(function(current){
                return current!=player&&current.isIn()&&current.inRange(player);
            });
            // 按座次依次处理
            event.players.sortBySeat();

            "step 2";
            if(!event.players.length){
                event.finish();
                return;
            }
            // 当前处理的角色
            event.current=event.players.shift();
            if(!event.current.isIn()){
                event.goto(2);
                return;
            }
            // 保存选择项到event，供后续step使用
            event.controls=[
                "失去1点体力并移除判定区所有牌",
                "摸"+event.num+"张牌并翻面",
            ];
            // 只有拥有至少X张牌时，才可以选择交牌
            if(event.current.countCards("he")>=event.num){
                event.controls.splice(
                    1,
                    0,
                    "交给"+get.translation(player)+event.num+"张牌并回复1点体力"
                );
            }
            event.current.chooseControl(event.controls)
                .set("prompt","悉工：请选择一项")
                .set("ai",function(){
                    var target=_status.event.player;
                    var controls=_status.event.controls;

                    // 如果可以交牌且当前已受伤，优先选择交牌回复
                    if(
                        controls.includes("交给"+get.translation(player)+event.num+"张牌并回复1点体力")
                        &&target.hp<target.maxHp
                    ){
                        return "交给"+get.translation(player)+event.num+"张牌并回复1点体力";
                    }

                    // 有判定牌时可以选择第一项
                    if(target.countCards("j")>0){
                        return "失去1点体力并移除判定区所有牌";
                    }

                    // 否则选择摸牌并翻面
                    return "摸"+event.num+"张牌并翻面";
                });

            "step 3";
            if(!result.control){
                event.goto(2);
                return;
            }

            // ① 失去1点体力，然后移除判定区所有牌
            if(result.control=="失去1点体力并移除判定区所有牌"){
                event.current.loseHp();

                var judges=event.current.getCards("j");
                if(judges.length){
                    event.current.discard(judges);
                }

                event.goto(2);
                return;
            }

            // ② 交给你X张牌，然后回复1点体力
            if(result.control=="交给"+get.translation(player)+event.num+"张牌并回复1点体力"){
                event.current.chooseCard(
                    "he",
                    true,
                    event.num,
                    "悉工：请选择"+event.num+"张牌交给"+get.translation(player)
                );

                event.goto(4);
                return;
            }

            // ③ 摸X张牌，然后翻面
            if(result.control=="摸"+event.num+"张牌并翻面"){
                event.current.draw(event.num);
                event.current.turnOver();

                event.goto(2);
                return;
            }

            event.goto(2);

            "step 4";
            if(result.bool&&result.cards&&result.cards.length==event.num){
                event.current.give(result.cards,player);
                event.current.recover();
            }

            event.goto(2);
        },

        ai:{
            order:5,
            result:{
                player(player){
                    var num=0;

                    game.countPlayer(function(current){
                        if(
                            current!=player&&
                            current.isIn()&&
                            current.inRange(player)
                        ){
                            num++;
                        }
                    });

                    return num;
                },
            },
        },

        "_priority":0,
    };

    //龚文波技能组

    lib.translate.yun_cuimian='催眠';
    lib.translate.yun_cuimian_info='当你使用一张牌结算结束后，若你在此结算过程中对多名角色造成过伤害，你可以弃置任意张牌，然后令至多等量在此过程中受到过伤害的角色翻面';

    lib.skill.yun_cuimian={
        audio:true,
        trigger:{
            player:"useCardAfter",
        },
        direct:true,

        filter(event,player){
            // 统计本次使用牌过程中，你造成伤害的不同角色
            const targets=[];
            player.getHistory("sourceDamage",evt=>{
                if(
                    evt.card==event.card&&
                    evt.getParent("useCard")==event&&
                    evt.player&&
                    evt.player!=player&&
                    !targets.includes(evt.player)
                ){
                    targets.push(evt.player);
                }
            });

            // 至少对两名不同角色造成过伤害
            return targets.length>=2;
        },

        content(){
            "step 0";
            // 重新统计本次使用牌过程中受到伤害的不同角色
            event.targets=[];
            player.getHistory("sourceDamage",function(evt){
                if(
                    evt.card==trigger.card&&
                    evt.getParent("useCard")==trigger&&
                    evt.player&&
                    evt.player!=player&&
                    !event.targets.includes(evt.player)
                ){
                    event.targets.push(evt.player);
                }
            });

            // 保存需要恢复的角色原始样式
            event.highlightedTargets=[];

            // 给所有符合条件的角色添加绿色高亮
            event.targets.forEach(target=>{
                const oldStyle=target.style.outline;
                const oldOffset=target.style.outlineOffset;

                event.highlightedTargets.push({
                    target:target,
                    outline:oldStyle,
                    outlineOffset:oldOffset,
                });

                // 绿色轮廓，突出显示可选角色
                target.style.outline="3px solid #00ff66";
                target.style.outlineOffset="2px";
            });

            // 弃置任意张牌，弃置数量决定最多可以令多少名角色翻面
            player.chooseToDiscard(
                "he",
                [1,Infinity],
                "催眠：弃置任意张牌，令至多等量名受到过伤害的角色翻面"
            ).set("ai",function(card){
                return 6-get.value(card);
            });

            "step 1";
            if(!result.bool||!result.cards||!result.cards.length){
                event.finish();
                return;
            }

            event.num=result.cards.length;

            // 只允许选择本次使用牌过程中受到过伤害且仍在场的角色
            event.targets=event.targets.filter(target=>target.isIn());

            if(!event.targets.length){
                event.finish();
                return;
            }

            player.chooseTarget(
                "催眠：选择至多"+event.num+"名角色翻面",
                [1,Math.min(event.num,event.targets.length)],
                function(card,player,target){
                    return _status.event.targets.includes(target);
                }
            ).set("targets",event.targets).set("ai",function(target){
                return get.attitude(_status.event.player,target);
            });

            "step 2";
            if(result.bool&&result.targets&&result.targets.length){
                player.logSkill("yun_cuimian",result.targets);
                result.targets.forEach(target=>{
                    target.turnOver();
                });
            }

            // 恢复所有角色原来的样式
            event.highlightedTargets.forEach(item=>{
                item.target.style.outline=item.outline;
                item.target.style.outlineOffset=item.outlineOffset;
            });

            event.highlightedTargets=[];
        },

        "_priority":0,
    };

    lib.translate.yun_nazhun='拿准';
    lib.translate.yun_nazhun_info='锁定技，出牌阶段，当你对一名角色造成伤害后，你使用牌无次数限制，且你不能对除该角色外其他角色使用牌';

    lib.skill.yun_nazhun={
        audio:true,
        locked:true,

        // 出牌阶段内造成伤害后，记录受伤角色
        trigger:{
            source:"damageEnd",
        },
        forced:true,

        filter(event,player){
            // 只在自己的出牌阶段生效
            if(_status.currentPhase!=player) return false;
            if(!player.isPhaseUsing()) return false;

            // 只记录对其他角色造成的伤害
            return event.player&&event.player!=player;
        },

        content(){
            // 记录本次造成伤害的角色
            player.storage.yun_nazhun_target=trigger.player;

            // 添加出牌阶段临时技能
            player.addTempSkill("yun_nazhun_effect","phaseUseAfter");
        },

        group:["yun_nazhun_record"],

        subSkill:{
            // 使用牌的次数限制与目标限制
            effect:{
                charlotte:true,
                mod:{
                    // 使用牌没有次数限制
                    cardUsable(card,player,num){
                        return Infinity;
                    },

                    // 只能对记录中的角色使用牌
                    playerEnabled(card,player,target){
                        if(!player.storage.yun_nazhun_target) return;
                        if(target!=player.storage.yun_nazhun_target){
                            return false;
                        }
                    },
                },
                onremove(player){
                    delete player.storage.yun_nazhun_target;
                },
                sub:true,
                sourceSkill:"yun_nazhun",
            },

            // 记录伤害后更新目标
            record:{
                charlotte:true,
                sub:true,
                sourceSkill:"yun_nazhun",
            },
        },

        "_priority":0,
    };

    lib.translate.yun_yizhuang='益壮';
    lib.translate.yun_yizhuang_info='当你对一名角色造成伤害后，若其体力值或手牌数小于你，你可以摸一张牌';

    lib.skill.yun_yizhuang={
        audio:true,
        trigger:{
            source:"damageEnd",
        },
        direct:true,
        filter(event,player){
            // 只判断其他角色
            if(!event.player||event.player==player) return false;

            // 受伤角色体力值或手牌数小于你时可以发动
            return event.player.hp<player.hp||
                event.player.countCards("h")<player.countCards("h");
        },

        content(){
            "step 0";
            player.chooseBool("益壮：是否摸一张牌？")
                .set("ai",function(){
                    return 1;
                });

            "step 1";
            if(result.bool){
                player.logSkill("yun_yizhuang");
                player.draw();
            }
        },
        "_priority":0,
    };

    lib.translate.yun_qinken='勤恳';
    lib.translate.yun_qinken_info='主公技，其他蜀势力角色使用【杀】造成伤害后，你可以获得之';

    lib.skill.yun_qinken={
        audio:true,
        zhuSkill:true,
        trigger:{
            global:"damageEnd",
        },
        direct:true,
        filter(event,player){
            if(!event.source||event.source==player) return false;
            if(event.source.group!="shu") return false;

            const useEvent=event.getParent("useCard");
            const card=event.card||(useEvent&&useEvent.card);
            return !!card&&card.name=="sha";
        },
        content(){
            "step 0";
            player.chooseBool("勤恳：是否获得造成此伤害的【杀】？")
                .set("ai",function(){
                    return true;
                });
            "step 1";
            if(result.bool){
                const useEvent=trigger.getParent("useCard");
                // 优先获取使用事件记录的实体牌，而不是虚拟牌描述对象
                const cards=useEvent&&useEvent.cards
                    ?useEvent.cards.filter(card=>get.position(card,true)!="d")
                    :[];

                if(cards.length){
                    player.logSkill("yun_qinken");
                    player.gain(cards,"gain2");
                }else{
                    
                }
            }
        },
        "_priority":0,
    };

    //张宏波技能组

    lib.translate.yun_guiying='鬼影';
    lib.translate.yun_guiying_info='当一张判定牌生效前，你可以观看牌堆顶两张牌，用其中一张代替判定牌，另一张交给一名其他角色';

    lib.skill.yun_guiying={
        audio:true,
        trigger:{
            global:"judge",
        },
        direct:true,
        filter(event,player){
            // 需要有至少两张牌可供选择
            return true;
        },
        async content(event,trigger,player){
            // 全局提示框：所有客户端同步显示
            function showGuiyingNotice(message){
                game.broadcastAll(function(text){

                    // 创建提示框
                    const box=document.createElement("div");
                    box.textContent=text;

                    // 提示框样式
                    box.style.cssText=`
                        position:fixed;
                        top:30%;
                        left:50%;
                        transform:translateX(-50%);
                        z-index:99999;
                        padding:12px 28px;
                        background:rgba(20,20,20,0.88);
                        border:1px solid rgba(220,190,130,0.8);
                        border-radius:8px;
                        color:#fff;
                        font-size:20px;
                        font-weight:bold;
                        text-align:center;
                        white-space:nowrap;
                        pointer-events:none;
                        opacity:0;
                        animation:yun_guiying_notice 2s ease forwards;
                    `;

                    // 添加动画样式（只创建一次）
                    if(!document.getElementById("yun_guiying_notice_style")){
                        const style=document.createElement("style");
                        style.id="yun_guiying_notice_style";
                        style.textContent=`
                            @keyframes yun_guiying_notice{
                                0%{
                                    opacity:0;
                                    transform:translate(-50%,-15px);
                                }
                                15%{
                                    opacity:1;
                                    transform:translate(-50%,0);
                                }
                                80%{
                                    opacity:1;
                                    transform:translate(-50%,0);
                                }
                                100%{
                                    opacity:0;
                                    transform:translate(-50%,-10px);
                                }
                            }
                        `;
                        document.head.appendChild(style);
                    }

                    document.body.appendChild(box);

                    // 动画结束后移除提示框
                    setTimeout(function(){
                        box.remove();
                    },2000);

                },message);
            }

            // 第一步：询问是否发动技能
            const activate=await player.chooseBool(
                "鬼影：是否观看牌堆顶两张牌并修改判定？"
            ).set("ai",()=>true).forResult();

            if(!activate.bool) return;

            // 记录技能发动
            game.log(player,"发动了技能【鬼影】");

            // 观看牌堆顶两张牌
            const cards=get.cards(2);

            // 记录观看行为
            game.log(player,"观看了牌堆顶的两张牌");
            if(!cards||cards.length<2){
                if(cards&&cards.length){
                    await game.cardsDiscard(cards);
                }
                return;
            }

            // 将两张牌正式置入处理区
            await game.cardsGotoOrdering(cards);

            // 选择其中一张作为新的判定牌
            const result=await player.chooseButton([
                "鬼影：选择一张牌代替判定，另一张交给其他角色",
                cards
            ],true).set("ai",button=>{
                const trigger=_status.event.getTrigger();
                return trigger.judge(button.link);
            }).forResult();

            if(!result.bool||!result.links||!result.links.length){
                await game.cardsDiscard(cards);
                return;
            }

            const replaceCard=result.links[0];
            const giveCard=cards.find(card=>card!=replaceCard);

            // 选择一名其他角色获得另一张牌
            const targetResult=await player.chooseTarget(
                "鬼影：将另一张牌交给一名其他角色",
                true,
                (card,player,target)=>target!=player
            ).set("ai",target=>get.attitude(_status.event.player,target))
            .forResult();

            if(!targetResult.bool||!targetResult.targets.length){
                await game.cardsDiscard(cards);
                return;
            }

            const target=targetResult.targets[0];

            // 用所选牌替换当前判定牌
            const oldCard=trigger.player.judging[0];
            if(oldCard){
                if(oldCard.clone){
                    oldCard.clone.classList.remove("thrownhighlight");
                    game.broadcast(card=>{
                        if(card.clone) card.clone.classList.remove("thrownhighlight");
                    },oldCard);
                    game.addVideo("deletenode",player,get.cardsInfo([oldCard.clone]));
                }
                await game.cardsDiscard(oldCard);
            }

            // 将所选牌设置为新的判定牌
            trigger.player.judging[0]=replaceCard;
            trigger.orderingCards.add(replaceCard);

            // 记录改判结果
            game.log(
                player,
                "将",
                trigger.player,
                "的判定牌改为",
                replaceCard
            );

            // 播放指向判定角色的动画
            player.line(trigger.player,"green");

            // 全局提示改判结果
            showGuiyingNotice(
                "【鬼影】"+get.translation(player)+
                " 将 "+get.translation(trigger.player)+
                " 的判定牌改为："+get.translation(replaceCard)
            );

            // 留出展示时间
            await game.delay(2);

            
            // 记录赠牌行为
            game.log(
                player,
                "交给了",
                target,
                "一张牌"
            );

            // 播放指向目标角色的动画
            player.line(target,"green");

            // 将另一张牌交给目标角色
            // player.give本身会执行实际的赠牌动作及动画
            await player.give(giveCard,target);

            // 全局提示赠牌结果
            showGuiyingNotice(
                "【鬼影】"+get.translation(player)+
                " 交给了 "+get.translation(target)+
                "一张牌"
            );

            await game.delay(2);
        },
        ai:{
            rejudge:true,
            tag:{
                rejudge:1,
            },
        },
        "_priority":0,
    };

    lib.translate.yun_lianyin='连隐';
    lib.translate.yun_lianyin_info='出牌阶段限一次，你可以选择至多X名角色，若其未处于连环状态，其进入连环状态，若其已处于连环状态，你摸一张牌（X为你已损失的体力值）';

    lib.skill.yun_lianyin={
        audio:true,
        enable:"phaseUse",
        usable:1,
        filter(event,player){
            // X为已损失的体力值，至少需要能选择一名角色
            return player.maxHp-player.hp>0;
        },
        filterTarget(card,player,target){
            // 只能选择其他角色
            return target!=player;
        },
        selectTarget(){
            // 至多选择X名角色
            return [1,game.me?get.player().maxHp-get.player().hp:0];
        },
        content(){
            "step 0";
            if(!target.isLinked()){
                target.link(true);
            }else{
                player.draw();
            }
        },
        ai:{
            order:5,
            result:{
                target(player,target){
                    if(target.isLinked()) return 0;
                    return 1;
                },
            },
        },
        "_priority":0,
    };

    lib.translate.yun_gonghuan='共患';
    lib.translate.yun_gonghuan_info='当你受到伤害后，你可以进入连环状态，然后进行一次闪电判定';

    lib.skill.yun_gonghuan={
        audio:true,
        trigger:{
            player:"damageEnd",
        },
        direct:true,
        async content(event,trigger,player){
            // 询问是否发动技能
            const result=await player.chooseBool(
                "共患：是否进入连环状态并进行一次【闪电】判定？"
            ).set("ai",()=>true).forResult();

            if(!result.bool) return;

            player.logSkill("yun_gonghuan");

            // 进入连环状态
            if(!player.isLinked()){
                player.link(true);
            }

            // 进行闪电判定
            const judgeResult=await player.judge(card=>{
                return get.suit(card)=="spade"
                    &&get.number(card)>=2
                    &&get.number(card)<=9
                    ? -4
                    : 1;
            }).forResult();

            // 黑桃2～9：受到3点雷电伤害
            if(
                judgeResult.card
                &&get.suit(judgeResult.card)=="spade"
                &&get.number(judgeResult.card)>=2
                &&get.number(judgeResult.card)<=9
            ){
                await player.damage(3,"thunder");
            }
        },
        "_priority":0,
    };

    //姚金晨技能组

    lib.translate.yun_qiangbao='强爆';
    lib.translate.yun_qiangbao_info='当你使用【杀】对一名角色造成伤害后，你可以失去一点体力，然后令该角色对其攻击范围内除你以外的所有角色造成一点伤害';

    lib.skill.yun_qiangbao={
        audio:true,
        trigger:{
            source:"damageEnd",
        },
        direct:true,
        filter(event,player){
            if(!event.card||event.card.name!="sha") return false;
            if(!event.player||event.player==player) return false;
            return true;
        },
        async content(event,trigger,player){
            const target=trigger.player;

            const result=await player.chooseBool(
                "强爆：是否失去1点体力，令"+get.translation(target)+
                "对其攻击范围内除你以外的所有角色造成1点伤害？"
            ).set("ai",()=>true).forResult();

            if(!result.bool) return;

            player.logSkill("yun_qiangbao",target);

            // 你失去1点体力
            await player.loseHp();

            if(!target.isIn()) return;

            // 找出受伤角色攻击范围内，除你和其自身以外的所有角色
            const targets=game.filterPlayer(current=>{
                return current!=player&&current!=target&&target.inRange(current);
            }).sortBySeat();

            // 由受到【杀】伤害的角色对这些角色造成1点伤害
            for(const current of targets){
                if(!target.isIn()) break;
                if(!current.isIn()) continue;
                await current.damage(1,target);
            }
        },
        "_priority":0,
    };

    lib.translate.yun_yaozhen='摇振';
    lib.translate.yun_yaozhen_info='每轮开始时，若你不为主公，你可以与一名相邻的非主公角色交换座次，若你为主公，你可以交换两名相邻角色座次';

    lib.skill.yun_yaozhen={
        audio:true,
        trigger:{
            global:"roundStart",
        },
        direct:true,
        filter(event,player){
            const adjacent=function(target1,target2){
                const players=game.filterPlayer();
                const index1=players.indexOf(target1);
                const index2=players.indexOf(target2);
                if(index1<0||index2<0||index1==index2) return false;
                return Math.abs(index1-index2)==1
                    ||Math.abs(index1-index2)==players.length-1;
            };

            if(player.isZhu){
                // 主公：至少存在两名相邻的其他角色
                const targets=game.filterPlayer(current=>current!=player);
                for(let i=0;i<targets.length;i++){
                    for(let j=i+1;j<targets.length;j++){
                        if(adjacent(targets[i],targets[j])) return true;
                    }
                }
                return false;
            }

            // 非主公：至少存在一名相邻的非主公角色
            return game.hasPlayer(current=>{
                return current!=player
                    &&!current.isZhu
                    &&adjacent(player,current);
            });
        },
        async content(event,trigger,player){
            // 先询问是否发动
            const activate=await player.chooseBool(
                "摇振：是否发动技能交换座次？"
            ).set("ai",()=>true).forResult();

            if(!activate.bool) return;

            const adjacent=function(target1,target2){
                const players=game.filterPlayer();
                const index1=players.indexOf(target1);
                const index2=players.indexOf(target2);
                if(index1<0||index2<0||index1==index2) return false;
                return Math.abs(index1-index2)==1
                    ||Math.abs(index1-index2)==players.length-1;
            };

            if(player.isZhu){
                // 主公：选择两名相邻角色交换座次
                const result=await player.chooseTarget(
                    2,
                    "摇振：选择两名相邻角色交换座次",
                    true,
                    (card,player,target)=>target!=player
                ).set("filterOk",function(){
                    const targets=ui.selected.targets;
                    return targets.length<2||adjacent(targets[0],targets[1]);
                }).set("ai",target=>{
                    return -get.attitude(_status.event.player,target);
                }).forResult();

                if(!result.bool||!result.targets||result.targets.length!=2) return;

                const targets=result.targets;
                if(!adjacent(targets[0],targets[1])) return;

                player.logSkill("yun_yaozhen",targets);
                game.broadcastAll(
                    function(target1,target2){
                        game.swapSeat(target1,target2);
                    },
                    targets[0],
                    targets[1]
                );
            }else{
                // 非主公：选择一名相邻的非主公角色交换座次
                const result=await player.chooseTarget(
                    "摇振：选择一名相邻的非主公角色交换座次",
                    true,
                    (card,player,target)=>{
                        return target!=player
                            &&!target.isZhu
                            &&adjacent(player,target);
                    }
                ).set("ai",target=>{
                    return -get.attitude(_status.event.player,target);
                }).forResult();

                if(!result.bool||!result.targets||!result.targets.length) return;

                const target=result.targets[0];
                if(!adjacent(player,target)||target.isZhu) return;

                player.logSkill("yun_yaozhen",target);
                game.broadcastAll(
                    function(target1,target2){
                        game.swapSeat(target1,target2);
                    },
                    player,
                    target
                );
            }
        },
        "_priority":0,
    };



    //饶家好技能组
    lib.skill.yun_yingzhu={
        audio:true,
        trigger:{
            player:"damageEnd",
        },
        direct:true,
        filter(event,player){
            // 需要有手牌才能弃置
            return player.countCards("h")>0;
        },
        content(){
            "step 0";
            // 询问是否发动，并选择一张手牌弃置
            player.chooseCard(
                "h",
                "英主：是否弃置一张手牌，令一名其他角色弃置相同花色的牌，否则受到"+trigger.num+"点伤害？"
            ).set("ai",function(card){
                return 6-get.value(card);
            });

            "step 1";
            if(!result.bool||!result.cards||!result.cards.length){
                event.finish();
                return;
            }

            // 记录弃置牌的花色和本次伤害值
            event.suit=get.suit(result.cards[0]);
            event.num=trigger.num;
            player.discard(result.cards);

            player.chooseTarget(
                "英主：选择一名其他角色",
                true,
                function(card,player,target){
                    return target!=player;
                }
            ).set("ai",function(target){
                return get.damageEffect(
                    target,
                    _status.event.player,
                    _status.event.player
                );
            });

            "step 2";
            if(!result.bool||!result.targets||!result.targets.length){
                event.finish();
                return;
            }

            event.target=result.targets[0];
            player.logSkill("yun_yingzhu",event.target);

            // 检查目标是否有相同花色的牌可弃置
            if(event.target.countCards("he",function(card){
                return get.suit(card)==event.suit;
            })>0){
                event.target.chooseToDiscard(
                    "he",
                    true,
                    function(card){
                        return get.suit(card)==_status.event.suit;
                    },
                    "英主：请弃置一张"+get.translation(event.suit)+"牌，否则受到"+event.num+"点伤害"
                ).set("suit",event.suit);
            }else{
                event.goto(4);
            }

            "step 3";
            // 目标成功弃置相同花色的牌，则不受到伤害
            if(result.bool&&result.cards&&result.cards.length){
                event.finish();
            }else{
                event.goto(4);
            }

            "step 4";
            // 未弃置成功，受到等量伤害
            if(event.target.isIn()){
                event.target.damage(event.num);
            }
        },
        "_priority":0,
    };

    // 注册英主技能名称和描述
    lib.translate.yun_yingzhu="英主";
    lib.translate.yun_yingzhu_info="当你受到伤害后，你可以弃置一张手牌，然后选择一名其他角色，除非该角色弃置一张相同花色的牌，否则受到等量伤害";

    // ==================================
    // 饶家好：坦朗
    // ==================================

    lib.skill.yun_tanlang={
        audio:true,
        enable:"phaseUse",
        usable:1,
        filter(event,player){
            return player.countCards("h")>0;
        },
        content(){
            // 展示所有手牌
            player.showCards(
                player.getCards("h"),
                get.translation(player)+"发动【坦朗】"
            );
            // 本回合内使用牌可以额外指定一个目标
            player.addTempSkill("yun_tanlang_effect","phaseUseAfter");
        },
        ai:{
            order:5,
            result:{
                player:1,
            },
        },
        subSkill:{
            effect:{
                charlotte:true,
                mod:{
                    selectTarget(card,player,range){
                        // 延时类锦囊牌不能增加目标
                        if(get.type(card)=="delay") return;

                        // 其他牌的目标数量上限增加1
                        if(range[1]!=-1){
                            range[1]++;
                        }
                    },
                },
                sub:true,
                sourceSkill:"yun_tanlang",
            },
        },
        "_priority":0,
    };

    lib.translate.yun_tanlang="坦朗";
    lib.translate.yun_tanlang_info="出牌阶段，你可以展示所有手牌，然后本回合内使用牌可以额外指定一个目标";

})();