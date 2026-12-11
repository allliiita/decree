// 白昼宫闱事件库 + 第三夜固定事件「北境告急」

export const NIGHT3_CRISIS = {
  id: 'night3_northern_crisis',
  title: '第三夜 · 北境告急',
  subtitle: '八百里加急红翎入宫，朔漠部铁骑破了雁门外哨',
  narrative:
    '暮色未沉，三匹吐血的驿马倒在午门外。兵部尚书跪在慈宁宫阶下，手里捧着染血的军报：北境三镇断粮，非得有一位皇子挂帅督战，才能稳住军心。老皇帝在榻上昏睡不醒，太后把那支赤金令箭推到你案前——「哀家问你，派谁去？」',
  choices: [
    {
      id: 'dispatch_xiao_lin',
      princeId: 'xiao_lin',
      label: '派大皇子萧凛出征',
      tag: '宿将归位 · 离京两夜',
      hint: '旧部听见他的名字便会拼命，但二皇子与清流必视你为敌。',
      outcomeText:
        '萧凛接过令箭时，铁扳指在掌心磕出清响。他头也不回地跨出西苑门，留下一句：「若我活着回来，欠女官一条命。」当夜，二皇子在书房砸碎了三只青瓷茶盏。',
      statDeltas: { trust: -4, dread: +14, eyes: +6, silver: -6 },
      princeDeltas: {
        xiao_lin: { favor: +18, ambition: +22, awayUntilNight: 5 },
        xiao_heng: { favor: -14, ambition: -6 },
        xiao_yan: { favor: -6, ambition: -4 },
      },
      memory: {
        targetId: 'xiao_lin',
        summary: '第三夜北境告急，你力荐大皇子挂帅出征。',
        rumorTo: 'xiao_heng',
        rumorText: '第三夜你亲手把兵符送回大皇子手里，二皇子已将你视作西苑死党。',
      },
    },
    {
      id: 'dispatch_xiao_heng',
      princeId: 'xiao_heng',
      label: '派二皇子萧珩督军',
      tag: '借刀折翼 · 离京三夜',
      hint: '文臣领兵九死一生，清流会恨你入骨，但能将他调离京城。',
      outcomeText:
        '萧珩接旨时笑得滴水不漏，指节却在折扇骨上叩了整整三下。「女官好算计，」他温声道，「只是北境风大，别吹冷了京城的茶。」次日御史台便递了七道弹劾你的暗折。',
      statDeltas: { trust: +6, dread: +18, eyes: +4, silver: 0 },
      princeDeltas: {
        xiao_heng: { favor: -20, ambition: -12, awayUntilNight: 6 },
        xiao_lin: { favor: +10, ambition: +6 },
        xiao_jue: { favor: +6, ambition: +4 },
      },
      memory: {
        targetId: 'xiao_heng',
        summary: '第三夜你推举不谙兵事的二皇子赴北境督军。',
        rumorTo: 'xiao_lin',
        rumorText: '大皇子听说你把二皇子发配去了北境，难得在西苑多饮了两盏酒。',
      },
    },
    {
      id: 'dispatch_xiao_jue',
      princeId: 'xiao_jue',
      label: '派三皇子萧珏带银议和',
      tag: '以银换和平 · 离京两夜',
      hint: '需贴补私库银两，他会用商贾手腕买通朔漠部，储望暗涨。',
      outcomeText:
        '萧珏拨了一圈沉香算珠，笑眯眯地应下：「打仗太费银子，还是做买卖划算。」他带走两车现银与一箱江南丝绸，临走前悄悄把九公主的药方塞进你袖中。',
      statDeltas: { trust: +4, dread: -6, eyes: +4, silver: -15 },
      princeDeltas: {
        xiao_jue: { favor: +14, ambition: +15, awayUntilNight: 5 },
        xiao_heng: { favor: -8, ambition: -3 },
        xiao_lin: { favor: -10, ambition: -5 },
      },
      memory: {
        targetId: 'xiao_jue',
        summary: '第三夜你托三皇子带银北上议和，并替他照看九公主。',
        rumorTo: 'xiao_lin',
        rumorText: '大皇子听说你们花银子向朔漠部买平安，在西苑怒折了一支旧箭。',
      },
    },
    {
      id: 'dispatch_xiao_che',
      princeId: 'xiao_che',
      label: '派四皇子萧澈代天巡边',
      tag: '病王出奇招 · 离京两夜',
      hint: '人人以为你在送病秧子去死，却不知他袖中藏着最毒的筹码。',
      outcomeText:
        '萧澈咳了两声，拢紧月白狐裘，竟连一声推辞也没有。「女官既想看雪地红梅，」他垂眸轻笑，「那我便去画一幅回来。」后来军报传来，朔漠部大营一夜疫起，不战自退。',
      statDeltas: { trust: +2, dread: +8, eyes: -6, silver: -4 },
      princeDeltas: {
        xiao_che: { favor: +8, ambition: +17, awayUntilNight: 5 },
        xiao_heng: { favor: -6, ambition: -4 },
        xiao_yan: { favor: +4, ambition: 0 },
      },
      memory: {
        targetId: 'xiao_che',
        summary: '第三夜你将体弱的四皇子推向北境，他反以奇毒不战退敌。',
        rumorTo: 'xiao_heng',
        rumorText: '二皇子听闻四皇子在北境手段狠辣，终于收起了轻视之心。',
      },
    },
    {
      id: 'dispatch_xiao_yan',
      princeId: 'xiao_yan',
      label: '派五皇子萧晏历练军功',
      tag: '太后震怒 · 少年蜕变 · 离京三夜',
      hint: '太后必会大怒扣信任，但若少年活着回来，再也不是慈宁宫的傀儡。',
      outcomeText:
        '太后当场摔了手里的佛珠，指着你骂了半刻钟。萧晏却自己跪下来接了令箭，临行前把红绳玉佛攥得发白：「姐，你是不是终于觉得，我也能当个真正的大人了？」',
      statDeltas: { trust: -22, dread: +6, eyes: +8, silver: -4 },
      princeDeltas: {
        xiao_yan: { favor: +12, ambition: +19, awayUntilNight: 6 },
        xiao_lin: { favor: +6, ambition: -2 },
        xiao_heng: { favor: -4, ambition: -4 },
      },
      memory: {
        targetId: 'xiao_yan',
        summary: '第三夜你顶着太后雷霆之怒，送五皇子赴北境见血。',
        rumorTo: 'xiao_jue',
        rumorText: '三皇子听说你把太后的心头肉送去了前线，暗叹你比他想的还要狠。',
      },
    },
  ],
};

