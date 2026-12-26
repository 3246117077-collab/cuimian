'use strict';

// =========================================================================
// 模块：樱川游艺厅 · 野球拳（5位女主 × 25张素材 · 五档脱衣 + 双模式 + 部位特写 + 战后福利 + 进度解锁图鉴）
// 由 apps/gamehall.js 按需加载，接收 (ctx, host)
// =========================================================================

const {
  GH_REPO_BASE,
  state, saveJSON, STORAGE_KEY_CFG, ICONS, esc, getCharColor,
  getCharRecord, formatRichCharStateForSocial,
  getRecentStoryContext, loadAllCharLorebookEntries, sanitizePromptText,
  retrieveBrainMemories, retrieveAcuSummaries,
  callSubApi, tryParseJsonSafe,
  appendToTavernInput, getSharedAudioCtx,
  render, $id, uiWin,
} = ctx;

const YK_ASSET_BASE = `${GH_REPO_BASE || './'}assets/yakyuken/`;
const YK_BATTLE_BASE = `${GH_REPO_BASE || './'}assets/battle/`;
const YK_PROGRESS_KEY = 'st_phone_yakyuken_cleared_v1';
const YK_STAGE_KEY = 'st_phone_yakyuken_stage_v1';

const RPS_META = {
  rock:     { id: 'rock',     name: '石头', icon: '✊', beats: 'scissors' },
  scissors: { id: 'scissors', name: '剪刀', icon: '✌️', beats: 'paper' },
  paper:    { id: 'paper',    name: '布',   icon: '🖐️', beats: 'rock' },
};
const RPS_LIST = ['rock', 'scissors', 'paper'];

const DEFAULT_STAGE_LABELS = [
  '第1档 · 全装穿鞋',
  '第2档 · 脱外套衬衫',
  '第3档 · 仅剩内衣',
  '第4档 · 半裸留胖次',
  '第5档 · 全裸赤足完败',
];

const REWARD_ACTIONS = [
  { id: 'reward_grope',          label: '👐 揉胸',     short: '揉胸',     desc: '双手捧住胸口肆意揉捏把玩' },
  { id: 'reward_suck',           label: '👄 吸乳头',   short: '吸乳头',   desc: '俯身含住嫣红乳头细细舔弄吸吮' },
  { id: 'reward_kiss_nude',      label: '💋 全裸舌吻', short: '全裸舌吻', desc: '紧贴赤裸娇躯第一人称伸舌深吻' },
  { id: 'reward_blowjob',        label: '👅 含弄口交', short: '含弄侍奉', desc: '跪坐床边张口含住细细舔舐吞吐' },
  { id: 'reward_footplay',       label: '🦶 玩脚足交', short: '足部侍奉', desc: '握住纤细脚踝让双足夹住侍奉' },
  { id: 'reward_sex_missionary', label: '🔥 正面操',   short: '正面深入', desc: '分开双腿正面压上缓缓挺入深处' },
  { id: 'reward_sex_doggy',      label: '💥 后入操',   short: '后入冲刺', desc: '扣住纤细腰肢在房中从身后用力顶撞' },
  { id: 'reward_sex_cowgirl',    label: '🐎 骑乘位',   short: '骑乘摇腰', desc: '让她跨坐身上主动起伏摇晃腰肢' },
];

function getRewardActionsForChar() {
  return REWARD_ACTIONS;
}

const INSPECT_GROUPS = {
  face: {
    title: '第一人称亲密舌吻',
    tabs: [
      { id: 'interact_kiss',    label: '💋 第一人称舌吻', minStage: 0 },
      { id: 'reward_kiss_nude', label: '🔥 全裸深吻',     minStage: 4 },
    ],
  },
  chest: {
    title: '胸部细节鉴赏',
    tabs: [
      { id: 'chest_clothed', label: '👔 制服贴合', minStage: 0 },
      { id: 'chest_bra',     label: '👙 贴身内衣', minStage: 2 },
      { id: 'chest_bare',    label: '💗 裸胸特写', minStage: 3 },
    ],
  },
  lower: {
    title: '下身细节鉴赏',
    tabs: [
      { id: 'lower_skirt',   label: '👗 裙底风光', minStage: 0 },
      { id: 'lower_panties', label: '🎀 贴身胖次', minStage: 2 },
      { id: 'lower_nude',    label: '🌸 全裸特写', minStage: 4 },
    ],
  },
  thigh: {
    title: '大腿触碰与摸腿互动',
    tabs: [
      { id: 'interact_leg_touch', label: '🖐️ 摸腿摩挲', minStage: 0 },
      { id: 'lower_skirt',        label: '👗 绝对领域', minStage: 0 },
    ],
  },
  feet: {
    title: '脚部细节与捧脚鉴赏',
    tabs: [
      { id: 'feet_shoes',         label: '👞 穿鞋的脚',   minStage: 0 },
      { id: 'feet_socks',         label: '🧦 穿袜的脚',   minStage: 1 },
      { id: 'interact_hand_foot', label: '🤲 用手捧脚看', minStage: 0 },
      { id: 'feet_bare',          label: '🦶 光脚足底',   minStage: 4 },
    ],
  },
};

const EXTRA_INTERACT_FALLBACK = {
  interact_kiss: '「唔嗯……突然凑过来舌吻……唇舌纠缠在一起喘不过气了……别伸得那么深啊……」',
  interact_leg_touch: '「呀……手怎么贴上大腿了……掌心好热，指尖顺着袜边摩挲过来，腿都在轻轻发抖……」',
  interact_hand_foot: '「喂、干嘛双手直接把脚捧起来细看啊……拇指还在蹭脚心和脚踝，好痒又好羞耻……」',
  reward_kiss_nude: '「唔嗯……光着身子贴在一起伸出舌头这样深吻……脑子晕乎乎的完全抗拒不了……」',
  reward_blowjob: '「唔咕……好烫、嘴里全被塞满了……别按着头啊，会好好舔的……」',
  reward_sex_cowgirl: '「哈啊……要自己坐在上面动吗……每坐下去一次都会顶到最里面……」',
};

