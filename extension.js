game.import("extension",function(lib,game,ui,get,ai,_status){
    
    // ============================
    // 这里放辅助函数
    // ============================
    return {
        name:"郧阳扩展",     
        connect:true,
        content:function(config,pack){
    
},

precontent:function(){
    window.yunyangExtension={
        lib:lib,
        game:game,
        ui:ui,
        get:get,
        ai:ai,
        _status:_status,
    };

    const path=lib.assetURL+"extension/郧阳扩展/skill";

    // 第一组技能
    lib.init.jsForExtension(path,"skill_group1");
    // 第二组技能
    lib.init.jsForExtension(path,"skill_group2");   
    //第三组技能
    lib.init.jsForExtension(path,"skill_group3");
    // 第四组技能
    lib.init.jsForExtension(path,"skill_group4");
    
    
},config:{},help:{},package:{
    character:{
        character:{
            yun_wangwei:['male','shu','4/4/0',['yun_wuquan','yun_gongxuan','yun_zishi','yun_duoqi'],['ext:郧阳扩展/character/yun_wangwei.jpg']],
            yun_huzhuofan:['male','wei','4/4/0',['yun_touchou'],['ext:郧阳扩展/character/yun_huzhuofan.jpg']],
            yun_gaoyuejia:['male','wu','4/4/0',['yun_fujia','yun_banzhi'],['ext:郧阳扩展/character/yun_gaoyuejia.jpg']],
            yun_tanbowen:['male','wu','3/6/0',['yun_poji','yun_cunze','yun_yuxing','yun_yuxing_mark'],['ext:郧阳扩展/character/yun_tanbowen.jpg']],
            yun_huangjian:['male','shu','4/4/0',['yun_sandi'],['ext:郧阳扩展/character/yun_huangjian.jpg']],
            yun_zhangxingjiang:['male','qun','4/4/0',['yun_shuchang','yun_mingshi'],['ext:郧阳扩展/character/yun_zhangxingjiang.jpg']],
            yun_baifeitong:['male','qun','4/4/0',['yun_shenyun','yun_tiaoyin'],['ext:郧阳扩展/character/yun_baifeitong.jpg']],
            yun_zhangzhijian:['male','qun','4/4/0',['yun_paishi','yun_neiheng'],['ext:郧阳扩展/character/yun_zhangzhijian.jpg']],
            yun_baichengyi:['male','shu','3/3/0',['yun_pingshi','yun_qiangyi'],['ext:郧阳扩展/character/yun_baichengyi.jpg']],
            yun_yuanyiren:['male','wei','3/3/0',['yun_dangshi','yun_yijian'],['ext:郧阳扩展/character/yun_yuanyiren.jpg']],
            yun_hujingjing:['male','wu','3/3/0',['yun_shichun','yun_cuanjian','zhenlue'],['ext:郧阳扩展/character/yun_hujingjing.jpg']],
            yun_liuyucong:['female','qun','3/3/0',['yun_miaobi','yun_huixin'],['ext:郧阳扩展/character/yun_liuyucong.jpg']],
            yun_wangheli:['male','wei','3/3/0',['yun_bilian','yun_tongju'],['ext:郧阳扩展/character/yun_wangheli.jpg']],
            yun_dongyimeng:['female','wu','3/3/0',['yun_wenjing','yun_huizhong','yun_miaohan'],['ext:郧阳扩展/character/yun_dongyimeng.jpg']],
            yun_zhengweizhi:['male','qun','4/4/0',['yun_daizheng','yun_wangshi','yun_yiti'],['ext:郧阳扩展/character/yun_zhengweizhi.jpg']],
            yun_zhangjing:['female','wei','3/3/0',['yun_mobian','yun_fanshi','yun_yuetan','yun_wuwei','yun_compare_fail_count'],['ext:郧阳扩展/character/yun_zhangjing.jpg']],
            yun_zhangyinuo:['male','shu','3/6/0',['yun_keyin','yun_chongji'],['ext:郧阳扩展/character/yun_zhangyinuo.jpg']],
            yun_huangfeichang:['male','wu','2/3/0',['yun_gongzi','yun_ranji'],['ext:郧阳扩展/character/yun_huangfeichang.jpg']],
            yun_limingkai:['male','shu','3/3/0',['yun_shekong','yun_wuzhi'],['ext:郧阳扩展/character/yun_limingkai.jpg']],
            yun_fangtianhao:['male','wei','3/3/0',['yun_jinwen','yun_erfen'],['ext:郧阳扩展/character/yun_fangtianhao.jpg']],
            yun_xuyuzhen:['female','wu','3/3/0',['yun_weizhi','yun_feifu','yun_tingwei'],['ext:郧阳扩展/character/yun_xuyuzhen.jpg']],
            yun_chenhongzhong:['male','shu','4/4/0',['yun_shengxiang','yun_kuanshu','yun_guji','yun_yinu'],['ext:郧阳扩展/character/yun_chenhongzhong.jpg']],
            yun_chenqi:['male','shu','4/4/0',['yun_yuyi','yun_chongxi'],['ext:郧阳扩展/character/yun_chenqi.jpg']],
            yun_xujingru:['female','wei','3/3/0',['yun_meizi','yun_yueji'],['ext:郧阳扩展/character/yun_xujingru.jpg']],
            yun_lixiang:['male','qun','4/4/0',['yun_zhuwen','yun_kesu'],['ext:郧阳扩展/character/yun_lixiang.jpg']],
            yun_huxiaolan:['female','wei','3/3/0',['yun_suanfu','yun_yiqu'],['ext:郧阳扩展/character/yun_huxiaolan.jpg']],
            yun_libingjie:['male','wu','3/3/0',['yun_bupi','yun_chaoqian'],['ext:郧阳扩展/character/yun_libingjie.jpg']],
            yun_xulei:['male','wu','4/4/0',['yun_shijiu','yun_xiyu','yun_lingren','yun_taiman'],['ext:郧阳扩展/character/yun_xulei.jpg']],
            yun_libingkun:['male','shu','4/4/0',['yun_shengkuan','yun_jueyan'],['ext:郧阳扩展/character/yun_libingkun.jpg']],
            yun_wangmingjia:['male','wei','4/4/0',['yun_xiexiu','yun_lianchong'],['ext:郧阳扩展/character/yun_wangmingjia.jpg']],
            yun_guoyuxin:['female','qun','3/3/0',['yun_moyu','yun_nisheng'],['ext:郧阳扩展/character/yun_guoyuxin.jpg']],
            yun_zhujunhao:['male','wu','4/4/0',['yun_xigong','yun_fanshen'],['ext:郧阳扩展/character/yun_zhujunhao.jpg']],
            yun_gongwenbo:['male','shu','4/4/0',['yun_cuimian','yun_nazhun','yun_yizhuang','yun_qinken'],['ext:郧阳扩展/character/yun_gongwenbo.jpg']],
            yun_zhanghongbo:['male','wei','4/4/0',['yun_guiying','yun_lianyin','yun_gonghuan'],['ext:郧阳扩展/character/yun_zhanghongbo.jpg']],
            yun_yaojinchen:['male','qun','4/4/0',['yun_qiangbao','yun_yaozhen'],['ext:郧阳扩展/character/yun_yaojinchen.jpg']],
            yun_raojiahao:['female','wei','3/3/0',['yun_tanlang','yun_yingzhu'],['ext:郧阳扩展/character/yun_raojiahao.jpg']],
        },
        translate:{
            yun_wangwei:'王威',
            yun_huzhuofan:'胡卓凡',
            yun_gaoyuejia:'高跃嘉', 
            yun_tanbowen:'谭博文',
            yun_huangjian:'黄健',
            yun_zhangxingjiang:'张星江',
            yun_baifeitong:'柏非桐',
            yun_zhangzhijian:'张芷健',
            yun_baichengyi:'白成毅',
            yun_yuanyiren:'袁毅仁',
            yun_hujingjing:'胡晶晶',
            yun_liuyucong:'刘彧聪',
            yun_wangheli:'王鹤立',
            yun_dongyimeng:'董艺萌',
            yun_zhengweizhi:'郑纬峙',
            yun_zhangjing:'张晶',
            yun_zhangyinuo:'章一诺',
            yun_huangfeichang:'黄飞畅',
            yun_limingkai:'李鸣凯',
            yun_fangtianhao:'方天浩',
            yun_xuyuzhen:'徐誉珍',
            yun_chenhongzhong:'陈红忠',
            yun_chenqi:'陈奇',
            yun_xujingru:'许静茹',
            yun_lixiang:'李响',
            yun_huxiaolan:'胡晓岚',
            yun_libingjie:'李丙杰',
            yun_xulei:'徐磊',
            yun_libingkun:'李炳坤',
            yun_wangmingjia:'王铭嘉',
            yun_guoyuxin:'郭钰欣',
            yun_zhujunhao:'朱俊豪',
            yun_gongwenbo:'龚文波',
            yun_zhanghongbo:'张宏波',
            yun_yaojinchen:'姚金晨',
            yun_raojiahao:'饶家好',
        },
        connect:true,
    },
    card:{
        card:{
        },
        translate:{
        },
        list:[],
    },
    skill:{
        skill:{            
        },
        translate:{                        
        },
        connect:true,
    },
    intro:"郧阳扩展是一款无名杀原创武将扩展，收录36名原创武将及其专属技能，涵盖2023届一班毕业生及六名代课教师。",
    author:"绝影梧桐",
    diskURL:"",
    forumURL:"",
    version:"1.0.1",
},files:{"character":[],"card":[],"skill":[]}}})