// 白昼随机/条件触发事件池
export const DAYTIME_EVENTS = [
  {
    id: 'evt_jue_ledger',
    title: '户部双面账册',
    minNight: 1,
    maxNight: 5,
    requirePresent: 'xiao_jue',
    tag: '三皇子 · 暗账',
    desc: '三皇子萧珏的亲随趁午膳送来一匣杏仁酥，匣底压着半页被茶水洇过的户部军饷账——上头赫然写着「慈宁宫修塔挪用八万两」。',
    choices: [
      {
        label: '替他把这页账烧了，收下人情',
        outcome: '你在炭盆里化了那页纸。萧珏晚些派人送来一包足色碎银，说「女官是个明白人」。但茶房小宫女多瞧了一眼。',
        statDeltas: { trust: +6, silver: +12, eyes: +8, dread: -4 },
        princeDeltas: {
          xiao_jue: { favor: +12, ambition: +8 },
          xiao_heng: { favor: -8, ambition: -2 },
        },
        memory: {
          targetId: 'xiao_jue',
          summary: '你在太后面前替三皇子瞒了户部军饷账。',
          rumorTo: 'xiao_heng',
          rumorText: '你替三皇子瞒了户部账目，二皇子已经听说了，疑你收了江南盐商的银子。',
        },
      },
      {
        label: '暗留副本，顺手打听九公主药方',
        outcome: '你不动声色扣下账页，顺藤摸瓜查到内务府每月送往城外别庄的「雪参丸」——那是三皇子唯一的软肋。',
        statDeltas: { trust: 0, eyes: +6, dread: +4, silver: -4 },
        princeDeltas: { xiao_jue: { favor: -4, ambition: 0 } },
        revealSoftSpot: 'xiao_jue',
        memory: {
          targetId: 'xiao_jue',
          summary: '你扣下了户部账册副本，并摸清了城外温泉别庄的秘密。',
          rumorTo: 'xiao_jue',
          rumorText: '三皇子察觉你动了他的点心匣却没回话，算珠拨得比往常慢了半拍。',
        },
      },
    ],
  },
  {
    id: 'evt_lin_roster',
    title: '西苑旧铁锈',
    minNight: 1,
    maxNight: 6,
    requirePresent: 'xiao_lin',
    tag: '大皇子 · 旧案',
    desc: '西苑枯井旁，一名跛脚老兵拦住你的轿撵，抖着袖子递出一角烧焦的麻纸——是三年前北境断后三百亲兵的残存名册。',
    choices: [
      {
        label: '悄悄还给萧凛，替他压下老兵',
        outcome: '萧凛盯着那角焦纸沉默良久，铁扳指几乎嵌进肉里。他没有谢你，只把西苑门房的暗桩名单给了你。',
        statDeltas: { trust: -6, eyes: -6, silver: -6, dread: +4 },
        princeDeltas: {
          xiao_lin: { favor: +14, ambition: +10 },
          xiao_heng: { favor: -6, ambition: -2 },
        },
        revealSoftSpot: 'xiao_lin',
        memory: {
          targetId: 'xiao_lin',
          summary: '你截下残存的三百亲兵名册，悄悄交还大皇子。',
          rumorTo: 'xiao_heng',
          rumorText: '二皇子听说你在西苑私见旧军老兵，怀疑你在替大皇子翻三年前的旧案。',
        },
      },
      {
        label: '把焦纸收入袖中，当作日后筹码',
        outcome: '你赏了老兵二两碎银打发走，将烧焦的名册锁进妆匣底层。你已握住大皇子最不敢示人的软肋。',
        statDeltas: { trust: +4, silver: -4, dread: +6, eyes: +4 },
        princeDeltas: { xiao_lin: { favor: -6, ambition: -4 } },
        revealSoftSpot: 'xiao_lin',
        memory: {
          targetId: 'xiao_lin',
          summary: '你暗中收缴了三百亲兵残册，未交还西苑。',
          rumorTo: 'xiao_lin',
          rumorText: '大皇子听说有个跛脚老兵进过宫，眼神像刀子一样刮过慈宁宫的方向。',
        },
      },
    ],
  },
  {
    id: 'evt_heng_washing',
    title: '浣衣局旧档',
    minNight: 1,
    maxNight: 6,
    requirePresent: 'xiao_heng',
    tag: '二皇子 · 身世',
    desc: '内务府整理先朝旧档时，周公公神神秘秘拎出一本发霉的产房记录：二十年前崔贵妃产子当日，浣衣局一名姓苏的宫女暴毙。',
    choices: [
      {
        label: '花银子买断旧档，掌握二皇子命门',
        outcome: '周公公眯眼收了银票。你把那页泛黄的记录折进袖口——若清流知道萧珩并非崔氏血脉，礼部一夜就会塌。',
        statDeltas: { silver: -12, eyes: +6, dread: +6, trust: 0 },
        princeDeltas: { xiao_heng: { favor: -4, ambition: -4 } },
        revealSoftSpot: 'xiao_heng',
        memory: {
          targetId: 'xiao_heng',
          summary: '你从周公公手里买下了浣衣局二十年前的产房旧档。',
          rumorTo: 'xiao_heng',
          rumorText: '二皇子听说你近日频繁翻查先朝内务府旧档，指节在茶盏沿轻叩了两下。',
        },
      },
      {
        label: '卖个顺水人情，连夜送去二皇子府',
        outcome: '萧珩回赠你一柄上好湘妃竹扇，字条上只有四个字：「礼尚往来」。朝中清流对你的风评顿时温和许多。',
        statDeltas: { trust: -6, dread: -10, eyes: +4, silver: +4 },
        princeDeltas: {
          xiao_heng: { favor: +15, ambition: +10 },
          xiao_lin: { favor: -8, ambition: -3 },
        },
        memory: {
          targetId: 'xiao_heng',
          summary: '你将浣衣局旧档原封不动送给二皇子销毁。',
          rumorTo: 'xiao_lin',
          rumorText: '大皇子听说你连夜往礼部送了密函，冷哼一声说你早投了崔家。',
        },
      },
    ],
  },
  {
    id: 'evt_che_cinnabar',
    title: '南书房朱砂帕',
    minNight: 2,
    maxNight: 6,
    requirePresent: 'xiao_che',
    tag: '四皇子 · 暗疾',
    desc: '一场细雨刚停，你路过南书房回廊，见四皇子萧澈手里的紫铜手炉落地，他摸索着去拾，右手却偏了足足三寸——他右眼看不见了。',
    choices: [
      {
        label: '默不作声替他拾起手炉，不点破',
        outcome: '指尖相触时，萧澈的袖口一僵。半晌他低声笑叹：「这宫里眼明的人多，肯装瞎的人少。」他记下了你的体面。',
        statDeltas: { trust: 0, eyes: -6, dread: -4, silver: 0 },
        princeDeltas: {
          xiao_che: { favor: +14, ambition: +8 },
          xiao_heng: { favor: -5, ambition: 0 },
        },
        revealSoftSpot: 'xiao_che',
        memory: {
          targetId: 'xiao_che',
          summary: '雨夜回廊中，你撞见四皇子右眼失明却替他遮掩。',
          rumorTo: 'xiao_jue',
          rumorText: '三皇子听宫人说你与四皇子在南书房雨中久立，颇感意外。',
        },
      },
      {
        label: '故意递上一张无字白纸试探',
        outcome: '萧澈盯着白纸停顿了一瞬，虽很快圆了过去，却彻底明白你已看穿他的伪病与眼疾。空气里弥漫起冷梅般的杀意。',
        statDeltas: { dread: +8, eyes: +6, trust: +4, silver: 0 },
        princeDeltas: { xiao_che: { favor: -10, ambition: -6 } },
        revealSoftSpot: 'xiao_che',
        memory: {
          targetId: 'xiao_che',
          summary: '你在雨夜当面试探出四皇子右眼失明的暗疾。',
          rumorTo: 'xiao_che',
          rumorText: '四皇子合上画轴，把你名字写进了宣纸背面的暗格里。',
        },
      },
    ],
  },
  {
    id: 'evt_yan_will',
    title: '乾清宫窗外影',
    minNight: 2,
    maxNight: 6,
    requirePresent: 'xiao_yan',
    tag: '五皇子 · 残诏',
    desc: '子夜巡查时，你撞见五皇子萧晏缩在乾清宫廊柱后，手指死死攥着红绳玉佛，指甲缝里还沾着白日修剪花枝的草汁。',
    choices: [
      {
        label: '替他披上外氅，问他是不是怕太后',
        outcome: '少年眼圈骤红，低声抖出真话：老皇帝昏迷前塞给他半片撕下的遗诏，藏在玉佛夹层里，上头隐约有个「凛」字。',
        statDeltas: { trust: -6, eyes: -4, dread: 0, silver: 0 },
        princeDeltas: {
          xiao_yan: { favor: +15, ambition: +6 },
          xiao_lin: { favor: 0, ambition: +4 },
        },
        revealSoftSpot: 'xiao_yan',
        memory: {
          targetId: 'xiao_yan',
          summary: '你在乾清宫外安抚五皇子，他向你吐露了玉佛夹层中的残诏。',
          rumorTo: 'xiao_lin',
          rumorText: '有暗桩报给大皇子：乾清宫曾留过半片残诏，似乎与你和五皇子有关。',
        },
      },
      {
        label: '厉声喝止，转头禀报慈宁宫',
        outcome: '太后夸你忠心耿耿，赐下十两金瓜子。萧晏被禁足半日，再看你时，眼里的依赖凉了大半。',
        statDeltas: { trust: +14, silver: +8, eyes: +6, dread: +4 },
        princeDeltas: {
          xiao_yan: { favor: -16, ambition: -8 },
          xiao_heng: { favor: +4, ambition: +2 },
        },
        revealSoftSpot: 'xiao_yan',
        memory: {
          targetId: 'xiao_yan',
          summary: '你将在乾清宫外徘徊的五皇子禀报给了太后。',
          rumorTo: 'xiao_yan',
          rumorText: '五皇子攥着勒出红痕的玉佛，终于明白慈宁宫里没有真正护着他的人。',
        },
      },
    ],
  },
  {
    id: 'evt_palace_rhyme',
    title: '教坊司匿名童谣',
    minNight: 2,
    maxNight: 6,
    tag: '宫廷风波 · 平衡',
    desc: '西市与后宫同时传开一首童谣：「老龙卧榻凤垂帘，五子争珠灯下寒。」太后听完脸色铁青，要你立刻处置。',
    choices: [
      {
        label: '花私库银子封口，压下宫人嚼舌',
        outcome: '银子撒下去，茶房与教坊司一夜安静。风声小了，只是你私库见瘦。',
        statDeltas: { silver: -12, eyes: -14, trust: +6, dread: -4 },
        princeDeltas: { xiao_che: { favor: +6, ambition: +4 } },
      },
      {
        label: '借题发挥，拿几名言官门生杀鸡儆猴',
        outcome: '你在御史台门前贴了封条，朝臣噤若寒蝉，太后颇为满意，但清流记恨于心。',
        statDeltas: { trust: +10, dread: +14, eyes: -6, silver: +4 },
        princeDeltas: { xiao_heng: { favor: -8, ambition: -5 } },
      },
    ],
  },
  {
    id: 'evt_empress_tea',
    title: '慈宁宫夜侍茶',
    minNight: 1,
    maxNight: 7,
    tag: '太后 · 调衡',
    desc: '太后在佛堂捻珠，似无意般问起：「这几日各宫走动频繁，哀家老了，眼花了，你倒说说，这满宫的银子与耳目，可还安分？」',
    choices: [
      {
        label: '呈上私库细账，自请节俭示忠',
        outcome: '太后拍了拍你的手背：「还是你贴心。」她信你更深，却也让旁人觉得你离她太近。',
        statDeltas: { trust: +12, silver: -8, dread: +4, eyes: -4 },
        princeDeltas: {},
      },
      {
        label: '顺势替宫人讨赏，散财买耳目',
        outcome: '你借太后名义赏了各宫茶水钱，耳目灵通不少，私库也略微周转开来。',
        statDeltas: { trust: -6, eyes: +10, silver: +10, dread: -6 },
        princeDeltas: {},
      },
    ],
  },
  {
    id: 'evt_pawn_jade',
    title: '典当旧玉簪',
    minNight: 2,
    maxNight: 7,
    tag: '私库 · 周转',
    desc: '宫中打点处处要银子，你的贴身小丫鬟捧来两支先太妃赏的羊脂玉簪，问要不要托宫外当铺换些现银应急。',
    choices: [
      {
        label: '典当换银，充实私库',
        outcome: '换回一匣足色官银，解了燃眉之急，只是宫外当铺嘴不严，略有风声传回宫里。',
        statDeltas: { silver: +18, eyes: +6, trust: -4, dread: 0 },
        princeDeltas: {},
      },
      {
        label: '留着玉簪，转赠御史台疏通关系',
        outcome: '御史台几位清流收了礼，原本要递的折子悄然压下，朝堂忌惮缓和不少。',
        statDeltas: { dread: -14, eyes: -4, silver: -4, trust: +2 },
        princeDeltas: { xiao_heng: { favor: +4, ambition: 0 } },
      },
    ],
  },
  {
    id: 'evt_emperor_soup',
    title: '乾清宫参汤异香',
    minNight: 4,
    maxNight: 7,
    requirePresent: 'xiao_heng',
    tag: '秘辛 · 皇脉',
    desc: '老皇帝的药渣倒在御药房后院，你闻出一股极淡的附子辛味——那是猛药吊命的法子，有人不想让圣上在第七夜前闭眼。',
    choices: [
      {
        label: '暗查煎药童子，顺藤摸到二皇子头上',
        outcome: '童子吓得全招了。你虽未张扬，二皇子却得知药房走漏风声，储望微挫。',
        statDeltas: { eyes: +10, dread: +6, trust: +4, silver: -4 },
        princeDeltas: {
          xiao_heng: { favor: -10, ambition: -10 },
          xiao_che: { favor: +6, ambition: +5 },
        },
        revealSoftSpot: 'xiao_heng',
        memory: {
          targetId: 'xiao_heng',
          summary: '你查出太医院参汤被动了手脚，直指二皇子。',
          rumorTo: 'xiao_che',
          rumorText: '四皇子听闻乾清宫参汤里多了附子，微笑道：「二哥这是急着等江南折子呢。」',
        },
      },
      {
        label: '装作不知，暗中把药方抄给太医院留证',
        outcome: '你按兵不动，既没得罪礼部，也替自己多留了一条后路。',
        statDeltas: { trust: -4, dread: -8, eyes: -6, silver: +6 },
        princeDeltas: { xiao_heng: { favor: +6, ambition: +6 } },
      },
    ],
  },
  {
    id: 'evt_final_eve',
    title: '禁军换防暗令',
    minNight: 5,
    maxNight: 7,
    tag: '终局前夜 · 军权',
    desc: '老皇帝气若游丝，宫门禁军却在今夜悄悄换了三成生面孔。有人已在为第七夜的钟声做最后铺垫。',
    choices: [
      {
        label: '以慈宁宫名义核验腰牌，稳住禁军',
        outcome: '你亲自提灯走过玄武门，禁军统领俯首听命。朝堂震动，太后对你既倚重又微生戒意。',
        statDeltas: { trust: +8, dread: +12, eyes: -8, silver: -6 },
        princeDeltas: {
          xiao_lin: { favor: +4, ambition: -4 },
          xiao_yan: { favor: +4, ambition: +6 },
        },
      },
      {
        label: '睁一只眼闭一只眼，只保自身耳目周全',
        outcome: '你退回灯影深处，让五位皇子自己去撞破头。',
        statDeltas: { trust: -8, dread: -10, eyes: +8, silver: +8 },
        princeDeltas: {
          xiao_che: { favor: +6, ambition: +6 },
          xiao_jue: { favor: +4, ambition: +4 },
        },
      },
    ],
  },
];