// -------------------- 5 位完整实装女主档案与全25张CG专属台词库 --------------------
const YK_CHARS = [
  {
    id: 'maiya', name: '日高舞夜', tag: '高冷学霸 · 图书馆委员', color: '#8b5cf6',
    stageLabels: ['全装校服 · 棕皮鞋', '白衬衫领带 · 过膝袜', '纯白蕾丝内衣 · 过膝袜', '上身半裸 · 白蕾丝胖次', '全裸赤足 · 彻底完败'],
    removedItems: ['校服外套与棕皮鞋', '白衬衫、领带与百褶裙', '白色蕾丝胸罩', '白蕾丝胖次与过膝袜'],
    lines: {
      start: '「只是陪你做一场概率与心理博弈的练习……先把话说在前面，别指望我会轻易输给你。」',
      roleWin: ['「你出拳的习惯太好预测了。」', '「这局是我赢。还打算继续吗？」', '「集中注意力，这种程度的试探赢不了我。」'],
      draw: ['「平局。再来一次。」', '「居然撞到一起了……继续吧。」'],
      roleLose: [
        '「……愿赌服输。只是脱掉校服外套而已，别用那种眼神盯着我看。」',
        '「唔……连衬衫和裙子也要……别靠那么近，我自己解开就是了。」',
        '「你、你够了吧……胸罩也解掉了……别一直盯着我的胸口看啊……」',
        '「……呜……连最后一件也没了……全都给你看光了，你满意了吗……？」',
      ],
      inspect: {
        interact_kiss: '「唔！？你……怎么突然凑这么近吻上来……别把舌头伸进来啊……唔嗯、呼吸乱掉了……」',
        interact_leg_touch: '「喂！手从我大腿上拿开……指尖顺着深紫过膝袜的袜口滑进来，太犯规了……腿要发软了……」',
        interact_hand_foot: '「等一下、你怎么直接双手把我的脚捧在手里看！？袜底的触感全被你摸清了，快放下来……」',
        feet_shoes: '「看鞋子有什么好稀奇的……只是普通的校规乐福鞋而已。别蹲那么低。」',
        feet_socks: '「喂、别突然抓住我的脚踝抬起来！过膝袜隔着手指也很痒的……快放手啊！」',
        feet_bare: '「连过膝袜都脱掉了还非要掰开脚趾细看……你果然是个彻头彻尾的变态……」',
        chest_clothed: '「视线请往上移。隔着西装外套看个不停，很失礼。」',
        chest_bra: '「……只是最普通的白色蕾丝而已，别凑这么近端详啊……脸好烫……」',
        chest_bare: '「呜……别盯着乳头看……空气好凉，硬起来也是因为你一直盯着看的错……」',
        lower_skirt: '「干什么突然拉我裙角！？虽然只是裙底……但这也太越界了！」',
        lower_panties: '「别、别把视线停在那种地方……内裤边缘都勒出印子了，别看啊……」',
        lower_nude: '「……呜……下面全露出来了……求你别再凑近看了……好丢人……」',
      },
      reward: {
        reward_grope: '「唔啊……手太重了……别这么用力揉啊……乳、乳头被掌心蹭得发麻了……嗯呜……」',
        reward_suck: '「哈啊……！？别、别直接用嘴吸啊……好湿、好烫……那里不是给你这样含着吸的……呜嗯……」',
        reward_kiss_nude: '「唔嗯……光着身子被你压着舌吻……舌尖纠缠得退不开，嘴角都牵出银丝了……头好晕……哈啊……」',
        reward_blowjob: '「唔咕……明明是猜拳输了，为什么连这种事都要照做……别盯着我看，我、我会好好含住舔的……唔嗯……」',
        reward_footplay: '「要我用脚帮你……这种屈辱的事……唔、好烫在跳动……脚心黏糊糊的，别催我加速啊……」',
        reward_sex_missionary: '「啊……进、进来了……好满……明明只是玩猜拳而已……为什么会变成这样……嗯啊、慢一点……」',
        reward_sex_doggy: '「唔呜……别抓着我的腰从后面顶……太深了……头发全乱了，不要看我现在的脸……啊嗯……」',
        reward_sex_cowgirl: '「哈啊……居然让我自己跨在上面动……往下坐得太深了……别一直盯着我晃动的胸口看啊……呜嗯……」',
      },
    },
  },
  {
    id: 'alisa', name: '西园寺爱丽莎', tag: '金发双马尾 · 财团千金', color: '#f59e0b',
    stageLabels: ['紧身改短校服 · 皮鞋', '敞领白衬衫 · 黑丝吊带袜', '华丽蕾丝内衣 · 黑丝吊带袜', '傲人半裸 · 蕾丝胖次', '全裸赤足 · 千金败北'],
    removedItems: ['改短校服外套与皮鞋', '白衬衫与短裙', '华丽蕾丝胸罩', '蕾丝胖次与黑丝吊带袜'],
    lines: {
      start: '「哼哼，敢挑战本小姐玩野球拳？待会儿输光了可别哭鼻子求饶哦！」',
      roleWin: ['「哈哈！本小姐的直觉可是顶级的，你差远了！」', '「就这点本事还想看我脱衣服？再练十年吧！」'],
      draw: ['「切，居然平手！再来，这次我绝对赢你！」', '「别学我出一样的拳啊，快点下一把！」'],
      roleLose: [
        '「啧、只是碰巧让你赢了一局！外套脱了更凉快，鞋子也踢掉好了，别得意！」',
        '「喂！你的眼睛往哪瞄呢！这可是高定蕾丝内衣和吊带袜……准看一眼，不准流口水！」',
        '「呜……居然连胸罩都……这么重的东西露出来很羞耻的啊！不准笑，也不准一直盯着！」',
        '「不、不可能……本小姐竟然全脱光了……呜呜……别靠过来了啦，欺负人……」',
      ],
      inspect: {
        interact_kiss: '「唔哇！？敢偷袭本小姐的嘴唇——唔嗯……别把舌头硬挤进来啦……坏蛋，心跳都要炸了……哈啊……」',
        interact_leg_touch: '「呀！？手怎么贴到黑丝大腿上去了！吊带扣都被你指尖勾得发紧了，别顺着丝袜往上摸啦！」',
        interact_hand_foot: '「喂！居然直接双手捧起本小姐的丝袜脚细看……拇指别隔着黑丝蹭脚心啊，好痒好羞耻……」',
        feet_shoes: '「这双可是限量订制皮鞋哦，眼光倒是不错嘛，只准远远看！」',
        feet_socks: '「呀！？干嘛突然捧起我的脚看黑丝啦！油亮丝袜贴得那么紧，别乱摸脚心啊笨蛋！」',
        feet_bare: '「唔……光溜溜的脚丫全被你握在手里了……脚趾别乱抠啊，好痒好羞耻……」',
        chest_clothed: '「哼，是不是被校服紧绷的弧度迷住了？本小姐的身材本来就是绝品嘛。」',
        chest_bra: '「喂、别把脸凑到乳沟前面啊！这件高定蕾丝很贵的，看够了没有啦！」',
        chest_bare: '「呜啊……这么大的胸全露给你看了……别一直盯着粉色的地方看啦，心脏跳好快……」',
        lower_skirt: '「喂！掀大小姐的裙子可是重罪哦！……虽然、虽然只看一眼的话也不是不行……」',
        lower_panties: '「别直勾勾盯着人家内裤和吊带看啊变态！蕾丝边都被你看得发烫了啦！」',
        lower_nude: '「呜呜……连下面都彻底被你看光了……绝对不准告诉别人，不然我饶不了你……」',
      },
      reward: {
        reward_grope: '「呀啊……手指全陷进肉里了啦……这么用力抓着揉，胸口又酸又涨……嗯啊……别捏那里……」',
        reward_suck: '「呜哇……舌头绕着乳头打转……受不了了，本小姐才不会因为被吸胸就发软呢……哈啊……」',
        reward_kiss_nude: '「唔嗯……光溜溜贴在一起还要伸舌深吻……胸口全压在你身上了啦……别吮那么用力，嘴唇好麻……哈啊……」',
        reward_blowjob: '「唔咕……居然让西园寺大小姐跪着含住……太烫了喉咙顶到了……别按着我双马尾催啦，在好好舔了……唔嗯……」',
        reward_footplay: '「让我用脚踩着帮你弄？哼、真是没救的变态……唔，脚心被蹭得好热，别射在人家脚上啊！」',
        reward_sex_missionary: '「啊嗯……好大、顶到最里面了……金发都在晃……别一边撞一边看我丢脸的样子啦……呜啊……」',
        reward_sex_doggy: '「呀啊……像小狗一样从后面被你顶……屁股拍得啪啪响太羞耻了……慢、慢点啦要坏掉了……」',
        reward_sex_cowgirl: '「哈啊……要本小姐自己在上面摇腰吗……太深了每坐下去胸口都在剧烈乱晃……不准仰着头笑啦……呜嗯！」',
      },
    },
  },
  {
    id: 'rui', name: '鹦川流衣', tag: '24岁班主任 · 知性御姐', color: '#38bdf8',
    stageLabels: ['双排扣教师西装 · 高跟', '白衬衫铅笔裙 · 油亮黑丝', '暗色熟女蕾丝 · 黑丝美腿', '丰满半裸 · 暗色胖次', '全裸赤足 · 师道崩解'],
    removedItems: ['教师西装外套与高跟鞋', '白衬衫与铅笔裙', '暗色蕾丝胸罩', '暗色胖次与油亮黑丝'],
    lines: {
      start: '「真是拿你没办法……只是为了舒缓学习压力才破例陪你玩一次，点到为止哦。」',
      roleWin: ['「呵呵，老师好歹比你多吃了几年饭，心理战你还嫩了点。」', '「这局老师赢了哦。要不要趁现在乖乖认输？」'],
      draw: ['「平手呢，看来师生之间还挺有默契的。」', '「又一样了，再来一局吧。」'],
      roleLose: [
        '「哎呀……居然输给学生了。脱掉西装外套和高跟鞋确实轻松不少，你可别乱瞄哦。」',
        '「等、等一下，真的要脱到只剩内衣吗……门锁好了吧？真是太胡闹了……」',
        '「唔……连胸罩也……在自己学生面前露出这副模样，老师明天还怎么站上讲台啊……」',
        '「……哈啊……全都脱光了……老师彻底输给你了，别再用那种灼热的眼神看着我了……」',
      ],
      inspect: {
        interact_kiss: '「唔嗯！？学生怎么能突然吻班主任……还伸舌头撬开嘴唇……唔、太近了，老师的理智要融化了……哈啊……」',
        interact_leg_touch: '「呀……手掌怎么顺着黑丝大腿滑上去了……隔着丝袜都能感觉到你的热度，快停下，这太越界了……」',
        interact_hand_foot: '「喂、把老师穿着黑丝的脚直接捧在掌心摩挲……还凑那么近看脚尖，你这家伙真是越来越大胆了……」',
        feet_shoes: '「老师这双高跟皮鞋走了一天课室呢，别蹲在脚边看啦，像什么样子。」',
        feet_socks: '「呀……怎么把老师的黑丝脚直接抱起来了！丝袜都有点温热了，快放下啦……」',
        feet_bare: '「连黑丝都脱了还仔仔细细摩挲脚底……你这家伙，对老师的脚这么执着吗……」',
        chest_clothed: '「咳、视线请回到黑板……不对，回到老师脸上来。别总盯着衬衫扣子看。」',
        chest_bra: '「这套成熟款式的蕾丝本来不想让任何人看到的……你看得老师浑身发热了……」',
        chest_bare: '「唔……别把视线死死锁在乳晕上啊……明明是老师，却被你看得抬不起头……」',
        lower_skirt: '「喂！撩起班主任的包臀裙也太大胆了吧……快松手，被别人看到就完了……」',
        lower_panties: '「别这么近距离盯着老师的贴身内裤看……那里、那里好像有点湿了，不要看……」',
        lower_nude: '「呜……全部展露在学生眼前了……老师现在什么威严都没剩下了……」',
      },
      reward: {
        reward_grope: '「唔嗯……被学生这样双手包住揉捏……好软、好羞耻……手指别掐着乳尖转啊……哈啊……」',
        reward_suck: '「啊……别像小宝宝一样含着老师的胸吸个不停……声音好色情……腰要软掉了……呜嗯……」',
        reward_kiss_nude: '「唔嗯……光着身子和学生唇舌交缠……温柔又霸道得喘不过气……老师的脸肯定烧透了吧……哈啊……」',
        reward_blowjob: '「唔咕……在学生面前跪下来用嘴侍奉什么的……太炽热了，舌头都要麻掉……别一直叫我老师啊……唔嗯……」',
        reward_footplay: '「用老师的脚帮你摩擦……真是败给你了……脚趾夹住的时候，你抖得好厉害呢……别弄脏老师的脚哦……」',
        reward_sex_missionary: '「哈啊……真的放进老师身体里了……好滚烫……班主任被学生压在身下欺负什么的……啊嗯……」',
        reward_sex_doggy: '「唔啊……从后面撞得太重了……胸口晃得好厉害……不要这样抓着老师的腰深顶啊……嗯呜……」',
        reward_sex_cowgirl: '「哈啊……居然要老师跨坐在上面自己动……太深了，每次起伏都压到最敏感的地方……要失态了啦……呜嗯……」',
      },
    },
  },
  {
    id: 'hotaru', name: '静内萤火', tag: '桃粉短发 · 元气领袖', color: '#f472b6',
    stageLabels: ['衬衫马甲校服 · 皮鞋', '松领结白衬衫 · 深紫棉袜', '元气蝴蝶结内衣 · 深紫棉袜', '羞涩半裸 · 可爱胖次', '全裸赤足 · 元气破功'],
    removedItems: ['马甲外套、蝴蝶结与皮鞋', '白衬衫与百褶裙', '蝴蝶结胸罩', '可爱胖次与深紫棉袜'],
    lines: {
      start: '「哦哦！野球拳听起来超刺激的嘛！放心吧，本大姐头猜拳从来没怕过谁！」',
      roleWin: ['「耶！赢啦赢啦！怎么样，服不服气呀？」', '「哼哼，你的套路我一眼就看穿了哦！」'],
      draw: ['「诶——居然撞拳了！再来再来！」', '「默契太好啦，下一把定胜负！」'],
      roleLose: [
        '「呜哇真输啦！好吧好吧，马甲和大蝴蝶结脱掉，鞋子也甩掉，下一局肯定翻盘！」',
        '「等等等等！真要脱到只剩内衣啊！？平时开玩笑归开玩笑，现在心跳超快的啦……」',
        '「呜哇不要看了啦！胸罩解掉好凉、好羞耻……平时我明明很大胆的，怎么现在手都在抖……」',
        '「全、全脱光了……呜呜，这回是真的彻底投降啦……别靠那么近看着人家嘛……」',
      ],
      inspect: {
        interact_kiss: '「唔哇！？怎么突然亲上来还伸舌头啦——唔嗯……人家平时那么能闹腾，被你一吻脑子直接空白了……哈啊……」',
        interact_leg_touch: '「呀啊！别突然摸人家大腿和长袜边缘啦！痒酥酥的鸡皮疙瘩都起来了，好害羞呀！」',
        interact_hand_foot: '「哇呀！双手捧起人家的袜脚看得那么仔细……别用大拇指一直揉脚心啦，真的会笑得腿软的！」',
        feet_shoes: '「干嘛突然看我的鞋子呀？是不是跑了一天有点沾灰啦，别盯那么近嘛！」',
        feet_socks: '「哇呀！别突然抓人家的脚抬起来啦！挠脚心我会笑出声的，快放开啦！」',
        feet_bare: '「光脚被你这么捧着看脚趾……好痒又好害羞，脚趾都不自觉蜷起来了啦！」',
        chest_clothed: '「喂喂喂！眼神飘到哪里去了呀，马甲上的金扣子有那么好看吗？」',
        chest_bra: '「呜……这件蝴蝶结内衣本来觉得挺可爱的，被你这么盯着看瞬间羞死人了啦！」',
        chest_bare: '「呀！别直勾勾盯着胸看啦……平时大咧咧的气势完全没了，脸肯定红透了对不对……」',
        lower_skirt: '「喂！突然掀人家裙摆太犯规了吧！……笨蛋，快别看啦！」',
        lower_panties: '「呜呜……连内裤的花边都要凑这么近看……你这家伙平时藏得够深嘛……」',
        lower_nude: '「全露出来了啦……别看那么仔细呀，人家真的要找地缝钻进去了……」',
      },
      reward: {
        reward_grope: '「呀啊……突然这样揉上来太犯规了啦……软绵绵的都被你捏变形了……嗯呜、别揉乳头啦！」',
        reward_suck: '「呜哇！？别用舌头舔那里呀……酥酥麻麻的一直往脑门冲……讨厌、声音止不住了……啊嗯……」',
        reward_kiss_nude: '「唔嗯……光着身子贴这么近还伸舌头深吻……嘴里全是你的味道，平时的大姐头气势碎得渣都不剩了……哈啊……」',
        reward_blowjob: '「唔咕……好大好热、嘴都快合不拢了……别笑着看我啦，我会乖乖伸舌头舔干净的……唔嗯……」',
        reward_footplay: '「用双脚夹着帮你蹭什么的……呜、热乎乎的在脚心顶来顶去，好像我也变得好奇怪了……」',
        reward_sex_missionary: '「哈啊……真的进来了……好紧好热……平时闹腾的劲头全没了，只能抓着你的肩膀喘气……呜啊……」',
        reward_sex_doggy: '「呀啊……从后面顶得好深……太快了要撑不住啦……别拍人家屁股啦大笨蛋……嗯啊……」',
        reward_sex_cowgirl: '「哈啊……要我跨在上面自己摇吗……每坐下去一次都又麻又涨……别握着我的腰往上顶啦要受不了了……呜啊！」',
      },
    },
  },
  {
    id: 'natsumi', name: '犬冢夏美', tag: '148cm小麦肌 · 田径短跑王牌', color: '#f97316',
    stageLabels: ['松垮校服 · 运动跑鞋', '单薄运动背心 · 白运动袜', '紧身运动内衣 · 白运动袜', '晒痕半裸 · 运动胖次', '全裸赤足 · 假小子破防'],
    removedItems: ['松垮校服外套与跑鞋', '运动背心与短裤', '紧身运动内衣', '运动胖次与白运动袜'],
    lines: {
      start: '「哈？野球拳？怕你啊！比反应速度我可是田径部王牌，输了别赖账！」',
      roleWin: ['「哈哈！我赢了！你的手速太慢啦！」', '「轻松拿下！果然还是我厉害吧！」'],
      draw: ['「嘁，居然撞拳了！快点再来，别停！」', '「平手！下一局直接秒杀你！」'],
      roleLose: [
        '「切，大意了！脱个外套甩掉跑鞋算什么，本来就热死了，再来！」',
        '「喂！别盯着我身上晒痕看啊……就算、就算胸小怎么了，你敢提一个平字我就咬你哦！」',
        '「呜……胸罩也脱了……别、别死盯着我乳头看啊！本来就比较敏感容易立起来，闭嘴不准笑！」',
        '「唔呜……全都脱光了……明明想赢的……被你这么俯视着，身体反而热得发软了……」',
      ],
      inspect: {
        interact_kiss: '「唔！？喂、搞什么突然凑过来舌吻啊——唔嗯……别按着我后颈亲啦，假小子也会心跳超快的笨蛋……哈啊……」',
        interact_leg_touch: '「呀！手别乱摸我大腿晒痕啦！平时跑步练得很结实才不怕痒……喂、指尖别往大腿根划啊，腿软了！」',
        interact_hand_foot: '「喂！？突然把我的运动袜脚双手捧起来细看干嘛！刚跑完步有点汗味啦，别闻也别揉脚心啊变态！」',
        feet_shoes: '「嘿，这可是专业竞速跑鞋！陪我跑了不知道多少公里呢。」',
        feet_socks: '「喂！？突然把我的脚扛起来看白袜子干嘛！刚训练完有点出汗啦，别闻啊变态！」',
        feet_bare: '「光脚被你这么扣着脚踝细看……脚弓很结实吧？喂别顺着脚心挠啊，腿要软了！」',
        chest_clothed: '「喂！看哪呢！……虽然不大，但衣服下面也是女孩子好不好，别小看人！」',
        chest_bra: '「只是普通运动内衣啦，有什么好看的……晒痕对比很显眼吗？别靠那么近！」',
        chest_bare: '「呜啊……早就说了那里很显眼不许一直盯！被你看两眼就发硬发烫了啦……」',
        lower_skirt: '「喂突然掀裙子找打啊！……嘁，被当成女孩子这么看，突然有点不好意思了……」',
        lower_panties: '「别盯着大腿晒痕和内裤看个不停啦！田径部练出来的翘臀很结实吧……喂别摸！」',
        lower_nude: '「呜呜……晒痕下面全白白的露给你看了……别盯着看啦，我全身都在发烫了……」',
      },
      reward: {
        reward_grope: '「呀啊！？别、别只捏我乳头啊！那里最敏感了……才揉两下腿就夹紧发软了……呜啊……」',
        reward_suck: '「哈啊啊！！含住吸太犯规了……电一样顺着脊椎炸开……不行、只吸乳头我就要去了……呜嗯！」',
        reward_kiss_nude: '「唔嗯……光溜溜的被你抱紧伸舌深吻……平时的劲头一点都使不出来，嘴唇被吮得好麻好烫……哈啊……」',
        reward_blowjob: '「唔咕……这么烫的东西全塞嘴里了……咳、别摸我头顶夸我乖啦，我会用舌头好好弄的……唔嗯……」',
        reward_footplay: '「让我用脚帮你踩着弄？好、好吧……脚趾抓着这么热的东西搓，怎么连我自己下面也湿了……」',
        reward_sex_missionary: '「啊嗯……好深、好重……被你压在下面动弹不得……平时当孩子王的声音全变成娇喘了……呜啊……」',
        reward_sex_doggy: '「呀啊……像小狗一样趴着被你顶……屁股撞得又麻又热……太厉害了，腿完全蹬不动了……嗯啊！」',
        reward_sex_cowgirl: '「哈啊……让我自己在上面动吗……好深、每坐下去一次小腹都发麻……别盯着我红透的脸看啊笨蛋……呜嗯！」',
      },
    },
  },
];

function getCharById(id) {
  return YK_CHARS.find(c => c.id === id) || YK_CHARS[0];
}
function getCharByName(name) {
  return YK_CHARS.find(c => c.name === name) || YK_CHARS[0];
}

