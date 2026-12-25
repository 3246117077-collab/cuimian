'use strict';

const {
  GH_REPO_BASE,
  FIXED_CHAR_NAMES, DEFAULT_AVATARS,
  state, syncPhoneToChatMetadata, callSubApi, tryParseJsonSafe,
  getCharRecord, getOtherCharNames, esc, getCharColor,
  appendToTavernInput, getProfileDataFromMvu, mutateMvuPlayer,
  render,
} = ctx;

// =========================================================================
// 模块：【雪扉秘境】v2 —— 神社禁门异境 · 回合制性斗搜打撤深度进化版
// 特性：敌方意图预告 / 弱点克制 / 雪契合体奥义 / 飘字打击动效 / 深渊侵蚀度 /
//       秘境祭坛三选一 / 上锁金库（局内爆装备进安全箱） / 大金收集录
// =========================================================================

const BATTLE_SPRITE_KEY = {
  '日高舞夜': 'maiya',
  '鹦川流衣': 'rui',
  '静内萤火': 'hotaru',
  '丰乡沙流': 'saryu',
  '富川紫云': 'shion',
  '田浦汐见': 'shiomi',
  '西园寺爱丽莎': 'alisa',
  '犬冢夏美': 'natsumi',
  '雪织': 'xuezhi',
  '雪铃': 'xueling',
};

const CHAR_BATTLE_META = {
  '日高舞夜': {
    title: '司书剑姬',
    outfit: '暗褐金边燕尾战术装 · 银细剑',
    baseHp: 118, baseAtk: 15, basePleasureAtk: 11,
    skills: [
      { id: 'maiya_1', name: '雪刃突刺', kind: 'hp', effect: 'dmg_hp', power: 36, cd: 0, desc: '冷静精准的细剑连刺，造成 36 点退治伤害。' },
      { id: 'maiya_2', name: '冷眸足踏', kind: 'pleasure', effect: 'dmg_pleasure', power: 48, cd: 2, selfPleasure: 8, desc: '以双金环过膝袜轻踏戏弄弱点，造成 48 点欲念伤害。' },
      { id: 'maiya_3', name: '静心止水', kind: 'guard', effect: 'calm', power: 34, repair: 24, cd: 3, desc: '收敛心神，自身快感 -34 并修补 24% 衣着耐久。' },
    ],
  },
  '鹦川流衣': {
    title: '绯红灵导士',
    outfit: '深蓝绯红高开叉魔导袍 · 黑薄丝连裤袜',
    baseHp: 112, baseAtk: 15, basePleasureAtk: 15,
    skills: [
      { id: 'rui_1', name: '晶杖灵弹', kind: 'hp', effect: 'dmg_hp', power: 35, cd: 0, desc: '挥动水晶法杖释放魔导箭，造成 35 点退治伤害。' },
      { id: 'rui_2', name: '丝缠惑心', kind: 'pleasure', effect: 'arouse_enemy', power: 44, cd: 2, selfPleasure: 9, desc: '诱敌陷入【发情易伤】2 回合，并造成 44 点欲念伤害。' },
      { id: 'rui_3', name: '绯纱护幕', kind: 'guard', effect: 'shield', power: 34, repair: 25, cd: 3, desc: '展开魔导纱幕，获得 34 点护盾并恢复 25% 衣着耐久。' },
    ],
  },
  '静内萤火': {
    title: '迅影机能忍',
    outfit: '露腰金边机能战衣 · 双短刃',
    baseHp: 110, baseAtk: 17, basePleasureAtk: 12,
    skills: [
      { id: 'hotaru_1', name: '双刃闪切', kind: 'hp', effect: 'dmg_hp', power: 40, cd: 0, desc: '高速穿梭交叉斩击，造成 40 点退治伤害。' },
      { id: 'hotaru_2', name: '疾风挣脱', kind: 'util', effect: 'unbind', power: 32, cd: 1, desc: '立刻挣脱【拘束】并反斩 32 点退治伤害。' },
      { id: 'hotaru_3', name: '俏皮挑逗', kind: 'pleasure', effect: 'dmg_pleasure', power: 46, cd: 2, selfPleasure: 9, desc: '借机灵身法贴身挑逗，造成 46 点欲念伤害。' },
    ],
  },
  '丰乡沙流': {
    title: '魅影双枪姬',
    outfit: '露肩短夹克紧身胸衣 · 吊带黑丝双枪',
    baseHp: 114, baseAtk: 15, basePleasureAtk: 18,
    skills: [
      { id: 'saryu_1', name: '银弹连射', kind: 'hp', effect: 'dmg_hp', power: 36, cd: 0, desc: '双银魔导枪交替速射，造成 36 点退治伤害。' },
      { id: 'saryu_2', name: '辣妹胸压反榨', kind: 'pleasure', effect: 'dmg_pleasure', power: 58, cd: 2, selfPleasure: 11, desc: '主动挺胸贴身撩拨反榨，造成 58 点高额欲念伤害！' },
      { id: 'saryu_3', name: '促狭飞吻', kind: 'pleasure', effect: 'arouse_enemy', power: 40, cd: 3, selfPleasure: 6, desc: '令敌方进入【发情易伤】2 回合，并造成 40 点欲念伤害。' },
    ],
  },
  '富川紫云': {
    title: '冥花镰使',
    outfit: '黑紫哥特蕾丝战裙 · 幽紫巨镰',
    baseHp: 102, baseAtk: 19, basePleasureAtk: 11,
    skills: [
      { id: 'shion_1', name: '冥火镰斩', kind: 'hp', effect: 'dmg_hp', power: 42, cd: 0, desc: '厌世挥下幽紫巨镰，造成 42 点高额退治伤害。' },
      { id: 'shion_2', name: '幽晶震慑', kind: 'util', effect: 'stun_enemy', power: 34, cd: 3, desc: '造成 34 点伤害并震慑敌方，直接打断蓄力跳过下回合！' },
      { id: 'shion_3', name: '冷哼挣开', kind: 'util', effect: 'unbind', power: 30, cd: 1, desc: '恼羞成怒甩开束缚，解除【拘束】并反击 30 点伤害。' },
    ],
  },
  '田浦汐见': {
    title: '暖雪圣愈师',
    outfit: '暖白毛边和风斗篷 · 晶雪灵杖',
    baseHp: 124, baseAtk: 12, basePleasureAtk: 13,
    skills: [
      { id: 'shiomi_1', name: '软雪星击', kind: 'hp', effect: 'dmg_hp', power: 33, cd: 0, desc: '挥舞灵杖洒下暖光星屑，造成 33 点退治伤害。' },
      { id: 'shiomi_2', name: '暖团治愈术', kind: 'guard', effect: 'heal_hp', power: 46, calm: 26, cd: 2, desc: '恢复自身 46 点体力并安抚 26 点快感值。' },
      { id: 'shiomi_3', name: '迷糊软蹭', kind: 'pleasure', effect: 'dmg_pleasure', power: 46, cd: 2, selfPleasure: 9, desc: '软乎乎蹭近卸下敌方防备，造成 46 点欲念伤害。' },
    ],
  },
  '西园寺爱丽莎': {
    title: '白银蔷薇骑士',
    outfit: '白银蓝金贵族胸甲礼服 · 吊带白丝骑士剑',
    baseHp: 128, baseAtk: 17, basePleasureAtk: 17,
    skills: [
      { id: 'alisa_1', name: '蔷薇圣剑', kind: 'hp', effect: 'dmg_hp', power: 41, cd: 0, desc: '优雅凌厉的贵族剑技，造成 41 点退治伤害。' },
      { id: 'alisa_2', name: '千金傲慢榨取', kind: 'pleasure', effect: 'dmg_pleasure', power: 58, cd: 2, selfPleasure: 10, desc: '以傲人曲线与蔑视目光强势反榨，造成 58 点欲念伤害。' },
      { id: 'alisa_3', name: '银铠礼装护持', kind: 'guard', effect: 'repair_cloth', power: 38, shield: 28, cd: 3, desc: '重整白银战裙，恢复 38% 衣着耐久并获得 28 点护盾。' },
    ],
  },
  '犬冢夏美': {
    title: '疾风拳斗士',
    outfit: '深绿白条纹高叉运动轻战衣 · 战术拳套',
    baseHp: 116, baseAtk: 18, basePleasureAtk: 12,
    skills: [
      { id: 'natsumi_1', name: '爆冲连拳', kind: 'hp', effect: 'dmg_hp', power: 41, cd: 0, desc: '田径王牌的爆发直拳连打，造成 41 点退治伤害。' },
      { id: 'natsumi_2', name: '野性爆挣', kind: 'util', effect: 'unbind', power: 38, cd: 1, desc: '瞬间挣脱【拘束】，反击 38 点高额伤害。' },
      { id: 'natsumi_3', name: '热汗贴身缠斗', kind: 'pleasure', effect: 'dmg_pleasure', power: 46, cd: 2, selfPleasure: 11, desc: '带着小麦肌热汗紧贴压制，造成 46 点欲念伤害。' },
    ],
  },
  '雪织': {
    title: '霜华灵巫·姊',
    outfit: '红白雪纹改良战斗巫女服 · 冰晶御币杖',
    baseHp: 122, baseAtk: 16, basePleasureAtk: 15,
    skills: [
      { id: 'xuezhi_1', name: '霜华祓除', kind: 'hp', effect: 'dmg_hp', power: 39, cd: 0, desc: '挥动冰晶御币杖降下纯白霜雪，造成 39 点退治伤害。' },
      { id: 'xuezhi_2', name: '雪泉净心咒', kind: 'guard', effect: 'calm', power: 44, repair: 32, cd: 3, desc: '引动天生神力涤荡燥热，自身快感 -44、衣着 +32%。' },
      { id: 'xuezhi_3', name: '素足雪露点化', kind: 'pleasure', effect: 'dmg_pleasure', power: 54, cd: 2, selfPleasure: 8, desc: '以纯洁无垢的雪白赤足点化欲魔，造成 54 点欲念伤害。' },
    ],
  },
  '雪铃': {
    title: '雪铃灵巫·妹',
    outfit: '红白飘逸灵装巫女服 · 脚踝银铃与雪灵符',
    baseHp: 114, baseAtk: 15, basePleasureAtk: 16,
    skills: [
      { id: 'xueling_1', name: '雪符飞刃', kind: 'hp', effect: 'dmg_hp', power: 37, cd: 0, desc: '抛洒两道发光灵符交错切裂，造成 37 点退治伤害。' },
      { id: 'xueling_2', name: '叮铃惑梦曲', kind: 'pleasure', effect: 'arouse_enemy', power: 52, cd: 2, selfPleasure: 8, desc: '摇响银铃令敌方陷入【发情易伤】2 回合，造成 52 点欲念伤害。' },
      { id: 'xueling_3', name: '灵铃唤雪愈', kind: 'guard', effect: 'heal_hp', power: 48, calm: 28, cd: 3, desc: '清脆铃音响彻雪夜，恢复 48 点体力并降低 28 点快感。' },
    ],
  },
};

const EQUIP_SLOTS = [
  { key: 'weapon', label: '武器', icon: '⚔️', hint: '正攻 / 反榨主输出' },
  { key: 'armor', label: '外装战衣', icon: '👗', hint: '体力 / 护衣防爆' },
  { key: 'lingerie', label: '贴身内衣', icon: '👙', hint: '防敏抗快感 / 破衣保底' },
  { key: 'legwear', label: '足部袜饰', icon: '🧦', hint: '反榨增伤 / 挣脱敏捷' },
  { key: 'accessory', label: '饰品', icon: '💍', hint: '抗快感 / 奥义充能' },
  { key: 'toy', label: '情趣特殊', icon: '🎀', hint: '高危高回报反榨 / 特殊共鸣' },
];
const EQUIP_SLOT_MAP = Object.fromEntries(EQUIP_SLOTS.map(s => [s.key, s]));
const EQUIP_SLOT_KEYS = EQUIP_SLOTS.map(s => s.key);

const EQUIP_SETS = {
  frost:   { id: 'frost',   name: '霜雪清心', icon: '❄️', b2: '护衣+15% · 回合末快感-5', b4: '回合末补衣+6% · 每战首回高潮免失神(落回55)' },
  crimson: { id: 'crimson', name: '绯夜媚舞', icon: '🌸', b2: '反榨欲念威力 +20%', b4: '战损(衣<50%)或高敏(快≥60%)时反榨再 +35%' },
  slayer:  { id: 'slayer',  name: '斩魔退治', icon: '⚔️', b2: '正攻威力 +20% · 弱点再 +15%', b4: '每次攻击额外给雪契奥义槽 +10%' },
  agile:   { id: 'agile',   name: '灵动挣脱', icon: '⛓️', b2: '体力上限 +18% · 挣脱反击 +50%', b4: '战术换人登场自动解拘束并获 25 护盾' },
};
const EQUIP_SET_KEYS = Object.keys(EQUIP_SETS);

const RARITY_META = {
  common:     { label: '白·小物件', cls: 'sg-r-common',     mult: 1.0 },
  uncommon:   { label: '绿·精良',   cls: 'sg-r-uncommon',   mult: 1.35 },
  rare:       { label: '蓝·稀有',   cls: 'sg-r-rare',       mult: 1.8 },
  epic:       { label: '紫·史诗',   cls: 'sg-r-epic',       mult: 2.5 },
  gold_small: { label: '🟡 小金',   cls: 'sg-r-gold-small', mult: 3.4 },
  gold_big:   { label: '🟨 大金',   cls: 'sg-r-gold-big',   mult: 4.5 },
  red_small:  { label: '🔻 小红',   cls: 'sg-r-red-small',  mult: 5.6 },
  red_big:    { label: '🔴 大红',   cls: 'sg-r-red-big',    mult: 7.2 },
  // 兼容旧存档档位
  legendary:  { label: '🟡 小金',   cls: 'sg-r-gold-small', mult: 3.4 },
  mythic:     { label: '🔴 大红',   cls: 'sg-r-red-big',    mult: 7.2 },
};

function isHighValueRed(rarity) {
  return rarity === 'red_big' || rarity === 'red_small' || rarity === 'mythic';
}
function isGoldOrRed(rarity) {
  return rarity === 'gold_small' || rarity === 'gold_big' || rarity === 'legendary' || isHighValueRed(rarity);
}
function isBigRedRarity(rarity) {
  return rarity === 'red_big' || rarity === 'mythic';
}

function getIconUrl(iconKey) {
  if (!iconKey) return '';
  return `${GH_REPO_BASE}assets/battle/icons/${iconKey}.webp`;
}

function resolveEquipIconKey(item) {
  if (item?.iconKey) return item.iconKey;
  const slot = item?.slot || 'weapon';
  const setId = item?.setId || '';
  const nm = String(item?.name || '');
  if (slot === 'weapon') {
    if (nm.includes('杖') || nm.includes('铃') || nm.includes('扇') || setId === 'crimson') return 'eq_weapon_staff';
    if (nm.includes('枪') || nm.includes('镰') || setId === 'agile') return 'eq_weapon_gun';
    return 'eq_weapon_blade';
  }
  if (slot === 'armor') {
    if (nm.includes('铠') || nm.includes('甲') || setId === 'slayer') return 'eq_armor_plate';
    if (nm.includes('蕾丝') || nm.includes('哥特') || setId === 'crimson') return 'eq_armor_dress';
    return 'eq_armor_silk';
  }
  if (slot === 'lingerie') {
    if (nm.includes('黑') || nm.includes('红') || nm.includes('透') || setId === 'crimson') return 'eq_lingerie_dark';
    if (nm.includes('束') || nm.includes('绑') || setId === 'agile') return 'eq_lingerie_strap';
    return 'eq_lingerie_white';
  }
  if (slot === 'legwear') {
    if (nm.includes('脚环') || nm.includes('铃') || nm.includes('赤足') || setId === 'frost') return 'eq_leg_anklet';
    if (nm.includes('白') || nm.includes('足袋') || setId === 'slayer') return 'eq_leg_white';
    return 'eq_leg_black';
  }
  if (slot === 'accessory') {
    if (nm.includes('簪') || nm.includes('樱') || setId === 'crimson') return 'eq_acc_hairpin';
    if (nm.includes('铃') || nm.includes('耳') || setId === 'agile') return 'eq_acc_bell';
    return 'eq_acc_jade';
  }
  if (slot === 'toy') {
    if (nm.includes('珠') || nm.includes('链') || setId === 'agile') return 'eq_toy_beads';
    if (nm.includes('环') || nm.includes('夹') || setId === 'frost') return 'eq_toy_ring';
    return 'eq_toy_vibe';
  }
  return 'eq_weapon_blade';
}

function resolveSkillIconKey(sk) {
  if (sk?.iconKey) return sk.iconKey;
  const eff = sk?.effect || '';
  if (eff === 'dmg_pleasure') return 'skill_pleasure';
  if (eff === 'arouse_enemy') return 'skill_arouse';
  if (eff === 'heal_hp' || eff === 'calm') return 'skill_heal';
  if (eff === 'repair_cloth' || eff === 'shield') return 'skill_guard';
  if (eff === 'stun_enemy' || eff === 'unbind') return 'skill_util';
  return 'skill_hp';
}

function renderItemIconHtml(iconKey, fallbackEmoji = '✨', big = false) {
  const url = getIconUrl(iconKey);
  const cls = big ? 'sg-ico-box big' : 'sg-ico-box';
  return `<span class="${cls}"><img src="${esc(url)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';"><span class="sg-ico-fb" style="display:none;">${fallbackEmoji}</span></span>`;
}

const FLOOR_THEMES = [
  { floor: 1, name: '初雪外廊', size: 5, recLv: 'Lv.1~3', lootMult: 1.0, badge: '❄️ 表层' },
  { floor: 2, name: '欲雾花街', size: 5, recLv: 'Lv.3~6', lootMult: 1.55, badge: '🌸 中层' },
  { floor: 3, name: '绯红神殿', size: 6, recLv: 'Lv.6~10', lootMult: 2.35, badge: '⛩️ 深层' },
  { floor: 4, name: '漆黑雪渊', size: 6, recLv: 'Lv.10+', lootMult: 3.45, badge: '🌌 极渊' },
];

const SHOP_UPGRADE_COSTS = { 1: 280, 2: 750, 3: 1800, 4: 4200 };
const SAFEBOX_UPGRADE_COSTS = { 1: 200, 2: 550, 3: 1300, 4: 2600, 5: 4800 };
const BAG_UPGRADE_STEPS = [
  { slots: 6, nextCost: 150, nextSlots: 10 },
  { slots: 10, nextCost: 420, nextSlots: 14 },
  { slots: 14, nextCost: 980, nextSlots: 18 },
  { slots: 18, nextCost: 2200, nextSlots: 24 },
];

const CONSUMABLE_CATALOG = [
  { id: 'holy_water', iconKey: 'item_holy_water', emoji: '💧', name: '双子冰雪圣水', price: 45, desc: '恢复主战 55 点体力并降低 35 点快感值（不消耗回合）。' },
  { id: 'repair_silk', iconKey: 'item_repair_silk', emoji: '🧵', name: '灵织补衣雪纱', price: 50, desc: '立刻修补主战 55% 战斗装衣着完整度（不消耗回合）。' },
  { id: 'calm_incense', iconKey: 'item_calm_incense', emoji: '🎐', name: '清心凝霜香囊', price: 60, desc: '解除【拘束】并降低全队 25 点快感值（不消耗回合）。' },
];

