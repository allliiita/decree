// 夜宴对峙脚本（完整 5 轮不重复预设对白 + 今夜所求目标生成 + 软肋破防选项 + 记忆联动开场白）

import { getPrinceById } from './princes';

// 根据当前在手懿旨与局势，为本次夜宴生成明确的「今夜所求」
export function generateBanquetGoal(princeId, state) {
  const prince = getPrinceById(princeId);
  const ps = state.princes[princeId];
  const chongDecree = state.activeDecrees.find((d) => d.type === 'chong');

  if (chongDecree) {
    return {
      title: `借「${chongDecree.title}」摸清${prince.name}的储位底牌`,
      targetDesc: '进度达 100% 即视为所求达成：额外涨太后信任 +8，且探明其软肋。',
      reward: { trust: +8, favor: +4, revealSoftSpot: true },
      penalty: { trust: -5, eyes: +5 },
      decreeHint: chongDecree.title,
    };
  }

  if (!ps.softSpotKnown) {
    return {
      title: `套出${prince.rank}${prince.name}藏在心底的软肋`,
      targetDesc: '进度达 100% 即探明其软肋并涨朝臣忌惮 +4；失败则打草惊蛇。',
      reward: { dread: +4, revealSoftSpot: true },
      penalty: { eyes: +6, favor: -3 },
    };
  }

  if (state.stats.dread >= 68) {
    return {
      title: `让${prince.name}答应在朝上替你压下弹劾风声`,
      targetDesc: '进度达 100% 即可令朝臣忌惮 -12；失败则风声更紧。',
      reward: { dread: -12, favor: +4 },
      penalty: { dread: +6 },
    };
  }

  if (state.stats.silver <= 32) {
    return {
      title: `迫${prince.name}替你周转一笔私库现银`,
      targetDesc: '进度达 100% 可得私库银两 +14；失败则空手而归。',
      reward: { silver: +14 },
      penalty: { eyes: +4, favor: -4 },
    };
  }

  const defaultGoals = {
    xiao_lin: {
      title: '逼萧凛交出西苑暗桩的联络口风',
      targetDesc: '进度达 100%：太后信任 +6、萧凛储望 +6（或由你拿捏）；失败则西苑戒心更重。',
      reward: { trust: +6, ambition: +6 },
      penalty: { favor: -5, dread: +4 },
    },
    xiao_heng: {
      title: '让萧珩答应在御史台替你说话',
      targetDesc: '进度达 100%：朝臣忌惮 -10、萧珩好感 +6；失败则礼部生嫌。',
      reward: { dread: -10, favor: +6 },
      penalty: { dread: +5, favor: -4 },
    },
    xiao_jue: {
      title: '套出萧珏户部暗账的真正去向',
      targetDesc: '进度达 100%：私库银两 +10、太后信任 +5；失败则被他反将一军。',
      reward: { silver: +10, trust: +5 },
      penalty: { silver: -5, eyes: +5 },
    },
    xiao_che: {
      title: '逼萧澈亮出南书房暗中布置的一枚棋子',
      targetDesc: '进度达 100%：宫人耳目 -8、萧澈储望 +7；失败则更看不透他的局。',
      reward: { eyes: -8, ambition: +7 },
      penalty: { eyes: +6, favor: -4 },
    },
    xiao_yan: {
      title: '稳住萧晏心神，问清乾清宫近夜动静',
      targetDesc: '进度达 100%：太后信任 +7、萧晏好感 +6；失败则少年更添疏离。',
      reward: { trust: +7, favor: +6 },
      penalty: { trust: -5, favor: -5 },
    },
  };

  return defaultGoals[princeId] || defaultGoals.xiao_lin;
}