// -------------------- 轻量 WebAudio 街机音效引擎 --------------------
const YkSFX = {
  muted: false,
  tone(freq, dur = 0.09, type = 'triangle', gainVal = 0.08, delay = 0) {
    if (this.muted) return;
    try {
      const ac = typeof getSharedAudioCtx === 'function' ? getSharedAudioCtx() : null;
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  },
  click() { this.tone(540, 0.055, 'sine', 0.05); },
  draw() {
    this.tone(420, 0.07, 'triangle', 0.06, 0);
    this.tone(420, 0.08, 'triangle', 0.05, 0.085);
  },
  lose() {
    this.tone(330, 0.09, 'sawtooth', 0.05, 0);
    this.tone(240, 0.14, 'triangle', 0.06, 0.08);
  },
  win() {
    this.tone(523.25, 0.08, 'triangle', 0.07, 0);
    this.tone(659.25, 0.11, 'triangle', 0.08, 0.075);
    this.tone(783.99, 0.14, 'sine', 0.07, 0.15);
  },
  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.18, 'triangle', 0.08, idx * 0.085);
    });
  },
};

function loadClearedMap() {
  try {
    const raw = (typeof localStorage !== 'undefined' && localStorage.getItem(YK_PROGRESS_KEY)) || '';
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}
function loadStageMap() {
  try {
    const raw = (typeof localStorage !== 'undefined' && localStorage.getItem(YK_STAGE_KEY)) || '';
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}
function recordCharStage(charId, stage) {
  const s = Math.max(0, Math.min(4, Number(stage) || 0));
  const m = loadStageMap();
  const prev = Number.isFinite(Number(m[charId])) ? Number(m[charId]) : -1;
  if (s <= prev) return;
  m[charId] = s;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(YK_STAGE_KEY, JSON.stringify(m));
  } catch {}
}
function getCharUnlockedStage(charId, yk) {
  if (loadClearedMap()[charId]) return 4;
  const m = loadStageMap();
  const saved = Number.isFinite(Number(m[charId])) ? Number(m[charId]) : -1;
  const inGame = (yk?.game && yk.game.charId === charId) ? (Number(yk.game.stage) || 0) : -1;
  return Math.max(saved, inGame);
}
function getUnlockHintText(chName, minStage) {
  if (minStage <= 0) return `开始与 ${chName} 猜拳对局后解锁`;
  return `猜拳脱至第 ${minStage + 1} 档后解锁`;
}
function markCharCleared(charId) {
  const m = loadClearedMap();
  m[charId] = Date.now();
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(YK_PROGRESS_KEY, JSON.stringify(m));
  } catch {}
  recordCharStage(charId, 4);
}

function getStageImgUrl(charId, stage) {
  const s = Math.max(0, Math.min(4, Number(stage) || 0));
  return `${YK_ASSET_BASE}${charId}/s${s}.png`;
}
function getFallbackStageUrl(charId, stage) {
  const s = Math.max(0, Math.min(4, Number(stage) || 0));
  if (s >= 4) return `${YK_BATTLE_BASE}${charId}_defeated.webp`;
  if (s >= 2) return `${YK_BATTLE_BASE}${charId}_damaged.webp`;
  return `${YK_BATTLE_BASE}${charId}_normal.webp`;
}
function getCgImgUrl(charId, cgId) {
  return `${YK_ASSET_BASE}${charId}/${cgId}.png`;
}

// 25张全图鉴分类清单
function buildGalleryCatalog(charId) {
  const ch = getCharById(charId);
  const stageLabels = ch.stageLabels || DEFAULT_STAGE_LABELS;
  const rewards = getRewardActionsForChar(charId);
  return {
    sprites: {
      label: '立绘 (5)',
      items: [0, 1, 2, 3, 4].map(i => ({
        id: `s${i}`,
        label: `${i + 1}档`,
        title: `${ch.name} · 第${i + 1}档立绘（${stageLabels[i]}）`,
        caption: i === 0 ? ch.lines.start : (ch.lines.roleLose[i - 1] || stageLabels[i]),
        minStage: i,
        isSprite: true,
      })),
    },
    interact: {
      label: '日常互动 (3)',
      items: [
        { id: 'interact_kiss',      label: '💋 舌吻',   title: `${ch.name} · 第一人称舌吻`, minStage: 0 },
        { id: 'interact_leg_touch', label: '🖐️ 摸腿',   title: `${ch.name} · 摸腿摩挲`,     minStage: 0 },
        { id: 'interact_hand_foot', label: '🤲 捧脚看', title: `${ch.name} · 用手捧脚细看`, minStage: 0 },
      ].map(it => ({
        ...it,
        caption: ch.lines.inspect[it.id] || EXTRA_INTERACT_FALLBACK[it.id] || '',
      })),
    },
    inspect: {
      label: '部位特写 (9)',
      items: [
        { id: 'feet_shoes',    label: '👞 穿鞋',   title: `${ch.name} · 穿鞋特写`, minStage: 0 },
        { id: 'feet_socks',    label: '🧦 穿袜',   title: `${ch.name} · 穿袜特写`, minStage: 1 },
        { id: 'feet_bare',     label: '🦶 光脚',   title: `${ch.name} · 光脚足底`, minStage: 4 },
        { id: 'chest_clothed', label: '👔 制服胸', title: `${ch.name} · 制服贴合`, minStage: 0 },
        { id: 'chest_bra',     label: '👙 内衣胸', title: `${ch.name} · 贴身内衣`, minStage: 2 },
        { id: 'chest_bare',    label: '💗 裸胸',   title: `${ch.name} · 裸胸特写`, minStage: 3 },
        { id: 'lower_skirt',   label: '👗 裙底',   title: `${ch.name} · 裙底风光`, minStage: 0 },
        { id: 'lower_panties', label: '🎀 胖次',   title: `${ch.name} · 贴身胖次`, minStage: 2 },
        { id: 'lower_nude',    label: '🌸 全裸下', title: `${ch.name} · 全裸特写`, minStage: 4 },
      ].map(it => ({
        ...it,
        caption: ch.lines.inspect[it.id] || '',
      })),
    },
    reward: {
      label: '战后福利 (8)',
      items: rewards.map(a => ({
        id: a.id,
        label: a.label,
        title: `${ch.name} · 战后福利【${a.short}】`,
        caption: ch.lines.reward[a.id] || EXTRA_INTERACT_FALLBACK[a.id] || a.desc,
        minStage: 4,
      })),
    },
  };
}

function judgeRps(playerChoice, roleChoice) {
  if (playerChoice === roleChoice) return 'draw';
  return RPS_META[playerChoice].beats === roleChoice ? 'player_win' : 'role_win';
}

function pickRandom(arr) {
  if (!Array.isArray(arr) || !arr.length) return '';
  return arr[Math.floor(Math.random() * arr.length)];
}

// -------------------- 副 API 系统提示词（核心：催眠暗示强联动 + 盲出拳公平） --------------------
const DEFAULT_GH_YK_PROMPT = `你是「{{name}}」，正在和「{{user}}」面对面玩【五档野球拳（猜拳脱衣）】。
你必须严格贴合你的世界书人设、当前情绪状态（好感度、催眠度、警戒度）与最近正文剧情来决定本轮出拳和反应。

【核心铁律 · 催眠暗示与上下文绝对遵循】
1. 仔细检查上方提供的「角色已生效短期/永久暗示」「酒馆最近剧情」以及「玩家出拳前刚说的话/低语」。
2. 如果你处于受催眠/暗示生效状态，且玩家在正戏或刚才的低语中对你下达了明确暗示（例如“下一把只准出剪刀/石头/布”“输了乖乖脱衣服”“不许抗拒”等），你**必须严格遵守该暗示**做出对应的 \`choice\` 与顺从台词！
3. 如果没有相关出拳暗示，请根据你的性格、当前胜负压力与心理博弈，自主合理选择 \`rock\` / \`scissors\` / \`paper\`。
4. 你**并不知道**玩家这回合出了什么拳（盲出拳），因此请同时为三种可能结果各写一句鲜活贴合你性格与当前脱衣档位的反应台词（每句 18~65 字，带神态与口吻，不要跳出角色）。`;

function buildYkContextBlock(charName) {
  let loreText = '';
  try {
    const entries = typeof loadAllCharLorebookEntries === 'function' ? loadAllCharLorebookEntries([charName]) : null;
    if (Array.isArray(entries) && entries.length) {
      loreText = entries.map(e => String(e.content || e.text || '')).join('\n').slice(0, 1800);
    } else if (typeof entries === 'string') {
      loreText = entries.slice(0, 1800);
    }
  } catch {}
  let socialState = '';
  try {
    if (typeof formatRichCharStateForSocial === 'function') {
      socialState = String(formatRichCharStateForSocial(charName) || '').slice(0, 1200);
    }
  } catch {}
  let recentStory = '';
  try {
    if (typeof getRecentStoryContext === 'function') {
      recentStory = String(getRecentStoryContext(4) || '').slice(0, 1600);
    }
  } catch {}
  let brainMem = '';
  try {
    if (typeof retrieveBrainMemories === 'function') {
      const m = retrieveBrainMemories(charName, '野球拳 猜拳 暗示 催眠');
      if (typeof m === 'string') brainMem = m.slice(0, 600);
    }
  } catch {}
  return { loreText, socialState, recentStory, brainMem };
}

// -------------------- 模块主状态与持久化 --------------------
function ensureYkState() {
  const gh = host.ensureGhState();
  if (!gh.yk || typeof gh.yk !== 'object') {
    gh.yk = {
      selectedCharId: 'maiya',
      mode: 'script',          // 'script' | 'api'
      infiniteHearts: true,
      transparentStage: false, // 白底框 / 透底抠图框切换
      promptModalOpen: false,
      logDrawerOpen: false,
      galleryModal: null,      // { charId, cat, itemId }
      whisperDraft: '',
      rewardDraft: '',
      game: null,
    };
  }
  if (!YK_CHARS.some(c => c.id === gh.yk.selectedCharId)) {
    gh.yk.selectedCharId = YK_CHARS[0].id;
  }
  return gh.yk;
}

function saveYkSnapshotNow(immediate = false) {
  const yk = ensureYkState();
  if (!yk.game || yk.game.phase === 'ended') {
    if (typeof host.clearYkSave === 'function') host.clearYkSave(immediate);
    return;
  }
  if (typeof host.saveYkSnapshot === 'function') {
    const clean = JSON.parse(JSON.stringify({
      ...yk.game,
      aiBusy: false,
      apiError: null,
      cgModal: null,
    }));
    host.saveYkSnapshot({
      charId: clean.charId,
      charName: clean.charName,
      mode: clean.mode,
      stage: clean.stage,
      round: clean.round,
      game: clean,
    }, immediate);
  }
}

function preloadNextStageAssets(charId, stage) {
  try {
    if (typeof Image === 'undefined') return;
    const s = Math.max(0, Math.min(4, Number(stage) || 0));
    if (s < 4) {
      const img = new Image();
      img.src = getStageImgUrl(charId, s + 1);
    }
  } catch {}
}

function getRemovedItemLabel(ch, prevStage) {
  const list = Array.isArray(ch?.removedItems) ? ch.removedItems : [];
  return list[prevStage] || `第${prevStage + 1}件衣物`;
}

function getRpsStats(g) {
  let win = 0, lose = 0, draw = 0;
  const hist = Array.isArray(g?.rpsHistory) ? g.rpsHistory : [];
  if (hist.length) {
    hist.forEach(h => {
      if (h.outcome === 'player_win') win += 1;
      else if (h.outcome === 'role_win') lose += 1;
      else draw += 1;
    });
    return { win, lose, draw, total: hist.length };
  }
  (g?.logs || []).forEach(l => {
    const t = String(l?.text || '');
    if (/^第\d+回/.test(t)) {
      if (t.includes(' 胜 ')) win += 1;
      else if (t.includes(' 负于 ')) lose += 1;
      else if (t.includes('平局')) draw += 1;
    }
  });
  return { win, lose, draw, total: win + lose + draw };
}

const YK_AI_STYLES = {
  maiya:   { label: '冷静算计型', weights: { rock: 0.32, scissors: 0.36, paper: 0.32 }, tells: { rock: '她把拳头悄然抵在书脊边，重心稳得不像要张掌。', scissors: '她眼神快速衡量着你的指尖，像准备利落剪断你的布局。', paper: '她放松了手腕准备兜住全局，似乎在防你出拳硬拼。' } },
  alisa:   { label: '傲娇直球型', weights: { rock: 0.40, scissors: 0.30, paper: 0.30 }, tells: { rock: '她哼了一声握紧拳头，满脸写着“正面撞碎你”。', scissors: '她翘着双马尾比了个狡黠的弧度，似乎想偷袭切一刀。', paper: '她扬起下巴准备张手压制，显得格外得意。' } },
  rui:     { label: '知性诱导型', weights: { rock: 0.28, scissors: 0.34, paper: 0.38 }, tells: { rock: '老师轻轻拢住袖口，指节微收，像打算稳守一局。', scissors: '她眉眼弯了弯，像准备精准看穿并剪开你的试探。', paper: '老师摊着柔缓的气场，准备用温柔姿态包住你这一拳。' } },
  hotaru:  { label: '元气直觉型', weights: { rock: 0.38, scissors: 0.34, paper: 0.28 }, tells: { rock: '她干劲满满地挥了挥臂，拳头几乎已经蠢蠢欲动。', scissors: '她嘴角咧得大大的，像要突然比出俏皮一击。', paper: '她双手甩得飞快，这一局似乎打算直接拍开气势。' } },
  natsumi: { label: '冲锋猛攻型', weights: { rock: 0.42, scissors: 0.33, paper: 0.25 }, tells: { rock: '她压低重心摆出起跑架势，摆明了想一拳硬冲到底。', scissors: '她眼神犀利一闪，像是想抢速度切你破绽。', paper: '她深吸一口气稳住步点，反而打算反手拦截。' } },
};

function getAiStyle(charId) {
  return YK_AI_STYLES[charId] || YK_AI_STYLES.maiya;
}

function planNextRoleMove(g) {
  const style = getAiStyle(g.charId);
  const w = { ...style.weights };
  // 根据上一回合稍微模拟角色习惯（比如平局喜欢变拳、连败容易慌乱偏向石头）
  const last = Array.isArray(g.rpsHistory) && g.rpsHistory.length ? g.rpsHistory[g.rpsHistory.length - 1] : null;
  if (last) {
    if (last.outcome === 'draw') {
      w[last.roleChoice] *= 0.65;
    } else if (last.outcome === 'player_win') {
      w.rock += 0.1;
    } else if (last.outcome === 'role_win') {
      w[last.roleChoice] += 0.08;
    }
  }
  const sum = w.rock + w.scissors + w.paper;
  let r = Math.random() * sum;
  for (const k of RPS_LIST) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return pickRandom(RPS_LIST);
}