const LOOT_POOL = [
  // 白·小物件
  { iconKey: 'loot_snow_shard', name: '碎霜玉片', rarity: 'common', baseToken: 20, desc: '雪廊石阶上凝结的微光晶屑。' },
  { iconKey: 'loot_old_charm', name: '旧朱红纸符', rarity: 'common', baseToken: 26, desc: '残留些许山灵寒气的褪色古符。' },
  { iconKey: 'loot_wooden_comb', name: '雪樱木梳', rarity: 'common', baseToken: 30, desc: '旧花街遗落的精致和风小木梳。' },
  // 绿·精良物件
  { iconKey: 'loot_silver_bell', name: '银铃残片', rarity: 'uncommon', baseToken: 52, desc: '晃动时会响起清澈风铃余音的银饰。' },
  { iconKey: 'loot_coral_pin', name: '绯雪珊瑚簪', rarity: 'uncommon', baseToken: 66, desc: '异境花街遗落的冰透发簪。' },
  { iconKey: 'loot_sake_cup', name: '绘雪朱漆酒盏', rarity: 'uncommon', baseToken: 74, desc: '绘有金雪纹样的古雅小酒杯。' },
  // 蓝·稀有物件
  { iconKey: 'loot_glass_bottle', name: '净心琉璃瓶', rarity: 'rare', baseToken: 125, desc: '盛着一缕不化山雪雾气的古琉璃器。' },
  { iconKey: 'loot_silk_roll', name: '织梦黑丝绸卷', rarity: 'rare', baseToken: 148, desc: '触感冰滑细腻的异境灵织丝绸。' },
  { iconKey: 'loot_fox_mask', name: '霜绘白狐面', rarity: 'rare', baseToken: 165, desc: '带着淡淡神灵气息的精美白狐假面。' },
  // 紫·史诗珍品
  { iconKey: 'loot_sakura_magatama', name: '千年樱魂勾玉', rarity: 'epic', baseToken: 275, desc: '深殿祭坛中流转粉金光晕的高纯勾玉。' },
  { iconKey: 'loot_moon_fan', name: '绯月金箔折扇', rarity: 'epic', baseToken: 310, desc: '一展开便飘落冰蓝星屑的珍稀古扇。' },
  { iconKey: 'loot_lapis_incense', name: '寒潭青金香炉', rarity: 'epic', baseToken: 340, desc: '静置便能沁出安神雪雾的紫阶古炉。' },
  // 小金（传说）
  { iconKey: 'loot_gs_tearbox', name: '【小金】雪女泪晶匣', rarity: 'gold_small', baseToken: 520, desc: '泛着璀璨金光的传说秘宝匣，价值不菲！' },
  { iconKey: 'loot_gs_goldbell', name: '【小金】双生鎏金神铃', rarity: 'gold_small', baseToken: 580, desc: '雪织与雪铃也未曾见过的古神社金铃！' },
  // 大金（传世金）
  { iconKey: 'loot_gb_kagura', name: '【大金】天霜神乐金铃杖', rarity: 'gold_big', baseToken: 820, desc: '传世大金！杖顶金环铭刻着初代镇守祷文！' },
  { iconKey: 'loot_gb_mirror', name: '【大金】鎏金八咫冰花镜', rarity: 'gold_big', baseToken: 910, desc: '传世大金！镜面浮现千年不化金雪幻景，建议速锁安全箱！' },
  // 小红（绯红秘宝）
  { iconKey: 'loot_rs_rosary', name: '【小红】绯渊赤玉念珠', rarity: 'red_small', baseToken: 1120, desc: '罕见小红秘宝！每颗赤玉都封存着一缕精纯红月神力！' },
  { iconKey: 'loot_rs_ribbon', name: '【小红】赤雪结缘神缎', rarity: 'red_small', baseToken: 1240, desc: '罕见小红秘宝！系上后仿佛听见双子神女的轻声祈祷！' },
  // 大红（绝世神宝 · 独享 1×1 大图！）
  { iconKey: 'mythic_snow_heart', name: '【大红】无垢双生雪心', rarity: 'red_big', baseToken: 1580, desc: '绝世红大宝！强烈建议立刻锁入虚空安全箱！' },
  { iconKey: 'mythic_mirror_shard', name: '【大红】绯夜古神镜片', rarity: 'red_big', baseToken: 1780, desc: '与神秘小手机同源的绝世大红圣物，价值连城！' },
  { iconKey: 'mythic_maiden_crown', name: '【大红】初代巫女霜冠', rarity: 'red_big', baseToken: 1980, desc: '封存于漆黑雪渊最深处的绝世大红神冠，镇馆之宝！' },
];

const ENEMY_TEMPLATES_PURE = [
  { img: 'snow_wisp', name: '雪雾游灵', tag: '表层灵体', weakness: 'hp', hp: 92, maxPleasure: 90, atk: 15, pleasureAtk: 16, clothAtk: 14, desc: '由山雾与焦躁执念凝聚的半透明雪影。' },
  { img: 'frost_doll', name: '霜缚丝偶', tag: '拘束构造体', weakness: 'pleasure', hp: 112, maxPleasure: 98, atk: 16, pleasureAtk: 20, clothAtk: 18, canBind: true, desc: '缠绕冰丝飘带的无面和风人偶，擅长束缚撕衣。' },
  { img: 'mirror_spirit', name: '镜花雪魅', tag: '幻惑灵影', weakness: 'pleasure', hp: 128, maxPleasure: 102, atk: 18, pleasureAtk: 25, clothAtk: 16, desc: '能映出心跳与红晕的雪镜幻影，擅长拉高快感值。' },
  { img: 'sakura_fiend', name: '绯樱魔花灵', tag: '精英妖花', weakness: 'pleasure', hp: 160, maxPleasure: 118, atk: 22, pleasureAtk: 27, clothAtk: 24, canBind: true, elite: true, desc: '散发甜腻暖香的异境樱藤花灵，极具破衣威胁。' },
  { img: 'torii_warden', name: '漆黑鸟居守卫', tag: '深渊巨灵', weakness: 'hp', hp: 196, maxPleasure: 145, atk: 26, pleasureAtk: 28, clothAtk: 28, canBind: true, elite: true, desc: '镇守深层雪渊的漆黑甲胄灵体，重甲刚猛。' },
];

const ENEMY_TEMPLATES_HARDCORE = [
  { img: 'frost_tentacles', name: '霜蔓触手群', tag: '异境触手', weakness: 'hp', hp: 104, maxPleasure: 96, atk: 16, pleasureAtk: 22, clothAtk: 20, canBind: true, desc: '半透明冰冷粘腻的灵脉触手群，专攻衣衫薄弱处与敏感带。' },
  { img: 'lust_phantom', name: '欲雾梦魔影', tag: '高危欲魔', weakness: 'pleasure', hp: 128, maxPleasure: 102, atk: 18, pleasureAtk: 27, clothAtk: 19, canBind: true, desc: '能放大女伴每一丝羞耻与敏感燥热的绯红欲雾化身。' },
  { img: 'vine_succubus', name: '缚衣魅藤妖', tag: '精英拘束魔', weakness: 'pleasure', hp: 162, maxPleasure: 118, atk: 22, pleasureAtk: 30, clothAtk: 26, canBind: true, elite: true, desc: '擅长撕碎战衣、将女伴牢牢捆缚在半空反复挑逗的深殿妖藤。' },
  { img: 'abyss_lord', name: '深渊吞欲魔主', tag: '深渊领主', weakness: 'hp', hp: 208, maxPleasure: 145, atk: 27, pleasureAtk: 34, clothAtk: 30, canBind: true, elite: true, desc: '汇集全樱川百年暗欲的漆黑魔主，蓄力爆发毁天灭地。' },
];

const FALLBACK_SHOP_POOL = [
  // 武器
  { type: 'equip', slot: 'weapon', setId: 'slayer', rarity: 'uncommon', name: '霜纹短银刃', atk: 10, pleasureAtk: 4, price: 115, desc: '刃身覆霜的轻巧退治短刃，正攻 +10、反榨 +4。' },
  { type: 'equip', slot: 'weapon', setId: 'crimson', rarity: 'rare', name: '绯月魅影权杖', atk: 6, pleasureAtk: 17, price: 210, desc: '专为性斗反榨流打造的瑰丽法杖，反榨 +17。' },
  // 外装战衣
  { type: 'equip', slot: 'armor', setId: 'frost', rarity: 'uncommon', name: '冰丝抗裂战衣芯', hp: 26, clothRes: 15, price: 125, desc: '贴合战斗装的雪灵核心，体力 +26、护衣减损 +15%。' },
  { type: 'equip', slot: 'armor', setId: 'frost', rarity: 'epic', name: '织雪神女圣装芯', hp: 46, clothRes: 22, pleasureRes: 12, price: 360, desc: '浸润双子雪泉神力的战衣核心，极强防爆衣与生存。' },
  // 贴身内衣
  { type: 'equip', slot: 'lingerie', setId: 'frost', rarity: 'uncommon', name: '纯白霜丝蕾丝内衣', hp: 14, pleasureRes: 16, clothRes: 8, price: 130, desc: '冰凉丝滑的贴身护敏内衬，外衣破损后也能稳住心神。' },
  { type: 'equip', slot: 'lingerie', setId: 'crimson', rarity: 'rare', name: '绯黑透纱诱惑束衣', pleasureAtk: 13, pleasureRes: 12, hp: 16, price: 205, desc: '若隐若现的深殿蕾丝束衣，越贴身越能反榨击溃魔物。' },
  // 足部袜饰
  { type: 'equip', slot: 'legwear', setId: 'agile', rarity: 'uncommon', name: '黑丝吊带疾步袜', atk: 5, pleasureAtk: 10, clothRes: 6, price: 135, desc: '紧致微弹的战术吊带过膝黑丝，提升反榨与挣脱爆发。' },
  { type: 'equip', slot: 'legwear', setId: 'frost', rarity: 'rare', name: '朱砂赤足银铃环', pleasureAtk: 11, pleasureRes: 15, price: 195, desc: '系于雪白脚踝的古韵红绳银铃，快感抗性 +15%、反榨 +11。' },
  // 饰品
  { type: 'equip', slot: 'accessory', setId: 'slayer', rarity: 'rare', name: '雪樱定心勾玉坠', atk: 7, pleasureRes: 14, ultBonus: 6, price: 190, desc: '贴近心口的清凉勾玉，提升正攻、抗快感并加速奥义充能。' },
  { type: 'equip', slot: 'accessory', setId: 'agile', rarity: 'epic', name: '双子祈愿银铃簪', hp: 28, pleasureRes: 16, ultBonus: 8, price: 310, desc: '摇响时灵光护体，大幅增强生存与团队奥义积攒速度。' },
  // 情趣/特殊道具（第6栏！）
  { type: 'equip', slot: 'toy', setId: 'crimson', rarity: 'rare', name: '温热微震绯灵蛋', pleasureAtk: 22, toySelfPl: 5, ultBonus: 10, price: 245, desc: '【特殊道具】暗藏战衣内的微震灵玉！每回合快感+5，换取极高反榨 +22 与奥义加速！' },
  { type: 'equip', slot: 'toy', setId: 'frost', rarity: 'epic', name: '霜纹锁敏冰玉环', pleasureRes: 22, pleasureAtk: 14, clothRes: 10, toySelfPl: 0, price: 350, desc: '【特殊道具】冰凉锁敏灵环！显著压制快感攀升，同时让反榨威力稳步飙升！' },
  { type: 'equip', slot: 'toy', setId: 'crimson', rarity: 'gold_small', name: '双子共振红月灵珠', pleasureAtk: 30, atk: 10, toySelfPl: 7, ultBonus: 14, price: 490, desc: '【小金特殊道具】随战况共振升温的绯红灵珠，高敏下爆发恐怖反榨与全队奥义！' },
  // 技能书
  { type: 'skill', rarity: 'uncommon', name: '雪影连踏', kind: 'pleasure', effect: 'dmg_pleasure', power: 54, cd: 2, selfPleasure: 9, price: 135, desc: '【技能书】以玉足踩踏压制敌方弱点，造成 54 点欲念伤害（CD 2）。' },
  { type: 'skill', rarity: 'rare', name: '绯华爆裂斩', kind: 'hp', effect: 'dmg_hp', power: 70, cd: 3, price: 190, desc: '【技能书】蓄力释放雪樱剑弧，造成 70 点高额退治伤害（CD 3）。' },
  { type: 'skill', rarity: 'rare', name: '灵纱复原诀', kind: 'guard', effect: 'repair_cloth', power: 46, calm: 24, cd: 3, price: 175, desc: '【技能书】修补 46% 衣着耐久并降低 24 点快感值（CD 3）。' },
  { type: 'skill', rarity: 'epic', name: '极欲逆推榨干', kind: 'pleasure', effect: 'dmg_pleasure', power: 86, cd: 3, selfPleasure: 14, price: 320, desc: '【技能书】高危高回报性斗绝技，对敌方造成 86 点爆发欲念伤害（CD 3）。' },
];

const VALID_EFFECTS = new Set(['dmg_hp', 'dmg_pleasure', 'heal_hp', 'calm', 'repair_cloth', 'shield', 'arouse_enemy', 'stun_enemy', 'unbind']);

let sgUi = {
  tab: 'camp',
  inspectChar: '',
  inspectTab: 'equips',
  battleSubMenu: '',
  shopLoading: false,
  toast: '',
  toastTimer: null,
  showPureConfirm: false,
};

function showSgToast(msg) {
  sgUi.toast = String(msg || '');
  if (sgUi.toastTimer) clearTimeout(sgUi.toastTimer);
  render();
  sgUi.toastTimer = setTimeout(() => {
    sgUi.toast = '';
    if (state.activeApp === 'snowgate') render();
  }, 2600);
}

function getBattleSpriteUrl(name, stateName = 'normal') {
  const key = BATTLE_SPRITE_KEY[name];
  if (!key) return '';
  return `${GH_REPO_BASE}assets/battle/${key}_${stateName}.webp`;
}

function getCharVisualState(member) {
  if (!member) return 'normal';
  if (member.hp <= 0 || member.out || member.cloth <= 0) return 'defeated';
  if (member.cloth < 45 || member.pleasure >= 70) return 'damaged';
  return 'normal';
}

function getDefaultMetaForChar(name) {
  if (CHAR_BATTLE_META[name]) return CHAR_BATTLE_META[name];
  return {
    title: '异境契约女伴',
    outfit: '雪夜星纹战斗礼装',
    baseHp: 112,
    baseAtk: 14,
    basePleasureAtk: 13,
    skills: [
      { id: `gen_${name}_1`, name: '星芒连击', kind: 'hp', effect: 'dmg_hp', power: 36, cd: 0, desc: '利落的异境连击，造成 36 点退治伤害。' },
      { id: `gen_${name}_2`, name: '魅影贴身反榨', kind: 'pleasure', effect: 'dmg_pleasure', power: 48, cd: 2, selfPleasure: 10, desc: '主动贴近撩拨，造成 48 点欲念伤害。' },
      { id: `gen_${name}_3`, name: '迅捷挣脱', kind: 'util', effect: 'unbind', power: 28, cd: 1, desc: '解除【拘束】并反击 28 点伤害。' },
    ],
  };
}

function getAllCandidateCharNames() {
  const list = [...FIXED_CHAR_NAMES];
  const others = typeof getOtherCharNames === 'function' ? getOtherCharNames() : [];
  ['雪织', '雪铃', ...others].forEach(n => {
    const clean = String(n || '').trim();
    if (clean && !list.includes(clean)) list.push(clean);
  });
  return list;
}

function isCharConquered(name) {
  const rec = getCharRecord(name);
  if (!rec) return false;
  const aff = Number(rec.好感度) || 0;
  const hyp = Number(rec.催眠度) || 0;
  if (name === '雪织' || name === '雪铃') return aff >= 60 || hyp >= 80;
  return aff >= 80 || hyp >= 80;
}

function ensureSnowgateData() {
  if (!state.snowgateData || typeof state.snowgateData !== 'object') {
    state.snowgateData = {
      pureLoveGuard: true,
      shopLevel: 1,
      safeBoxSlots: 1,
      bagSlots: 6,
      maxClearedFloor: 1,
      partyIds: [],
      roster: {},
      stash: [],
      ownedEquips: [],
      ownedSkills: [],
      consumables: { holy_water: 2, repair_silk: 2, calm_incense: 1 },
      shopStock: [],
      stats: { runs: 0, extracts: 0, sexWins: 0, mythicNames: [] },
      savedRun: null,
      activeRun: null,
      lastResult: null,
    };
  }
  const sd = state.snowgateData;
  if (typeof sd.pureLoveGuard !== 'boolean') sd.pureLoveGuard = true;
  sd.shopLevel = Math.max(1, Math.min(5, Number(sd.shopLevel) || 1));
  sd.safeBoxSlots = Math.max(1, Math.min(6, Number(sd.safeBoxSlots) || 1));
  sd.bagSlots = Math.max(6, Math.min(24, Number(sd.bagSlots) || 6));
  sd.maxClearedFloor = Math.max(1, Math.min(4, Number(sd.maxClearedFloor) || 1));
  if (!Array.isArray(sd.partyIds)) sd.partyIds = [];
  if (!sd.roster || typeof sd.roster !== 'object') sd.roster = {};
  if (!Array.isArray(sd.stash)) sd.stash = [];
  if (!Array.isArray(sd.ownedEquips)) sd.ownedEquips = [];
  if (!Array.isArray(sd.ownedSkills)) sd.ownedSkills = [];
  if (!sd.consumables || typeof sd.consumables !== 'object') sd.consumables = { holy_water: 2, repair_silk: 2, calm_incense: 1 };
  if (!sd.stats || typeof sd.stats !== 'object') sd.stats = { runs: 0, extracts: 0, sexWins: 0, mythicNames: [] };
  if (!Array.isArray(sd.stats.mythicNames)) sd.stats.mythicNames = [];
  if (!Array.isArray(sd.shopStock) || !sd.shopStock.length) {
    sd.shopStock = buildOfflineShopStock(sd.shopLevel);
  }
  return sd;
}

function saveSnowgateData() {
  ensureSnowgateData();
  syncPhoneToChatMetadata();
}

function makeEmptyEquips() {
  return { weapon: null, armor: null, lingerie: null, legwear: null, accessory: null, toy: null };
}

function ensureRosterEntry(name) {
  const sd = ensureSnowgateData();
  if (!sd.roster[name] || typeof sd.roster[name] !== 'object') {
    const meta = getDefaultMetaForChar(name);
    sd.roster[name] = {
      lv: 1,
      exp: 0,
      skills: meta.skills.map(s => Object.assign({}, s)),
      equips: makeEmptyEquips(),
    };
  }
  const r = sd.roster[name];
  r.lv = Math.max(1, Number(r.lv) || 1);
  r.exp = Math.max(0, Number(r.exp) || 0);
  if (!Array.isArray(r.skills) || !r.skills.length) {
    r.skills = getDefaultMetaForChar(name).skills.map(s => Object.assign({}, s));
  }
  if (!r.equips || typeof r.equips !== 'object') r.equips = makeEmptyEquips();
  EQUIP_SLOT_KEYS.forEach(k => { if (r.equips[k] === undefined) r.equips[k] = null; });
  return r;
}

function getExpNeedForLevel(lv) {
  return 60 + (Math.max(1, lv) - 1) * 45;
}

function computeMemberStats(name) {
  const r = ensureRosterEntry(name);
  const meta = getDefaultMetaForChar(name);
  const rec = getCharRecord(name) || {};
  const aff = Number(rec.好感度) || 0;
  const hyp = Number(rec.催眠度) || 0;

  const lvBonusHp = (r.lv - 1) * 14;
  const lvBonusAtk = (r.lv - 1) * 3;
  let eqHp = 0, eqAtk = 0, eqPleasure = 0, clothRes = 0, pleasureRes = 0, ultBonus = 0, toySelfPl = 0;
  const setCounts = {};
  EQUIP_SLOT_KEYS.forEach(slot => {
    const eq = r.equips?.[slot];
    if (!eq) return;
    eqHp += Number(eq.hp) || 0;
    eqAtk += Number(eq.atk) || 0;
    eqPleasure += Number(eq.pleasureAtk) || 0;
    clothRes += Number(eq.clothRes) || 0;
    pleasureRes += Number(eq.pleasureRes) || 0;
    ultBonus += Number(eq.ultBonus) || 0;
    toySelfPl += Number(eq.toySelfPl) || 0;
    if (eq.setId && EQUIP_SETS[eq.setId]) {
      setCounts[eq.setId] = (setCounts[eq.setId] || 0) + 1;
    }
  });

  // 套装羁绊（2件套 / 4件套）
  const activeSets = [];
  if ((setCounts.frost || 0) >= 2) { clothRes += 15; activeSets.push({ id: 'frost', tier: setCounts.frost >= 4 ? 4 : 2 }); }
  if ((setCounts.crimson || 0) >= 2) { activeSets.push({ id: 'crimson', tier: setCounts.crimson >= 4 ? 4 : 2 }); }
  if ((setCounts.slayer || 0) >= 2) { activeSets.push({ id: 'slayer', tier: setCounts.slayer >= 4 ? 4 : 2 }); }
  if ((setCounts.agile || 0) >= 2) { activeSets.push({ id: 'agile', tier: setCounts.agile >= 4 ? 4 : 2 }); }

  const pureLoveBonus = aff >= 80;
  const hypnoBonus = hyp >= 80;
  if (pureLoveBonus) {
    eqHp += 15;
    clothRes += 15;
  }

  let maxHp = meta.baseHp + lvBonusHp + eqHp;
  if ((setCounts.agile || 0) >= 2) maxHp = Math.round(maxHp * 1.18);
  let atk = meta.baseAtk + lvBonusAtk + eqAtk;
  if ((setCounts.slayer || 0) >= 2) atk = Math.round(atk * 1.2);
  let pleasureAtk = Math.round((meta.basePleasureAtk + lvBonusAtk + eqPleasure) * (hypnoBonus ? 1.22 : 1));
  if ((setCounts.crimson || 0) >= 2) pleasureAtk = Math.round(pleasureAtk * 1.2);

  return {
    lv: r.lv,
    exp: r.exp,
    expNeed: getExpNeedForLevel(r.lv),
    maxHp,
    atk,
    pleasureAtk,
    clothRes: Math.min(72, clothRes),
    pleasureRes: Math.min(72, pleasureRes),
    ultBonus: Math.min(25, ultBonus),
    toySelfPl: Math.min(12, toySelfPl),
    setCounts,
    activeSets,
    pureLoveBonus,
    hypnoBonus,
    title: meta.title,
    outfit: meta.outfit,
  };
}