export const BANQUET_SCRIPTS = {
  xiao_lin: {
    venue: '西苑暖阁 · 松烟炭火',
    opening: (princeState, memories) => {
      const rumor = memories.find((m) => m.rumorTo === 'xiao_lin');
      if (rumor) {
        return `炭盆劈啪作响，萧凛把铁扳指从拇指褪下，重重磕在案上。「女官今夜肯踏进西苑，倒稀奇。${rumor.rumorText.replace(/^大皇子/, '我')}——你是替太后试探我，还是替自己找条活路？」`;
      }
      if (princeState.favor >= 55) {
        return '西苑炉火烧得旺。萧凛难得亲自替你斟了半盏烧刀子，袖口带着旧铁锈味。「这宫里肯坐下来听我说话的没几个。说吧，今夜慈宁宫又递了什么话？」';
      }
      return '西苑门帘一掀，冷风卷着松烟味扑面。萧凛坐在阴影里擦拭一截断箭，头也没抬：「太后的心腹女官深夜登门，准没好事。坐吧，别站着挡灯。」';
    },
    rounds: [
      {
        prompt: '他盯着你腰间的象牙宫牌，语气发沉：「父皇还有几夜？太后是不是已经定好让哪个听话的坐上去？」',
        choices: [
          {
            label: '递上一盏热茶，放低姿态谈边关旧情',
            style: '温情示弱',
            reply: '萧凛冷笑一声，却还是接了茶盏，指腹摩挲着杯沿：「旧情？三年前我被削兵权时，满朝可没人提旧情。不过你这茶，倒比慈宁宫的暖和。」',
            deltas: { favor: +7, ambition: +3, trust: -2, eyes: +2, goalProgress: +25 },
          },
          {
            label: '直言利害：唯有军功压得住朝堂，但我需要你的筹码',
            style: '直球摊牌',
            reply: '他终于抬眼看你，目光如刀：「痛快。比二弟那帮文人绕弯子强多了。你若真敢押注西苑，我把边关旧部的暗信交给你半数。」',
            deltas: { favor: +5, ambition: +9, dread: +4, trust: -3, goalProgress: +35 },
          },
          {
            label: '搬出太后威仪，敲打他莫生妄念',
            style: '以太后压人',
            reply: '铁扳指猛地敲在桌面，茶水溅出半寸。「太后？她真以为一道懿旨就能拴住天下兵马？」他眼神彻底冷了下来。',
            deltas: { favor: -9, ambition: -5, trust: +6, dread: +3, goalProgress: +15 },
          },
        ],
      },
      {
        prompt: '酒过一巡，他忽然压低声音：「二弟在御史台养了那么多清流，你替太后办事，就不怕他登基第一天先拿你开刀？」',
        choices: [
          {
            label: '顺势挑拨：二皇子确已备好弹劾西苑的折子',
            style: '借刀挑拨',
            reply: '萧凛指节捏得发白，眼底燃起寒光：「好个萧珩。女官今夜卖我这个消息，算我欠你一份情。」',
            deltas: { favor: +8, ambition: +7, dread: +3, eyes: +4, rivalId: 'xiao_heng', rivalAmbition: -4, goalProgress: +35 },
          },
          {
            label: '亮出私库诚意，承诺替他打点禁军门路',
            style: '利诱结盟',
            reply: '「银子我西苑确实缺，」他盯着你看了三息，「你既肯出这份血，我便信你三分。」',
            deltas: { favor: +10, ambition: +6, silver: -8, trust: -3, goalProgress: +30 },
          },
          {
            label: '笑而不答，只问他西苑马厩地下埋了什么',
            style: '试探秘密',
            reply: '萧凛动作骤然僵住，袖口微不可察地一紧。「你耳目倒是伸得长。那不过是块废铁——女官，知道太多容易折寿。」',
            deltas: { favor: -6, ambition: -6, eyes: +6, dread: +5, goalProgress: +25 },
          },
        ],
      },
      {
        prompt: '灯芯爆出一朵灯花。他把铁扳指推到桌心：「三句话之内，给我一个信你的理由。否则今夜你就当没来过西苑。」',
        choices: [
          {
            label: '「我替太后跑了十年腿，不想下一朝继续跪着。」',
            style: '交心结盟',
            reply: '萧凛盯着那枚铁扳指，许久忽然大笑两声，笑声沙哑：「好！冲你这句话，若我萧凛能进乾清宫，尚宫局的大印归你。」',
            deltas: { favor: +11, ambition: +8, trust: -4, goalProgress: +35 },
          },
          {
            label: '「你别无选择，除了我，没人能替你递话进慈宁宫。」',
            style: '冷静控场',
            reply: '他眯起眼，收起扳指套回手指：「你比太后更像个掌权的人。行，这笔买卖我认。」',
            deltas: { favor: +4, ambition: +5, dread: +5, trust: +3, goalProgress: +30 },
          },
          {
            label: '起身告辞，留半句话吊他胃口',
            style: '留白退场',
            reply: '「走得倒是干脆。」他背过身去拨炭火，「明日天亮前，给我个准信。」',
            deltas: { favor: +2, ambition: 0, eyes: -4, goalProgress: +15 },
          },
        ],
      },
      {
        prompt: '炭火渐暗，他忽然按住腰间旧刀鞘，声音压得极低：「明日禁军换防，西门守将曾是我的副将。你敢不敢替我递一张字条出去？」',
        choices: [
          {
            label: '接过字条，要求他先立下今夜的口头盟约',
            style: '趁势拿捏',
            reply: '萧凛目光一沉，终究重重点头：「好，你替我递这一回，今夜你要的承诺，我连本带利给你。」',
            deltas: { favor: +6, ambition: +8, dread: +5, trust: -4, goalProgress: +35 },
          },
          {
            label: '婉拒递信，反劝他此时动禁军正中二皇子下怀',
            style: '以退为进',
            reply: '他收回手，长长吐出一口浊气：「……你说得对。险些又着了那帮文人的道。算我欠你一次提醒。」',
            deltas: { favor: +8, ambition: +3, eyes: -4, goalProgress: +28 },
          },
          {
            label: '冷笑反问：私通禁军乃是死罪，殿下不怕我转头禀报太后？',
            style: '威慑施压',
            reply: '暖阁空气骤冷，萧凛盯着你看了半晌，反倒松开刀柄：「你若真想告发，就不会坐在这里喝我的茶。说吧，你到底要什么？」',
            deltas: { favor: -7, ambition: -4, trust: +5, dread: +4, goalProgress: +30 },
          },
        ],
      },
      {
        prompt: '五更梆子隐隐从宫道传来。萧凛立在门边替你挑开厚帘，最后问了一句：「天亮以后，西苑是你的后盾，还是你的刀下鬼？」',
        choices: [
          {
            label: '「只要殿下守约，今夜之后我们便是一条船上的人。」',
            style: '落锤定约',
            reply: '他把铁扳指重新戴稳，沙哑应了一声：「一言为定。慢走，路滑。」',
            deltas: { favor: +9, ambition: +6, trust: -3, goalProgress: +35 },
          },
          {
            label: '「宫里没有永远的盟友，只看谁活到第七夜。」',
            style: '清醒抽身',
            reply: '萧凛唇角扯出一抹冷峻笑意：「说得好。那咱们第七夜见分晓。」',
            deltas: { favor: +2, dread: +4, eyes: -3, goalProgress: +25 },
          },
        ],
      },
    ],
    softSpotChoice: {
      label: '【戳中软肋】轻声提起三年前被烧毁的「三百亲兵名册」',
      reply:
        '「啪」的一声，萧凛手里的茶盏生生捏裂，温茶顺着虎口滴落炭盆，滋啦腾起白烟。他死死盯着你，眼眶发红，半晌才从牙缝里挤出字来：「那三百人……是我亲手送进死地的。太后她侄儿连夜逃了，是我替她烧了名册！你今天拿这事来压我，好……你要什么，说！」',
      deltas: { favor: -12, ambition: -14, dread: +8, trust: +6, goalProgress: +55 },
    },
  },

  xiao_heng: {
    venue: '礼部偏厅 · 湘妃竹影',
    opening: (princeState, memories) => {
      const rumor = memories.find((m) => m.rumorTo === 'xiao_heng');
      if (rumor) {
        return `萧珩慢条斯理地展开湘妃竹扇，指节在青瓷茶盏沿轻叩两下。「女官深夜来访，寒舍生辉。只是听闻${rumor.rumorText.replace(/^二皇子/, '近来')}——不知女官今夜，带的是哪一家的口风？」`;
      }
      if (princeState.favor >= 55) {
        return '青瓷盏里浮着新沏的龙团茶。萧珩含笑起身相迎，温润如玉：「女官操劳慈宁宫诸事，倒还记得来我这儿讨杯清茶。请坐。」';
      }
      return '烛火隔着湘妃竹屏风映出修长人影。萧珩未起身，只淡淡抬手：「女官掌着太后朱笔，来我这清流寒舍，莫非是来替御史台传话的？」';
    },
    rounds: [
      {
        prompt: '他替你斟茶，热气袅袅：「大胤立储，首重礼法与人心。女官在宫中这么多年，觉得五位皇子里，谁最配得上「正统」二字？」',
        choices: [
          {
            label: '顺着他夸赞礼法与清流，捧高他的正统声望',
            style: '顺水推舟',
            reply: '萧珩唇角微弯，折扇轻合：「女官果然是读过书的明白人。朝中门生若有冒犯之处，我明日替你压下。」',
            deltas: { favor: +9, ambition: +8, dread: -5, trust: -2, goalProgress: +30 },
          },
          {
            label: '点破太后心意未定，正统二字还需慈宁宫点头',
            style: '以太后压人',
            reply: '他指节轻轻叩了一下茶盏，笑意不减却凉了三分：「太后垂帘虽重，可史官的笔，终究握在翰林院手里。」',
            deltas: { favor: -6, ambition: -5, trust: +7, dread: +4, goalProgress: +20 },
          },
          {
            label: '反问他：礼部清流真能挡得住西苑的刀、户部的银？',
            style: '直球摊牌',
            reply: '萧珩微微一怔，随即失笑：「好锋利的嘴。刀与银子固然好用，但能让天下人跪下的，从来只有名分。」',
            deltas: { favor: +4, ambition: +4, dread: +3, eyes: +2, goalProgress: +30 },
          },
        ],
      },
      {
        prompt: '他指尖掠过折扇骨间那抹不易察觉的银光：「听说三弟近日在户部动作不小，大皇子也在西苑磨刀。女官夹在中间，不累么？」',
        choices: [
          {
            label: '透露三皇子户部亏空把柄，借清流之手敲打户部',
            style: '借刀挑拨',
            reply: '萧珩眼底掠过一丝精光，指节停在茶盏边：「好一份厚礼。明日早朝，御史台会有十二道折子送到慈宁宫。」',
            deltas: { favor: +10, ambition: +7, dread: +5, rivalId: 'xiao_jue', rivalAmbition: -5, goalProgress: +35 },
          },
          {
            label: '叹息自己身不由己，示弱求他替自己在御史台美言',
            style: '温情示弱',
            reply: '他注视你片刻，语气放柔：「女官何必自轻。只要你心向礼部，清流门生自会替你留三分体面。」',
            deltas: { favor: +7, ambition: +3, dread: -7, trust: -2, goalProgress: +28 },
          },
          {
            label: '漫不经心提起乾清宫参汤里的「附子味」',
            style: '试探秘密',
            reply: '「叮」的一声，指节重重叩在茶盏沿。萧珩收起笑意，声音低如寒冰：「太医院的事，女官还是少闻为妙。」',
            deltas: { favor: -8, ambition: -7, eyes: +6, dread: +5, goalProgress: +32 },
          },
        ],
      },
      {
        prompt: '更鼓敲过三更，他缓缓收扇：「女官，清流最讲站队。今夜过后，你打算站在屏风哪一边？」',
        choices: [
          {
            label: '「我替殿下铺平慈宁宫的路，殿下登基后保我体面。」',
            style: '利害结盟',
            reply: '萧珩起身拱手一礼，姿态无可挑剔：「一言为定。待新朝礼成，紫宸殿偏阁留你一席。」',
            deltas: { favor: +10, ambition: +9, trust: -4, dread: -3, goalProgress: +35 },
          },
          {
            label: '「谁能给大胤一个安稳，我就帮谁——殿下不必急着要答案。」',
            style: '太极留白',
            reply: '他微微颔首，眼神深不可测：「不愧是太后一手调教出来的。那我便拭目以待。」',
            deltas: { favor: +3, ambition: +2, trust: +3, eyes: -3, goalProgress: +20 },
          },
          {
            label: '留下一封空白信笺，笑称「来日填字」',
            style: '高深莫测',
            reply: '萧珩拈起那张素笺对着烛光看了看，低笑出声：「有趣。女官这手笔，比翰林学士还耐人寻味。」',
            deltas: { favor: +6, ambition: +4, dread: +4, goalProgress: +28 },
          },
        ],
      },
      {
        prompt: '他命人撤去凉茶，亲自推过一封未封口的折子：「这是崔御史明日要递的参本，里头提了三个人的名字——女官想划掉哪一个？」',
        choices: [
          {
            label: '提笔划掉自己的名字，顺手添上大皇子旧部',
            style: '借势反击',
            reply: '萧珩抚掌轻笑：「痛快。你我既共执此笔，今夜所求便算成了八分。」',
            deltas: { favor: +8, ambition: +7, dread: -6, rivalId: 'xiao_lin', rivalAmbition: -4, goalProgress: +35 },
          },
          {
            label: '原封推回：「折子递不递得进慈宁宫，还得看我的意思。」',
            style: '亮明底牌',
            reply: '他指尖微顿，眼底闪过忌惮却更添几分郑重：「女官果然手腕了得。好，这封折子我压下了。」',
            deltas: { favor: -3, trust: +6, dread: +4, goalProgress: +32 },
          },
          {
            label: '只提一句：「江南盐税折子还未进京，殿下此时树敌太早。」',
            style: '直指命门',
            reply: '萧珩瞳孔微缩，缓缓将折子收回袖中：「……女官连江南驿报的时辰都算得这么准。佩服。」',
            deltas: { favor: +4, ambition: -4, eyes: +4, goalProgress: +38 },
          },
        ],
      },
      {
        prompt: '烛影摇晃，夜已极深。萧珩拢起湘妃扇，微笑道：「茶尽了，女官今夜可曾拿到满意的答复？」',
        choices: [
          {
            label: '「殿下的体面，我收下了；明日慈宁宫见分晓。」',
            style: '体面收束',
            reply: '他含笑拱手相送：「夜露深重，女官保重。」',
            deltas: { favor: +6, dread: -4, goalProgress: +30 },
          },
          {
            label: '「答复够不够，要看明日御史台安静不安静。」',
            style: '暗留余威',
            reply: '萧珩笑意微敛，点头道：「放心，明日早朝必叫女官称心。」',
            deltas: { favor: -2, dread: +3, trust: +4, goalProgress: +32 },
          },
        ],
      },
    ],
    softSpotChoice: {
      label: '【戳中软肋】低声问起二十年前浣衣局那名姓苏的早逝宫女',
      reply:
        '湘妃竹扇「啪」地跌落案面，藏在扇骨里的半寸银簪滑出寒光。萧珩温润的面具瞬间碎裂，指节在瓷盏上连叩三下，声音发颤却强撑镇定：「……周公公把旧档卖给你了？你若敢把这页纸递到御史台，我保证你走不出礼部大门——开个价吧，女官，要银子还是人情？」',
      deltas: { favor: -14, ambition: -15, dread: +10, silver: +10, goalProgress: +55 },
    },
  },

  xiao_jue: {
    venue: '户部花厅 · 沉香算珠',
    opening: (princeState, memories) => {
      const rumor = memories.find((m) => m.rumorTo === 'xiao_jue');
      if (rumor) {
        return `沉香木算盘珠拨得噼啪脆响。萧珏笑眯眯递来一碟桂花糕：「女官来得正好！我刚听说${rumor.rumorText.replace(/^三皇子/, '外头传')}——怎么，这笔买卖不打算带我玩了？」`;
      }
      if (princeState.favor >= 55) {
        return '花厅暖意融融，案上摆着刚出炉的江南点心。萧珏笑得眼睛弯成月牙：「就知道女官今夜会来！先尝块杏仁酥，匣底的东西我可没盖印，放心拿。」';
      }
      return '萧珏一边拨算珠一边抬眼笑：「稀客稀客。太后身边的大红人光临寒舍，我这户部的账本可得赶紧藏一藏了。」';
    },
    rounds: [
      {
        prompt: '他把算盘往你面前一推：「女官，宫里人人谈忠孝、谈礼法，其实掰开了揉碎了，不都是银子么？你今夜来，打算做哪一笔生意？」',
        choices: [
          {
            label: '顺着他谈银两周转，互换宫中消息',
            style: '生意往来',
            reply: '萧珏一拍大腿，笑声爽朗：「就喜欢跟爽快人打交道！这包银票你先拿去打点耳目，算我赊给你的。」',
            deltas: { favor: +9, ambition: +6, silver: +10, eyes: +3, trust: -2, goalProgress: +32 },
          },
          {
            label: '提醒他：盐商出身若无太后撑腰，清流随时能掀了户部',
            style: '敲打利害',
            reply: '算盘珠停了半息，萧珏笑容微敛：「女官提醒得是。二哥那帮清流，确实每天都想咬我一口。」',
            deltas: { favor: -4, ambition: -5, trust: +6, dread: +4, goalProgress: +26 },
          },
          {
            label: '笑问他：替太后修佛塔背的黑锅，打算什么时候翻出来？',
            style: '试探秘密',
            reply: '他手指在沉香珠上一顿，眯起狐狸似的眼睛：「哟，女官连这本双面账都知道？看来今晚的茶，得换最贵的龙井。」',
            deltas: { favor: +2, ambition: -4, eyes: +5, trust: -3, goalProgress: +35 },
          },
        ],
      },
      {
        prompt: '他压低嗓音，往你茶杯里添了半勺蜜：「老实说，我那四个兄弟，大皇子太硬，二皇子太假，四皇子太阴，五弟太嫩。女官觉得，谁坐龙椅最划算？」',
        choices: [
          {
            label: '「谁能让户部与慈宁宫都赚得盆满钵满，谁就最划算。」',
            style: '投其所好',
            reply: '萧珏哈哈大笑，眼里亮起野心：「女官这话说到我心坎里了！若真让我坐上去，这天下账本，头一页写你名字。」',
            deltas: { favor: +10, ambition: +9, silver: +6, trust: -3, goalProgress: +34 },
          },
          {
            label: '挑拨离间：二皇子正查江南盐税，准备拿你祭旗',
            style: '借刀挑拨',
            reply: '他笑容顿时冷了一半，算珠拨得飞快：「好个二哥，既不给活路，那就别怪我断了礼部的俸银。」',
            deltas: { favor: +8, ambition: +6, dread: +3, rivalId: 'xiao_heng', rivalAmbition: -5, goalProgress: +34 },
          },
          {
            label: '放软语气，诉苦私库吃紧、太后懿旨难办',
            style: '示弱讨银',
            reply: '萧珏叹了口气，从袖中摸出一锭官银推过来：「女官也不容易。拿去应急，回头替我在太后面前多说两句好话就行。」',
            deltas: { favor: +5, ambition: +3, silver: +12, trust: -4, goalProgress: +25 },
          },
        ],
      },
      {
        prompt: '夜深了，他收起算盘，难得收了笑脸：「女官，人情债最难还。你今夜欠我，还是我欠你？」',
        choices: [
          {
            label: '「殿下欠我一个新朝的太平，我替殿下挡住慈宁宫的风雨。」',
            style: '深度结盟',
            reply: '萧珏郑重拱手，第一次收起商贾油滑：「成交。这笔大买卖，我萧珏认账。」',
            deltas: { favor: +10, ambition: +8, trust: -3, goalProgress: +34 },
          },
          {
            label: '「两清最好，宫里账太厚，压死人。」',
            style: '抽身平衡',
            reply: '他挑眉一笑：「女官果然比我还会算账。行，两清！」',
            deltas: { favor: +3, ambition: 0, dread: -4, eyes: -4, goalProgress: +22 },
          },
        ],
      },
      {
        prompt: '他忽从袖底摸出一张盖着户部暗戳的空白银票，推到你面前：「若今夜你替我向太后递一句好话，这上面数字由你填。」',
        choices: [
          {
            label: '不填银数，只写下「今夜所求」四个字推回去',
            style: '直奔主题',
            reply: '萧珏盯着那四个字哈哈大笑：「好！不贪小钱贪大局，女官这格局我服气，就按你说的办！」',
            deltas: { favor: +7, ambition: +5, trust: +3, goalProgress: +38 },
          },
          {
            label: '收下银票，顺口提醒他内务府近日查库甚严',
            style: '人情换利',
            reply: '他眼神微动，立刻明白你在替他示警：「多谢女官提点，这份情我双倍记账。」',
            deltas: { favor: +9, silver: +10, eyes: +3, goalProgress: +30 },
          },
          {
            label: '冷冷推回：「收了殿下的银票，明日我就成了户部的人了。」',
            style: '清高立威',
            reply: '萧珏收起笑脸，反倒多了几分敬畏：「难怪太后唯独信你。行，那咱们公事公办。」',
            deltas: { favor: -3, trust: +6, dread: +4, goalProgress: +28 },
          },
        ],
      },
      {
        prompt: '灯烛见底，萧珏亲自拎起一盏宫灯送你到廊下：「这笔账，今夜算平了么？」',
        choices: [
          {
            label: '「算平了。明日户部若有难处，差人递个点心匣便是。」',
            style: '留一线暗道',
            reply: '他眯眼笑道：「一定挑最酥的杏仁酥。女官慢走！」',
            deltas: { favor: +7, silver: +4, goalProgress: +30 },
          },
          {
            label: '「账永远算不平，殿下好自为之。」',
            style: '冷峻收场',
            reply: '萧珏拨了两下算珠，叹笑道：「女官真是块难啃的硬骨头。」',
            deltas: { dread: +4, trust: +3, goalProgress: +26 },
          },
        ],
      },
    ],
    softSpotChoice: {
      label: '【戳中软肋】轻提城外温泉别庄与内务府的「雪参丸」',
      reply:
        '沉香木算盘珠「哗啦」一声散在案上。萧珏脸上那副永远挂着的笑面具彻底消失，眼底涌上罕见的惊惶与戾气：「……别碰我妹妹。女官，户部的银子、我的储望，你想要多少都可以谈，但内务府下个月的雪参丸，一粒都不能断！求你……算我欠你一条命。」',
      deltas: { favor: -10, ambition: -14, trust: +5, silver: +14, goalProgress: +55 },
    },
  },

  xiao_che: {
    venue: '南书房 · 残梅与紫铜炉',
    opening: (princeState, memories) => {
      const rumor = memories.find((m) => m.rumorTo === 'xiao_che');
      if (rumor) {
        return `四皇子萧澈掩唇轻咳两声，月白狐裘里揣着紫铜手炉。「雨夜寒重，女官竟肯来我这冷清地方。听闻${rumor.rumorText.replace(/^四皇子/, '宫里近来')}——不知女官手里这盘棋，可还缺一颗闲子？」`;
      }
      if (princeState.favor >= 55) {
        return '南书房只点一盏素纱灯。萧澈搁下沾着朱砂的画笔，温声笑道：「女官来了。炉上温着梅花露，刚巧不烫口。」';
      }
      return '萧澈背对着灯影研墨，咳声在空旷书房里显得格外轻。「太后娘娘莫非连我这个将死之人，也要派心腹来敲打一番？」';
    },
    rounds: [
      {
        prompt: '他把刚画好的一枝红梅推到灯下，唇角含笑：「女官瞧这幅画，枝头花开得太满，是不是该剪掉几枝，才不至于压断了树？」',
        choices: [
          {
            label: '顺着画意试探：殿下想剪的是西苑的枝，还是礼部的枝？',
            style: '借画论局',
            reply: '萧澈眼里闪过一丝激赏，轻咳笑道：「跟聪明人说话就是省力。礼部那枝开得太盛，最招风雪。」',
            deltas: { favor: +9, ambition: +8, dread: +3, rivalId: 'xiao_heng', rivalAmbition: -4, goalProgress: +34 },
          },
          {
            label: '关切他的病体，劝他莫操劳朝局',
            style: '温言试探',
            reply: '他折起沾着一点朱砂的手帕，笑得意味深长：「女官真信我是个病秧子？也罢，信了也好。」',
            deltas: { favor: +6, ambition: +4, eyes: -3, goalProgress: +22 },
          },
          {
            label: '直接点破教坊司那首讥讽太后的童谣是他所写',
            style: '直揭秘密',
            reply: '南书房瞬间静得能听见灯花爆裂。萧澈缓缓抬眼，没有否认，只轻声道：「词是我写的，可唱出去的是满城人心。女官敢去告发么？」',
            deltas: { favor: -7, ambition: -6, trust: +7, dread: +6, goalProgress: +38 },
          },
        ],
      },
      {
        prompt: '他捧起紫铜手炉暖手，声音轻得像雾：「这宫里每个人都想赢，可女官有没有想过，真正能笑到最后的，往往是那个最先装输的人？」',
        choices: [
          {
            label: '「若殿下真有掀翻棋盘的本事，我愿替你掌灯。」',
            style: '暗中结盟',
            reply: '萧澈指尖一顿，唇边泛起难得的真笑：「好一个掌灯人。那从今夜起，南书房的暗门向你敞开。」',
            deltas: { favor: +11, ambition: +10, trust: -4, eyes: -3, goalProgress: +36 },
          },
          {
            label: '「装输太久，容易假戏真做，真被太后忘在角落。」',
            style: '冷静敲打',
            reply: '他微微颔首：「女官言之有理。所以第七夜之前，我总得落一子，叫大家听个响。」',
            deltas: { favor: +4, ambition: +5, dread: +3, goalProgress: +28 },
          },
          {
            label: '反将一军：暗示自己手上有教坊司乐官沈娘子的供词',
            style: '反客为主',
            reply: '萧澈眯眼笑了，眼底却无半分暖意：「女官果然深得太后真传。罢了，这局算你占先。」',
            deltas: { favor: -6, ambition: -7, trust: +5, eyes: +5, goalProgress: +34 },
          },
        ],
      },
      {
        prompt: '窗外起了微风，素纱灯轻轻一晃。他垂眸道：「女官今夜走后，这盏灯我是吹灭，还是留着？」',
        choices: [
          {
            label: '「留着。第七夜之前，我还会再来南书房。」',
            style: '定约',
            reply: '「一言为定。」他轻声咳了一下，袖中紫铜手炉泛出微光。',
            deltas: { favor: +8, ambition: +7, trust: -2, goalProgress: +30 },
          },
          {
            label: '「吹了吧，暗处才好看清旁人的破绽。」',
            style: '深藏不露',
            reply: '萧澈低笑出声：「女官比我还懂藏锋。请慢走。」',
            deltas: { favor: +5, ambition: +4, eyes: -5, goalProgress: +28 },
          },
        ],
      },
      {
        prompt: '他用画笔蘸了点朱砂，在宣纸一角点了颗孤星：「五弟近日夜里总往乾清宫跑，女官可知他怀里揣着什么？我可以替你截下来，只要你答应我一件事。」',
        choices: [
          {
            label: '顺势套话：先让他亮出筹码，再谈条件',
            style: '反客为主',
            reply: '萧澈失笑摇头：「真是一点便宜都不肯让。也罢，我先把南书房的暗线交给你，算作诚意。」',
            deltas: { favor: +6, ambition: +5, eyes: -4, goalProgress: +38 },
          },
          {
            label: '冷言制止：「五皇子是慈宁宫的人，殿下别把算盘打到他头上。」',
            style: '立界护人',
            reply: '他轻叹一声，搁下画笔：「女官心底到底还是留了三分软处。好，我不碰他便是。」',
            deltas: { favor: +3, trust: +5, dread: +2, goalProgress: +26 },
          },
        ],
      },
      {
        prompt: '墨香将散，萧澈把那幅未干的红梅卷起系上素绳，递到你案边：「画成了，女官今夜可还尽兴？」',
        choices: [
          {
            label: '收下画卷：「这幅画，我替殿下带出南书房。」',
            style: '共谋入局',
            reply: '萧澈眼里映出一点微暖灯影：「多谢掌灯人。」',
            deltas: { favor: +8, ambition: +6, goalProgress: +32 },
          },
          {
            label: '留画于案：「画太险，还是留在南书房最稳妥。」',
            style: '全身而退',
            reply: '他轻笑颔首：「女官果然谨慎。夜深路寒，慢行。」',
            deltas: { eyes: -5, trust: +4, goalProgress: +26 },
          },
        ],
      },
    ],
    softSpotChoice: {
      label: '【戳中软肋】故意把烛台挪到他右侧盲区，轻声问他「可还看得清画上红梅？」',
      reply:
        '紫铜手炉猛地滑落膝头，在青砖上滚出闷响。萧澈的右眼微微失焦，手指本能地按住桌面稳住身形，脸色刹那间比月白狐裘还要苍白。他死死闭了闭眼，再睁开时只剩苦笑与寒意：「……那半碗慢毒，终究还是毁了我一只眼。女官好毒的眼力，你赢了，说吧，你要我退到哪一步？」',
      deltas: { favor: -13, ambition: -15, dread: +7, trust: +5, goalProgress: +55 },
    },
  },

  xiao_yan: {
    venue: '慈宁宫偏院 · 海棠灯影',
    opening: (princeState, memories) => {
      const rumor = memories.find((m) => m.rumorTo === 'xiao_yan');
      if (rumor) {
        return `五皇子萧晏坐在廊下，手指把颈间的红绳玉佛攥得发白。「姐，你来了……${rumor.rumorText.replace(/^五皇子/, '我都听说了')}。你是不是也觉得，我只是母后手里最没用的那个？」`;
      }
      if (princeState.favor >= 60) {
        return '海棠树下挂着两盏羊角灯。萧晏一见你便迎上来，指甲缝里还沾着修剪花枝的草汁：「姐！我就知道你忙完母后那边的事会来看我。快坐，我温了桂花酿。」';
      }
      return '萧晏低头摆弄着剪下的海棠枝，听见脚步声身子微微一僵，下意识攥紧了红绳玉佛：「女官深夜过来，是母后又要罚我抄经了么？」';
    },
    rounds: [
      {
        prompt: '他仰起脸看你，眼底带着少年人的不安与倔强：「四位皇兄个个手握权柄，只有我整天待在慈宁宫。姐，你说母后到底是疼我，还是只想要个听话的？」',
        choices: [
          {
            label: '坦诚点醒他：宫里没有白给的宠爱，想活命就得自己立起来',
            style: '点醒成长',
            reply: '萧晏怔了很久，慢慢松开攥着玉佛的手，掌心已被红绳勒出深痕。「我明白了……我不能一辈子躲在母后裙角底下。」',
            deltas: { favor: +10, ambition: +10, trust: -4, goalProgress: +35 },
          },
          {
            label: '柔声安抚：太后最疼你，只要乖顺，储君之位早晚是你的',
            style: '温和哄劝',
            reply: '他勉强笑了笑，把玉佛塞回领口，眼神却暗了一分：「你和母后说的话，一模一样。」',
            deltas: { favor: +4, ambition: +3, trust: +6, goalProgress: +20 },
          },
          {
            label: '试探他每晚去乾清宫窗外究竟听见了什么',
            style: '探问秘密',
            reply: '少年脸色骤变，猛地捂住胸口玉佛，连退半步：「谁告诉你的？！我只是……只是想去看看父皇……」',
            deltas: { favor: -8, ambition: -5, eyes: +6, trust: +4, goalProgress: +34 },
          },
        ],
      },
      {
        prompt: '他端起桂花酿抿了一口，被呛得轻轻咳嗽，却硬撑着说：「三哥前日笑话我连户部账本都看不懂，大哥看我都像看只笼中雀。姐，你教教我，怎么才能让他们闭嘴？」',
        choices: [
          {
            label: '教他借太后之势敲打诸兄，把慈宁宫变成自己的盾牌',
            style: '授以权谋',
            reply: '萧晏眼里第一次泛出冷光，缓缓点头：「原来如此……只要我先学会用母后的刀，就没人敢轻视我。」',
            deltas: { favor: +9, ambition: +9, trust: +3, dread: +4, goalProgress: +34 },
          },
          {
            label: '悄悄替他打点宫人耳目，提醒他提防三皇子设套',
            style: '暗中护持',
            reply: '他眼圈微红，拉住你的袖口：「这宫里，只有你是真心为我打算的。」',
            deltas: { favor: +11, ambition: +5, eyes: +3, rivalId: 'xiao_jue', rivalAmbition: -3, goalProgress: +30 },
          },
          {
            label: '冷言提醒：你若真想争，先得学会不再依赖任何人',
            style: '严厉淬炼',
            reply: '萧晏咬紧下唇，良久深吸一口气：「好。从今夜起，我不叫你姐姐了——请女官教我。」',
            deltas: { favor: +2, ambition: +11, dread: +3, trust: -3, goalProgress: +32 },
          },
        ],
      },
      {
        prompt: '夜风吹落几片海棠花瓣。他把一枚剪得齐整的花枝递到你手边：「第七夜之后，无论谁坐上那个位置，你都会留在我身边吗？」',
        choices: [
          {
            label: '「若你真能剪断红绳站直了，我就陪你走到那一天。」',
            style: '托付真心',
            reply: '少年用力点头，眼底亮得惊人：「一言为定！我绝不让你失望。」',
            deltas: { favor: +10, ambition: +8, trust: -3, goalProgress: +34 },
          },
          {
            label: '「宫里的路得靠你自己走，我只能护你这一程。」',
            style: '克制分寸',
            reply: '他轻轻「嗯」了一声，把花枝放在石桌上，背影忽然显得不再那么单薄。',
            deltas: { favor: +5, ambition: +5, trust: +4, goalProgress: +26 },
          },
        ],
      },
      {
        prompt: '他忽压低声音，眼底藏着少见的决绝：「母后昨夜又问我，愿不愿意等父皇走后听她垂帘。姐，如果我假装答应她，暗地里自己招揽旧臣，你会帮我瞒着吗？」',
        choices: [
          {
            label: '点头应允，并借机问清他手里还有什么底牌',
            style: '以信换秘',
            reply: '萧晏长长呼出一口气，终于向你彻底敞开心扉：「我就知道你不会告发我。我把实话都告诉你……」',
            deltas: { favor: +9, ambition: +8, trust: -5, goalProgress: +40 },
          },
          {
            label: '正色提醒：「太后耳目遍布六宫，此时逆她只会自取灭亡。」',
            style: '冷静劝阻',
            reply: '少年攥紧红绳玉佛，沉默片刻低下头：「……我听你的。先忍过这七夜。」',
            deltas: { favor: +4, trust: +6, eyes: -4, goalProgress: +30 },
          },
        ],
      },
      {
        prompt: '羊角灯的烛芯跳了跳。萧晏站起身替你理了理被风吹乱的披帛：「姐，今夜的话，只留在海棠树下，好不好？」',
        choices: [
          {
            label: '「好，天知地知，你知我知。」',
            style: '温存定约',
            reply: '他展颜一笑，像极了还没被深宫染寒的少年：「你快回去歇着吧，明日见。」',
            deltas: { favor: +8, trust: +2, goalProgress: +30 },
          },
          {
            label: '「记住你今晚说过的话，莫再回头。」',
            style: '沉声叮嘱',
            reply: '萧晏神色一肃，郑重行礼：「学生谨记女官教诲。」',
            deltas: { ambition: +7, dread: +2, goalProgress: +30 },
          },
        ],
      },
    ],
    softSpotChoice: {
      label: '【戳中软肋】冷声叫他一声「小殿下」，并点破他玉佛夹层里藏着老皇帝的残诏',
      reply:
        '萧晏像被针扎了一般猛地站起，红绳玉佛被他生生扯断，滚落青砖。他浑身发抖，声音带着哭腔却满是怨怒：「别叫我小殿下！！父皇临昏前塞给我那片残诏，上头写的是「凛」字——我怕得要死，我怕母后杀了我，也怕大哥杀了我！你连这都知道……你也是母后派来监视我的，对不对？！」',
      deltas: { favor: -16, ambition: -12, trust: +10, eyes: +6, goalProgress: +55 },
    },
  },
};