function ensureRoundPlan(g) {
  if (!g || g.phase !== 'playing') return null;
  if (!g.nextPlan || !RPS_LIST.includes(g.nextPlan.choice)) {
    const choice = planNextRoleMove(g);
    const style = getAiStyle(g.charId);
    const shyness = Math.max(0, Math.min(100, Number(g.shyness) || 0));
    const bluffChance = shyness >= 65 ? 0.12 : shyness >= 35 ? 0.24 : 0.36;
    const isBluff = Math.random() < bluffChance;
    const tellChoice = isBluff ? pickRandom(RPS_LIST.filter(k => k !== choice)) : choice;
    g.nextPlan = {
      choice,
      isBluff,
      tellChoice,
      tellText: style.tells[tellChoice] || '她紧盯着你的动作，呼吸悄悄放轻。',
      ruledOut: null,
      hypnoLocked: false,
    };
  }
  return g.nextPlan;
}

function getBeatChoice(c) {
  return RPS_LIST.find(k => RPS_META[k].beats === c) || 'rock';
}

let ykDuelTimers = [];
let ykKeyHandler = null;
function clearDuelTimers() {
  ykDuelTimers.forEach(t => clearTimeout(t));
  ykDuelTimers = [];
}

const YK_UNLOCK_THRESHOLD = 80;

function getCharInviteEligibility(chOrId) {
  const ch = typeof chOrId === 'string' ? getCharById(chOrId) : chOrId;
  const rec = (ch && typeof getCharRecord === 'function') ? getCharRecord(ch.name) : null;
  const aff = Number(rec?.好感度) || 0;
  const hyp = Number(rec?.催眠度) || 0;
  return {
    eligible: aff > YK_UNLOCK_THRESHOLD || hyp > YK_UNLOCK_THRESHOLD,
    aff,
    hyp,
    threshold: YK_UNLOCK_THRESHOLD,
  };
}

function startYakyukenMatch() {
  const yk = ensureYkState();
  const ch = getCharById(yk.selectedCharId);
  const gh = host.ensureGhState();
  const elig = getCharInviteEligibility(ch);
  if (!elig.eligible) {
    host.showGhToast(`需 ${ch.name} 好感度 > ${elig.threshold} 或催眠度 > ${elig.threshold} 才可邀请游玩（当前 好感 ${elig.aff} / 催眠 ${elig.hyp}）`);
    return;
  }
  clearDuelTimers();

  const initHyp = elig.hyp;

  yk.game = {
    charId: ch.id,
    charName: ch.name,
    mode: yk.mode,
    infiniteHearts: Boolean(yk.infiniteHearts),
    stage: 0,                  // 0..4 五档
    previewStage: null,        // 仅通关/胜利后用于自由切档浏览 s0~s4
    hearts: 5,
    maxHearts: 5,
    round: 0,
    clashSeq: 0,
    streak: 0,
    maxStreak: 0,
    shyness: Math.min(40, Math.round(initHyp * 0.35)), // 动摇/羞耻度 0..100（继承部分现实催眠度）
    readUsesLeft: 2,           // 读心窥破（每局2次）
    hypnoUsesLeft: initHyp >= 30 ? 2 : 1, // 催眠诱导（高催眠度额外+1次）
    nextPlan: null,
    duelAnim: null,            // { playerChoice, roleChoice, stepText, phase }
    flashSeq: 0,
    confettiSeq: 0,
    fxUntil: 0,
    flashUntil: 0,
    hitUntil: 0,
    confettiUntil: 0,
    phase: 'playing',          // 'playing' | 'victory' | 'defeat' | 'ended'
    aiBusy: false,
    apiError: null,
    lastClash: null,           // { playerChoice, roleChoice, outcome, whisper, removedItem, seq }
    speaker: ch.name,
    mood: '从容对峙',
    dialogue: ch.lines.start,
    logs: [{ round: 0, kind: 'start', text: `与 ${ch.name} 开启了五档野球拳（${yk.mode === 'api' ? '副API催眠联动模式' : '脚本随机模式'}）。` }],
    rpsHistory: [],            // 每回合结构化猜拳与脱衣记录
    cgModal: null,             // { kind: 'inspect'|'reward', group, tabId, title, caption, busy }
    rewardHistory: [],
    exportedToInput: false,
  };
  ensureRoundPlan(yk.game);
  yk.galleryModal = null;
  yk.logDrawerOpen = false;
  yk.whisperDraft = '';
  yk.rewardDraft = '';
  gh.view = 'yk_table';
  recordCharStage(ch.id, 0);
  preloadNextStageAssets(ch.id, 0);
  YkSFX.click();
  saveYkSnapshotNow(true);
  render();
}

function resumeSavedGame() {
  const saved = typeof host.getSavedYk === 'function' ? host.getSavedYk() : null;
  if (!saved || !saved.game) {
    host.showGhToast('没有可继续的野球拳存档');
    return;
  }
  const yk = ensureYkState();
  const gh = host.ensureGhState();
  const ch = YK_CHARS.find(c => c.id === saved.game.charId);
  if (!ch) {
    if (typeof host.clearYkSave === 'function') host.clearYkSave(true);
    host.showGhToast('旧存档角色已调整，请重新选择女主开局');
    gh.view = 'yk_lobby';
    render();
    return;
  }
  const elig = getCharInviteEligibility(ch);
  if (!elig.eligible) {
    host.showGhToast(`需 ${ch.name} 好感度 > ${elig.threshold} 或催眠度 > ${elig.threshold} 才可继续对局（当前 好感 ${elig.aff} / 催眠 ${elig.hyp}）`);
    gh.view = 'yk_lobby';
    render();
    return;
  }
  yk.game = JSON.parse(JSON.stringify(saved.game));
  yk.game.aiBusy = false;
  yk.game.apiError = null;
  if (yk.game.previewStage === undefined) yk.game.previewStage = null;
  if (!Array.isArray(yk.game.rpsHistory)) yk.game.rpsHistory = [];
  if (typeof yk.game.shyness !== 'number') yk.game.shyness = yk.game.stage * 20;
  if (typeof yk.game.streak !== 'number') yk.game.streak = 0;
  if (typeof yk.game.maxStreak !== 'number') yk.game.maxStreak = yk.game.streak;
  if (typeof yk.game.readUsesLeft !== 'number') yk.game.readUsesLeft = 2;
  if (typeof yk.game.hypnoUsesLeft !== 'number') yk.game.hypnoUsesLeft = 1;
  yk.game.duelAnim = null;
  yk.game.fxUntil = 0;
  yk.game.flashUntil = 0;
  yk.game.hitUntil = 0;
  yk.game.confettiUntil = 0;
  if (yk.game.phase === 'playing') ensureRoundPlan(yk.game);
  yk.selectedCharId = yk.game.charId;
  yk.mode = yk.game.mode;
  yk.galleryModal = null;
  recordCharStage(yk.game.charId, yk.game.stage);
  preloadNextStageAssets(yk.game.charId, yk.game.stage);
  gh.view = 'yk_table';
  render();
  host.showGhToast(`已恢复与 ${yk.game.charName} 的野球拳对局`);
}

// -------------------- 回合结算（双模式） --------------------
function applyRoundOutcome(g, playerChoice, roleChoice, linesObj, mood, whisper) {
  const ch = getCharById(g.charId);
  const outcome = judgeRps(playerChoice, roleChoice);
  g.round += 1;
  g.clashSeq = (Number(g.clashSeq) || 0) + 1;
  g.previewStage = null;
  if (!Array.isArray(g.rpsHistory)) g.rpsHistory = [];
  const usedSkillTag = g.nextPlan?.hypnoLocked ? '催眠诱导' : (g.nextPlan?.ruledOut ? '读心窥破' : '');
  g.duelAnim = null;
  g.nextPlan = null;

  const pName = RPS_META[playerChoice].name;
  const rName = RPS_META[roleChoice].name;
  const now = Date.now();
  let line = '';
  let removedItem = '';
  g.hitUntil = now + 420;

  if (outcome === 'player_win') {
    const prevStage = g.stage;
    removedItem = getRemovedItemLabel(ch, prevStage);
    g.stage = Math.min(4, g.stage + 1);
    g.streak = (Number(g.streak) || 0) + 1;
    g.maxStreak = Math.max(Number(g.maxStreak) || 0, g.streak);
    g.shyness = Math.min(100, (Number(g.shyness) || 0) + 22 + (g.streak >= 2 ? 8 : 0));
    g.flashSeq = (Number(g.flashSeq) || 0) + 1;
    g.flashUntil = now + 450;
    g.fxUntil = now + 1600;
    recordCharStage(g.charId, g.stage);
    preloadNextStageAssets(g.charId, g.stage);
    line = linesObj.onRoleLose || ch.lines.roleLose[Math.min(prevStage, ch.lines.roleLose.length - 1)] || '「唔……我输了……」';
    g.mood = mood || (g.stage >= 4 ? '彻底完败 · 含泪羞耻' : g.streak >= 2 ? `连失 ${g.streak} 局 · 彻底慌乱` : g.stage >= 3 ? '半裸慌乱' : g.stage >= 2 ? '脸红羞耻' : '略显动摇');
    const stageTxt = (ch.stageLabels || DEFAULT_STAGE_LABELS)[g.stage];
    const skTxt = usedSkillTag ? `[${usedSkillTag}]` : '';
    g.logs.push({
      round: g.round,
      kind: 'rps',
      text: `第${g.round}回${skTxt}${whisper ? `（你低语：“${whisper}”）` : ''}：你出${pName} 胜 ${ch.name}的${rName} → 脱下「${removedItem}」（${stageTxt}）。${ch.name}：${line}`,
    });
    g.rpsHistory.push({
      round: g.round,
      playerChoice,
      roleChoice,
      outcome,
      whisper,
      skill: usedSkillTag,
      streak: g.streak,
      stageAfter: g.stage,
      removedItem,
      stageLabel: stageTxt,
      line,
    });
    if (g.stage >= 4) {
      g.phase = 'victory';
      g.shyness = 100;
      g.confettiSeq = (Number(g.confettiSeq) || 0) + 1;
      g.confettiUntil = now + 2100;
      markCharCleared(g.charId);
      YkSFX.victory();
      host.showGhToast(`🎉 彻底击破 ${ch.name}！已解锁 8 项战后福利 CG 与 5 档自由切衣！`);
    } else {
      YkSFX.win();
      if (g.streak >= 2) YkSFX.tone(880, 0.14, 'sine', 0.07, 0.16);
    }
  } else if (outcome === 'role_win') {
    g.streak = 0;
    g.shyness = Math.max(0, (Number(g.shyness) || 0) - 6);
    line = linesObj.onRoleWin || pickRandom(ch.lines.roleWin);
    g.mood = mood || '占据上风';
    if (!g.infiniteHearts) {
      g.hearts = Math.max(0, g.hearts - 1);
    }
    YkSFX.lose();
    const skTxt = usedSkillTag ? `[${usedSkillTag}]` : '';
    g.logs.push({
      round: g.round,
      kind: 'rps',
      text: `第${g.round}回${skTxt}${whisper ? `（你低语：“${whisper}”）` : ''}：你出${pName} 负于 ${ch.name}的${rName}。${ch.name}：${line}`,
    });
    g.rpsHistory.push({
      round: g.round,
      playerChoice,
      roleChoice,
      outcome,
      whisper,
      skill: usedSkillTag,
      streak: 0,
      stageAfter: g.stage,
      removedItem: '',
      stageLabel: (ch.stageLabels || DEFAULT_STAGE_LABELS)[g.stage],
      line,
    });
    if (!g.infiniteHearts && g.hearts <= 0) {
      g.phase = 'defeat';
      host.showGhToast(`你的机会已用尽，${ch.name} 获胜收场！`);
    }
  } else {
    g.shyness = Math.min(100, (Number(g.shyness) || 0) + 12);
    line = linesObj.onDraw || pickRandom(ch.lines.draw);
    g.mood = mood || '平手紧绷 · 动摇+12%';
    YkSFX.draw();
    const skTxt = usedSkillTag ? `[${usedSkillTag}]` : '';
    g.logs.push({
      round: g.round,
      kind: 'rps',
      text: `第${g.round}回${skTxt}${whisper ? `（你低语：“${whisper}”）` : ''}：双方同出${pName}平局。${ch.name}：${line}`,
    });
    g.rpsHistory.push({
      round: g.round,
      playerChoice,
      roleChoice,
      outcome,
      whisper,
      skill: usedSkillTag,
      streak: g.streak,
      stageAfter: g.stage,
      removedItem: '',
      stageLabel: (ch.stageLabels || DEFAULT_STAGE_LABELS)[g.stage],
      line,
    });
  }

  if (g.phase === 'playing') ensureRoundPlan(g);
  g.lastClash = { playerChoice, roleChoice, outcome, whisper, removedItem, streak: g.streak, seq: g.clashSeq };
  g.speaker = ch.name;
  g.dialogue = (linesObj.preLine ? `${linesObj.preLine}\n` : '') + line;
  g.aiBusy = false;
  g.apiError = null;
  saveYkSnapshotNow(false);
  render();
}

function triggerYkSkill(skillKey) {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g || g.phase !== 'playing' || g.aiBusy || g.duelAnim) return;
  const plan = ensureRoundPlan(g);
  const ch = getCharById(g.charId);
  if (skillKey === 'read') {
    if ((g.readUsesLeft || 0) <= 0) { host.showGhToast('本局「读心窥破」次数已用完'); return; }
    if (plan.ruledOut) { host.showGhToast('本回合已使用过读心窥破'); return; }
    const wrongOpts = RPS_LIST.filter(k => k !== plan.choice);
    plan.ruledOut = pickRandom(wrongOpts);
    g.readUsesLeft -= 1;
    g.shyness = Math.min(100, (Number(g.shyness) || 0) + 10);
    g.mood = `破绽被看穿`;
    YkSFX.tone(660, 0.08, 'sine', 0.07, 0);
    YkSFX.tone(990, 0.12, 'triangle', 0.06, 0.07);
    host.showGhToast(`👁 读心成功！${ch.name} 这回绝不会出「${RPS_META[plan.ruledOut].name}」`);
    saveYkSnapshotNow(false);
    render();
    return;
  }
  if (skillKey === 'hypno') {
    if ((g.hypnoUsesLeft || 0) <= 0) { host.showGhToast('本局「催眠诱导」次数已用完'); return; }
    if (plan.hypnoLocked) { host.showGhToast('本回合已施加催眠诱导'); return; }
    plan.hypnoLocked = true;
    plan.isBluff = false;
    plan.tellChoice = plan.choice;
    plan.tellText = `【诱导生效】她的目光一阵失神，指尖僵硬地停在「${RPS_META[plan.choice].name}」上。`;
    g.hypnoUsesLeft -= 1;
    g.shyness = Math.min(100, (Number(g.shyness) || 0) + 28);
    g.mood = `失神顺从 · 破绽尽显`;
    YkSFX.tone(280, 0.18, 'sine', 0.07, 0);
    YkSFX.tone(420, 0.22, 'sine', 0.06, 0.12);
    host.showGhToast(`💫 催眠诱导生效！本回合可直接看穿她的出拳！`);
    saveYkSnapshotNow(false);
    render();
  }
}