function buildOfflineShopStock(shopLv) {
  const mult = 1 + (shopLv - 1) * 0.25;
  const picked = [...FALLBACK_SHOP_POOL]
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.min(6, 3 + shopLv));
  return picked.map((item, idx) => {
    const copy = Object.assign({}, item, {
      id: `shop_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      price: Math.round((item.price || 120) * (0.9 + shopLv * 0.14)),
    });
    if (copy.type === 'equip') {
      if (copy.atk) copy.atk = Math.round(copy.atk * mult);
      if (copy.pleasureAtk) copy.pleasureAtk = Math.round(copy.pleasureAtk * mult);
      if (copy.hp) copy.hp = Math.round(copy.hp * mult);
      if (copy.clothRes) copy.clothRes = Math.min(35, Math.round(copy.clothRes * (1 + (shopLv - 1) * 0.12)));
      if (copy.pleasureRes) copy.pleasureRes = Math.min(35, Math.round(copy.pleasureRes * (1 + (shopLv - 1) * 0.12)));
    } else if (copy.type === 'skill') {
      copy.power = Math.round((copy.power || 45) * (1 + (shopLv - 1) * 0.15));
    }
    return copy;
  });
}

function clampGeneratedStockItem(raw, shopLv, idx) {
  const isSkill = raw?.type === 'skill' || VALID_EFFECTS.has(raw?.effect);
  const rarities = shopLv >= 4 ? ['rare', 'epic', 'gold_small'] : shopLv >= 2 ? ['uncommon', 'rare', 'epic'] : ['common', 'uncommon', 'rare'];
  const normRarity = raw?.rarity === 'legendary' ? 'gold_small' : raw?.rarity === 'mythic' ? 'red_small' : raw?.rarity;
  const rarity = rarities.includes(normRarity) ? normRarity : rarities[Math.min(rarities.length - 1, idx % rarities.length)];
  const rMult = (RARITY_META[rarity]?.mult || 1.2);
  const price = Math.max(85, Math.min(1800, Math.round((85 + shopLv * 45) * rMult * 0.72)));

  if (isSkill) {
    const eff = VALID_EFFECTS.has(raw?.effect) ? raw.effect : (idx % 2 === 0 ? 'dmg_pleasure' : 'dmg_hp');
    const kind = eff === 'dmg_hp' ? 'hp' : (eff === 'dmg_pleasure' || eff === 'arouse_enemy') ? 'pleasure' : (eff === 'heal_hp' || eff === 'calm' || eff === 'repair_cloth' || eff === 'shield') ? 'guard' : 'util';
    const maxPow = Math.round(52 + shopLv * 14 + rMult * 8);
    const power = Math.max(26, Math.min(maxPow, Math.round(Number(raw?.power) || (36 + shopLv * 8))));
    const cd = Math.max(1, Math.min(4, Math.round(Number(raw?.cd) || (power > 62 ? 3 : 2))));
    const selfPleasure = (eff === 'dmg_pleasure' || eff === 'arouse_enemy') ? Math.max(4, Math.min(18, Number(raw?.selfPleasure) || 10)) : 0;
    return {
      id: `api_sk_${Date.now()}_${idx}`,
      type: 'skill',
      rarity,
      name: String(raw?.name || '雪夜秘技').slice(0, 14),
      kind,
      effect: eff,
      power,
      cd,
      selfPleasure,
      repair: eff === 'calm' ? Math.round(power * 0.5) : 0,
      calm: eff === 'heal_hp' ? Math.round(power * 0.5) : 0,
      price,
      desc: String(raw?.desc || `异境秘传技能，威力 ${power}（CD ${cd}）。`).slice(0, 68),
      aiGen: true,
    };
  }

  const slot = EQUIP_SLOT_KEYS.includes(raw?.slot) ? raw.slot : EQUIP_SLOT_KEYS[idx % EQUIP_SLOT_KEYS.length];
  const setId = EQUIP_SET_KEYS.includes(raw?.setId) ? raw.setId : EQUIP_SET_KEYS[(idx + shopLv) % EQUIP_SET_KEYS.length];
  const capStat = Math.round(8 + shopLv * 5 * rMult * 0.6);
  return {
    id: `api_eq_${Date.now()}_${idx}`,
    type: 'equip',
    slot,
    setId,
    rarity,
    name: String(raw?.name || '秘境灵装').slice(0, 14),
    atk: (slot === 'weapon' || slot === 'legwear' || slot === 'accessory') ? Math.max(slot === 'weapon' ? 5 : 0, Math.min(capStat, Math.round(Number(raw?.atk) || (slot === 'weapon' ? capStat * 0.65 : 0)))) : 0,
    pleasureAtk: (slot === 'weapon' || slot === 'lingerie' || slot === 'legwear' || slot === 'toy') ? Math.max(slot === 'toy' ? 8 : 2, Math.min(Math.round(capStat * 1.35), Math.round(Number(raw?.pleasureAtk) || (slot === 'toy' ? capStat * 0.95 : capStat * 0.5)))) : 0,
    hp: (slot === 'armor' || slot === 'lingerie' || slot === 'accessory') ? Math.max(slot === 'armor' ? 16 : 0, Math.min(capStat * 3, Math.round(Number(raw?.hp) || (slot === 'armor' ? capStat * 2 : 12)))) : 0,
    clothRes: (slot === 'armor' || slot === 'lingerie' || slot === 'legwear') ? Math.max(slot === 'armor' ? 8 : 0, Math.min(32, Math.round(Number(raw?.clothRes) || (slot === 'armor' ? 10 + shopLv * 3 : 6)))) : 0,
    pleasureRes: (slot === 'lingerie' || slot === 'legwear' || slot === 'accessory' || slot === 'toy') ? Math.max(slot === 'lingerie' || slot === 'accessory' ? 8 : 0, Math.min(32, Math.round(Number(raw?.pleasureRes) || (slot === 'toy' ? 0 : 10 + shopLv * 3)))) : 0,
    ultBonus: (slot === 'accessory' || slot === 'toy') ? Math.max(4, Math.min(16, Math.round(Number(raw?.ultBonus) || (slot === 'toy' ? 10 : 6)))) : 0,
    toySelfPl: slot === 'toy' ? Math.max(0, Math.min(9, Math.round(Number(raw?.toySelfPl) ?? 5))) : 0,
    price,
    desc: String(raw?.desc || '由神社禁门深处凝结的异境灵物。').slice(0, 68),
    aiGen: true,
  };
}

async function refreshShopBySubApi() {
  if (sgUi.shopLoading) return;
  const sd = ensureSnowgateData();
  const pf = getProfileDataFromMvu();
  const refreshCost = 40;
  if (pf.tokens < refreshCost) {
    showSgToast(`刷新货架需 ✦${refreshCost} 系统代币，余额不足！`);
    return;
  }
  sgUi.shopLoading = true;
  render();

  const prompt = [
    `你是日式二次元和风雪夜搜打撤回合制性斗RPG【雪扉秘境】的装备与技能书生成器。当前神社商店等级 Lv.${sd.shopLevel}/5。`,
    `请构思 6 件富有和风奇幻与色气反差感的商品：4 件装备（从 weapon武器 / armor外装战衣 / lingerie贴身内衣 / legwear足部袜饰 / accessory饰品 / toy情趣特殊道具 中尽量分散部位，包含至少 1 件 lingerie/legwear/toy）+ 2 本性斗技能书（skill）。`,
    `每件装备需分配套装标签 setId：frost（霜雪清心防破衣）、crimson（绯夜媚舞反榨）、slayer（斩魔退治正攻）、agile（灵动挣脱换人）。`,
    `技能 effect 必须严格从以下白名单挑选：dmg_hp、dmg_pleasure、heal_hp、calm、repair_cloth、shield、arouse_enemy、stun_enemy、unbind。`,
    `只输出合法 JSON 数组（不要代码块或多余文字）：`,
    `[{"type":"equip","slot":"weapon|armor|lingerie|legwear|accessory|toy","setId":"frost|crimson|slayer|agile","rarity":"uncommon|rare|epic|gold_small","name":"简短名","atk":整数,"pleasureAtk":整数,"hp":整数,"clothRes":整数,"pleasureRes":整数,"ultBonus":0到14,"toySelfPl":0到8,"desc":"40字以内风味效果说明"},{"type":"skill","rarity":"uncommon|rare|epic|gold_small","name":"简短技能名","effect":"白名单值","power":30到88整数,"cd":1到4整数,"selfPleasure":0到15整数,"desc":"40字以内说明"}]`,
  ].join('\n');

  let items = null;
  try {
    const rawText = await callSubApi(
      '你是严谨的 JSON 游戏数值策划，只返回合法 JSON 数组。',
      prompt,
      state.config.questModel || state.config.model,
      { maxTokens: 900, temperature: 0.9 }
    );
    const parsed = tryParseJsonSafe(rawText);
    if (Array.isArray(parsed) && parsed.length >= 2) {
      items = parsed.slice(0, 6).map((x, i) => clampGeneratedStockItem(x, sd.shopLevel, i));
    }
  } catch (e) {
    console.warn('[snowgate] 副API刷新商店回退本地词库:', e);
  }

  await mutateMvuPlayer(p => {
    p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - refreshCost);
  });

  sd.shopStock = items && items.length ? items : buildOfflineShopStock(sd.shopLevel);
  saveSnowgateData();
  sgUi.shopLoading = false;
  showSgToast(items ? '✨ 雪铃已用秘境灵气刷新了一批全新货架！' : '已切换为秘境常备灵物货架（副API未就绪已自动兜底）');
}

// =========================================================================
// 迷雾网格摸金生成（含深渊侵蚀度 + 上锁金库 + 赌命秘境祭坛）
// =========================================================================

function generateFloorGrid(floorNum) {
  const theme = FLOOR_THEMES[Math.min(FLOOR_THEMES.length - 1, Math.max(0, floorNum - 1))];
  const size = theme.size;
  const total = size * size;
  const cells = [];
  for (let i = 0; i < total; i++) {
    cells.push({
      idx: i, r: Math.floor(i / size), c: i % size,
      type: 'empty', revealed: false, visited: false, cleared: false,
    });
  }
  const startIdx = (size - 1) * size + Math.floor(size / 2);
  cells[startIdx].type = 'start';
  cells[startIdx].revealed = true;
  cells[startIdx].visited = true;
  cells[startIdx].cleared = true;

  const topCandidates = cells.filter(x => x.r <= 1 && x.idx !== startIdx);
  const exitCell = topCandidates[Math.floor(Math.random() * topCandidates.length)];
  exitCell.type = 'exit';

  const pool = cells.filter(x => x.idx !== startIdx && x.idx !== exitCell.idx).sort(() => Math.random() - 0.5);
  const assign = (type, count) => {
    for (let k = 0; k < count && pool.length; k++) pool.pop().type = type;
  };
  assign('vault', 1);                       // 每层 1 间上锁秘境金库（高爆大金 + 实战装备/技能书！）
  assign('altar', floorNum >= 2 ? 2 : 1);   // 赌命秘境祭坛（三选一奇遇）
  assign('elite', floorNum >= 2 ? 2 : 1);   // 精英怪（击败必掉【朱红古钥】开金库！）
  assign('enemy', size === 5 ? 5 : 7);
  assign('chest', size === 5 ? 4 : 6);
  assign('spring', 2);
  assign('trap', size === 5 ? 2 : 3);

  revealAdjacent(cells, size, startIdx);
  return { floor: floorNum, themeName: theme.name, badge: theme.badge, size, pos: startIdx, cells, steps: 0 };
}

function revealAdjacent(cells, size, pos) {
  const r = Math.floor(pos / size);
  const c = pos % size;
  [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
      cells[nr * size + nc].revealed = true;
    }
  });
}

function isAdjacent(size, a, b) {
  const ar = Math.floor(a / size), ac = a % size;
  const br = Math.floor(b / size), bc = b % size;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
}

function startNewExpedition(startFloor = 1) {
  const sd = ensureSnowgateData();
  const validParty = sd.partyIds.filter(n => isCharConquered(n)).slice(0, 3);
  if (!validParty.length) {
    showSgToast('请先在编队中选择至少 1 位已攻略女伴（好感≥80 或 催眠≥80）！');
    return;
  }

  const team = validParty.map(name => {
    const st = computeMemberStats(name);
    const r = ensureRosterEntry(name);
    return {
      name,
      lv: st.lv,
      maxHp: st.maxHp,
      hp: st.maxHp,
      pleasure: 0,
      cloth: 100,
      shield: 0,
      bound: false,
      stunned: false,
      out: false,
      atk: st.atk,
      pleasureAtk: st.pleasureAtk,
      clothRes: st.clothRes,
      pleasureRes: st.pleasureRes,
      ultBonus: st.ultBonus,
      toySelfPl: st.toySelfPl,
      setCounts: st.setCounts,
      activeSets: st.activeSets,
      frostShieldUsed: false,
      pureLoveBonus: st.pureLoveBonus,
      hypnoBonus: st.hypnoBonus,
      title: st.title,
      outfit: st.outfit,
      skills: r.skills.slice(0, 4).map(s => Object.assign({}, s, { curCd: 0 })),
    };
  });

  const hypLv = Math.max(1, Math.min(5, Number(state.statData?.主角?.催眠术等级) || 1));
  sd.stats.runs = (Number(sd.stats.runs) || 0) + 1;
  sd.activeRun = {
    startedAt: Date.now(),
    map: generateFloorGrid(startFloor),
    team,
    activeIdx: 0,
    bag: [],
    safeBox: [],
    keys: 0,           // 击杀精英掉落的【朱红古钥】
    erosion: 0,        // 深渊侵蚀度 0~100%（越高大金掉率越高、怪越狂暴！）
    ultGauge: 35,      // 雪契合体奥义能量 0~100
    expEarned: 0,
    kills: 0,
    sexWins: 0,
    cmdCharges: { calm: 1 + Math.floor(hypLv / 2), overdrive: hypLv >= 3 ? 2 : 1, smoke: 1 },
    battle: null,
    eventModal: null,  // 祭坛/金库三选一弹窗
    exitPrompt: false,
    showBagDrawer: false,
    log: [`踏入【雪扉秘境 · 第 ${startFloor} 层】，${validParty.join('、')}在灵光中换上了专属异境战斗装！`],
  };
  sd.lastResult = null;
  sgUi.battleSubMenu = '';
  saveSnowgateData();
  render();
}

function resumeSavedExpedition() {
  const sd = ensureSnowgateData();
  if (!sd.savedRun) {
    showSgToast('当前没有临时存档哦。');
    return;
  }
  sd.activeRun = JSON.parse(JSON.stringify(sd.savedRun));
  sd.savedRun = null;
  sd.activeRun.exitPrompt = false;
  sd.activeRun.eventModal = null;
  sd.activeRun.battle = null;
  if (typeof sd.activeRun.erosion !== 'number') sd.activeRun.erosion = 0;
  if (typeof sd.activeRun.ultGauge !== 'number') sd.activeRun.ultGauge = 35;
  if (typeof sd.activeRun.keys !== 'number') sd.activeRun.keys = 0;
  sgUi.battleSubMenu = '';
  saveSnowgateData();
  showSgToast(`已读取第 ${sd.activeRun.map.floor} 层临时存档，继续摸金！`);
}

function rollLootItem(floorNum, erosion = 0, bonusBoost = false) {
  const theme = FLOOR_THEMES[Math.min(FLOOR_THEMES.length - 1, Math.max(0, floorNum - 1))];
  const erosionBonus = Math.min(0.36, (erosion / 100) * 0.36);
  const r = Math.random() + (floorNum - 1) * 0.13 + erosionBonus + (bonusBoost ? 0.22 : 0);
  let targetRarities = ['common', 'uncommon'];
  if (r > 1.38) targetRarities = ['red_big'];
  else if (r > 1.24) targetRarities = ['red_small', 'gold_big'];
  else if (r > 1.08) targetRarities = ['gold_big', 'gold_small'];
  else if (r > 0.90) targetRarities = ['gold_small', 'epic'];
  else if (r > 0.66) targetRarities = ['epic', 'rare'];
  else if (r > 0.38) targetRarities = ['rare', 'uncommon'];

  const cands = LOOT_POOL.filter(x => targetRarities.includes(x.rarity));
  const picked = (cands.length ? cands : LOOT_POOL)[Math.floor(Math.random() * (cands.length || LOOT_POOL.length))];
  const tokenVal = Math.round(picked.baseToken * theme.lootMult * (0.92 + Math.random() * 0.24));
  return {
    id: `loot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lootKind: 'treasure',
    iconKey: picked.iconKey || '',
    name: picked.name,
    rarity: picked.rarity,
    tokenVal,
    yenVal: tokenVal * 100,
    desc: picked.desc,
  };
}

function rollGearDropForRun(floorNum) {
  const pool = buildOfflineShopStock(Math.min(5, floorNum + 1));
  const obj = pool[Math.floor(Math.random() * pool.length)];
  return Object.assign({}, obj, {
    id: `drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lootKind: obj.type === 'skill' ? 'skill_book' : 'gear',
    tokenVal: Math.round((obj.price || 140) * 0.65),
    yenVal: Math.round((obj.price || 140) * 65),
  });
}

function addLootToRun(run, item) {
  const sd = ensureSnowgateData();
  const isHighPri = isGoldOrRed(item.rarity) || item.lootKind === 'gear' || item.lootKind === 'skill_book';
  if (isHighPri && run.safeBox.length < sd.safeBoxSlots) {
    run.safeBox.push(item);
    const prefix = isBigRedRarity(item.rarity)
      ? '🔴 爆出绝世大红'
      : item.rarity === 'red_small'
        ? '🔻 爆出绯红小红'
        : item.rarity === 'gold_big'
          ? '🟨 爆出传世大金'
          : (item.rarity === 'gold_small' || item.rarity === 'legendary')
            ? '🟡 爆出传说小金'
            : item.lootKind === 'skill_book'
              ? '📜 爆出稀世技能书'
              : '🛡️ 爆出实战装备';
    run.log.unshift(`${prefix}「${item.name}」，已自动锁入【虚空安全箱】！`);
    return true;
  }
  if (run.bag.length < sd.bagSlots) {
    run.bag.push(item);
    run.log.unshift(`🎁 收入行囊：${item.name}（估价 ✦${item.tokenVal}）`);
    return true;
  }
  run.log.unshift(`🎒 行囊已满（${sd.bagSlots}格），错过了「${item.name}」（快点右上角背包整理/锁入安全箱！）`);
  return false;
}

function stepToCell(targetIdx) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || run.battle || run.eventModal) return;
  const map = run.map;
  if (!isAdjacent(map.size, map.pos, targetIdx)) {
    showSgToast('只能移动到上下左右相邻的格子！');
    return;
  }

  const cell = map.cells[targetIdx];
  const isFirstVisit = !cell.visited;
  map.pos = targetIdx;
  map.steps += 1;
  cell.visited = true;
  revealAdjacent(map.cells, map.size, targetIdx);

  // 真正的塔科夫式撤离压力：每步推高深渊侵蚀度（仅首探新格才小幅平复快感，杜绝来回横跳刷零快感！）
  run.erosion = Math.min(100, (run.erosion || 0) + (isFirstVisit ? 6 : 4));
  if (isFirstVisit) {
    run.team.forEach(m => { if (!m.out) m.pleasure = Math.max(0, m.pleasure - 4); });
  }

  if (cell.type === 'exit') {
    run.exitPrompt = true;
    run.log.unshift(`⛩️ 抵达【第 ${map.floor} 层朱红鸟居入口】！当前深渊侵蚀 ${run.erosion}%，请抉择撤离、存档或下层！`);
    saveSnowgateData();
    render();
    return;
  }

  if (!cell.cleared) {
    if (cell.type === 'chest') {
      cell.cleared = true;
      const item = rollLootItem(map.floor, run.erosion, Math.random() < 0.28);
      addLootToRun(run, item);
      if (Math.random() < 0.25 + run.erosion * 0.002) {
        addLootToRun(run, rollLootItem(map.floor, run.erosion, false));
      }
    } else if (cell.type === 'vault') {
      run.eventModal = { kind: 'vault', cellIdx: targetIdx };
      run.log.unshift('🗝️ 发现一扇贴满金纹封印的【秘境金库】！');
      saveSnowgateData();
      render();
      return;
    } else if (cell.type === 'altar') {
      run.eventModal = { kind: 'altar', cellIdx: targetIdx };
      run.log.unshift('🔮 踏入微光流转的【绯雪秘境祭坛】，空气中回荡着诱人的低语……');
      saveSnowgateData();
      render();
      return;
    } else if (cell.type === 'spring') {
      cell.cleared = true;
      run.team.forEach(m => {
        if (!m.out) {
          m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.42));
          m.pleasure = Math.max(0, m.pleasure - 36);
          m.cloth = Math.min(100, m.cloth + 38);
          m.bound = false;
        }
      });
      run.erosion = Math.max(0, run.erosion - 12);
      run.log.unshift('♨️ 发现【双子雪泉分流】，全队饮下圣水恢复体力与衣着、平复快感，深渊侵蚀度 -12%！');
    } else if (cell.type === 'trap') {
      cell.cleared = true;
      const m = run.team[run.activeIdx];
      if (m && !m.out) {
        const clothDmg = Math.max(8, Math.round(18 * (1 - m.clothRes / 100)));
        const pGain = Math.max(8, Math.round(20 * (1 - m.pleasureRes / 100)));
        m.cloth = Math.max(0, m.cloth - clothDmg);
        m.pleasure = Math.min(99, m.pleasure + pGain);
        run.log.unshift(`⚠️ 触发【绯雾碎衣陷阱】！${m.name}战衣受损 -${clothDmg}%、快感骤升 +${pGain}！`);
      }
    } else if (cell.type === 'enemy' || cell.type === 'elite') {
      startBattle(cell.type === 'elite', targetIdx);
      return;
    } else {
      cell.cleared = true;
      run.log.unshift('❄️ 穿过寂静雪廊，四周风雪渐急。');
    }
  }

  saveSnowgateData();
  render();
}

function resolveEventChoice(choice) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || !run.eventModal) return;
  const ev = run.eventModal;
  const cell = run.map.cells[ev.cellIdx];
  const m = run.team[run.activeIdx];
  run.eventModal = null;

  if (ev.kind === 'vault') {
    if (choice === 'leave') {
      render();
      return;
    }
    if (choice === 'key') {
      if ((run.keys || 0) <= 0) { showSgToast('你还没有【朱红古钥】（击杀本层精英怪必掉）！'); return; }
      run.keys -= 1;
      cell.cleared = true;
      addLootToRun(run, rollLootItem(run.map.floor, run.erosion + 35, true));
      addLootToRun(run, rollGearDropForRun(run.map.floor));
      run.log.unshift('🗝️ 用【朱红古钥】无损开启秘境金库！爆出高阶宝物与实战装备/技能书！');
    } else if (choice === 'force') {
      cell.cleared = true;
      run.erosion = Math.min(100, run.erosion + 18);
      addLootToRun(run, rollLootItem(run.map.floor, run.erosion + 25, true));
      addLootToRun(run, rollGearDropForRun(run.map.floor));
      run.log.unshift('💥 强行震碎金库封印拿走全部秘宝！深渊侵蚀度暴涨 +18%，警报已引来守卫！');
      saveSnowgateData();
      startBattle(true, ev.cellIdx);
      return;
    }
  } else if (ev.kind === 'altar') {
    cell.cleared = true;
    if (choice === 'sacrifice_cloth') {
      if (m && !m.out) {
        m.cloth = Math.max(0, m.cloth - 28);
        m.pleasure = Math.min(96, m.pleasure + 22);
      }
      addLootToRun(run, rollLootItem(run.map.floor, run.erosion + 40, true));
      run.log.unshift(`🔮 ${m?.name || '主战女伴'}献出 28% 战斗装灵力供奉祭坛（快感+22），祭坛降下珍稀紫/金圣物！`);
    } else if (choice === 'gamble_mythic') {
      if (Math.random() < 0.52) {
        const reds = LOOT_POOL.filter(x => x.rarity === 'red_big' || x.rarity === 'red_small');
        const pick = reds[Math.floor(Math.random() * reds.length)];
        const theme = FLOOR_THEMES[Math.min(FLOOR_THEMES.length - 1, run.map.floor - 1)];
        const tv = Math.round(pick.baseToken * theme.lootMult);
        addLootToRun(run, {
          id: `red_${Date.now()}`, lootKind: 'treasure', iconKey: pick.iconKey || '', name: pick.name, rarity: pick.rarity,
          tokenVal: tv, yenVal: tv * 100, desc: pick.desc,
        });
        run.log.unshift(`🎰 赌命成功！！秘境祭坛震颤裂开，爆出${pick.rarity === 'red_big' ? '绝世大红' : '绯红小红'}「${pick.name}」！！`);
      } else {
        run.log.unshift('👹 赌命失手！祭坛唤醒了一只狂怒精英魔物扑面而来！');
        saveSnowgateData();
        startBattle(true, ev.cellIdx);
        return;
      }
    } else if (choice === 'bless_exp') {
      if ((sd.consumables.holy_water || 0) <= 0) {
        showSgToast('需要消耗 1 瓶【双子冰雪圣水】才可祈求灵泉灌顶！');
        cell.cleared = false;
        run.eventModal = ev;
        render();
        return;
      }
      sd.consumables.holy_water -= 1;
      const lvUps = grantBattleExp(run, 48 + run.map.floor * 15);
      run.ultGauge = 100;
      run.log.unshift(`💧 向祭坛倾倒冰雪圣水！全队获得巨额升级经验且【雪契奥义槽】立刻蓄满 100%！${lvUps.length ? ' ' + lvUps.join('/') : ''}`);
    } else {
      run.log.unshift('冷静绕开了充满诱惑的秘境祭坛。');
    }
  }
  saveSnowgateData();
  render();
}

// =========================================================================
// 宝可梦式「1 主战 + 2 替补」回合制性斗引擎（意图预告 + 弱点 + 合体奥义）
// =========================================================================

function rollEnemyIntent(enemy, hero) {
  if (enemy.charging) {
    return { type: 'burst', label: '💥 释放极欲必杀（极高碎衣+快感，速打断或换人！）', danger: true };
  }
  const r = Math.random();
  if (enemy.elite && r < 0.24) {
    return { type: 'charge', label: '⚡ 极欲蓄力中（下回合释放必杀，快用震慑/奥义打断！）', danger: true };
  }
  if (enemy.canBind && !hero?.bound && r < 0.46) {
    return { type: 'bind', label: '🕸️ 准备缠绕拘束（附带破衣与快感）', danger: true };
  }
  if (r < 0.76) {
    return { type: 'strip', label: '✂️ 锁定战衣破绽（高额碎衣 + 挑逗快感）', danger: false };
  }
  return { type: 'strike', label: `⚔️ 正面强袭（预计造成约 ${enemy.atk} 体力伤害）`, danger: false };
}

function startBattle(isElite, cellIdx) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const floor = run.map.floor;
  const pool = sd.pureLoveGuard ? ENEMY_TEMPLATES_PURE : ENEMY_TEMPLATES_HARDCORE;
  const filtered = isElite ? pool.filter(e => e.elite) : pool.filter(e => !e.elite);
  const tpl = (filtered.length ? filtered : pool)[Math.floor(Math.random() * (filtered.length || pool.length))];

  // 深渊侵蚀度影响敌方狂暴倍率
  const erosionMult = run.erosion >= 85 ? 1.38 : run.erosion >= 60 ? 1.18 : 1.0;
  const scale = (1 + (floor - 1) * 0.34) * erosionMult;

  // 修复 Bug：每场新战斗开始，重置全队技能冷却 CD
  run.team.forEach(m => {
    m.bound = false;
    m.stunned = false;
    m.shield = 0;
    m.frostShieldUsed = false;
    m.skills.forEach(s => { s.curCd = 0; });
  });

  const enemy = {
    img: tpl.img || 'snow_wisp',
    name: (run.erosion >= 85 ? '狂暴·' : floor >= 3 && isElite ? '深渊·' : '') + tpl.name,
    tag: tpl.tag,
    weakness: tpl.weakness || (Math.random() < 0.5 ? 'hp' : 'pleasure'),
    desc: tpl.desc,
    maxHp: Math.round(tpl.hp * scale),
    hp: Math.round(tpl.hp * scale),
    maxPleasure: Math.round(tpl.maxPleasure * scale),
    pleasure: 0,
    atk: Math.round(tpl.atk * scale),
    pleasureAtk: Math.round(tpl.pleasureAtk * scale),
    clothAtk: Math.round(tpl.clothAtk * (1 + (floor - 1) * 0.16) * (erosionMult > 1 ? 1.12 : 1)),
    canBind: Boolean(tpl.canBind),
    arousedTurns: 0,
    stunned: false,
    charging: false,
    intent: null,
  };
  enemy.intent = rollEnemyIntent(enemy, run.team[run.activeIdx]);

  run.battle = {
    cellIdx,
    isElite,
    turn: 1,
    overdriveTurns: 0,
    fxSeq: 0,
    lastFx: null,
    heroHitSeq: 0,
    enemy,
    logs: [`⚔️ 遭遇${isElite ? '强敌 ' : ''}【${enemy.name}】（弱点：${enemy.weakness === 'pleasure' ? '性斗反榨 ×1.35' : '正攻退治 ×1.35'}）！`],
  };
  sgUi.battleSubMenu = '';
  saveSnowgateData();
  render();
}

function setBattleFx(b, text, cls, hitHero = false) {
  b.fxSeq = (b.fxSeq || 0) + 1;
  b.lastFx = { text, cls, seq: b.fxSeq };
  if (hitHero) b.heroHitSeq = b.fxSeq;
}

function grantBattleExp(run, baseExp) {
  run.expEarned += baseExp;
  const lvUps = [];
  run.team.forEach(m => {
    const r = ensureRosterEntry(m.name);
    r.exp += baseExp;
    while (r.exp >= getExpNeedForLevel(r.lv)) {
      r.exp -= getExpNeedForLevel(r.lv);
      r.lv += 1;
      const newSt = computeMemberStats(m.name);
      m.lv = r.lv;
      m.maxHp = newSt.maxHp;
      m.hp = Math.min(m.maxHp, m.hp + 20);
      m.atk = newSt.atk;
      m.pleasureAtk = newSt.pleasureAtk;
      lvUps.push(`${m.name} 升至 Lv.${r.lv}！`);
    }
  });
  return lvUps;
}

function finishBattleVictory(winType) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const b = run.battle;
  const floor = run.map.floor;
  run.map.cells[b.cellIdx].cleared = true;
  run.kills += 1;
  if (winType === 'pleasure') {
    run.sexWins += 1;
    sd.stats.sexWins = (Number(sd.stats.sexWins) || 0) + 1;
  }

  const baseExp = Math.round((b.isElite ? 48 : 25) * (1 + (floor - 1) * 0.35) * (winType === 'pleasure' ? 1.25 : 1));
  const lvUps = grantBattleExp(run, baseExp);

  // 精英怪必掉 1 把【朱红古钥】用于开启本层金库！
  if (b.isElite) {
    run.keys = (run.keys || 0) + 1;
    run.log.unshift('🗝️ 击溃精英魔物，拾获 1 把【朱红古钥】（可无损开启本层秘境金库）！');
  }

  const dropCount = b.isElite ? 2 : 1;
  for (let i = 0; i < dropCount; i++) {
    addLootToRun(run, rollLootItem(floor, run.erosion, winType === 'pleasure' || b.isElite));
  }
  // 精英或反榨大胜概率爆实战装备/技能书进局内行囊/安全箱（带出归己！）
  if ((b.isElite && Math.random() < 0.65) || (winType === 'pleasure' && Math.random() < 0.28)) {
    addLootToRun(run, rollGearDropForRun(floor));
  }

  run.team.forEach(m => {
    m.bound = false;
    m.stunned = false;
    m.shield = 0;
    m.frostShieldUsed = false;
    m.skills.forEach(s => { s.curCd = 0; });
  });

  const winMsg = winType === 'pleasure'
    ? `💖 性斗反榨大胜！将【${b.enemy.name}】彻底榨干击溃，全队 +${baseExp} 经验、战利品爆率 UP！`
    : `⚔️ 正攻退治成功！击溃【${b.enemy.name}】，全队 +${baseExp} 经验！`;
  run.log.unshift(winMsg);
  if (lvUps.length) run.log.unshift(`🌟 等级提升：${lvUps.join(' / ')}`);

  run.battle = null;
  sgUi.battleSubMenu = '';
  saveSnowgateData();
  showSgToast(winType === 'pleasure' ? '💖 反榨大胜！战利品爆率 UP！' : '⚔️ 退治胜利！');
}

function finishRunSettlement(outcome) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run) return;
  const isExtract = outcome === 'extract';
  if (isExtract) {
    sd.stats.extracts = (Number(sd.stats.extracts) || 0) + 1;
    if (run.map.floor >= sd.maxClearedFloor && sd.maxClearedFloor < 4) {
      sd.maxClearedFloor = Math.min(4, run.map.floor + 1);
    }
  }

  const securedAll = isExtract ? [...run.safeBox, ...run.bag] : [...run.safeBox];
  const lostCount = isExtract ? 0 : run.bag.length;

  const securedTreasures = [];
  const securedGears = [];
  securedAll.forEach(item => {
    if (item.lootKind === 'gear') {
      sd.ownedEquips.push(item);
      securedGears.push(item);
    } else if (item.lootKind === 'skill_book') {
      sd.ownedSkills.push(item);
      securedGears.push(item);
    } else {
      sd.stash.push(item);
      securedTreasures.push(item);
      if (isBigRedRarity(item.rarity) && !sd.stats.mythicNames.includes(item.name)) {
        sd.stats.mythicNames.push(item.name);
      }
    }
  });

  const totalTokens = securedTreasures.reduce((s, x) => s + (Number(x.tokenVal) || 0), 0);
  const totalYen = totalTokens * 100;

  sd.lastResult = {
    outcome,
    pureLoveGuard: sd.pureLoveGuard,
    floor: run.map.floor,
    themeName: run.map.themeName,
    kills: run.kills,
    sexWins: run.sexWins,
    expEarned: run.expEarned,
    securedLoot: securedTreasures,
    securedIds: securedTreasures.map(x => x.id),
    securedGears,
    lostCount,
    totalTokens,
    totalYen,
    settledCurrency: false,
    teamSnap: run.team.map(m => ({
      name: m.name, lv: m.lv, hp: m.hp, maxHp: m.maxHp,
      cloth: m.cloth, pleasure: m.pleasure, out: m.out,
      visual: getCharVisualState(m), outfit: m.outfit,
    })),
  };

  sd.activeRun = null;
  sgUi.battleSubMenu = '';
  saveSnowgateData();
  render();
}

function tickCooldownsAndBench(run) {
  run.team.forEach((m, idx) => {
    m.skills.forEach(s => { if (s.curCd > 0) s.curCd -= 1; });
    if (idx === run.activeIdx && !m.out) {
      // 霜雪清心套装被动（回合末减快感 / 4件补衣）
      const frostCnt = m.setCounts?.frost || 0;
      if (frostCnt >= 2) m.pleasure = Math.max(0, m.pleasure - 5);
      if (frostCnt >= 4) m.cloth = Math.min(100, m.cloth + 6);
      // 情趣特殊道具每回合微幅共鸣升温
      if (m.toySelfPl > 0) m.pleasure = Math.min(98, m.pleasure + m.toySelfPl);
    } else if (idx !== run.activeIdx && !m.out) {
      m.pleasure = Math.max(0, m.pleasure - 14);
      m.hp = Math.min(m.maxHp, m.hp + 9);
      m.bound = false;
    }
  });
  if (run.battle && run.battle.overdriveTurns > 0) run.battle.overdriveTurns -= 1;
}

function checkActiveMemberDefeatOrSwitch(run, logs) {
  const sd = ensureSnowgateData();
  const m = run.team[run.activeIdx];
  if (!m) return false;
  if (m.hp <= 0) {
    m.hp = 0;
    m.out = true;
    m.cloth = 0;
    logs.unshift(sd.pureLoveGuard
      ? `💫 ${m.name}体力透支衣衫尽破，雪织与雪铃立刻挥洒圣水光幕将她护回后方安全区！`
      : `💔 ${m.name}战衣碎裂彻底力竭失神，浑身绯红颤抖着被拖出前线！`);
  }
  if (!m.out) return false;

  const nextIdx = run.team.findIndex(x => !x.out);
  if (nextIdx >= 0) {
    run.activeIdx = nextIdx;
    logs.unshift(`🔄 ${run.team[nextIdx].name}立刻挺身顶上主战位！`);
    return false;
  }
  finishRunSettlement('defeated');
  return true;
}

function runEnemyTurn() {
  const run = ensureSnowgateData().activeRun;
  const b = run.battle;
  if (!b) return;
  const e = b.enemy;
  const m = run.team[run.activeIdx];
  if (!m || m.out) return;

  if (e.arousedTurns > 0) e.arousedTurns -= 1;
  if (e.stunned) {
    e.stunned = false;
    e.charging = false;
    b.logs.unshift(`⚡ 【${e.name}】处于震慑僵直中，本回合行动与蓄力被彻底打断！`);
    e.intent = rollEnemyIntent(e, m);
    b.turn += 1;
    return;
  }

  const clothMult = m.cloth <= 0 ? 1.65 : m.cloth < 45 ? 1.32 : 1.0;
  const prevVis = getCharVisualState(m);
  const act = e.intent?.type || 'strip';
  run.ultGauge = Math.min(100, (run.ultGauge || 0) + 16);

  if (act === 'charge') {
    e.charging = true;
    b.logs.unshift(`⚡ 【${e.name}】凝聚深渊绯雾开始蓄力！下回合将释放极欲必杀（快用震慑、合体奥义打断或护盾/换人）！`);
    setBattleFx(b, '⚡ 敌方极欲蓄力！', 'warn', false);
  } else if (act === 'burst') {
    e.charging = false;
    const rawHp = Math.round(e.atk * 1.35);
    const abs = Math.min(m.shield, rawHp);
    m.shield -= abs;
    const realHp = Math.max(5, rawHp - abs);
    const cDmg = Math.max(10, Math.round(e.clothAtk * 1.45 * (1 - m.clothRes / 100)));
    const pDmg = Math.max(14, Math.round(e.pleasureAtk * 1.45 * clothMult * (1 - m.pleasureRes / 100)));
    m.hp = Math.max(0, m.hp - realHp);
    m.cloth = Math.max(0, m.cloth - cDmg);
    m.pleasure = Math.min(100, m.pleasure + pDmg);
    b.logs.unshift(`💥 【${e.name}】释放极欲必杀！${m.name}体力 -${realHp}、衣着 -${cDmg}%、快感暴涨 +${pDmg}！`);
    setBattleFx(b, `💥 必杀重创！衣着-${cDmg}% 快感+${pDmg}`, 'warn', true);
  } else if (act === 'bind') {
    m.bound = true;
    const cDmg = Math.max(6, Math.round(e.clothAtk * (1 - m.clothRes / 100)));
    const pDmg = Math.max(8, Math.round(e.pleasureAtk * 0.9 * clothMult * (1 - m.pleasureRes / 100)));
    m.cloth = Math.max(0, m.cloth - cDmg);
    m.pleasure = Math.min(100, m.pleasure + pDmg);
    b.logs.unshift(`🕸️ 【${e.name}】缠绕拘束住${m.name}！衣着 -${cDmg}%、快感 +${pDmg}！`);
    setBattleFx(b, `🕸️ 被拘束！快感+${pDmg}`, 'warn', true);
  } else if (act === 'strip') {
    const cDmg = Math.max(6, Math.round(e.clothAtk * (0.95 + Math.random() * 0.2) * (1 - m.clothRes / 100)));
    const pDmg = Math.max(9, Math.round(e.pleasureAtk * (0.95 + Math.random() * 0.2) * clothMult * (1 - m.pleasureRes / 100)));
    const hpDmg = Math.max(4, Math.round(e.atk * 0.45));
    const abs = Math.min(m.shield, hpDmg);
    m.shield -= abs;
    m.hp = Math.max(0, m.hp - (hpDmg - abs));
    m.cloth = Math.max(0, m.cloth - cDmg);
    m.pleasure = Math.min(100, m.pleasure + pDmg);
    b.logs.unshift(`✂️ 【${e.name}】撕扯${m.name}战衣并反复挑逗！衣着 -${cDmg}%、快感 +${pDmg}、体力 -${hpDmg - abs}`);
    setBattleFx(b, `✂️ 战衣-${cDmg}% · 快感+${pDmg}`, 'warn', true);
  } else {
    const rawHp = Math.round(e.atk * (0.95 + Math.random() * 0.22));
    const abs = Math.min(m.shield, rawHp);
    m.shield -= abs;
    const realHp = Math.max(3, rawHp - abs);
    const cDmg = Math.max(4, Math.round(e.clothAtk * 0.65 * (1 - m.clothRes / 100)));
    m.hp = Math.max(0, m.hp - realHp);
    m.cloth = Math.max(0, m.cloth - cDmg);
    b.logs.unshift(`💢 【${e.name}】正面强袭！${m.name}体力 -${realHp}、衣着 -${cDmg}%`);
    setBattleFx(b, `💢 受击 -${realHp} HP`, 'warn', true);
  }

  const nextVis = getCharVisualState(m);
  if (prevVis === 'normal' && nextVis === 'damaged') {
    b.logs.unshift(`🔥 ${m.name}战斗装大片撕裂进入【战损破衣】态，受到快感伤害提升！`);
  } else if (prevVis !== 'defeated' && nextVis === 'defeated' && m.hp > 0) {
    b.logs.unshift(`😳 ${m.name}战斗装彻底爆裂化为全裸！浑身绯红极度敏感，急需补衣或换人！`);
  }

  if (m.pleasure >= 100 && m.hp > 0) {
    if ((m.setCounts?.frost || 0) >= 4 && !m.frostShieldUsed) {
      m.frostShieldUsed = true;
      m.pleasure = 55;
      m.shield += 20;
      b.logs.unshift(`❄️ 【霜雪清心 4件套触发！】${m.name}在失神边缘绽放纯白雪盾，快感稳回 55% 并免除僵直！`);
      setBattleFx(b, `❄️ 清心雪盾护体！`, 'heal', false);
    } else {
      m.pleasure = 42;
      m.cloth = Math.max(0, m.cloth - 25);
      m.hp = Math.max(0, m.hp - Math.round(m.maxHp * 0.2));
      m.stunned = true;
      b.logs.unshift(`💥 ${m.name}快感槽满溢当场失神喘息！下回合僵直，建议立刻换人或催眠镇静！`);
      setBattleFx(b, `💥 高潮失神！下回合僵直`, 'pleasure', true);
    }
  }

  if (checkActiveMemberDefeatOrSwitch(run, b.logs)) return;
  e.intent = rollEnemyIntent(e, run.team[run.activeIdx]);
  b.turn += 1;
}

function useBattleSkill(skillIdx) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.battle) return;
  const b = run.battle;
  const m = run.team[run.activeIdx];
  const e = b.enemy;
  const sk = m.skills[skillIdx];
  if (!sk) return;

  if (m.stunned) {
    m.stunned = false;
    b.logs.unshift(`😵 ${m.name}刚从失神余韵中勉强喘过气，错过了本次出手机会！`);
    tickCooldownsAndBench(run);
    runEnemyTurn();
    saveSnowgateData();
    render();
    return;
  }
  if (sk.curCd > 0) {
    showSgToast(`「${sk.name}」还需冷却 ${sk.curCd} 回合！`);
    return;
  }
  if (m.bound && sk.effect !== 'unbind' && sk.effect !== 'dmg_pleasure' && sk.effect !== 'arouse_enemy' && sk.effect !== 'calm') {
    showSgToast('处于【拘束】状态！请用挣脱技、反榨技、换人或清心香囊化解！');
    return;
  }

  tickCooldownsAndBench(run);
  sk.curCd = Number(sk.cd) || 0;
  const slayer4Ult = (m.setCounts?.slayer || 0) >= 4 && (sk.effect === 'dmg_hp' || sk.effect === 'dmg_pleasure' || sk.effect === 'stun_enemy' || sk.effect === 'unbind') ? 10 : 0;
  run.ultGauge = Math.min(100, (run.ultGauge || 0) + 22 + (Number(m.ultBonus) || 0) + slayer4Ult);

  const overMult = b.overdriveTurns > 0 ? 1.45 : 1.0;
  const slayerWeakBonus = (m.setCounts?.slayer || 0) >= 2 ? 0.15 : 0;
  const hpWeakMult = e.weakness === 'hp' ? (1.35 + slayerWeakBonus) : 1.0;
  const plWeakMult = e.weakness === 'pleasure' ? (1.35 + slayerWeakBonus) : 1.0;
  const crimson4Mult = (m.setCounts?.crimson || 0) >= 4 && (m.cloth < 50 || m.pleasure >= 60) ? 1.35 : 1.0;

  if (sk.effect === 'dmg_hp') {
    const dmg = Math.round((sk.power + m.atk) * hpWeakMult * (0.94 + Math.random() * 0.14));
    e.hp = Math.max(0, e.hp - dmg);
    b.logs.unshift(`⚔️ ${m.name}施展「${sk.name}」，造成 ${dmg} 点退治伤害${hpWeakMult > 1 ? '（弱点克制！）' : ''}！`);
    setBattleFx(b, `⚔️ -${dmg}${hpWeakMult > 1 ? ' 弱点!' : ''}`, 'hp');
  } else if (sk.effect === 'dmg_pleasure') {
    const arouseMult = e.arousedTurns > 0 ? 1.4 : 1.0;
    const dmg = Math.round((sk.power + m.pleasureAtk) * arouseMult * plWeakMult * overMult * crimson4Mult * (0.94 + Math.random() * 0.14));
    e.pleasure = Math.min(e.maxPleasure, e.pleasure + dmg);
    const sp = Math.max(0, Math.round((Number(sk.selfPleasure) || 8) * (1 - m.pleasureRes / 100)));
    m.pleasure = Math.min(99, m.pleasure + sp);
    b.logs.unshift(`💖 ${m.name}使出「${sk.name}」，敌方欲念 +${dmg}${crimson4Mult > 1 ? '（绯夜战损增幅！）' : (plWeakMult > 1 || arouseMult > 1 ? '（克制暴击！）' : '')}（自身快感+${sp}）！`);
    setBattleFx(b, `💖 +${dmg} 欲念${crimson4Mult > 1 ? ' 绯夜!' : plWeakMult > 1 ? ' 弱点!' : ''}`, 'pleasure');
  } else if (sk.effect === 'arouse_enemy') {
    const dmg = Math.round((sk.power + m.pleasureAtk * 0.8) * plWeakMult * overMult * crimson4Mult);
    e.pleasure = Math.min(e.maxPleasure, e.pleasure + dmg);
    e.arousedTurns = 2;
    const sp = Math.max(0, Math.round((Number(sk.selfPleasure) || 6) * (1 - m.pleasureRes / 100)));
    m.pleasure = Math.min(99, m.pleasure + sp);
    b.logs.unshift(`🌸 ${m.name}施展「${sk.name}」，敌方陷入【发情易伤】2回合，欲念 +${dmg}！`);
    setBattleFx(b, `🌸 发情易伤 +${dmg}`, 'pleasure');
  } else if (sk.effect === 'heal_hp') {
    const heal = Math.round(sk.power);
    const calm = Number(sk.calm) || 18;
    m.hp = Math.min(m.maxHp, m.hp + heal);
    m.pleasure = Math.max(0, m.pleasure - calm);
    b.logs.unshift(`💚 ${m.name}施展「${sk.name}」，恢复 ${heal} 体力、安抚 ${calm} 快感！`);
    setBattleFx(b, `💚 +${heal} HP / -${calm} 快感`, 'heal');
  } else if (sk.effect === 'calm') {
    const calm = Math.round(sk.power);
    const rep = Number(sk.repair) || 20;
    m.pleasure = Math.max(0, m.pleasure - calm);
    m.cloth = Math.min(100, m.cloth + rep);
    b.logs.unshift(`❄️ ${m.name}运转「${sk.name}」，快感 -${calm}、衣着 +${rep}%！`);
    setBattleFx(b, `❄️ 快感-${calm} / 衣着+${rep}%`, 'heal');
  } else if (sk.effect === 'repair_cloth') {
    const rep = Math.round(sk.power);
    const sh = Number(sk.shield) || 18;
    m.cloth = Math.min(100, m.cloth + rep);
    m.shield += sh;
    if (sk.calm) m.pleasure = Math.max(0, m.pleasure - sk.calm);
    b.logs.unshift(`🧵 ${m.name}施展「${sk.name}」，衣着 +${rep}%、护盾 +${sh}！`);
    setBattleFx(b, `🛡️ 护盾+${sh} / 衣着+${rep}%`, 'heal');
  } else if (sk.effect === 'shield') {
    const sh = Math.round(sk.power);
    const rep = Number(sk.repair) || 18;
    m.shield += sh;
    m.cloth = Math.min(100, m.cloth + rep);
    b.logs.unshift(`🛡️ ${m.name}张开「${sk.name}」，获得 ${sh} 护盾、衣着 +${rep}%！`);
    setBattleFx(b, `🛡️ 护盾 +${sh}`, 'heal');
  } else if (sk.effect === 'stun_enemy') {
    const dmg = Math.round((sk.power + m.atk * 0.6) * hpWeakMult);
    e.hp = Math.max(0, e.hp - dmg);
    e.stunned = true;
    e.charging = false;
    b.logs.unshift(`⚡ ${m.name}发动「${sk.name}」，造成 ${dmg} 伤害并彻底打断震慑【${e.name}】！`);
    setBattleFx(b, `⚡ 震慑打断 -${dmg}`, 'hp');
  } else if (sk.effect === 'unbind') {
    const agileMult = (m.setCounts?.agile || 0) >= 2 && m.bound ? 1.5 : 1.0;
    const dmg = Math.round((sk.power + m.atk * 0.7) * hpWeakMult * agileMult);
    m.bound = false;
    e.hp = Math.max(0, e.hp - dmg);
    b.logs.unshift(`💨 ${m.name}发动「${sk.name}」挣脱拘束，反击造成 ${dmg} 点伤害${agileMult > 1 ? '（灵动套+50%）' : ''}！`);
    setBattleFx(b, `💨 挣脱反击 -${dmg}`, 'hp');
  }

  if (e.hp <= 0) { finishBattleVictory('hp'); return; }
  if (e.pleasure >= e.maxPleasure) { finishBattleVictory('pleasure'); return; }

  runEnemyTurn();
  saveSnowgateData();
  render();
}

function useTeamUltimate(mode) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.battle) return;
  if ((run.ultGauge || 0) < 100) { showSgToast('雪契奥义槽尚未蓄满 100%！'); return; }
  const b = run.battle;
  const e = b.enemy;
  const alive = run.team.filter(x => !x.out);
  const names = alive.map(x => x.name).join(' × ');
  run.ultGauge = 0;

  if (mode === 'hp') {
    const totalAtk = alive.reduce((s, x) => s + x.atk, 0);
    const dmg = Math.round((68 + totalAtk * 1.45) * (e.weakness === 'hp' ? 1.3 : 1));
    e.hp = Math.max(0, e.hp - dmg);
    e.charging = false;
    e.stunned = true;
    alive.forEach(x => { x.cloth = Math.min(100, x.cloth + 18); });
    b.logs.unshift(`❄️【雪契合体奥义 · 雪华齐斩】${names}联手出击！造成 ${dmg} 点毁灭退治伤害、震慑破蓄力，全队战衣 +18%！`);
    setBattleFx(b, `❄️ 合体奥义 -${dmg}！`, 'hp');
  } else {
    const totalPl = alive.reduce((s, x) => s + x.pleasureAtk, 0);
    const dmg = Math.round((78 + totalPl * 1.6) * (e.weakness === 'pleasure' ? 1.3 : 1));
    e.pleasure = Math.min(e.maxPleasure, e.pleasure + dmg);
    e.arousedTurns = 2;
    b.logs.unshift(`💖【雪契合体奥义 · 绯夜合榨】${names}协同撩拨反榨！轰出 ${dmg} 点巨额欲念伤害并强制挂【发情易伤】！`);
    setBattleFx(b, `💖 合体反榨 +${dmg}！`, 'pleasure');
  }

  if (e.hp <= 0) { finishBattleVictory('hp'); return; }
  if (e.pleasure >= e.maxPleasure) { finishBattleVictory('pleasure'); return; }
  saveSnowgateData();
  render();
}

function switchActiveMember(targetIdx) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.battle) return;
  const target = run.team[targetIdx];
  if (!target || target.out || targetIdx === run.activeIdx) return;
  const prev = run.team[run.activeIdx];
  prev.bound = false;
  prev.stunned = false;
  run.activeIdx = targetIdx;
  run.ultGauge = Math.min(100, (run.ultGauge || 0) + 15);
  let agileNote = '';
  if ((target.setCounts?.agile || 0) >= 4) {
    target.bound = false;
    target.shield += 25;
    agileNote = '【灵动4件套：护盾+25！】';
  }
  sgUi.battleSubMenu = '';
  run.battle.logs.unshift(`🔄 战术换人！${prev.name}退回后排喘息平复，${target.name}挺身接管主战位（奥义+15%）${agileNote}！`);
  tickCooldownsAndBench(run);
  runEnemyTurn();
  saveSnowgateData();
  render();
}

function useHypnoCommand(cmd) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.battle) return;
  const b = run.battle;
  const m = run.team[run.activeIdx];
  if ((run.cmdCharges[cmd] || 0) <= 0) { showSgToast('本局该指挥技次数已用尽！'); return; }
  run.cmdCharges[cmd] -= 1;
  sgUi.battleSubMenu = '';

  if (cmd === 'calm') {
    m.pleasure = Math.max(0, m.pleasure - 44);
    m.stunned = false;
    b.logs.unshift(`📱 主角动用小手机【精神镇静暗示】！${m.name}瞬间清醒，快感骤降 -44！`);
    setBattleFx(b, `📱 镇静暗示 快感-44`, 'heal');
  } else if (cmd === 'overdrive') {
    b.overdriveTurns = 2;
    m.pleasure = Math.min(95, m.pleasure + 10);
    b.logs.unshift(`📱 主角下达【敏感超频指令】！未来 2 回合全队性斗反榨伤害暴涨 +45%！`);
    setBattleFx(b, `🔥 反榨超频 +45%`, 'pleasure');
  } else if (cmd === 'smoke') {
    run.battle = null;
    run.log.unshift('💨 主角释放【雪雾脱战烟幕】，带着女伴安全脱离了遭遇战！');
    saveSnowgateData();
    showSgToast('💨 已安全脱战！');
    return;
  }
  saveSnowgateData();
  render();
}

function useBattleItem(itemId) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || !run.battle) return;
  if ((sd.consumables[itemId] || 0) <= 0) {
    showSgToast('该补给库存不足，回神社商店找雪织买一点吧！');
    return;
  }
  sd.consumables[itemId] -= 1;
  const m = run.team[run.activeIdx];
  sgUi.battleSubMenu = '';

  if (itemId === 'holy_water') {
    m.hp = Math.min(m.maxHp, m.hp + 55);
    m.pleasure = Math.max(0, m.pleasure - 35);
    run.battle.logs.unshift(`💧 给${m.name}饮下【双子冰雪圣水】，体力 +55、快感 -35！`);
    setBattleFx(run.battle, `💧 圣水回稳`, 'heal');
  } else if (itemId === 'repair_silk') {
    m.cloth = Math.min(100, m.cloth + 55);
    run.battle.logs.unshift(`🧵 用【灵织补衣雪纱】包裹${m.name}，战斗装完整度 +55%！`);
    setBattleFx(run.battle, `🧵 衣着 +55%`, 'heal');
  } else if (itemId === 'calm_incense') {
    run.team.forEach(x => { x.bound = false; x.pleasure = Math.max(0, x.pleasure - 25); });
    run.battle.logs.unshift('🎐 点燃【清心凝霜香囊】，全队解除拘束且快感 -25！');
    setBattleFx(run.battle, `🎐 全队解除拘束`, 'heal');
  }
  saveSnowgateData();
  render();
}

// =========================================================================
// 精准结算卖货（支持：只卖本局 / 单件卖 / 仓库全卖） & 写入酒馆正文
// =========================================================================

async function settleItemsByIds(ids, currency) {
  const sd = ensureSnowgateData();
  const idSet = ids ? new Set(ids) : null;
  const toSell = idSet ? sd.stash.filter(x => idSet.has(x.id)) : [...sd.stash];
  if (!toSell.length) {
    showSgToast('没有可结算的秘境战利品。');
    return;
  }
  const sumTokens = toSell.reduce((s, x) => s + (Number(x.tokenVal) || 0), 0);
  const sumYen = sumTokens * 100;
  await mutateMvuPlayer(p => {
    if (currency === 'yen') p.金钱 = Math.max(0, (Number(p.金钱) || 0) + sumYen);
    else p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) + sumTokens);
  });
  const soldSet = new Set(toSell.map(x => x.id));
  sd.stash = sd.stash.filter(x => !soldSet.has(x.id));
  if (sd.lastResult && ids) sd.lastResult.settledCurrency = currency;
  saveSnowgateData();
  showSgToast(
    currency === 'yen'
      ? `💴 雪铃已折现 ${toSell.length} 件秘宝：+¥${sumYen.toLocaleString()} 日元！`
      : `✦ 雪铃已兑换 ${toSell.length} 件秘宝：+✦${sumTokens.toLocaleString()} 系统代币！`
  );
}

function writeResultToTavernStory() {
  const sd = ensureSnowgateData();
  const res = sd.lastResult;
  if (!res) return;

  const teamDesc = res.teamSnap.map(t => {
    const stTxt = t.visual === 'defeated'
      ? '战斗装彻底破损、浑身泛红发软喘息'
      : t.visual === 'damaged'
        ? `战斗装半破战损（耐久${t.cloth}%）、脸颊潮红微喘`
        : `战斗装基本完好（耐久${t.cloth}%）`;
    return `${t.name}（Lv.${t.lv}，穿着「${t.outfit}」，状态：${stTxt}）`;
  }).join('、');

  const allLootNames = [...res.securedLoot, ...(res.securedGears || [])].map(x => x.name);
  const lootText = allLootNames.length
    ? `带出战利品：${allLootNames.slice(0, 5).join('、')}${allLootNames.length > 5 ? `等共${allLootNames.length}件` : ''}`
    : '本趟未能带出额外宝物';

  const storyPrompt = res.outcome === 'extract'
    ? `我带着${teamDesc}从神社禁门后的【雪扉秘境 · 第${res.floor}层 ${res.themeName}】成功撤离回到本殿内室（本趟击溃${res.kills}名异境魔物，其中性斗反榨制胜${res.sexWins}次；${lootText}）。踏出漆黑古门时，女伴们身上的异境战斗装尚未完全褪去，雪织与雪铃立刻迎上来递上温热毛巾与冰雪圣水，接过秘宝惊叹连连——请接续描写我们撤出禁门后在神社内殿的亲密休整与互动。`
    : `我在【雪扉秘境 · 第${res.floor}层 ${res.themeName}】带队探险时不慎翻车（${teamDesc}）。${res.pureLoveGuard ? '紧要关头，守在门外的雪织与雪铃急忙泼洒纯洁圣水展开传送光阵，将浑身潮热发软、衣衫破损的女伴们瞬间安全拉回了神社内殿（纯爱保护未遭越界侵犯，安全箱保底带回部分珍品）' : '在极度羞耻的快感冲击与拘束后，被双子神女的圣水传送阵强行拉回神社内殿'}。请接续描写回到神社内殿后，我与雪织、雪铃一起安抚浑身敏感微颤的女伴们的温存善后剧情。`;

  const ok = appendToTavernInput(storyPrompt);
  sd.lastResult = null;
  saveSnowgateData();
  if (ok) {
    state.isOpen = false;
    state.gamehallFullscreen = false;
    render();
  } else {
    showSgToast('未能定位酒馆输入框，请手动切回聊天界面重试。');
  }
}

// =========================================================================
// 渲染层：营地 / 商店 / 宝库 / 迷雾摸金 / 回合制性斗 / 结算
// =========================================================================

function renderCampView(sd) {
  const allNames = getAllCandidateCharNames();
  const conquered = allNames.filter(n => isCharConquered(n));
  const party = sd.partyIds.filter(n => conquered.includes(n)).slice(0, 3);
  if (party.length !== sd.partyIds.length) sd.partyIds = party;

  const slotsHtml = [0, 1, 2].map(i => {
    const name = party[i];
    if (!name) {
      return `<div class="sg-slot-card"><div style="font-size:18px;opacity:0.45;">＋</div><div style="font-size:9.5px;color:#94a3b8;">${i === 0 ? '主战位' : `替补位 ${i}`}</div></div>`;
    }
    const st = computeMemberStats(name);
    const spUrl = getBattleSpriteUrl(name, 'normal');
    const avaUrl = state.avatars?.[name] || DEFAULT_AVATARS[name] || '';
    return `
      <div class="sg-slot-card filled" data-sg-inspect="${esc(name)}" title="点击查看战衣立绘、穿戴装备与配置技能">
        <button type="button" class="sg-slot-rm" data-sg-rm-party="${esc(name)}">×</button>
        ${spUrl ? `<img class="sg-slot-sprite" src="${esc(spUrl)}" alt="${esc(name)}" />` : (avaUrl ? `<img class="sg-char-ava" src="${esc(avaUrl)}" alt="${esc(name)}" />` : `<div style="font-size:20px;font-weight:800;">${esc(name[0])}</div>`)}
        <div style="font-size:10.5px;font-weight:800;color:#f8fafc;">${esc(name)}</div>
        <div style="font-size:9px;color:#7dd3fc;">Lv.${st.lv} · ${i === 0 ? '主战' : '替补'}</div>
      </div>`;
  }).join('');

  const resumeHtml = sd.savedRun ? `
    <div class="sg-card highlight" style="margin-bottom:8px;">
      <div class="sg-card-head">
        <span class="sg-card-title">💾 第 ${sd.savedRun.map.floor} 层临时存档（${esc(sd.savedRun.map.themeName)}）</span>
        <span style="font-size:10px;color:#fde68a;">行囊 ${sd.savedRun.bag.length} · 安全箱 ${sd.savedRun.safeBox.length}</span>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="sg-btn ice full" data-sg-resume="1">▶ 继续上次摸金</button>
        <button type="button" class="sg-btn sm" data-sg-drop-save="1">清除</button>
      </div>
    </div>` : '';

  const floorBtns = FLOOR_THEMES.map(f => {
    const locked = f.floor > sd.maxClearedFloor;
    return `
      <button type="button" class="sg-btn ${f.floor === 1 ? 'primary' : 'ice'}" data-sg-start-floor="${f.floor}" ${locked || !party.length ? 'disabled' : ''} style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:7px 9px;">
        <span style="font-size:11px;font-weight:800;">${f.badge} 第${f.floor}层 · ${esc(f.name)}</span>
        <span style="font-size:9px;opacity:0.85;">${locked ? '🔒 需从上一层成功撤离解锁' : `推荐 ${f.recLv} · 爆率 ×${f.lootMult}`}</span>
      </button>`;
  }).join('');

  const rosterHtml = allNames.map(name => {
    const ok = isCharConquered(name);
    const inParty = party.includes(name);
    const rec = getCharRecord(name) || {};
    const aff = Number(rec.好感度) || 0;
    const hyp = Number(rec.催眠度) || 0;
    const st = computeMemberStats(name);
    const avaUrl = state.avatars?.[name] || DEFAULT_AVATARS[name] || '';
    return `
      <div class="sg-char-item ${inParty ? 'selected' : ''} ${!ok ? 'locked' : ''}" data-sg-toggle-party="${esc(name)}">
        ${avaUrl ? `<img class="sg-char-ava" src="${esc(avaUrl)}" alt="${esc(name)}" />` : `<div class="sg-char-ava" style="display:flex;align-items:center;justify-content:center;background:${esc(getCharColor(name))};font-weight:800;">${esc(name[0])}</div>`}
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:3px;">
            <span style="font-size:11px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(name)}</span>
            <span style="font-size:9.5px;color:#7dd3fc;">Lv.${st.lv}</span>
          </div>
          <div style="font-size:9px;color:#94a3b8;">${ok ? esc(st.title) : `需好感≥${name === '雪织' || name === '雪铃' ? 60 : 80}或催眠≥80`}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:2px;">
            <span style="font-size:8.8px;color:#cbd5e1;">好${aff} · 催${hyp}</span>
            ${ok ? `<button type="button" class="sg-btn sm" data-sg-inspect="${esc(name)}" style="padding:2px 6px;font-size:9px;">配装</button>` : ''}
          </div>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="sg-banner">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
        <div style="font-size:12.5px;font-weight:800;color:#f8fafc;">⛩️ 神社禁门营地 · 雪织 & 雪铃守门</div>
        <span style="font-size:9.5px;color:#fde68a;">安全箱 ${sd.safeBoxSlots}格 · 背包 ${sd.bagSlots}格</span>
      </div>
      <div style="font-size:10px;color:#cbd5e1;line-height:1.45;">
        最多携 <strong>3 位女伴</strong> 跨过漆黑古门：弱点换人 + 敌方意图预判 + 雪契合体奥义 + 杀精英拿古钥开金库摸传世红大金！
      </div>
    </div>

    <div class="sg-stats-strip">
      <div class="sg-stat-chip"><div style="font-size:12px;font-weight:900;color:#7dd3fc;">${sd.stats.extracts}/${sd.stats.runs}</div><div style="font-size:8.8px;color:#94a3b8;">撤离 / 出征</div></div>
      <div class="sg-stat-chip"><div style="font-size:12px;font-weight:900;color:#f472b6;">${sd.stats.sexWins}</div><div style="font-size:8.8px;color:#94a3b8;">性斗反榨胜</div></div>
      <div class="sg-stat-chip"><div style="font-size:12px;font-weight:900;color:#fda4af;">${sd.stats.mythicNames.length}/3</div><div style="font-size:8.8px;color:#94a3b8;">绝世大红录</div></div>
    </div>

    ${resumeHtml}

    <div class="sg-sec-label">⚔️ 出战小队（${party.length}/3 · 点卡片查看战斗装与技能）</div>
    <div class="sg-party-slots">${slotsHtml}</div>

    <div class="sg-sec-label">🚪 选择楼层（迷雾摸金 · 搜打撤）</div>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:10px;">
      ${floorBtns}
    </div>

    <div class="sg-sec-label">👥 可编队女伴名单（已解锁 ${conquered.length} 位）</div>
    <div class="sg-roster-grid">${rosterHtml}</div>`;
}

function renderShopView(sd, pf) {
  const shopUpCost = SHOP_UPGRADE_COSTS[sd.shopLevel];
  const safeUpCost = SAFEBOX_UPGRADE_COSTS[sd.safeBoxSlots];
  const bagStep = BAG_UPGRADE_STEPS.find(x => x.slots === sd.bagSlots);

  const facilitiesHtml = `
    <div class="sg-card highlight">
      <div class="sg-card-head">
        <span class="sg-card-title">🏯 营地设施升级（消耗 ✦ 系统代币）</span>
        <span style="font-size:10px;color:#fde68a;">余额 ✦${pf.tokens.toLocaleString()}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div>
            <div style="font-size:11px;font-weight:800;">神社商店等级：Lv.${sd.shopLevel} / 5</div>
            <div style="font-size:9.5px;color:#94a3b8;">提升紫/金装备与高阶性斗技能书刷新品质</div>
          </div>
          ${shopUpCost ? `<button type="button" class="sg-btn gold sm" data-sg-up="shop" ${pf.tokens < shopUpCost ? 'disabled' : ''}>升级 ✦${shopUpCost}</button>` : '<span class="sg-badge cyan">已满级</span>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div>
            <div style="font-size:11px;font-weight:800;">虚空安全箱：${sd.safeBoxSlots} / 6 格</div>
            <div style="font-size:9.5px;color:#94a3b8;">锁入大金或实战装备，团灭也 100% 保底带出</div>
          </div>
          ${safeUpCost ? `<button type="button" class="sg-btn gold sm" data-sg-up="safe" ${pf.tokens < safeUpCost ? 'disabled' : ''}>扩格 ✦${safeUpCost}</button>` : '<span class="sg-badge cyan">已满格</span>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div>
            <div style="font-size:11px;font-weight:800;">里界探索背包：${sd.bagSlots} / 24 格</div>
            <div style="font-size:9.5px;color:#94a3b8;">单趟能背出更多高价宝物</div>
          </div>
          ${bagStep ? `<button type="button" class="sg-btn gold sm" data-sg-up="bag" ${pf.tokens < bagStep.nextCost ? 'disabled' : ''}>扩至${bagStep.nextSlots}格 ✦${bagStep.nextCost}</button>` : '<span class="sg-badge cyan">已满格</span>'}
        </div>
      </div>
    </div>`;

  const consHtml = CONSUMABLE_CATALOG.map(c => `
    <div class="sg-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        ${renderItemIconHtml(c.iconKey, c.emoji || '💧')}
        <div style="min-width:0;">
          <div style="font-size:11px;font-weight:800;">${esc(c.name)} <span style="color:#7dd3fc;">(持有 ${sd.consumables[c.id] || 0})</span></div>
          <div style="font-size:9.5px;color:#94a3b8;">${esc(c.desc)}</div>
        </div>
      </div>
      <button type="button" class="sg-btn ice sm" data-sg-buy-cons="${esc(c.id)}" ${pf.tokens < c.price ? 'disabled' : ''}>✦${c.price}</button>
    </div>`).join('');

  const stockHtml = sd.shopStock.map(it => {
    const rm = RARITY_META[it.rarity] || RARITY_META.common;
    const slotMeta = EQUIP_SLOT_MAP[it.slot] || EQUIP_SLOTS[0];
    const setMeta = it.setId ? EQUIP_SETS[it.setId] : null;
    const icoKey = it.type === 'skill' ? resolveSkillIconKey(it) : resolveEquipIconKey(it);
    const fbEmoji = it.type === 'skill' ? '📜' : slotMeta.icon;
    const tag = it.type === 'skill' ? `技能书 · CD ${it.cd}` : `${slotMeta.label}${setMeta ? ` · ${setMeta.icon}${setMeta.name}` : ''}`;
    return `
      <div class="sg-card ${rm.cls}" style="border-width:1.5px;">
        <div style="display:flex;gap:8px;align-items:flex-start;">
          ${renderItemIconHtml(icoKey, fbEmoji)}
          <div style="flex:1;min-width:0;">
            <div class="sg-card-head" style="margin-bottom:3px;">
              <span class="sg-card-title">${esc(it.name)} ${it.aiGen ? '<span style="font-size:9px;color:#38bdf8;">[副API]</span>' : ''}</span>
              <span style="font-size:9.2px;font-weight:800;flex-shrink:0;">${rm.label} · ${tag}</span>
            </div>
            <div style="font-size:9.6px;color:#cbd5e1;margin-bottom:6px;line-height:1.4;">${esc(it.desc)}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:9.3px;color:#94a3b8;">
                ${it.type === 'skill'
                  ? `效果：${esc(it.effect)} · 威力 ${it.power}`
                  : [it.atk ? `正攻+${it.atk}` : '', it.pleasureAtk ? `反榨+${it.pleasureAtk}` : '', it.hp ? `体力+${it.hp}` : '', it.clothRes ? `护衣+${it.clothRes}%` : '', it.pleasureRes ? `抗快感+${it.pleasureRes}%` : '', it.ultBonus ? `奥义+${it.ultBonus}%` : '', it.toySelfPl ? `每回合快感+${it.toySelfPl}` : ''].filter(Boolean).join(' · ')}
              </span>
              <button type="button" class="sg-btn gold sm" data-sg-buy-stock="${esc(it.id)}" ${pf.tokens < it.price ? 'disabled' : ''}>购买 ✦${it.price}</button>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');

  return `
    ${facilitiesHtml}
    <div style="display:flex;align-items:center;justify-content:space-between;margin:8px 0 5px;">
      <span class="sg-sec-label" style="margin:0;">✨ 秘境装备与技能书（副API动态生成）</span>
      <button type="button" class="sg-btn primary sm" data-sg-api-shop="1" ${sgUi.shopLoading ? 'disabled' : ''}>
        ${sgUi.shopLoading ? '⏳ 副API生成中...' : '✨ 副API刷新 (✦40)'}
      </button>
    </div>
    ${stockHtml}
    <div class="sg-sec-label">💧 双子圣水与战地补给</div>
    ${consHtml}`;
}

function renderVaultView(sd) {
  const sumTokens = sd.stash.reduce((s, x) => s + (Number(x.tokenVal) || 0), 0);
  const sumYen = sumTokens * 100;

  const lootHtml = sd.stash.length
    ? sd.stash.map(it => {
      const rm = RARITY_META[it.rarity] || RARITY_META.common;
      const isBigRed = isBigRedRarity(it.rarity);
      return `
        <div class="sg-card ${rm.cls}" style="padding:7px 9px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              ${renderItemIconHtml(it.iconKey || 'loot_snow_shard', isBigRed ? '🔴' : '💎', isBigRed)}
              <div style="min-width:0;">
                <div style="font-size:11px;font-weight:800;">${esc(it.name)} <span style="font-size:9px;">[${rm.label}]</span></div>
                <div style="font-size:9.2px;color:#94a3b8;">${esc(it.desc)}</div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-size:10.5px;font-weight:800;color:#fde68a;">✦${it.tokenVal}</div>
              <div style="font-size:9px;color:#6ee7b7;">¥${it.yenVal.toLocaleString()}</div>
            </div>
          </div>
          <div style="display:flex;gap:5px;justify-content:flex-end;">
            <button type="button" class="sg-btn gold sm" data-sg-sell-one="${esc(it.id)}:tokens">换 ✦${it.tokenVal}</button>
            <button type="button" class="sg-btn emerald sm" data-sg-sell-one="${esc(it.id)}:yen">折 ¥${it.yenVal.toLocaleString()}</button>
          </div>
        </div>`;
    }).join('')
    : '<div class="sg-card" style="text-align:center;color:#94a3b8;font-size:11px;padding:18px;">雪铃的宝物库空空如也，快带女伴进门搜刮大金大红吧！</div>';

  const bigReds = LOOT_POOL.filter(x => x.rarity === 'red_big');
  const mythicHtml = bigReds.map(m => {
    const got = sd.stats.mythicNames.includes(m.name);
    return `
      <div class="sg-card sg-r-red-big" style="margin:0;padding:6px 5px;text-align:center;opacity:${got ? 1 : 0.42};display:flex;flex-direction:column;align-items:center;gap:4px;">
        ${renderItemIconHtml(m.iconKey, '🔴', true)}
        <div style="font-size:9.2px;font-weight:800;line-height:1.25;">${got ? '🔴 ' : '🔒 '}${esc(m.name.replace('【大红】', ''))}</div>
      </div>`;
  }).join('');

  return `
    <div class="sg-card highlight">
      <div class="sg-card-head">
        <span class="sg-card-title">💰 战利品双币种结算（仓库共 ${sd.stash.length} 件）</span>
        <span style="font-size:10.5px;color:#fde68a;font-weight:800;">✦${sumTokens.toLocaleString()} / ¥${sumYen.toLocaleString()}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;">
        <button type="button" class="sg-btn gold" data-sg-sell-all="tokens" ${!sd.stash.length ? 'disabled' : ''}>✦ 全部结算为代币</button>
        <button type="button" class="sg-btn emerald" data-sg-sell-all="yen" ${!sd.stash.length ? 'disabled' : ''}>💴 全部折现为日元</button>
      </div>
    </div>
    <div class="sg-card">
      <div class="sg-card-title" style="margin-bottom:6px;">🏆 绝世大红图鉴（${sd.stats.mythicNames.length}/${bigReds.length}）</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">${mythicHtml}</div>
    </div>
    <div class="sg-sec-label">💎 仓库待售秘境遗物（支持单件变现）</div>
    ${lootHtml}
    <div class="sg-sec-label">📦 营地库存：装备 (${sd.ownedEquips.length}) · 技能书 (${sd.ownedSkills.length})</div>`;
}

function renderRunExploreView(sd) {
  const run = sd.activeRun;
  const map = run.map;
  const cellsHtml = map.cells.map(cell => {
    const isCur = cell.idx === map.pos;
    const adj = isAdjacent(map.size, map.pos, cell.idx);
    let icon = '❓', lbl = '';
    if (cell.revealed) {
      if (isCur) { icon = '🧭'; lbl = '当前'; }
      else if (cell.type === 'exit') { icon = '⛩️'; lbl = '入口'; }
      else if (cell.cleared) { icon = '·'; lbl = '已清'; }
      else if (cell.type === 'vault') { icon = '🗝️'; lbl = '金库'; }
      else if (cell.type === 'altar') { icon = '🔮'; lbl = '祭坛'; }
      else if (cell.type === 'chest') { icon = '🎁'; lbl = '宝箱'; }
      else if (cell.type === 'enemy') { icon = '👁️'; lbl = '遇敌'; }
      else if (cell.type === 'elite') { icon = '👹'; lbl = '精英'; }
      else if (cell.type === 'spring') { icon = '♨️'; lbl = '雪泉'; }
      else if (cell.type === 'trap') { icon = '⚠️'; lbl = '迷雾'; }
      else { icon = '❄️'; lbl = '雪廊'; }
    }
    const cls = [
      'sg-cell',
      !cell.revealed ? 'fog' : '',
      adj ? 'adj' : '',
      isCur ? 'cur' : '',
      cell.cleared && !isCur && cell.type !== 'exit' ? 'cleared' : '',
      cell.revealed && cell.type === 'exit' ? 'exit' : '',
      cell.revealed && !cell.cleared && cell.type === 'vault' ? 'vault-cell' : '',
      cell.revealed && !cell.cleared && cell.type === 'altar' ? 'altar-cell' : '',
    ].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" ${adj ? `data-sg-step="${cell.idx}"` : ''}><span>${icon}</span>${lbl ? `<span class="sg-cell-lbl">${lbl}</span>` : ''}</button>`;
  }).join('');

  const teamMini = run.team.map((m, idx) => {
    const vis = getCharVisualState(m);
    const sp = getBattleSpriteUrl(m.name, vis);
    return `
      <div class="sg-card" style="padding:6px;margin-bottom:0;border-color:${idx === run.activeIdx ? 'rgba(56,189,248,0.65)' : 'rgba(148,163,184,0.2)'};opacity:${m.out ? 0.45 : 1};cursor:pointer;" data-sg-set-lead="${idx}">
        <div style="display:flex;align-items:center;gap:5px;">
          ${sp ? `<img src="${esc(sp)}" style="width:30px;height:40px;object-fit:contain;" />` : ''}
          <div style="flex:1;min-width:0;font-size:9.5px;">
            <div style="font-weight:800;color:#f8fafc;">${esc(m.name)} <span style="color:#7dd3fc;">Lv.${m.lv}</span></div>
            <div style="color:#6ee7b7;">体 ${m.hp}/${m.maxHp}</div>
            <div style="color:#f472b6;">快 ${m.pleasure}% · 衣 ${m.cloth}%</div>
          </div>
        </div>
      </div>`;
  }).join('');

  const er = run.erosion || 0;
  const erState = er >= 85 ? '🔥 深渊狂暴（大金爆率++ / 敌攻+38%）' : er >= 60 ? '⚠️ 绯雾警戒（大金爆率+ / 敌攻+18%）' : '❄️ 寒雾平稳（越深入爆率越高）';

  const eventModalHtml = run.eventModal ? (run.eventModal.kind === 'vault' ? `
    <div class="sg-modal-mask">
      <div class="sg-modal">
        <div style="font-size:14px;font-weight:800;color:#fde047;margin-bottom:5px;">🗝️ 发现上锁的【秘境金库】！</div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
          金库里封存着高阶秘宝以及<strong>可直接带出给女伴穿戴的实战装备 / 技能书</strong>！你当前持有【朱红古钥】：<strong>${run.keys || 0} 把</strong>。
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <button type="button" class="sg-btn gold full" data-sg-ev="key" ${(run.keys || 0) <= 0 ? 'disabled' : ''}>🗝️ 使用朱红古钥无损开启（必出秘宝+实战装备）</button>
          <button type="button" class="sg-btn primary full" data-sg-ev="force">💥 强行破门抢宝（侵蚀+18% 且触发精英守卫战！）</button>
          <button type="button" class="sg-btn full" data-sg-ev="leave">暂不开门，先去杀精英拿钥匙</button>
        </div>
      </div>
    </div>` : `
    <div class="sg-modal-mask">
      <div class="sg-modal">
        <div style="font-size:14px;font-weight:800;color:#d8b4fe;margin-bottom:5px;">🔮 【绯雪秘境祭坛】三选一奇遇</div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
          古老雪石祭坛泛着妖异粉蓝微光，向你与女伴发出高风险高回报的诱惑：
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <button type="button" class="sg-btn primary full" data-sg-ev="gamble_mythic">🎰 赌命觉醒宝箱（52% 必出传世红大金 / 48% 精英伏击！）</button>
          <button type="button" class="sg-btn ice full" data-sg-ev="sacrifice_cloth">✂️ 献祭主战 28% 战衣耐久（快感+22），必得珍稀紫/金圣物</button>
          <button type="button" class="sg-btn emerald full" data-sg-ev="bless_exp">💧 献上 1 瓶冰雪圣水（余${sd.consumables.holy_water || 0}），全队巨额经验 + 奥义蓄满</button>
          <button type="button" class="sg-btn full" data-sg-ev="leave">保持冷静，直接离开</button>
        </div>
      </div>
    </div>`) : '';

  const exitModal = run.exitPrompt ? `
    <div class="sg-modal-mask">
      <div class="sg-modal">
        <div style="font-size:14px;font-weight:800;color:#fda4af;margin-bottom:5px;">⛩️ 第 ${map.floor} 层 · 朱红鸟居入口</div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
          行囊 <strong>${run.bag.length}/${sd.bagSlots}</strong> 件、安全箱 <strong>${run.safeBox.length}/${sd.safeBoxSlots}</strong> 件、深渊侵蚀 <strong>${er}%</strong>。
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <button type="button" class="sg-btn emerald full" data-sg-exit-act="extract">🚪 见好就收 · 立刻撤离结算</button>
          <button type="button" class="sg-btn ice full" data-sg-exit-act="save">💾 临时存档（退出随时续打本层）</button>
          ${map.floor < 4
            ? `<button type="button" class="sg-btn primary full" data-sg-exit-act="next">🔥 直接进入第 ${map.floor + 1} 层接着打（爆率暴涨！）</button>`
            : '<div style="font-size:10px;color:#fde68a;text-align:center;">已抵达当前最深层【漆黑雪渊】！</div>'}
          <button type="button" class="sg-btn full" data-sg-exit-act="stay">返回本层继续搜刮</button>
        </div>
      </div>
    </div>` : '';

  const bagModal = run.showBagDrawer ? `
    <div class="sg-modal-mask" data-sg-toggle-bag="1">
      <div class="sg-modal">
        <div class="sg-card-head">
          <span class="sg-card-title">🎒 行囊 (${run.bag.length}/${sd.bagSlots}) & 🔒 安全箱 (${run.safeBox.length}/${sd.safeBoxSlots})</span>
          <button type="button" class="sg-btn sm" data-sg-toggle-bag="1">关</button>
        </div>
        <div class="sg-sec-label">🔒 虚空安全箱（团灭保底不掉 · 点移出）</div>
        ${run.safeBox.length ? run.safeBox.map(it => {
          const ico = it.lootKind === 'gear' ? resolveEquipIconKey(it) : it.lootKind === 'skill_book' ? resolveSkillIconKey(it) : (it.iconKey || 'loot_snow_shard');
          return `
          <div class="sg-card ${(RARITY_META[it.rarity] || RARITY_META.common).cls}" style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;">
              ${renderItemIconHtml(ico, '🔒', isBigRedRarity(it.rarity))}
              <span style="font-size:10.5px;font-weight:700;">🔒 ${it.lootKind === 'gear' ? '[装备]' : it.lootKind === 'skill_book' ? '[技能]' : ''}${esc(it.name)} (✦${it.tokenVal})</span>
            </div>
            <button type="button" class="sg-btn sm" data-sg-move-bag="${esc(it.id)}">移出</button>
          </div>`;
        }).join('') : '<div style="font-size:10px;color:#94a3b8;margin-bottom:6px;">空</div>'}
        <div class="sg-sec-label">🎒 随身行囊（团灭会掉落！快把好东西锁进安全箱）</div>
        ${run.bag.length ? run.bag.map(it => {
          const ico = it.lootKind === 'gear' ? resolveEquipIconKey(it) : it.lootKind === 'skill_book' ? resolveSkillIconKey(it) : (it.iconKey || 'loot_snow_shard');
          return `
          <div class="sg-card ${(RARITY_META[it.rarity] || RARITY_META.common).cls}" style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;">
              ${renderItemIconHtml(ico, '🎁', isBigRedRarity(it.rarity))}
              <span style="font-size:10.5px;font-weight:700;">${it.lootKind === 'gear' ? '[装备]' : it.lootKind === 'skill_book' ? '[技能]' : ''}${esc(it.name)} (✦${it.tokenVal})</span>
            </div>
            <div style="display:flex;gap:4px;flex-shrink:0;">
              <button type="button" class="sg-btn gold sm" data-sg-move-safe="${esc(it.id)}" ${run.safeBox.length >= sd.safeBoxSlots ? 'disabled' : ''}>锁进安全箱</button>
              <button type="button" class="sg-btn sm" data-sg-drop-loot="${esc(it.id)}">丢弃</button>
            </div>
          </div>`;
        }).join('') : '<div style="font-size:10px;color:#94a3b8;">空</div>'}
      </div>
    </div>` : '';

  const floorBgUrl = `${GH_REPO_BASE}assets/battle/bg/floor_${Math.max(1, Math.min(4, map.floor))}.webp`;
  return `
    <div class="sg-map-hud">
      <span><strong>${map.badge} 第${map.floor}层 · ${esc(map.themeName)}</strong></span>
      <span style="color:#fde68a;">🗝️${run.keys || 0} · 🔒${run.safeBox.length}/${sd.safeBoxSlots} · 🎒${run.bag.length}/${sd.bagSlots}</span>
      <button type="button" class="sg-btn sm ice" data-sg-toggle-bag="1">🎒 安全箱/行囊</button>
    </div>

    <div class="sg-erosion-bar ${er >= 60 ? 'high' : ''}">
      <div style="display:flex;justify-content:space-between;font-size:9.5px;margin-bottom:3px;">
        <span style="font-weight:800;color:${er >= 60 ? '#fda4af' : '#bae6fd'};">${erState}</span>
        <span style="font-weight:800;color:#fde68a;">侵蚀 ${er}%</span>
      </div>
      <div class="sg-bar-track"><div class="sg-bar-fill pleasure" style="width:${er}%;"></div></div>
    </div>

    <div class="sg-grid-board" style="grid-template-columns:repeat(${map.size}, 1fr);--sg-floor-bg:url('${esc(floorBgUrl)}');">
      ${cellsHtml}
    </div>

    <div style="display:grid;grid-template-columns:repeat(${run.team.length}, 1fr);gap:5px;margin-bottom:7px;">
      ${teamMini}
    </div>

    <div class="sg-log-box">
      ${run.log.slice(0, 8).map(l => `<div class="sg-log-line">${esc(l)}</div>`).join('')}
    </div>
    ${eventModalHtml}
    ${exitModal}
    ${bagModal}`;
}

function renderBattleView(sd) {
  const run = sd.activeRun;
  const b = run.battle;
  const e = b.enemy;
  const m = run.team[run.activeIdx];
  const vis = getCharVisualState(m);
  const spriteUrl = getBattleSpriteUrl(m.name, vis);
  const avaUrl = state.avatars?.[m.name] || DEFAULT_AVATARS[m.name] || '';

  const clothText = m.cloth <= 0 ? '全裸爆衣' : m.cloth < 45 ? '战损半破' : m.cloth < 80 ? '微损' : '完好';
  const enemyHpPct = Math.round((e.hp / Math.max(1, e.maxHp)) * 100);
  const enemyPlPct = Math.round((e.pleasure / Math.max(1, e.maxPleasure)) * 100);
  const heroHpPct = Math.round((m.hp / Math.max(1, m.maxHp)) * 100);
  const ultPct = Math.min(100, Number(run.ultGauge) || 0);
  const ultReady = ultPct >= 100;
  const shakeCls = b.heroHitSeq && b.heroHitSeq === b.fxSeq ? 'hit-shake' : '';

  let subPanelHtml = '';
  if (sgUi.battleSubMenu === 'switch') {
    subPanelHtml = `
      <div class="sg-card highlight">
        <div class="sg-card-head"><span class="sg-card-title">🔄 宝可梦式战术换人（后排每回合自动回稳 · 奥义+15%）</span><button type="button" class="sg-btn sm" data-sg-bsub="">取消</button></div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          ${run.team.map((t, idx) => `
            <button type="button" class="sg-btn full" data-sg-switch="${idx}" ${idx === run.activeIdx || t.out ? 'disabled' : ''} style="display:flex;justify-content:space-between;align-items:center;">
              <span>${esc(t.name)} (Lv.${t.lv}) ${idx === run.activeIdx ? '【主战】' : t.out ? '【退场】' : ''}</span>
              <span style="font-size:9.5px;color:#7dd3fc;">体${t.hp}/${t.maxHp} · 快${t.pleasure}% · 衣${t.cloth}%</span>
            </button>`).join('')}
        </div>
      </div>`;
  } else if (sgUi.battleSubMenu === 'cmd') {
    subPanelHtml = `
      <div class="sg-card highlight">
        <div class="sg-card-head"><span class="sg-card-title">📱 小手机场外催眠指挥（不耗回合）</span><button type="button" class="sg-btn sm" data-sg-bsub="">取消</button></div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          <button type="button" class="sg-btn ice full" data-sg-cmd="calm" ${(run.cmdCharges.calm || 0) <= 0 ? 'disabled' : ''}>❄️ 精神镇静暗示（快感 -44 & 解除失神 · 余${run.cmdCharges.calm || 0}）</button>
          <button type="button" class="sg-btn primary full" data-sg-cmd="overdrive" ${(run.cmdCharges.overdrive || 0) <= 0 ? 'disabled' : ''}>🔥 敏感超频指令（2回合反榨+45% · 余${run.cmdCharges.overdrive || 0}）</button>
          <button type="button" class="sg-btn full" data-sg-cmd="smoke" ${(run.cmdCharges.smoke || 0) <= 0 ? 'disabled' : ''}>💨 雪雾脱战烟幕（100% 脱离本战 · 余${run.cmdCharges.smoke || 0}）</button>
        </div>
      </div>`;
  } else if (sgUi.battleSubMenu === 'item') {
    subPanelHtml = `
      <div class="sg-card highlight">
        <div class="sg-card-head"><span class="sg-card-title">🎒 战地补给（不耗回合）</span><button type="button" class="sg-btn sm" data-sg-bsub="">取消</button></div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          ${CONSUMABLE_CATALOG.map(c => `
            <button type="button" class="sg-btn full" data-sg-item="${esc(c.id)}" ${(sd.consumables[c.id] || 0) <= 0 ? 'disabled' : ''} style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="display:inline-flex;align-items:center;gap:6px;">${renderItemIconHtml(c.iconKey, c.emoji || '💧')}<span>${esc(c.name)}</span></span>
              <span style="color:#7dd3fc;">余 ${sd.consumables[c.id] || 0}</span>
            </button>`).join('')}
        </div>
      </div>`;
  }

  const stageBgUrl = `${GH_REPO_BASE}assets/battle/bg/${b.isElite ? 'battle_elite' : 'battle_normal'}.webp`;
  return `
    <div class="sg-battle-layout">
      <div class="sg-battle-stage" style="--sg-battle-bg:url('${esc(stageBgUrl)}');">
        <div class="sg-enemy-bar">
          ${e.img ? `<img class="sg-enemy-banner-img" src="${esc(`${GH_REPO_BASE}assets/battle/enemies/${e.img}.webp`)}" alt="${esc(e.name)}" />` : ''}
          <div class="sg-enemy-bar-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
              <span style="font-size:11.8px;font-weight:800;color:#fecdd3;">${b.isElite ? '👹 ' : '👁️ '}${esc(e.name)}</span>
              <span class="sg-weak-tag ${e.weakness === 'pleasure' ? 'sex' : ''}">${e.weakness === 'pleasure' ? '弱:反榨×1.35' : '弱:正攻×1.35'}</span>
            </div>
            <div class="sg-bars">
              <div class="sg-bar-row">
                <span class="sg-bar-lbl">敌体力</span>
                <div class="sg-bar-track"><div class="sg-bar-fill enemy-hp" style="width:${enemyHpPct}%;"></div></div>
                <span class="sg-bar-val">${e.hp}/${e.maxHp}</span>
              </div>
              <div class="sg-bar-row">
                <span class="sg-bar-lbl" style="color:#f472b6;">敌欲念</span>
                <div class="sg-bar-track"><div class="sg-bar-fill pleasure" style="width:${enemyPlPct}%;"></div></div>
                <span class="sg-bar-val" style="color:#fbcfe8;">${e.pleasure}/${e.maxPleasure}</span>
              </div>
            </div>
            <div class="sg-intent-row">
              <span class="sg-intent-pill ${e.intent?.danger ? 'danger' : ''}">${esc(e.intent?.label || '准备行动')}</span>
              <span style="font-size:9px;color:#94a3b8;flex-shrink:0;">T${b.turn} ${e.arousedTurns > 0 ? '🔥' : ''}${e.stunned ? '⚡' : ''}</span>
            </div>
          </div>
        </div>

        <div class="sg-hero-stage">
          <div class="sg-hero-glow ${m.pleasure >= 65 || m.cloth < 45 ? 'hot' : ''}"></div>
          ${b.lastFx ? `<div class="sg-fx-banner ${esc(b.lastFx.cls)}" data-fx-seq="${b.lastFx.seq}">${esc(b.lastFx.text)}</div>` : ''}
          <div class="sg-status-badges">
            <span class="sg-badge cyan">${esc(m.name)} · Lv.${m.lv}</span>
            <span class="sg-badge ${m.cloth < 45 ? 'red' : ''}">衣着：${clothText}</span>
            ${m.bound ? '<span class="sg-badge red">🕸️ 被拘束压制</span>' : ''}
            ${m.stunned ? '<span class="sg-badge pink">💫 高潮失神</span>' : ''}
            ${m.shield > 0 ? `<span class="sg-badge cyan">🛡️ 护盾 ${m.shield}</span>` : ''}
            ${b.overdriveTurns > 0 ? '<span class="sg-badge pink">🔥 反榨超频</span>' : ''}
          </div>
          ${spriteUrl
            ? `<img class="sg-hero-sprite state-${vis} ${shakeCls}" src="${esc(spriteUrl)}" alt="${esc(m.name)}" />`
            : `<img src="${esc(avaUrl)}" style="width:140px;height:140px;border-radius:18px;border:2px solid #7dd3fc;margin-bottom:24px;" />`}
        </div>

        <div class="sg-bars">
          <div class="sg-bar-row">
            <span class="sg-bar-lbl" style="color:#6ee7b7;">体力</span>
            <div class="sg-bar-track"><div class="sg-bar-fill hp" style="width:${heroHpPct}%;"></div></div>
            <span class="sg-bar-val">${m.hp}/${m.maxHp}</span>
          </div>
          <div class="sg-bar-row">
            <span class="sg-bar-lbl" style="color:#f472b6;">快感槽</span>
            <div class="sg-bar-track"><div class="sg-bar-fill pleasure" style="width:${m.pleasure}%;"></div></div>
            <span class="sg-bar-val" style="color:#fbcfe8;">${m.pleasure}%</span>
          </div>
          <div class="sg-bar-row">
            <span class="sg-bar-lbl" style="color:#7dd3fc;">战斗装</span>
            <div class="sg-bar-track"><div class="sg-bar-fill cloth" style="width:${m.cloth}%;"></div></div>
            <span class="sg-bar-val" style="color:#bae6fd;">${m.cloth}%</span>
          </div>
        </div>
      </div>

      <div>
        <div class="sg-ult-box ${ultReady ? 'ready' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;margin-bottom:4px;">
            <span style="font-weight:800;color:${ultReady ? '#fde047' : '#bae6fd'};">✦ 雪契合体奥义（不耗回合）</span>
            <span style="font-weight:800;color:#e2e8f0;">${ultPct}%</span>
          </div>
          ${ultReady ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
              <button type="button" class="sg-btn ice sm" data-sg-ult="hp">❄️ 雪华齐斩（破蓄力+修衣）</button>
              <button type="button" class="sg-btn primary sm" data-sg-ult="pleasure">💖 绯夜合榨（爆发+发情）</button>
            </div>` : `<div class="sg-bar-track"><div class="sg-bar-fill ult" style="width:${ultPct}%;"></div></div>`}
        </div>

        <div class="sg-skill-grid">
          ${m.skills.map((sk, idx) => `
            <button type="button" class="sg-skill-btn kind-${esc(sk.kind || 'hp')}" data-sg-skill="${idx}" ${sk.curCd > 0 ? 'disabled' : ''}>
              <div class="sg-skill-top">
                <span>${esc(sk.name)}</span>
                <span class="sg-skill-cd ${sk.curCd > 0 ? 'wait' : ''}">${sk.curCd > 0 ? `冷却 ${sk.curCd}` : (sk.cd ? `CD ${sk.cd}` : '普攻')}</span>
              </div>
              <div class="sg-skill-meta">${esc(sk.desc || `威力 ${sk.power}`)}</div>
            </button>`).join('')}
        </div>

        <div class="sg-action-row">
          <button type="button" class="sg-btn sm ${sgUi.battleSubMenu === 'switch' ? 'ice' : ''}" data-sg-bsub="${sgUi.battleSubMenu === 'switch' ? '' : 'switch'}">🔄 换人</button>
          <button type="button" class="sg-btn sm ${sgUi.battleSubMenu === 'cmd' ? 'primary' : ''}" data-sg-bsub="${sgUi.battleSubMenu === 'cmd' ? '' : 'cmd'}">📱 指挥</button>
          <button type="button" class="sg-btn sm ${sgUi.battleSubMenu === 'item' ? 'emerald' : ''}" data-sg-bsub="${sgUi.battleSubMenu === 'item' ? '' : 'item'}">🎒 道具</button>
          <button type="button" class="sg-btn sm" data-sg-flee="1">🏃 撤退</button>
        </div>

        ${subPanelHtml}

        <div class="sg-log-box">
          ${b.logs.slice(0, 7).map(l => `<div class="sg-log-line">${esc(l)}</div>`).join('')}
        </div>
      </div>
    </div>`;
}

function renderResultView(sd) {
  const res = sd.lastResult;
  const isWin = res.outcome === 'extract';
  const teamCards = res.teamSnap.map(t => {
    const sp = getBattleSpriteUrl(t.name, t.visual);
    return `
      <div class="sg-slot-card filled" style="cursor:default;">
        ${sp ? `<img class="sg-slot-sprite" src="${esc(sp)}" alt="${esc(t.name)}" />` : ''}
        <div style="font-size:10.5px;font-weight:800;">${esc(t.name)} · Lv.${t.lv}</div>
        <div style="font-size:9px;color:${t.cloth < 45 ? '#fda4af' : '#7dd3fc'};">衣着 ${t.cloth}% · 快感 ${t.pleasure}%</div>
      </div>`;
  }).join('');

  const gearsHtml = res.securedGears?.length
    ? `<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(14,116,144,0.28);border:1px solid rgba(125,211,252,0.4);font-size:10px;color:#bae6fd;">
        💎 成功带出实战装备/技能书（已自动收入营地装备库）：<strong>${res.securedGears.map(g => g.name).join('、')}</strong>
      </div>` : '';

  return `
    <div class="sg-banner" style="text-align:center;">
      <div style="font-size:16px;font-weight:900;color:${isWin ? '#6ee7b7' : '#fda4af'};margin-bottom:4px;">
        ${isWin ? '⛩️ 撤离成功 · 满载而归！' : (res.pureLoveGuard ? '💧 双子圣水紧急救回（纯爱保护已生效）' : '💔 全队失神败退 · 强制弹出禁门')}
      </div>
      <div style="font-size:10.5px;color:#cbd5e1;">
        深入第 ${res.floor} 层【${esc(res.themeName)}】 · 击溃 ${res.kills} 敌（反榨胜 ${res.sexWins} 次）· 累计经验 +${res.expEarned}
      </div>
      ${res.lostCount > 0 ? `<div style="font-size:10px;color:#fda4af;margin-top:3px;">随身行囊遗失 ${res.lostCount} 件，虚空安全箱保底带回 ${res.securedLoot.length + (res.securedGears?.length || 0)} 件！</div>` : ''}
    </div>

    <div class="sg-party-slots">${teamCards}</div>

    <div class="sg-card highlight">
      <div class="sg-card-head">
        <span class="sg-card-title">🎁 本局带出秘宝（${res.securedLoot.length} 件）</span>
        <span style="font-size:10.5px;color:#fde68a;font-weight:800;">✦${res.totalTokens} / ¥${res.totalYen.toLocaleString()}</span>
      </div>
      ${res.securedLoot.length
        ? `<div style="font-size:10px;color:#cbd5e1;line-height:1.5;margin-bottom:8px;">${res.securedLoot.map(x => `<span class="${(RARITY_META[x.rarity] || RARITY_META.common).cls}">[${esc(x.name)} ✦${x.tokenVal}]</span>`).join(' ')}</div>`
        : '<div style="font-size:10px;color:#94a3b8;margin-bottom:6px;">本趟没有带出可出售秘宝。</div>'}
      ${res.securedIds?.length && !res.settledCurrency ? `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <button type="button" class="sg-btn gold sm" data-sg-sell-run="tokens">✦ 结算本局为代币</button>
          <button type="button" class="sg-btn emerald sm" data-sg-sell-run="yen">💴 折现本局为日元</button>
        </div>` : (res.settledCurrency ? '<div style="font-size:10px;color:#6ee7b7;font-weight:700;">✓ 本局秘宝已精准结算入账（不影响仓库其他藏品）！</div>' : '')}
      ${gearsHtml}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">
      <button type="button" class="sg-btn primary" data-sg-write-story="1" style="padding:10px 8px;">📝 写入输入框 · 生成正文</button>
      <button type="button" class="sg-btn ice" data-sg-skip-story="1" style="padding:10px 8px;">⚔️ 不生成正文 · 直接接着玩</button>
    </div>`;
}

function renderInspectModal(sd) {
  const name = sgUi.inspectChar;
  if (!name) return '';
  const r = ensureRosterEntry(name);
  const st = computeMemberStats(name);
  const spNormal = getBattleSpriteUrl(name, 'normal');

  const activeSetHtml = st.activeSets?.length
    ? `<div class="sg-set-strip">${st.activeSets.map(a => {
        const sm = EQUIP_SETS[a.id];
        return `<div class="sg-set-chip active">${sm.icon} <strong>${sm.name} (${a.tier}件)</strong>：${a.tier >= 4 ? `${sm.b2} ｜ ${sm.b4}` : sm.b2}</div>`;
      }).join('')}</div>`
    : `<div style="font-size:9.5px;color:#94a3b8;margin-bottom:6px;">穿戴 2件 / 4件 同流派装备即可激活套装羁绊（❄️霜雪清心 / 🌸绯夜媚舞 / ⚔️斩魔退治 / ⛓️灵动挣脱）。</div>`;

  const tabBody = sgUi.inspectTab === 'equips'
    ? `
      <div class="sg-sec-label">6 格完整配装（含情趣特殊道具栏 · 点卸下）</div>
      ${activeSetHtml}
      <div class="sg-eq-grid6">
        ${EQUIP_SLOTS.map(s => {
          const eq = r.equips[s.key];
          const rm = eq ? (RARITY_META[eq.rarity] || RARITY_META.common) : null;
          const sm = eq?.setId ? EQUIP_SETS[eq.setId] : null;
          return `
            <div class="sg-eq-cell ${eq ? rm.cls : 'empty'}">
              <div class="sg-eq-cell-top">
                <span class="sg-eq-slot-lbl">${s.icon} ${s.label}</span>
                ${eq ? `<button type="button" class="sg-eq-unbtn" data-sg-unequip="${s.key}">卸下</button>` : ''}
              </div>
              ${eq ? `
                <div class="sg-eq-cell-body">
                  ${renderItemIconHtml(resolveEquipIconKey(eq), s.icon)}
                  <div style="min-width:0;flex:1;">
                    <div class="sg-eq-name">${esc(eq.name)}</div>
                    <div class="sg-eq-meta">${sm ? `${sm.icon}${sm.name}` : rm.label}</div>
                  </div>
                </div>` : `<div class="sg-eq-empty">${esc(s.hint)}</div>`}
            </div>`;
        }).join('')}
      </div>
      <div class="sg-sec-label">营地装备库（商店购买或秘境金库带出）</div>
      ${sd.ownedEquips.length ? sd.ownedEquips.map(eq => {
        const rm = RARITY_META[eq.rarity] || RARITY_META.common;
        const slotMeta = EQUIP_SLOT_MAP[eq.slot] || EQUIP_SLOTS[0];
        const sm = eq.setId ? EQUIP_SETS[eq.setId] : null;
        return `
          <div class="sg-card ${rm.cls}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;">
            <div style="display:flex;align-items:center;gap:7px;min-width:0;">
              ${renderItemIconHtml(resolveEquipIconKey(eq), slotMeta.icon)}
              <div style="font-size:10px;min-width:0;">
                <div style="font-weight:800;">${esc(eq.name)} <span style="color:#7dd3fc;">[${slotMeta.label}${sm ? `·${sm.icon}${sm.name}` : ''}]</span></div>
                <div style="color:#94a3b8;">${esc(eq.desc)}</div>
              </div>
            </div>
            <button type="button" class="sg-btn ice sm" data-sg-equip="${esc(eq.id)}">穿戴</button>
          </div>`;
      }).join('') : '<div style="font-size:10px;color:#94a3b8;">暂无闲置装备，去「神社商店」买或进秘境开金库吧！</div>'}`
    : `
      <div class="sg-sec-label">已装配技能（最多 4 格，宝可梦式自由搭配）</div>
      ${r.skills.map((sk, idx) => `
        <div class="sg-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;">
          <div style="display:flex;align-items:center;gap:7px;min-width:0;">
            ${renderItemIconHtml(resolveSkillIconKey(sk), '📜')}
            <div style="font-size:10px;min-width:0;">
              <div style="font-weight:800;">${idx + 1}. ${esc(sk.name)} <span style="color:#7dd3fc;">(CD ${sk.cd})</span></div>
              <div style="color:#94a3b8;">${esc(sk.desc)}</div>
            </div>
          </div>
          ${r.skills.length > 2 ? `<button type="button" class="sg-btn sm" data-sg-forget-sk="${idx}">遗忘</button>` : ''}
        </div>`).join('')}
      <div class="sg-sec-label">技能书库（点击学习）</div>
      ${sd.ownedSkills.length ? sd.ownedSkills.map(sk => `
        <div class="sg-card ${(RARITY_META[sk.rarity] || RARITY_META.common).cls}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;">
          <div style="display:flex;align-items:center;gap:7px;min-width:0;">
            ${renderItemIconHtml(resolveSkillIconKey(sk), '📜')}
            <div style="font-size:10px;min-width:0;">
              <div style="font-weight:800;">${esc(sk.name)} (威力${sk.power} / CD ${sk.cd})</div>
              <div style="color:#94a3b8;">${esc(sk.desc)}</div>
            </div>
          </div>
          <button type="button" class="sg-btn gold sm" data-sg-learn-sk="${esc(sk.id)}" ${r.skills.length >= 4 ? 'disabled' : ''}>${r.skills.length >= 4 ? '已满4格' : '学习'}</button>
        </div>`).join('') : '<div style="font-size:10px;color:#94a3b8;">暂无技能书，去「神社商店」找雪铃副API刷新或开秘境金库！</div>'}`;

  return `
    <div class="sg-modal-mask" data-sg-close-inspect="1">
      <div class="sg-modal">
        <div class="sg-card-head">
          <span class="sg-card-title">${esc(name)} · ${esc(st.title)} (Lv.${st.lv})</span>
          <button type="button" class="sg-btn sm" data-sg-close-inspect="1">关闭</button>
        </div>
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">
          ${spNormal ? `<img src="${esc(spNormal)}" style="height:112px;width:82px;object-fit:contain;background:rgba(15,23,42,0.7);border-radius:10px;padding:4px;" />` : ''}
          <div style="font-size:10px;line-height:1.55;color:#cbd5e1;">
            <div><strong>战斗装：</strong>${esc(st.outfit)}</div>
            <div>体力上限：<strong style="color:#6ee7b7;">${st.maxHp}</strong> ｜ 经验：${st.exp}/${st.expNeed}</div>
            <div>正攻：<strong>${st.atk}</strong> ｜ 反榨：<strong>${st.pleasureAtk}</strong></div>
            <div>护衣减伤：${st.clothRes}% ｜ 抗快感：${st.pleasureRes}%</div>
            <div style="color:#fde68a;">${[st.pureLoveBonus ? '💖纯爱护心' : '', st.hypnoBonus ? '🌀深层开发' : ''].filter(Boolean).join(' · ') || '普通契约状态'}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:6px;">
          <button type="button" class="sg-btn sm ${sgUi.inspectTab === 'equips' ? 'ice' : ''}" data-sg-it="equips">🛡️ 装备配装</button>
          <button type="button" class="sg-btn sm ${sgUi.inspectTab === 'skills' ? 'primary' : ''}" data-sg-it="skills">📜 技能槽 (${r.skills.length}/4)</button>
        </div>
        ${tabBody}
      </div>
    </div>`;
}

function renderSnowgate() {
  const sd = ensureSnowgateData();
  const pf = getProfileDataFromMvu();
  const inRun = Boolean(sd.activeRun);
  const inBattle = Boolean(sd.activeRun?.battle);
  const hasRes = Boolean(sd.lastResult);

  let mainHtml = '';
  if (hasRes) mainHtml = renderResultView(sd);
  else if (inBattle) mainHtml = renderBattleView(sd);
  else if (inRun) mainHtml = renderRunExploreView(sd);
  else if (sgUi.tab === 'shop') mainHtml = renderShopView(sd, pf);
  else if (sgUi.tab === 'vault') mainHtml = renderVaultView(sd);
  else mainHtml = renderCampView(sd);

  const fsActive = Boolean(state.gamehallFullscreen);
  const pureModal = sgUi.showPureConfirm ? `
    <div class="sg-modal-mask" data-sg-pure-cancel="1">
      <div class="sg-modal">
        <div style="font-size:13px;font-weight:800;color:#fda4af;margin-bottom:6px;">⚠️ 关闭「零 NTR 纯爱保护」？</div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
          默认开启时，异境敌人为无意识雪雾灵体，且团灭瞬间由双子圣水救回（绝对零 NTR）。关闭后将解锁更硬核露骨的异境触手/欲魔敌人与重口战败拘束战报。确认切换吗？
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
          <button type="button" class="sg-btn full" data-sg-pure-cancel="1">保持纯爱保护</button>
          <button type="button" class="sg-btn primary full" data-sg-pure-confirm="1">确认关闭保护</button>
        </div>
      </div>
    </div>` : '';

  return `
    <div class="sg-wrap">
      <div class="sg-topbar">
        <div class="sg-top-left">
          <button type="button" class="sg-circle-btn" data-open-app="home" title="返回桌面">‹</button>
          <div>
            <div class="sg-title">⛩️ 雪扉秘境</div>
            <div class="sg-sub">${inBattle ? '回合制性斗交锋中' : inRun ? `第${sd.activeRun.map.floor}层 · 迷雾搜打撤` : '神社禁门 · 异境搜打撤'}</div>
          </div>
        </div>
        <div class="sg-top-right">
          <button type="button" class="sg-pill ${sd.pureLoveGuard ? 'pure-on' : 'pure-off'}" data-sg-toggle-pure="1" title="切换零NTR纯爱保护模式">
            ${sd.pureLoveGuard ? '🛡️ 纯爱护' : '🔥 硬核战败'}
          </button>
          <span class="sg-pill gold">✦${pf.tokens.toLocaleString()}</span>
          <button type="button" class="sg-circle-btn" data-sg-toggle-fs="1" title="${fsActive ? '退出全屏' : '全屏游玩'}">${fsActive ? '⤡' : '⤢'}</button>
        </div>
      </div>

      ${(!inRun && !hasRes) ? `
        <div class="sg-tabs">
          <button type="button" class="sg-tab ${sgUi.tab === 'camp' ? 'active' : ''}" data-sg-tab="camp">⛩️ 编队出征</button>
          <button type="button" class="sg-tab ${sgUi.tab === 'shop' ? 'active' : ''}" data-sg-tab="shop">🏪 神社商店</button>
          <button type="button" class="sg-tab ${sgUi.tab === 'vault' ? 'active' : ''}" data-sg-tab="vault">💎 宝库 (${sd.stash.length})</button>
          <button type="button" class="sg-tab" data-sg-quick-help="1">📖 玩法</button>
        </div>` : ''}

      <div class="sg-scroll">${mainHtml}</div>
      ${renderInspectModal(sd)}
      ${pureModal}
      ${sgUi.toast ? `<div class="sg-toast">${esc(sgUi.toast)}</div>` : ''}
    </div>`;
}

// =========================================================================
// 交互点击分发
// =========================================================================

async function handleClick(e) {
  const elTarget = e?.target?.nodeType === 1 ? e.target : e?.target?.parentElement;
  const target = elTarget?.closest?.([
    '[data-sg-tab]', '[data-sg-toggle-fs]', '[data-sg-toggle-pure]', '[data-sg-pure-cancel]', '[data-sg-pure-confirm]',
    '[data-sg-toggle-party]', '[data-sg-rm-party]', '[data-sg-inspect]', '[data-sg-close-inspect]', '[data-sg-it]',
    '[data-sg-equip]', '[data-sg-unequip]', '[data-sg-learn-sk]', '[data-sg-forget-sk]',
    '[data-sg-start-floor]', '[data-sg-resume]', '[data-sg-drop-save]', '[data-sg-quick-help]',
    '[data-sg-up]', '[data-sg-buy-cons]', '[data-sg-buy-stock]', '[data-sg-api-shop]', '[data-sg-sell-all]', '[data-sg-sell-one]', '[data-sg-sell-run]',
    '[data-sg-step]', '[data-sg-set-lead]', '[data-sg-ev]', '[data-sg-exit-act]', '[data-sg-toggle-bag]', '[data-sg-move-safe]', '[data-sg-move-bag]', '[data-sg-drop-loot]',
    '[data-sg-skill]', '[data-sg-ult]', '[data-sg-bsub]', '[data-sg-switch]', '[data-sg-cmd]', '[data-sg-item]', '[data-sg-flee]',
    '[data-sg-write-story]', '[data-sg-skip-story]',
  ].join(','));
  if (!target) return false;

  const sd = ensureSnowgateData();
  const pf = getProfileDataFromMvu();

  if (target.dataset.sgToggleFs) { state.gamehallFullscreen = !state.gamehallFullscreen; render(); return true; }
  if (target.dataset.sgTogglePure) {
    if (sd.pureLoveGuard) { sgUi.showPureConfirm = true; render(); }
    else { sd.pureLoveGuard = true; saveSnowgateData(); showSgToast('🛡️ 已重新开启【零 NTR 纯爱保护】！'); }
    return true;
  }
  if (target.dataset.sgPureCancel) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) { sgUi.showPureConfirm = false; render(); }
    return true;
  }
  if (target.dataset.sgPureConfirm) {
    sgUi.showPureConfirm = false; sd.pureLoveGuard = false; saveSnowgateData();
    showSgToast('🔥 已切换为硬核性斗战败模式（随时可右上角切回纯爱保护）。');
    return true;
  }
  if (target.dataset.sgTab) { sgUi.tab = target.dataset.sgTab; render(); return true; }
  if (target.dataset.sgQuickHelp) {
    showSgToast('攻略：看敌弱点换人、看意图防必杀、蓄满奥义打爆发、杀精英拿钥匙开金库把大金锁安全箱！');
    return true;
  }

  // 编队与配装
  if (target.dataset.sgRmParty) {
    e.stopPropagation();
    sd.partyIds = sd.partyIds.filter(x => x !== target.dataset.sgRmParty);
    saveSnowgateData(); render(); return true;
  }
  if (target.dataset.sgInspect) {
    e.stopPropagation();
    sgUi.inspectChar = target.dataset.sgInspect; sgUi.inspectTab = 'equips'; render(); return true;
  }
  if (target.dataset.sgCloseInspect) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) { sgUi.inspectChar = ''; render(); }
    return true;
  }
  if (target.dataset.sgIt) { sgUi.inspectTab = target.dataset.sgIt; render(); return true; }
  if (target.dataset.sgToggleParty) {
    const n = target.dataset.sgToggleParty;
    if (!isCharConquered(n)) { showSgToast(`${n}尚未达成攻略条件（好感≥${n === '雪织' || n === '雪铃' ? 60 : 80}或催眠≥80）`); return true; }
    if (sd.partyIds.includes(n)) sd.partyIds = sd.partyIds.filter(x => x !== n);
    else if (sd.partyIds.length >= 3) { showSgToast('最多只能携带 3 位女伴出战！'); return true; }
    else sd.partyIds.push(n);
    saveSnowgateData(); render(); return true;
  }
  if (target.dataset.sgEquip && sgUi.inspectChar) {
    const idx = sd.ownedEquips.findIndex(x => x.id === target.dataset.sgEquip);
    if (idx >= 0) {
      const item = sd.ownedEquips.splice(idx, 1)[0];
      const r = ensureRosterEntry(sgUi.inspectChar);
      if (r.equips[item.slot]) sd.ownedEquips.push(r.equips[item.slot]);
      r.equips[item.slot] = item;
      saveSnowgateData(); showSgToast(`已为${sgUi.inspectChar}装备「${item.name}」`);
    }
    return true;
  }
  if (target.dataset.sgUnequip && sgUi.inspectChar) {
    const slot = target.dataset.sgUnequip;
    const r = ensureRosterEntry(sgUi.inspectChar);
    if (r.equips[slot]) { sd.ownedEquips.push(r.equips[slot]); r.equips[slot] = null; saveSnowgateData(); render(); }
    return true;
  }
  if (target.dataset.sgLearnSk && sgUi.inspectChar) {
    const r = ensureRosterEntry(sgUi.inspectChar);
    if (r.skills.length >= 4) { showSgToast('技能槽已满 4 格，请先遗忘 1 个旧技能！'); return true; }
    const idx = sd.ownedSkills.findIndex(x => x.id === target.dataset.sgLearnSk);
    if (idx >= 0) {
      const sk = sd.ownedSkills.splice(idx, 1)[0];
      r.skills.push(Object.assign({}, sk, { curCd: 0 }));
      saveSnowgateData(); showSgToast(`${sgUi.inspectChar}学会了新技能「${sk.name}」！`);
    }
    return true;
  }
  if (target.dataset.sgForgetSk !== undefined && sgUi.inspectChar) {
    const r = ensureRosterEntry(sgUi.inspectChar);
    const i = Number(target.dataset.sgForgetSk);
    if (r.skills.length > 2 && i >= 0 && i < r.skills.length) { r.skills.splice(i, 1); saveSnowgateData(); render(); }
    return true;
  }

  // 商店、升级与精准卖货
  if (target.dataset.sgUp) {
    const kind = target.dataset.sgUp;
    let cost = 0, okMsg = '';
    if (kind === 'shop') {
      cost = SHOP_UPGRADE_COSTS[sd.shopLevel] || 0;
      if (!cost || pf.tokens < cost) { showSgToast('系统代币不足！'); return true; }
      sd.shopLevel += 1; sd.shopStock = buildOfflineShopStock(sd.shopLevel);
      okMsg = `🏯 神社商店升至 Lv.${sd.shopLevel}，货架已升级！`;
    } else if (kind === 'safe') {
      cost = SAFEBOX_UPGRADE_COSTS[sd.safeBoxSlots] || 0;
      if (!cost || pf.tokens < cost) { showSgToast('系统代币不足！'); return true; }
      sd.safeBoxSlots += 1; okMsg = `🔒 虚空安全箱扩容至 ${sd.safeBoxSlots} 格！`;
    } else if (kind === 'bag') {
      const step = BAG_UPGRADE_STEPS.find(x => x.slots === sd.bagSlots);
      cost = step ? step.nextCost : 0;
      if (!step || pf.tokens < cost) { showSgToast('系统代币不足！'); return true; }
      sd.bagSlots = step.nextSlots; okMsg = `🎒 里界探索背包扩容至 ${sd.bagSlots} 格！`;
    }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - cost); });
    saveSnowgateData(); showSgToast(okMsg); return true;
  }
  if (target.dataset.sgBuyCons) {
    const c = CONSUMABLE_CATALOG.find(x => x.id === target.dataset.sgBuyCons);
    if (!c || pf.tokens < c.price) { showSgToast('系统代币不足！'); return true; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - c.price); });
    sd.consumables[c.id] = (sd.consumables[c.id] || 0) + 1;
    saveSnowgateData(); showSgToast(`已购入「${c.name}」×1`); return true;
  }
  if (target.dataset.sgBuyStock) {
    const idx = sd.shopStock.findIndex(x => x.id === target.dataset.sgBuyStock);
    if (idx < 0) return true;
    const it = sd.shopStock[idx];
    if (pf.tokens < it.price) { showSgToast('系统代币不足！'); return true; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - it.price); });
    sd.shopStock.splice(idx, 1);
    if (it.type === 'skill') sd.ownedSkills.push(it);
    else sd.ownedEquips.push(it);
    saveSnowgateData(); showSgToast(`✨ 已买下「${it.name}」，去编队卡片给女伴装备/学习吧！`); return true;
  }
  if (target.dataset.sgApiShop) { await refreshShopBySubApi(); return true; }
  if (target.dataset.sgSellAll) { await settleItemsByIds(null, target.dataset.sgSellAll); return true; }
  if (target.dataset.sgSellOne) {
    const [id, cur] = target.dataset.sgSellOne.split(':');
    await settleItemsByIds([id], cur); return true;
  }
  if (target.dataset.sgSellRun && sd.lastResult?.securedIds) {
    await settleItemsByIds(sd.lastResult.securedIds, target.dataset.sgSellRun); return true;
  }

  // 局内摸金、奇遇、背包与出口
  if (target.dataset.sgStartFloor) { startNewExpedition(Number(target.dataset.sgStartFloor) || 1); return true; }
  if (target.dataset.sgResume) { resumeSavedExpedition(); return true; }
  if (target.dataset.sgDropSave) { sd.savedRun = null; saveSnowgateData(); showSgToast('已清除临时存档'); return true; }
  if (target.dataset.sgStep !== undefined) { stepToCell(Number(target.dataset.sgStep)); return true; }
  if (target.dataset.sgEv) { resolveEventChoice(target.dataset.sgEv); return true; }
  if (target.dataset.sgSetLead !== undefined && sd.activeRun && !sd.activeRun.battle) {
    const idx = Number(target.dataset.sgSetLead);
    if (sd.activeRun.team[idx] && !sd.activeRun.team[idx].out) { sd.activeRun.activeIdx = idx; saveSnowgateData(); render(); }
    return true;
  }
  if (target.dataset.sgToggleBag && sd.activeRun) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) { sd.activeRun.showBagDrawer = !sd.activeRun.showBagDrawer; render(); }
    return true;
  }
  if (target.dataset.sgMoveSafe && sd.activeRun) {
    const run = sd.activeRun;
    if (run.safeBox.length >= sd.safeBoxSlots) { showSgToast('安全箱已满！'); return true; }
    const idx = run.bag.findIndex(x => x.id === target.dataset.sgMoveSafe);
    if (idx >= 0) { run.safeBox.push(run.bag.splice(idx, 1)[0]); saveSnowgateData(); render(); }
    return true;
  }
  if (target.dataset.sgMoveBag && sd.activeRun) {
    const run = sd.activeRun;
    if (run.bag.length >= sd.bagSlots) { showSgToast('随身行囊已满！'); return true; }
    const idx = run.safeBox.findIndex(x => x.id === target.dataset.sgMoveBag);
    if (idx >= 0) { run.bag.push(run.safeBox.splice(idx, 1)[0]); saveSnowgateData(); render(); }
    return true;
  }
  if (target.dataset.sgDropLoot && sd.activeRun) {
    const idx = sd.activeRun.bag.findIndex(x => x.id === target.dataset.sgDropLoot);
    if (idx >= 0) { sd.activeRun.bag.splice(idx, 1); saveSnowgateData(); render(); }
    return true;
  }
  if (target.dataset.sgExitAct && sd.activeRun) {
    const act = target.dataset.sgExitAct;
    const run = sd.activeRun;
    run.exitPrompt = false;
    if (act === 'extract') {
      finishRunSettlement('extract');
    } else if (act === 'save') {
      sd.savedRun = JSON.parse(JSON.stringify(run));
      sd.activeRun = null;
      saveSnowgateData();
      showSgToast(`💾 已保存第 ${sd.savedRun.map.floor} 层进度，可随时返回继续摸金！`);
    } else if (act === 'next') {
      const nextFloor = Math.min(4, run.map.floor + 1);
      if (run.map.floor >= sd.maxClearedFloor && sd.maxClearedFloor < 4) sd.maxClearedFloor = nextFloor;
      run.map = generateFloorGrid(nextFloor);
      run.erosion = Math.max(0, Math.round((run.erosion || 0) * 0.45));
      run.log.unshift(`🔥 跨入朱红鸟居直抵【第 ${nextFloor} 层 · ${run.map.themeName}】（深渊侵蚀缓降至 ${run.erosion}%）！`);
      saveSnowgateData();
      render();
    } else {
      render();
    }
    return true;
  }

  // 战斗交互
  if (target.dataset.sgSkill !== undefined) { useBattleSkill(Number(target.dataset.sgSkill)); return true; }
  if (target.dataset.sgUlt) { useTeamUltimate(target.dataset.sgUlt); return true; }
  if (target.dataset.sgBsub !== undefined) { sgUi.battleSubMenu = target.dataset.sgBsub; render(); return true; }
  if (target.dataset.sgSwitch !== undefined) { switchActiveMember(Number(target.dataset.sgSwitch)); return true; }
  if (target.dataset.sgCmd) { useHypnoCommand(target.dataset.sgCmd); return true; }
  if (target.dataset.sgItem) { useBattleItem(target.dataset.sgItem); return true; }
  if (target.dataset.sgFlee && sd.activeRun?.battle) {
    if (Math.random() < 0.65) {
      sd.activeRun.battle = null;
      sd.activeRun.log.unshift('🏃 瞅准破绽成功脱离遭遇战！');
      saveSnowgateData(); showSgToast('🏃 撤退成功！');
    } else {
      sd.activeRun.battle.logs.unshift('⚠️ 脱离失败，敌方趁势发动追击！');
      runEnemyTurn(); saveSnowgateData(); render();
    }
    return true;
  }

  // 结算双按钮
  if (target.dataset.sgWriteStory) { writeResultToTavernStory(); return true; }
  if (target.dataset.sgSkipStory) { sd.lastResult = null; sgUi.tab = 'camp'; saveSnowgateData(); render(); return true; }

  return false;
}

function bindEvents() {}
function onUnmount() { sgUi.battleSubMenu = ''; }

return {
  ensureSnowgateData,
  saveSnowgateData,
  renderSnowgate,
  handleClick,
  bindEvents,
  onUnmount,
};