async function playRpsTurn(playerChoice) {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g || g.phase !== 'playing' || g.aiBusy || g.duelAnim) return;
  if (!RPS_LIST.includes(playerChoice)) return;

  const whisper = String(yk.whisperDraft || '').trim();
  yk.whisperDraft = '';

  if (g.mode !== 'api') {
    const plan = ensureRoundPlan(g);
    const roleChoice = plan.choice;
    const ch = getCharById(g.charId);
    const linesObj = {
      onRoleWin: pickRandom(ch.lines.roleWin),
      onRoleLose: ch.lines.roleLose[Math.min(g.stage, ch.lines.roleLose.length - 1)],
      onDraw: pickRandom(ch.lines.draw),
    };
    // 街机三拍开拳演出（约 620ms，若无浏览器定时器环境如 Node 测试则直接结算）
    if (typeof setTimeout === 'function' && typeof window !== 'undefined') {
      const wasDraw = g.lastClash?.outcome === 'draw';
      clearDuelTimers();
      g.duelAnim = { playerChoice, roleChoice, stepText: wasDraw ? '平手！' : '野—球—' };
      YkSFX.tone(420, 0.07, 'square', 0.045, 0);
      render();
      ykDuelTimers.push(setTimeout(() => {
        if (!yk.game || yk.game !== g || !g.duelAnim) return;
        g.duelAnim.stepText = wasDraw ? '再战！' : '拳—！';
        YkSFX.tone(560, 0.08, 'square', 0.05, 0);
        render();
      }, 240));
      ykDuelTimers.push(setTimeout(() => {
        if (!yk.game || yk.game !== g) return;
        applyRoundOutcome(g, playerChoice, roleChoice, linesObj, '', whisper);
      }, 540));
      return;
    }
    applyRoundOutcome(g, playerChoice, roleChoice, linesObj, '', whisper);
    return;
  }

  // 副 API 盲出拳 + 催眠暗示严格联动模式
  const planHypno = g.nextPlan?.hypnoLocked ? g.nextPlan.choice : '';
  g.aiBusy = true;
  g.apiError = null;
  render();

  const ch = getCharById(g.charId);
  const userName = typeof host.getPlayerDisplayName === 'function' ? host.getPlayerDisplayName() : '你';
  const ctxData = buildYkContextBlock(ch.name);
  const cfg = state.config || {};
  const sysTpl = (cfg.ghYkPrompt && String(cfg.ghYkPrompt).trim()) ? String(cfg.ghYkPrompt) : DEFAULT_GH_YK_PROMPT;
  const sysPrompt = sysTpl
    .replace(/\{\{name\}\}/g, ch.name)
    .replace(/\{\{user\}\}/g, userName);

  const stageLabels = ch.stageLabels || DEFAULT_STAGE_LABELS;
  const curStageLabel = stageLabels[g.stage] || DEFAULT_STAGE_LABELS[g.stage];
  const nextStageLabel = stageLabels[Math.min(4, g.stage + 1)] || DEFAULT_STAGE_LABELS[4];
  const recentLogs = (g.logs || []).slice(-6).map(l => `- ${l.text}`).join('\n');

  const userPrompt = [
    `【当前对局状态】`,
    `- 对手：${userName} ｜ 当前回合：第 ${g.round + 1} 回 ｜ 当前动摇/羞耻度：${Number(g.shyness) || 0}%`,
    `- 你当前穿着档位（Stage ${g.stage}/4）：${curStageLabel}`,
    `- 若本回你输了，将脱至（Stage ${Math.min(4, g.stage + 1)}/4）：${nextStageLabel}`,
    planHypno ? `- 【催眠诱导已生效】：你本回合必须出「${RPS_META[planHypno].name}（${planHypno}）」且表现出失神顺从！` : '',
    ctxData.socialState ? `\n【你的当前心境/好感/催眠/生效暗示】\n${ctxData.socialState}` : '',
    ctxData.loreText ? `\n【角色设定摘录】\n${ctxData.loreText}` : '',
    ctxData.recentStory ? `\n【酒馆最近正文上下文（注意检查是否有对猜拳/脱衣的催眠暗示）】\n${ctxData.recentStory}` : '',
    ctxData.brainMem ? `\n【相关记忆】\n${ctxData.brainMem}` : '',
    recentLogs ? `\n【本局此前经过】\n${recentLogs}` : '',
    whisper ? `\n【${userName} 在出拳前刚刚对你开口 / 下的低语暗示】\n“${whisper}”` : '\n【本回玩家未附加额外低语】',
    `\n【输出格式要求（严格纯 JSON，禁止 Markdown 代码块以外的废话）】`,
    `请在你不知道玩家出什么拳的前提下盲选本回出拳，并严格按如下 JSON 返回：`,
    `{"choice":"rock|scissors|paper","mood":"4~8字神态标签","preLine":"出拳瞬间的一句短语(可空)","onRoleWin":"若你赢了这回说的台词","onRoleLose":"若你输了脱到下一档时的反应与台词","onDraw":"若平局时说的台词"}`,
  ].filter(Boolean).join('\n');

  try {
    const raw = await callSubApi([
      { role: 'system', content: sysPrompt },
      { role: 'user', content: userPrompt },
    ], { temperature: 0.78, max_tokens: 450 });

    const parsed = tryParseJsonSafe(raw);
    const rawChoice = String(parsed?.choice || '').toLowerCase().trim();
    const roleChoice = planHypno || (RPS_LIST.includes(rawChoice) ? rawChoice : pickRandom(RPS_LIST));
    applyRoundOutcome(
      g,
      playerChoice,
      roleChoice,
      {
        preLine: String(parsed?.preLine || '').trim(),
        onRoleWin: String(parsed?.onRoleWin || '').trim(),
        onRoleLose: String(parsed?.onRoleLose || '').trim(),
        onDraw: String(parsed?.onDraw || '').trim(),
      },
      String(parsed?.mood || '').trim(),
      whisper
    );
  } catch (err) {
    g.aiBusy = false;
    g.apiError = {
      playerChoice,
      whisper,
      reason: String(err?.message || err || '副 API 请求失败'),
    };
    render();
  }
}

// -------------------- 部位点击特写 & 战后福利 CG 互动 & 25张图鉴 --------------------
function openInspectModal(groupKey) {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g) return;
  const grp = INSPECT_GROUPS[groupKey];
  if (!grp) return;
  const ch = getCharById(g.charId);
  const effectiveStage = (g.phase === 'victory' && g.previewStage !== null) ? g.previewStage : g.stage;

  let defaultTab = grp.tabs[0];
  if (groupKey === 'feet') {
    defaultTab = effectiveStage >= 4 ? grp.tabs[3] : (effectiveStage >= 2 ? grp.tabs[2] : (effectiveStage >= 1 ? grp.tabs[1] : grp.tabs[0]));
  } else if (groupKey === 'chest') {
    defaultTab = effectiveStage >= 3 ? grp.tabs[2] : (effectiveStage >= 2 ? grp.tabs[1] : grp.tabs[0]);
  } else if (groupKey === 'lower') {
    defaultTab = effectiveStage >= 4 ? grp.tabs[2] : (effectiveStage >= 2 ? grp.tabs[1] : grp.tabs[0]);
  } else if (groupKey === 'face') {
    defaultTab = effectiveStage >= 4 ? grp.tabs[1] : grp.tabs[0];
  }

  const unlockedStage = getCharUnlockedStage(g.charId, yk);
  if (unlockedStage < defaultTab.minStage) {
    defaultTab = grp.tabs.find(t => unlockedStage >= t.minStage) || grp.tabs[0];
  }

  yk.galleryModal = null;
  g.cgModal = {
    kind: 'inspect',
    group: groupKey,
    tabId: defaultTab.id,
    title: `${ch.name} · ${grp.title}`,
    caption: ch.lines.inspect[defaultTab.id] || ch.lines.reward[defaultTab.id] || EXTRA_INTERACT_FALLBACK[defaultTab.id] || '凑近细细端详着这一处细节。',
    busy: false,
  };
  YkSFX.click();
  render();
}

function switchInspectTab(tabId) {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g || !g.cgModal || g.cgModal.kind !== 'inspect') return;
  const grp = INSPECT_GROUPS[g.cgModal.group];
  const tab = grp?.tabs?.find(t => t.id === tabId);
  if (!tab) return;
  const ch = getCharById(g.charId);
  const unlockedStage = getCharUnlockedStage(g.charId, yk);
  if (unlockedStage < tab.minStage) {
    host.showGhToast(getUnlockHintText(ch.name, tab.minStage));
    return;
  }
  g.cgModal.tabId = tabId;
  g.cgModal.caption = ch.lines.inspect[tabId] || ch.lines.reward[tabId] || EXTRA_INTERACT_FALLBACK[tabId] || '';
  YkSFX.click();
  render();
}

function openRewardModal(rewardId) {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g) return;
  const actions = getRewardActionsForChar(g.charId);
  const act = actions.find(a => a.id === rewardId) || actions[0];
  const ch = getCharById(g.charId);
  const caption = ch.lines.reward[act.id] || EXTRA_INTERACT_FALLBACK[act.id] || '';
  yk.galleryModal = null;
  g.cgModal = {
    kind: 'reward',
    group: 'reward',
    tabId: act.id,
    title: `${ch.name} · 战后福利【${act.short}】`,
    caption,
    busy: false,
  };
  g.rewardHistory = g.rewardHistory || [];
  if (!g.rewardHistory.includes(act.short)) g.rewardHistory.push(act.short);
  g.logs.push({ round: g.round, kind: 'reward', text: `【战后福利·${act.short}】${act.desc}。${ch.name}：${caption}` });
  YkSFX.click();
  render();
}

function openGalleryModal(charId, cat = 'sprites', itemId = '') {
  const yk = ensureYkState();
  const ch = getCharById(charId || yk.game?.charId || yk.selectedCharId);
  const catalog = buildGalleryCatalog(ch.id);
  const catKey = catalog[cat] ? cat : 'sprites';
  const items = catalog[catKey].items;
  const picked = items.find(it => it.id === itemId) || items[0];
  if (yk.game) yk.game.cgModal = null;
  yk.galleryModal = {
    charId: ch.id,
    cat: catKey,
    itemId: picked.id,
  };
  YkSFX.click();
  render();
}

function stepGalleryItem(delta) {
  const yk = ensureYkState();
  const gm = yk.galleryModal;
  if (!gm) return;
  const catalog = buildGalleryCatalog(gm.charId);
  const catKeys = ['sprites', 'interact', 'inspect', 'reward'];
  const flat = [];
  catKeys.forEach(k => {
    catalog[k].items.forEach(it => flat.push({ cat: k, item: it }));
  });
  const curIdx = flat.findIndex(x => x.cat === gm.cat && x.item.id === gm.itemId);
  if (curIdx < 0) return;
  const ch = getCharById(gm.charId);
  const unlockedStage = getCharUnlockedStage(gm.charId, yk);
  const step = delta >= 0 ? 1 : -1;
  let found = null;
  for (let offset = 1; offset < flat.length; offset++) {
    const cand = flat[(curIdx + step * offset + flat.length) % flat.length];
    if (unlockedStage >= cand.item.minStage) {
      found = cand;
      break;
    }
  }
  if (!found) {
    const next = flat[(curIdx + step + flat.length) % flat.length];
    host.showGhToast(getUnlockHintText(ch.name, next.item.minStage));
    return;
  }
  gm.cat = found.cat;
  gm.itemId = found.item.id;
  YkSFX.click();
  render();
}

async function triggerCgApiReaction() {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g || !g.cgModal || g.cgModal.busy) return;
  const ch = getCharById(g.charId);
  const userName = typeof host.getPlayerDisplayName === 'function' ? host.getPlayerDisplayName() : '你';
  const note = String(yk.rewardDraft || '').trim();
  yk.rewardDraft = '';

  if (g.mode !== 'api') {
    host.showGhToast('当前为脚本模式，点击顶栏 ⚡/🧠 可切换副 API 模式实时生成反应台词');
    return;
  }

  g.cgModal.busy = true;
  render();

  const ctxData = buildYkContextBlock(ch.name);
  const actionLabel = g.cgModal.title;
  const userPrompt = [
    `你是「${ch.name}」，在野球拳中处于第 ${g.stage + 1}/5 档状态（${(ch.stageLabels || DEFAULT_STAGE_LABELS)[g.stage]}）。`,
    `此刻「${userName}」正在对你进行互动：【${actionLabel}】。`,
    note ? `${userName} 同时对你说道/下达指令：“${note}”` : '',
    ctxData.socialState ? `\n【当前状态与生效暗示】\n${ctxData.socialState}` : '',
    ctxData.loreText ? `\n【人设摘录】\n${ctxData.loreText}` : '',
    `\n请以「${ch.name}」的第一人称口吻，写出 1~2 句极其贴合人设与当前羞耻/催眠状态的即时互动台词与细微反应（40~100字，直接输出纯文本，不要 JSON）。`,
  ].filter(Boolean).join('\n');

  try {
    const reply = await callSubApi([
      { role: 'system', content: `严格扮演「${ch.name}」，结合她的性格、羞耻感与催眠顺从度直接回应，不要说教。` },
      { role: 'user', content: userPrompt },
    ], { temperature: 0.85, max_tokens: 260 });
    const clean = String(reply || '').trim();
    if (clean && g.cgModal) {
      g.cgModal.caption = clean;
      g.logs.push({ round: g.round, kind: 'interact', text: `【互动·${actionLabel}${note ? `（${note}）` : ''}】${ch.name}：${clean}` });
    }
  } catch (err) {
    host.showGhToast(`副 API 响应失败：${String(err?.message || err)}`);
  } finally {
    if (g.cgModal) g.cgModal.busy = false;
    render();
  }
}

function buildYkReportText(g) {
  const ch = getCharById(g.charId);
  const stageLabels = ch.stageLabels || DEFAULT_STAGE_LABELS;
  const stageTxt = stageLabels[g.stage];
  const stats = getRpsStats(g);
  const hist = Array.isArray(g.rpsHistory) ? g.rpsHistory : [];
  const totalRounds = Math.max(Number(g.round) || 0, stats.total);

  const lines = [
    `[樱川游艺厅 · 野球拳战报]`,
    `对手：${ch.name} ｜ 模式：${g.mode === 'api' ? '副API催眠联动' : '脚本随机'} ｜ 共 ${totalRounds} 回合（胜 ${stats.win} / 负 ${stats.lose} / 平 ${stats.draw}）`,
    `最终状态：${g.phase === 'victory' ? `彻底击破 · 全脱完败（${stageTxt}）` : g.phase === 'defeat' ? `挑战失利（停留在第 ${g.stage + 1}/5 档 · ${stageTxt}）` : `进行中（第 ${g.stage + 1}/5 档 · ${stageTxt}）`}`,
  ];

  // 一件一件脱衣进度清单
  if (g.stage > 0) {
    const stepLines = [];
    for (let i = 0; i < Math.min(4, g.stage); i++) {
      stepLines.push(`${i + 1}. 脱下「${getRemovedItemLabel(ch, i)}」→ ${stageLabels[i + 1]}`);
    }
    lines.push(`脱衣过程（已脱 ${g.stage}/4 件）：`, ...stepLines);
  }

  // 逐回合石头剪刀布完整记录（不受后续福利互动挤压）
  if (hist.length) {
    const rpsLines = hist.map(h => {
      const p = RPS_META[h.playerChoice]?.name || h.playerChoice;
      const r = RPS_META[h.roleChoice]?.name || h.roleChoice;
      const wh = h.whisper ? `（低语：“${h.whisper}”）` : '';
      const sk = h.skill ? `[${h.skill}]` : '';
      if (h.outcome === 'player_win') {
        const dropTxt = h.removedItem ? ` → 脱下「${h.removedItem}」` : '';
        return `- 第${h.round}回${sk}${wh}：你出${p} 胜 ${ch.name}的${r}${dropTxt}｜${ch.name}：${h.line}`;
      }
      if (h.outcome === 'role_win') {
        return `- 第${h.round}回${sk}${wh}：你出${p} 负于 ${ch.name}的${r}｜${ch.name}：${h.line}`;
      }
      return `- 第${h.round}回${sk}${wh}：双方同出${p}平局｜${ch.name}：${h.line}`;
    });
    lines.push(`逐回合猜拳经过（共 ${rpsLines.length} 回）：`, ...rpsLines);
  } else {
    const legacyRps = (g.logs || []).filter(l => /^第\d+回/.test(String(l?.text || ''))).map(l => `- ${l.text}`);
    if (legacyRps.length) {
      lines.push(`逐回合猜拳经过（共 ${legacyRps.length} 回）：`, ...legacyRps);
    }
  }

  // 战后福利 / 部位互动单独列出
  if (g.rewardHistory && g.rewardHistory.length) {
    lines.push(`战后福利互动：${g.rewardHistory.join('、')}`);
  }
  const extraLogs = (g.logs || []).filter(l => l?.kind === 'reward' || l?.kind === 'interact' || /^【(战后福利|互动)/.test(String(l?.text || '')));
  if (extraLogs.length) {
    lines.push('互动摘录：', ...extraLogs.slice(-4).map(l => `- ${l.text}`));
  }

  return lines.join('\n');
}

// -------------------- 视图渲染：通用弹窗（提示词 & 25张全图鉴） --------------------
function renderYkPromptModal(yk) {
  if (!yk.promptModalOpen) return '';
  const cfg = state.config || {};
  const cur = (cfg.ghYkPrompt && String(cfg.ghYkPrompt).trim()) ? String(cfg.ghYkPrompt) : DEFAULT_GH_YK_PROMPT;
  return `
    <div class="gh-modal-wrap">
      <div class="gh-modal-backdrop" data-yk-close-prompt="1"></div>
      <div class="gh-modal-sheet">
        <div class="gh-modal-head">
          <div class="gh-modal-title">⚙ 野球拳 · 副 API 提示词</div>
          <button type="button" class="gh-modal-close" data-yk-close-prompt="1">×</button>
        </div>
        <div class="gh-modal-body">
          <div class="gh-prompt-hint">
            支持占位符：<strong>{{name}}</strong>（角色名）、<strong>{{user}}</strong>（你的名字）。系统会自动附加她的世界书人设、好感/催眠/生效暗示与酒馆最近上下文。
          </div>
          <div class="gh-prompt-bar">
            <span class="gh-prompt-lbl">副 API 猜拳与暗示遵循提示词</span>
            <button type="button" class="gh-prompt-reset" data-yk-reset-prompt="1">恢复默认</button>
          </div>
          <textarea id="st-yk-prompt-ta" class="gh-prompt-ta">${esc(cur)}</textarea>
          <div class="gh-modal-foot">
            <button type="button" class="gh-btn primary sm" data-yk-close-prompt="1">完成</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderGalleryModal(yk) {
  const gm = yk.galleryModal;
  if (!gm) return '';
  const ch = getCharById(gm.charId);
  const catalog = buildGalleryCatalog(ch.id);
  const catKeys = ['sprites', 'interact', 'inspect', 'reward'];
  const curCat = catalog[gm.cat] || catalog.sprites;
  const curItem = curCat.items.find(it => it.id === gm.itemId) || curCat.items[0];
  const unlockedStage = getCharUnlockedStage(ch.id, yk);
  const isLocked = unlockedStage < curItem.minStage;
  const imgUrl = getCgImgUrl(ch.id, curItem.id);
  const missingTip = `暂未生成 ${ch.name} 的该张素材（期望路径：assets/yakyuken/${ch.id}/${curItem.id}.png）`;

  return `
    <div class="yk-cg-modal">
      <div class="yk-cg-head">
        <div class="yk-cg-title">📚 ${esc(curItem.title)}</div>
        <button type="button" class="gh-btn ghost sm" data-yk-close-cg="1">关闭 ×</button>
      </div>
      <div class="yk-gal-cats">
        ${catKeys.map(k => `
          <button type="button" class="yk-gal-cat ${gm.cat === k ? 'active' : ''}" data-yk-gal-cat="${k}">${esc(catalog[k].label)}</button>
        `).join('')}
      </div>
      <div class="yk-cg-tabs">
        ${curCat.items.map(it => {
          const locked = unlockedStage < it.minStage;
          return `<button type="button" class="yk-cg-tab ${curItem.id === it.id ? 'active' : ''}" data-yk-gal-item="${it.id}">${esc(it.label)}${locked ? ' 🔒' : ''}</button>`;
        }).join('')}
      </div>
      <div class="yk-cg-view ${curItem.isSprite ? 'sprite-white' : ''}">
        ${isLocked ? `
          <div class="yk-cg-placeholder">
            <div style="font-size:28px;margin-bottom:6px;">🔒</div>
            <div>${esc(getUnlockHintText(ch.name, curItem.minStage))}</div>
          </div>
        ` : `
          <img src="${esc(imgUrl)}" alt="${esc(curItem.title)}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';">
          <div class="yk-cg-placeholder" style="display:none;">
            <div style="font-size:28px;margin-bottom:6px;">🖼️</div>
            <div>${esc(missingTip)}</div>
          </div>
        `}
        <button type="button" class="yk-gal-nav prev" data-yk-gal-step="-1" title="上一张">‹</button>
        <button type="button" class="yk-gal-nav next" data-yk-gal-step="1" title="下一张">›</button>
      </div>
      <div class="yk-cg-caption">
        ${isLocked
          ? `<span style="color:#94a3b8;">🔒 ${esc(getUnlockHintText(ch.name, curItem.minStage))}</span>`
          : `<b style="color:#fda4af;">${esc(ch.name)}：</b>${esc(curItem.caption || '……')}`}
      </div>
    </div>
  `;
}

// -------------------- 视图渲染：大厅选人页 --------------------
function renderYkLobby() {
  const yk = ensureYkState();
  const clearedMap = loadClearedMap();
  const saved = typeof host.getSavedYk === 'function' ? host.getSavedYk() : null;
  const picked = getCharById(yk.selectedCharId);
  const pickedElig = getCharInviteEligibility(picked);
  const clearedCount = YK_CHARS.filter(c => Boolean(clearedMap[c.id])).length;
  const eligibleCount = YK_CHARS.filter(c => getCharInviteEligibility(c).eligible).length;

  const saveBanner = saved && saved.game && YK_CHARS.some(c => c.id === saved.game.charId) ? `
    <div class="gh-save-card yk compact">
      <div class="gh-save-head">
        <span class="gh-save-badge yk">💾 野球拳未完存档</span>
        <span class="gh-save-time">${esc(host.formatSaveTime(saved.savedAt))}</span>
      </div>
      <div class="gh-save-title">${esc(saved.charName)} · 第 ${saved.stage + 1}/5 档（已玩 ${saved.round} 回）</div>
      <div class="gh-save-actions">
        <button type="button" class="gh-btn primary sm" data-yk-resume="1">▶ 继续猜拳</button>
        <button type="button" class="gh-btn ghost sm" data-yk-drop="1">🗑 放弃存档</button>
      </div>
    </div>
  ` : '';

  return `
    <div class="gh-app" style="position:relative;">
      <div class="gh-topbar">
        <button type="button" class="gh-back-btn" data-gh-nav="hall" title="返回游艺厅">${ICONS.back || '‹'}</button>
        <div class="gh-top-title">野球拳 · 猜拳脱衣</div>
        <button type="button" class="gh-sfx-btn" data-yk-toggle-sfx="1" title="音效开关">${YkSFX.muted ? '🔇' : '🔊'}</button>
        <button type="button" class="gh-sfx-btn" data-yk-open-prompt="1" title="自定义副API提示词">⚙</button>
        ${host.renderFsBtnHtml()}
      </div>
      <div class="gh-scroll">
        ${saveBanner}

        <div class="gh-section-label">选择对局模式</div>
        <div class="yk-mode-grid">
          <button type="button" class="yk-mode-card ${yk.mode === 'script' ? 'active' : ''}" data-yk-mode="script">
            <div class="yk-mode-title">⚡ 脚本随机模式</div>
            <div class="yk-mode-desc">零等待极速猜拳，随机出拳 + 全员专属 25 幕性格台词库</div>
          </button>
          <button type="button" class="yk-mode-card ${yk.mode === 'api' ? 'active' : ''}" data-yk-mode="api">
            <div class="yk-mode-title">🧠 副 API 催眠联动</div>
            <div class="yk-mode-desc">盲出拳+即时说话，严格读取你的催眠暗示与正戏上下文</div>
          </button>
        </div>

        <div class="gh-card-box" style="display:flex;flex-direction:column;gap:8px;">
          <div class="yk-opt-row">
            <span>❤ 无限机会（输拳不扣心，轻松畅玩）</span>
            <button type="button" class="yk-switch-btn ${yk.infiniteHearts ? 'on' : ''}" data-yk-toggle-inf="1">${yk.infiniteHearts ? '已开启' : '5心挑战'}</button>
          </div>
        </div>

        <div class="gh-section-label">选择挑战对象（需好感 &gt; 80 或催眠 &gt; 80 · 可邀约 ${eligibleCount}/${YK_CHARS.length} · 已击破 ${clearedCount}/${YK_CHARS.length}）</div>
        <div class="yk-char-grid">
          ${YK_CHARS.map(ch => {
            const elig = getCharInviteEligibility(ch);
            const aff = elig.aff;
            const hyp = elig.hyp;
            const cleared = Boolean(clearedMap[ch.id]);
            const unlockedStage = getCharUnlockedStage(ch.id, yk);
            const sel = ch.id === yk.selectedCharId;
            return `
              <button type="button" class="yk-char-card ${sel ? 'selected' : ''} ${elig.eligible ? '' : 'locked'}" data-yk-pick="${ch.id}">
                ${host.renderAvatarHtml(ch.name, 'sm')}
                <div class="yk-char-meta">
                  <div class="yk-char-name">${esc(ch.name)}${elig.eligible ? '' : ' <span class="yk-lock-ico">🔒</span>'}</div>
                  <div class="yk-char-tag">${esc(ch.tag)}</div>
                  <div class="yk-char-stats">
                    <span class="yk-mini-pill aff">好感 ${aff}</span>
                    <span class="yk-mini-pill hyp">催眠 ${hyp}</span>
                    ${!elig.eligible ? `<span class="yk-mini-pill locked">需&gt;80</span>` : (cleared ? `<span class="yk-mini-pill cleared">★已击破</span>` : (unlockedStage >= 0 ? `<span class="yk-mini-pill cleared">已解锁 ${unlockedStage + 1}/5档</span>` : ''))}
                  </div>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="yk-lobby-cta-row">
          <button type="button" class="gh-btn primary" data-yk-start="1" ${pickedElig.eligible ? '' : 'disabled'} style="flex:1.65;background:${pickedElig.eligible ? 'linear-gradient(135deg,#f43f5e,#be123c)' : 'rgba(51,65,85,0.75)'};${pickedElig.eligible ? '' : 'opacity:0.72;cursor:not-allowed;'}">
            ${pickedElig.eligible
              ? `邀请 ${esc(picked.name)} 开始猜拳（${yk.mode === 'api' ? '副API' : '脚本'}）`
              : `🔒 需 ${esc(picked.name)} 好感>80 或催眠>80（${pickedElig.aff}/${pickedElig.hyp}）`}
          </button>
          <button type="button" class="gh-btn ghost" data-yk-gallery="${picked.id}" style="flex:0.85;border-color:rgba(253,230,138,0.42);color:#fde68a;">
            📚 25张图鉴
          </button>
        </div>
      </div>
      ${renderGalleryModal(yk)}
      ${renderYkPromptModal(yk)}
    </div>
  `;
}

// -------------------- 视图渲染：对局舞台与部位/福利弹窗 --------------------
function renderCgModal(g, yk) {
  if (!g || !g.cgModal) return '';
  const m = g.cgModal;
  const ch = getCharById(g.charId);
  const unlockedStage = getCharUnlockedStage(g.charId, yk);
  const rewardActions = getRewardActionsForChar(g.charId);

  let tabsHtml = '';
  if (m.kind === 'inspect') {
    const grp = INSPECT_GROUPS[m.group];
    tabsHtml = `
      <div class="yk-cg-tabs">
        ${grp.tabs.map(t => {
          const locked = unlockedStage < t.minStage;
          return `<button type="button" class="yk-cg-tab ${m.tabId === t.id ? 'active' : ''}" data-yk-cg-tab="${t.id}">${esc(t.label)}${locked ? ' 🔒' : ''}</button>`;
        }).join('')}
      </div>
    `;
  } else if (m.kind === 'reward') {
    tabsHtml = `
      <div class="yk-cg-tabs">
        ${rewardActions.map(a => `
          <button type="button" class="yk-cg-tab ${m.tabId === a.id ? 'active' : ''}" data-yk-reward="${a.id}">${esc(a.label)}</button>
        `).join('')}
      </div>
    `;
  }

  const imgUrl = getCgImgUrl(g.charId, m.tabId);
  const missingTip = `暂未生成 ${ch.name} 的该张特写图（期望路径：assets/yakyuken/${g.charId}/${m.tabId}.png）`;

  return `
    <div class="yk-cg-modal">
      <div class="yk-cg-head">
        <div class="yk-cg-title">${esc(m.title)}</div>
        <button type="button" class="gh-btn ghost sm" data-yk-close-cg="1">关闭 ×</button>
      </div>
      ${tabsHtml}
      <div class="yk-cg-view">
        <img src="${esc(imgUrl)}" alt="${esc(m.title)}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';">
        <div class="yk-cg-placeholder" style="display:none;">
          <div style="font-size:28px;margin-bottom:6px;">🖼️</div>
          <div>${esc(missingTip)}</div>
        </div>
      </div>
      <div class="yk-cg-caption">
        <b style="color:#fda4af;">${esc(ch.name)}：</b>${m.busy ? '正在感受你的触碰并回应中...' : esc(m.caption || '……')}
      </div>
      ${g.mode === 'api' ? `
        <div class="yk-whisper-row">
          <input type="text" id="st-yk-reward-input" class="yk-whisper-input" placeholder="对她说句话 / 提出要求或下暗示..." value="${esc(yk.rewardDraft || '')}" ${m.busy ? 'disabled' : ''}>
          <button type="button" class="gh-btn primary sm" data-yk-cg-react="1" ${m.busy ? 'disabled' : ''}>${m.busy ? '回应中' : '互动'}</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderLogDrawer(g, yk) {
  if (!yk.logDrawerOpen || !g) return '';
  const stats = getRpsStats(g);
  const items = (g.logs || []).slice(-30).reverse();
  const canExport = g.round > 0 || (g.rewardHistory && g.rewardHistory.length > 0);
  return `
    <div class="yk-log-drawer">
      <div class="yk-log-head">
        <span>📜 对局记录（${g.round} 回 · 胜${stats.win}/负${stats.lose}/平${stats.draw}）</span>
        <div style="display:flex;gap:4px;">
          ${canExport ? `<button type="button" class="gh-btn accent sm" data-yk-export="1">📝 写战报</button>` : ''}
          <button type="button" class="gh-btn ghost sm" data-yk-toggle-log="1">收起 ×</button>
        </div>
      </div>
      <div class="yk-log-body">
        ${items.map(it => `<div class="yk-log-line">${esc(it.text)}</div>`).join('')}
      </div>
    </div>
  `;
}

function renderYkTable() {
  const yk = ensureYkState();
  const g = yk.game;
  if (!g) return renderYkLobby();
  const ch = getCharById(g.charId);
  const stageLabels = ch.stageLabels || DEFAULT_STAGE_LABELS;
  const displayStage = (g.phase === 'victory' && g.previewStage !== null) ? g.previewStage : g.stage;
  const curStageLabel = stageLabels[displayStage] || DEFAULT_STAGE_LABELS[displayStage];
  const cleared = Boolean(loadClearedMap()[g.charId]);
  const rewardActions = getRewardActionsForChar(g.charId);

  const primaryUrl = getStageImgUrl(g.charId, displayStage);
  const fallbackUrl = getFallbackStageUrl(g.charId, displayStage);

  const plan = g.phase === 'playing' ? ensureRoundPlan(g) : null;
  const style = getAiStyle(g.charId);
  const ruledOut = plan?.ruledOut || '';
  const safeChoice = ruledOut ? RPS_META[ruledOut].beats : '';
  const deadChoice = ruledOut ? getBeatChoice(ruledOut) : '';
  const hypnoLock = plan?.hypnoLocked ? plan.choice : '';
  const counterChoice = hypnoLock ? getBeatChoice(hypnoLock) : '';
  const shyness = Math.max(0, Math.min(100, Number(g.shyness) || 0));
  const busy = Boolean(g.aiBusy || g.duelAnim);
  const now = Date.now();
  const isPreview = g.phase === 'victory' && g.previewStage !== null;

  let clashHtml = '';
  if (g.duelAnim) {
    clashHtml = `
      <div class="yk-duel-overlay">
        <div class="yk-duel-hands">
          <div class="yk-duel-hand player">${RPS_META[g.duelAnim.playerChoice]?.icon || '✊'}</div>
          <div class="yk-duel-vs">VS</div>
          <div class="yk-duel-hand role">❓</div>
        </div>
        <div class="yk-duel-call">${esc(g.duelAnim.stepText || '野—球—拳！')}</div>
      </div>
    `;
  } else if (g.lastClash && !isPreview) {
    const pm = RPS_META[g.lastClash.playerChoice];
    const rm = RPS_META[g.lastClash.roleChoice];
    const resCls = g.lastClash.outcome === 'player_win' ? 'win' : g.lastClash.outcome === 'role_win' ? 'lose' : 'draw';
    const comboTxt = (g.lastClash.outcome === 'player_win' && g.lastClash.streak >= 2) ? ` · ${g.lastClash.streak}连胜!` : '';
    const resTxt = g.lastClash.outcome === 'player_win' ? `你赢了${comboTxt || '！'}` : g.lastClash.outcome === 'role_win' ? '她赢了' : '平局 +12%';
    clashHtml = `
      <div class="yk-clash-overlay pop" data-seq="${g.lastClash.seq || 0}">
        <span>你${pm.icon}</span>
        <span>VS</span>
        <span>${rm.icon}${esc(ch.name)}</span>
        <span class="yk-clash-res ${resCls}">· ${esc(resTxt)}</span>
      </div>
    `;
  }

  const dropBannerHtml = (!g.duelAnim && !isPreview && now < (g.fxUntil || 0) && g.lastClash?.outcome === 'player_win' && g.lastClash.removedItem)
    ? `<div class="yk-drop-banner" data-seq="${g.lastClash.seq || 0}">✨ 脱下「${esc(g.lastClash.removedItem)}」</div>`
    : '';
  const flashHtml = (!g.duelAnim && !isPreview && now < (g.flashUntil || 0) && g.lastClash?.outcome === 'player_win')
    ? `<div class="yk-flash-fx" data-seq="${g.flashSeq || 0}"></div>`
    : '';
  const confettiHtml = (g.phase === 'victory' && !isPreview && now < (g.confettiUntil || 0))
    ? `<div class="yk-confetti-layer" data-seq="${g.confettiSeq || 0}">${['💖','✨','🎉','🌸','💫','⭐','💗','✨','🎊','🌸'].map((em, i) => `<span class="yk-confetti-dot" style="left:${6 + i * 9}%;animation-delay:${(i % 4) * 0.14}s;">${em}</span>`).join('')}</div>`
    : '';
  const frameFxCls = (g.duelAnim || isPreview || now >= (g.hitUntil || 0)) ? '' : (g.lastClash?.outcome === 'player_win' ? 'stage-hit' : g.lastClash?.outcome === 'role_win' ? 'stage-lose' : g.lastClash?.outcome === 'draw' ? 'stage-draw' : '');

  let controlHtml = '';
  if (g.apiError) {
    controlHtml = `
      <div class="gh-end-card">
        <div class="gh-end-title">副 API 调用失败</div>
        <div class="gh-end-meta">${esc(g.apiError.reason)}</div>
        <div class="gh-end-btn-row">
          <button type="button" class="gh-btn primary sm" data-yk-retry-api="1">重试本次出拳</button>
          <button type="button" class="gh-btn ghost sm" data-yk-switch-script="1">改用脚本随机</button>
        </div>
      </div>
    `;
  } else if (g.phase === 'victory') {
    controlHtml = `
      <div class="yk-victory-banner">
        <div class="yk-victory-title">
          <span>👑 胜利！已解锁 ${esc(ch.name)} 战后福利 CG</span>
          <div class="yk-stage-preview-pills" title="切换预览 5 档立绘">
            ${[0, 1, 2, 3, 4].map(i => `
              <button type="button" class="yk-stage-pill ${displayStage === i ? 'active' : ''}" data-yk-preview-stage="${i}">${i + 1}档</button>
            `).join('')}
          </div>
        </div>
        <div class="yk-reward-grid">
          ${rewardActions.map(a => `
            <button type="button" class="yk-reward-btn" data-yk-reward="${a.id}">${esc(a.label)}</button>
          `).join('')}
        </div>
        <div class="yk-foot-actions">
          <button type="button" class="gh-btn accent" data-yk-export="1">${g.exportedToInput ? '已写入(可追加)' : '📝 写入酒馆'}</button>
          <button type="button" class="gh-btn primary" data-yk-rematch="1">再来一局</button>
          <button type="button" class="gh-btn ghost" data-yk-exit="1">换人</button>
        </div>
      </div>
    `;
  } else if (g.phase === 'defeat') {
    controlHtml = `
      <div class="gh-end-card">
        <div class="gh-end-title">挑战失败 · ${esc(ch.name)} 守住了最后防线</div>
        <div class="gh-end-meta">停留在【${esc(curStageLabel)}】</div>
        <div class="yk-foot-actions" style="margin-top:6px;">
          <button type="button" class="gh-btn accent" data-yk-export="1">📝 写入酒馆</button>
          <button type="button" class="gh-btn primary" data-yk-rematch="1">不服再战</button>
          <button type="button" class="gh-btn ghost" data-yk-exit="1">换人</button>
        </div>
      </div>
    `;
  } else {
    const rpsBtn = (k, icon, name, keyHint) => {
      const isWinPick = counterChoice === k;
      const isSafe = !counterChoice && safeChoice === k;
      const isDead = !counterChoice && deadChoice === k;
      const cls = isWinPick ? 'counter-tip' : (isSafe ? 'safe-pick' : (isDead ? 'ruled-out' : ''));
      const subTxt = isWinPick ? '克制必胜' : (isSafe ? '稳妥不败' : (isDead ? '绝不克制' : (ruledOut === k ? '五五博弈' : `快捷键 ${keyHint}`)));
      return `
        <button type="button" class="yk-rps-btn ${cls}" data-yk-rps="${k}" ${busy ? 'disabled' : ''}>
          <span class="yk-rps-icon">${icon}</span>
          <span class="yk-rps-lbl">${g.aiBusy ? '思考中...' : g.duelAnim ? '出拳中!' : `出${name}`}</span>
          <span class="yk-rps-sub">${busy ? '' : subTxt}</span>
        </button>
      `;
    };
    controlHtml = `
      <div class="yk-tell-bar">
        <span>🎯 <b>${esc(style.label)}</b> · ${esc(g.mode === 'api' && !hypnoLock ? '读心观察：' + (plan?.tellText || '') : (plan?.tellText || ''))}</span>
      </div>
      <div class="yk-skill-row">
        <button type="button" class="yk-skill-btn ${ruledOut ? 'active' : ''}" data-yk-skill="read" ${(busy || ruledOut || (g.readUsesLeft || 0) <= 0) ? 'disabled' : ''} title="排除对手本回合绝不会出的一种拳（快捷键 Q）">
          👁 读心窥破（${g.readUsesLeft || 0}）
        </button>
        <button type="button" class="yk-skill-btn hypno ${hypnoLock ? 'active' : ''}" data-yk-skill="hypno" ${(busy || hypnoLock || (g.hypnoUsesLeft || 0) <= 0) ? 'disabled' : ''} title="直接看穿本回合出拳并提升动摇值+28%（快捷键 E）">
          💫 催眠诱导（${g.hypnoUsesLeft || 0}）
        </button>
      </div>
      ${g.mode === 'api' ? `
        <div class="yk-whisper-row">
          <input type="text" id="st-yk-whisper-input" class="yk-whisper-input" placeholder="出拳前低语 / 下催眠暗示（如：这把乖乖出剪刀... 可留空）" value="${esc(yk.whisperDraft || '')}" ${busy ? 'disabled' : ''}>
        </div>
      ` : ''}
      <div class="yk-rps-row">
        ${rpsBtn('rock', '✊', '石头', '1')}
        ${rpsBtn('scissors', '✌️', '剪刀', '2')}
        ${rpsBtn('paper', '🖐️', '布', '3')}
      </div>
      ${cleared ? `
        <div class="yk-foot-actions">
          <button type="button" class="gh-btn ghost" data-yk-reward="reward_grope" style="border-color:rgba(253,230,138,0.4);color:#fde68a;">★ 已通关 · 直达战后福利 CG</button>
          ${g.round > 0 ? `<button type="button" class="gh-btn ghost" data-yk-export="1" style="flex:0.65;">📝 写战报</button>` : ''}
        </div>
      ` : (g.round > 0 ? `
        <div class="yk-foot-actions">
          <button type="button" class="gh-btn ghost" data-yk-export="1">📝 写入当前战报（已打 ${g.round} 回）</button>
        </div>
      ` : '')}
    `;
  }

  return `
    <div class="yk-app" style="position:relative;">
      <div class="gh-topbar table">
        <button type="button" class="gh-back-btn" data-yk-exit="1" title="保存进度并返回选人">${ICONS.back || '‹'}</button>
        <div class="gh-table-meta">
          <div class="gh-table-title">${esc(ch.name)}</div>
          <div class="gh-table-sub">${g.mode === 'api' ? '🧠副API' : '⚡脚本'}·第${g.round}回</div>
        </div>
        <button type="button" class="gh-sfx-btn" data-yk-toggle-mode="1" title="一键切换 脚本随机 / 副API催眠联动">${g.mode === 'api' ? '🧠' : '⚡'}</button>
        <button type="button" class="gh-sfx-btn" data-yk-gallery="${ch.id}" title="打开 25 张全图鉴">📚</button>
        <button type="button" class="gh-sfx-btn" data-yk-toggle-bg="1" title="切换白底卡片 / 透明抠图底">${yk.transparentStage ? '🌌' : '⬜'}</button>
        <button type="button" class="gh-sfx-btn" data-yk-toggle-sfx="1" title="音效开关">${YkSFX.muted ? '🔇' : '🔊'}</button>
        ${g.mode === 'api' ? `<button type="button" class="gh-sfx-btn" data-yk-open-prompt="1" title="自定义副API提示词">⚙</button>` : ''}
        ${host.renderFsBtnHtml()}
      </div>

      <div class="yk-workspace">
        <div class="yk-stage-col">
          <div class="yk-stage-hud">
            <div class="yk-stage-steps" title="5档脱衣进度">
              ${[0, 1, 2, 3, 4].map(i => `<span class="yk-step-dot ${i < g.stage ? 'done' : i === g.stage ? 'cur' : ''}" title="第${i + 1}档 · ${esc(stageLabels[i] || '')}"></span>`).join('')}
            </div>
            <div class="yk-score-pill" title="胜 / 负 / 平">${(() => { const st = getRpsStats(g); return `胜${st.win} 负${st.lose} 平${st.draw}`; })()}</div>
            <div class="yk-hearts">${g.infiniteHearts ? '♥ 无限机会' : `♥ ${g.hearts}/${g.maxHearts}`}</div>
          </div>
          <div class="yk-status-strip">
            <div class="yk-shy-wrap" title="动摇度越高，角色给出的心理线索越真实">
              <span class="yk-shy-lbl">💓 动摇</span>
              <div class="yk-shy-bar"><div class="yk-shy-fill" style="width:${shyness}%;"></div></div>
              <span class="yk-shy-num">${shyness}%</span>
            </div>
            ${g.streak >= 2 ? `<div class="yk-combo-badge" data-seq="${g.streak}">🔥 ${g.streak} 连胜</div>` : ''}
          </div>

          <div class="yk-portrait-frame ${yk.transparentStage ? 'transparent-bg' : ''} ${frameFxCls}">
            <div class="yk-stage-badge">${displayStage + 1}/5 · ${esc(curStageLabel)}</div>
            <div class="yk-quick-inspect-bar">
              <button type="button" class="yk-inspect-chip" data-yk-inspect="face" title="第一人称舌吻互动">💋 舌吻</button>
              <button type="button" class="yk-inspect-chip" data-yk-inspect="chest" title="点击查看胸部细节">💗 胸</button>
              <button type="button" class="yk-inspect-chip" data-yk-inspect="lower" title="点击查看下身细节">🎀 下身</button>
              <button type="button" class="yk-inspect-chip" data-yk-inspect="thigh" title="伸手摸腿与过膝袜互动">🖐️ 摸腿</button>
              <button type="button" class="yk-inspect-chip" data-yk-inspect="feet" title="用手拿起脚看鞋/袜/足底细节">🦶 捧脚</button>
            </div>

            <div class="yk-portrait-inner">
              <img class="yk-portrait-img" src="${esc(primaryUrl)}" alt="${esc(ch.name)}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${esc(fallbackUrl)}';}">
              <button type="button" class="yk-hotspot face" data-yk-inspect="face" title="点击第一人称舌吻"></button>
              <button type="button" class="yk-hotspot chest" data-yk-inspect="chest" title="点击查看胸部细节"></button>
              <button type="button" class="yk-hotspot lower" data-yk-inspect="lower" title="点击查看下身/小穴细节"></button>
              <button type="button" class="yk-hotspot thigh" data-yk-inspect="thigh" title="点击摸腿/摩挲大腿袜边"></button>
              <button type="button" class="yk-hotspot feet" data-yk-inspect="feet" title="点击用手拿起脚看鞋/袜/脚底细节"></button>
            </div>
            ${flashHtml}
            ${dropBannerHtml}
            ${confettiHtml}
            ${clashHtml}
          </div>
        </div>

        <div class="yk-panel-col">
          <div class="yk-dialogue-box">
            <div class="yk-dialogue-head">
              <span class="yk-dialogue-speaker">${esc(g.speaker || ch.name)}</span>
              <span class="yk-dialogue-head-right">
                <span class="yk-dialogue-mood">${g.aiBusy ? '⏳ 正在思考出拳与回应...' : esc(g.mood || '')}</span>
                <button type="button" class="yk-log-mini-btn" data-yk-toggle-log="1" title="查看本局记录">📜</button>
              </span>
            </div>
            <div class="yk-dialogue-text">${esc(g.dialogue || '').replace(/\n/g, '<br>')}</div>
          </div>
          <div class="yk-fs-history">
            <div class="yk-fs-history-head">📜 实时对局实录（第 ${g.round} 回 · 胜${getRpsStats(g).win} 负${getRpsStats(g).lose} 平${getRpsStats(g).draw}）</div>
            <div class="yk-fs-history-list">
              ${(g.logs || []).slice(-18).reverse().map(it => `<div class="yk-log-line">${esc(it.text)}</div>`).join('')}
            </div>
          </div>
          ${controlHtml}
        </div>
      </div>

      ${renderLogDrawer(g, yk)}
      ${renderCgModal(g, yk)}
      ${renderGalleryModal(yk)}
      ${renderYkPromptModal(yk)}
    </div>
  `;
}

// -------------------- 事件处理 --------------------
function handleClick(target) {
  if (!target || !target.dataset) return false;
  const yk = ensureYkState();
  const gh = host.ensureGhState();

  if (target.dataset.ykMode) {
    yk.mode = target.dataset.ykMode === 'api' ? 'api' : 'script';
    YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykToggleMode) {
    if (yk.game && !yk.game.aiBusy) {
      yk.game.mode = yk.game.mode === 'api' ? 'script' : 'api';
      yk.mode = yk.game.mode;
      YkSFX.click();
      host.showGhToast(`已切换为：${yk.game.mode === 'api' ? '🧠 副 API 催眠联动' : '⚡ 脚本随机模式'}`);
      saveYkSnapshotNow(false);
      render();
    }
    return true;
  }
  if (target.dataset.ykToggleSfx) {
    YkSFX.muted = !YkSFX.muted;
    if (!YkSFX.muted) YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykPick) {
    yk.selectedCharId = target.dataset.ykPick;
    YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykToggleInf) {
    yk.infiniteHearts = !yk.infiniteHearts;
    YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykStart) {
    startYakyukenMatch();
    return true;
  }
  if (target.dataset.ykResume) {
    resumeSavedGame();
    return true;
  }
  if (target.dataset.ykDrop) {
    yk.game = null;
    if (typeof host.clearYkSave === 'function') host.clearYkSave(true);
    host.showGhToast('已放弃野球拳存档');
    render();
    return true;
  }
  if (target.dataset.ykExit) {
    yk.galleryModal = null;
    yk.logDrawerOpen = false;
    if (yk.game && yk.game.phase === 'playing') {
      saveYkSnapshotNow(true);
      host.showGhToast('野球拳进度已自动保存');
    } else if (typeof host.clearYkSave === 'function') {
      host.clearYkSave(true);
    }
    gh.view = 'yk_lobby';
    render();
    return true;
  }
  if (target.dataset.ykSkill) {
    triggerYkSkill(target.dataset.ykSkill);
    return true;
  }
  if (target.dataset.ykRps) {
    void playRpsTurn(target.dataset.ykRps);
    return true;
  }
  if (target.dataset.ykRetryApi) {
    if (yk.game && yk.game.apiError) {
      const { playerChoice, whisper } = yk.game.apiError;
      yk.whisperDraft = whisper || '';
      yk.game.apiError = null;
      void playRpsTurn(playerChoice);
    }
    return true;
  }
  if (target.dataset.ykSwitchScript) {
    if (yk.game) {
      const choice = yk.game.apiError?.playerChoice;
      yk.game.mode = 'script';
      yk.mode = 'script';
      yk.game.apiError = null;
      host.showGhToast('已切换为脚本随机模式');
      if (choice) void playRpsTurn(choice);
      else render();
    }
    return true;
  }
  if (target.dataset.ykPreviewStage !== undefined) {
    if (yk.game && yk.game.phase === 'victory') {
      const st = Math.max(0, Math.min(4, Number(target.dataset.ykPreviewStage) || 0));
      yk.game.previewStage = st;
      YkSFX.click();
      render();
    }
    return true;
  }
  if (target.dataset.ykInspect) {
    openInspectModal(target.dataset.ykInspect);
    return true;
  }
  if (target.dataset.ykCgTab) {
    switchInspectTab(target.dataset.ykCgTab);
    return true;
  }
  if (target.dataset.ykReward) {
    openRewardModal(target.dataset.ykReward);
    return true;
  }
  if (target.dataset.ykGallery) {
    openGalleryModal(target.dataset.ykGallery);
    return true;
  }
  if (target.dataset.ykGalCat) {
    if (yk.galleryModal) {
      openGalleryModal(yk.galleryModal.charId, target.dataset.ykGalCat);
    }
    return true;
  }
  if (target.dataset.ykGalItem) {
    if (yk.galleryModal) {
      const catalog = buildGalleryCatalog(yk.galleryModal.charId);
      const curCat = catalog[yk.galleryModal.cat] || catalog.sprites;
      const item = curCat.items.find(it => it.id === target.dataset.ykGalItem);
      if (item) {
        const ch = getCharById(yk.galleryModal.charId);
        const unlockedStage = getCharUnlockedStage(yk.galleryModal.charId, yk);
        if (unlockedStage < item.minStage) {
          host.showGhToast(getUnlockHintText(ch.name, item.minStage));
          return true;
        }
        yk.galleryModal.itemId = item.id;
        YkSFX.click();
        render();
      }
    }
    return true;
  }
  if (target.dataset.ykGalStep) {
    stepGalleryItem(Number(target.dataset.ykGalStep) || 1);
    return true;
  }
  if (target.dataset.ykCloseCg) {
    if (yk.game) yk.game.cgModal = null;
    yk.galleryModal = null;
    YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykToggleLog) {
    yk.logDrawerOpen = !yk.logDrawerOpen;
    YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykCgReact) {
    void triggerCgApiReaction();
    return true;
  }
  if (target.dataset.ykRematch) {
    startYakyukenMatch();
    return true;
  }
  if (target.dataset.ykExport) {
    if (yk.game) {
      const hasProgress = Number(yk.game.round) > 0 || (yk.game.rewardHistory && yk.game.rewardHistory.length > 0);
      if (!hasProgress) {
        host.showGhToast('至少完成 1 回合猜拳或互动后再写入战报');
        return true;
      }
      const text = buildYkReportText(yk.game);
      if (typeof appendToTavernInput === 'function') {
        appendToTavernInput(text);
        yk.game.exportedToInput = true;
        render();
        host.showGhToast('完整战报已填入酒馆输入框（未发送）');
      } else {
        host.showGhToast('未检测到酒馆输入框');
      }
    }
    return true;
  }
  if (target.dataset.ykToggleBg) {
    yk.transparentStage = !yk.transparentStage;
    YkSFX.click();
    render();
    return true;
  }
  if (target.dataset.ykOpenPrompt) {
    yk.promptModalOpen = true;
    render();
    return true;
  }
  if (target.dataset.ykClosePrompt) {
    yk.promptModalOpen = false;
    render();
    return true;
  }
  if (target.dataset.ykResetPrompt) {
    if (state.config) {
      state.config.ghYkPrompt = '';
      if (typeof saveJSON === 'function' && STORAGE_KEY_CFG) saveJSON(STORAGE_KEY_CFG, state.config);
    }
    host.showGhToast('已恢复默认野球拳提示词');
    render();
    return true;
  }
  return false;
}

function bindEvents(rootEl) {
  if (!rootEl) return;
  const yk = ensureYkState();

  const whisperInp = $id('st-yk-whisper-input');
  if (whisperInp) {
    whisperInp.addEventListener('input', ev => {
      yk.whisperDraft = ev.target.value;
    });
    whisperInp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        host.showGhToast('请点击下方 石头 / 剪刀 / 布 出拳，低语会随本回一起生效');
      }
    });
  }

  const rewardInp = $id('st-yk-reward-input');
  if (rewardInp) {
    rewardInp.addEventListener('input', ev => {
      yk.rewardDraft = ev.target.value;
    });
    rewardInp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        void triggerCgApiReaction();
      }
    });
  }

  let promptSaveTimer = null;
  const ta = $id('st-yk-prompt-ta');
  if (ta) {
    ta.addEventListener('input', ev => {
      if (!state.config) return;
      state.config.ghYkPrompt = ev.target.value;
      if (promptSaveTimer) clearTimeout(promptSaveTimer);
      promptSaveTimer = setTimeout(() => {
        promptSaveTimer = null;
        if (typeof saveJSON === 'function' && STORAGE_KEY_CFG) saveJSON(STORAGE_KEY_CFG, state.config);
      }, 350);
    });
  }

  // 键盘快捷键：1/2/3 出拳，Q 读心窥破，E 催眠诱导
  try {
    const winObj = uiWin || (typeof window !== 'undefined' ? window : null);
    const docObj = winObj?.document || null;
    if (docObj) {
      if (ykKeyHandler) docObj.removeEventListener('keydown', ykKeyHandler);
      ykKeyHandler = ev => {
        const tag = ev.target?.tagName || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || ev.ctrlKey || ev.altKey || ev.metaKey) return;
        const ghNow = host.ensureGhState();
        if (ghNow?.view !== 'yk_table') return;
        const k = String(ev.key || '').toLowerCase();
        if (k === '1') { ev.preventDefault(); void playRpsTurn('rock'); }
        else if (k === '2') { ev.preventDefault(); void playRpsTurn('scissors'); }
        else if (k === '3') { ev.preventDefault(); void playRpsTurn('paper'); }
        else if (k === 'q') { ev.preventDefault(); triggerYkSkill('read'); }
        else if (k === 'e') { ev.preventDefault(); triggerYkSkill('hypno'); }
      };
      docObj.addEventListener('keydown', ykKeyHandler);
    }
  } catch {}
}

function unbindYkKeyAndTimers() {
  clearDuelTimers();
  try {
    const winObj = uiWin || (typeof window !== 'undefined' ? window : null);
    if (winObj?.document && ykKeyHandler) {
      winObj.document.removeEventListener('keydown', ykKeyHandler);
      ykKeyHandler = null;
    }
  } catch {}
}

return {
  renderYkLobby,
  renderYkTable,
  handleClick,
  bindEvents,
  resumeSavedGame,
  onPause: () => { unbindYkKeyAndTimers(); saveYkSnapshotNow(true); },
  cleanup: () => { unbindYkKeyAndTimers(); saveYkSnapshotNow(true); },
};
