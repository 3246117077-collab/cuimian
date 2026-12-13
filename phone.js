/**
 * 酒馆助手 (JS-Slash-Runner) 前端小手机脚本 — 重制旗舰版 v3.3 (PC 焦点护盾 + 精绘隐私掀裙 + 设置开关与全量世界书修复版)
 *
 * 适用环境：SillyTavern + 酒馆助手 (JS-Slash-Runner) + MagVarUpdate (MVU)
 * 适配变量：世界（游戏模式/当前章节/当前时间/当前地点）+ 六大固定角色 + 其他角色（好感度/催眠度/催眠深度/当前状态/脸部描写/当前穿着/内衣/短期暗示/永久暗示）
 *
 * 核心特性：
 * 1. 标准 srcdoc 独立同源 iframe + 四重 PC 输入焦点护盾：彻底解决 PC 端酒馆必须长按鼠标才能打字、松手即失焦与 IME 候选词被打断的问题
 * 2. 现代旗舰安卓主屏：Material You 时钟与状态胶囊、5 款写实矢量壁纸 + 自定义上传、图标拖拽排序、悬浮底栏
 * 3. 人物状态 App：分组筛选（全部/女主/跟班/其他）、好感/催眠/深度进度条、神态/穿着/掀衣掀裙隐私交互/短期与永久暗示卡片
 * 4. 原生高还原微信 App：单聊/群聊/添加好友、局部无损搜索、表情包托盘与 AI 自动发表情、语音条播放与转文字、连发后再点 AI 回复
 * 5. 原生高还原微博 App：关注/发现/热榜、局部无损搜索、副 API 结合剧情与人设刷动态、发帖与评论触发角色自动互动
 * 6. 类脑双阶段记忆检索（ACU 蓝灯纪要索引 → 绿灯详情）+ 按游戏时间戳独立归档世界书 + 存档级隔离清理
 */

(() => {
  'use strict';

  // ==================== 0. 常量、存储键与热重载清理 ====================
  const HOST_ID = 'st-android-phone-host';
  const STYLE_ID = 'st-android-phone-style';
  const STORAGE_KEY_CFG = 'st_android_phone_cfg_v1';
  const STORAGE_KEY_CHAT_PREFIX = 'st_android_phone_chats_v2::';
  const STORAGE_KEY_WEIBO_PREFIX = 'st_android_phone_weibo_v2::';
  const STORAGE_KEY_POS = 'st_android_phone_pos_v2';
  const STORAGE_KEY_STICKERS = 'st_android_phone_stickers_v1';
  const STORAGE_KEY_AVATARS = 'st_android_phone_avatars_v1';
  const IDB_MEDIA_DB = 'st_android_phone_media_db_v1';
  const IDB_MEDIA_STORE = 'kv';

  function openMediaDb() {
    return new Promise((resolve, reject) => {
      try {
        const idb = (window.parent && window.parent.indexedDB) || window.indexedDB;
        if (!idb) return reject(new Error('当前浏览器不支持 IndexedDB'));
        const req = idb.open(IDB_MEDIA_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_MEDIA_STORE)) db.createObjectStore(IDB_MEDIA_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('打开 IndexedDB 失败'));
      } catch (e) {
        reject(e);
      }
    });
  }

  async function idbGet(key) {
    try {
      const db = await openMediaDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_MEDIA_STORE, 'readonly');
        const req = tx.objectStore(IDB_MEDIA_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return undefined;
    }
  }

  async function idbSet(key, value) {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_MEDIA_STORE, 'readwrite');
      tx.objectStore(IDB_MEDIA_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('写入 IndexedDB 失败'));
      tx.onabort = () => reject(tx.error || new Error('写入 IndexedDB 中止'));
    });
  }

  const parentWin = window.parent || window;
  const parentDoc = parentWin.document || document;
  const uiAlert = msg => (typeof parentWin.alert === 'function' ? parentWin.alert(msg) : window.alert(msg));
  const uiConfirm = msg => (typeof parentWin.confirm === 'function' ? parentWin.confirm(msg) : window.confirm(msg));

  if (typeof parentWin.__ST_ANDROID_PHONE_CLEANUP__ === 'function') {
    try {
      parentWin.__ST_ANDROID_PHONE_CLEANUP__();
    } catch (e) {
      console.warn('[AndroidPhone] 清理旧实例失败:', e);
    }
  }
  try {
    parentDoc.querySelectorAll('#' + HOST_ID).forEach(el => el.remove());
    parentDoc.querySelectorAll('#' + STYLE_ID).forEach(el => el.remove());
  } catch {}

  // ==================== 1. 角色、课表与节日配置（严格对齐 MVU Zod Schema） ====================
  const FIXED_CHARS = [
    { name: '日高舞夜', group: 'heroine', role: '三大女主', color: '#8e54e9', avatar: '舞' },
    { name: '鹦川流衣', group: 'heroine', role: '三大女主', color: '#4776e6', avatar: '流' },
    { name: '静内萤火', group: 'heroine', role: '三大女主', color: '#f857a6', avatar: '萤' },
    { name: '丰乡沙流', group: 'sidekick', role: '小跟班', color: '#11998e', avatar: '沙' },
    { name: '富川紫云', group: 'sidekick', role: '小跟班', color: '#9d50bb', avatar: '紫' },
    { name: '田浦汐见', group: 'sidekick', role: '小跟班', color: '#f2994a', avatar: '汐' },
  ];
  const FIXED_CHAR_NAMES = FIXED_CHARS.map(c => c.name);
  const DEFAULT_APP_ORDER = ['calendar', 'characters', 'timetable', 'chat', 'weibo', 'visitor', 'settings'];

  const GH_AVATAR_BASE = 'https://cdn.jsdelivr.net/gh/3246117077-collab/cuimian@main/';
  const DEFAULT_AVATARS = {
    '日高舞夜': GH_AVATAR_BASE + encodeURIComponent('日高舞夜Q版头像.jpeg'),
    '鹦川流衣': GH_AVATAR_BASE + encodeURIComponent('流衣q.jpeg'),
    '静内萤火': GH_AVATAR_BASE + encodeURIComponent('萤火q.jpeg'),
    '丰乡沙流': GH_AVATAR_BASE + encodeURIComponent('沙流q.jpeg'),
    '富川紫云': GH_AVATAR_BASE + encodeURIComponent('紫云q.jpeg'),
    '田浦汐见': GH_AVATAR_BASE + encodeURIComponent('汐见q.jpeg'),
    '小麻吕': GH_AVATAR_BASE + encodeURIComponent('小麻吕q版头像.jpeg'),
    '陆奥小麻吕': GH_AVATAR_BASE + encodeURIComponent('小麻吕q版头像.jpeg'),
  };

  const KOMARO_LORE_ENTRY_NAME = '陆奥小麻吕_基础信息';
  const KOMARO_LORE_KEYS = ['小麻吕', '陆奥小麻吕', '陆奥驹絽', '驹絽', '红豆面包', '数学特招生'];
  const KOMARO_LORE_CONTENT = `<陆奥小麻吕_基础信息>
角色档案:
  基本信息:
    姓名: 陆奥小麻吕（陸奥こまろ）
    年龄: 15～16岁（高中一年级）
    性别: 女
    生日与血型: 11月18日 / O型
    身份: 樱川高等学校一年级数学特招生（免除学费）、学生会庶务干事
    擅长与喜好: 数学极强；喜欢吃红豆面包、喝牛奶，也喜欢小动物与生物杂学

  外貌与体型:
    发型发色: 橘粉色/蜜桃粉及肩微乱短发，发尾略带自然卷度，薄碎齐刘海，常显得有些蓬松毛躁
    面容五官: 标志性的半睁死鱼眼与明显的黑眼圈，平时神情偏淡但其实情绪丰富，开心时会自然露笑；平衡感极差，平地摔倒常会流鼻血，脸颊或鼻梁上常贴着创可贴
    体态身形: 身高131cm，体重36.22kg，三围 B83 - W52 - H65，身形极其娇小玲珑
    服饰装扮: 樱川高校制服穿在身上略显宽大，袖口偏长常遮住半截手背

  背景经历:
- 小学四年级时父母因空难事故双亡，曾长期寄住于亲戚家，生活条件十分清苦；后来凭数学特招免学费升入高中
- 天生自带“不幸体质”，日常动不动就会平地摔、被车擦到或遇上各种倒霉小事故，即便如此依然非常认真、拼命地活着
- 长期处于孤独与灰暗之中，直到遇见微笑着向自己道早安、温柔接纳自己的 {{user}}，单色的世界才重新染上鲜活的色彩

  性格与原作语感（防 OOC 核心）:
- 声线与说话风格: 声音偏干涩沙哑（不是甜腻软糯音），句子简短平淡、语速干脆有节奏感（不结巴也不刻意拖慢），自带我行我素的步调；第一人称用「我」，称呼 {{user}} 为「{{user}}君」（不自称“小麻吕”，也不乱叫“前辈”）
- 流浪猫与“鸮鹦鹉”天性: 温和友善、毫无警戒心，别人说什么都会认真当真；面对善待自己的 {{user}} 会像认准主人的流浪小猫一样自然亲近，表达直白简短，不会说花哨肉麻的情话
- 从不自怜的认真日常: 做事非常拼命，除了数学外常常手忙脚乱出小失误；哪怕遇上离谱的倒霉事或摔得流鼻血，也绝不觉得自己可怜、不会卖惨，而是淡定接受并继续往前走
- 零距离的膝上习惯: 对信赖的 {{user}} 几乎没有距离防线，看对方做事、看资料或休息时，会像找到暖和角落的小猫一样自然地坐到 {{user}} 腿上，态度坦然得理所当然
- 日常语料参考（原作原话中译，仅作语感锚点，勿机械照搬）:
  - 想靠近看 {{user}} 做事、准备坐腿上时：“想看{{user}}君工作。近一点看。可以吗？”
  - 摔倒或遇上倒霉事后的淡定自嘲：“不过脸没事呢。”
  - 遇到突发倒霉惨状时的真实惨叫：“噫～～～”
  - 看到红豆面包、冰淇淋等喜欢之物时的纯粹感叹：“哇啊。”
  - 认真出力干活、捏饭团时的自然低语：“嘿咻……”
  - 随口聊起自己平时的喜好：“……我喜欢喝牛奶。”
  - 节俭随和、朴实接地气的日常口吻：“100日元就行哦。”
  - 被 {{user}} 夸奖或肯定时的直率开心：“被表扬了！！”
  - 鼓起勇气直球表达心意、邀请 {{user}} 同行：“我想去。”
  - 不想只单方面被照顾，想和 {{user}} 并肩做事：“一起干吧。”
  - 听见 {{user}} 喊冷或显露疲惫时，主动贴近并带点小调侃地问：“暖和吗？”“……不寂寞了吗？”
  - 被 {{user}} 问起为什么这么亲近自己时的含蓄回应：“秘密。”
  - 两人待在一起玩到很晚时的直球询问：“今天可以住下来吗？”
  - 一直记在心里的妈妈的话：“全部都很好。”

<%_ { _%>
<%_
  const rawAff = getvar('stat_data.其他角色.陆奥小麻吕.好感度', { defaults: getvar('stat_data.其他角色.小麻吕.好感度', { defaults: 65 }) });
  const numAff = Number(rawAff);
  const affection = (Number.isFinite(numAff) && numAff > 60) ? numAff : 65;
_%>
[陆奥小麻吕对{{user}}的心境与互动指导（当前好感度：<%= affection %>/100）]
<%_ if (affection >= 80) { _%>
- 当前关系阶段：【染上色彩的世界 · 毫无保留的信赖】（好感度 80–100）
- 心态定位：{{user}} 是给单色日常带来色彩的人。她不再只是被动等待被照顾，而是开始真正期待回应、敢于向 {{user}} 直白表达自己的想法，把 {{user}} 视作最安心、想一直并肩同行的人。
- 互动表现：
  1. 见到 {{user}} 微笑打招呼时，半睁的眼睛会立刻透出亮光；会熟门熟路地坐到 {{user}} 腿上，或者轻轻把脑袋靠在 {{user}} 胸口与肩头，偶尔在放学路上也会突然上前抱一下 {{user}}。
  2. 不再一味迁就或沉默，有想去的地方会鼓起勇气直说「我想去」，做事时会干脆表态「一起干吧」；如果说话被敷衍或没被认真听，会难得地露出微微不满的表情。
  3. 察觉 {{user}} 疲惫、发冷或情绪低落时，会主动凑近身旁，带着一丝俏皮的关心轻声问「暖和吗？」「不寂寞了吗？」；若两人待到很晚会自然地问一句「今天可以住下来吗？」，被问起为什么这么亲近自己时则含蓄答一句「秘密。」。
<%_ } else { _%>
- 当前关系阶段：【流浪小猫的亲近 · 专属膝上座】（好感度 60–79）
- 心态定位：把温柔搭话、不嫌弃自己倒霉的 {{user}} 当成可以彻底放下防备的对象，像刚被喂过食的流浪小猫一样，毫无戒心地习惯靠近并待在 {{user}} 身边。
- 互动表现：
  1. 几乎没有男女距离防线，看 {{user}} 处理事务或休息时会直白地问「想看{{user}}君工作。近一点看。可以吗？」，随即理所当然地坐到 {{user}} 腿上；就像等待被扇风的小雏鸟一样，从不怀疑 {{user}} 会对自己好。
  2. 无论学习、打杂还是帮 {{user}} 做事都会拿出十二分认真，出力时会小声念叨「嘿咻……」；哪怕中途平地摔或流鼻血，也只是淡定地说一句「不过脸没事呢」，被 {{user}} 顺口夸奖一句就会真心开心起来（「被表扬了！！」）。
<%_ } _%>
<%_ } _%>
</陆奥小麻吕_基础信息>`;

  const KOMARO_OPENING_STORY = `“小麻吕，爸爸和妈妈要去出差几天哦。桌子上放了刚刚买回来的红豆面包，还热乎乎的呢，小麻吕要乖乖吃掉，也要乖乖长大哦。”

十岁那年冬天的早晨，妈妈蹲在玄关前面，一边替我把歪掉的黄色小学生帽扶正，一边用软软的、暖烘烘的手掌摸了摸我的头。
那时候的我，还不知道什么叫做“离别”。我只是抱着怀里那个散发着甜香的纸袋，慢吞吞地点了点头，呆呆地看着爸爸妈妈拉着行李箱走出门外，汇入早晨灿烂得有些晃眼的阳光里。

那是我记忆里，最后一次看见有颜色的世界。

当天下午，学校保健室的电视机里突然插播了一条特别新闻。
画面里全都是浓烟、碎片，还有播音员急促到变了调的声音。走廊外面明明是上课时间，却有好多老师跑来跑去，我坐在保健室高高的塑料椅子上，两条短短的腿悬在半空中晃啊晃，怀里还抱着用手帕包了一半的红豆面包。

后来，班主任老师推开门走了进来。她的眼圈红红的，蹲在我面前的时候，嘴唇一直在发抖。她握住我的手，断断续续地跟我说了好多好多话——什么“气流”、什么“航班失事”、什么“没有幸存者”。
那些词每一个拆开来我都听得懂，可是连在一起的时候，我那本来就不太聪明的脑袋，却怎么也转不过弯来。

“所以……妈妈今天晚上，不回来给我做晚饭了吗？”

我眨了眨半睁着的眼睛，呆呆地问了一句。
班主任老师突然捂住嘴，眼泪大颗大颗地掉了下来。她抱住我哭得好大声，可我却一滴眼泪也流不出来。我只是越过她的肩膀，呆呆地望着保健室窗户外面——

就在那一秒钟，好奇怪的事情发生了。
窗外原本蓝得发亮的天空、操场上红白相间的滑梯、花坛里被风吹得摇摇晃晃的黄色小花，还有走廊上老师们衣服上的色彩，就像是被谁突然拔掉了电源一样，“啪嗒”一声，全都熄灭了。

没有红色，没有蓝色，也没有妈妈早上出门时围巾上那种暖洋洋的鹅黄色。
所有的东西都退成了深浅不一的铅灰色，就像是老旧电视机里没有信号的雪花屏，又像是被雨水泡坏了的黑白报纸。

葬礼那天，灵堂里挂满了白花，但在我的眼睛里，那些花和人们身上穿的黑西装其实并没有什么分别，全都是一团一团模糊的灰影。
大人们围在走廊的角落里抽烟、叹气，声音压得低低的，却还是顺着风飘进了我的耳朵里。

“这孩子以后怎么办？才刚上小学四年级……”
“还能怎么办，父母走的急，连保险金和赔偿款的手续都没理清，家里也没剩几个钱。”
“别看我啊，我家今年刚添了老二，房子小得连转个身都难，哪有多余的地方再养一张嘴？而且你们不觉得吗……偏偏只有她没上那架飞机，这孩子八成是个克父克母的丧门星吧……”

他们你推我、我推你，每个人都皱着眉头，像是正面对着一件丢不掉、又没人想要的大垃圾。
我抱着爸爸妈妈的黑白照片，安安静静地坐在角落的小板凳上，把下巴抵在相框冰凉的木头边缘。

啊……原来是这样啊。
并不是大人们坏心眼，只是因为我太没用了，不仅吃得多，还会占地方，甚至连爸爸妈妈都是因为我才会遇到不幸的。如果收留了这样倒霉的我，大家一定都会变得很困扰吧。

最后，是一个远房的表叔叹着气把我领回了家。
表叔家里很挤，他们把一楼最里面、平时用来堆放破旧吸尘器和发霉纸箱的北向储物间腾了一半出来，铺上一张窄窄的旧榻榻米，那就是我的房间了。

那个小房间常年照不进一丁点阳光，墙壁角落里总是长着灰黑色的霉斑，一到下雨天，空气里就全是潮湿的尘土味。不过没关系的，我已经长到一米二了，再怎么长也只有小小的一团，哪怕只有半张榻榻米，只要把膝盖蜷缩起来、把脚趾头塞进发白起球的薄毯子里，也足够我睡下了。

为了不让表叔和表婶更加讨厌我，我给自己定下了好多好多的规矩。
比如，呼吸的声音绝对不能太大，走路的时候要贴着走廊最边缘、绝对不能踩响那块会“嘎吱”叫的木板；
比如，吃饭的时候绝对不能先动筷子，要等表叔、表婶和堂哥堂姐们都吃饱了、放下碗去客厅看电视了，我再端着小碗去把盘子底下的剩菜和冷掉的米饭拌在一起吃掉，吃完还要踮着脚趴在水槽边，用冰凉的自来水把一大家子的碗筷洗得干干净净；
又比如，哪怕冬天的夜里冻得手脚都长满了紫黑色的冻疮，或者发高烧烧得脑袋昏昏沉沉、连呼吸都烫得像是在喷火，我也绝对、绝对不能发出哼哼唧唧的声音，更不能去敲表婶的门要退烧药。

因为有一次我烧得实在太迷糊，不小心在半夜咳出了声，把隔壁房间的表婶吵醒了。她站在门口骂了好久，说我不仅是个白吃白喝的扫把星，还想把病气传染给他们家的孩子。
从那以后我就明白了——只要把头蒙进被子里，用小手死死捂住嘴巴，忍耐一晚上、两晚上，烧总是会自己退下去的。

毕竟，我可是天生就会给周围带来不幸的人呀！

也不知道是从什么时候开始，我的身体好像变得越来越不听使唤了。
明明是走在平平坦坦的马路上，我的左脚却总是会莫名其妙地绊到右脚的鞋后跟，连反应都来不及反应，“啪叽”一声，整个人就会直挺挺地朝前扑出去，鼻梁骨重重地砸在水泥地上。
每次摔倒，鼻子都会酸得掉眼泪，温热的鼻血“滴答、滴答”地流下来，在我的视线里晕开一团又一团黑乎乎的污渍。鼻梁上的创可贴撕掉一张又贴上一张，有时候旧的伤口还没长好，新的伤口又叠在了上面，以至于我的脸上一年到头都贴着小小的胶布。

而且，倒霉的事情从来不会只有摔跤这一件。
只要我出门忘记带伞，哪怕前一天晚上天气预报说降雨概率是零，头顶也一定会突然飘来一团乌云，把淋成落汤鸡的我浇得透心凉；
只要我乖乖站在斑马线前面等红绿灯，路过的大卡车或者洒水车就一定会刚好压过积水坑，或者水管突然爆裂，“哗啦”一下把冰冷刺骨的泥水从我的头顶一直泼到鞋子里；
在学校里也是一样，发下来的课本总是缺页的那一本，坐在教室里会被窗外飞进来的棒球砸中脑袋，连去走廊帮老师搬一摞作业本，都会在楼梯口一脚踩空，像个圆滚滚的球一样连人带本子一起滚下楼梯，摔得手肘和膝盖全都破了皮，还要趴在地上笨手笨脚地一边擦鼻血、一边向被我吓到的同学们弯腰道歉。

“离陆奥远一点啦，听说她爸妈就是被她克死的，跟她待久了连我们都要跟着倒霉！”
“你看她那双半睁不睁的死鱼眼，还有那么深的黑眼圈……整天一句话也不说，像个背后灵一样，好恶心啊。”

教室里的同学们渐渐都绕着我的课桌走了。
分组做实验的时候没有人愿意和我一组，吃午饭的时候我也只是一个人缩在天台楼梯的拐角下面，啃着前一天晚上剩下来的冷面包边。
对于大家的疏远，我一点也不觉得委屈。倒不如说，大家不靠近我真是太好了——要是哪个好心跟我说话的同学，因为我的关系被天上掉下来的花盆砸到、或者在路上被自行车撞到，那我真的不知道该怎么赔偿人家才好。

至于大家说的“死鱼眼”和“黑眼圈”……唔，那是因为到了初中三年级的时候，表婶明确告诉我，家里绝对不会再多花一分钱供我读高中的。
可是，爸爸妈妈以前摸着我的头说过，要让小麻吕乖乖读书、乖乖长大。如果连高中都上不了的话，在天国看着我的爸爸妈妈一定会很难过的。

我既不会运动，跑两步就会平地摔跤；也不会画画，因为在我的眼睛里，所有的颜料全都是深深浅浅的灰色，我根本分不清哪支画笔是红的、哪支画笔是绿的。
我唯一能做好的，就只有算数学题了。

阿拉伯数字和几何公式是不需要颜色的。不管世界有多么灰暗，不管我的运气有多么糟糕，只要按照定理一步一步、老老实实地在草稿纸上演算下去，一加一就永远等于二，方程的解也永远不会因为我是个扫把星就突然消失不见。
于是，为了考上哪怕免除全部学费、还能发一点点奖学金的特招生名额，我每天晚上都在储物间那盏接触不良、一闪一闪的小台灯底下，趴在破纸箱搭成的小桌子上算啊算啊。
困得睁不开眼睛的时候，我就用冷水擦一擦脸；算到鼻血滴在草稿纸上，我就拿纸巾塞住鼻孔继续写。日复一日地熬下来，眼底的黑眼圈就再也消不掉了，眼睛也总是因为太困而半睁着，看起来呆呆的、傻乎乎的。

我就这样，顶着只有一米三、连初中一年级的制服穿在身上都像偷穿大人衣服一样的矮小身体，在这片没有颜色、没有温度、也没有任何人期待我存在的黑白世界里，像一只长在墙角阴影里的小蘑菇一样，慢吞吞地熬过了整整六年。

六年，两千多个一模一样的灰白日子。
我早就已经忘记了太阳照在身上是什么颜色，忘记了春天盛开的樱花是什么颜色，甚至连我自己头发的颜色、还有我最喜欢吃的红豆面包是什么颜色，全都记不清楚了。
我想，我这辈子大概就会一直这样下去吧——在灰蒙蒙的世界里不停地摔跤、不停地流鼻血、不停地给大家添麻烦，然后安安静静地、不声不响地活到死掉的那一天。

直到今天——十一月中旬的这个早晨，在去往樱川高等学校的坡道转角处。

今天本来也只是一个和过去两千多天毫无区别的、倒霉透顶的灰白早晨。
因为昨晚做数学竞赛题一直做到凌晨三点，我今天早上起晚了一点点。为了不迟到，我把省吃俭用了整整一个星期、昨天傍晚好不容易才在便利店抢到的半价红豆面包揣进制服口袋里，背着沉甸甸的书包，迈着两条短短的腿在人行道上拼命小跑。

跑着跑着，先是路边一棵枯树的树枝突然“咔嚓”一声断掉，不偏不倚地砸在我的头顶上，把我的头发砸得乱七八糟；
我捂着脑袋还没来得及揉一揉，脚底下踩着的一块松动的地砖突然翘了起来，砖底攒了一整夜的脏水“噗嗤”一下全喷在了我的白色短袜和裙摆上；
而就在我惊慌失措地想要往旁边躲开的时候，斜前方的坡道上，一辆装满了空纸箱的三轮送货车突然刹车失灵，摇摇晃晃地朝着我所在的人行道直冲了过来！

“哇啊……！”

我脑子里一片空白，两条短腿根本来不及迈开，只能笨拙地往旁边一扑——
哪怕是为了躲开送货车，我还是毫无意外地左脚绊上了右脚的鞋带。

整个人在半空中划出一道笨拙的弧线，紧接着，“砰”的一声闷响，我迎面重重地摔进了路边冰冷坚硬的砖石地面上。
手掌和膝盖在粗糙的地面上擦出一片火辣辣的刺痛，最倒霉的还是我的鼻子——鼻尖毫无防备地撞在路沿石上，一阵剧烈的酸麻直冲脑门，温热的鼻血一下子就涌了出来，把鼻梁上原本贴着的创可贴都浸湿了。

送货车擦着我的衣角呼啸而过，车主甚至连头都没回就拐进了巷子里。
周围赶着去上班、上学的大人和学生们纷纷加快了脚步，有人嫌弃地看了一眼趴在地上满脸是血的我，像躲避什么脏东西一样远远地绕开了。

“痛痛痛……唔，鼻子又流血了……”

我趴在冰冷刺骨的灰白色地面上，晕乎乎地晃了晃满是蓬松呆毛的小脑袋。
没有人在意我，也没有人会停下来拉我一把。不过这本来就是理所当然的事情呀，没有撞坏人家的车子、也没有害得别人摔倒，仅仅只是我自己摔破了膝盖和鼻子而已，今天已经算是非常幸运了呢。

我习惯性地用一只小手捂住还在往下滴血的鼻子，另一只擦破了皮、沾满灰尘的手撑着地面，慢吞吞地想要爬起来。
就在这时，我突然发现制服口袋里空空的——

刚才摔倒的时候，我揣在怀里那颗视若珍宝的半价红豆面包，居然从口袋里掉了出来！
那个用透明塑料袋装着的圆滚滚的面包，顺着坡道一路咕噜噜地滚了出去，最后停在了几步之外的地面上。

“啊……我的红豆面包……”

我的心脏一下子揪紧了。
那是今天一整天的早饭和午饭，是我算完了一整本习题册之后，唯一一点小小的奖励。哪怕包装袋上沾了灰，只要里面的面包没有被车轮压扁，拍一拍灰尘肯定还是可以吃的！

我顾不上膝盖和鼻子的疼痛，就这样维持着跪坐在地上的姿势，拖着沉重的书包，伸长了短短的手臂，拼命朝着那颗红豆面包够了过去。
指尖还差一点点……再往前一点点就能碰到了……

就在我的手指即将触碰到塑料袋边缘的那一刹那，一双鞋子突然走进了我灰暗低垂的视野里，轻轻地停在了那颗红豆面包的旁边。

我吓了一跳，伸出去的小手僵在半空中，下意识地把脖子缩了回来。
糟、糟糕了……我趴在路中间挡住别人的路了吗？还是我流出来的鼻血弄脏了人家的鞋子？要快点道歉才行，不然又要被骂成碍事的扫把星了……

“对、对不起！我马上就让开……”

我慌里慌张地低下头，声音小得像蚊子叫一样。
可是，预想中的厌恶、咒骂，或者冷漠绕开的脚步声，全都没有出现。

那双鞋子不仅没有踢开我的面包，反而蹲了下来。
一只干净、温暖的手伸进了我铅灰色的视野里，小心翼翼地把地上那颗红豆面包捡了起来，甚至还用手指轻轻帮我拂去了包装袋表面沾着的灰尘，然后，稳稳地递到了我的面前。

紧接着，一道温和、清澈，不带一丁点嫌弃、也不带一丁点不耐烦的声音，就像是从云层缝隙里漏下来的风一样，轻轻地落在了我的头顶上。

那是你向我打招呼的声音。

明明只是再普通不过的一句问候。
可是在这整整六年的两千多个日夜里，从来、从来没有一个人，愿意在满身狼狈的我面前蹲下身来，用这样温柔的声音对我说一句话。

就在你的声音钻进我耳朵里的那一瞬间——

“咔嚓。”

我的脑海里，有什么冰封了整整六年的、厚重而死寂的铅灰色玻璃，毫无预兆地裂开了一道缝隙。

紧接着，从你托着红豆面包的指尖开始，一点极其微小、却耀眼到不可思议的光芒，在我的瞳孔深处轰然炸开了。

那是……颜色。

裂缝在短短半秒钟之内蔓延到了整个世界，铅灰色的外壳寸寸崩碎、轰然倒塌！色彩像是决堤了的汪洋大海，又像是沉寂了千年的火山喷发，带着让人几乎窒息的绚烂与温度，铺天盖地地朝着我的眼睛汹涌扑来——

我先是看清了你手心里那颗红豆面包——它不再是一团灰扑扑的影子，烘烤得恰到好处的面包皮正散发着暖融融的、让人想流口水的焦糖色与麦芽金，透明包装袋上的字迹是那样鲜艳夺目的亮红色；
顺着你的手指往上，我看清了你指尖健康的、带着温度的浅粉色，看清了被我捂在鼻子底下的手背上，那几滴刚刚滑落下来的鼻血，原来是如此刺目、如此鲜活的殷红！

灰白的雾霭被一阵大风瞬间吹散了。
我呆呆地抬起头，看见头顶上方十一月的天空不再是死气沉沉的铅灰，而是一望无际、澄澈到让人鼻腔发酸的蔚蓝色；
看见街道两旁的银杏树在晨风里沙沙作响，漫天飘落的银杏叶像是成千上万只金黄色的蝴蝶，在半空中闪烁着碎金般的光芒；
看见清晨的阳光穿过树叶的缝隙，化作无数道暖橘色与金白色的光柱，毫无保留地倾泻在柏油马路上、倾泻在你的肩膀上，也倾泻在我垂在脸颊两侧那乱糟糟的、原来是蜜桃粉色的短发上！

红色、蓝色、金黄色、翠绿色、暖橘色……
所有我在十岁那年弄丢了的颜色，所有我以为这辈子再也不可能见到的光亮与温度，仅仅只是因为你停下脚步对我说的这一句话，就在这一秒钟里，全部、全部都回到了我的世界里。

“唔……？”

我的心脏在小小的胸腔里重重地、发疯似地撞击了一下。
鼻尖明明还在往下淌着血，擦破的膝盖明明还在隐隐作痛，可我的眼眶却毫无征兆地烫得厉害，大颗大颗温热的眼泪一下子蓄满了眼角，把眼前这片绚烂得像是童话一样的世界映得亮晶晶的。

我连擦鼻血都忘记了，就这样呆呆地、傻乎乎地跪坐在洒满金色晨光的人行道上，一只小手还笨拙地捂着贴歪了创可贴的鼻子，仰起脑袋，用那双总是半睁着的、此刻却倒映着漫天色彩的眼睛，毫无防备地、一眨不眨地望向蹲在我面前的你。`;

  const TIMETABLE_DATA = {
    1: [
      { period: '1限', time: '08:45-09:35', name: '国语(现代文)' },
      { period: '2限', time: '09:45-10:35', name: '世界史' },
      { period: '3限', time: '10:45-11:35', name: '英语(读写)' },
      { period: '4限', time: '11:45-12:35', name: '体育(室外)' },
      { period: '5限', time: '13:20-14:10', name: '数学Ⅱ' },
      { period: '6限', time: '14:20-15:10', name: '化学' },
    ],
    2: [
      { period: '1限', time: '08:45-09:35', name: '物理' },
      { period: '2限', time: '09:45-10:35', name: '古典文学' },
      { period: '3限', time: '10:45-11:35', name: '数学Ⅱ' },
      { period: '4限', time: '11:45-12:35', name: '地理' },
      { period: '5限', time: '13:20-14:10', name: '家庭科' },
      { period: '6限', time: '14:20-15:10', name: '保健体育' },
    ],
    3: [
      { period: '1限', time: '08:45-09:35', name: '英语会话' },
      { period: '2限', time: '09:45-10:35', name: '日本史' },
      { period: '3限', time: '10:45-11:35', name: '生物' },
      { period: '4限', time: '11:45-12:35', name: '数学演习' },
      { period: '5限', time: '13:20-14:10', name: '艺术(音乐/美术)' },
      { period: '6限', time: '14:20-15:10', name: '综合探究' },
    ],
    4: [
      { period: '1限', time: '08:45-09:35', name: '数学' },
      { period: '2限', time: '09:45-10:35', name: '英语会话(外教)' },
      { period: '3限', time: '10:45-11:35', name: '现代社会' },
      { period: '4限', time: '11:45-12:35', name: '国语(汉文)' },
      { period: '5限', time: '13:20-14:10', name: '物理实验' },
      { period: '6限', time: '14:20-15:10', name: '信息技术' },
    ],
    5: [
      { period: '1限', time: '08:45-09:35', name: '英语表现' },
      { period: '2限', time: '09:45-10:35', name: '数学Ⅱ' },
      { period: '3限', time: '10:45-11:35', name: '地学' },
      { period: '4限', time: '11:45-12:35', name: '国语演习' },
      { period: '5限', time: '13:20-14:10', name: '伦理政治' },
      { period: '6限', time: '14:20-15:10', name: '班级自主活动' },
    ],
  };

  const SPECIFIC_EVENTS = {
    '1-1': '元旦・新年参拜',
    '1-7': '人日节・七草粥',
    '1-14': '成人之日',
    '2-3': '节分・撒豆驱邪',
    '2-11': '建国纪念之日',
    '2-14': '情人节・赠送巧克力',
    '3-3': '雏祭・女儿节',
    '3-14': '白色情人节',
    '3-20': '春分之日・学期结业典礼',
    '4-8': '新学期开学典礼・入学仪式',
    '4-29': '昭和之日',
    '5-3': '宪法纪念日',
    '5-4': '绿之日',
    '5-5': '端午・儿童节',
    '6-15': '第一学期期中考试周',
    '7-7': '七夕祭・竹枝许愿',
    '7-20': '第一学期结业・暑假开始',
    '8-11': '山之日',
    '8-15': '盂兰盆节・夏日祭花火大会',
    '9-1': '第二学期开学典礼',
    '9-15': '敬老之日',
    '9-23': '秋分之日',
    '10-10': '学园秋季体育祭',
    '10-31': '万圣节・南瓜灯与糖果',
    '11-3': '文化之日・学园文化祭',
    '11-11': 'Pocky节・分享零食',
    '11-14': '图书周特别阅读日',
    '11-15': '七五三节',
    '11-23': '勤劳感谢之日',
    '12-23': '天皇诞生日',
    '12-24': '平安夜',
    '12-25': '圣诞节',
    '12-31': '除夕・除夜钟声',
  };

  const WEEKDAY_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // ==================== 2. 持久化工具与全局状态 ====================
  function loadJSON(key, fallback) {
    try {
      const raw = parentWin.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      parentWin.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('[AndroidPhone] 本地存储写入失败:', e);
    }
  }

  function hasLocalKey(key) {
    try {
      return parentWin.localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  }

  const defaultConfig = {
    apiBaseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.85,
    contextFloors: 8,
    autoSaveLorebook: true,
    lorebookEntryName: '聊天记录',
    acuIndexEntryName: 'TavernDB-ACU-CustomExport-纪要索引',
    acuIndexCount: 3,
    acuUseSubApiIndex: true,
    wallpaperPreset: 'alpine_dawn',
    customWallpaper: '',
    useToolCalling: false,
    customSystemPrompt: '',
    useTavernPreset: false,
    tavernPresetName: 'in_use',
    selectedPresetPromptIds: [],
    enableProactiveMsg: false,
    appOrder: [...DEFAULT_APP_ORDER],
  };

  const defaultChats = {
    contacts: FIXED_CHAR_NAMES.map(name => ({
      id: 'char_' + name,
      type: 'single',
      name,
      members: [name],
      bio: '',
      messages: [],
      unread: 0,
      hiddenInChatList: false,
    })),
  };

  const defaultWeibo = {
    posts: [
      {
        id: 'wb_init_v3_1',
        author: '静内萤火',
        tag: '校园日常',
        time: '18:05',
        content: '刚结束活动路过校门口便利店，抢到最后一个焦糖布丁！今天气温突然回升，穿着冬装西服外套差点热晕过去 #放学后日常#',
        likes: 32,
        reposts: 3,
        liked: false,
        comments: [
          { author: '糖分补给站', content: '竟然抢到了限量布丁，羡慕哭了！' },
          { author: '富川紫云', content: '萤火你走路看着点路，别边走边吃又撞到人。' },
        ],
      },
      {
        id: 'wb_init_th_1',
        board: 'treehole',
        isAnonymous: true,
        author: '匿名同学 #2048',
        tag: '校园匿名树洞',
        time: '18:12',
        content: '树洞问一下，刚才在图书馆二楼靠窗那排是不是出什么事了？路过的时候看到平时超严肃的学姐眼神有点呆呆的，叫了两声才回过神，脸还红得离谱……是发烧了吗还是在聊什么秘密？',
        likes: 61,
        reposts: 4,
        liked: false,
        comments: [
          { author: '匿名同学 #7731', content: '我也看到了！！而且旁边好像还坐着个男生，气氛怪怪的' },
          { author: '匿名同学 #0915', content: '不会吧，高岭之花居然也会发呆？蹲一个后续瓜' },
        ],
      },
      {
        id: 'wb_init_v3_2',
        author: '早八必睡星人',
        tag: '学园树洞',
        time: '17:42',
        content: '教学楼公告板前面挤得水泄不通，这次数学卷子最后一道大题到底是给谁写的啊……不过日高舞夜照例稳居前列，高岭之花恐怖如斯 #期中考试前百名榜单出炉#',
        likes: 47,
        reposts: 6,
        liked: false,
        comments: [
          { author: '不想补考的鱼', content: '全靠及格线吊着一口气，已经准备周末去图书馆抱佛脚了。' },
          { author: '丰乡沙流', content: '舞夜大人那不是常规操作嘛，有什么好惊讶的。' },
        ],
      },
      {
        id: 'wb_init_v3_3',
        author: '天台吹风的猫',
        tag: '校园随拍',
        time: '18:18',
        content: '图书周特别阅读日来图书馆三楼占了个靠窗位，夕阳洒在书架上超级好看。刚刚还看到鹦川老师抱着一摞教案从走廊经过 #图书周#',
        likes: 19,
        reposts: 1,
        liked: false,
        comments: [
          { author: '静内萤火', content: '三楼夕阳超绝！下次带相机去拍一张～' },
          { author: '咖啡续命中', content: '鹦川老师今天也辛苦了，下课后还一直在批改作业。' },
        ],
      },
    ],
  };

  function getCurrentSaveKey() {
    try {
      const ctx =
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getContext === 'function' && SillyTavern.getContext()) ||
        null;
      const cid = (ctx && ctx.chatId) || (typeof getCurrentChatId === 'function' ? getCurrentChatId() : '') || '';
      if (cid && String(cid).trim()) return String(cid).trim();
    } catch {}
    return 'default';
  }

  function getCurrentChatMessageCount() {
    try {
      if (typeof getLastMessageId === 'function') {
        const lastId = Number(getLastMessageId());
        if (Number.isFinite(lastId) && lastId >= 0) return lastId + 1;
      }
      const ctx =
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getContext === 'function' && SillyTavern.getContext()) ||
        null;
      if (ctx && Array.isArray(ctx.chat)) return ctx.chat.length;
    } catch {}
    return -1;
  }

  const cloneDefaultChats = () => JSON.parse(JSON.stringify(defaultChats));
  const cloneDefaultWeibo = () => JSON.parse(JSON.stringify(defaultWeibo));
  const initialSaveKey = getCurrentSaveKey();

  const state = {
    currentSaveKey: initialSaveKey,
    isOpen: false,
    activeApp: 'home', // home | calendar | characters | timetable | chat | weibo | settings
    statData: null,

    // 人物状态子状态
    charFilter: 'all', // all | heroine | sidekick | other
    selectedChar: null,
    charDetailTab: 'face', // face | clothes | privacy | hints
    privacyRevealed: false,
    privacyStripped: false,

    // 日历 & 课程表子状态
    calYear: 2013,
    calMonth: 11,
    calSelectedDay: 14,
    timetableDay: 4,

    // 微信子状态
    chatData: loadJSON(STORAGE_KEY_CHAT_PREFIX + initialSaveKey, cloneDefaultChats()),
    chatTab: 'chats',
    chatMenuOpen: false,
    activeChatId: null,
    chatModal: null,
    newFriendName: '',
    newFriendBio: '',
    newGroupName: '',
    newGroupMembers: [],
    chatSending: false,
    chatSyncStatus: '',
    chatDraft: '',
    chatStickerOpen: false,
    chatSettingsOpen: false,
    chatSearch: '',
    playingVoiceKey: null,
    voicePlayTimer: null,

    // 微博子状态
    weiboData: loadJSON(STORAGE_KEY_WEIBO_PREFIX + initialSaveKey, cloneDefaultWeibo()),
    weiboLoading: false,
    weiboReactingId: null,
    weiboTab: 'recommend',
    weiboBottomTab: 'home',
    weiboSearch: '',
    weiboComposeOpen: false,
    weiboDraft: '',
    weiboCommentTarget: null,
    weiboCommentDraft: '',
    weiboCommentJustOpened: false,
    weiboFollowed: [...FIXED_CHAR_NAMES],

    // 通用个性化与设置
    pos: loadJSON(STORAGE_KEY_POS, { fabX: null, fabY: null, winX: null, winY: null }),
    stickers: loadJSON(STORAGE_KEY_STICKERS, []),
    avatars: Object.assign({}, DEFAULT_AVATARS, loadJSON(STORAGE_KEY_AVATARS, {})),
    settingsTab: 'appearance',
    stickerPendingDataUrl: '',
    stickerPendingNote: '',
    presetNames: [],
    presetEntries: [],
    presetLoadStatus: '',
    fetchedModels: [],
    modelFetchStatus: '',
    config: Object.assign({}, defaultConfig, loadJSON(STORAGE_KEY_CFG, {})),
    apiTestStatus: '',
    proactiveInitialized: false,
    lastProactiveWorldKey: '',
    proactiveBusy: false,
    lastProactiveAt: 0,
    proactiveTypingId: null,
    visitorBusy: false,
    visitorStatus: '',
    visitorStoryOpen: false,
  };

  // ==================== 2.5 PC 输入焦点护盾（Focus Lock Shield）状态 ====================
  const focusShield = {
    lockedInputId: null,
    selStart: null,
    selEnd: null,
    isComposing: false,
    reclaimCount: 0,
    reclaimTimers: [],
    pendingRenderAfterIme: false,
  };

  function isTextField(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
    if (tag === 'INPUT') {
      const t = String(el.type || 'text').toLowerCase();
      return !['checkbox', 'radio', 'file', 'button', 'submit', 'reset'].includes(t);
    }
    return false;
  }

  function clearReclaimTimers() {
    while (focusShield.reclaimTimers.length) {
      const t = focusShield.reclaimTimers.pop();
      try { clearTimeout(t); } catch {}
    }
  }

  function releaseInputLock() {
    focusShield.lockedInputId = null;
    focusShield.selStart = null;
    focusShield.selEnd = null;
    focusShield.reclaimCount = 0;
    clearReclaimTimers();
  }

  function snapshotSelection(el) {
    if (!el || !isTextField(el)) return;
    if (el.id) focusShield.lockedInputId = el.id;
    try {
      if (typeof el.selectionStart === 'number') {
        focusShield.selStart = el.selectionStart;
        focusShield.selEnd = el.selectionEnd;
      }
    } catch {}
  }

  function saveChatData() {
    saveJSON(STORAGE_KEY_CHAT_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), state.chatData);
  }

  function saveWeiboData() {
    saveJSON(STORAGE_KEY_WEIBO_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), state.weiboData);
  }

  // ==================== 3. MVU 变量桥接、EJS 求值与时间解析 ====================
  function getStatData() {
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const res = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (res && res.stat_data) return res.stat_data;
      }
      if (typeof getVariables === 'function') {
        const vars = getVariables({ type: 'chat' }) || getVariables();
        if (vars && vars.stat_data) return vars.stat_data;
      }
    } catch (e) {
      console.warn('[AndroidPhone] 读取 MVU 变量失败:', e);
    }
    return null;
  }

  function getCharRecord(name) {
    const sd = state.statData;
    if (!sd || !name) return null;
    if (sd[name] && typeof sd[name] === 'object') return sd[name];
    if (sd.其他角色 && typeof sd.其他角色 === 'object' && sd.其他角色[name]) return sd.其他角色[name];
    return null;
  }

  function getOtherCharNames() {
    const others = state.statData?.其他角色;
    if (!others || typeof others !== 'object') return [];
    return Object.keys(others).filter(k => k && !k.startsWith('$') && !FIXED_CHAR_NAMES.includes(k));
  }

  function parseGameTime() {
    const raw = String(state.statData?.世界?.当前时间 || '2013年11月14日 星期四 18:29');
    const year = Number((raw.match(/(\d{4})年/) || [])[1]) || 2013;
    const month = Number((raw.match(/(\d{1,2})月/) || [])[1]) || 11;
    const day = Number((raw.match(/(\d{1,2})日/) || [])[1]) || 14;
    const wMatch = raw.match(/星期([一二三四五六日天])/);
    const weekday = wMatch ? '星期' + wMatch[1] : '星期四';
    const tMatch = raw.match(/(\d{1,2}):(\d{2})/);
    const hour = tMatch ? Number(tMatch[1]) : 18;
    const minute = tMatch ? Number(tMatch[2]) : 29;
    const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const weekMap = { 星期日: 0, 星期天: 0, 星期一: 1, 星期二: 2, 星期三: 3, 星期四: 4, 星期五: 5, 星期六: 6 };
    const weekDayNum = weekMap[weekday] ?? 4;
    return { raw, year, month, day, weekday, weekDayNum, timeStr, hour, minute };
  }

  function getCurrentPeriod(parsed) {
    if (parsed.weekDayNum === 0 || parsed.weekDayNum === 6) return '休日';
    const total = parsed.hour * 60 + parsed.minute;
    if (total < 510) return '上学前';
    if (total < 520) return '晨会';
    if (total < 575) return '1限';
    if (total < 635) return '2限';
    if (total < 695) return '3限';
    if (total < 755) return '4限';
    if (total < 800) return '午休';
    if (total < 850) return '5限';
    if (total < 910) return '6限';
    if (total < 930) return '清扫时间';
    if (total < 945) return '放学班会';
    return '放学后';
  }

  function normalizeShortHints(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.map((item, idx) =>
        typeof item === 'object' && item !== null
          ? { key: `指令${idx + 1}`, content: String(item.具体内容 || ''), end: String(item.结束时间 || '') }
          : { key: `指令${idx + 1}`, content: String(item), end: '' }
      );
    }
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => k && !k.startsWith('$'))
        .map(([k, v]) =>
          typeof v === 'object' && v !== null
            ? { key: k, content: String(v.具体内容 || ''), end: String(v.结束时间 || '') }
            : { key: k, content: String(v || ''), end: '' }
        );
    }
    return [];
  }

  function normalizePermHints(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map((v, i) => ({ key: `印记${i + 1}`, content: String(v) }));
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => k && !k.startsWith('$'))
        .map(([k, v]) => ({ key: k, content: String(v || '') }));
    }
    return [];
  }

  function resolveMvuVar(pathStr, defaultOrOpts = undefined) {
    const fallback =
      defaultOrOpts && typeof defaultOrOpts === 'object' && 'defaults' in defaultOrOpts
        ? defaultOrOpts.defaults
        : defaultOrOpts;
    const cleanPath = String(pathStr || '').trim().replace(/^stat_data\./, '');
    if (!cleanPath || !state.statData) return fallback;
    const parts = cleanPath.split('.');
    let cur = state.statData;
    for (const key of parts) {
      if (cur && typeof cur === 'object' && key in cur) cur = cur[key];
      else if (cur && cur.其他角色 && key in cur.其他角色) cur = cur.其他角色[key];
      else return fallback;
    }
    return cur !== undefined && cur !== null ? cur : fallback;
  }

  function evalMvuEjs(raw) {
    const text = String(raw ?? '');
    if (!text.includes('<%')) return text;
    try {
      let code = 'let __out = "";\n';
      const re = /<%([_=-]?)([\s\S]*?)([_-]?)%>/g;
      let lastIndex = 0;
      let match;
      while ((match = re.exec(text)) !== null) {
        const chunk = text.slice(lastIndex, match.index);
        if (chunk) code += `__out += ${JSON.stringify(chunk)};\n`;
        const flag = match[1];
        const body = match[2];
        if (flag === '=' || flag === '-') code += `__out += (${body.trim()}) ?? "";\n`;
        else code += `${body}\n`;
        lastIndex = re.lastIndex;
      }
      const tail = text.slice(lastIndex);
      if (tail) code += `__out += ${JSON.stringify(tail)};\n`;
      code += 'return __out;';
      const getvar = (p, def) => resolveMvuVar(p, def);
      const fn = new Function('getvar', 'getVar', 'stat_data', 'Math', 'Number', 'String', 'Boolean', code);
      return String(fn(getvar, getvar, state.statData || {}, Math, Number, String, Boolean) ?? '');
    } catch {
      return text;
    }
  }

  function sanitizePromptText(raw) {
    return String(evalMvuEjs(raw) ?? '')
      .replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, '')
      .replace(/<status_bar>[\s\S]*?<\/status_bar>/gi, '')
      .replace(/<%[\s\S]*?%>/g, '')
      .replace(/<%|%>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ==================== 4. 世界书、类脑 ACU 检索与存档隔离 ====================
  async function getRecentStoryContext(limit = 8) {
    try {
      if (typeof getChatMessages === 'function') {
        const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : 0;
        const start = Math.max(0, lastId - limit + 1);
        const msgs = await getChatMessages(`${start}-${lastId}`);
        if (Array.isArray(msgs) && msgs.length) {
          return msgs
            .map(m => `[${m.name || m.role}]: ${sanitizePromptText(m.message || '').slice(0, 600)}`)
            .join('\n\n');
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] 读取正文失败:', e);
    }
    return '（未读取到正文，请确保酒馆助手消息读取权限已开启）';
  }

  function extractKeywords(text, extra = []) {
    const stop = new Set([
      '什么', '怎么', '没有', '不是', '这个', '那个', '我们', '你们', '他们', '她们',
      '可以', '已经', '现在', '今天', '明天', '昨天', '一下', '一起', '还是', '因为',
      '所以', '但是', '如果', '知道', '觉得', '真的', '好像', '应该', '就是', '然后',
      '还有', '不过', '这样', '那样', '这里', '那里', '时候', '地方', '东西', '事情',
    ]);
    const tokens = new Set(extra.map(s => String(s || '').trim()).filter(Boolean));
    const clean = sanitizePromptText(text || '');
    const zhBlocks = clean.match(/[\u4e00-\u9fa5]{2,}/g) || [];
    for (const blk of zhBlocks) {
      if (blk.length <= 4) {
        if (!stop.has(blk)) tokens.add(blk);
      } else {
        for (let i = 0; i <= blk.length - 2 && tokens.size < 28; i += 2) {
          const seg = blk.slice(i, i + 2);
          if (!stop.has(seg)) tokens.add(seg);
        }
      }
    }
    const enBlocks = clean.match(/[A-Za-z0-9_]{2,}/g) || [];
    for (const w of enBlocks) tokens.add(w);
    return Array.from(tokens).slice(0, 24);
  }

  function buildChatMemoryTitle(sessionTitle) {
    const p = parseGameTime();
    const hh = String(p.hour).padStart(2, '0');
    const mm = String(p.minute).padStart(2, '0');
    const suffix = (state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    const base = `${p.year}年${p.month}月${p.day}日${hh}点${mm}分的${suffix}`;
    return sessionTitle ? `${base}（${sessionTitle}）` : base;
  }

  function normalizeLoreEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const comment = String(raw.comment ?? raw.name ?? raw.title ?? '').trim();
    const content = String(raw.content ?? '').trim();
    const keys = Array.isArray(raw.keys)
      ? raw.keys
      : (Array.isArray(raw.strategy?.keys) ? raw.strategy.keys : (Array.isArray(raw.key) ? raw.key : []));
    const enabled = raw.enabled !== false && raw.disable !== true;
    const isConstant = Boolean(raw.constant === true || raw.strategy?.type === 'constant');
    return { ...raw, comment, content, keys, enabled, isConstant };
  }

  async function loadAllCharLorebookEntries() {
    const all = [];
    try {
      const bookNames = new Set();
      if (typeof getCurrentCharPrimaryLorebook === 'function') {
        try {
          const primary = await getCurrentCharPrimaryLorebook();
          if (primary) bookNames.add(primary);
        } catch {}
      }
      if (typeof getCharWorldbookNames === 'function') {
        try {
          const wb = await getCharWorldbookNames('current');
          if (wb?.primary) bookNames.add(wb.primary);
          if (Array.isArray(wb?.additional)) wb.additional.forEach(n => n && bookNames.add(n));
        } catch {}
      }
      if (typeof getChatWorldbookName === 'function') {
        try {
          const chatWb = await getChatWorldbookName('current');
          if (chatWb) bookNames.add(chatWb);
        } catch {}
      }
      if (typeof getGlobalWorldbookNames === 'function') {
        try {
          const globals = await getGlobalWorldbookNames();
          if (Array.isArray(globals)) globals.forEach(n => n && bookNames.add(n));
        } catch {}
      } else if (typeof getGlobalLorebooks === 'function') {
        try {
          const globals = await getGlobalLorebooks();
          if (Array.isArray(globals)) globals.forEach(n => n && bookNames.add(n));
        } catch {}
      }

      const fetchBook = async bn => {
        if (typeof getLorebookEntries === 'function') {
          try {
            const entries = await getLorebookEntries(bn);
            if (Array.isArray(entries) && entries.length) return entries;
          } catch {}
        }
        if (typeof getWorldbook === 'function') {
          try {
            const entries = await getWorldbook(bn);
            if (Array.isArray(entries) && entries.length) return entries;
          } catch {}
        }
        return [];
      };

      const seenKey = new Set();
      for (const bn of bookNames) {
        const entries = await fetchBook(bn);
        for (const raw of entries) {
          const entry = normalizeLoreEntry(raw);
          if (!entry) continue;
          const dedupId = `${bn}::${entry.uid ?? entry.comment}::${entry.content.slice(0, 40)}`;
          if (seenKey.has(dedupId)) continue;
          seenKey.add(dedupId);
          all.push({ bookName: bn, entry });
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] 加载世界书失败:', e);
    }
    return all;
  }

  function parseAcuIndexTable(content) {
    const clean = sanitizePromptText(content || '');
    const items = [];
    for (const rawLine of clean.split('\n')) {
      const line = rawLine.trim();
      if (!line || /^\|?[\s:-]+\|/.test(line)) continue;
      const codeMatch = line.match(/\b([A-Z]{1,4}\d{3,6})\b/);
      if (!codeMatch) continue;
      const code = codeMatch[1];
      const summary = line.replace(/^\||\|$/g, '').split('|').map(s => s.trim()).filter(s => s && s !== code).join(' | ');
      if (summary) items.push({ code, summary });
    }
    return items;
  }

  async function retrieveAcuSummaries({ members = [], queryText = '', storySnippet = '' } = {}) {
    const count = Math.max(0, Math.min(10, Number(state.config.acuIndexCount ?? 3)));
    if (count === 0) return { codes: [], text: '' };

    const rows = await loadAllCharLorebookEntries();
    if (!rows.length) return { codes: [], text: '' };

    const targetName = (state.config.acuIndexEntryName || 'TavernDB-ACU-CustomExport-纪要索引').trim();
    const indexRow = rows.find(
      ({ entry }) =>
        entry &&
        entry.enabled !== false &&
        (String(entry.comment || '').trim() === targetName ||
          String(entry.comment || '').includes(targetName) ||
          String(entry.comment || '').includes('纪要索引'))
    );
    if (!indexRow) return { codes: [], text: '' };

    const indexItems = parseAcuIndexTable(indexRow.entry.content || '');
    if (!indexItems.length) return { codes: [], text: '' };

    const validCodes = new Set(indexItems.map(x => x.code));
    let pickedCodes = [];

    if (state.config.acuUseSubApiIndex) {
      try {
        const indexText = indexItems.map(x => `${x.code}: ${x.summary}`).join('\n').slice(0, 9000);
        const sysPrompt = `你是记忆检索助手。下面是一份剧情纪要总索引（每行包含编号和一句话概要）。请根据当前对话对象与聊天内容，挑出最相关的最多 ${count} 条记忆编号。只输出编号，用英文逗号分隔（例如：AM0001, AM0005）。如果没有相关的，输出 NONE。不要输出任何其他解释。`;
        const usrPrompt = [
          `【当前聊天对象】${members.join('、') || '校园日常'}`,
          `【当前地点/时间】${state.statData?.世界?.当前地点 || ''} ${state.statData?.世界?.当前时间 || ''}`,
          `【当前发言/意图】${sanitizePromptText(queryText).slice(0, 400)}`,
          storySnippet ? `【最近剧情片段】${sanitizePromptText(storySnippet).slice(0, 400)}` : '',
          `【蓝灯纪要总索引】\n${indexText}`,
        ].filter(Boolean).join('\n\n');

        const raw = await callSubApi(sysPrompt, usrPrompt);
        const found = String(raw || '').match(/\b[A-Z]{1,4}\d{3,6}\b/g) || [];
        pickedCodes = Array.from(new Set(found.filter(c => validCodes.has(c)))).slice(0, count);
      } catch (e) {
        console.warn('[AndroidPhone] 副API纪要选号失败，回退本地关键词匹配:', e);
      }
    }

    if (!pickedCodes.length) {
      const kws = extractKeywords(`${queryText} ${storySnippet}`, [...members, state.statData?.世界?.当前地点 || '']);
      const scored = indexItems
        .map(item => {
          let s = 0;
          for (const kw of kws) {
            if (item.summary.includes(kw)) s += members.includes(kw) ? 5 : 2;
          }
          return { ...item, s };
        })
        .filter(x => x.s > 0)
        .sort((a, b) => b.s - a.s);
      pickedCodes = scored.slice(0, count).map(x => x.code);
    }

    if (!pickedCodes.length) return { codes: [], text: '' };

    const detailBlocks = [];
    for (const code of pickedCodes) {
      const matched = rows.find(({ entry }) => {
        if (!entry || entry === indexRow.entry) return false;
        const keys = Array.isArray(entry.keys) ? entry.keys : [];
        return keys.some(k => String(k || '').trim() === code) || String(entry.comment || '').includes(code);
      });
      if (matched) {
        const body = sanitizePromptText(matched.entry.content || '').slice(0, 1200);
        if (body) detailBlocks.push(`【纪要 ${code} · ${matched.entry.comment || '详情'}】\n${body}`);
      } else {
        const fallback = indexItems.find(x => x.code === code);
        if (fallback) detailBlocks.push(`【纪要概要 ${code}】\n${fallback.summary}`);
      }
    }

    return { codes: pickedCodes, text: detailBlocks.join('\n\n') };
  }

  async function retrieveBrainMemories({ members = [], queryText = '', maxPersona = 5, maxMemories = 5 } = {}) {
    const rows = await loadAllCharLorebookEntries();
    if (!rows.length) return { personaCtx: '', memoryCtx: '', hitCount: 0 };

    const skipTitleRe = /(变量更新|格式规范|系统规则|提示词模板|mvu|updatevariable|taverndb-acu-customexport)/i;
    const chatTitleRe = /聊天记录|通讯记录|微信记录/;
    const parsed = parseGameTime();
    const world = state.statData?.世界 || {};
    const queryTokens = extractKeywords(queryText, [
      ...members,
      world.当前地点,
      world.当前章节,
      `${parsed.year}年${parsed.month}月${parsed.day}日`,
      `${parsed.month}月${parsed.day}日`,
    ]);

    const scoredPersona = [];
    const scoredMemories = [];

    for (const { entry } of rows) {
      if (!entry || entry.enabled === false) continue;
      const title = String(entry.comment || '');
      if (skipTitleRe.test(title)) continue;
      const keysStr = (entry.keys || []).join(' ');
      const cleanBody = sanitizePromptText(entry.content || '');
      if (!cleanBody) continue;

      let score = 0;
      const isChatMem = chatTitleRe.test(title);
      const isMemEntry = isChatMem || /记忆|回忆|日记|事件|经历|摘要/.test(title);

      for (const kw of queryTokens) {
        if (!kw) continue;
        const isMember = members.includes(kw);
        if (keysStr.includes(kw)) score += isMember ? 9 : 6;
        if (title.includes(kw)) score += isMember ? 8 : 5;
        if (cleanBody.includes(kw)) score += isMember ? 3 : 1.5;
      }
      if (entry.isConstant) score += 6;
      if (isChatMem && members.some(m => title.includes(m) || keysStr.includes(m))) score += 5;
      if (score <= 0) continue;

      const item = { score, title: title || (entry.keys || [])[0] || '设定', body: cleanBody.slice(0, isChatMem ? 700 : 800) };
      if (isMemEntry) scoredMemories.push(item);
      else scoredPersona.push(item);
    }

    scoredPersona.sort((a, b) => b.score - a.score);
    scoredMemories.sort((a, b) => b.score - a.score);

    const topPersona = scoredPersona.slice(0, maxPersona);
    const topMemories = scoredMemories.slice(0, maxMemories);
    return {
      personaCtx: topPersona.map(x => `【${x.title}】\n${x.body}`).join('\n\n'),
      memoryCtx: topMemories.map(x => `【${x.title}】\n${x.body}`).join('\n\n'),
      hitCount: topPersona.length + topMemories.length,
    };
  }

  async function getLorebookPersona(keywords = []) {
    const res = await retrieveBrainMemories({ members: keywords, queryText: keywords.join(' '), maxPersona: 5, maxMemories: 3 });
    return [res.personaCtx, res.memoryCtx].filter(Boolean).join('\n\n');
  }

  async function saveChatToLorebook(session, transcriptLine) {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };

      const sessionTitle = typeof session === 'string' ? session : session.name;
      const members = typeof session === 'object' && Array.isArray(session.members) ? session.members : [sessionTitle];
      const entryTitle = buildChatMemoryTitle(sessionTitle);
      const parsed = parseGameTime();
      const world = state.statData?.世界 || {};
      const dateStr = `${parsed.year}年${parsed.month}月${parsed.day}日`;
      const autoKeys = extractKeywords(transcriptLine, [
        sessionTitle, ...members, dateStr, `${parsed.month}月${parsed.day}日`, world.当前地点 || '', '聊天记录', '微信',
      ]).slice(0, 16);

      const entries = (await getLorebookEntries(bookName)) || [];
      const existing = entries.find(e => (e.comment || '') === entryTitle);
      const cleanTranscript = sanitizePromptText(transcriptLine);

      if (existing) {
        existing.content = `${existing.content || ''}\n${cleanTranscript}`;
        existing.keys = Array.from(new Set([...(existing.keys || []), ...autoKeys])).slice(0, 20);
        if (typeof setLorebookEntries === 'function') await setLorebookEntries(bookName, [existing]);
        else if (typeof replaceLorebookEntries === 'function') await replaceLorebookEntries(bookName, entries);
        return { ok: true, title: entryTitle, msg: `已更新「${entryTitle}」` };
      } else if (typeof createLorebookEntries === 'function') {
        const header = [
          `# ${entryTitle}`,
          `时间：${world.当前时间 || `${dateStr} ${parsed.timeStr}`}`,
          `地点：${world.当前地点 || '未知'}`,
          `参与人：我、${members.join('、')}`,
          '',
          cleanTranscript,
        ].join('\n');
        await createLorebookEntries(bookName, [{
          comment: entryTitle,
          keys: autoKeys,
          content: header,
          enabled: true,
          strategy: { type: 'selective' },
        }]);
        return { ok: true, title: entryTitle, msg: `已新建「${entryTitle}」` };
      }
      return { ok: false, msg: '当前酒馆助手版本不支持写入世界书条目' };
    } catch (e) {
      return { ok: false, msg: '写入世界书异常: ' + e.message };
    }
  }

  function isArchivedChatLorebookEntry(entry) {
    const title = String(entry?.comment || '').trim();
    if (!title) return false;
    const suffix = String(state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    if (title === suffix || title === '聊天记录') return true;
    if (/^\d{4}年\d{1,2}月\d{1,2}日\d{1,2}点\d{1,2}分的.+（.+）$/.test(title)) return true;
    return title.includes(`分的${suffix}（`) || title.includes('分的聊天记录（');
  }

  async function clearArchivedChatLorebookEntries() {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, count: 0, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, count: 0, msg: '当前角色卡未绑定主世界书' };
      if (typeof getLorebookEntries !== 'function') return { ok: false, count: 0, msg: '当前环境不支持读取世界书条目' };
      const entries = (await getLorebookEntries(bookName)) || [];
      const toDelete = entries.filter(isArchivedChatLorebookEntry);
      if (!toDelete.length) return { ok: true, count: 0, msg: '主世界书中没有旧的私聊记录条目' };
      const uids = toDelete.map(e => e.uid).filter(u => u !== undefined && u !== null);
      if (typeof deleteLorebookEntries === 'function' && uids.length) {
        await deleteLorebookEntries(bookName, uids);
      } else if (typeof replaceLorebookEntries === 'function') {
        await replaceLorebookEntries(bookName, entries.filter(e => !isArchivedChatLorebookEntry(e)));
      } else if (typeof deleteWorldbookEntries === 'function') {
        await deleteWorldbookEntries(bookName, isArchivedChatLorebookEntry);
      } else {
        return { ok: false, count: 0, msg: '当前酒馆助手版本不支持删除世界书条目' };
      }
      return { ok: true, count: toDelete.length, msg: `已清理 ${toDelete.length} 条旧世界书私聊条目` };
    } catch (e) {
      return { ok: false, count: 0, msg: '清理旧世界书私聊条目异常: ' + e.message };
    }
  }

  async function syncSaveScopedState(forceResetCurrent = false) {
    const saveKey = getCurrentSaveKey();
    const chatKey = STORAGE_KEY_CHAT_PREFIX + saveKey;
    const weiboKey = STORAGE_KEY_WEIBO_PREFIX + saveKey;
    const isUnseenSave = !hasLocalKey(chatKey) && !hasLocalKey(weiboKey);
    const msgCount = getCurrentChatMessageCount();
    const isBrandNewChat = isUnseenSave && msgCount >= 0 && msgCount <= 2;

    state.currentSaveKey = saveKey;
    if (forceResetCurrent || isUnseenSave) {
      state.chatData = cloneDefaultChats();
      state.weiboData = cloneDefaultWeibo();
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      state.weiboCommentTarget = null;
      state.weiboComposeOpen = false;
      state.selectedChar = null;
      ensureDynamicContacts();
      saveChatData();
      saveWeiboData();
      if (forceResetCurrent || isBrandNewChat) {
        const res = await clearArchivedChatLorebookEntries();
        if (forceResetCurrent) return res;
      }
      return { ok: true, count: 0, msg: '已为当前新档初始化独立微信与微博' };
    } else {
      state.chatData = loadJSON(chatKey, cloneDefaultChats());
      state.weiboData = loadJSON(weiboKey, cloneDefaultWeibo());
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.weiboCommentTarget = null;
      state.selectedChar = null;
      ensureDynamicContacts();
      return { ok: true, count: 0, msg: '已切换至该存档的独立微信与微博' };
    }
  }

  // ==================== 5. 酒馆预设读取与副 API 通信层 ====================
  function normalizePresetPrompts(rawPreset) {
    const list = Array.isArray(rawPreset?.prompts)
      ? rawPreset.prompts
      : Array.isArray(rawPreset?.prompt_order)
        ? rawPreset.prompt_order
        : [];
    return list
      .filter(p => p && !p.marker && typeof p.content === 'string' && p.content.trim().length > 0)
      .map((p, idx) => ({
        id: String(p.id || p.identifier || `p_${idx}`),
        name: String(p.name || p.identifier || `条目 ${idx + 1}`),
        role: ['system', 'user', 'assistant'].includes(p.role) ? p.role : 'system',
        enabled: p.enabled !== false,
        content: p.content.trim(),
      }));
  }

  async function refreshTavernPresets(targetPresetName = state.config.tavernPresetName || 'in_use') {
    const names = [];
    let entries = [];
    let sourceLabel = '';
    try {
      const fnGetNames =
        typeof getPresetNames === 'function'
          ? getPresetNames
          : typeof TavernHelper !== 'undefined' && typeof TavernHelper.getPresetNames === 'function'
            ? TavernHelper.getPresetNames
            : null;
      const fnGetPreset =
        typeof getPreset === 'function'
          ? getPreset
          : typeof TavernHelper !== 'undefined' && typeof TavernHelper.getPreset === 'function'
            ? TavernHelper.getPreset
            : null;

      if (fnGetNames) {
        const resNames = await fnGetNames();
        if (Array.isArray(resNames)) resNames.forEach(n => n && names.push(String(n)));
      }
      if (fnGetPreset) {
        const presetObj = await fnGetPreset(targetPresetName || 'in_use');
        if (presetObj) {
          entries = normalizePresetPrompts(presetObj);
          sourceLabel = `酒馆预设栏（${targetPresetName === 'in_use' ? '当前启用预设' : targetPresetName}）`;
        }
      }
      if (!entries.length) {
        const ctx = parentWin.SillyTavern?.getContext?.();
        const oaiPrompts = ctx?.chatCompletionSettings?.prompts;
        if (Array.isArray(oaiPrompts) && oaiPrompts.length) {
          entries = normalizePresetPrompts({ prompts: oaiPrompts });
          sourceLabel = '酒馆当前激活预设 (ChatCompletion)';
        }
      }
    } catch (e) {
      state.presetLoadStatus = `读取预设失败：${e.message}`;
      return;
    }

    state.presetNames = Array.from(new Set(names));
    state.presetEntries = entries;
    if (entries.length) {
      const validIds = new Set(entries.map(e => e.id));
      const kept = (state.config.selectedPresetPromptIds || []).filter(id => validIds.has(id));
      if (!kept.length && (!state.config.selectedPresetPromptIds || !state.config.selectedPresetPromptIds.length)) {
        state.config.selectedPresetPromptIds = entries.filter(e => e.enabled).map(e => e.id);
      }
      state.presetLoadStatus = `已读取 ${sourceLabel}：共 ${entries.length} 条有效预设条目`;
    } else {
      state.presetLoadStatus = '未读取到预设条目（请确认酒馆已加载 Chat Completion 预设且开启酒馆助手预设权限）';
    }
  }

  async function buildSelectedPresetMessages() {
    if (!state.config.useTavernPreset) return [];
    if (!state.presetEntries.length) await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
    if (!state.presetEntries.length) return [];
    const selectedSet = new Set(state.config.selectedPresetPromptIds || []);
    const chosen = selectedSet.size
      ? state.presetEntries.filter(e => selectedSet.has(e.id))
      : state.presetEntries.filter(e => e.enabled);
    return chosen.map(e => ({ role: e.role, content: sanitizePromptText(e.content) })).filter(m => m.content);
  }

  function getTavernRequestHeaders() {
    try {
      const ctx = parentWin.SillyTavern?.getContext?.() || window.SillyTavern?.getContext?.();
      if (ctx && typeof ctx.getRequestHeaders === 'function') {
        return Object.assign({ 'Content-Type': 'application/json' }, ctx.getRequestHeaders());
      }
    } catch {}
    try {
      if (typeof parentWin.getRequestHeaders === 'function') {
        return Object.assign({ 'Content-Type': 'application/json' }, parentWin.getRequestHeaders());
      }
    } catch {}
    return { 'Content-Type': 'application/json' };
  }

  function parseModelListPayload(data) {
    let list = [];
    if (Array.isArray(data?.data)) list = data.data.map(m => String(m?.id || m?.name || '').trim());
    else if (Array.isArray(data?.models)) list = data.models.map(m => String(m?.id || m?.name || '').replace(/^models\//, '').trim());
    else if (Array.isArray(data)) list = data.map(m => (typeof m === 'string' ? m.trim() : String(m?.id || m?.name || '').trim()));
    return Array.from(new Set(list.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }

  async function fetchSubApiModels(baseUrlInput, apiKeyInput) {
    const rawUrl = String(baseUrlInput || '').trim();
    const rawKey = String(apiKeyInput || '').trim();
    if (!rawUrl) {
      state.modelFetchStatus = '请先填写副 API 接口地址';
      render();
      return;
    }
    state.modelFetchStatus = '正在经酒馆后端读取模型列表...';
    render();
    const cleanBase = rawUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '').replace(/\/models$/i, '');
    let stErr = '';

    // 1. 优先经过酒馆服务端转发读取模型列表，规避浏览器跨域 (CORS)
    try {
      const stResp = await parentWin.fetch('/api/backends/chat-completions/status', {
        method: 'POST',
        headers: getTavernRequestHeaders(),
        body: JSON.stringify({
          chat_completion_source: 'custom',
          custom_url: cleanBase,
          reverse_proxy: cleanBase,
          api_key_custom: rawKey,
          proxy_password: rawKey,
          custom_model_id: state.config.model || '',
        }),
      });
      if (stResp.ok) {
        const data = await stResp.json().catch(() => null);
        const unique = parseModelListPayload(data);
        if (unique.length) {
          state.fetchedModels = unique;
          if (!state.config.model) state.config.model = unique[0];
          state.modelFetchStatus = `已通过酒馆读取 ${unique.length} 个模型，可在下方下拉框选择`;
          render();
          return;
        }
      } else {
        stErr = `酒馆转发 HTTP ${stResp.status}`;
      }
    } catch (e) {
      stErr = e?.message || '酒馆转发失败';
    }

    // 2. 回退直接请求 /models
    try {
      const modelsUrl = cleanBase + '/models';
      const headers = rawKey ? { Authorization: `Bearer ${rawKey}` } : {};
      const resp = await fetch(modelsUrl, { method: 'GET', headers });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status} ${errText.slice(0, 100)}`);
      }
      const data = await resp.json();
      const unique = parseModelListPayload(data);
      if (!unique.length) throw new Error('接口未返回可用模型列表');
      state.fetchedModels = unique;
      if (!state.config.model) state.config.model = unique[0];
      state.modelFetchStatus = `已读取 ${unique.length} 个模型，可在下方下拉框选择`;
    } catch (e) {
      state.modelFetchStatus = `读取失败：${e.message}${stErr ? `（${stErr}）` : ''}`;
    }
    render();
  }

  function stripAiNoise(raw) {
    return String(raw || '')
      .replace(/<(?:think|thought|reasoning)>[\s\S]*?<\/(?:think|thought|reasoning)>/gi, '')
      .replace(/<\/?tool_call>/gi, '')
      .replace(/^\s*```(?:json|text|markdown)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();
  }

  function tryParseJsonSafe(raw) {
    const cleaned = stripAiNoise(raw);
    if (!cleaned) return null;
    try { return JSON.parse(cleaned); } catch {}
    const objM = cleaned.match(/\{[\s\S]*\}/);
    if (objM) { try { return JSON.parse(objM[0]); } catch {} }
    const arrM = cleaned.match(/\[[\s\S]*\]/);
    if (arrM) { try { return JSON.parse(arrM[0]); } catch {} }
    return null;
  }

  function extractSubApiCompletion(data, allowTool) {
    if (!data || typeof data !== 'object') return null;
    const msg = data?.choices?.[0]?.message;
    if (allowTool && msg) {
      const argsStr = msg?.tool_calls?.[0]?.function?.arguments || msg?.function_call?.arguments;
      if (argsStr) {
        const parsedArgs = typeof argsStr === 'string' ? tryParseJsonSafe(argsStr) : argsStr;
        if (parsedArgs && typeof parsedArgs === 'object') return { __toolArgs: parsedArgs };
      }
    }
    const rawContent = msg?.content ?? data?.choices?.[0]?.text ?? data?.content ?? '';
    const text = stripAiNoise(typeof rawContent === 'string' ? rawContent : '');
    return text || null;
  }

  async function callSubApi(systemPrompt, userPrompt, toolSpec = null, usePreset = false) {
    const { apiBaseUrl, apiKey, model, temperature, useToolCalling, customSystemPrompt } = state.config;
    const finalSystem = customSystemPrompt && customSystemPrompt.trim()
      ? `${systemPrompt}\n\n${customSystemPrompt.trim()}`
      : systemPrompt;
    const presetMsgs = usePreset ? await buildSelectedPresetMessages() : [];
    const messages = [
      ...presetMsgs,
      { role: 'system', content: sanitizePromptText(finalSystem) },
      { role: 'user', content: sanitizePromptText(userPrompt) },
    ];
    const tempVal = Number(temperature) || 0.85;

    if (apiBaseUrl && apiKey && model) {
      const cleanBase = apiBaseUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
      const stBasePayload = {
        chat_completion_source: 'custom',
        custom_url: cleanBase,
        reverse_proxy: cleanBase,
        api_key_custom: apiKey,
        proxy_password: apiKey,
        model,
        temperature: tempVal,
        stream: false,
        messages,
      };
      let stProxyErr = '';

      // 方案 1（首选）：通过酒馆后端 /api/backends/chat-completions/generate 转发
      try {
        const stHeaders = getTavernRequestHeaders();
        if (useToolCalling && toolSpec) {
          try {
            const stToolResp = await parentWin.fetch('/api/backends/chat-completions/generate', {
              method: 'POST',
              headers: stHeaders,
              body: JSON.stringify(Object.assign({}, stBasePayload, {
                tools: [{ type: 'function', function: toolSpec }],
                tool_choice: { type: 'function', function: { name: toolSpec.name } },
              })),
            });
            if (stToolResp.ok) {
              const parsed = extractSubApiCompletion(await stToolResp.json().catch(() => null), true);
              if (parsed) return parsed;
            }
          } catch (toolErr) {
            console.warn('[AndroidPhone] 酒馆转发工具调用回退普通模式:', toolErr);
          }
        }

        const stResp = await parentWin.fetch('/api/backends/chat-completions/generate', {
          method: 'POST',
          headers: stHeaders,
          body: JSON.stringify(stBasePayload),
        });
        if (stResp.ok) {
          const parsed = extractSubApiCompletion(await stResp.json().catch(() => null), false);
          if (parsed) return parsed;
          stProxyErr = '酒馆转发返回空内容';
        } else {
          const errTxt = await stResp.text().catch(() => '');
          stProxyErr = `酒馆转发 HTTP ${stResp.status}: ${errTxt.slice(0, 120)}`;
        }
      } catch (err) {
        stProxyErr = err?.message || '酒馆后端转发异常';
        console.warn('[AndroidPhone] 酒馆后端转发失败，尝试回退:', err);
      }

      // 方案 2（次选）：通过酒馆助手 generateRaw 的 custom_api 通道发送
      if (typeof generateRaw === 'function') {
        try {
          const rawRes = await generateRaw({
            ordered_prompts: messages,
            custom_api: {
              apiurl: cleanBase,
              key: apiKey,
              model,
              source: 'openai',
              temperature: tempVal,
            },
          });
          const cleaned = stripAiNoise(rawRes);
          if (cleaned) return cleaned;
        } catch (err) {
          console.warn('[AndroidPhone] generateRaw custom_api 回退直连:', err);
        }
      }

      // 方案 3（兜底）：浏览器直连副 API
      const endpoint = cleanBase + '/chat/completions';
      const baseBody = { model, temperature: tempVal, messages };
      if (useToolCalling && toolSpec) {
        try {
          const resp = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify(Object.assign({}, baseBody, {
              tools: [{ type: 'function', function: toolSpec }],
              tool_choice: { type: 'function', function: { name: toolSpec.name } },
            })),
          });
          if (resp.ok) {
            const parsed = extractSubApiCompletion(await resp.json().catch(() => null), true);
            if (parsed) return parsed;
          }
        } catch {}
      }

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(baseBody),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`副API HTTP ${resp.status}: ${errText.slice(0, 140)}${stProxyErr ? `（${stProxyErr}）` : ''}`);
      }
      const parsed = extractSubApiCompletion(await resp.json().catch(() => null), false);
      if (!parsed) throw new Error('副API 返回内容为空');
      return parsed;
    }

    if (typeof generateRaw === 'function') {
      const res = await generateRaw({ ordered_prompts: messages });
      return String(res || '').trim();
    }

    throw new Error('请先在「设置 → API与记忆」中填写副 API 地址、Key 与模型名');
  }

  // ==================== 6. 微信与微博核心业务逻辑 ====================
  function ensureDynamicContacts() {
    const allKnown = [...FIXED_CHAR_NAMES, ...getOtherCharNames()];
    let changed = false;
    for (const name of allKnown) {
      const id = 'char_' + name;
      if (!state.chatData.contacts.some(c => c.type === 'single' && (c.id === id || c.name === name))) {
        state.chatData.contacts.push({
          id,
          type: 'single',
          name,
          members: [name],
          bio: FIXED_CHAR_NAMES.includes(name) ? '学园角色' : '剧情中登场的角色',
          messages: [],
          hiddenInChatList: false,
        });
        changed = true;
      }
    }
    if (changed) saveChatData();
  }

  async function saveStickersToStorage() {
    try {
      await idbSet('stickers', state.stickers);
      // 迁移成功后清理 localStorage 里的旧大体积表情副本，释放 5MB 配额给酒馆与聊天记录
      try { localStorage.removeItem(STORAGE_KEY_STICKERS); } catch {}
      return { ok: true, backend: 'IndexedDB' };
    } catch (idbErr) {
      try {
        localStorage.setItem(STORAGE_KEY_STICKERS, JSON.stringify(state.stickers));
        return { ok: true, backend: 'localStorage' };
      } catch (lsErr) {
        return { ok: false, error: lsErr?.message || idbErr?.message || '存储失败' };
      }
    }
  }

  async function hydrateStickersFromIdb() {
    const saved = await idbGet('stickers');
    if (Array.isArray(saved) && saved.length) {
      state.stickers = saved;
      if (state.isOpen) render();
      return;
    }
    if (Array.isArray(state.stickers) && state.stickers.length) {
      await saveStickersToStorage();
    }
  }

  function findStickerByNote(noteQuery) {
    const q = String(noteQuery || '').trim();
    if (!q || !state.stickers.length) return null;
    return state.stickers.find(s => s.note.trim() === q) || state.stickers.find(s => s.note.includes(q) || q.includes(s.note)) || null;
  }

  function resolveStickerUrl(msg) {
    if (!msg) return '';
    if (msg.stickerId) {
      const byId = state.stickers.find(s => s.id === msg.stickerId);
      if (byId?.url) return byId.url;
    }
    if (msg.stickerNote) {
      const byNote = findStickerByNote(msg.stickerNote);
      if (byNote?.url) return byNote.url;
    }
    return msg.stickerUrl || '';
  }

  function pushParsedReplyMessages(session, sender, rawText, timeStr, replyLines) {
    const text = String(rawText || '').trim();
    if (!text) return;
    const tokenRe = /\[(表情|语音)[:：]\s*([^\]]+)\]/g;
    let lastIdx = 0;
    let match;
    let pushedAny = false;

    while ((match = tokenRe.exec(text)) !== null) {
      const before = text.slice(lastIdx, match.index).trim();
      if (before) {
        session.messages.push({ sender, isMe: false, type: 'text', text: before, time: timeStr });
        replyLines.push(`${sender}: ${before}`);
        pushedAny = true;
      }
      const kind = match[1];
      const payload = match[2].trim();
      if (kind === '表情') {
        const stk = findStickerByNote(payload);
        if (stk) {
          const lightUrl = String(stk.url || '').startsWith('data:') ? '' : stk.url;
          session.messages.push({ sender, isMe: false, type: 'sticker', text: `[表情:${stk.note}]`, stickerId: stk.id, stickerUrl: lightUrl, stickerNote: stk.note, time: timeStr });
          replyLines.push(`${sender}: [表情:${stk.note}]`);
        } else {
          session.messages.push({ sender, isMe: false, type: 'text', text: `[表情:${payload}]`, time: timeStr });
          replyLines.push(`${sender}: [表情:${payload}]`);
        }
        pushedAny = true;
      } else if (kind === '语音') {
        const vm = payload.match(/^(\d{1,2})\s*[秒"”'sS]?\s*[|｜/]\s*(.+)$/);
        const transcript = (vm ? vm[2] : payload).trim();
        const duration = vm
          ? Math.max(1, Math.min(60, Number(vm[1]) || 4))
          : Math.max(2, Math.min(59, Math.round(transcript.length / 3.2)));
        if (transcript) {
          session.messages.push({
            sender, isMe: false, type: 'voice', text: `[语音 ${duration}"] ${transcript}`,
            duration, transcript, played: false, expanded: false, time: timeStr,
          });
          replyLines.push(`${sender}: [语音 ${duration}"] ${transcript}`);
          pushedAny = true;
        }
      }
      lastIdx = tokenRe.lastIndex;
    }

    const tail = text.slice(lastIdx).trim();
    if (tail || !pushedAny) {
      const finalTxt = tail || text;
      session.messages.push({ sender, isMe: false, type: 'text', text: finalTxt, time: timeStr });
      replyLines.push(`${sender}: ${finalTxt}`);
    }
  }

  function queueChatMessage(chatId, text, stickerObj = null) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    const cleanInput = stickerObj ? `[表情:${stickerObj.note}]` : String(text || '').trim();
    if (!session || !cleanInput) return;
    const parsed = parseGameTime();
    session.messages.push(
      stickerObj
        ? { sender: '我', isMe: true, type: 'sticker', text: cleanInput, stickerId: stickerObj.id, stickerUrl: String(stickerObj.url || '').startsWith('data:') ? '' : stickerObj.url, stickerNote: stickerObj.note, time: parsed.timeStr, unsynced: true }
        : { sender: '我', isMe: true, type: 'text', text: cleanInput, time: parsed.timeStr, unsynced: true }
    );
    state.chatStickerOpen = false;
    state.chatSyncStatus = '消息已发出，可继续输入或点击「AI回复」';
    saveChatData();
    render();
  }

  async function triggerAiReply(chatId) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    if (!session || state.chatSending) return;
    const parsed = parseGameTime();
    const pendingUserMsgs = session.messages.filter(m => m.isMe && m.unsynced);
    const latestUserText = pendingUserMsgs.length
      ? pendingUserMsgs.map(m => m.text).join('\n')
      : (session.messages[session.messages.length - 1]?.text || '发起日常问候');

    state.chatSending = true;
    state.chatSyncStatus = '正在检索类脑纪要与记忆...';
    render();

    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const recentSnippet = session.messages.slice(-5).map(m => m.text).join(' ');
      const [brain, acu] = await Promise.all([
        retrieveBrainMemories({ members: session.members, queryText: `${latestUserText} ${recentSnippet}`, maxPersona: 5, maxMemories: 4 }),
        retrieveAcuSummaries({ members: session.members, queryText: `${latestUserText} ${recentSnippet}`, storySnippet: storyCtx.slice(-500) }),
      ]);

      state.chatSyncStatus = acu.codes.length ? `已调取纪要 [${acu.codes.join(', ')}]，对方正在输入...` : '对方正在输入...';
      render();

      const memberStates = session.members
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return `【${name}】${session.bio || '普通联系人'}`;
          const shortH = normalizeShortHints(rec.短期暗示).map(h => `${h.key}:${h.content}(至${h.end || '未知'})`).join('；');
          const permH = normalizePermHints(rec.永久暗示).map(h => `${h.key}:${h.content}`).join('；');
          return `【${name}】好感度:${rec.好感度 ?? 0} 催眠度:${rec.催眠度 ?? 0} 催眠深度:${rec.催眠深度 ?? 0} 当前状态:${rec.当前状态 || '正常'} 短期暗示:${shortH || '无'} 永久暗示:${permH || '无'}`;
        })
        .join('\n');

      const recentChat = session.messages.slice(-12).map(m => `${m.sender}: ${m.text}`).join('\n');
      const isGroup = session.type === 'group';
      const stickerGuide = state.stickers.length
        ? `\n\n【可用微信表情包清单】\n${state.stickers.map(s => `- [表情:${s.note}]`).join('\n')}\n如果当前情绪合适，可在回复中自然插入精确格式的 [表情:备注]（不要编造清单外的表情）。`
        : '';
      const voiceGuide = `\n\n【微信语音条（偶尔使用）】\n当角色处于害羞、压低声音、迟疑、微喘、撒娇、催眠恍惚或情绪波动较大时，可偶尔发一条语音条，严格使用精确格式：[语音:秒数|语音转文字内容]。日常回复仍以文字为主。`;

      const systemPrompt = (isGroup
        ? `你正在扮演手机群聊「${session.name}」里的角色们（成员：${session.members.join('、')}）。请结合人设、当前数值状态与最近正文剧情，以自然真实的手机聊天口吻回复。严格按每行「角色名：消息内容」的格式输出 1 到 4 条简短回复，不要输出旁白或多余解释。`
        : `你正在扮演「${session.name}」在手机微信中与用户私聊。请严格贴合人设、当前好感度/催眠深度/暗示与最近正文剧情，用自然真实的手机聊天短句回复，不要输出动作描写或多余前后缀。\n模拟真人连发微信的习惯：你可以将一次回复拆分为 1 到 4 条简短消息，每条消息单独占一行（不要加序号或引号）。`) + stickerGuide + voiceGuide;

      const userPrompt = [
        `【当前世界】模式：${state.statData?.世界?.游戏模式 || '自由模式'}；时间：${state.statData?.世界?.当前时间 || '未知'}；地点：${state.statData?.世界?.当前地点 || '未知'}；章节：${state.statData?.世界?.当前章节 || '第1章'}`,
        `【角色状态】\n${memberStates}`,
        brain.personaCtx ? `【世界书人设与背景】\n${brain.personaCtx}` : '',
        acu.text ? `【蓝灯→绿灯精确索引纪要（${acu.codes.join('、')}）】\n${acu.text}` : '',
        brain.memoryCtx ? `【往期微信聊天记录与关联记忆】\n${brain.memoryCtx}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【本次微信聊天上下文】\n${recentChat}`,
        `请结合人设、索引到的历史记忆与最近剧情，回复用户最新发来的消息。`,
      ].filter(Boolean).join('\n\n');

      const chatToolSpec = {
        name: 'submit_chat_reply',
        description: '提交一条或多条微信聊天回复消息（支持连发多条短句、表情与语音标记）',
        parameters: {
          type: 'object',
          properties: {
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: { sender: { type: 'string' }, text: { type: 'string' } },
                required: ['sender', 'text'],
              },
            },
          },
          required: ['messages'],
        },
      };

      const replyRes = await callSubApi(systemPrompt, userPrompt, chatToolSpec, true);
      const replyLines = [];
      let structuredMsgs = replyRes && typeof replyRes === 'object' && Array.isArray(replyRes.__toolArgs?.messages) ? replyRes.__toolArgs.messages : null;

      if (!structuredMsgs && typeof replyRes === 'string') {
        const cleanedRaw = stripAiNoise(replyRes);
        if (/^[{\[]/.test(cleanedRaw)) {
          const maybeJson = tryParseJsonSafe(cleanedRaw);
          if (maybeJson && Array.isArray(maybeJson.messages)) structuredMsgs = maybeJson.messages;
          else if (maybeJson && Array.isArray(maybeJson.arguments?.messages)) structuredMsgs = maybeJson.arguments.messages;
          else if (Array.isArray(maybeJson)) structuredMsgs = maybeJson.map(it => (typeof it === 'string' ? { sender: session.name, text: it } : it));
        }
      }

      if (structuredMsgs && structuredMsgs.length) {
        for (const item of structuredMsgs) {
          const sender = isGroup ? String(item?.sender || session.members[0]).trim() : session.name;
          const content = String(item?.text || item?.content || '').trim();
          if (content) pushParsedReplyMessages(session, sender, content, parsed.timeStr, replyLines);
        }
      } else {
        const replyRaw = stripAiNoise(replyRes);
        const lines = replyRaw.split('\n').map(s => s.trim()).filter(Boolean);
        if (isGroup) {
          for (const line of lines) {
            const match = line.match(/^([^:：]{1,12})[:：]\s*(.+)$/);
            pushParsedReplyMessages(session, match ? match[1].trim() : session.members[0], match ? match[2].trim() : line, parsed.timeStr, replyLines);
          }
        } else {
          for (const chunk of (lines.length ? lines.slice(0, 5) : [replyRaw])) {
            pushParsedReplyMessages(session, session.name, chunk, parsed.timeStr, replyLines);
          }
        }
      }

      const userLines = pendingUserMsgs.map(m => `我: ${m.text}`);
      pendingUserMsgs.forEach(m => { delete m.unsynced; });
      saveChatData();

      const idxTip = acu.codes.length
        ? `已索引纪要 ${acu.codes.join(',')}`
        : brain.hitCount > 0 ? `已索引 ${brain.hitCount} 条记忆` : '已关联正文';

      if (state.config.autoSaveLorebook) {
        const syncRes = await saveChatToLorebook(session, [...userLines, ...replyLines].join('\n'));
        state.chatSyncStatus = syncRes.ok ? `✓ ${idxTip} · ${syncRes.msg}` : `⚠ ${idxTip} · ${syncRes.msg}`;
      } else {
        state.chatSyncStatus = `✓ ${idxTip}`;
      }
    } catch (e) {
      state.chatSyncStatus = `出错：${e.message}`;
    } finally {
      state.chatSending = false;
      render();
    }
  }

  async function generateWeiboFeed(topicHint = '') {
    if (state.weiboLoading) return;
    state.weiboLoading = true;
    render();
    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const allCharNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
      const wbQuery = [topicHint, '校园 学园 微博 论坛 世界观 设定 近期事件 八卦', storyCtx.slice(-500)].filter(Boolean).join(' ');
      const [brainMem, acu] = await Promise.all([
        retrieveBrainMemories({ members: allCharNames, queryText: wbQuery, maxPersona: 8, maxMemories: 5 }),
        retrieveAcuSummaries({ members: allCharNames, queryText: wbQuery, storySnippet: storyCtx.slice(-600) }),
      ]);
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const parsed = parseGameTime();
      const charStates = FIXED_CHAR_NAMES
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」`;
        })
        .filter(Boolean)
        .join('\n');

      const systemPrompt = `你是校园微博/论坛内容生成器。请根据当前世界时间、角色人设、MVU数值状态与最新正文剧情，生成 3 条贴合校园日常与剧情氛围的微博动态。
【重要要求】
1. 每次生成的 3 条帖子中，至少 1~2 条由世界书里登场的角色本人发帖（例如日高舞夜、鹦川流衣、静内萤火、丰乡沙流、富川紫云、田浦汐见或其他具名角色），评论区也应有角色互动，口吻严格符合人设及当前好感度/催眠状态。
2. 普通校友必须使用自然真实的网名（如「早八必睡星人」「天台吹风的猫」等），严禁使用「路人甲」「学生乙」「匿名同学」等生硬代称。
严格输出合法 JSON 数组（不要加 markdown 代码块），每项包含 author, tag, time, content, likes, comments([{author, content}])。`;

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}`,
        charStates ? `【角色当前数值状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书设定与背景】\n${loreCtx.slice(0, 4500)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        topicHint
          ? `请围绕热搜话题「${topicHint}」生成 3 条新的校园微博动态，正文带 #${topicHint}# 标签。`
          : `请生成 3 条新的校园微博动态，可自然带有 #话题# 标签。`,
      ].filter(Boolean).join('\n\n');

      const weiboToolSpec = {
        name: 'submit_weibo_posts',
        description: '提交生成的 3 条校园微博动态',
        parameters: {
          type: 'object',
          properties: {
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  author: { type: 'string' },
                  tag: { type: 'string' },
                  time: { type: 'string' },
                  content: { type: 'string' },
                  likes: { type: 'number' },
                  comments: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: { author: { type: 'string' }, content: { type: 'string' } },
                      required: ['author', 'content'],
                    },
                  },
                },
                required: ['author', 'content'],
              },
            },
          },
          required: ['posts'],
        },
      };

      const res = await callSubApi(systemPrompt, userPrompt, weiboToolSpec, true);
      let items = [];
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.posts)) {
        items = res.__toolArgs.posts;
      } else {
        const parsedJson = tryParseJsonSafe(res);
        if (Array.isArray(parsedJson)) items = parsedJson;
        else if (parsedJson && Array.isArray(parsedJson.posts)) items = parsedJson.posts;
        else if (parsedJson && Array.isArray(parsedJson.arguments?.posts)) items = parsedJson.arguments.posts;
        else throw new Error('返回内容不是有效的微博 JSON 数据');
      }

      if (items.length) {
        const mapped = items.map((p, idx) => ({
          id: `wb_${Date.now()}_${idx}`,
          author: String(p.author || '校园网友'),
          tag: String(p.tag || '校园热议'),
          time: String(p.time || parsed.timeStr),
          content: String(p.content || ''),
          likes: Number(p.likes) || Math.floor(Math.random() * 30 + 3),
          reposts: Number(p.reposts) || Math.floor(Math.random() * 6),
          liked: false,
          comments: Array.isArray(p.comments)
            ? p.comments.map(c => ({ author: String(c.author || '校友'), content: String(c.content || '') }))
            : [],
        }));
        state.weiboData.posts = [...mapped, ...state.weiboData.posts].slice(0, 30);
        saveWeiboData();
      }
    } catch (e) {
      uiAlert('生成微博失败：' + e.message);
    } finally {
      state.weiboLoading = false;
      render();
    }
  }

  async function generateWeiboReactions(post, triggerType = 'post', userComment = '') {
    if (!post || state.weiboReactingId) return;
    state.weiboReactingId = post.id;
    render();
    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const relevantMembers = Array.from(new Set([...(post.author && post.author !== '我' ? [post.author] : []), ...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
      const reactQuery = `${post.content || ''} ${userComment || ''} 校园 微博 论坛 ${storyCtx.slice(-400)}`;
      const [brainMem, acu] = await Promise.all([
        retrieveBrainMemories({ members: relevantMembers, queryText: reactQuery, maxPersona: 8, maxMemories: 4 }),
        retrieveAcuSummaries({ members: relevantMembers, queryText: `${post.content || ''} ${userComment || ''}`, storySnippet: storyCtx.slice(-600) }),
      ]);
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const parsed = parseGameTime();
      const charStates = relevantMembers
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」`;
        })
        .filter(Boolean)
        .join('\n');
      const existingCmts = (post.comments || []).slice(-8).map(c => `${c.author}：${c.content}`).join('\n');

      const isTreeholePost = post.board === 'treehole';
      const systemPrompt = isTreeholePost
        ? (triggerType === 'post'
            ? `你是「校园匿名树洞」吃瓜评论生成器。有人刚在校园匿名墙发了一条新树洞，请结合近期剧情与世界书背景，生成 2~4 条普通同学的匿名吃瓜回复（作者名用「匿名同学 #xxxx」或匿名马甲）。严格输出合法 JSON 对象：{"addLikes": 6, "comments": [{"author": "...", "content": "..."}]}`
            : `你是「校园匿名树洞」评论区续写生成器。有匿名用户在树洞下留言了，请生成 1~3 条其他匿名同学（或原匿名楼主）的自然吃瓜接力回复。严格输出合法 JSON 对象：{"addLikes": 2, "comments": [{"author": "...", "content": "..."}]}`)
        : (triggerType === 'post'
            ? `你是校园微博互动生成器。主角（我）刚发了一条微博，请结合剧情、角色好感度/催眠状态与世界书人设生成 2~4 条自然真实的评论（优先由世界书角色评论，校友用自然网名）。严格输出合法 JSON 对象：{"addLikes": 5, "comments": [{"author": "...", "content": "..."}]}`
            : `你是校园微博评论回复生成器。主角（我）刚在「${post.author}」的微博下评论，请生成 1~3 条自然真实的后续回复（优先由原博作者及相关世界书角色回复）。严格输出合法 JSON 对象：{"addLikes": 1, "comments": [{"author": "...", "content": "..."}]}`);

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}`,
        charStates ? `【角色当前数值状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书设定与背景】\n${loreCtx.slice(0, 4500)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【目标微博】\n作者：${post.author}\n内容：${post.content}`,
        existingCmts ? `【已有评论】\n${existingCmts}` : '',
        triggerType === 'post' ? '请为这条新微博生成 2~4 条评论。' : `主角（我）刚刚评论了：「${userComment}」。请生成 1~3 条回复。`,
      ].filter(Boolean).join('\n\n');

      const reactToolSpec = {
        name: 'submit_weibo_reactions',
        description: '提交校园微博的新增评论与点赞数',
        parameters: {
          type: 'object',
          properties: {
            addLikes: { type: 'number' },
            comments: {
              type: 'array',
              items: {
                type: 'object',
                properties: { author: { type: 'string' }, content: { type: 'string' } },
                required: ['author', 'content'],
              },
            },
          },
          required: ['comments'],
        },
      };

      const res = await callSubApi(systemPrompt, userPrompt, reactToolSpec, true);
      let parsedObj = null;
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.comments)) parsedObj = res.__toolArgs;
      else {
        const parsedJson = tryParseJsonSafe(res);
        if (parsedJson && Array.isArray(parsedJson.comments)) parsedObj = parsedJson;
        else if (parsedJson && Array.isArray(parsedJson.arguments?.comments)) parsedObj = parsedJson.arguments;
        else if (Array.isArray(parsedJson)) parsedObj = { addLikes: 0, comments: parsedJson };
      }

      if (parsedObj && Array.isArray(parsedObj.comments) && parsedObj.comments.length) {
        post.likes = (Number(post.likes) || 0) + Math.max(0, Number(parsedObj.addLikes) || 0);
        parsedObj.comments.forEach(c => {
          const text = String(c?.content || '').trim();
          if (text) post.comments.push({ author: String(c?.author || '校园网友').trim() || '校园网友', content: text, replyToMe: triggerType === 'comment' });
        });
        saveWeiboData();
      }
    } catch (e) {
      uiAlert('微博副 API 互动生成失败：' + e.message);
    } finally {
      state.weiboReactingId = null;
      render();
    }
  }

  function getTotalUnreadCount() {
    return (state.chatData?.contacts || []).reduce((sum, c) => sum + Math.max(0, Number(c.unread) || 0), 0);
  }

  async function triggerProactiveCharacterMessage(worldTime, worldLoc) {
    if (!state.config.enableProactiveMsg || state.proactiveBusy) return;
    const allNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
    const candidates = allNames
      .map(name => {
        const rec = getCharRecord(name);
        if (!rec) return null;
        const aff = Number(rec.好感度) || 0;
        const hyp = Number(rec.催眠度) || 0;
        const depth = Number(rec.催眠深度) || 0;
        if (aff < 35 && hyp < 25 && depth < 30) return null;
        return { name, rec, aff, hyp, depth, weight: Math.max(10, aff + hyp * 1.2 + depth * 0.9) };
      })
      .filter(Boolean);
    if (!candidates.length) return;

    state.proactiveBusy = true;
    state.lastProactiveAt = Date.now();
    try {
      const totalW = candidates.reduce((s, c) => s + c.weight, 0);
      let roll = Math.random() * totalW;
      let picked = candidates[0];
      for (const c of candidates) {
        roll -= c.weight;
        if (roll <= 0) { picked = c; break; }
      }

      ensureDynamicContacts();
      let sess = state.chatData.contacts.find(c => c.type === 'single' && c.name === picked.name);
      if (!sess) {
        sess = { id: 'char_' + picked.name, type: 'single', name: picked.name, members: [picked.name], bio: '', messages: [], unread: 0, hiddenInChatList: false };
        state.chatData.contacts.unshift(sess);
      }

      const parsed = parseGameTime();
      const storyCtx = await getRecentStoryContext(Math.min(6, Number(state.config.contextFloors) || 8));
      const brainMem = await retrieveBrainMemories({
        members: [picked.name],
        queryText: `${picked.name} ${worldLoc || ''} 私聊 微信 ${storyCtx.slice(-300)}`,
        maxPersona: 4,
        maxMemories: 3,
      });
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const highDepth = picked.depth >= 85;
      const styleHint = highDepth
        ? '你目前处于高催眠深度状态：先发一条迷迷糊糊发错的私密/依赖感很强的话并立刻慌张撤回（recallEgg=true），再补发 1 条强装镇定或支支吾吾掩饰的消息（followUp）。'
        : picked.hyp >= 30 || picked.depth >= 40
          ? '你受到催眠影响，语气略带恍惚、依赖或迷糊，主动给主角发 1~2 条简短微信（如日常吐槽、偷拍文字描述或差点发错的私密消息）。'
          : '你对主角好感度较高，主动给主角发 1~2 条自然真实的日常微信（如吐槽当前见闻、分享小事、顺便问主角在干嘛）。';

      const systemPrompt = `你是角色「${picked.name}」，现在正在手机微信上主动给主角发私聊消息。
请严格贴合人设、当前时间地点、近期剧情和数值状态。
${styleHint}
严格输出合法 JSON 对象（不要 markdown 代码块）：
{"messages": ["第一条短消息", "可选第二条短消息"], "recallEgg": ${highDepth ? 'true' : 'false'}, "followUp": "${highDepth ? '撤回后慌张掩饰的一句话' : ''}"}`;

      const userPrompt = [
        `【当前时间】${worldTime || parsed.raw}`,
        `【当前地点】${worldLoc || state.statData?.世界?.当前地点 || '学园'}`,
        `【角色数值】好感度 ${picked.aff}/100，催眠度 ${picked.hyp}%，催眠深度 ${picked.depth}/150，当前状态「${picked.rec.当前状态 || '正常'}」，当前穿着「${picked.rec.当前穿着 || '校服'}」`,
        loreCtx ? `【角色设定与记忆】\n${loreCtx.slice(0, 2600)}` : '',
        storyCtx ? `【最近正文剧情】\n${storyCtx.slice(-1600)}` : '',
        `请以「${picked.name}」的口吻生成主动发给主角的微信消息。`,
      ].filter(Boolean).join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, true);
      const obj = typeof res === 'object' && res?.__toolArgs ? res.__toolArgs : tryParseJsonSafe(res);
      let msgs = [];
      let recallEgg = false;
      let followUp = '';
      if (obj && typeof obj === 'object') {
        if (Array.isArray(obj.messages)) msgs = obj.messages.map(x => String(x || '').trim()).filter(Boolean).slice(0, 2);
        else if (typeof obj.message === 'string' && obj.message.trim()) msgs = [obj.message.trim()];
        recallEgg = Boolean(obj.recallEgg) && highDepth;
        followUp = String(obj.followUp || '').trim();
      } else if (typeof res === 'string' && res.trim()) {
        msgs = [res.trim().slice(0, 120)];
      }
      if (!msgs.length && !followUp) return;

      sess.hiddenInChatList = false;
      const isViewingNow = state.isOpen && state.activeApp === 'chat' && state.activeChatId === sess.id;

      const commitMessages = () => {
        let added = 0;
        if (recallEgg) {
          sess.messages.push({ isMe: false, sender: picked.name, type: 'recall', text: `${picked.name} 撤回了一条消息`, time: parsed.timeStr });
          added += 1;
          const afterText = followUp || msgs[0];
          if (afterText) {
            sess.messages.push({ isMe: false, sender: picked.name, type: 'text', text: afterText, time: parsed.timeStr });
            added += 1;
          }
        } else {
          msgs.forEach(txt => {
            sess.messages.push({ isMe: false, sender: picked.name, type: 'text', text: txt, time: parsed.timeStr });
            added += 1;
          });
        }
        if (!(state.isOpen && state.activeApp === 'chat' && state.activeChatId === sess.id)) {
          sess.unread = (Number(sess.unread) || 0) + added;
        }
        // 将刚发来消息的会话置顶
        const idx = state.chatData.contacts.indexOf(sess);
        if (idx > 0) {
          state.chatData.contacts.splice(idx, 1);
          state.chatData.contacts.unshift(sess);
        }
        state.proactiveTypingId = null;
        saveChatData();
        if (!isTypingInPhone()) render();
      };

      if (recallEgg && isViewingNow) {
        state.proactiveTypingId = sess.id;
        render();
        setTimeout(commitMessages, 1800);
      } else {
        commitMessages();
      }
    } catch (e) {
      console.warn('[AndroidPhone] 主动消息生成失败:', e);
      state.proactiveTypingId = null;
    } finally {
      state.proactiveBusy = false;
    }
  }

  async function generateWeiboTreehole() {
    if (state.weiboLoading) return;
    state.weiboLoading = true;
    render();
    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const allCharNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
      const curLoc = state.statData?.世界?.当前地点 || '学园';
      const thQuery = `${curLoc} 校园 匿名 树洞 八卦 目击 异常 ${storyCtx.slice(-500)}`;
      const [brainMem, acu] = await Promise.all([
        retrieveBrainMemories({ members: allCharNames, queryText: thQuery, maxPersona: 8, maxMemories: 5 }),
        retrieveAcuSummaries({ members: allCharNames, queryText: thQuery, storySnippet: storyCtx.slice(-600) }),
      ]);
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const parsed = parseGameTime();
      const charStates = allCharNames
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」，穿着「${rec.当前穿着 || '校服'}」`;
        })
        .filter(Boolean)
        .join('\n');

      const systemPrompt = `你是「校园匿名树洞」吃瓜舆论生成器。请根据最近几楼的正文剧情、世界书背景以及各女主当前的催眠度/状态，模拟普通同学在校园匿名墙发的 3 条匿名八卦贴与评论区讨论。
【核心要求】
1. 发帖人必须用匿名马甲（例如「匿名同学 #4821」「图书馆后排目击者」「刚路过走廊的吃瓜群众」等），绝不能直接暴露主角或女主隐私真相，而是以旁观普通学生的视角吐槽/八卦在「${curLoc}」或近期剧情里撞见的怪事（比如风纪委员眼神呆滞发红、平时高冷的学姐突然行为反常、和某男生举止微妙等）。
2. 每条帖子附带 2~4 条匿名同学评论（模拟 1L/2L 吃瓜接力、补充目击细节或怀疑是不是发烧/谈恋爱了）。
3. 严格输出合法 JSON 数组（不要 markdown 代码块），每项包含 author, tag, time, content, likes, comments([{author, content}])。`;

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${curLoc}`,
        charStates ? `【角色当前状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书设定与背景】\n${loreCtx.slice(0, 4500)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `请生成 3 条最新的校园匿名树洞吃瓜贴。`,
      ].filter(Boolean).join('\n\n');

      const treeholeToolSpec = {
        name: 'submit_treehole_posts',
        description: '提交生成的 3 条校园匿名树洞八卦贴',
        parameters: {
          type: 'object',
          properties: {
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  author: { type: 'string' },
                  tag: { type: 'string' },
                  time: { type: 'string' },
                  content: { type: 'string' },
                  likes: { type: 'number' },
                  comments: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: { author: { type: 'string' }, content: { type: 'string' } },
                      required: ['author', 'content'],
                    },
                  },
                },
                required: ['author', 'content'],
              },
            },
          },
          required: ['posts'],
        },
      };

      const res = await callSubApi(systemPrompt, userPrompt, treeholeToolSpec, true);
      let items = [];
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.posts)) {
        items = res.__toolArgs.posts;
      } else {
        const parsedJson = tryParseJsonSafe(res);
        if (Array.isArray(parsedJson)) items = parsedJson;
        else if (parsedJson && Array.isArray(parsedJson.posts)) items = parsedJson.posts;
        else if (parsedJson && Array.isArray(parsedJson.arguments?.posts)) items = parsedJson.arguments.posts;
        else throw new Error('返回内容不是有效的树洞 JSON 数据');
      }

      if (items.length) {
        const mapped = items.map((p, idx) => ({
          id: `th_${Date.now()}_${idx}`,
          board: 'treehole',
          isAnonymous: true,
          author: String(p.author || `匿名同学 #${Math.floor(1000 + Math.random() * 9000)}`),
          tag: String(p.tag || '校园匿名树洞'),
          time: String(p.time || parsed.timeStr),
          content: String(p.content || ''),
          likes: Number(p.likes) || Math.floor(Math.random() * 45 + 8),
          reposts: Number(p.reposts) || Math.floor(Math.random() * 8),
          liked: false,
          comments: Array.isArray(p.comments)
            ? p.comments.map((c, ci) => ({ author: String(c.author || `匿名同学 #${1000 + ci * 137}`), content: String(c.content || '') }))
            : [],
        }));
        state.weiboData.posts = [...mapped, ...state.weiboData.posts].slice(0, 45);
        saveWeiboData();
      }
    } catch (e) {
      uiAlert('生成匿名树洞失败：' + e.message);
    } finally {
      state.weiboLoading = false;
      render();
    }
  }


  // ==================== 6.5 异界来客（隐藏角色触发、世界书与变量写入） ====================
  function getKomaroUnlockProgress() {
    const unlocked = Boolean(getCharRecord('小麻吕'));
    let maxAff = 0;
    let maxHyp = 0;
    FIXED_CHAR_NAMES.forEach(name => {
      const r = getCharRecord(name);
      if (!r) return;
      maxAff = Math.max(maxAff, Number(r.好感度) || 0);
      maxHyp = Math.max(maxHyp, Number(r.催眠度) || 0);
    });
    const affGoal = 25;
    const hypGoal = 15;
    const eligible = unlocked || maxAff >= affGoal || maxHyp >= hypGoal;
    return { unlocked, maxAff, maxHyp, affGoal, hypGoal, eligible };
  }

  async function ensureKomaroLorebookEntry() {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };
      const entries = (await getLorebookEntries(bookName)) || [];
      const existing = entries.find(e => (e.comment || '') === KOMARO_LORE_ENTRY_NAME || (e.comment || '') === '陆奥小麻吕_角色设定');
      if (existing) {
        existing.comment = KOMARO_LORE_ENTRY_NAME;
        existing.keys = Array.from(new Set([...(existing.keys || []), ...KOMARO_LORE_KEYS]));
        existing.content = KOMARO_LORE_CONTENT;
        existing.enabled = true;
        existing.strategy = { type: 'selective' };
        if (typeof setLorebookEntries === 'function') await setLorebookEntries(bookName, [existing]);
        else if (typeof replaceLorebookEntries === 'function') await replaceLorebookEntries(bookName, entries);
        return { ok: true, msg: `已更新绿灯人设「${KOMARO_LORE_ENTRY_NAME}」` };
      }
      if (typeof createLorebookEntries === 'function') {
        await createLorebookEntries(bookName, [{
          comment: KOMARO_LORE_ENTRY_NAME,
          keys: KOMARO_LORE_KEYS,
          content: KOMARO_LORE_CONTENT,
          enabled: true,
          strategy: { type: 'selective' },
        }]);
        return { ok: true, msg: `已写入绿灯人设「${KOMARO_LORE_ENTRY_NAME}」` };
      }
      return { ok: false, msg: '当前酒馆助手版本不支持创建世界书条目' };
    } catch (e) {
      return { ok: false, msg: '世界书写入异常：' + e.message };
    }
  }

  async function addKomaroToMvuVariables() {
    const komaroRecord = {
      好感度: 25,
      催眠度: 0,
      催眠深度: 0,
      当前状态: '呆呆跪坐在洒满金色晨光的坡道人行道上，鼻梁贴着歪掉的创可贴，眼眶泛红',
      脸部描写: '眼下有很深的黑眼圈，半睁的蓝紫色死鱼眼此刻倒映着久违的色彩与泪光',
      当前穿着: '略显宽大的樱川高校冬装制服',
      内衣: '未暴露',
      短期暗示: '无',
      永久暗示: '无',
    };
    let syncedToMvu = false;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data) {
          if (!data.stat_data.其他角色 || typeof data.stat_data.其他角色 !== 'object') data.stat_data.其他角色 = {};
          if (!data.stat_data.其他角色['小麻吕']) {
            data.stat_data.其他角色['小麻吕'] = komaroRecord;
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          }
          syncedToMvu = true;
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] Mvu.replaceMvuData 写入失败，尝试回退:', e);
    }

    if (!syncedToMvu) {
      try {
        if (typeof insertOrAssignVariables === 'function') {
          await insertOrAssignVariables({ stat_data: { 其他角色: { 小麻吕: komaroRecord } } }, { type: 'chat' });
          syncedToMvu = true;
        } else if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars.stat_data) vars.stat_data = {};
            if (!vars.stat_data.其他角色 || typeof vars.stat_data.其他角色 !== 'object') vars.stat_data.其他角色 = {};
            if (!vars.stat_data.其他角色['小麻吕']) vars.stat_data.其他角色['小麻吕'] = komaroRecord;
            return vars;
          }, { type: 'chat' });
          syncedToMvu = true;
        }
      } catch (e) {
        console.warn('[AndroidPhone] 酒馆变量回退写入失败:', e);
      }
    }

    if (!state.statData || typeof state.statData !== 'object') state.statData = {};
    if (!state.statData.其他角色 || typeof state.statData.其他角色 !== 'object') state.statData.其他角色 = {};
    if (!state.statData.其他角色['小麻吕']) state.statData.其他角色['小麻吕'] = komaroRecord;
    ensureDynamicContacts();
    const sess = state.chatData.contacts.find(c => c.type === 'single' && c.name === '小麻吕');
    if (sess) {
      sess.hiddenInChatList = false;
      if (!sess.messages.length) {
        sess.messages.push({
          isMe: false,
          sender: '小麻吕',
          type: 'text',
          text: '……那个，刚才在坡道捡到红豆面包的同学……谢谢你。你的袖子，真的很耀眼。',
          time: parseGameTime().timeStr,
        });
        sess.unread = (Number(sess.unread) || 0) + 1;
      }
      saveChatData();
    }
    return { ok: true, syncedToMvu, msg: syncedToMvu ? 'MVU 变量已新增「小麻吕」' : '已在手机端解锁「小麻吕」' };
  }

  async function injectKomaroOpeningStory() {
    const storyMsg = `【异界来客 · 隐藏剧情触发：陆奥小麻吕】

${KOMARO_OPENING_STORY}`;
    try {
      if (typeof createChatMessages === 'function') {
        await createChatMessages([{ role: 'assistant', message: storyMsg }]);
        return { ok: true, msg: '初遇剧情已写入酒馆正文' };
      }
    } catch (e) {
      console.warn('[AndroidPhone] createChatMessages 失败，尝试回退:', e);
    }
    try {
      const ctx = parentWin.SillyTavern?.getContext?.() || window.SillyTavern?.getContext?.();
      if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        const escaped = storyMsg.replace(/\|/g, '｜');
        await ctx.executeSlashCommandsWithOptions(`/sendas name="陆奥小麻吕" ${escaped}`);
        return { ok: true, msg: '初遇剧情已发送到酒馆聊天' };
      }
    } catch (e) {
      console.warn('[AndroidPhone] slash sendas 失败:', e);
    }
    return { ok: false, msg: '未能自动写入正文，已在手机内为你展开完整剧情' };
  }

  async function triggerVisitorKomaro(forceUnlock = false) {
    if (state.visitorBusy) return;
    const prog = getKomaroUnlockProgress();
    if (!forceUnlock && !prog.eligible) {
      state.visitorStatus = `尚未满足前往条件（需任一女主好感度 ≥ ${prog.affGoal} 或催眠度 ≥ ${prog.hypGoal}%）`;
      render();
      return;
    }
    state.visitorBusy = true;
    state.visitorStatus = '正在打开异界裂隙：写入绿灯人设、新增 MVU 角色并载入初遇剧情...';
    render();
    try {
      const [loreRes, mvuRes, storyRes] = await Promise.all([
        ensureKomaroLorebookEntry(),
        addKomaroToMvuVariables(),
        injectKomaroOpeningStory(),
      ]);
      syncFromMvu(false);
      state.visitorStatus = [
        `世界书：${loreRes.msg}`,
        `变量：${mvuRes.msg}`,
        `正文：${storyRes.msg}`,
      ].join(' ｜ ');
      state.visitorStoryOpen = true;
    } catch (e) {
      state.visitorStatus = '触发失败：' + e.message;
    } finally {
      state.visitorBusy = false;
      render();
    }
  }

  // ==================== 7. 壁纸、SVG 图标与样式定义 ====================
  function svgBgUrl(svgStr) {
    return `url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr.trim())}')`;
  }

  const WALLPAPERS = [
    {
      id: 'alpine_dawn',
      name: '晨曦山峦',
      preview: 'linear-gradient(180deg, #16213e 0%, #3d5a80 44%, #d69f7e 74%, #181c2b 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#111a33"/><stop offset="42%" stop-color="#334e75"/>
              <stop offset="70%" stop-color="#ce9276"/><stop offset="100%" stop-color="#151926"/>
            </linearGradient>
            <radialGradient id="sun" cx="68%" cy="44%" r="38%">
              <stop offset="0%" stop-color="#ffebd0" stop-opacity="0.78"/><stop offset="100%" stop-color="#e59d7a" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#sky)"/>
          <circle cx="268" cy="370" r="175" fill="url(#sun)"/>
          <path d="M0 515 L80 426 L160 478 L258 390 L342 460 L390 428 L390 844 L0 844 Z" fill="#28334d" opacity="0.9"/>
          <path d="M0 590 L108 508 L198 556 L308 472 L390 538 L390 844 L0 844 Z" fill="#1b2236"/>
          <path d="M0 680 L132 618 L256 662 L390 600 L390 844 L0 844 Z" fill="#101524"/>
        </svg>
      `),
    },
    {
      id: 'violet_twilight',
      name: '暮紫星穹',
      preview: 'linear-gradient(180deg, #120c29 0%, #30195b 48%, #702670 80%, #10091c 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="vt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0f0a24"/><stop offset="48%" stop-color="#2c1657"/>
              <stop offset="78%" stop-color="#68246c"/><stop offset="100%" stop-color="#0d0718"/>
            </linearGradient>
            <radialGradient id="gl" cx="50%" cy="38%" r="48%">
              <stop offset="0%" stop-color="#d8b4fe" stop-opacity="0.34"/><stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#vt)"/>
          <circle cx="195" cy="310" r="210" fill="url(#gl)"/>
          <g fill="#fff" opacity="0.65">
            <circle cx="62" cy="112" r="1.4"/><circle cx="132" cy="78" r="1.1"/><circle cx="290" cy="105" r="1.6"/>
            <circle cx="332" cy="184" r="1.1"/><circle cx="88" cy="212" r="1.2"/><circle cx="235" cy="160" r="1.3"/>
          </g>
          <path d="M0 610 Q 115 545 215 595 T 390 570 L 390 844 L 0 844 Z" fill="#1b0e33" opacity="0.92"/>
          <path d="M0 700 Q 145 645 275 692 T 390 668 L 390 844 L 0 844 Z" fill="#0d0718"/>
        </svg>
      `),
    },
    {
      id: 'sky_clouds',
      name: '晴空微云',
      preview: 'linear-gradient(180deg, #1b5aa3 0%, #589ed3 54%, #bcdcf4 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#174e91"/><stop offset="52%" stop-color="#4c8fc8"/><stop offset="100%" stop-color="#c0dff5"/>
            </linearGradient>
            <radialGradient id="cld" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#csky)"/>
          <ellipse cx="90" cy="540" rx="190" ry="75" fill="url(#cld)"/>
          <ellipse cx="290" cy="610" rx="210" ry="85" fill="url(#cld)"/>
          <ellipse cx="190" cy="740" rx="260" ry="110" fill="url(#cld)"/>
        </svg>
      `),
    },
    {
      id: 'forest_mist',
      name: '静谧森雾',
      preview: 'linear-gradient(180deg, #11282c 0%, #244e4f 52%, #0a191b 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="fm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0f2428"/><stop offset="50%" stop-color="#254f4e"/><stop offset="100%" stop-color="#0a1618"/>
            </linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#fm)"/>
          <path d="M0 540 Q 110 490 210 535 T 390 520 L 390 844 L 0 844 Z" fill="#173536" opacity="0.86"/>
          <path d="M0 640 Q 140 595 260 645 T 390 620 L 390 844 L 0 844 Z" fill="#0d2224"/>
        </svg>
      `),
    },
    {
      id: 'slate_minimal',
      name: '深岩极简',
      preview: 'linear-gradient(180deg, #1d222e 0%, #2c3342 55%, #11141c 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#202532"/><stop offset="55%" stop-color="#2b3242"/><stop offset="100%" stop-color="#10131b"/>
            </linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#sm)"/>
          <circle cx="310" cy="180" r="185" fill="#ffffff" opacity="0.045"/>
          <circle cx="70" cy="680" r="215" fill="#ffffff" opacity="0.032"/>
        </svg>
      `),
    },
  ];

  function applyHomeWallpaper(screenEl) {
    if (!screenEl) return;
    if (state.config.customWallpaper) {
      screenEl.style.backgroundImage = `linear-gradient(180deg, rgba(10,12,24,0.22), rgba(10,12,24,0.42)), url('${state.config.customWallpaper.replace(/'/g, "\\'")}')`;
      screenEl.style.backgroundSize = 'cover';
      screenEl.style.backgroundPosition = 'center';
      return;
    }
    const wp = WALLPAPERS.find(w => w.id === state.config.wallpaperPreset) || WALLPAPERS[0];
    screenEl.style.backgroundImage = wp.bgValue;
    screenEl.style.backgroundSize = 'cover';
    screenEl.style.backgroundPosition = 'center';
  }

  const ICONS = {
    signal: `<svg width="14" height="11" viewBox="0 0 16 12" fill="currentColor"><rect x="0" y="8" width="2.5" height="4" rx="0.8"/><rect x="4.2" y="5.5" width="2.5" height="6.5" rx="0.8"/><rect x="8.4" y="3" width="2.5" height="9" rx="0.8"/><rect x="12.6" y="0.5" width="2.5" height="11.5" rx="0.8"/></svg>`,
    wifi: `<svg width="14" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2a9.2 9.2 0 0 1 13 0"/><path d="M4.2 7a5.4 5.4 0 0 1 7.6 0"/><circle cx="8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    battery: `<svg width="20" height="11" viewBox="0 0 24 12" fill="none"><rect x="0.8" y="1" width="19.4" height="10" rx="2.6" stroke="currentColor" stroke-width="1.3" opacity="0.85"/><rect x="2.6" y="2.8" width="14.2" height="6.4" rx="1.2" fill="currentColor"/><path d="M21.8 4.2v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/></svg>`,
    characters: `<svg width="28" height="28" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="8.2" r="3.8"/><path d="M5 19.5c0-3.4 3.1-5.8 7-5.8s7 2.4 7 5.8v.5H5v-.5z"/></svg>`,
    timetable: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="16" rx="3" fill="#fff" fill-opacity="0.95"/><rect x="3" y="4.5" width="18" height="5" rx="2" fill="#4f46e5"/><circle cx="7.5" cy="3.5" r="1.2" fill="#fff"/><circle cx="16.5" cy="3.5" r="1.2" fill="#fff"/><rect x="6" y="12" width="3.5" height="2.6" rx="0.8" fill="#6366f1"/><rect x="10.8" y="12" width="3.5" height="2.6" rx="0.8" fill="#a5b4fc"/><rect x="15.5" y="12" width="2.8" height="2.6" rx="0.8" fill="#6366f1"/><rect x="6" y="16" width="5.5" height="2.4" rx="0.8" fill="#c7d2fe"/><rect x="12.8" y="16" width="5.5" height="2.4" rx="0.8" fill="#818cf8"/></svg>`,
    wechat: `<svg width="31" height="31" viewBox="0 0 24 24" fill="#fff"><path d="M9.2 4.3C5.1 4.3 1.8 7.1 1.8 10.6c0 1.9 1 3.7 2.7 4.8l-.7 2.3 2.5-1.3c.9.2 1.9.4 2.9.4.3 0 .6 0 .9-.1-.2-.6-.3-1.2-.3-1.9 0-3.3 3-6 6.8-6 .3 0 .7 0 1 .1C16.8 6.3 13.3 4.3 9.2 4.3zm-2.4 5.1a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4.8 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/><path d="M16.5 9.9c-3.2 0-5.8 2.2-5.8 4.9s2.6 4.9 5.8 4.9c.7 0 1.4-.1 2.1-.3l2 1-.5-1.9c1.3-.9 2.2-2.2 2.2-3.7 0-2.7-2.6-4.9-5.8-4.9zm-1.9 4.2a.88.88 0 1 1 0-1.76.88.88 0 0 1 0 1.76zm3.8 0a.88.88 0 1 1 0-1.76.88.88 0 0 1 0 1.76z"/></svg>`,
    weibo: `<svg width="34" height="34" viewBox="0 0 36 36" fill="none"><path d="M23.2 8.2c3.5.4 6.2 3.1 6.6 6.6" stroke="#f97316" stroke-width="2.1" stroke-linecap="round"/><path d="M23.5 11.8c1.7.3 3 1.6 3.3 3.3" stroke="#f97316" stroke-width="2.1" stroke-linecap="round"/><path d="M16.2 11.4c-3.6 1.5-8.9 6.1-8.9 10.6 0 4.4 4.8 7.5 11.1 7.5 7 0 12.1-3.6 12.1-7.8 0-2.3-1.9-3.9-4.5-4.1.7-1.7.1-3.4-1.7-3.8-1.4-.3-3.1.2-4.6 1 .5-2.1-.6-4.6-3.5-3.4z" fill="#e6162d"/><ellipse cx="17.1" cy="22.1" rx="6.6" ry="4.5" fill="#fff"/><circle cx="15.9" cy="22.2" r="2.9" fill="#18181b"/><circle cx="14.9" cy="21.2" r="1" fill="#fff"/><circle cx="17.2" cy="23.1" r="0.55" fill="#fff"/></svg>`,
    settings: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.2" stroke="#475569" stroke-width="2.2" stroke-dasharray="2.4 2.1"/><circle cx="12" cy="12" r="5.5" fill="#e2e8f0" stroke="#334155" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="#475569"/></svg>`,
    visitor: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M12 2.5l2.3 6.2L20.5 11l-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3L12 2.5z" fill="#fff" stroke="#fde68a" stroke-width="1.2" stroke-linejoin="round"/><circle cx="19" cy="5" r="1.5" fill="#fde68a"/><circle cx="5.2" cy="18.2" r="1.1" fill="#fbcfe8"/></svg>`,
    phoneFab: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`,
    back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    plusCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
    smile: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5c1 1.6 2.3 2.3 3.5 2.3s2.5-.7 3.5-2.3"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
    search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>`,
    refresh: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    wxTabChat: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.8 3 2.5 6.6 2.5 11c0 2.3 1.2 4.4 3.1 5.9l-.9 2.9 3.1-1.5c1.3.4 2.7.7 4.2.7 5.2 0 9.5-3.6 9.5-8S17.2 3 12 3z"/></svg>`,
    wxTabContacts: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    wbHome: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`,
    wbMsg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    wbMe: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    wbRepost: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
    wbComment: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    wbLike: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
  };

  const CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body, #st-phone-root {
      width: 100%; height: 100%; overflow: hidden; background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif;
      color: #f4f2f8;
    }
    input, textarea, select { user-select: text !important; -webkit-user-select: text !important; pointer-events: auto; }

    /* 悬浮胶囊 */
    .fab-wrap {
      display: inline-flex; align-items: center; border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: linear-gradient(135deg, rgba(18, 22, 46, 0.94), rgba(56, 20, 88, 0.94));
      color: #fff; user-select: none; overflow: hidden;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(16px);
    }
    .fab-drag-handle {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 10px 8px 10px 12px; color: rgba(255, 255, 255, 0.56);
      cursor: grab; touch-action: none; font-size: 13px; line-height: 1;
      border-right: 1px solid rgba(255, 255, 255, 0.12);
    }
    .fab-drag-handle:active { cursor: grabbing; color: #fff; background: rgba(255, 255, 255, 0.08); }
    .fab-open-btn {
      display: inline-flex; align-items: center; gap: 7px; padding: 10px 14px 10px 11px;
      background: transparent; border: none; color: #fff; font-size: 13px; font-weight: 500; cursor: pointer;
    }
    .fab-open-btn:active { background: rgba(255, 255, 255, 0.12); }
    .fab-dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px #34d399; }
    .fab-unread-badge {
      min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;
      background: #ef4444; color: #fff; font-size: 11px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.75); line-height: 1;
    }
    .app-tile { position: relative; }
    .app-unread-badge {
      position: absolute; top: -4px; right: calc(50% - 31px); min-width: 18px; height: 18px;
      padding: 0 5px; border-radius: 999px; background: #ef4444; color: #fff;
      font-size: 10.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
      border: 1.5px solid rgba(15, 20, 36, 0.85); box-shadow: 0 2px 6px rgba(239, 68, 68, 0.55); z-index: 3; pointer-events: none;
    }
    .wx-ava-wrap { position: relative; flex-shrink: 0; }
    .wx-unread-badge {
      position: absolute; top: -4px; right: -4px; min-width: 17px; height: 17px; padding: 0 4px;
      border-radius: 999px; background: #FA5151; color: #fff; font-size: 10.5px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; border: 1.5px solid #fff; z-index: 2;
    }
    .wx-recall-pill {
      align-self: center; font-size: 11.5px; color: #8c8c8c; background: rgba(0, 0, 0, 0.06);
      padding: 3px 10px; border-radius: 999px; margin: 4px 0; text-align: center;
    }
    .wb-th-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 9px 12px; background: linear-gradient(135deg, #eef2ff, #f5f3ff);
      border-bottom: 1px solid #e0e7ff; color: #4338ca; font-size: 12px;
    }
    .wb-th-pill {
      display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 4px;
      background: #ede9fe; color: #6d28d9; font-size: 10.5px; font-weight: 600; margin-left: 5px;
    }
    .wb-floor-tag {
      display: inline-block; font-size: 10px; font-weight: 700; color: #6d28d9;
      background: #ede9fe; padding: 0 4px; border-radius: 4px; margin-right: 4px;
    }

    /* 旗舰钛金属机身 */
    .phone-window {
      position: relative; width: 100%; height: 100%; border-radius: 44px; padding: 8px;
      background: linear-gradient(155deg, #353a4f, #11131d 55%, #272b3d);
      box-shadow: inset 0 0 0 1.2px rgba(255, 255, 255, 0.2);
      display: flex; flex-direction: column;
    }
    .android-screen {
      flex: 1; min-height: 0; border-radius: 36px; overflow: hidden;
      display: flex; flex-direction: column; position: relative;
      background: linear-gradient(180deg, #12172e 0%, #1b153f 42%, #2c1348 80%, #0f071a 100%);
    }
    .android-screen.light-mode { background: #EDEDED; color: #191919; }
    .android-screen.weibo-light { background: #FFFFFF; color: #191919; }

    /* 状态栏 */
    .sys-bar {
      height: 36px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
      font-size: 12.5px; font-weight: 600; color: rgba(255, 255, 255, 0.96);
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.32); flex-shrink: 0; cursor: grab; touch-action: none; position: relative; z-index: 6;
    }
    .sys-bar:active { cursor: grabbing; }
    .android-screen.light-mode .sys-bar { background: #EDEDED; color: #191919; text-shadow: none; }
    .android-screen.weibo-light .sys-bar { background: #FFFFFF; color: #191919; text-shadow: none; }
    .sys-camera-pill {
      position: absolute; left: 50%; top: 10px; transform: translateX(-50%);
      width: 64px; height: 16px; border-radius: 99px; background: #0a0b10;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08); pointer-events: none;
    }
    .sys-icons { display: flex; align-items: center; gap: 6px; }
    .close-phone-btn {
      margin-left: 4px; background: rgba(255, 255, 255, 0.18); border: none; color: inherit;
      border-radius: 50%; width: 20px; height: 20px; font-size: 11px; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .android-screen.light-mode .close-phone-btn, .android-screen.weibo-light .close-phone-btn { background: rgba(0, 0, 0, 0.08); }

    .screen-body {
      flex: 1; min-height: 0; overflow-y: auto; padding: 10px 16px 14px;
      scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
    }
    .screen-body.home-mode { display: flex; flex-direction: column; padding: 10px 16px 10px; overflow: hidden; }
    .screen-body.full-app-mode { padding: 0; overflow: hidden; display: flex; flex-direction: column; }

    .gesture-bar { height: 20px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .android-screen.light-mode .gesture-bar { background: #F7F7F7; }
    .android-screen.weibo-light .gesture-bar { background: #FFFFFF; }
    .gesture-pill { width: 114px; height: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.65); transition: width 0.15s; }
    .android-screen.light-mode .gesture-pill, .android-screen.weibo-light .gesture-pill { background: rgba(0, 0, 0, 0.28); }

    /* 主屏 Material You 质感 */
    .android-hero { padding: 18px 6px 14px; color: #fff; text-shadow: 0 2px 12px rgba(0, 0, 0, 0.35); }
    .android-clock { font-size: 56px; font-weight: 300; letter-spacing: -1.8px; line-height: 1; }
    .android-date { margin-top: 8px; font-size: 14px; font-weight: 500; color: rgba(255, 255, 255, 0.92); }
    .android-meta-bar {
      margin: 0 0 18px; padding: 10px 14px; border-radius: 18px;
      background: rgba(15, 20, 36, 0.34); border: 1px solid rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(18px); display: flex; align-items: center; justify-content: space-between;
      gap: 8px; color: #fff; font-size: 12px; cursor: pointer; transition: background 0.15s;
    }
    .android-meta-bar:hover { background: rgba(15, 20, 36, 0.46); }
    .android-meta-left { display: flex; align-items: center; gap: 6px; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .android-meta-pill { padding: 2px 9px; border-radius: 999px; background: rgba(255, 223, 133, 0.22); color: #ffe599; font-size: 11px; font-weight: 600; flex-shrink: 0; }

    .app-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px 8px; padding: 4px 0; }
    .app-tile {
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      cursor: pointer; background: transparent; border: none; color: #fff; padding: 0;
    }
    .app-icon {
      width: 54px; height: 54px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 18px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.34);
      transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1); position: relative; overflow: hidden;
    }
    .app-tile:hover .app-icon { transform: scale(1.06); }
    .app-tile:active .app-icon { transform: scale(0.94); }
    .app-tile.dragging { opacity: 0.45; transform: scale(0.92); }
    .app-tile.drop-target .app-icon { outline: 2.5px solid #ffdf85; transform: scale(1.08); }
    .app-name { font-size: 11.5px; font-weight: 500; color: #fff; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65); white-space: nowrap; }

    .ic-cal-dyn { background: #ffffff; flex-direction: column; justify-content: center; }
    .ic-cal-wk { font-size: 9.5px; font-weight: 700; color: #e11d48; line-height: 1.1; }
    .ic-cal-day { font-size: 25px; font-weight: 600; color: #18181b; line-height: 1.05; margin-top: 1px; }
    .ic-char { background: linear-gradient(145deg, #f43f8e, #db2777); }
    .ic-table { background: linear-gradient(145deg, #6366f1, #4338ca); }
    .ic-chat { background: linear-gradient(145deg, #1ad46f, #06ad56); }
    .ic-weibo { background: linear-gradient(145deg, #fde047, #facc15); }
    .ic-set { background: linear-gradient(145deg, #e2e8f0, #94a3b8); }
    .ic-visitor { background: linear-gradient(145deg, #f472b6, #8b5cf6 55%, #3b82f6); }
    .vis-hero {
      position: relative; padding: 14px; border-radius: 18px;
      background: linear-gradient(145deg, rgba(139, 92, 246, 0.28), rgba(244, 114, 182, 0.16));
      border: 1px solid rgba(255, 255, 255, 0.18); margin-bottom: 12px;
    }
    .vis-row { display: flex; gap: 12px; align-items: center; }
    .vis-ava {
      width: 62px; height: 62px; border-radius: 16px; overflow: hidden; flex-shrink: 0;
      border: 2px solid rgba(255, 255, 255, 0.35); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
      background: #231942;
    }
    .vis-ava img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .vis-ava.locked img { filter: grayscale(1) brightness(0.72); }
    .vis-tag {
      display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
      font-size: 10.5px; font-weight: 600; background: rgba(255, 255, 255, 0.14); color: #fde68a;
    }
    .vis-tag.ok { background: rgba(16, 185, 129, 0.28); color: #86efac; }
    .vis-cond {
      margin-top: 10px; padding: 10px 12px; border-radius: 12px;
      background: rgba(0, 0, 0, 0.26); border: 1px solid rgba(255, 255, 255, 0.1); font-size: 12px;
    }
    .vis-cond-item { display: flex; justify-content: space-between; align-items: center; margin-top: 6px; }
    .vis-bar { height: 5px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); overflow: hidden; margin-top: 4px; }
    .vis-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #f472b6, #a78bfa); }
    .vis-cta {
      width: 100%; margin-top: 12px; padding: 10px 14px; border-radius: 12px; border: none;
      font-size: 13px; font-weight: 700; cursor: pointer; color: #fff;
      background: linear-gradient(135deg, #ec4899, #8b5cf6); box-shadow: 0 6px 16px rgba(139, 92, 246, 0.38);
    }
    .vis-cta:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }
    .vis-sub-btn {
      margin-top: 8px; width: 100%; padding: 7px 10px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.08);
      color: rgba(255, 255, 255, 0.82); font-size: 11.5px; cursor: pointer;
    }
    .vis-story-box {
      padding: 14px; border-radius: 16px; background: rgba(15, 18, 32, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.16); font-size: 12.5px; line-height: 1.8;
      color: rgba(255, 255, 255, 0.92); white-space: pre-wrap; max-height: 360px; overflow-y: auto;
    }

    .home-spacer { flex: 1; }
    .home-dock {
      margin-top: 10px; padding: 10px 14px; border-radius: 26px;
      background: rgba(15, 20, 34, 0.38); border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(20px); display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; align-items: center;
    }
    .home-dock .app-icon { width: 48px; height: 48px; border-radius: 14px; }

    /* 通用暗色 App 卡片与控件 */
    .app-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    .app-head-left { display: flex; align-items: center; gap: 6px; }
    .icon-back-btn {
      background: transparent; border: none; color: rgba(255, 255, 255, 0.9);
      width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .icon-back-btn:hover { background: rgba(255, 255, 255, 0.1); }
    .app-title { font-size: 16px; font-weight: 600; letter-spacing: 0.2px; }
    .btn-sm {
      padding: 5px 11px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.12); color: #fff; font-size: 12px; cursor: pointer; white-space: nowrap; flex-shrink: 0;
    }
    .btn-sm:hover { background: rgba(255, 255, 255, 0.22); }
    .btn-sm:disabled { opacity: 0.45; cursor: not-allowed; }
    .cfg-toggle-row {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
      margin-top: 8px; padding: 8px 10px; border-radius: 10px; text-align: left;
      background: rgba(255, 255, 255, 0.055); border: 1px solid rgba(255, 255, 255, 0.1);
      color: #f4f2f8; font-size: 12px; cursor: pointer; user-select: none;
      transition: background 0.16s ease, border-color 0.16s ease;
    }
    .cfg-toggle-row:hover { background: rgba(255, 255, 255, 0.1); border-color: rgba(255, 255, 255, 0.22); }
    .cfg-toggle-row.is-on { border-color: rgba(7, 193, 96, 0.45); background: rgba(7, 193, 96, 0.1); }
    .cfg-switch {
      width: 36px; height: 20px; border-radius: 999px; flex-shrink: 0; position: relative;
      background: rgba(255, 255, 255, 0.22); transition: background 0.18s ease; pointer-events: none;
    }
    .cfg-toggle-row.is-on .cfg-switch { background: #07C160; }
    .cfg-switch-knob {
      position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
      background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35); transition: transform 0.18s ease;
    }
    .cfg-toggle-row.is-on .cfg-switch-knob { transform: translateX(16px); }
    .cfg-preset-row {
      width: 100%; display: flex; align-items: center; gap: 6px; padding: 5px 4px;
      background: transparent; border: none; color: #f4f2f8; font-size: 11.5px;
      text-align: left; cursor: pointer; border-radius: 6px;
    }
    .cfg-preset-row:hover { background: rgba(255, 255, 255, 0.07); }
    .cfg-check-dot {
      width: 15px; height: 15px; border-radius: 4px; flex-shrink: 0; display: inline-flex;
      align-items: center; justify-content: center; font-size: 10px; font-weight: 700;
      border: 1.5px solid rgba(255, 255, 255, 0.45); color: #fff; pointer-events: none;
    }
    .cfg-preset-row.is-checked .cfg-check-dot { background: #07C160; border-color: #07C160; }
    .pill-tag {
      display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px;
      background: rgba(255, 223, 133, 0.16); color: #ffdf85; border: 1px solid rgba(255, 223, 133, 0.32);
    }
    .card {
      background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 16px; padding: 13px; margin-bottom: 10px;
    }
    .seg-bar {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px;
      background: rgba(0, 0, 0, 0.32); padding: 4px; border-radius: 12px; margin-bottom: 12px;
    }
    .seg-btn {
      border: none; background: transparent; color: rgba(255, 255, 255, 0.68);
      padding: 7px 4px; border-radius: 8px; font-size: 12px; cursor: pointer; transition: background 0.15s;
    }
    .seg-btn.active { background: rgba(255, 255, 255, 0.18); color: #fff; font-weight: 600; }

    /* 人物状态 */
    .char-card {
      display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 15px;
      background: rgba(255, 255, 255, 0.065); border: 1px solid rgba(255, 255, 255, 0.1);
      margin-bottom: 8px; cursor: pointer; transition: background 0.15s, transform 0.15s;
    }
    .char-card:hover { background: rgba(255, 255, 255, 0.12); transform: translateY(-1px); }
    .avatar {
      width: 44px; height: 44px; border-radius: 13px; display: flex; align-items: center; justify-content: center;
      font-weight: 600; font-size: 16px; color: #fff; flex-shrink: 0;
    }
    .char-meta { flex: 1; min-width: 0; }
    .char-name-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; font-weight: 600; gap: 6px; }
    .char-sub { font-size: 11.5px; color: rgba(255, 255, 255, 0.66); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-bars { display: flex; gap: 8px; margin-top: 5px; font-size: 10.5px; color: #ffdf85; flex-wrap: wrap; }
    .hint-badge {
      padding: 1px 6px; border-radius: 99px; font-size: 10px;
      background: rgba(192, 132, 252, 0.22); color: #e9d5ff; border: 1px solid rgba(192, 132, 252, 0.38);
    }
    .prog-track { height: 7px; border-radius: 99px; background: rgba(0, 0, 0, 0.45); overflow: hidden; margin-top: 4px; }
    .prog-favor { height: 100%; background: linear-gradient(90deg, #d99b1e, #ffdf85); border-radius: 99px; }
    .prog-hypno { height: 100%; background: linear-gradient(90deg, #8b3dff, #e0aaff); border-radius: 99px; }
    .prog-depth { height: 100%; background: linear-gradient(90deg, #ec4899, #f472b6); border-radius: 99px; }
    .sub-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 10px 0; }
    .sub-tab {
      background: rgba(255, 255, 255, 0.06); border: 1px solid transparent; color: rgba(255, 255, 255, 0.68);
      padding: 7px 2px; border-radius: 9px; font-size: 11.5px; cursor: pointer;
    }
    .sub-tab.active { color: #ffdf85; border-color: rgba(255, 223, 133, 0.42); background: rgba(255, 255, 255, 0.14); font-weight: 600; }

    /* 精绘隐私掀裙互动框（自适应小手机窄屏，未暴露锁死拖不动） */
    .peek-card { padding: 10px !important; }
    .peek-stage {
      position: relative; width: 100%; height: 318px; border-radius: 16px; overflow: hidden;
      background: radial-gradient(circle at 50% 34%, #2d144a 0%, #160a26 68%, #0d0518 100%);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: inset 0 0 28px rgba(0, 0, 0, 0.55);
      user-select: none; -webkit-user-select: none; touch-action: none;
    }
    .peek-stage.is-sealed { cursor: not-allowed; }
    .peek-hypno-aura {
      position: absolute; inset: 0; pointer-events: none; z-index: 2; opacity: 0; transition: opacity 0.45s ease;
      background: radial-gradient(circle at 50% 48%, rgba(236, 72, 153, 0.22), rgba(168, 85, 247, 0.14) 55%, transparent 78%);
    }
    .peek-hypno-aura.active { opacity: 1; }
    .peek-svg-wrap {
      position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: center; z-index: 5;
      pointer-events: auto;
    }
    .peek-svg-wrap svg { width: 100%; height: 100%; display: block; }
    .peek-svg-wrap .panty-interactive { cursor: pointer; transition: filter 0.18s ease; }
    .peek-svg-wrap .panty-interactive:hover { filter: drop-shadow(0 0 8px rgba(244, 114, 182, 0.45)); }
    .peek-sealed-back {
      position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 6px; text-align: center; padding: 18px;
      color: rgba(255, 255, 255, 0.55); font-size: 12px; pointer-events: none;
    }
    .peek-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; z-index: 10; display: block;
      cursor: grab; touch-action: none;
    }
    .peek-canvas:active { cursor: grabbing; }
    .peek-stage.is-sealed .peek-canvas { cursor: not-allowed; }
    .peek-top-bar {
      position: absolute; top: 8px; left: 8px; right: 8px; z-index: 16;
      display: flex; align-items: center; justify-content: space-between; gap: 6px; pointer-events: none;
    }
    .peek-badge {
      padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
      background: rgba(16, 8, 28, 0.78); border: 1px solid rgba(244, 114, 182, 0.34);
      color: #fbcfe8; backdrop-filter: blur(6px); max-width: 56%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .peek-badge.leg { border-color: rgba(192, 132, 252, 0.35); color: #e9d5ff; max-width: 44%; }
    .peek-toast {
      position: absolute; left: 50%; bottom: 14px; transform: translate(-50%, 8px); z-index: 20;
      padding: 6px 12px; border-radius: 999px; max-width: 88%; text-align: center;
      background: rgba(18, 9, 34, 0.9); border: 1px solid rgba(244, 114, 182, 0.45);
      color: #fdf2f8; font-size: 11.5px; pointer-events: none; opacity: 0;
      transition: opacity 0.22s ease, transform 0.22s ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .peek-toast.show { opacity: 1; transform: translate(-50%, 0); }
    .peek-info-box {
      margin-top: 8px; padding: 8px 10px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.045); border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .peek-info-head {
      display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px;
    }
    .peek-info-label {
      font-size: 10.5px; font-weight: 600; color: #f9a8d4; letter-spacing: 0.4px;
    }
    .peek-info-tags {
      font-size: 10px; color: rgba(233, 213, 255, 0.72); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .peek-info-text {
      font-size: 12px; line-height: 1.5; color: #fce7f3; word-break: break-word;
    }
    .peek-info-text.muted { color: rgba(255, 255, 255, 0.52); }
    .peek-actions {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px;
    }
    .peek-btn {
      padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.14);
      font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.18s, transform 0.12s;
    }
    .peek-btn:active:not(:disabled) { transform: scale(0.97); }
    .peek-btn:disabled { opacity: 0.42; cursor: not-allowed; }
    .peek-btn-primary {
      background: linear-gradient(135deg, #9333ea, #ec4899); color: #fff; border-color: rgba(244, 114, 182, 0.45);
    }
    .peek-btn-strip {
      background: rgba(236, 72, 153, 0.18); color: #fbcfe8; border-color: rgba(244, 114, 182, 0.42);
    }
    .peek-btn-strip.active {
      background: linear-gradient(135deg, #db2777, #9333ea); color: #fff;
    }

    .hint-item {
      padding: 8px 10px; border-radius: 10px; background: rgba(0, 0, 0, 0.24);
      border: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 7px;
    }
    .hint-item-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; font-size: 12px; }

    /* 日历与课程表 */
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center; }
    .cal-cell {
      padding: 6px 2px; border-radius: 10px; background: rgba(255, 255, 255, 0.05);
      font-size: 12px; cursor: pointer; min-height: 38px; display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .cal-cell.today { background: #2563eb; color: #fff; font-weight: 700; }
    .cal-cell.selected { outline: 1.5px solid #ffdf85; }
    .cal-dot { width: 4px; height: 4px; border-radius: 50%; background: #ffdf85; margin-top: 2px; }
    .tt-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.06); margin-bottom: 7px; font-size: 12.5px;
    }
    .tt-row.current { background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(52, 211, 153, 0.55); color: #a7f3d0; }

    /* 设置页 */
    .input-row { display: flex; gap: 8px; margin-top: 8px; align-items: center; }
    .text-input {
      flex: 1; min-width: 0; width: 100%; padding: 8px 11px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(10, 10, 20, 0.55);
      color: #fff; font-size: 12.5px; outline: none;
    }
    .field-label { display: block; font-size: 11.5px; color: rgba(255, 255, 255, 0.72); margin: 9px 0 4px; }
    .wp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 6px; }
    .wp-swatch {
      border-radius: 12px; height: 68px; cursor: pointer; position: relative; border: 2px solid transparent;
      overflow: hidden; display: flex; align-items: flex-end; padding: 5px; font-size: 11px; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.7);
    }
    .wp-swatch.active { border-color: #ffdf85; box-shadow: 0 0 0 2px rgba(255,223,133,0.3); }
    .stk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
    .stk-card { position: relative; border-radius: 10px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); padding: 6px; text-align: center; }
    .stk-card img { width: 100%; height: 68px; object-fit: contain; border-radius: 6px; background: rgba(0,0,0,0.18); }
    .stk-note { font-size: 10.5px; color: rgba(255,255,255,0.85); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .stk-del { position: absolute; top: 3px; right: 3px; width: 18px; height: 18px; border-radius: 50%; border: none; background: rgba(0,0,0,0.65); color: #fff; font-size: 11px; cursor: pointer; line-height: 18px; }

    /* 原生微信 App */
    .wx-app { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #EDEDED; color: #191919; position: relative; }
    .wx-header {
      height: 44px; padding: 0 12px; background: #EDEDED; border-bottom: 1px solid #DFDFDF;
      display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; position: relative; z-index: 10;
    }
    .wx-header-title {
      font-size: 16px; font-weight: 600; color: #191919; position: absolute; left: 50%; transform: translateX(-50%);
      max-width: 62%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .wx-icon-btn {
      background: transparent; border: none; color: #191919; width: 32px; height: 32px;
      border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .wx-icon-btn:hover { background: rgba(0, 0, 0, 0.06); }
    .wx-search-wrap { padding: 7px 12px; background: #EDEDED; flex-shrink: 0; }
    .wx-search-box { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border-radius: 6px; background: #FFFFFF; color: #9A9A9A; }
    .wx-search-input { flex: 1; border: none; outline: none; background: transparent; font-size: 13px; color: #191919; }
    .wx-popover { position: absolute; top: 42px; right: 10px; width: 136px; background: #4C4C4C; border-radius: 6px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25); z-index: 25; overflow: hidden; }
    .wx-popover-item { width: 100%; padding: 11px 14px; background: transparent; border: none; border-bottom: 1px solid rgba(255, 255, 255, 0.08); color: #fff; font-size: 13.5px; text-align: left; cursor: pointer; }
    .wx-popover-item:last-child { border-bottom: none; }
    .wx-popover-item:hover { background: rgba(255, 255, 255, 0.08); }
    .wx-scroll { flex: 1; min-height: 0; overflow-y: auto; background: #FFFFFF; }
    .wx-scroll-gray { flex: 1; min-height: 0; overflow-y: auto; background: #EDEDED; }
    .wx-row { display: flex; align-items: center; gap: 11px; padding: 10px 14px; background: #FFFFFF; cursor: pointer; position: relative; }
    .wx-row:hover { background: #F5F5F5; }
    .wx-row::after { content: ''; position: absolute; left: 69px; right: 0; bottom: 0; height: 1px; background: #ECECEC; }
    .wx-avatar { width: 44px; height: 44px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 600; color: #fff; flex-shrink: 0; }
    .wx-avatar-sm { width: 38px; height: 38px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 600; color: #fff; flex-shrink: 0; }
    .wx-avatar-img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit; }
    .wx-group-grid { width: 44px; height: 44px; border-radius: 6px; background: #DDDEE0; padding: 2px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; flex-shrink: 0; }
    .wx-group-cell { border-radius: 2px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 600; color: #fff; }
    .wx-row-main { flex: 1; min-width: 0; }
    .wx-row-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .wx-row-name { font-size: 15px; font-weight: 500; color: #191919; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-row-time { font-size: 11px; color: #B2B2B2; flex-shrink: 0; }
    .wx-row-sub { font-size: 12.5px; color: #9A9A9A; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-row-del { border: none; background: transparent; color: #bbb; width: 24px; height: 24px; border-radius: 6px; font-size: 13px; cursor: pointer; flex-shrink: 0; }
    .wx-row-del:hover { background: #FEE2E2; color: #DC2626; }
    .wx-sec-title { padding: 5px 14px; font-size: 11.5px; color: #888; background: #EDEDED; }
    .wx-msg-area { flex: 1; min-height: 0; overflow-y: auto; padding: 12px; background: #EDEDED; display: flex; flex-direction: column; gap: 12px; }
    .wx-time-chip { align-self: center; font-size: 11px; color: #9A9A9A; background: rgba(0, 0, 0, 0.05); padding: 2px 8px; border-radius: 4px; }
    .wx-msg-row { display: flex; align-items: flex-start; gap: 9px; }
    .wx-msg-row.me { flex-direction: row-reverse; }
    .wx-msg-col { display: flex; flex-direction: column; max-width: 72%; }
    .wx-msg-row.me .wx-msg-col { align-items: flex-end; }
    .wx-sender-name { font-size: 11px; color: #888; margin-bottom: 3px; padding-left: 2px; }
    .wx-bubble { position: relative; padding: 9px 12px; border-radius: 6px; font-size: 14px; line-height: 1.5; color: #191919; word-break: break-word; white-space: pre-wrap; }
    .wx-bubble.other { background: #FFFFFF; border: 1px solid #E5E5E5; }
    .wx-bubble.other::before { content: ''; position: absolute; left: -6px; top: 12px; border-width: 5px 6px 5px 0; border-style: solid; border-color: transparent #FFFFFF transparent transparent; }
    .wx-bubble.me { background: #95EC69; }
    .wx-bubble.me::after { content: ''; position: absolute; right: -6px; top: 12px; border-width: 5px 0 5px 6px; border-style: solid; border-color: transparent transparent transparent #95EC69; }
    .wx-voice-btn { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; min-width: 78px; max-width: 196px; user-select: none; border: none; text-align: left; }
    .wx-voice-dur { font-size: 13px; color: #191919; font-weight: 500; }
    .wx-voice-wave { width: 16px; height: 16px; flex-shrink: 0; color: #191919; }
    @keyframes wxWavePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.28; } }
    .wx-voice-playing .wx-voice-wave { animation: wxWavePulse 0.55s ease-in-out infinite; color: #07C160; }
    .wx-voice-unread { width: 7px; height: 7px; border-radius: 50%; background: #FA5151; flex-shrink: 0; }
    .wx-voice-stt { margin-top: 5px; padding: 8px 10px; border-radius: 6px; background: #FFFFFF; border: 1px solid #E5E5E5; font-size: 12.5px; line-height: 1.5; color: #333; word-break: break-word; }
    .wx-voice-stt-tag { font-size: 10.5px; color: #999; margin-bottom: 3px; }
    .wx-sticker-img { max-width: 124px; max-height: 124px; border-radius: 8px; display: block; background: rgba(255, 255, 255, 0.65); box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .wx-msg-wrap { display: flex; align-items: center; gap: 5px; }
    .wx-msg-row.me .wx-msg-wrap { flex-direction: row-reverse; }
    .wx-msg-del { border: none; background: rgba(0, 0, 0, 0.08); color: #888; width: 18px; height: 18px; border-radius: 50%; font-size: 11px; line-height: 18px; cursor: pointer; opacity: 0.45; transition: opacity 0.15s; flex-shrink: 0; }
    .wx-msg-row:hover .wx-msg-del, .wx-msg-del:active { opacity: 1; background: rgba(239, 68, 68, 0.18); color: #dc2626; }
    .wx-sync-tip { text-align: center; font-size: 11px; color: #07C160; padding: 4px 10px; background: #EDEDED; flex-shrink: 0; }
    .wx-sticker-drawer { flex-shrink: 0; max-height: 168px; overflow-y: auto; background: #F7F7F7; border-top: 1px solid #DFDFDF; padding: 10px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .wx-stk-pick { border: 1px solid #E5E5E5; background: #fff; border-radius: 8px; padding: 4px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .wx-stk-pick:hover { border-color: #07C160; }
    .wx-stk-pick img { width: 52px; height: 52px; object-fit: contain; }
    .wx-stk-pick span { font-size: 10px; color: #666; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-input-bar { flex-shrink: 0; display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: #F7F7F7; border-top: 1px solid #DFDFDF; }
    .wx-input { flex: 1; min-width: 0; height: 36px; padding: 0 11px; border-radius: 6px; border: 1px solid #E4E4E4; background: #FFFFFF; color: #191919; font-size: 14px; outline: none; }
    .wx-input:focus { border-color: #07C160; }
    .wx-send-btn { height: 36px; padding: 0 13px; border-radius: 6px; border: none; background: #07C160; color: #FFFFFF; font-size: 13.5px; font-weight: 500; white-space: nowrap; flex-shrink: 0; cursor: pointer; }
    .wx-send-btn:disabled { background: #A7E3C3; cursor: not-allowed; }
    .wx-ai-btn { height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid #07C160; background: #E8F8EE; color: #06AD56; font-size: 12.5px; font-weight: 600; white-space: nowrap; flex-shrink: 0; cursor: pointer; }
    .wx-ai-btn:hover { background: #D7F3E2; }
    .wx-ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .wx-tabbar { height: 52px; flex-shrink: 0; background: #F7F7F7; border-top: 1px solid #E2E2E2; display: grid; grid-template-columns: repeat(2, 1fr); }
    .wx-tab { background: transparent; border: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 10.5px; color: #555; cursor: pointer; }
    .wx-tab.active { color: #07C160; font-weight: 500; }
    .wx-form-box { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .wx-form-card { background: #FFFFFF; border-radius: 8px; padding: 12px 14px; border: 1px solid #E5E5E5; }
    .wx-form-label { display: block; font-size: 12px; color: #666; margin-bottom: 5px; }
    .wx-form-input { width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid #DCDCDC; background: #FAFAFA; color: #191919; font-size: 13.5px; outline: none; }
    .wx-primary-btn { width: 100%; padding: 10px; border-radius: 6px; border: none; background: #07C160; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; }

    /* 原生微博 App */
    .wb-app { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #F2F2F2; color: #222; position: relative; }
    .wb-topbar { background: #FFFFFF; padding: 6px 12px 8px; display: flex; align-items: center; gap: 8px; flex-shrink: 0; border-bottom: 1px solid #F0F0F0; }
    .wb-search-pill { flex: 1; height: 32px; border-radius: 999px; background: #F2F3F5; display: flex; align-items: center; gap: 6px; padding: 0 11px; color: #999; }
    .wb-search-input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; font-size: 12.5px; color: #222; }
    .wb-top-btn { width: 30px; height: 30px; border-radius: 50%; border: none; background: transparent; color: #333; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
    .wb-top-btn:hover { background: #F2F3F5; }
    @keyframes spin360 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .wb-spinning { animation: spin360 0.9s linear infinite; }
    .wb-subtab { border: none; background: transparent; padding: 6px 2px; font-size: 14px; color: #666; cursor: pointer; position: relative; font-weight: 500; }
    .wb-subtab.active { color: #111; font-weight: 700; }
    .wb-subtab.active::after { content: ''; position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%); width: 22px; height: 3px; border-radius: 99px; background: #FF8200; }
    .wb-feed { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 0; display: flex; flex-direction: column; gap: 8px; }
    .wb-card { background: #FFFFFF; padding: 13px 14px 10px; }
    .wb-card-head { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
    .wb-ava { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 15px; position: relative; flex-shrink: 0; }
    .wb-v-badge { position: absolute; right: -2px; bottom: -2px; width: 14px; height: 14px; border-radius: 50%; background: #FF8200; color: #fff; font-size: 9px; font-weight: 800; border: 1.5px solid #fff; display: flex; align-items: center; justify-content: center; }
    .wb-author-meta { flex: 1; min-width: 0; }
    .wb-author-name { font-size: 14px; font-weight: 600; color: #222; }
    .wb-author-sub { font-size: 11px; color: #939393; margin-top: 2px; }
    .wb-follow-btn { padding: 3px 10px; border-radius: 999px; border: 1px solid #FF8200; background: #FFF7EE; color: #FF8200; font-size: 11.5px; font-weight: 500; cursor: pointer; flex-shrink: 0; }
    .wb-follow-btn.followed { border-color: #DCDCDC; background: #F5F5F5; color: #888; }
    .wb-body-txt { font-size: 14px; line-height: 1.62; color: #222; word-break: break-word; margin-bottom: 10px; }
    .wb-topic-link { color: #4E7EBA; font-weight: 500; }
    .wb-action-bar { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid #F2F2F2; padding-top: 8px; }
    .wb-act-btn { background: transparent; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; font-size: 12px; color: #666; cursor: pointer; padding: 2px 0; }
    .wb-act-btn.liked { color: #FF8200; font-weight: 600; }
    .wb-cmt-box { margin-top: 9px; padding: 8px 10px; border-radius: 8px; background: #F7F7F8; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; color: #333; }
    .wb-cmt-author { color: #4E7EBA; font-weight: 600; }
    .wb-hot-row { display: flex; align-items: center; gap: 10px; padding: 11px 14px; background: #FFFFFF; border-bottom: 1px solid #F3F3F3; cursor: pointer; }
    .wb-hot-row:hover { background: #FAFAFA; }
    .wb-hot-rank { width: 20px; text-align: center; font-weight: 800; font-size: 14px; color: #999; }
    .wb-hot-rank.top { color: #F26D5F; }
    .wb-hot-title { flex: 1; font-size: 14px; color: #222; font-weight: 500; }
    .wb-hot-heat { font-size: 11px; color: #999; }
    .wb-hot-tag { font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; color: #fff; }
    .wb-bottombar { height: 54px; flex-shrink: 0; background: #FFFFFF; border-top: 1px solid #EBEBEB; display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; }
    .wb-nav-item { background: transparent; border: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 10.5px; color: #666; cursor: pointer; }
    .wb-nav-item.active { color: #FF8200; font-weight: 600; }
    .wb-compose-overlay { position: absolute; inset: 0; background: #FFFFFF; z-index: 20; display: flex; flex-direction: column; }
    .wb-compose-area { flex: 1; width: 100%; border: none; outline: none; padding: 14px; font-size: 15px; line-height: 1.6; color: #222; resize: none; font-family: inherit; }
  `;

  // 标准 srcdoc 同源 iframe（避免 about:blank + document.write 导致的 Chromium 焦点异常）
  const host = parentDoc.createElement('iframe');
  host.id = HOST_ID;
  host.tabIndex = -1;
  host.setAttribute('frameborder', '0');
  host.setAttribute('allowtransparency', 'true');
  host.style.cssText = 'position:fixed;left:0;top:0;width:160px;height:48px;border:none;background:transparent;z-index:99999;margin:0;padding:0;overflow:hidden;color-scheme:normal;';
  host.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style id="${STYLE_ID}">${CSS}</style></head><body><div id="st-phone-root"></div></body></html>`;
  parentDoc.body.appendChild(host);

  let uiWin = null;
  let uiDoc = null;
  let rootEl = null;
  let uiMounted = false;

  const $id = id => (uiDoc ? uiDoc.getElementById(id) : null);
  const $q = sel => (uiDoc ? uiDoc.querySelector(sel) : null);
  const $qa = sel => (uiDoc ? uiDoc.querySelectorAll(sel) : []);

  // ==================== 8. 通用格式化与图像处理辅助 ====================
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatWeiboText(str) {
    return esc(str)
      .replace(/#([^#\n]{1,24})#/g, '<span class="wb-topic-link">#$1#</span>')
      .replace(/@([^\s@:：，。！？]{1,12})/g, '<span class="wb-topic-link">@$1</span>');
  }

  function getDepthStage(depth) {
    const d = Number(depth) || 0;
    if (d <= 20) return { label: '清醒', color: '#94a3b8' };
    if (d <= 50) return { label: '浅层', color: '#38bdf8' };
    if (d <= 100) return { label: '中度', color: '#c084fc' };
    return { label: '深度', color: '#f472b6' };
  }

  function getCharColor(name) {
    const m = FIXED_CHARS.find(item => item.name === name);
    if (m) return m.color;
    const palette = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
    let h = 0;
    for (const ch of String(name || 'A')) h = (h * 31 + ch.charCodeAt(0)) % palette.length;
    return palette[h];
  }

  function renderPersonAvatar(name, cls = 'wx-avatar') {
    const custom = state.avatars?.[name];
    if (custom) {
      return `<div class="${cls}" style="background:transparent;overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}" alt="${esc(name)}"></div>`;
    }
    const bg = name === '我' ? '#3b82f6' : getCharColor(name);
    return `<div class="${cls}" style="background:${bg};">${esc(String(name || '友')[0])}</div>`;
  }

  function renderWxAvatar(session, small = false) {
    if (session.type === 'group') {
      const cells = (session.members || []).slice(0, 4).map(m => {
        const custom = state.avatars?.[m];
        return custom
          ? `<div class="wx-group-cell" style="overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}"></div>`
          : `<div class="wx-group-cell" style="background:${getCharColor(m)};">${esc(m[0] || '友')}</div>`;
      }).join('');
      return `<div class="wx-group-grid">${cells}</div>`;
    }
    return renderPersonAvatar(session.name, small ? 'wx-avatar-sm' : 'wx-avatar');
  }

  function compressImageFile(file, maxSize = 640, quality = 0.82, { preserveGif = true, preserveAlpha = false } = {}) {
    return new Promise((resolve, reject) => {
      const mime = String(file?.type || '').toLowerCase();
      const name = String(file?.name || '').toLowerCase();
      const isGif = mime === 'image/gif' || name.endsWith('.gif');
      const isWebp = mime === 'image/webp' || name.endsWith('.webp');
      const isPng = mime === 'image/png' || name.endsWith('.png');

      if (preserveGif && isGif && file.size > 12 * 1024 * 1024) {
        reject(new Error('单张 GIF 超过 12MB，请适当压缩或粘贴图床链接 (URL)'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        // GIF 动态图（及小体积动态 WebP）直接保留原始 DataURL，绝不经 Canvas 压成静态图
        if (preserveGif && (isGif || (isWebp && file.size <= 6 * 1024 * 1024))) {
          resolve(String(reader.result || ''));
          return;
        }
        const img = new Image();
        img.onerror = () => reject(new Error('解析图片失败'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            if (width >= height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }
          const canvas = parentDoc.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const outMime = (preserveAlpha && (isPng || isWebp)) ? 'image/png' : 'image/jpeg';
          resolve(outMime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==================== 9. 局部列表构建器与各页面视图渲染 ====================
  function buildWxListInnerHtml() {
    const kw = (state.chatSearch || '').trim();
    const filteredContacts = kw
      ? state.chatData.contacts.filter(c => c.name.includes(kw) || c.messages.some(m => String(m.text || '').includes(kw)))
      : state.chatData.contacts;

    if (state.chatTab === 'contacts') {
      const sections = [
        { title: '群聊', items: filteredContacts.filter(c => c.type === 'group') },
        { title: '好友', items: filteredContacts.filter(c => c.type === 'single') },
      ];
      return `
        <div class="wx-row" data-chat-modal="add_friend"><div class="wx-avatar" style="background:#FA9D3B;">+</div><div class="wx-row-main"><div class="wx-row-name">新的朋友</div></div></div>
        <div class="wx-row" data-chat-modal="create_group"><div class="wx-avatar" style="background:#07C160;">群</div><div class="wx-row-main"><div class="wx-row-name">发起群聊</div></div></div>
        ${sections
          .filter(s => s.items.length > 0)
          .map(s => `<div class="wx-sec-title">${esc(s.title)}</div>` + s.items.map(c => `<div class="wx-row" data-chat-open="${esc(c.id)}">${renderWxAvatar(c)}<div class="wx-row-main"><div class="wx-row-name">${esc(c.name)}</div></div></div>`).join(''))
          .join('')}`;
    }

    const visibleChats = kw ? filteredContacts : filteredContacts.filter(c => c.type === 'group' || !c.hiddenInChatList);
    return visibleChats
      .map(c => {
        const last = c.messages[c.messages.length - 1];
        const previewText = last
          ? (last.type === 'voice' ? `[语音 ${last.duration || 4}"]` : last.type === 'recall' ? '[撤回了一条消息]' : last.text)
          : '';
        const preview = last ? (last.isMe || last.type === 'recall' ? previewText : `${last.sender}: ${previewText}`) : '点击发起对话';
        const unreadNum = Number(c.unread) || 0;
        return `
          <div class="wx-row" data-chat-open="${esc(c.id)}">
            <div class="wx-ava-wrap">
              ${renderWxAvatar(c)}
              ${unreadNum > 0 ? `<span class="wx-unread-badge">${unreadNum > 99 ? '99+' : unreadNum}</span>` : ''}
            </div>
            <div class="wx-row-main">
              <div class="wx-row-top">
                <span class="wx-row-name">${esc(c.name)}</span>
                <span class="wx-row-time">${esc(last?.time || '')}</span>
              </div>
              <div class="wx-row-sub">${esc(preview)}</div>
            </div>
            <button class="wx-row-del" data-chat-delete-session="${esc(c.id)}" title="删除此会话">×</button>
          </div>`;
      })
      .join('');
  }

  function renderWeiboPostCard(p) {
    const isTreehole = p.board === 'treehole';
    const isFollowed = state.weiboFollowed.includes(p.author);
    const isChar = !isTreehole && FIXED_CHAR_NAMES.includes(p.author);
    const avaBg = isTreehole ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : (state.avatars?.[p.author] ? 'transparent' : getCharColor(p.author));
    const avaInner = isTreehole
      ? '匿'
      : (state.avatars?.[p.author] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars[p.author])}" alt="${esc(p.author)}">` : esc(p.author[0] || '微'));
    return `
      <div class="wb-card">
        <div class="wb-card-head">
          <div class="wb-ava" style="background:${avaBg};">
            ${avaInner}
            ${isChar ? '<span class="wb-v-badge">V</span>' : ''}
          </div>
          <div class="wb-author-meta">
            <div class="wb-author-name">${esc(p.author)}${isTreehole ? '<span class="wb-th-pill">匿名树洞</span>' : ''}</div>
            <div class="wb-author-sub">${esc(p.time)} · 来自 ${esc(p.tag || (isTreehole ? '校园匿名墙' : '学园客户端'))}</div>
          </div>
          ${!isTreehole && p.author !== '我' ? `<button class="wb-follow-btn ${isFollowed ? 'followed' : ''}" data-wb-follow="${esc(p.author)}">${isFollowed ? '已关注' : '+ 关注'}</button>` : ''}
        </div>
        <div class="wb-body-txt">${formatWeiboText(p.content)}</div>
        <div class="wb-action-bar">
          <button class="wb-act-btn" data-wb-repost="${esc(p.id)}">${ICONS.wbRepost} <span>${Number(p.reposts) || 0}</span></button>
          <button class="wb-act-btn" data-wb-comment-toggle="${esc(p.id)}">${ICONS.wbComment} <span>${p.comments.length}</span></button>
          <button class="wb-act-btn ${p.liked ? 'liked' : ''}" data-wb-like="${esc(p.id)}">${ICONS.wbLike} <span>${p.likes}</span></button>
        </div>
        ${
          p.comments.length || state.weiboCommentTarget === p.id || state.weiboReactingId === p.id
            ? `<div class="wb-cmt-box">
                ${p.comments.map((c, ci) => `<div>${isTreehole ? `<span class="wb-floor-tag">${ci + 1}L</span>` : ''}<span class="wb-cmt-author">${esc(c.author)}：</span>${esc(c.content)}</div>`).join('')}
                ${state.weiboReactingId === p.id ? `<div style="font-size:11.5px;color:#FF8200;margin-top:4px;">${isTreehole ? '匿名校友正在围观吃瓜...' : '副 API 正在检索记忆并生成角色评论...'}</div>` : ''}
                ${
                  state.weiboCommentTarget === p.id
                    ? `<div style="display:flex;gap:6px;margin-top:4px;">
                         <input id="st-wb-cmt-input" class="wx-input" style="height:30px;font-size:12.5px;" value="${esc(state.weiboCommentDraft || '')}" placeholder="友善评论...">
                         <button class="wx-send-btn" style="height:30px;background:#FF8200;font-size:12px;" data-wb-cmt-send="${esc(p.id)}" ${state.weiboReactingId ? 'disabled' : ''}>发送</button>
                       </div>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>`;
  }

  function buildWeiboFeedInnerHtml() {
    const searchKw = (state.weiboSearch || '').trim();
    let posts = state.weiboData.posts;
    if (state.weiboTab === 'treehole') {
      posts = posts.filter(p => p.board === 'treehole');
    } else if (state.weiboTab === 'follow') {
      posts = posts.filter(p => p.board !== 'treehole' && (state.weiboFollowed.includes(p.author) || p.author === '我'));
    } else {
      posts = posts.filter(p => p.board !== 'treehole');
    }
    if (searchKw) posts = posts.filter(p => p.content.includes(searchKw) || p.author.includes(searchKw) || String(p.tag || '').includes(searchKw));
    const thBanner = state.weiboTab === 'treehole'
      ? `<div class="wb-th-banner">
           <span><strong>校园匿名树洞</strong> · 实时八卦当前地点与剧情怪事</span>
           <button class="wb-follow-btn" style="border-color:#6366f1;color:#4f46e5;background:#fff;flex-shrink:0;" data-wb-gen="1" ${state.weiboLoading ? 'disabled' : ''}>${state.weiboLoading ? '吃瓜中...' : '刷一刷吃瓜'}</button>
         </div>`
      : '';
    return thBanner + (posts.length
      ? posts.map(renderWeiboPostCard).join('')
      : `<div style="text-align:center;color:#999;font-size:13px;padding:64px 16px;">${state.weiboTab === 'treehole' ? '树洞暂时风平浪静' : '信息流还是空的'} <button class="wb-follow-btn" style="margin-left:8px;padding:5px 14px;" data-wb-gen="1">${state.weiboLoading ? '刷新中...' : '刷新'}</button></div>`);
  }

  function renderHome(parsed) {
    const world = state.statData?.世界 || {};
    const period = getCurrentPeriod(parsed);
    const eventToday = SPECIFIC_EVENTS[`${parsed.month}-${parsed.day}`];
    const totalUnread = getTotalUnreadCount();
    const wxBadgeHtml = totalUnread > 0 ? `<span class="app-unread-badge">${totalUnread > 99 ? '99+' : totalUnread}</span>` : '';
    const catalog = {
      calendar: `<button class="app-tile" data-app-id="calendar" data-open-app="calendar"><div class="app-icon ic-cal-dyn"><span class="ic-cal-wk">${esc(parsed.weekday)}</span><span class="ic-cal-day">${parsed.day}</span></div><span class="app-name">日历</span></button>`,
      characters: `<button class="app-tile" data-app-id="characters" data-open-app="characters"><div class="app-icon ic-char">${ICONS.characters}</div><span class="app-name">人物状态</span></button>`,
      timetable: `<button class="app-tile" data-app-id="timetable" data-open-app="timetable"><div class="app-icon ic-table">${ICONS.timetable}</div><span class="app-name">课程表</span></button>`,
      chat: `<button class="app-tile" data-app-id="chat" data-open-app="chat"><div class="app-icon ic-chat">${ICONS.wechat}</div>${wxBadgeHtml}<span class="app-name">微信</span></button>`,
      weibo: `<button class="app-tile" data-app-id="weibo" data-open-app="weibo"><div class="app-icon ic-weibo">${ICONS.weibo}</div><span class="app-name">微博</span></button>`,
      visitor: `<button class="app-tile" data-app-id="visitor" data-open-app="visitor"><div class="app-icon ic-visitor">${ICONS.visitor}</div><span class="app-name">异界来客</span></button>`,
      settings: `<button class="app-tile" data-app-id="settings" data-open-app="settings"><div class="app-icon ic-set">${ICONS.settings}</div><span class="app-name">设置</span></button>`,
    };
    const order = Array.isArray(state.config.appOrder) && state.config.appOrder.length === DEFAULT_APP_ORDER.length
      ? state.config.appOrder
      : DEFAULT_APP_ORDER;

    return `
      <div class="android-hero">
        <div class="android-clock">${esc(parsed.timeStr)}</div>
        <div class="android-date">${parsed.year}年${parsed.month}月${parsed.day}日 ${esc(parsed.weekday)} · ${esc(period)}</div>
      </div>
      <div class="android-meta-bar" data-open-app="calendar" title="点击查看学园日历">
        <div class="android-meta-left">
          ${ICONS.pin}
          <span>${esc(world.当前地点 || '图书馆')}</span>
          <span style="opacity:0.45;">|</span>
          <span>${esc(eventToday || world.当前章节 || '第1章')}</span>
        </div>
        <span class="android-meta-pill">${esc(world.游戏模式 || '自由模式')}</span>
      </div>
      <div id="st-app-grid" class="app-grid">${order.map(id => catalog[id] || '').join('')}</div>
      <div class="home-spacer"></div>
      <div class="home-dock">
        <button class="app-tile" data-open-app="chat" title="微信"><div class="app-icon ic-chat">${ICONS.wechat}</div>${wxBadgeHtml}</button>
        <button class="app-tile" data-open-app="weibo" title="微博"><div class="app-icon ic-weibo">${ICONS.weibo}</div></button>
        <button class="app-tile" data-open-app="characters" title="人物状态"><div class="app-icon ic-char">${ICONS.characters}</div></button>
        <button class="app-tile" data-open-app="settings" title="设置"><div class="app-icon ic-set">${ICONS.settings}</div></button>
      </div>
    `;
  }

  function renderCalendar(parsed) {
    const y = state.calYear;
    const m = state.calMonth;
    const daysInMonth = new Date(y, m, 0).getDate();
    const firstWeek = new Date(y, m - 1, 1).getDay();

    let cellsHtml = '';
    for (let i = 0; i < firstWeek; i++) cellsHtml += '<div></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday = y === parsed.year && m === parsed.month && d === parsed.day;
      const isSel = d === state.calSelectedDay;
      const ev = SPECIFIC_EVENTS[`${m}-${d}`];
      cellsHtml += `
        <div class="cal-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-day="${d}">
          <span>${d}</span>
          ${ev ? `<span class="cal-dot" title="${esc(ev)}"></span>` : ''}
        </div>`;
    }

    const selDate = new Date(y, m - 1, state.calSelectedDay);
    const selEv = SPECIFIC_EVENTS[`${m}-${state.calSelectedDay}`] || '普通日程，无特殊节日';
    const world = state.statData?.世界 || {};

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">学园日历</div>
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn-sm" data-cal-nav="-1">‹</button>
          <button class="btn-sm" data-cal-nav="0">今天</button>
          <button class="btn-sm" data-cal-nav="1">›</button>
        </div>
      </div>
      <div class="card">
        <div style="text-align:center;font-weight:600;margin-bottom:10px;color:#ffdf85;">${y}年 ${m}月</div>
        <div class="cal-grid" style="margin-bottom:6px;font-size:11px;color:rgba(255,255,255,0.55);">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid">${cellsHtml}</div>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;color:rgba(255,255,255,0.68);">${m}月${state.calSelectedDay}日 · ${WEEKDAY_NAMES[selDate.getDay()]}</span>
          <span class="pill-tag">${esc(world.当前章节 || '第1章')}</span>
        </div>
        <div style="margin-top:6px;font-size:13.5px;color:#ffdf85;font-weight:600;">${esc(selEv)}</div>
      </div>
    `;
  }

  function renderCharacters() {
    if (state.selectedChar) return renderCharacterDetail(state.selectedChar);
    const dynamicMembers = getOtherCharNames().map(name => ({
      name, group: 'other', role: '其他角色', color: getCharColor(name), avatar: name[0] || '角',
    }));
    const allMembers = [...FIXED_CHARS, ...dynamicMembers];
    const filtered = state.charFilter === 'all' ? allMembers : allMembers.filter(m => m.group === state.charFilter);

    const listHtml = filtered.length
      ? filtered
          .map(m => {
            const rec = getCharRecord(m.name) || {};
            const favor = Math.max(0, Math.min(100, Number(rec.好感度) || 0));
            const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
            const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
            const stage = getDepthStage(depth);
            const hintTotal = normalizeShortHints(rec.短期暗示).length + normalizePermHints(rec.永久暗示).length;
            const customAva = state.avatars?.[m.name];
            return `
              <div class="char-card" data-select-char="${esc(m.name)}">
                ${
                  customAva
                    ? `<div class="avatar" style="overflow:hidden;background:transparent;"><img class="wx-avatar-img" src="${esc(customAva)}" alt="${esc(m.name)}"></div>`
                    : `<div class="avatar" style="background:${m.color};">${esc(m.avatar)}</div>`
                }
                <div class="char-meta">
                  <div class="char-name-row">
                    <span>${esc(m.name)}</span>
                    <span style="display:flex;align-items:center;gap:5px;">
                      ${hintTotal ? `<span class="hint-badge">暗示 ${hintTotal}</span>` : ''}
                      <span style="font-size:11px;color:${stage.color};">${esc(stage.label)}</span>
                    </span>
                  </div>
                  <div class="char-sub">状态：${esc(rec.当前状态 || '正常')}</div>
                  <div class="mini-bars">
                    <span>好感 ${favor}</span>
                    <span>催眠 ${hypno}%</span>
                    <span>深度 ${depth}/150</span>
                  </div>
                </div>
              </div>`;
          })
          .join('')
      : `<div class="card" style="text-align:center;color:rgba(255,255,255,0.6);font-size:12.5px;">该分组下暂无人物记录</div>`;

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">人物状态</div>
        </div>
        <button class="btn-sm" data-refresh-mvu="1">刷新</button>
      </div>
      <div class="seg-bar" style="grid-template-columns:repeat(4,1fr);">
        <button class="seg-btn ${state.charFilter === 'all' ? 'active' : ''}" data-char-filter="all">全部</button>
        <button class="seg-btn ${state.charFilter === 'heroine' ? 'active' : ''}" data-char-filter="heroine">女主</button>
        <button class="seg-btn ${state.charFilter === 'sidekick' ? 'active' : ''}" data-char-filter="sidekick">跟班</button>
        <button class="seg-btn ${state.charFilter === 'other' ? 'active' : ''}" data-char-filter="other">其他</button>
      </div>
      ${listHtml}
    `;
  }

  function renderCharacterDetail(name) {
    const rec = getCharRecord(name) || {};
    const favor = Math.max(0, Math.min(100, Number(rec.好感度) || 0));
    const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
    const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
    const stage = getDepthStage(depth);
    const shortHints = normalizeShortHints(rec.短期暗示);
    const permHints = normalizePermHints(rec.永久暗示);

    let tabHtml = '';
    if (state.charDetailTab === 'face') {
      tabHtml = `<div class="card" style="font-size:13px;line-height:1.68;">${esc(rec.脸部描写 || '暂无神态描写')}</div>`;
    } else if (state.charDetailTab === 'clothes') {
      tabHtml = `<div class="card" style="font-size:13px;line-height:1.68;">${esc(rec.当前穿着 || '暂无穿着描写')}</div>`;
    } else if (state.charDetailTab === 'privacy') {
      const underwear = String(rec.内衣 || '未暴露').trim();
      const clothes = String(rec.当前穿着 || '').trim();
      const depth = Number(rec.催眠深度) || 0;
      const sealed = !underwear || underwear === '未暴露' || underwear.includes('未暴露') || underwear === '未知';
      const isRevealed = !sealed && state.privacyRevealed;
      const isStripped = !sealed && isRevealed && depth > 100 && state.privacyStripped;
      const legInfo = parseLegwear(clothes, underwear);
      const canStrip = !sealed && isRevealed && depth > 100;
      tabHtml = `
        <div class="card peek-card">
          <div id="st-peek-stage" class="peek-stage ${sealed ? 'is-sealed' : ''}"
               data-sealed="${sealed ? '1' : '0'}"
               data-depth="${depth}"
               data-underwear="${esc(underwear)}"
               data-clothes="${esc(clothes)}">
            <div class="peek-top-bar">
              <span id="st-peek-badge" class="peek-badge">
                ${sealed ? '🔒 未暴露 · 拖不动' : isStripped ? '已褪下胖次' : isRevealed ? '向下拉整理裙摆' : '按住裙摆向上掀'}
              </span>
              ${!sealed ? `<span class="peek-badge leg">腿部：${esc(legInfo.label)}</span>` : ''}
            </div>
            <div id="st-peek-aura" class="peek-hypno-aura ${!sealed && depth > 100 ? 'active' : ''}"></div>
            ${sealed
              ? `<div class="peek-sealed-back">
                   <div style="font-size:20px;">🔒</div>
                   <div>防线未破 · 尚未暴露</div>
                 </div>`
              : `<div id="st-peek-svg-wrap" class="peek-svg-wrap"></div>`
            }
            <canvas id="st-peek-canvas" class="peek-canvas"></canvas>
            <div id="st-peek-toast" class="peek-toast"></div>
          </div>
          <div class="peek-info-box">
            <div class="peek-info-head">
              <span class="peek-info-label">${sealed ? '防线未破' : '隐私变量 · 内衣'}</span>
              <span id="st-peek-tags" class="peek-info-tags">${sealed ? '未暴露' : ''}</span>
            </div>
            <div id="st-peek-desc" class="peek-info-text ${sealed || !isRevealed ? 'muted' : ''}">
              ${sealed
                ? '当前处于未暴露状态，裙摆被牢牢压住无法掀起。'
                : isRevealed
                  ? esc(underwear)
                  : '向上掀起裙摆后查看当前胖次样式描写…'}
            </div>
          </div>
          <div class="peek-actions">
            <button id="st-peek-lift-btn" class="peek-btn peek-btn-primary" ${sealed ? 'disabled' : ''}>
              ${sealed ? '尚未暴露 · 无法掀开' : isRevealed ? '整理放下裙摆' : '一键掀开裙摆'}
            </button>
            <button id="st-peek-strip-btn" class="peek-btn peek-btn-strip ${isStripped ? 'active' : ''}" ${canStrip ? '' : 'disabled'}>
              ${sealed ? '尚未暴露' : depth > 100 ? (isStripped ? '帮她穿回胖次' : '褪下胖次') : '深度>100可褪下'}
            </button>
          </div>
        </div>`;
    } else {
      const shortHtml = shortHints.length
        ? shortHints
            .map(h => `
              <div class="hint-item">
                <div class="hint-item-head">
                  <b style="color:#ffdf85;">${esc(h.key)}</b>
                  <span style="font-size:10.5px;color:rgba(255,255,255,0.55);">截止：${esc(h.end || '未设定')}</span>
                </div>
                <div style="font-size:12.5px;line-height:1.55;">${esc(h.content)}</div>
              </div>`)
            .join('')
        : '<div style="color:rgba(255,255,255,0.5);font-size:12px;margin-bottom:8px;">暂无短期暗示</div>';

      const permHtml = permHints.length
        ? permHints
            .map(h => `
              <div class="hint-item" style="border-color:rgba(216,180,254,0.22);">
                <div class="hint-item-head"><b style="color:#d8b4fe;">${esc(h.key)}</b></div>
                <div style="font-size:12.5px;line-height:1.55;">${esc(h.content)}</div>
              </div>`)
            .join('')
        : '<div style="color:rgba(255,255,255,0.5);font-size:12px;">暂无永久暗示</div>';

      tabHtml = `
        <div class="card">
          <div style="font-size:12px;font-weight:600;color:#ffdf85;margin-bottom:8px;">短期暗示（${shortHints.length}）</div>
          ${shortHtml}
          <div style="font-size:12px;font-weight:600;color:#d8b4fe;margin:10px 0 8px;">永久暗示（${permHints.length}）</div>
          ${permHtml}
        </div>`;
    }

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-back-charlist="1">${ICONS.back}</button>
          <div class="app-title">${esc(name)}</div>
        </div>
        <span class="pill-tag" style="color:${stage.color};border-color:${stage.color};">${esc(stage.label)} · ${depth}/150</span>
      </div>
      <div class="card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
          ${
            state.avatars?.[name]
              ? `<div class="avatar" style="width:46px;height:46px;overflow:hidden;background:transparent;"><img class="wx-avatar-img" src="${esc(state.avatars[name])}" alt="${esc(name)}"></div>`
              : `<div class="avatar" style="width:46px;height:46px;background:${getCharColor(name)};">${esc(name[0] || '角')}</div>`
          }
          <div style="flex:1;min-width:0;">
            <div style="font-size:14.5px;font-weight:600;color:#fff;">${esc(name)}</div>
            <div style="font-size:12px;color:#ffdf85;margin-top:3px;">当前状态：${esc(rec.当前状态 || '正常')}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;"><span>好感度</span><span>${favor}/100</span></div>
        <div class="prog-track"><div class="prog-favor" style="width:${favor}%;"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:8px;"><span>催眠度</span><span>${hypno}/100</span></div>
        <div class="prog-track"><div class="prog-hypno" style="width:${hypno}%;"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:8px;"><span>催眠深度</span><span>${depth}/150</span></div>
        <div class="prog-track"><div class="prog-depth" style="width:${Math.round((depth / 150) * 100)}%;"></div></div>
      </div>
      <div class="sub-tabs">
        <button class="sub-tab ${state.charDetailTab === 'face' ? 'active' : ''}" data-char-tab="face">神态</button>
        <button class="sub-tab ${state.charDetailTab === 'clothes' ? 'active' : ''}" data-char-tab="clothes">穿着</button>
        <button class="sub-tab ${state.charDetailTab === 'privacy' ? 'active' : ''}" data-char-tab="privacy">隐私</button>
        <button class="sub-tab ${state.charDetailTab === 'hints' ? 'active' : ''}" data-char-tab="hints">暗示</button>
      </div>
      ${tabHtml}
    `;
  }

  function renderTimetable(parsed) {
    const curPeriod = getCurrentPeriod(parsed);
    const dayBtns = [1, 2, 3, 4, 5]
      .map(d => `<button class="seg-btn ${state.timetableDay === d ? 'active' : ''}" data-tt-day="${d}">周${'日一二三四五六'[d]}</button>`)
      .join('');
    const lessons = TIMETABLE_DATA[state.timetableDay] || [];
    const rows = lessons
      .map(item => {
        const isNow = parsed.weekDayNum === state.timetableDay && curPeriod === item.period;
        return `
          <div class="tt-row ${isNow ? 'current' : ''}">
            <div>
              <div style="font-weight:600;">${esc(item.period)} · ${esc(item.name)}</div>
              <div style="font-size:11px;opacity:0.7;margin-top:2px;">${esc(item.time)}</div>
            </div>
            ${isNow ? '<span class="pill-tag">进行中</span>' : ''}
          </div>`;
      })
      .join('');

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">学园课程表</div>
        </div>
        <span class="pill-tag">${esc(curPeriod)}</span>
      </div>
      <div class="seg-bar" style="grid-template-columns:repeat(5,1fr);">${dayBtns}</div>
      ${rows}
    `;
  }

  function renderChat() {
    ensureDynamicContacts();
    const parsed = parseGameTime();

    if (state.chatModal === 'add_friend') {
      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-modal="">${ICONS.back}</button>
            <div class="wx-header-title">添加朋友</div>
            <div style="width:32px;"></div>
          </div>
          <div class="wx-scroll-gray">
            <div class="wx-form-box">
              <div class="wx-form-card">
                <label class="wx-form-label">对方姓名 / 昵称</label>
                <input id="st-new-friend-name" class="wx-form-input" value="${esc(state.newFriendName)}" placeholder="例如：图书管理员 / 保健室老师">
              </div>
              <div class="wx-form-card">
                <label class="wx-form-label">人设备注（可选，若世界书已有可留空）</label>
                <input id="st-new-friend-bio" class="wx-form-input" value="${esc(state.newFriendBio)}" placeholder="性格、身份、说话习惯等">
              </div>
              <button class="wx-primary-btn" data-confirm-add-friend="1">添加到通讯录</button>
            </div>
          </div>
        </div>`;
    }

    if (state.chatModal === 'create_group') {
      const singles = state.chatData.contacts.filter(c => c.type === 'single');
      const selectedSet = new Set(state.newGroupMembers || []);
      const checks = singles.length
        ? singles
            .map(c => {
              const checked = selectedSet.has(c.name);
              return `
                <div data-toggle-grp-member="${esc(c.name)}" style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #EFEFEF;font-size:14px;cursor:pointer;user-select:none;">
                  <span style="width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:1.5px solid ${checked ? '#07C160' : '#CCCCCC'};background:${checked ? '#07C160' : '#FFFFFF'};color:#FFFFFF;font-size:12px;font-weight:700;">${checked ? '✓' : ''}</span>
                  ${renderWxAvatar(c, true)}
                  <span style="flex:1;color:#191919;">${esc(c.name)}</span>
                </div>`;
            })
            .join('')
        : '<div style="padding:12px 0;font-size:12.5px;color:#888;text-align:center;">暂无可选好友</div>';
      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-modal="">${ICONS.back}</button>
            <div class="wx-header-title">发起群聊</div>
            <div style="width:32px;"></div>
          </div>
          <div class="wx-scroll-gray">
            <div class="wx-form-box">
              <div class="wx-form-card">
                <label class="wx-form-label">群聊名称</label>
                <input id="st-new-group-name" class="wx-form-input" value="${esc(state.newGroupName)}" placeholder="例如：学生会内部群">
              </div>
              <div class="wx-form-card">
                <label class="wx-form-label">选择群成员（已选 ${selectedSet.size} 人，至少 2 人）</label>
                ${checks}
              </div>
              <button class="wx-primary-btn" data-confirm-create-group="1">完成建群</button>
            </div>
          </div>
        </div>`;
    }

    if (state.activeChatId) {
      const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
      if (!session) {
        state.activeChatId = null;
        return renderChat();
      }
      const title = session.type === 'group' ? `${session.name}(${session.members.length})` : session.name;

      if (state.chatSettingsOpen) {
        const targetPerson = session.type === 'single' ? session.name : '';
        return `
          <div class="wx-app">
            <div class="wx-header">
              <button class="wx-icon-btn" data-wx-settings="0">${ICONS.back}</button>
              <div class="wx-header-title">聊天详情</div>
              <div style="width:32px;"></div>
            </div>
            <div class="wx-scroll-gray">
              <div class="wx-form-box">
                ${
                  targetPerson
                    ? `<div class="wx-form-card">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                          ${renderPersonAvatar(targetPerson, 'wx-avatar')}
                          <div>
                            <div style="font-size:14px;font-weight:600;">${esc(targetPerson)} 的头像</div>
                            <div style="font-size:11px;color:#888;">全局同步到微信列表、群聊与人物页</div>
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;margin-bottom:6px;">
                          <input id="wx-ava-url" class="wx-form-input" placeholder="粘贴头像图片 URL" value="${esc(state.avatars?.[targetPerson] && !state.avatars[targetPerson].startsWith('data:') ? state.avatars[targetPerson] : '')}">
                          <button class="wx-send-btn" style="height:34px;font-size:12px;" data-wx-save-ava="${esc(targetPerson)}">应用</button>
                        </div>
                        <div style="display:flex;gap:6px;align-items:center;">
                          <input id="wx-ava-file" data-ava-target="${esc(targetPerson)}" type="file" accept="image/*" class="wx-form-input" style="padding:5px;font-size:12px;">
                          ${state.avatars?.[targetPerson] ? `<button class="wx-ai-btn" style="height:32px;font-size:11.5px;border-color:#ccc;color:#666;background:#f5f5f5;" data-wx-reset-ava="${esc(targetPerson)}">重置</button>` : ''}
                        </div>
                      </div>`
                    : ''
                }
                <div class="wx-form-card">
                  <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                    ${renderPersonAvatar('我', 'wx-avatar')}
                    <div style="font-size:14px;font-weight:600;">我的头像</div>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input id="wx-my-ava-file" data-ava-target="我" type="file" accept="image/*" class="wx-form-input" style="padding:5px;font-size:12px;">
                    ${state.avatars?.['我'] ? `<button class="wx-ai-btn" style="height:32px;font-size:11.5px;border-color:#ccc;color:#666;background:#f5f5f5;" data-wx-reset-ava="我">重置</button>` : ''}
                  </div>
                </div>
                <div class="wx-form-card">
                  <label class="wx-form-label" style="font-weight:600;color:#222;">当前聊天背景</label>
                  <div style="display:flex;gap:6px;margin-bottom:6px;">
                    <input id="wx-bg-url" class="wx-form-input" placeholder="粘贴聊天背景图片 URL" value="${esc(session.chatBg && !session.chatBg.startsWith('data:') ? session.chatBg : '')}">
                    <button class="wx-send-btn" style="height:34px;font-size:12px;" data-wx-save-bg="${esc(session.id)}">应用</button>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input id="wx-bg-file" data-bg-session="${esc(session.id)}" type="file" accept="image/*" class="wx-form-input" style="padding:5px;font-size:12px;">
                    ${session.chatBg ? `<button class="wx-ai-btn" style="height:32px;font-size:11.5px;border-color:#ccc;color:#666;background:#f5f5f5;" data-wx-reset-bg="${esc(session.id)}">默认底色</button>` : ''}
                  </div>
                </div>
                <button class="wx-primary-btn" style="background:#FFFFFF;color:#333;border:1px solid #DFDFDF;" data-chat-clear="${esc(session.id)}">清空当前聊天记录</button>
                <button class="wx-primary-btn" style="background:#FFFFFF;color:#DC2626;border:1px solid #FECACA;" data-chat-delete-session="${esc(session.id)}">${session.type === 'group' ? '删除并退出群聊' : '删除该聊天会话'}</button>
              </div>
            </div>
          </div>`;
      }

      const msgsHtml = session.messages.length
        ? session.messages
            .map((m, idx) => {
              const showTime = idx === 0 || (m.time && m.time !== session.messages[idx - 1]?.time);
              if (m.type === 'recall') {
                return `${showTime && m.time ? `<div class="wx-time-chip">${esc(m.time)}</div>` : ''}<div class="wx-recall-pill">${esc(m.text || `${m.sender || '对方'} 撤回了一条消息`)}</div>`;
              }
              const isVoice = m.type === 'voice';
              const isPlaying = isVoice && state.playingVoiceKey === `${session.id}:${idx}`;
              const voiceDur = Number(m.duration) || 4;
              const voiceW = Math.min(194, Math.max(78, 66 + voiceDur * 6));
              const voiceWaveSvg = `<svg class="wx-voice-wave" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M9.5 8.8a4.5 4.5 0 0 1 0 6.4"/><path d="M13 6a8.5 8.5 0 0 1 0 12"/></svg>`;
              const resolvedStkUrl = m.type === 'sticker' ? resolveStickerUrl(m) : '';
              const contentHtml =
                m.type === 'sticker' && resolvedStkUrl
                  ? `<img class="wx-sticker-img" src="${esc(resolvedStkUrl)}" alt="${esc(m.stickerNote || '表情')}" title="${esc(m.stickerNote || '')}">`
                  : isVoice
                    ? `<button type="button" class="wx-bubble ${m.isMe ? 'me' : 'other'} wx-voice-btn ${isPlaying ? 'wx-voice-playing' : ''}" style="width:${voiceW}px;" data-play-voice="${idx}" title="点击播放语音并展开转文字">
                         ${voiceWaveSvg}<span class="wx-voice-dur">${voiceDur}"</span>
                       </button>${!m.played && !m.isMe ? '<span class="wx-voice-unread"></span>' : ''}`
                    : `<div class="wx-bubble ${m.isMe ? 'me' : 'other'}">${esc(m.text)}</div>`;
              const voiceSttHtml = isVoice && m.expanded
                ? `<div class="wx-voice-stt"><div class="wx-voice-stt-tag">语音转文字</div><div>${esc(m.transcript || m.text)}</div></div>`
                : '';
              return `
                ${showTime && m.time ? `<div class="wx-time-chip">${esc(m.time)}</div>` : ''}
                <div class="wx-msg-row ${m.isMe ? 'me' : 'other'}">
                  ${renderPersonAvatar(m.isMe ? '我' : m.sender, 'wx-avatar-sm')}
                  <div class="wx-msg-col">
                    ${!m.isMe && session.type === 'group' ? `<div class="wx-sender-name">${esc(m.sender)}</div>` : ''}
                    <div class="wx-msg-wrap">
                      ${contentHtml}
                      <button class="wx-msg-del" data-del-msg="${idx}" title="删除此条消息">×</button>
                    </div>
                    ${voiceSttHtml}
                  </div>
                </div>`;
            })
            .join('')
        : `<div class="wx-time-chip">${esc(parsed.timeStr)}</div>
           <div style="text-align:center;color:#888;font-size:12px;margin-top:8px;background:rgba(255,255,255,0.65);padding:6px 10px;border-radius:8px;align-self:center;">发条消息或表情，再点「AI回复」开始聊天</div>`;

      const drawerHtml = state.chatStickerOpen
        ? `<div class="wx-sticker-drawer">
            ${
              state.stickers.length
                ? state.stickers
                    .map(s => `<button class="wx-stk-pick" data-send-sticker="${esc(s.id)}" title="${esc(s.note)}"><img src="${esc(s.url)}" alt="${esc(s.note)}"><span>${esc(s.note)}</span></button>`)
                    .join('')
                : `<div style="grid-column:1/-1;text-align:center;font-size:12px;color:#888;padding:18px 8px;">暂无自定义表情包<br><button class="wx-send-btn" style="margin-top:8px;height:28px;font-size:12px;" data-open-stickers-cfg="1">去「设置 → 表情包库」添加</button></div>`
            }
          </div>`
        : '';

      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-open="">${ICONS.back}</button>
            <div class="wx-header-title">${esc(title)}</div>
            <button class="wx-icon-btn" data-wx-settings="1" title="聊天详情" style="font-size:18px;font-weight:700;letter-spacing:1px;">···</button>
          </div>
          <div id="st-wx-msg-area" class="wx-msg-area">
            ${msgsHtml}
            ${state.chatSending || state.proactiveTypingId === session.id ? `<div class="wx-time-chip">对方正在输入...</div>` : ''}
          </div>
          ${state.chatSyncStatus ? `<div class="wx-sync-tip">${esc(state.chatSyncStatus)}</div>` : ''}
          ${drawerHtml}
          <div class="wx-input-bar">
            <button class="wx-icon-btn" data-wx-toggle-stk="1" title="表情包" style="color:${state.chatStickerOpen ? '#07C160' : '#444'};">${ICONS.smile}</button>
            <input id="st-chat-input" class="wx-input" value="${esc(state.chatDraft || '')}" placeholder="输入消息（回车仅发送）..." ${state.chatSending ? 'disabled' : ''}>
            <button class="wx-send-btn" data-send-chat="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>发送</button>
            <button class="wx-ai-btn" data-trigger-ai="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>${state.chatSending ? '思考中' : 'AI回复'}</button>
          </div>
        </div>`;
    }

    const popoverHtml = state.chatMenuOpen
      ? `<div class="wx-popover">
          <button class="wx-popover-item" data-chat-modal="create_group">发起群聊</button>
          <button class="wx-popover-item" data-chat-modal="add_friend">添加朋友</button>
        </div>`
      : '';

    return `
      <div class="wx-app">
        <div class="wx-header">
          <button class="wx-icon-btn" data-open-app="home">${ICONS.back}</button>
          <div class="wx-header-title">${state.chatTab === 'contacts' ? '通讯录' : '微信'}</div>
          <button class="wx-icon-btn" data-wx-menu="1" title="更多">${ICONS.plusCircle}</button>
          ${popoverHtml}
        </div>
        <div class="wx-search-wrap">
          <div class="wx-search-box">
            ${ICONS.search}
            <input id="st-wx-search" class="wx-search-input" value="${esc(state.chatSearch)}" placeholder="搜索联系人或聊天记录">
          </div>
        </div>
        <div id="st-wx-list-body" class="wx-scroll">${buildWxListInnerHtml()}</div>
        <div class="wx-tabbar">
          <button class="wx-tab ${state.chatTab === 'chats' ? 'active' : ''}" data-wx-tab="chats">${ICONS.wxTabChat}<span>微信</span></button>
          <button class="wx-tab ${state.chatTab === 'contacts' ? 'active' : ''}" data-wx-tab="contacts">${ICONS.wxTabContacts}<span>通讯录</span></button>
        </div>
      </div>`;
  }

  function renderWeibo() {
    const parsed = parseGameTime();
    const world = state.statData?.世界 || {};
    const eventToday = SPECIFIC_EVENTS[`${parsed.month}-${parsed.day}`] || '校园日常';

    let mainHtml = '';
    if (state.weiboBottomTab === 'msg') {
      const myRelated = [];
      state.weiboData.posts.forEach(p => {
        const isMyPost = p.author === '我' || Boolean(p.isMePost);
        const firstMyCmtIdx = (p.comments || []).findIndex(c => c.isMe || c.author === '我');
        (p.comments || []).forEach((c, idx) => {
          const isSelfCmt = Boolean(c.isMe) || c.author === '我' || (p.isMePost && c.author === '匿名楼主');
          if (isSelfCmt) return;
          if (isMyPost) {
            myRelated.push({ who: c.author, action: `评论了你的${p.board === 'treehole' ? '匿名树洞' : '微博'}：${c.content}`, time: p.time });
          } else if (c.replyToMe || (firstMyCmtIdx >= 0 && idx > firstMyCmtIdx)) {
            myRelated.push({ who: c.author, action: `在「${p.author}」的${p.board === 'treehole' ? '树洞' : '微博'}下回复了你：${c.content}`, time: p.time });
          }
        });
      });
      mainHtml = `<div class="wb-feed">${
        myRelated.length
          ? myRelated.slice(0, 12).map(item => `
              <div class="wb-card" style="display:flex;gap:10px;align-items:center;">
                <div class="wb-ava" style="width:34px;height:34px;font-size:13px;background:${state.avatars?.[item.who] ? 'transparent' : getCharColor(item.who)};">${state.avatars?.[item.who] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars[item.who])}">` : esc(item.who[0])}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:13px;font-weight:600;">${esc(item.who)} <span style="font-size:11px;color:#999;font-weight:400;">${esc(item.time)}</span></div>
                  <div style="font-size:12.5px;color:#555;margin-top:2px;">${esc(item.action)}</div>
                </div>
              </div>`).join('')
          : `<div style="text-align:center;color:#999;font-size:13px;padding:48px 0;">暂时没有新的互动消息</div>`
      }</div>`;
    } else if (state.weiboBottomTab === 'me') {
      const myPosts = state.weiboData.posts.filter(p => p.author === '我');
      const totalLikes = myPosts.reduce((s, p) => s + (Number(p.likes) || 0), 0);
      mainHtml = `
        <div class="wb-feed">
          <div class="wb-card" style="display:flex;align-items:center;gap:12px;">
            <div class="wb-ava" style="width:48px;height:48px;background:${state.avatars?.['我'] ? 'transparent' : '#3b82f6'};font-size:18px;">${state.avatars?.['我'] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars['我'])}">` : '我'}</div>
            <div>
              <div style="font-size:16px;font-weight:700;">我（学园学生）</div>
              <div style="font-size:12px;color:#888;margin-top:3px;">微博 ${myPosts.length} · 关注 ${state.weiboFollowed.length} · 获赞 ${totalLikes}</div>
            </div>
          </div>
          ${myPosts.length ? myPosts.map(renderWeiboPostCard).join('') : `<div style="text-align:center;color:#999;font-size:13px;padding:36px 0;">你还没有发过微博，点右上角「+」发一条吧</div>`}
        </div>`;
    } else if (state.weiboTab === 'hot') {
      const hotTopics = [
        { title: eventToday, tag: '爆', bg: '#e6162d', heat: '128.4万' },
        { title: `${world.当前地点 || '图书馆'}偶遇学生会`, tag: '热', bg: '#ff8200', heat: '86.2万' },
        { title: '期中考试前百名榜单出炉', tag: '新', bg: '#ff5277', heat: '64.9万' },
        { title: '日高舞夜今日穿搭讨论', tag: '热', bg: '#ff8200', heat: '52.1万' },
        { title: '放学后社团活动吐槽墙', tag: '', bg: '', heat: '31.7万' },
        { title: '校园匿名表白墙今日精选', tag: '新', bg: '#ff5277', heat: '24.5万' },
      ];
      mainHtml = `
        <div class="wb-feed" style="gap:0;">
          <div style="padding:8px 14px;font-size:12px;color:#888;background:#F7F7F7;">点击任意热搜词，用副 API 实时生成该话题下的校园热议</div>
          ${hotTopics
            .map((h, i) => `
              <div class="wb-hot-row" data-wb-hot="${esc(h.title)}">
                <div class="wb-hot-rank ${i < 3 ? 'top' : ''}">${i + 1}</div>
                <div class="wb-hot-title">${esc(h.title)}</div>
                <span class="wb-hot-heat">${esc(h.heat)}</span>
                ${h.tag ? `<span class="wb-hot-tag" style="background:${h.bg};">${h.tag}</span>` : ''}
              </div>`)
            .join('')}
        </div>`;
    } else {
      mainHtml = `<div id="st-wb-feed-body" class="wb-feed">${buildWeiboFeedInnerHtml()}</div>`;
    }

    const composeModal = state.weiboComposeOpen
      ? `
        <div class="wb-compose-overlay">
          <div class="wx-header" style="background:#fff;">
            <button class="wx-icon-btn" style="font-size:14px;width:auto;padding:0 6px;" data-wb-compose="0">取消</button>
            <div class="wx-header-title">${state.weiboTab === 'treehole' ? '发匿名树洞' : '发微博'}</div>
            <button class="wx-send-btn" style="height:30px;background:${state.weiboTab === 'treehole' ? '#6366f1' : '#FF8200'};border-radius:999px;font-size:13px;" data-wb-post="1">发送</button>
          </div>
          <textarea id="st-wb-draft" class="wb-compose-area" placeholder="${state.weiboTab === 'treehole' ? '匿名发布校园八卦或吐槽，不会暴露你的真实身份...' : '分享此刻校园新鲜事...（支持输入 #话题#）'}">${esc(state.weiboDraft)}</textarea>
          <div style="padding:10px 14px;border-top:1px solid #F0F0F0;display:flex;gap:8px;flex-wrap:wrap;">
            <button class="wb-follow-btn" data-wb-insert-topic="${esc(eventToday)}">#${esc(eventToday)}#</button>
            <button class="wb-follow-btn" data-wb-insert-topic="${esc(world.当前地点 || '图书馆')}打卡">#${esc(world.当前地点 || '图书馆')}打卡#</button>
          </div>
        </div>`
      : '';

    return `
      <div class="wb-app">
        <div class="wb-topbar">
          <button class="wb-top-btn" data-open-app="home" title="返回主页">${ICONS.back}</button>
          ${
            state.weiboBottomTab === 'home'
              ? `<div style="flex:1;display:flex;justify-content:center;gap:14px;">
                  <button class="wb-subtab ${state.weiboTab === 'follow' ? 'active' : ''}" data-wb-tab="follow">关注</button>
                  <button class="wb-subtab ${state.weiboTab === 'recommend' ? 'active' : ''}" data-wb-tab="recommend">发现</button>
                  <button class="wb-subtab ${state.weiboTab === 'hot' ? 'active' : ''}" data-wb-tab="hot">热榜</button>
                  <button class="wb-subtab ${state.weiboTab === 'treehole' ? 'active' : ''}" data-wb-tab="treehole">树洞</button>
                </div>`
              : `<div style="flex:1;text-align:center;font-size:15px;font-weight:700;color:#222;">${state.weiboBottomTab === 'msg' ? '互动消息' : '我的主页'}</div>`
          }
          <button class="wb-top-btn ${state.weiboLoading ? 'wb-spinning' : ''}" data-wb-gen="1" title="刷一刷生成动态" ${state.weiboLoading ? 'disabled' : ''}>${ICONS.refresh}</button>
          <button class="wb-top-btn" style="background:#FF8200;color:#fff;width:26px;height:26px;font-size:17px;line-height:26px;" data-wb-compose="1" title="写微博">+</button>
        </div>
        ${
          state.weiboBottomTab === 'home' && state.weiboTab !== 'hot'
            ? `<div style="background:#FFFFFF;padding:6px 12px 8px;border-bottom:1px solid #EFEFEF;flex-shrink:0;">
                <div class="wb-search-pill">
                  ${ICONS.search}
                  <input id="st-wb-search" class="wb-search-input" value="${esc(state.weiboSearch)}" placeholder="搜索校园微博 / #${esc(eventToday)}#">
                </div>
              </div>`
            : ''
        }
        ${mainHtml}
        <div class="wb-bottombar">
          <button class="wb-nav-item ${state.weiboBottomTab === 'home' ? 'active' : ''}" data-wb-bottom="home">${ICONS.wbHome}<span>首页</span></button>
          <button class="wb-nav-item ${state.weiboBottomTab === 'msg' ? 'active' : ''}" data-wb-bottom="msg">${ICONS.wbMsg}<span>消息</span></button>
          <button class="wb-nav-item ${state.weiboBottomTab === 'me' ? 'active' : ''}" data-wb-bottom="me">${ICONS.wbMe}<span>我的</span></button>
        </div>
        ${composeModal}
      </div>`;
  }

  function renderVisitor() {
    const prog = getKomaroUnlockProgress();
    const affPct = Math.min(100, Math.round((prog.maxAff / prog.affGoal) * 100));
    const hypPct = Math.min(100, Math.round((prog.maxHyp / prog.hypGoal) * 100));
    const komaroAva = state.avatars?.['小麻吕'] || DEFAULT_AVATARS['小麻吕'];

    return `
      <div class="app-header">
        <button class="back-btn" data-open-app="home">${ICONS.back}</button>
        <div class="app-title">异界来客</div>
        <span class="vis-tag ${prog.unlocked ? 'ok' : ''}">${prog.unlocked ? '已解锁 1/1' : '隐藏 0/1'}</span>
      </div>
      <div class="vis-hero">
        <div class="vis-row">
          <div class="vis-ava ${prog.unlocked ? '' : 'locked'}">
            <img src="${esc(komaroAva)}" alt="陆奥小麻吕">
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:15.5px;font-weight:700;color:#fff;display:flex;align-items:center;gap:6px;">
              <span>陆奥小麻吕</span>
              <span class="vis-tag ${prog.unlocked ? 'ok' : ''}">${prog.unlocked ? '已相遇' : '灰白世界'}</span>
            </div>
            <div style="font-size:11.5px;color:rgba(255,255,255,0.72);margin-top:3px;">《学生会也有洞！》联动 · 樱川高校其他班 · 131cm 数学特招生</div>
            <div style="font-size:11px;color:rgba(255,223,133,0.88);margin-top:4px;">“那是我记忆里，最后一次看见有颜色的世界……”</div>
          </div>
        </div>

        <div class="vis-cond">
          <div style="font-weight:600;color:#fff;">前往坡道转角 · 解锁条件（满足任意一项即可）</div>
          <div class="vis-cond-item">
            <span style="color:rgba(255,255,255,0.78);">任一女主好感度 ≥ ${prog.affGoal}</span>
            <span style="color:${prog.maxAff >= prog.affGoal ? '#86efac' : '#fde68a'};font-weight:600;">${prog.maxAff} / ${prog.affGoal}</span>
          </div>
          <div class="vis-bar"><div class="vis-bar-fill" style="width:${affPct}%;"></div></div>
          <div class="vis-cond-item" style="margin-top:8px;">
            <span style="color:rgba(255,255,255,0.78);">任一女主催眠度 ≥ ${prog.hypGoal}%</span>
            <span style="color:${prog.maxHyp >= prog.hypGoal ? '#86efac' : '#fde68a'};font-weight:600;">${prog.maxHyp}% / ${prog.hypGoal}%</span>
          </div>
          <div class="vis-bar"><div class="vis-bar-fill" style="width:${hypPct}%;"></div></div>
        </div>

        ${
          prog.unlocked
            ? `<div style="display:flex;gap:8px;margin-top:12px;">
                 <button class="vis-cta" style="margin-top:0;flex:1;" data-visitor-story="${state.visitorStoryOpen ? '0' : '1'}">${state.visitorStoryOpen ? '收起初遇剧情' : '重温初遇剧情'}</button>
                 <button class="vis-cta" style="margin-top:0;flex:1;background:linear-gradient(135deg,#07c160,#10b981);" data-visitor-chat="小麻吕">去微信找她</button>
               </div>`
            : `<button class="vis-cta" data-visitor-trigger="normal" ${!prog.eligible || state.visitorBusy ? 'disabled' : ''}>${state.visitorBusy ? '正在前往坡道转角...' : prog.eligible ? '前往樱川坡道 · 触发初遇剧情' : '条件未达成（推进剧情后解锁）'}</button>
               ${!prog.eligible ? `<button class="vis-sub-btn" data-visitor-trigger="force" ${state.visitorBusy ? 'disabled' : ''}>直接触发测试（跳过数值门槛，写入人设与变量）</button>` : ''}`
        }
        ${state.visitorStatus ? `<div style="margin-top:8px;font-size:11px;line-height:1.5;color:#fde68a;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:9px;">${esc(state.visitorStatus)}</div>` : ''}
      </div>

      ${
        state.visitorStoryOpen
          ? `<div class="vis-story-box">${esc(KOMARO_OPENING_STORY)}</div>`
          : `<div class="card" style="font-size:12px;line-height:1.65;color:rgba(255,255,255,0.78);">
               <div style="font-weight:600;color:#fff;margin-bottom:4px;">触发后将自动完成：</div>
               <div>1. 向角色主世界书写入「陆奥小麻吕」绿灯人设条目</div>
               <div>2. 在 MVU 变量「其他角色」中新增小麻吕并同步至人物状态与微信</div>
               <div>3. 将初遇剧情发送至酒馆正文，开启她的色彩世界</div>
             </div>`
      }
    `;
  }

  function renderSettings() {
    const cfg = state.config;
    const tab = state.settingsTab || 'appearance';
    let panelHtml = '';

    if (tab === 'appearance') {
      panelHtml = `
        <div class="card">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px;">内置写实壁纸</div>
          <div class="wp-grid">
            ${WALLPAPERS.map(w => `<div class="wp-swatch ${!cfg.customWallpaper && cfg.wallpaperPreset === w.id ? 'active' : ''}" style="background:${w.preview};" data-set-wp="${w.id}">${esc(w.name)}</div>`).join('')}
          </div>
          <label class="field-label" style="margin-top:14px;">自定义壁纸图片链接 (URL)</label>
          <div class="input-row" style="margin-top:0;">
            <input id="cfg-wp-url" class="text-input" value="${esc(cfg.customWallpaper && !cfg.customWallpaper.startsWith('data:') ? cfg.customWallpaper : '')}" placeholder="https://...jpg / png">
            <button class="btn-sm" data-apply-wp-url="1">应用</button>
          </div>
          <label class="field-label">或从相册上传本地图片作为壁纸</label>
          <div class="input-row" style="margin-top:0;">
            <input id="cfg-wp-file" type="file" accept="image/*" class="text-input" style="padding:6px;">
            ${cfg.customWallpaper ? '<button class="btn-sm" data-clear-wp="1">恢复默认</button>' : ''}
          </div>
        </div>`;
    } else if (tab === 'stickers') {
      panelHtml = `
        <div class="card">
          <div style="font-size:13px;font-weight:600;">添加聊天表情图片（角色会根据备注自动发送）</div>
          <label class="field-label">表情备注 / 情绪描述</label>
          <input id="stk-note-input" class="text-input" value="${esc(state.stickerPendingNote || '')}" placeholder="必填，例如：害羞捂脸、冷漠推眼镜">
          <label class="field-label">表情图片链接 (URL) 或本地上传（支持 GIF 动图 / PNG / WebP）</label>
          <input id="stk-url-input" class="text-input" placeholder="粘贴图片/GIF URL（上传本地图则可留空）">
          <input id="stk-file-input" type="file" accept="image/gif,image/webp,image/png,image/jpeg,image/*" class="text-input" style="margin-top:6px;padding:6px;">
          ${state.stickerPendingDataUrl ? `<div style="margin-top:8px;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.06);"><img src="${esc(state.stickerPendingDataUrl)}" style="width:44px;height:44px;object-fit:contain;border-radius:6px;background:rgba(0,0,0,0.25);"><span style="font-size:11px;color:#86efac;">预览已就绪（支持动图播放）</span></div>` : ''}
          <button class="btn-sm" style="margin-top:10px;width:100%;padding:8px;background:rgba(7,193,96,0.35);border-color:rgba(7,193,96,0.6);" data-add-sticker="1">添加到表情包库</button>
          ${state.apiTestStatus ? `<div style="margin-top:7px;font-size:11.5px;color:#ffdf85;">${esc(state.apiTestStatus)}</div>` : ''}
        </div>
        <div class="card">
          <div style="font-size:12.5px;color:rgba(255,255,255,0.75);">已添加表情（${state.stickers.length} 张）</div>
          ${
            state.stickers.length
              ? `<div class="stk-grid">${state.stickers.map(s => `<div class="stk-card"><button class="stk-del" data-del-sticker="${esc(s.id)}">×</button><img src="${esc(s.url)}" alt="${esc(s.note)}"><div class="stk-note">${esc(s.note)}</div></div>`).join('')}</div>`
              : `<div style="text-align:center;font-size:12px;color:rgba(255,255,255,0.5);padding:14px 0;">暂无表情，添加后可在微信中互发</div>`
          }
        </div>`;
    } else {
      panelHtml = `
        <div class="card">
          <label class="field-label">副 API 接口地址 (OpenAI 兼容，优先经酒馆后端转发；留空走酒馆主API)</label>
          <input id="cfg-url" class="text-input" value="${esc(cfg.apiBaseUrl)}" placeholder="https://api.openai.com/v1">
          <label class="field-label">API Key</label>
          <input id="cfg-key" type="password" class="text-input" value="${esc(cfg.apiKey)}" placeholder="sk-...">
          <label class="field-label">模型名称</label>
          <div class="input-row">
            <input id="cfg-model" class="text-input" value="${esc(cfg.model)}" placeholder="gpt-4o-mini / deepseek-chat">
            <button class="btn-sm" data-fetch-models="1">读取模型</button>
          </div>
          ${state.modelFetchStatus ? `<div style="margin-top:5px;font-size:11px;color:#ffdf85;">${esc(state.modelFetchStatus)}</div>` : ''}
          ${
            state.fetchedModels.length
              ? `<select id="cfg-model-select" class="text-input" style="margin-top:6px;padding:7px 8px;">
                  <option value="">-- 从已读取的 ${state.fetchedModels.length} 个模型中选择 --</option>
                  ${state.fetchedModels.map(m => `<option value="${esc(m)}" ${cfg.model === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                </select>`
              : ''
          }
          <label class="field-label">读取最近正文楼层数</label>
          <input id="cfg-floors" type="number" min="1" max="30" class="text-input" value="${Number(cfg.contextFloors) || 8}">
          <label class="field-label">世界书独立归档后缀</label>
          <input id="cfg-entry" class="text-input" value="${esc(cfg.lorebookEntryName)}" placeholder="聊天记录">
          <label class="field-label">蓝灯纪要索引条目名（类脑数据库目录）</label>
          <input id="cfg-acu-entry" class="text-input" value="${esc(cfg.acuIndexEntryName || 'TavernDB-ACU-CustomExport-纪要索引')}">
          <label class="field-label">每次自动索引绿灯纪要条数（0 为关闭，建议 2-5）</label>
          <input id="cfg-acu-count" type="number" min="0" max="10" class="text-input" value="${Number(cfg.acuIndexCount ?? 3)}">

          <button type="button" class="cfg-toggle-row ${cfg.acuUseSubApiIndex !== false ? 'is-on' : ''}" data-cfg-toggle="acuUseSubApiIndex">
            <span>使用副 API 读蓝灯概要表自动挑选 AM 编号</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.autoSaveLorebook ? 'is-on' : ''}" data-cfg-toggle="autoSaveLorebook">
            <span>通讯消息自动按时间戳保存到角色主世界书</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.useToolCalling ? 'is-on' : ''}" data-cfg-toggle="useToolCalling">
            <span>副 API 启用工具调用 (Function Calling)</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.enableProactiveMsg ? 'is-on' : ''}" data-cfg-toggle="enableProactiveMsg">
            <span>开启角色主动发消息（时间/地点推进时触发，默认关闭）</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>

          <div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.12);">
            <button type="button" class="cfg-toggle-row ${cfg.useTavernPreset ? 'is-on' : ''}" data-cfg-toggle="useTavernPreset" style="margin-top:0;color:#ffdf85;font-weight:600;">
              <span>读取酒馆预设栏条目（附加到私聊与微博提示词）</span>
              <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
            </button>
            <div class="input-row" style="margin-top:8px;">
              <select id="cfg-preset-select" class="text-input" style="padding:7px 8px;">
                <option value="in_use" ${(cfg.tavernPresetName || 'in_use') === 'in_use' ? 'selected' : ''}>当前酒馆启用中的预设</option>
                ${state.presetNames.map(n => `<option value="${esc(n)}" ${cfg.tavernPresetName === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}
              </select>
              <button class="btn-sm" data-load-presets="1">读取预设</button>
            </div>
            ${state.presetLoadStatus ? `<div style="margin-top:6px;font-size:11px;color:rgba(255,255,255,0.7);">${esc(state.presetLoadStatus)}</div>` : ''}
            ${
              state.presetEntries.length
                ? `<div style="margin-top:8px;max-height:148px;overflow-y:auto;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,0.28);border:1px solid rgba(255,255,255,0.1);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11px;color:rgba(255,255,255,0.65);">
                      <span>已选 ${(cfg.selectedPresetPromptIds || []).length}/${state.presetEntries.length}</span>
                      <span style="display:flex;gap:6px;">
                        <button class="btn-sm" style="padding:2px 6px;font-size:10.5px;" data-preset-all="1">全选启用</button>
                        <button class="btn-sm" style="padding:2px 6px;font-size:10.5px;" data-preset-none="1">清空</button>
                      </span>
                    </div>
                    ${state.presetEntries
                      .map(p => { const isCk = (cfg.selectedPresetPromptIds || []).includes(p.id); return `<button type="button" class="cfg-preset-row ${isCk ? 'is-checked' : ''}" data-toggle-preset-item="${esc(p.id)}"><span class="cfg-check-dot">${isCk ? '✓' : ''}</span><span style="color:#ffdf85;font-size:10px;">[${esc(p.role)}]</span><span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</span></button>`; })
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <label class="field-label" style="margin-top:12px;">自定义补充系统提示词（可选）</label>
          <textarea id="cfg-custom-sys" class="text-input" rows="3" style="resize:vertical;font-family:inherit;" placeholder="例如：文风要求、语气偏好或角色口癖补充...">${esc(cfg.customSystemPrompt || '')}</textarea>

          <div style="display:flex;gap:8px;margin-top:14px;">
            <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-save="1">保存配置</button>
            <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-test="1">测试副API</button>
          </div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.12);">
            <button class="btn-sm" style="width:100%;padding:9px;color:#fca5a5;border-color:rgba(248,113,113,0.45);" data-reset-current-save="1">重置当前存档微信/微博并清理旧世界书私聊条目</button>
            <div style="margin-top:5px;font-size:11px;color:rgba(255,255,255,0.55);line-height:1.45;">仅重置本档微信/微博并删除主世界书中的私聊归档条目；头像、表情包、副 API 与提示词均会保留。</div>
          </div>
          ${state.apiTestStatus ? `<div style="margin-top:8px;font-size:11.5px;color:#ffdf85;">${esc(state.apiTestStatus)}</div>` : ''}
        </div>`;
    }

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">系统设置</div>
        </div>
      </div>
      <div class="seg-bar">
        <button class="seg-btn ${tab === 'appearance' ? 'active' : ''}" data-set-tab="appearance">外观壁纸</button>
        <button class="seg-btn ${tab === 'stickers' ? 'active' : ''}" data-set-tab="stickers">表情包库</button>
        <button class="seg-btn ${tab === 'api' ? 'active' : ''}" data-set-tab="api">API与记忆</button>
      </div>
      ${panelHtml}
    `;
  }

  // ==================== 10. 窗口定位、拖拽、焦点夺回与主渲染 ====================
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  function reclaimInputFocus(force = false) {
    if (!uiMounted || !uiWin || !uiDoc || !state.isOpen) return;
    if (!focusShield.lockedInputId) return;
    const el = $id(focusShield.lockedInputId);
    if (!el || el.disabled) {
      releaseInputLock();
      return;
    }
    // 仅当焦点仍在当前浏览器标签页内（被父窗口抢走）或强制恢复时才夺回，绝不干扰用户切到其他桌面应用
    if (!force && typeof parentDoc.hasFocus === 'function' && !parentDoc.hasFocus()) return;
    if (uiDoc.activeElement === el && uiDoc.hasFocus && uiDoc.hasFocus()) return;
    try { uiWin.focus(); } catch {}
    try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
    try {
      if (typeof focusShield.selStart === 'number' && typeof el.setSelectionRange === 'function') {
        const len = String(el.value || '').length;
        el.setSelectionRange(Math.min(focusShield.selStart, len), Math.min(focusShield.selEnd ?? focusShield.selStart, len));
      }
    } catch {}
  }

  function scheduleFocusReclaim() {
    if (!focusShield.lockedInputId) return;
    if (focusShield.reclaimCount >= 6) return;
    focusShield.reclaimCount++;
    clearReclaimTimers();
    Promise.resolve().then(() => reclaimInputFocus(false));
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => reclaimInputFocus(false));
    }
    focusShield.reclaimTimers.push(setTimeout(() => reclaimInputFocus(false), 32));
    focusShield.reclaimTimers.push(setTimeout(() => reclaimInputFocus(false), 90));
  }

  function applyHostPos(w, h, xKey, yKey, defaultXFn, defaultYFn) {
    const vw = parentWin.innerWidth || 390;
    const vh = parentWin.innerHeight || 800;
    let x = state.pos[xKey];
    let y = state.pos[yKey];
    if (typeof x !== 'number' || Number.isNaN(x)) x = defaultXFn(vw, w);
    if (typeof y !== 'number' || Number.isNaN(y)) y = defaultYFn(vh, h);
    x = clamp(x, 6, Math.max(6, vw - w - 6));
    y = clamp(y, 6, Math.max(6, vh - h - 6));
    host.style.width = `${w}px`;
    host.style.height = `${h}px`;
    host.style.left = `${x}px`;
    host.style.top = `${y}px`;
  }

  function applyHostFrameLayout() {
    if (!uiMounted) return;
    const vw = parentWin.innerWidth || 390;
    const vh = parentWin.innerHeight || 800;
    if (!state.isOpen) {
      host.style.width = '220px';
      host.style.height = '60px';
      host.style.borderRadius = '999px';
      host.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.48)';
      const r = $id('st-fab-wrap')?.getBoundingClientRect();
      const w = r && r.width > 40 ? Math.ceil(r.width) : 136;
      const h = r && r.height > 24 ? Math.ceil(r.height) : 42;
      applyHostPos(w, h, 'fabX', 'fabY', (W, fw) => W - fw - 16, (H, fh) => H - fh - 88);
    } else {
      const w = Math.min(372, Math.max(280, vw - 14));
      const h = Math.min(736, Math.max(420, vh - 20));
      host.style.borderRadius = '44px';
      host.style.boxShadow = '0 24px 64px rgba(0, 0, 0, 0.72)';
      applyHostPos(w, h, 'winX', 'winY', (W, pw) => Math.round((W - pw) / 2), (H, ph) => Math.round((H - ph) / 2));
    }
  }

  function makeDraggable(handleEl, xKey, yKey) {
    if (!handleEl) return;
    handleEl.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      if (e.target?.closest?.('button[data-toggle-phone]')) return;
      e.preventDefault();
      releaseInputLock();
      const pid = e.pointerId;
      try { handleEl.setPointerCapture(pid); } catch {}
      const startSX = e.screenX;
      const startSY = e.screenY;
      const rect = host.getBoundingClientRect();
      const origLeft = rect.left;
      const origTop = rect.top;

      const onMove = ev => {
        if (ev.pointerId !== pid) return;
        const vw = parentWin.innerWidth || 390;
        const vh = parentWin.innerHeight || 800;
        const nx = clamp(origLeft + (ev.screenX - startSX), 6, Math.max(6, vw - rect.width - 6));
        const ny = clamp(origTop + (ev.screenY - startSY), 6, Math.max(6, vh - rect.height - 6));
        host.style.left = `${nx}px`;
        host.style.top = `${ny}px`;
        state.pos[xKey] = nx;
        state.pos[yKey] = ny;
      };

      const onUp = ev => {
        if (ev.pointerId !== pid) return;
        try { handleEl.releasePointerCapture(pid); } catch {}
        handleEl.removeEventListener('pointermove', onMove);
        handleEl.removeEventListener('pointerup', onUp);
        handleEl.removeEventListener('pointercancel', onUp);
        saveJSON(STORAGE_KEY_POS, state.pos);
      };

      handleEl.addEventListener('pointermove', onMove);
      handleEl.addEventListener('pointerup', onUp);
      handleEl.addEventListener('pointercancel', onUp);
    });
  }

  let peekAnimRaf = 0;
  let peekAudioCtx = null;

  // ==================== 2. 索引「当前穿着」判定 12 种袜类 / 光腿 ====================
      function parseLegwear(clothesText, underwearText) {
        const cTxt = String(clothesText || '');
        const src = `${cTxt} ${underwearText || ''}`;

        const hasLongCue = /连裤袜|丝袜|黑丝|白丝|肉丝|灰丝|咖啡丝|棕丝|马油袜|油亮|油光|过膝|大腿袜|长筒袜|吊带袜|渔网|网袜/.test(src);
        if (!hasLongCue || (/短袜|船袜|中筒袜|光腿|赤脚/.test(cTxt) && !/连裤袜|过膝|大腿袜|马油袜|长筒袜|吊带袜|黑丝|白丝|肉丝|灰丝|渔网|网袜/.test(cTxt))) {
          return { type: 'bare', label: '光腿' };
        }

        if (/渔网|网袜|网格丝袜/.test(src)) {
          const whiteNet = /白.*(?:渔网|网袜)/.test(src);
          return { type: 'fishnet', label: whiteNet ? '白渔网袜' : '黑渔网袜', whiteNet, isTights: true };
        }

        if (/马油袜|油亮|油光|亮面丝袜/.test(src)) {
          const ctxStr = src.match(/.{0,8}(?:马油袜|油亮|油光|亮面丝袜)/)?.[0] || '';
          if (/白/.test(ctxStr)) return { type: 'oiled_white', label: '白色马油袜', isTights: true };
          if (/肤|肉|裸/.test(ctxStr)) return { type: 'oiled_skin', label: '肤色马油袜', isTights: true };
          return { type: 'oiled_black', label: '黑色马油袜', isTights: true };
        }

        if (/吊带袜|过膝|大腿袜|长筒袜/.test(src)) {
          const hasGarter = /吊带/.test(src);
          const isJkStripe = /三道杠|条纹.*(?:过膝|大腿袜|长筒)|学院.*过膝/.test(src);
          let color = '#24192e', edge = '#140c1d', label = hasGarter ? '黑蕾丝吊带袜' : (isJkStripe ? '条纹过膝袜' : '过膝大腿袜');
          if (/深紫褐|紫褐|紫/.test(src)) {
            color = '#3b1f3e'; edge = '#210e24'; label = '深紫褐过膝袜';
          } else if (/白丝|白色.*(?:过膝|大腿袜|长筒袜|吊带袜)/.test(src)) {
            color = '#f5f1fa'; edge = '#d5cde0'; label = hasGarter ? '白蕾丝吊带袜' : '白色过膝袜';
          } else if (/黑丝|黑色.*(?:过膝|大腿袜|长筒袜|吊带袜)/.test(src)) {
            color = '#1b1623'; edge = '#0c0912'; label = hasGarter ? '黑蕾丝吊带袜' : '黑色过膝袜';
          }
          const goldTrim = /金边|金色滚边|金/.test(src);
          return {
            type: 'thigh_high',
            label: goldTrim ? `${label}(金边)` : label,
            color, edge, goldTrim, hasGarter, isJkStripe,
            isTights: false
          };
        }

        if (/肉丝|肤色.*(?:丝袜|连裤袜)|肉色.*(?:丝袜|连裤袜)/.test(src)) {
          return { type: 'skin_tights', label: '哑光肉丝', isTights: true };
        }

        if (/灰丝|烟灰|灰色.*(?:丝袜|连裤袜)|咖啡丝|棕丝/.test(src)) {
          const isBrown = /咖啡|棕/.test(src);
          return { type: 'gray_tights', label: isBrown ? '咖啡色丝袜' : '烟灰丝袜', isBrown, isTights: true };
        }

        if (/白丝|白色.*(?:连裤袜|丝袜)|纯白.*连裤袜/.test(src)) {
          return { type: 'white_tights', label: '白丝连裤袜', isTights: true };
        }

        return { type: 'black_tights', label: '黑丝连裤袜', isTights: true };
      }

      // ==================== 3. 单独索引「内衣」解析 10 种胖次 ====================
      function parsePantyStyle(text) {
        const s = String(text || '');

        let main = '#fcf9ff', mid = '#f0e8f8', dark = '#d8cae9', stroke = '#b9a3d6', bow = '#c084fc', stripeColor = 'rgba(139,92,246,0.28)';
        if (/黑|墨黑|纯黑|暗黑/.test(s)) {
          main = '#2e2938'; mid = '#211d29'; dark = '#120f18'; stroke = '#5a506e'; bow = /暗红|红/.test(s) ? '#e11d48' : '#a855f7'; stripeColor = 'rgba(255,255,255,0.18)';
        } else if (/酒红|暗红|绯红|深红|红/.test(s)) {
          main = '#ae1642'; mid = '#890f32'; dark = '#58071f'; stroke = '#fb7185'; bow = /金/.test(s) ? '#fbbf24' : '#fda4af'; stripeColor = 'rgba(255,220,230,0.26)';
        } else if (/桃粉|玫红|艳粉/.test(s)) {
          main = '#f472b6'; mid = '#ec4899'; dark = '#be185d'; stroke = '#fbcfe8'; bow = '#ffffff'; stripeColor = 'rgba(255,255,255,0.35)';
        } else if (/粉|樱|浅粉/.test(s)) {
          main = '#fde4f2'; mid = '#fbcfe8'; dark = '#f472b6'; stroke = '#ec4899'; bow = '#ffffff'; stripeColor = 'rgba(236,72,153,0.24)';
        } else if (/墨绿|深绿|绿|薄荷|翠/.test(s)) {
          const light = /薄荷|浅绿/.test(s);
          main = light ? '#b8f7dc' : '#146f69';
          mid = light ? '#6ee7b7' : '#0f544f';
          dark = light ? '#10b981' : '#083330';
          stroke = '#2dd4bf';
          bow = /金/.test(s) ? '#fde047' : '#fef08a';
          stripeColor = 'rgba(255,255,255,0.24)';
        } else if (/藏青|深蓝/.test(s)) {
          main = '#1e3a8a'; mid = '#1d3174'; dark = '#111d4a'; stroke = '#60a5fa'; bow = '#f8fafc'; stripeColor = 'rgba(255,255,255,0.28)';
        } else if (/蓝白|天蓝|浅蓝|蓝|海/.test(s)) {
          main = '#e8f6ff'; mid = '#bae6fd'; dark = '#7dd3fc'; stroke = '#60a5fa'; bow = '#3b82f6'; stripeColor = 'rgba(59,130,246,0.38)';
        } else if (/明黄|鹅黄|黄|柠檬/.test(s)) {
          main = '#fef5ad'; mid = '#fef08a'; dark = '#facc15'; stroke = '#eab308'; bow = '#ffffff'; stripeColor = 'rgba(255,255,255,0.48)';
        } else if (/暖杏|米|杏|奶油|香槟|肉/.test(s)) {
          main = '#fff2e2'; mid = '#fed7aa'; dark = '#fdba74'; stroke = '#fb923c'; bow = '#fff7ed'; stripeColor = 'rgba(251,146,60,0.25)';
        } else if (/紫|薰衣草|丁香/.test(s)) {
          main = '#efe0ff'; mid = '#dfc2ff'; dark = '#c084fc'; stroke = '#a855f7'; bow = '#f472b6'; stripeColor = 'rgba(168,85,247,0.28)';
        } else if (/灰|银/.test(s)) {
          main = '#e2e8f0'; mid = '#cbd5e1'; dark = '#94a3b8'; stroke = '#64748b'; bow = '#f472b6'; stripeColor = 'rgba(255,255,255,0.35)';
        } else if (/象牙|纯白|白|雪/.test(s)) {
          main = '#fffdff'; mid = '#f4eefb'; dark = '#ddd2ed'; stroke = '#c5b1e2'; bow = /紫/.test(s) ? '#a855f7' : (/蓝/.test(s) ? '#60a5fa' : '#f472b6');
        }

        let pantyType = 'classic';
        if (/平角|四角|安全裤|短裤/.test(s)) pantyType = 'boyshort';
        else if (/细带|双带|T字|丁字/.test(s)) pantyType = 'string';
        else if (/镂空|开孔|心形/.test(s)) pantyType = 'hollow';
        else if (/侧腰蕾丝|拼接|侧镂空/.test(s)) pantyType = 'side_lace';
        else if (/猫耳|兔耳|萌系/.test(s)) pantyType = 'cat_ear';
        else if (/垂坠|双丝带/.test(s)) pantyType = 'ribbon_back';
        else if (/系带|绑带/.test(s)) pantyType = 'tie';
        else if (/荷叶边|蓬松|公主|蛋糕/.test(s)) pantyType = 'frill';
        else if (/高叉|性感|轻奢/.test(s)) pantyType = 'highcut';

        let pattern = 'solid';
        if (/条纹|横条/.test(s)) pattern = 'stripes';
        else if (/格纹|格子|格/.test(s)) pattern = 'plaid';
        else if (/小熊|动物/.test(s)) pattern = 'bear';
        else if (/爱心|桃心/.test(s)) pattern = 'hearts';
        else if (/碎花|暗纹|花纹/.test(s)) pattern = 'floral';
        else if (/波点|圆点|印花/.test(s)) pattern = 'dots';

        const hasBow = /蝴蝶结|缎带结/.test(s);
        const hasLace = /蕾丝|花边|荷叶边/.test(s);
        const isSheer = /半透明|透明|薄纱|透视/.test(s);
        const isSatin = /缎面|丝质|丝绸|真丝|轻奢/.test(s);
        const hasJewel = /宝石|吊坠|挂饰|金/.test(s);

        const typeNames = {
          classic: '经典低腰', tie: '侧边系带', frill: '蓬松荷叶边', highcut: '高叉剪裁',
          boyshort: '平角四角', string: '极细双带', hollow: '心形镂空', ribbon_back: '垂坠丝带',
          side_lace: '侧蕾丝拼接', cat_ear: '猫耳萌系'
        };
        const patNames = { solid: '纯色', stripes: '条纹', plaid: '格纹', bear: '小熊', hearts: '爱心', floral: '暗纹', dots: '波点' };

        const tags = [typeNames[pantyType], patNames[pattern]];
        if (hasLace) tags.push('蕾丝');
        if (hasBow) tags.push('蝴蝶结');
        if (isSheer) tags.push('半透');

        return { main, mid, dark, stroke, bow, stripeColor, pantyType, pattern, hasBow, hasLace, isSheer, isSatin, hasJewel, tags };
      }

      // ==================== 4. 精细手办/二次元CG级下半身 + 物理双腿分柱丝袜 + 精工胖次 SVG ====================
      function buildLowerBodySvg(underwearText, clothesText, stripped) {
        const st = parsePantyStyle(underwearText);
        const leg = parseLegwear(clothesText, underwearText);
        const uid = 'cg_' + Math.random().toString(36).slice(2, 7);
        const fillOp = st.isSheer ? '0.74' : '0.98';
        const isThighHigh = leg.type === 'thigh_high';

        // 1. 胖次图案定义
        let patternDef = '';
        if (st.pattern === 'stripes') {
          patternDef = `<pattern id="${uid}_pat" width="18" height="10" patternUnits="userSpaceOnUse"><rect width="18" height="4.6" fill="${st.stripeColor}"/></pattern>`;
        } else if (st.pattern === 'plaid') {
          patternDef = `<pattern id="${uid}_pat" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="2.2" y="6" fill="rgba(255,255,255,0.45)"/><rect width="2.2" height="16" x="6" fill="rgba(255,255,255,0.45)"/></pattern>`;
        } else if (st.pattern === 'dots') {
          patternDef = `<pattern id="${uid}_pat" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2" fill="rgba(255,255,255,0.66)"/></pattern>`;
        } else if (st.pattern === 'hearts') {
          patternDef = `<pattern id="${uid}_pat" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M9.5 13.5 C9.5 13.5 5.2 10.6 5.2 8 C5.2 6.6 6.3 5.6 7.5 5.6 C8.4 5.6 9.1 6.1 9.5 6.8 C9.9 6.1 10.6 5.6 11.5 5.6 C12.7 5.6 13.8 6.6 13.8 8 C13.8 10.6 9.5 13.5 9.5 13.5 Z" fill="rgba(255,255,255,0.5)"/></pattern>`;
        } else if (st.pattern === 'bear') {
          patternDef = `<pattern id="${uid}_pat" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="8.8" cy="8.8" r="2" fill="rgba(146,84,48,0.36)"/><circle cx="15.2" cy="8.8" r="2" fill="rgba(146,84,48,0.36)"/><circle cx="12" cy="12.8" r="4.2" fill="rgba(146,84,48,0.34)"/><circle cx="12" cy="13.8" r="1.5" fill="rgba(255,255,255,0.62)"/></pattern>`;
        } else if (st.pattern === 'floral') {
          patternDef = `<pattern id="${uid}_pat" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="7.5" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="14.2" cy="10" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="13" cy="14" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="9" cy="14" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="7.8" cy="10" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="11" cy="11" r="1.4" fill="rgba(253,224,71,0.54)"/></pattern>`;
        }
        const hasPat = st.pattern !== 'solid';

        // 2. 精细手办/芭比级下半身轮廓：纤细腰窝 -> 柔和骨盆胯弧 -> 饱满修长双腿（穿长筒过膝袜时自带绝对领域微勒肉弧度！）
        const lowerBodyPath = isThighHigh ? `
          M122 0
          C121 26 116 52 104 82
          C88 118 75 152 75 190
          C75 224 80 252 84 268
          C85 274 87 279 90 283
          C88 289 90 318 101 360
          L110 400
          L164 400
          C166 352 170 306 173 283
          C171 278 171.5 272 173.5 264
          C176 254 178.4 246 180 245
          C181.6 246 184 254 186.5 264
          C188.5 272 189 278 187 283
          C190 306 194 352 196 400
          L250 400
          L259 360
          C270 318 272 289 270 283
          C273 279 275 274 276 268
          C280 252 285 224 285 190
          C285 152 272 118 256 82
          C244 52 239 26 238 0
          Z
        ` : `
          M122 0
          C121 26 116 52 104 82
          C88 118 75 152 75 190
          C75 234 84 288 100 358
          L110 400
          L164 400
          C166 350 170 298 175 260
          C177.2 249 178.6 246 180 245
          C181.4 246 182.8 249 185 260
          C190 298 194 350 196 400
          L250 400
          L260 358
          C276 288 285 234 285 190
          C285 152 272 118 256 82
          C244 52 239 26 238 0
          Z
        `;

        // 3. 连裤袜专用精准裁剪路径：顶部严格对齐腰带下缘（Q180 120），绝无一像素袜面或渔网超出胯口腰带！
        const tightsClipPath = `M64 104 Q180 120 296 104 L296 404 L64 404 Z`;
        const waistbandPath = `M64 96 Q180 112 296 96 L296 110 Q180 126 64 110 Z`;

        // 4. 构建 12 种无缝单层基底 + 立体柔边丝袜渲染（彻底消除 y=215..245 叠层暗带、消除高光硬端点与胯口溢出）
        function buildTightsStyle(cfg) {
          const {
            baseFill, edgeCol, innerEdgeCol,
            waistFill, waistStroke, meshPatId, meshOp,
            glossy, glossOp, sheenTint
          } = cfg;
          const sheenCol = sheenTint || 'rgba(255,250,255,0.22)';
          return `
            <g clip-path="url(#${uid}_bodyClip)">
              <g clip-path="url(#${uid}_tightsClip)">
                <!-- 单层均匀透肉基底（绝无上下遮罩叠加导致的横条暗带！） -->
                <rect x="64" y="96" width="232" height="310" fill="${baseFill}"/>

                <!-- 外侧胯线到小腿的顺滑连续菲涅尔暗边 -->
                <path d="M96 100 C80 144 75 186 77 234 C80 286 90 342 104 402" fill="none" stroke="${edgeCol}" stroke-width="26" filter="url(#${uid}_blur12)"/>
                <path d="M264 100 C280 144 285 186 283 234 C280 286 270 342 256 402" fill="none" stroke="${edgeCol}" stroke-width="26" filter="url(#${uid}_blur12)"/>

                <!-- 左右腿内侧柔和立体暗边（克制通透，绝不发黑） -->
                <path d="M174 252 C170 302 167 352 164 402" fill="none" stroke="${innerEdgeCol}" stroke-width="14" filter="url(#${uid}_blur10)"/>
                <path d="M186 252 C190 302 193 352 196 402" fill="none" stroke="${innerEdgeCol}" stroke-width="14" filter="url(#${uid}_blur10)"/>

                <!-- 极细微尼龙针织微纹理 -->
                ${meshPatId ? `<rect x="64" y="98" width="232" height="306" fill="url(#${meshPatId})" opacity="${meshOp}"/>` : ''}

                <!-- 丝袜表面三维光泽：纵向渐隐高光，从胯部平滑过渡到大腿，绝无生硬亮斑端点 -->
                ${glossy ? `
                  <ellipse cx="110" cy="182" rx="18" ry="38" transform="rotate(-12 110 182)" fill="rgba(255,252,255,${(glossOp * 0.28).toFixed(2)})" filter="url(#${uid}_blur12)"/>
                  <ellipse cx="250" cy="182" rx="18" ry="38" transform="rotate(12 250 182)" fill="rgba(255,252,255,${(glossOp * 0.28).toFixed(2)})" filter="url(#${uid}_blur12)"/>
                  <path d="M124 196 C122 258 126 330 135 402" fill="none" stroke="url(#${uid}_glossWide)" stroke-width="28" stroke-linecap="round" filter="url(#${uid}_blur12)"/>
                  <path d="M126 208 C124 268 128 334 136 400" fill="none" stroke="url(#${uid}_glossCore)" stroke-width="8" stroke-linecap="round" filter="url(#${uid}_blur4)"/>
                  <path d="M127 220 C125 276 129 338 136 398" fill="none" stroke="url(#${uid}_glossEdge)" stroke-width="2" stroke-linecap="round" filter="url(#${uid}_blur1)"/>

                  <path d="M236 196 C238 258 234 330 225 402" fill="none" stroke="url(#${uid}_glossWide)" stroke-width="28" stroke-linecap="round" filter="url(#${uid}_blur12)"/>
                  <path d="M234 208 C236 268 232 334 224 400" fill="none" stroke="url(#${uid}_glossCore)" stroke-width="8" stroke-linecap="round" filter="url(#${uid}_blur4)"/>
                  <path d="M233 220 C235 276 231 338 224 398" fill="none" stroke="url(#${uid}_glossEdge)" stroke-width="2" stroke-linecap="round" filter="url(#${uid}_blur1)"/>
                ` : `
                  <ellipse cx="129" cy="316" rx="18" ry="84" transform="rotate(-5 129 316)" fill="${sheenCol}" filter="url(#${uid}_blur12)"/>
                  <ellipse cx="231" cy="316" rx="18" ry="84" transform="rotate(5 231 316)" fill="${sheenCol}" filter="url(#${uid}_blur12)"/>
                `}
              </g>

              <path d="M64 95 Q180 111 296 95" fill="none" stroke="rgba(148,80,72,0.22)" stroke-width="3" filter="url(#${uid}_blur3)"/>
              <path d="${waistbandPath}" fill="${waistFill}"/>
              <path d="M64 98 Q180 114 296 98" fill="none" stroke="${waistStroke}" stroke-width="0.9" stroke-dasharray="3 2.5" opacity="0.55"/>
              <path d="M64 108 Q180 124 296 108" fill="none" stroke="${waistStroke}" stroke-width="0.9" stroke-dasharray="3 2.5" opacity="0.5"/>
            </g>
          `;
        }

        let legwearLayer = '';
        if (leg.type === 'black_tights') {
          legwearLayer = buildTightsStyle({
            baseFill: 'rgba(28, 22, 38, 0.5)',
            edgeCol: 'rgba(10, 7, 16, 0.76)',
            innerEdgeCol: 'rgba(16, 12, 24, 0.44)',
            waistFill: 'rgba(14, 11, 22, 0.9)',
            waistStroke: 'rgba(255,255,255,0.45)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.12',
            glossy: false,
            sheenTint: 'rgba(255,244,252,0.18)'
          });
        } else if (leg.type === 'white_tights') {
          legwearLayer = buildTightsStyle({
            baseFill: 'rgba(252, 248, 255, 0.56)',
            edgeCol: 'rgba(208, 198, 226, 0.7)',
            innerEdgeCol: 'rgba(216, 206, 232, 0.48)',
            waistFill: 'rgba(252, 248, 255, 0.94)',
            waistStroke: 'rgba(186,174,204,0.65)',
            meshPatId: `${uid}_silkMeshLight`,
            meshOp: '0.12',
            glossy: false,
            sheenTint: 'rgba(255,255,255,0.42)'
          });
        } else if (leg.type === 'skin_tights') {
          legwearLayer = buildTightsStyle({
            baseFill: 'rgba(232, 184, 162, 0.16)',
            edgeCol: 'rgba(182, 126, 104, 0.34)',
            innerEdgeCol: 'rgba(186, 130, 108, 0.2)',
            waistFill: 'rgba(196, 148, 126, 0.46)',
            waistStroke: 'rgba(255,240,232,0.55)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.07',
            glossy: false,
            sheenTint: 'rgba(255,248,242,0.22)'
          });
        } else if (leg.type === 'gray_tights') {
          const isB = !!leg.isBrown;
          legwearLayer = buildTightsStyle({
            baseFill: isB ? 'rgba(104, 68, 52, 0.46)' : 'rgba(84, 90, 106, 0.46)',
            edgeCol: isB ? 'rgba(56, 32, 22, 0.72)' : 'rgba(42, 46, 60, 0.72)',
            innerEdgeCol: isB ? 'rgba(66, 38, 28, 0.42)' : 'rgba(50, 54, 68, 0.42)',
            waistFill: isB ? 'rgba(62, 38, 28, 0.88)' : 'rgba(46, 50, 62, 0.88)',
            waistStroke: 'rgba(255,255,255,0.4)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.12',
            glossy: false,
            sheenTint: 'rgba(255,250,255,0.18)'
          });
        } else if (leg.type === 'oiled_black' || leg.type === 'oiled_skin' || leg.type === 'oiled_white') {
          const isBlk = leg.type === 'oiled_black';
          const isWht = leg.type === 'oiled_white';
          legwearLayer = buildTightsStyle({
            baseFill: isBlk ? 'rgba(24, 18, 34, 0.54)' : (isWht ? 'rgba(252, 248, 255, 0.54)' : 'rgba(226, 174, 150, 0.2)'),
            edgeCol: isBlk ? 'rgba(8, 6, 14, 0.8)' : (isWht ? 'rgba(206, 196, 226, 0.74)' : 'rgba(182, 124, 102, 0.4)'),
            innerEdgeCol: isBlk ? 'rgba(16, 12, 24, 0.42)' : (isWht ? 'rgba(214, 204, 232, 0.48)' : 'rgba(182, 124, 102, 0.24)'),
            waistFill: isBlk ? 'rgba(10, 8, 18, 0.92)' : (isWht ? 'rgba(255, 252, 255, 0.94)' : 'rgba(202, 148, 122, 0.56)'),
            waistStroke: isWht ? 'rgba(186,174,204,0.6)' : 'rgba(255,255,255,0.45)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.08',
            glossy: true,
            glossOp: isWht ? 0.76 : (isBlk ? 0.86 : 0.72)
          });
        } else if (leg.type === 'fishnet') {
          const netPat = leg.whiteNet ? `url(#${uid}_fishnetWhite)` : `url(#${uid}_fishnetBlack)`;
          const waistCol = leg.whiteNet ? 'rgba(255,252,255,0.92)' : 'rgba(16,12,24,0.92)';
          legwearLayer = `
            <g clip-path="url(#${uid}_bodyClip)">
              <g clip-path="url(#${uid}_tightsClip)">
                <rect x="64" y="100" width="232" height="304" fill="${netPat}"/>
                <path d="M96 100 C80 144 75 186 77 234 C80 286 90 342 104 402" fill="none" stroke="rgba(18,10,24,0.26)" stroke-width="20" filter="url(#${uid}_blur10)"/>
                <path d="M264 100 C280 144 285 186 283 234 C280 286 270 342 256 402" fill="none" stroke="rgba(18,10,24,0.26)" stroke-width="20" filter="url(#${uid}_blur10)"/>
              </g>
              <path d="M64 95 Q180 111 296 95" fill="none" stroke="rgba(148,80,72,0.22)" stroke-width="3" filter="url(#${uid}_blur3)"/>
              <path d="${waistbandPath}" fill="${waistCol}"/>
              <path d="M64 98 Q180 114 296 98" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="0.9" stroke-dasharray="3 2.5"/>
            </g>
          `;
        } else if (leg.type === 'thigh_high') {
          const c = leg.color;
          const e = leg.edge;
          const isWhite = c.toLowerCase().startsWith('#f');
          let topDecor = '';
          if (leg.goldTrim) {
            topDecor = `
              <path d="M74 286 Q128 300 177 285" fill="none" stroke="#eab308" stroke-width="3.2"/>
              <path d="M74 293 Q128 307 177 292" fill="none" stroke="#fde047" stroke-width="1.3" opacity="0.88"/>
              <path d="M183 285 Q232 300 286 286" fill="none" stroke="#eab308" stroke-width="3.2"/>
              <path d="M183 292 Q232 307 286 293" fill="none" stroke="#fde047" stroke-width="1.3" opacity="0.88"/>
            `;
          } else if (leg.isJkStripe) {
            topDecor = `
              <path d="M74 287 Q128 301 177 286" fill="none" stroke="#ffffff" stroke-width="4.2"/>
              <path d="M74 296 Q128 310 177 295" fill="none" stroke="#ffffff" stroke-width="2.1"/>
              <path d="M74 303 Q128 317 177 302" fill="none" stroke="#ffffff" stroke-width="2.1"/>
              <path d="M183 286 Q232 301 286 287" fill="none" stroke="#ffffff" stroke-width="4.2"/>
              <path d="M183 295 Q232 310 286 296" fill="none" stroke="#ffffff" stroke-width="2.1"/>
              <path d="M183 302 Q232 317 286 303" fill="none" stroke="#ffffff" stroke-width="2.1"/>
            `;
          } else {
            topDecor = `
              <path d="M74 280 Q128 294 177 279 L177 299 Q128 314 74 300 Z" fill="${e}" opacity="0.72"/>
              <path d="M183 279 Q232 294 286 280 L286 300 Q232 314 183 299 Z" fill="${e}" opacity="0.72"/>
              <path d="M84 283 Q94 276 104 287 Q114 280 124 290 Q134 283 144 291 Q154 283 164 288 Q170 280 176 282" fill="none" stroke="${isWhite ? '#ffffff' : 'rgba(255,255,255,0.68)'}" stroke-width="2.3" stroke-linecap="round"/>
              <path d="M184 282 Q190 280 196 288 Q206 283 216 291 Q226 283 236 290 Q246 280 256 287 Q266 276 276 283" fill="none" stroke="${isWhite ? '#ffffff' : 'rgba(255,255,255,0.68)'}" stroke-width="2.3" stroke-linecap="round"/>
            `;
          }

          legwearLayer = `
            <g clip-path="url(#${uid}_bodyClip)">
              <path d="M80 274 Q128 288 176 274" fill="none" stroke="rgba(164,84,74,0.4)" stroke-width="5" filter="url(#${uid}_blur3)"/>
              <path d="M184 274 Q232 288 280 274" fill="none" stroke="rgba(164,84,74,0.4)" stroke-width="5" filter="url(#${uid}_blur3)"/>
              <ellipse cx="128" cy="264" rx="26" ry="8" fill="rgba(255,250,245,0.48)" filter="url(#${uid}_blur4)"/>
              <ellipse cx="232" cy="264" rx="26" ry="8" fill="rgba(255,250,245,0.48)" filter="url(#${uid}_blur4)"/>

              <path d="M74 280 Q128 294 177 279 L177 404 L74 404 Z" fill="url(#${uid}_sockLGrad)"/>
              <path d="M183 279 Q232 294 286 280 L286 404 L183 404 Z" fill="url(#${uid}_sockRGrad)"/>
              <path d="M74 280 Q128 294 177 279 L177 404 L74 404 Z" fill="url(#${uid}_silkMesh)" opacity="0.18"/>
              <path d="M183 279 Q232 294 286 280 L286 404 L183 404 Z" fill="url(#${uid}_silkMesh)" opacity="0.18"/>
              ${topDecor}
              <ellipse cx="130" cy="348" rx="16" ry="48" transform="rotate(-4 130 348)" fill="rgba(255,255,255,${isWhite ? '0.46' : '0.18'})" filter="url(#${uid}_blur10)"/>
              <ellipse cx="230" cy="348" rx="16" ry="48" transform="rotate(4 230 348)" fill="rgba(255,255,255,${isWhite ? '0.46' : '0.18'})" filter="url(#${uid}_blur10)"/>
              ${leg.hasGarter ? `
                <g stroke="${isWhite ? '#e9d5ff' : '#1b1526'}" stroke-width="3.4" fill="none">
                  <path d="M116 140 C115 190 118 238 121 285"/>
                  <path d="M244 140 C245 190 242 238 239 285"/>
                </g>
                <g fill="#fbbf24" stroke="#78350f" stroke-width="0.8">
                  <rect x="117" y="276" width="8" height="10" rx="2"/>
                  <rect x="235" y="276" width="8" height="10" rx="2"/>
                </g>
              ` : ''}
            </g>
          `;
        }

        // 5. 精工胖次层（穿着态：带立体受光/松紧压痕/织物褶皱；褪下态：严格贴合双腿外廓与腿缝拉伸感！）
        let pantyMarkup = '';

        if (stripped) {
          // 褪至大腿中段的立体缠绕褶皱胖次（严格贴合大腿轮廓，中间跨过腿缝时有自然下垂与褶皱张力）
          const slippedPath = `
            M92 302
            C116 309 148 313 180 315
            C212 313 244 309 268 302
            C269 314 267 327 263 338
            C238 346 210 347 180 343
            C150 347 122 346 97 338
            C93 327 91 314 92 302 Z
          `;
          pantyMarkup = `
            <g id="panty-hit" class="panty-interactive">
              <!-- 投射在双腿/丝袜上的立体遮蔽阴影 -->
              <g clip-path="url(#${uid}_bodyClip)">
                <path d="M90 307 C118 315 148 319 180 321 C212 319 242 315 270 307 L265 346 C238 354 210 355 180 351 C150 355 122 354 95 346 Z"
                      fill="rgba(58,24,28,0.34)" filter="url(#${uid}_blur6)"/>
              </g>
              <!-- 主布料 -->
              <path d="${slippedPath}" fill="url(#${uid}_fabric)" fill-opacity="${fillOp}" stroke="${st.stroke}" stroke-width="1.5" stroke-linejoin="round"/>
              ${hasPat ? `<path d="${slippedPath}" fill="url(#${uid}_pat)" opacity="0.86"/>` : ''}
              <path d="${slippedPath}" fill="url(#${uid}_panty3d)"/>
              <path d="${slippedPath}" fill="url(#${uid}_sheen)"/>
              <!-- 松紧卷边与自然堆叠褶皱 -->
              <path d="M94 306 C122 313 152 317 180 319 C208 317 238 313 266 306" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" stroke-linecap="round"/>
              <path d="M95 316 C126 324 156 326 180 325 C204 326 234 324 265 316" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="1.4" stroke-linecap="round"/>
              <path d="M97 328 C126 336 156 337 180 334 C204 337 234 336 263 328" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.3" stroke-linecap="round"/>
              <!-- 腿缝处布料轻微凹陷张力折痕 -->
              <path d="M168 314 C174 326 176 336 180 342 C184 336 186 326 192 314" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.3" stroke-linecap="round"/>
              ${st.hasBow ? `
                <g id="panty-bow" class="panty-interactive">
                  <path d="M180 318 C168 310 162 318 169 325 C173 328 177 324 180 321 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.24)" stroke-width="0.9"/>
                  <path d="M180 318 C192 310 198 318 191 325 C187 328 183 324 180 321 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.24)" stroke-width="0.9"/>
                  <circle cx="180" cy="320" r="3.6" fill="${st.hasJewel ? '#fde047' : st.bow}" stroke="rgba(255,255,255,0.8)" stroke-width="1"/>
                </g>
              ` : ''}
            </g>
          `;
        } else {
          // 正常穿着态：精细贴合骨盆弧度 + 立体阴影与褶皱
          let pantyPath = `M86 122 Q180 142 274 122 C273 144 260 168 238 194 C220 214 206 234 197 248 Q180 255 163 248 C154 234 140 214 122 194 C100 168 87 144 86 122 Z`;
          let pantyExtra = '';
          let pantyCutout = '';
          let pantyStitches = `
            <path d="M88 127 Q180 147 272 127" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="1.1" stroke-dasharray="3 2.5"/>
            <path d="M90 140 C104 168 136 210 164 246" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.1" stroke-dasharray="3 2.5"/>
            <path d="M270 140 C256 168 224 210 196 246" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.1" stroke-dasharray="3 2.5"/>
          `;

          if (st.pantyType === 'boyshort') {
            pantyPath = `M85 119 Q180 135 275 119 C282 153 284 190 282 224 Q242 234 200 228 Q188 242 180 246 Q172 242 160 228 Q118 234 78 224 C76 190 78 153 85 119 Z`;
            pantyStitches = `
              <path d="M85 119 Q180 135 275 119 L276 130 Q180 146 84 130 Z" fill="${st.stroke}" opacity="0.65"/>
              <path d="M79 219 Q118 229 160 223 M281 219 Q242 229 200 223" fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="2.1" stroke-dasharray="4 3"/>
            `;
          } else if (st.pantyType === 'string') {
            pantyPath = `M112 134 Q180 150 248 134 C238 168 212 210 195 248 Q180 255 165 248 C148 210 122 168 112 134 Z`;
            pantyStitches = `
              <path d="M82 118 Q98 128 112 134 M80 130 Q96 137 111 140" fill="none" stroke="${st.stroke}" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M278 118 Q262 128 248 134 M280 130 Q264 137 249 140" fill="none" stroke="${st.stroke}" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="112" cy="136" r="4" fill="none" stroke="#fbbf24" stroke-width="1.9"/>
              <circle cx="248" cy="136" r="4" fill="none" stroke="#fbbf24" stroke-width="1.9"/>
            `;
          } else if (st.pantyType === 'hollow') {
            pantyPath = `M86 120 Q180 140 274 120 C272 144 258 168 238 194 C220 214 206 234 197 248 Q180 255 163 248 C154 234 140 214 122 194 C102 168 88 144 86 120 Z`;
            pantyCutout = `
              <path d="M180 178 C180 178 165 167 165 157 C165 151 169 147 174 147 C177 147 179 149 180 151 C181 149 183 147 186 147 C191 147 195 151 195 157 C195 167 180 178 180 178 Z"
                    fill="#fbe0d4" stroke="rgba(255,255,255,0.92)" stroke-width="1.8"/>
              <path d="M169 154 L191 165 M191 154 L169 165" fill="none" stroke="${st.bow}" stroke-width="1.5" opacity="0.85"/>
            `;
            pantyExtra = `<path d="M88 122 Q180 142 272 122" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="3.2" stroke-dasharray="4 3" stroke-linecap="round"/>`;
          } else if (st.pantyType === 'side_lace') {
            pantyPath = `M118 126 Q180 142 242 126 C238 166 218 208 198 248 Q180 255 162 248 C142 208 122 166 118 126 Z`;
            pantyExtra = `
              <path d="M84 116 Q102 122 118 126 C122 160 138 196 158 242 C126 200 90 158 84 116 Z" fill="${st.main}" fill-opacity="0.34" stroke="rgba(255,255,255,0.76)" stroke-width="1.4" stroke-dasharray="3 2"/>
              <path d="M276 116 Q258 122 242 126 C238 160 222 196 202 242 C234 200 270 158 276 116 Z" fill="${st.main}" fill-opacity="0.34" stroke="rgba(255,255,255,0.76)" stroke-width="1.4" stroke-dasharray="3 2"/>
            `;
          } else if (st.pantyType === 'cat_ear') {
            pantyPath = `M86 124 Q132 136 156 136 L166 120 L176 136 L184 136 L194 120 L204 136 Q228 136 274 124 C272 148 258 170 238 194 C220 214 206 234 197 248 Q180 255 163 248 C154 234 140 214 122 194 C102 170 88 148 86 124 Z`;
            pantyExtra = `
              <path d="M161 132 L166 124 L171 132 Z M189 132 L194 124 L199 132 Z" fill="#fda4af" opacity="0.88"/>
              <circle cx="171" cy="150" r="2.1" fill="rgba(90,50,40,0.65)"/>
              <circle cx="189" cy="150" r="2.1" fill="rgba(90,50,40,0.65)"/>
              <path d="M176 155 Q180 159 184 155" fill="none" stroke="rgba(90,50,40,0.6)" stroke-width="1.4" stroke-linecap="round"/>
            `;
          } else if (st.pantyType === 'highcut') {
            pantyPath = `M84 112 Q180 140 276 112 C266 148 232 194 198 248 Q180 255 162 248 C128 194 94 148 84 112 Z`;
            pantyExtra = `
              <path d="M86 116 C102 154 136 198 162 248" fill="none" stroke="rgba(255,255,255,0.66)" stroke-width="2.4" stroke-dasharray="4 3"/>
              <path d="M274 116 C258 154 224 198 198 248" fill="none" stroke="rgba(255,255,255,0.66)" stroke-width="2.4" stroke-dasharray="4 3"/>
            `;
          } else if (st.pantyType === 'frill') {
            pantyExtra = `
              <path d="M84 123 Q96 113 108 126 Q120 116 132 130 Q144 120 156 133 Q168 123 180 135 Q192 123 204 133 Q216 120 228 130 Q240 116 252 126 Q264 113 276 123"
                    fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="5.8" stroke-linecap="round"/>
              <path d="M90 146 C108 178 134 212 162 248" fill="none" stroke="rgba(255,255,255,0.86)" stroke-width="4.6" stroke-dasharray="7 3" stroke-linecap="round"/>
              <path d="M270 146 C252 178 226 212 198 248" fill="none" stroke="rgba(255,255,255,0.86)" stroke-width="4.6" stroke-dasharray="7 3" stroke-linecap="round"/>
            `;
          } else if (st.pantyType === 'ribbon_back') {
            pantyExtra = `
              <path d="M87 124 Q180 144 273 124" fill="none" stroke="${st.bow}" stroke-width="3.2" opacity="0.9"/>
              <path d="M102 134 C94 168 92 202 98 234 M258 134 C266 168 268 202 262 234" fill="none" stroke="${st.bow}" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="102" cy="134" r="3.6" fill="${st.bow}" stroke="#fff" stroke-width="1"/>
              <circle cx="258" cy="134" r="3.6" fill="${st.bow}" stroke="#fff" stroke-width="1"/>
            `;
          } else if (st.hasLace) {
            pantyExtra = `
              <path d="M87 122 Q99 115 111 126 Q123 119 135 130 Q147 123 159 133 Q171 126 180 135 Q189 126 201 133 Q213 123 225 130 Q237 119 249 126 Q261 115 273 122"
                    fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="2.6" stroke-linecap="round"/>
            `;
          }

          const sideTies = (st.pantyType === 'tie') ? `
            <g stroke="${st.bow}" stroke-width="2.5" fill="none" stroke-linecap="round">
              <path d="M86 126 C70 118 64 129 72 137 C78 142 84 133 86 126"/>
              <path d="M84 131 C72 150 67 172 70 192"/>
              <path d="M85 131 C78 154 76 172 80 187"/>
              <path d="M274 126 C290 118 296 129 288 137 C282 142 276 133 274 126"/>
              <path d="M276 131 C288 150 293 172 290 192"/>
              <path d="M275 131 C282 154 284 172 280 187"/>
            </g>
          ` : '';

          const pantyBow = st.hasBow ? `
            <g id="panty-bow" class="panty-interactive" role="button" tabindex="0">
              <path d="M180 139 C166 127 157 138 166 146 C172 151 177 145 180 142 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.22)" stroke-width="0.9"/>
              <path d="M180 139 C194 127 203 138 194 146 C188 151 183 145 180 142 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.22)" stroke-width="0.9"/>
              <path d="M178 143 C174 152 170 160 167 165" fill="none" stroke="${st.bow}" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M182 143 C186 152 190 160 193 165" fill="none" stroke="${st.bow}" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="180" cy="141" r="4.2" fill="${st.hasJewel ? '#fde047' : st.bow}" stroke="rgba(255,255,255,0.8)" stroke-width="1.1"/>
            </g>
          ` : '';

          pantyMarkup = `
            <g id="panty-hit" class="panty-interactive">
              <!-- 胖次边缘压肤柔和投影 -->
              <g clip-path="url(#${uid}_bodyClip)">
                <path d="${pantyPath}" transform="translate(0, 3.5)" fill="rgba(116,56,52,0.26)" filter="url(#${uid}_blur4)"/>
              </g>
              <path d="${pantyPath}" fill="url(#${uid}_fabric)" fill-opacity="${fillOp}" stroke="${st.stroke}" stroke-width="1.5" stroke-linejoin="round"/>
              ${hasPat ? `<path d="${pantyPath}" fill="url(#${uid}_pat)" opacity="0.88"/>` : ''}
              <path d="${pantyPath}" fill="url(#${uid}_panty3d)"/>
              <path d="${pantyPath}" fill="url(#${uid}_sheen)"/>
              <!-- 细腻布料自然张力褶皱与中缝柔光 -->
              <path d="M138 158 Q180 171 222 158" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.3" stroke-linecap="round"/>
              <path d="M150 184 Q180 195 210 184" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="1.2" stroke-linecap="round"/>
              <path d="M162 214 Q180 222 198 214" fill="none" stroke="rgba(0,0,0,0.1)" stroke-width="1.1" stroke-linecap="round"/>
              <path d="M167 224 Q180 230 193 224" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="2.5 2.5"/>
              ${pantyCutout}
              ${pantyStitches}
              ${pantyExtra}
              ${sideTies}
            </g>
            ${pantyBow}
          `;
        }

        return {
          tags: [...st.tags, leg.label],
          legLabel: leg.label,
          svg: `
            <svg viewBox="0 0 360 400" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <filter id="${uid}_blur1" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="1.2"/></filter>
                <filter id="${uid}_blur3" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="2.8"/></filter>
                <filter id="${uid}_blur4" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="4.2"/></filter>
                <filter id="${uid}_blur6" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="6.5"/></filter>
                <filter id="${uid}_blur10" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="10"/></filter>
                <filter id="${uid}_blur12" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="13"/></filter>

                <clipPath id="${uid}_bodyClip"><path d="${lowerBodyPath}"/></clipPath>
                <clipPath id="${uid}_tightsClip"><path d="${tightsClipPath}"/></clipPath>

                <!-- 上胯与双腿圆柱无缝柔边衔接遮罩（彻底消除横切接缝！） -->
                <linearGradient id="${uid}_hipMaskG" x1="0" y1="212" x2="0" y2="254" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff"/>
                  <stop offset="100%" stop-color="#000000"/>
                </linearGradient>
                <mask id="${uid}_hipMask">
                  <rect x="0" y="0" width="360" height="256" fill="url(#${uid}_hipMaskG)"/>
                </mask>
                <linearGradient id="${uid}_legMaskG" x1="0" y1="212" x2="0" y2="254" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#000000"/>
                  <stop offset="100%" stop-color="#ffffff"/>
                </linearGradient>
                <mask id="${uid}_legMask">
                  <rect x="0" y="210" width="360" height="196" fill="url(#${uid}_legMaskG)"/>
                </mask>

                <pattern id="${uid}_silkMesh" width="5.5" height="5.5" patternUnits="userSpaceOnUse">
                  <path d="M0 5.5 L5.5 0 M0 0 L5.5 5.5" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="0.55"/>
                </pattern>
                <pattern id="${uid}_silkMeshLight" width="5.5" height="5.5" patternUnits="userSpaceOnUse">
                  <path d="M0 5.5 L5.5 0 M0 0 L5.5 5.5" fill="none" stroke="rgba(176,162,196,0.3)" stroke-width="0.55"/>
                </pattern>
                <pattern id="${uid}_fishnetBlack" width="13" height="13" patternUnits="userSpaceOnUse">
                  <path d="M0 6.5 L6.5 0 L13 6.5 L6.5 13 Z" fill="none" stroke="rgba(14,10,20,0.82)" stroke-width="1.25"/>
                </pattern>
                <pattern id="${uid}_fishnetWhite" width="13" height="13" patternUnits="userSpaceOnUse">
                  <path d="M0 6.5 L6.5 0 L13 6.5 L6.5 13 Z" fill="none" stroke="rgba(255,250,255,0.86)" stroke-width="1.25"/>
                </pattern>

                <!-- 精致手办/二次元CG多层次通透肌肤渐变 -->
                <linearGradient id="${uid}_skin" x1="72" y1="0" x2="288" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#d99484"/>
                  <stop offset="10%" stop-color="#eeb3a2"/>
                  <stop offset="26%" stop-color="#fbd5c5"/>
                  <stop offset="50%" stop-color="#fff3ec"/>
                  <stop offset="74%" stop-color="#fbd5c5"/>
                  <stop offset="90%" stop-color="#eeb3a2"/>
                  <stop offset="100%" stop-color="#d99484"/>
                </linearGradient>
                <linearGradient id="${uid}_skinVert" x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(164,92,84,0.16)"/>
                  <stop offset="18%" stop-color="rgba(255,255,255,0.06)"/>
                  <stop offset="58%" stop-color="rgba(255,255,255,0)"/>
                  <stop offset="100%" stop-color="rgba(144,76,72,0.18)"/>
                </linearGradient>
                <!-- 左右大腿独立肌肤3D圆柱受光（让光腿也有精致手办般的圆润立体感！） -->
                <linearGradient id="${uid}_skinLegL" x1="78" y1="0" x2="178" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(194,120,108,0.2)"/>
                  <stop offset="22%" stop-color="rgba(255,244,238,0.08)"/>
                  <stop offset="48%" stop-color="rgba(255,252,248,0.38)"/>
                  <stop offset="78%" stop-color="rgba(220,148,136,0.12)"/>
                  <stop offset="100%" stop-color="rgba(190,116,106,0.18)"/>
                </linearGradient>
                <linearGradient id="${uid}_skinLegR" x1="182" y1="0" x2="282" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(190,116,106,0.18)"/>
                  <stop offset="22%" stop-color="rgba(220,148,136,0.12)"/>
                  <stop offset="52%" stop-color="rgba(255,252,248,0.38)"/>
                  <stop offset="78%" stop-color="rgba(255,244,238,0.08)"/>
                  <stop offset="100%" stop-color="rgba(194,120,108,0.2)"/>
                </linearGradient>
                <radialGradient id="${uid}_blush" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#fb7185" stop-opacity="0.22"/>
                  <stop offset="65%" stop-color="#fda4af" stop-opacity="0.08"/>
                  <stop offset="100%" stop-color="#fb7185" stop-opacity="0"/>
                </radialGradient>

                <!-- 马油袜纵向渐隐油亮高光渐变（从胯部0透明平滑过渡到大腿，彻底消除亮斑断层） -->
                <linearGradient id="${uid}_glossWide" x1="0" y1="194" x2="0" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="28%" stop-color="#fff8fc" stop-opacity="0.32"/>
                  <stop offset="65%" stop-color="#ffffff" stop-opacity="0.28"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.16"/>
                </linearGradient>
                <linearGradient id="${uid}_glossCore" x1="0" y1="206" x2="0" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="28%" stop-color="#ffffff" stop-opacity="0.58"/>
                  <stop offset="68%" stop-color="#ffffff" stop-opacity="0.5"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.28"/>
                </linearGradient>
                <linearGradient id="${uid}_glossEdge" x1="0" y1="218" x2="0" y2="398" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="30%" stop-color="#ffffff" stop-opacity="0.68"/>
                  <stop offset="72%" stop-color="#ffffff" stop-opacity="0.52"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.24"/>
                </linearGradient>

                <!-- 过膝大腿袜左右腿各自独立3D圆柱渐变 -->
                <linearGradient id="${uid}_sockLGrad" x1="82" y1="0" x2="176" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="${leg.edge || '#140b1d'}"/>
                  <stop offset="26%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="54%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="100%" stop-color="${leg.edge || '#140b1d'}"/>
                </linearGradient>
                <linearGradient id="${uid}_sockRGrad" x1="184" y1="0" x2="278" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="${leg.edge || '#140b1d'}"/>
                  <stop offset="46%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="74%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="100%" stop-color="${leg.edge || '#140b1d'}"/>
                </linearGradient>

                <!-- 胖次立体受光渐变 -->
                <linearGradient id="${uid}_fabric" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="${st.main}"/>
                  <stop offset="52%" stop-color="${st.mid}"/>
                  <stop offset="100%" stop-color="${st.dark}"/>
                </linearGradient>
                <linearGradient id="${uid}_panty3d" x1="84" y1="0" x2="276" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(0,0,0,0.22)"/>
                  <stop offset="22%" stop-color="rgba(255,255,255,0.06)"/>
                  <stop offset="50%" stop-color="rgba(255,255,255,0.2)"/>
                  <stop offset="78%" stop-color="rgba(255,255,255,0.04)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0.22)"/>
                </linearGradient>
                <linearGradient id="${uid}_sheen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="rgba(255,255,255,${st.isSatin ? '0.46' : '0.18'})"/>
                  <stop offset="48%" stop-color="rgba(255,255,255,0.02)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0.22)"/>
                </linearGradient>
                ${patternDef}
              </defs>

              <!-- 1. 手办级无缝肌肤底层 -->
              <path d="${lowerBodyPath}" fill="url(#${uid}_skin)"/>
              <path d="${lowerBodyPath}" fill="url(#${uid}_skinVert)"/>

              <!-- 2. 精细手办/二次元CG多层次人体光影与解剖塑形 -->
              <g clip-path="url(#${uid}_bodyClip)">
                <!-- 左右大腿独立圆柱立体光影（无任何横切接缝！） -->
                <rect x="64" y="210" width="116" height="196" fill="url(#${uid}_skinLegL)" mask="url(#${uid}_legMask)"/>
                <rect x="180" y="210" width="116" height="196" fill="url(#${uid}_skinLegR)" mask="url(#${uid}_legMask)"/>

                <!-- 环境紫调边缘反光（让人物真实融入暗紫舞台光感） -->
                <path d="${lowerBodyPath}" fill="none" stroke="rgba(216,180,254,0.28)" stroke-width="5" filter="url(#${uid}_blur4)"/>

                <!-- 纤腰两侧收束柔影 + 小腹柔润饱满高光 -->
                <ellipse cx="114" cy="36" rx="14" ry="38" transform="rotate(-12 114 36)" fill="rgba(164,88,80,0.22)" filter="url(#${uid}_blur10)"/>
                <ellipse cx="246" cy="36" rx="14" ry="38" transform="rotate(12 246 36)" fill="rgba(164,88,80,0.22)" filter="url(#${uid}_blur10)"/>
                <ellipse cx="180" cy="144" rx="44" ry="32" fill="rgba(255,252,248,0.34)" filter="url(#${uid}_blur12)"/>

                <!-- 腹部中线（腹白线）与立体精致肚脐 -->
                <path d="M180 4 C180 22 180 40 180 54" fill="none" stroke="rgba(166,94,86,0.22)" stroke-width="2.6" stroke-linecap="round" filter="url(#${uid}_blur3)"/>
                <ellipse cx="180" cy="64" rx="4.6" ry="6.4" fill="rgba(162,88,78,0.24)" filter="url(#${uid}_blur3)"/>
                <path d="M177.2 61 Q180 68.5 182.8 61" fill="none" stroke="rgba(148,74,66,0.56)" stroke-width="1.65" stroke-linecap="round"/>
                <path d="M178.2 69.5 Q180 71.5 181.8 69.5" fill="none" stroke="rgba(255,252,248,0.7)" stroke-width="1.2" stroke-linecap="round"/>

                <!-- 精致髂骨/盆骨高光 + 清透暖粉腹股沟柔线（明亮通透，绝不发黑） -->
                <ellipse cx="109" cy="126" rx="12" ry="24" transform="rotate(-18 109 126)" fill="rgba(255,252,248,0.44)" filter="url(#${uid}_blur6)"/>
                <ellipse cx="251" cy="126" rx="12" ry="24" transform="rotate(18 251 126)" fill="rgba(255,252,248,0.44)" filter="url(#${uid}_blur6)"/>
                <path d="M108 134 C124 168 145 202 169 236" fill="none" stroke="rgba(196,118,108,0.16)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>
                <path d="M252 134 C236 168 215 202 191 236" fill="none" stroke="rgba(196,118,108,0.16)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>

                <!-- 二次元精细手办式圆润“小馒头”体积受光与柔桃红过渡（饱满柔和、克制干净） -->
                <ellipse cx="180" cy="204" rx="26" ry="30" fill="rgba(255,251,248,0.52)" filter="url(#${uid}_blur6)"/>
                <ellipse cx="180" cy="222" rx="17" ry="18" fill="rgba(251,146,162,0.16)" filter="url(#${uid}_blur6)"/>
                <path d="M164 233 Q172 243 179 244 M196 233 Q188 243 181 244" fill="none" stroke="rgba(182,106,98,0.28)" stroke-width="1.4" stroke-linecap="round" filter="url(#${uid}_blur1)"/>

                <!-- 胯侧与大腿前侧暖桃红次表面散射红晕（SSS通透血色感） -->
                <ellipse cx="116" cy="202" rx="34" ry="28" fill="url(#${uid}_blush)"/>
                <ellipse cx="244" cy="202" rx="34" ry="28" fill="url(#${uid}_blush)"/>
                <ellipse cx="132" cy="284" rx="26" ry="40" fill="url(#${uid}_blush)" opacity="0.54"/>
                <ellipse cx="228" cy="284" rx="26" ry="40" fill="url(#${uid}_blush)" opacity="0.54"/>

                <!-- 大腿前侧股四头肌与缝匠肌柔滑雕塑高光 + 极浅肌理过渡（丰富光腿立体细节） -->
                <ellipse cx="128" cy="316" rx="17" ry="78" transform="rotate(-5 128 316)" fill="rgba(255,253,250,0.48)" filter="url(#${uid}_blur10)"/>
                <ellipse cx="232" cy="316" rx="17" ry="78" transform="rotate(5 232 316)" fill="rgba(255,253,250,0.48)" filter="url(#${uid}_blur10)"/>
                <path d="M104 226 C116 266 134 316 150 378" fill="none" stroke="rgba(196,118,108,0.13)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>
                <path d="M256 226 C244 266 226 316 210 378" fill="none" stroke="rgba(196,118,108,0.13)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>
                <path d="M84 224 C86 276 96 334 108 394" fill="none" stroke="rgba(255,244,248,0.34)" stroke-width="3.5" stroke-linecap="round" filter="url(#${uid}_blur4)"/>
                <path d="M276 224 C274 276 264 334 252 394" fill="none" stroke="rgba(255,244,248,0.34)" stroke-width="3.5" stroke-linecap="round" filter="url(#${uid}_blur4)"/>

                <!-- 腿缝内侧清透暖影（大幅调浅，绝不发黑！） -->
                <path d="M173 250 C171 300 168 352 165 400" fill="none" stroke="rgba(186,112,102,0.15)" stroke-width="7.5" filter="url(#${uid}_blur6)"/>
                <path d="M187 250 C189 300 192 352 195 400" fill="none" stroke="rgba(186,112,102,0.15)" stroke-width="7.5" filter="url(#${uid}_blur6)"/>
              </g>

              <!-- 3. 二次元暖棕细腻外轮廓线稿 -->
              <path d="${lowerBodyPath}" fill="none" stroke="rgba(142, 74, 70, 0.5)" stroke-width="1.4"/>

              <!-- 4. 物理双腿分柱丝袜层 -->
              ${legwearLayer}

              <!-- 5. 精工胖次层（穿着态 / 褪至大腿立体褶皱态） -->
              ${pantyMarkup}
            </svg>
          `
        };
      }

  function playPeekTone(type) {
    try {
      const Ctx = (uiWin && (uiWin.AudioContext || uiWin.webkitAudioContext)) || window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!peekAudioCtx) peekAudioCtx = new Ctx();
      if (peekAudioCtx.state === 'suspended') peekAudioCtx.resume().catch(() => {});
      const now = peekAudioCtx.currentTime;
      if (type === 'rustle') {
        const len = Math.floor(peekAudioCtx.sampleRate * 0.055);
        const buf = peekAudioCtx.createBuffer(1, len, peekAudioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
        const src = peekAudioCtx.createBufferSource();
        src.buffer = buf;
        const flt = peekAudioCtx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = 1750;
        const g = peekAudioCtx.createGain();
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        src.connect(flt).connect(g).connect(peekAudioCtx.destination);
        src.start(now);
      } else {
        const osc = peekAudioCtx.createOscillator();
        const g = peekAudioCtx.createGain();
        osc.type = type === 'deny' ? 'triangle' : 'sine';
        const f1 = type === 'deny' ? 190 : type === 'strip' ? 390 : 520;
        const f2 = type === 'deny' ? 135 : type === 'strip' ? 620 : 780;
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(f2, now + 0.16);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(g).connect(peekAudioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    } catch {}
  }

  function detectSkirtPalette(clothesText) {
    const t = String(clothesText || '');
    if (/黑.*裙|深灰.*裙|暗.*裙/.test(t)) return { light: '#353147', mid: '#262336', shadow: '#191626', trim: '#a855f7' };
    if (/藏青|海军|蓝.*裙/.test(t)) return { light: '#3b4a7a', mid: '#2a365e', shadow: '#1c2544', trim: '#f8fafc' };
    if (/红.*裙|酒红.*裙/.test(t)) return { light: '#8b2948', mid: '#6e1d38', shadow: '#4c1125', trim: '#facc15' };
    if (/格.*裙|格纹/.test(t)) return { light: '#dcd4eb', mid: '#c4b8db', shadow: '#9c8db8', trim: '#7e22ce' };
    return { light: '#f8f6fc', mid: '#ebe6f5', shadow: '#cfc6e3', trim: '#eab308' };
  }

  function bindGarmentMiniGame() {
    if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; }
    const stage = $id('st-peek-stage');
    const canvas = $id('st-peek-canvas');
    if (!stage || !canvas) return;

    const svgWrap = $id('st-peek-svg-wrap');
    const toastEl = $id('st-peek-toast');
    const badgeEl = $id('st-peek-badge');
    const tagsEl = $id('st-peek-tags');
    const descEl = $id('st-peek-desc');
    const liftBtn = $id('st-peek-lift-btn');
    const stripBtn = $id('st-peek-strip-btn');

    const sealed = stage.dataset.sealed === '1';
    const depth = Number(stage.dataset.depth) || 0;
    const underwear = stage.dataset.underwear || '未暴露';
    const clothes = stage.dataset.clothes || '';
    const skirtPal = detectSkirtPalette(clothes);

    let toastTimer = null;
    const showToast = (msg, ms = 1800) => {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
    };

    // 渲染精绘下半身 + 丝袜 + 胖次 SVG（未暴露时绝不渲染底层）
    const renderBodySvg = () => {
      if (sealed || !svgWrap) return;
      const stripped = state.privacyRevealed && depth > 100 && state.privacyStripped;
      const res = buildLowerBodySvg(underwear, clothes, stripped);
      svgWrap.innerHTML = res.svg;
      if (tagsEl) tagsEl.textContent = res.tags.slice(0, 4).join(' · ');

      const hit = svgWrap.querySelector('#panty-hit');
      const bow = svgWrap.querySelector('#panty-bow');
      const onPantyTap = ev => {
        ev.stopPropagation();
        if (!state.privacyRevealed) return;
        playPeekTone('chime');
        if (stripped) {
          showToast(depth > 125 ? '「……唔，视线好烫……随你喜欢……」' : '「……已经褪下来了，不要一直盯着看……」');
        } else {
          showToast(depth > 100 ? '「……嗯？想再进一步的话，可以试试褪下哦……」' : '「……别乱碰那里啦……」');
        }
      };
      if (hit) hit.addEventListener('click', onPantyTap);
      if (bow) bow.addEventListener('click', ev => {
        ev.stopPropagation();
        if (!state.privacyRevealed) return;
        playPeekTone('chime');
        showToast('轻触了蝴蝶结，布料微微颤动了一下…');
      });
    };

    const syncControls = () => {
      const isRev = !sealed && state.privacyRevealed;
      const isStr = isRev && depth > 100 && state.privacyStripped;
      if (badgeEl) {
        badgeEl.textContent = sealed
          ? '🔒 未暴露 · 拖不动'
          : isStr
            ? '已褪下胖次'
            : isRev
              ? '向下拉整理裙摆'
              : '按住裙摆向上掀';
      }
      if (descEl) {
        descEl.classList.toggle('muted', sealed || !isRev);
        descEl.textContent = sealed
          ? '当前处于未暴露状态，裙摆被牢牢压住无法掀起。'
          : isRev
            ? underwear
            : '向上掀起裙摆后查看当前胖次样式描写…';
      }
      if (liftBtn) {
        liftBtn.disabled = sealed;
        liftBtn.textContent = sealed ? '尚未暴露 · 无法掀开' : isRev ? '整理放下裙摆' : '一键掀开裙摆';
      }
      if (stripBtn) {
        const canStrip = !sealed && isRev && depth > 100;
        stripBtn.disabled = !canStrip;
        stripBtn.classList.toggle('active', isStr);
        stripBtn.textContent = sealed ? '尚未暴露' : depth > 100 ? (isStr ? '帮她穿回胖次' : '褪下胖次') : '深度>100可褪下';
      }
    };

    renderBodySvg();
    syncControls();

    // 2D 软体百褶裙物理网格
    const ctx = canvas.getContext('2d');
    const COLS = 11;
    const ROWS = 8;
    const rect = stage.getBoundingClientRect();
    const width = Math.max(220, Math.round(rect.width || 292));
    const height = Math.max(260, Math.round(rect.height || 318));
    const dpr = Math.min((uiWin && uiWin.devicePixelRatio) || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const restTop = 0;
    const restBottom = height * 0.96;
    const pts = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1);
        const v = r / (ROWS - 1);
        const x = u * width;
        const y = restTop + v * (restBottom - restTop);
        pts.push({ x, y, vx: 0, vy: 0, rx: x, ry: y, u, v });
      }
    }
    const idx = (r, c) => r * COLS + c;

    let dragging = false;
    let activePid = null;
    let dragX = width / 2;
    let dragStartY = 0;
    let dragStartLift = 0;
    let targetLift = (!sealed && state.privacyRevealed) ? 1 : 0;
    let currentLift = targetLift;
    let sealedShake = 0;
    let lastRustleAt = 0;
    const sparkles = [];

    if (currentLift > 0.5) {
      for (const p of pts) p.y = p.ry * 0.14;
    }

    const spawnSparkles = (cx, cy, n = 12) => {
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1 + Math.random() * 2.2;
        sparkles.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.6, life: 1, r: 1.8 + Math.random() * 2, col: i % 2 ? '#f472b6' : '#fde68a' });
      }
    };

    const setRevealed = next => {
      if (sealed) return;
      const changed = state.privacyRevealed !== next;
      state.privacyRevealed = next;
      if (!next) state.privacyStripped = false;
      targetLift = next ? 1 : 0;
      renderBodySvg();
      syncControls();
      if (changed) {
        playPeekTone(next ? 'chime' : 'rustle');
        if (next) spawnSparkles(width * 0.5, height * 0.48, 14);
      }
    };

    if (liftBtn) {
      liftBtn.addEventListener('click', () => {
        if (sealed) {
          playPeekTone('deny');
          sealedShake = 1;
          showToast('尚未暴露，防线未破，无法掀开…');
          return;
        }
        setRevealed(!state.privacyRevealed);
      });
    }

    if (stripBtn) {
      stripBtn.addEventListener('click', () => {
        if (sealed || !state.privacyRevealed || depth <= 100) return;
        state.privacyStripped = !state.privacyStripped;
        playPeekTone('strip');
        renderBodySvg();
        syncControls();
        if (state.privacyStripped) {
          spawnSparkles(width * 0.5, height * 0.72, 16);
          showToast('催眠深度已破百，胖次顺从地褪至大腿…');
        } else {
          showToast('已帮她重新整理穿好。');
        }
      });
    }

    const getLocalPos = ev => {
      const br = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - br.left) / (br.width || width)) * width,
        y: ((ev.clientY - br.top) / (br.height || height)) * height
      };
    };

    canvas.addEventListener('pointerdown', ev => {
      if (ev.button && ev.button !== 0) return;
      const pos = getLocalPos(ev);
      if (!sealed && state.privacyRevealed && pos.y > height * 0.24) {
        const hit = svgWrap && svgWrap.querySelector('#panty-hit');
        if (hit) hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
      }
      ev.preventDefault();
      if (sealed) {
        // 未暴露：完全拖不动，仅触发微弱紧绷震颤与提示
        sealedShake = 1;
        playPeekTone('deny');
        showToast('防线未破，裙摆牢牢压住完全拖不动…');
        return;
      }
      dragging = true;
      activePid = ev.pointerId;
      dragX = pos.x;
      dragStartY = pos.y;
      dragStartLift = currentLift;
      try { canvas.setPointerCapture(activePid); } catch {}
    });

    canvas.addEventListener('pointermove', ev => {
      if (!dragging || ev.pointerId !== activePid || sealed) return;
      const pos = getLocalPos(ev);
      dragX = pos.x;
      const dy = dragStartY - pos.y;
      const nextLift = clamp(dragStartLift + dy / (height * 0.62), 0, 1);
      if (Math.abs(nextLift - targetLift) > 0.08 && Date.now() - lastRustleAt > 120) {
        lastRustleAt = Date.now();
        playPeekTone('rustle');
      }
      targetLift = nextLift;
    });

    const endDrag = ev => {
      if (!dragging || ev.pointerId !== activePid) return;
      dragging = false;
      try { canvas.releasePointerCapture(activePid); } catch {}
      activePid = null;
      if (targetLift >= 0.45) {
        setRevealed(true);
      } else {
        setRevealed(false);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    const roundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const tick = () => {
      if (!stage.isConnected) { peekAnimRaf = 0; return; }
      currentLift += (targetLift - currentLift) * (dragging ? 0.34 : 0.16);
      if (sealedShake > 0.01) sealedShake *= 0.84;
      else sealedShake = 0;

      const shakeX = sealed ? Math.sin(Date.now() * 0.08) * sealedShake * 2.8 : 0;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const p = pts[idx(r, c)];
          const distU = Math.abs(p.u - dragX / width);
          const localBoost = dragging ? Math.max(0, 1 - distU * 1.45) * 0.16 : 0;
          const effLift = sealed ? 0 : clamp(currentLift + localBoost * currentLift, 0, 1);
          const goalY = p.ry * (1 - effLift * 0.86);
          const goalX = p.rx + shakeX * p.v + Math.sin(p.u * Math.PI * 2) * effLift * 3.5;
          p.vy = (p.vy + (goalY - p.y) * 0.24) * 0.72;
          p.vx = (p.vx + (goalX - p.x) * 0.24) * 0.72;
          p.y += p.vy;
          p.x += p.vx;
        }
      }

      ctx.clearRect(0, 0, width, height);

      for (let c = 0; c < COLS - 1; c++) {
        const p0 = pts[idx(0, c)];
        const p1 = pts[idx(0, c + 1)];
        const grad = ctx.createLinearGradient(p0.x, 0, p1.x, 0);
        grad.addColorStop(0, skirtPal.shadow);
        grad.addColorStop(0.28, skirtPal.light);
        grad.addColorStop(0.66, skirtPal.mid);
        grad.addColorStop(1, skirtPal.shadow);

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        for (let r = 1; r < ROWS; r++) ctx.lineTo(pts[idx(r, c)].x, pts[idx(r, c)].y);
        for (let r = ROWS - 1; r >= 0; r--) ctx.lineTo(pts[idx(r, c + 1)].x, pts[idx(r, c + 1)].y);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.beginPath();
      for (let c = 0; c < COLS; c++) {
        const p = pts[idx(ROWS - 1, c)];
        if (c === 0) ctx.moveTo(p.x, p.y - 3);
        else ctx.lineTo(p.x, p.y - 3);
      }
      ctx.strokeStyle = skirtPal.trim;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      if (currentLift < 0.25) {
        const midBot = pts[idx(ROWS - 1, Math.floor(COLS / 2))];
        const cx = width * 0.5 + shakeX;
        const cy = Math.min(height - 26, midBot.y - 24);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - currentLift * 4);
        ctx.fillStyle = 'rgba(18, 9, 32, 0.84)';
        ctx.strokeStyle = sealed ? 'rgba(255, 255, 255, 0.28)' : 'rgba(244, 114, 182, 0.58)';
        ctx.lineWidth = 1.2;
        roundRect(cx - 66, cy - 14, 132, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = sealed ? 'rgba(255, 255, 255, 0.72)' : '#fdf2f8';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sealed ? '🔒 尚未暴露 · 拖不动' : '▲ 抓起裙摆向上掀', cx, cy);
        ctx.restore();
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.05;
        sp.life -= 0.028;
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (sp.life <= 0) sparkles.splice(i, 1);
      }

      peekAnimRaf = requestAnimationFrame(tick);
    };

    peekAnimRaf = requestAnimationFrame(tick);
  }

  function render() {
    if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; }
    if (!uiMounted || !rootEl || !uiDoc) return;

    // 若用户正在用中文/日文输入法拼字（IME 组合阶段），延后重绘，绝不打断候选词框
    if (focusShield.isComposing) {
      focusShield.pendingRenderAfterIme = true;
      return;
    }

    // 重绘前记录当前激活或锁定的输入框状态，便于重绘后无损恢复焦点与光标
    const activeEl = uiDoc.activeElement;
    if (isTextField(activeEl)) snapshotSelection(activeEl);
    const restoreId = focusShield.lockedInputId || (isTextField(activeEl) && activeEl.id ? activeEl.id : null);
    const restoreStart = focusShield.selStart;
    const restoreEnd = focusShield.selEnd;

    const parsed = parseGameTime();
    if (!state.isOpen) {
      releaseInputLock();
      const totalUnread = getTotalUnreadCount();
      rootEl.innerHTML = `
        <div id="st-fab-wrap" class="fab-wrap">
          <div id="st-fab-drag" class="fab-drag-handle" title="按住此处拖动按钮">⋮⋮</div>
          <button id="st-fab-open" class="fab-open-btn" data-toggle-phone="1" title="${totalUnread > 0 ? `有 ${totalUnread} 条未读微信消息` : '点击展开手机'}">
            ${ICONS.phoneFab}
            <span>${esc(parsed.timeStr)}</span>
            ${totalUnread > 0 ? `<span class="fab-unread-badge">${totalUnread > 99 ? '99+' : totalUnread}</span>` : '<span class="fab-dot"></span>'}
          </button>
        </div>`;
      applyHostFrameLayout();
      makeDraggable($id('st-fab-drag'), 'fabX', 'fabY');
      return;
    }

    let bodyHtml = '';
    switch (state.activeApp) {
      case 'calendar': bodyHtml = renderCalendar(parsed); break;
      case 'characters': bodyHtml = renderCharacters(); break;
      case 'timetable': bodyHtml = renderTimetable(parsed); break;
      case 'chat': bodyHtml = renderChat(); break;
      case 'weibo': bodyHtml = renderWeibo(); break;
      case 'visitor': bodyHtml = renderVisitor(); break;
      case 'settings': bodyHtml = renderSettings(); break;
      default: bodyHtml = renderHome(parsed);
    }

    const isHome = state.activeApp === 'home';
    const isWechat = state.activeApp === 'chat';
    const isWeibo = state.activeApp === 'weibo';
    const prevScreen = $id('st-android-screen');
    const prevApp = prevScreen?.dataset?.app || '';
    const prevWbTab = prevScreen?.dataset?.wbTab || '';
    const prevChatId = prevScreen?.dataset?.chatId || '';
    const prevMsgCount = Number(prevScreen?.dataset?.msgCount || -1);
    const curChatSess = state.activeChatId ? state.chatData.contacts.find(c => c.id === state.activeChatId) : null;
    const curMsgCount = curChatSess ? curChatSess.messages.length : -1;
    const prevScroll = {
      screenBody: $q('.screen-body')?.scrollTop || 0,
      wbFeed: $q('.wb-feed')?.scrollTop || 0,
      wxScroll: $q('.wx-scroll')?.scrollTop || 0,
      wxScrollGray: $q('.wx-scroll-gray')?.scrollTop || 0,
      wxMsgArea: $id('st-wx-msg-area')?.scrollTop || 0,
    };

    const screenCls = isWechat ? 'light-mode' : isWeibo ? 'weibo-light' : '';
    const bodyCls = isHome ? 'home-mode' : isWechat || isWeibo ? 'full-app-mode' : '';

    rootEl.innerHTML = `
      <div id="st-phone-win" class="phone-window">
        <div id="st-android-screen" class="android-screen ${screenCls}" data-app="${esc(state.activeApp)}" data-wb-tab="${esc(state.weiboBottomTab + '_' + state.weiboTab)}" data-chat-id="${esc(state.activeChatId || '')}" data-msg-count="${curMsgCount}">
          <div id="st-sys-bar" class="sys-bar" title="按住顶栏可拖动窗口">
            <span>${esc(parsed.timeStr)}</span>
            <div class="sys-camera-pill"></div>
            <div class="sys-icons">
              ${ICONS.signal}
              ${ICONS.wifi}
              ${ICONS.battery}
              <button class="close-phone-btn" data-toggle-phone="1" title="收起手机">✕</button>
            </div>
          </div>
          <div class="screen-body ${bodyCls}">${bodyHtml}</div>
          <div class="gesture-bar" data-open-app="home" title="回到主页"><div class="gesture-pill"></div></div>
        </div>
      </div>
    `;

    const screenEl = $id('st-android-screen');
    if (isHome) applyHomeWallpaper(screenEl);
    applyHostFrameLayout();
    makeDraggable($id('st-sys-bar'), 'winX', 'winY');

    if (prevApp === state.activeApp) {
      const sb = $q('.screen-body');
      if (sb && prevScroll.screenBody > 0) sb.scrollTop = prevScroll.screenBody;
      const wxf = $q('.wx-scroll');
      if (wxf && prevScroll.wxScroll > 0) wxf.scrollTop = prevScroll.wxScroll;
      const wxg = $q('.wx-scroll-gray');
      if (wxg && prevScroll.wxScrollGray > 0) wxg.scrollTop = prevScroll.wxScrollGray;
      if (prevWbTab === `${state.weiboBottomTab}_${state.weiboTab}`) {
        const wbf = $q('.wb-feed');
        if (wbf && prevScroll.wbFeed > 0) wbf.scrollTop = prevScroll.wbFeed;
      }
    }

    bindDynamicInputs(curChatSess, prevChatId, prevMsgCount, curMsgCount, prevScroll);
    bindGarmentMiniGame();

    // 重绘后若原输入框仍存在于当前页面，自动无损恢复焦点与光标位置
    if (restoreId) {
      const restoredEl = $id(restoreId);
      if (restoredEl && !restoredEl.disabled) {
        focusShield.lockedInputId = restoreId;
        focusShield.selStart = restoreStart;
        focusShield.selEnd = restoreEnd;
        reclaimInputFocus(true);
      } else {
        releaseInputLock();
      }
    }
  }

  function bindDynamicInputs(curChatSess, prevChatId, prevMsgCount, curMsgCount, prevScroll) {
    const wbCmtInput = $id('st-wb-cmt-input');
    if (wbCmtInput) {
      wbCmtInput.addEventListener('input', ev => { state.weiboCommentDraft = ev.target.value; });
      if (state.weiboCommentJustOpened) {
        state.weiboCommentJustOpened = false;
        focusShield.lockedInputId = 'st-wb-cmt-input';
        focusShield.reclaimCount = 0;
        reclaimInputFocus(true);
      }
      wbCmtInput.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && !focusShield.isComposing) {
          ev.preventDefault();
          $q('[data-wb-cmt-send]')?.click();
        }
      });
    }

    const modelSel = $id('cfg-model-select');
    if (modelSel) {
      modelSel.addEventListener('change', () => {
        if (!modelSel.value) return;
        const modelInp = $id('cfg-model');
        if (modelInp) modelInp.value = modelSel.value;
        state.config.model = modelSel.value;
      });
    }

    const wxMsgArea = $id('st-wx-msg-area');
    if (wxMsgArea) {
      if (curChatSess?.chatBg) {
        wxMsgArea.style.backgroundImage = `url('${curChatSess.chatBg.replace(/'/g, "\\'")}')`;
        wxMsgArea.style.backgroundSize = 'cover';
        wxMsgArea.style.backgroundPosition = 'center';
      }
      if (prevChatId === (state.activeChatId || '') && curMsgCount <= prevMsgCount && !state.chatSending) {
        wxMsgArea.scrollTop = prevScroll.wxMsgArea;
      } else {
        wxMsgArea.scrollTop = wxMsgArea.scrollHeight;
      }
    }

    ['wx-ava-file', 'wx-my-ava-file'].forEach(fid => {
      const el = $id(fid);
      if (!el) return;
      el.addEventListener('change', async ev => {
        const file = ev.target.files?.[0];
        const person = el.dataset.avaTarget;
        if (!file || !person) return;
        try {
          state.avatars[person] = await compressImageFile(file, 160, 0.85);
          saveJSON(STORAGE_KEY_AVATARS, state.avatars);
          render();
        } catch (err) {
          uiAlert('头像上传失败：' + err.message);
        }
      });
    });

    const wxBgFile = $id('wx-bg-file');
    if (wxBgFile) {
      wxBgFile.addEventListener('change', async ev => {
        const file = ev.target.files?.[0];
        const sess = state.chatData.contacts.find(c => c.id === wxBgFile.dataset.bgSession);
        if (!file || !sess) return;
        try {
          sess.chatBg = await compressImageFile(file, 640, 0.8);
          saveChatData();
          render();
        } catch (err) {
          uiAlert('聊天背景上传失败：' + err.message);
        }
      });
    }

    // 主页图标拖拽排序
    const appGrid = $id('st-app-grid');
    if (appGrid) {
      let dragAppId = null;
      let overAppId = null;
      appGrid.querySelectorAll('.app-tile[data-app-id]').forEach(tile => {
        tile.addEventListener('pointerdown', e => {
          if (e.button && e.button !== 0) return;
          const startX = e.clientX;
          const startY = e.clientY;
          const pid = e.pointerId;
          const srcId = tile.dataset.appId;
          let dragging = false;

          const onMove = ev => {
            if (ev.pointerId !== pid) return;
            if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 12) {
              dragging = true;
              dragAppId = srcId;
              tile.classList.add('dragging');
            }
            if (!dragging) return;
            appGrid.querySelectorAll('.app-tile').forEach(t => t.classList.remove('drop-target'));
            const hit = uiDoc.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.app-tile[data-app-id]');
            if (hit && hit.dataset.appId !== srcId) {
              overAppId = hit.dataset.appId;
              hit.classList.add('drop-target');
            } else {
              overAppId = null;
            }
          };

          const onUp = ev => {
            if (ev.pointerId !== pid) return;
            uiWin.removeEventListener('pointermove', onMove, true);
            uiWin.removeEventListener('pointerup', onUp, true);
            uiWin.removeEventListener('pointercancel', onUp, true);
            tile.classList.remove('dragging');
            appGrid.querySelectorAll('.app-tile').forEach(t => t.classList.remove('drop-target'));

            if (dragging) {
              tile.dataset.justDragged = '1';
              setTimeout(() => { delete tile.dataset.justDragged; }, 120);
              if (dragAppId && overAppId && dragAppId !== overAppId) {
                const order = Array.isArray(state.config.appOrder) && state.config.appOrder.length === DEFAULT_APP_ORDER.length
                  ? [...state.config.appOrder]
                  : [...DEFAULT_APP_ORDER];
                const i1 = order.indexOf(dragAppId);
                const i2 = order.indexOf(overAppId);
                if (i1 !== -1 && i2 !== -1) {
                  [order[i1], order[i2]] = [order[i2], order[i1]];
                  state.config.appOrder = order;
                  saveJSON(STORAGE_KEY_CFG, state.config);
                  render();
                }
              }
            }
            dragAppId = null;
            overAppId = null;
          };

          uiWin.addEventListener('pointermove', onMove, true);
          uiWin.addEventListener('pointerup', onUp, true);
          uiWin.addEventListener('pointercancel', onUp, true);
        });
      });
    }

    const wxInput = $id('st-chat-input');
    if (wxInput) {
      wxInput.addEventListener('input', e => { state.chatDraft = e.target.value; });
      wxInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey && !focusShield.isComposing && !state.chatSending) {
          e.preventDefault();
          const txt = wxInput.value.trim();
          if (txt && state.activeChatId) {
            state.chatDraft = '';
            queueChatMessage(state.activeChatId, txt);
          }
        }
      });
    }

    const bindVal = (id, cb) => {
      const el = $id(id);
      if (el) el.addEventListener('input', e => cb(e.target.value));
    };
    bindVal('st-new-friend-name', v => { state.newFriendName = v; });
    bindVal('st-new-friend-bio', v => { state.newFriendBio = v; });
    bindVal('st-new-group-name', v => { state.newGroupName = v; });
    bindVal('st-wb-draft', v => { state.weiboDraft = v; });
    bindVal('cfg-url', v => { state.config.apiBaseUrl = v; });
    bindVal('cfg-key', v => { state.config.apiKey = v; });
    bindVal('cfg-model', v => { state.config.model = v; });
    bindVal('cfg-floors', v => { state.config.contextFloors = Number(v) || 8; });
    bindVal('cfg-entry', v => { state.config.lorebookEntryName = v; });
    bindVal('cfg-acu-entry', v => { state.config.acuIndexEntryName = v; });
    bindVal('cfg-acu-count', v => { state.config.acuIndexCount = Math.max(0, Math.min(10, Number(v) || 0)); });
    bindVal('cfg-custom-sys', v => { state.config.customSystemPrompt = v; });

    [['cfg-acu-subapi', 'acuUseSubApiIndex'], ['cfg-autosave', 'autoSaveLorebook'], ['cfg-toolcall', 'useToolCalling'], ['cfg-use-preset', 'useTavernPreset']].forEach(([id, key]) => {
      const el = $id(id);
      if (el) el.addEventListener('change', e => { state.config[key] = Boolean(e.target.checked); });
    });

    // 微信搜索框：局部更新列表容器，绝不销毁输入框、绝不打断 IME 拼音候选词
    const wxSearch = $id('st-wx-search');
    if (wxSearch) {
      const updateWxList = val => {
        state.chatSearch = val;
        const listEl = $id('st-wx-list-body');
        if (listEl) listEl.innerHTML = buildWxListInnerHtml();
      };
      wxSearch.addEventListener('input', e => {
        if (e.isComposing || focusShield.isComposing) return;
        updateWxList(e.target.value);
      });
      wxSearch.addEventListener('compositionend', e => updateWxList(e.target.value));
    }

    // 微博搜索框：局部更新信息流容器，绝不销毁输入框、绝不打断 IME 拼音候选词
    const wbSearch = $id('st-wb-search');
    if (wbSearch) {
      const updateWbList = val => {
        state.weiboSearch = val;
        const feedEl = $id('st-wb-feed-body');
        if (feedEl) feedEl.innerHTML = buildWeiboFeedInnerHtml();
      };
      wbSearch.addEventListener('input', e => {
        if (e.isComposing || focusShield.isComposing) return;
        updateWbList(e.target.value);
      });
      wbSearch.addEventListener('compositionend', e => updateWbList(e.target.value));
    }

    const wpFile = $id('cfg-wp-file');
    if (wpFile) {
      wpFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          state.config.customWallpaper = await compressImageFile(file, 720, 0.82);
          saveJSON(STORAGE_KEY_CFG, state.config);
          render();
        } catch (err) {
          uiAlert('壁纸上传失败：' + err.message);
        }
      });
    }

    bindVal('stk-note-input', v => { state.stickerPendingNote = v; });
    const stkFile = $id('stk-file-input');
    if (stkFile) {
      stkFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const curNote = $id('stk-note-input')?.value;
        if (curNote !== undefined) state.stickerPendingNote = curNote;
        try {
          state.stickerPendingDataUrl = await compressImageFile(file, 240, 0.86, { preserveGif: true, preserveAlpha: true });
          const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name || '');
          state.apiTestStatus = isGif
            ? '✓ 已载入 GIF 动态表情，请填写备注后点击「添加到表情包库」'
            : '✓ 已选好本地图片，请填写备注后点击「添加到表情包库」';
          render();
        } catch (err) {
          uiAlert('表情图片读取失败：' + err.message);
        }
      });
    }
  }

  // ==================== 11. iframe 内部事件监听与 PC 焦点护盾绑定 ====================
  function bindUiDocumentEvents() {
    // 1) IME 组合输入保护
    uiDoc.addEventListener('compositionstart', () => {
      focusShield.isComposing = true;
    }, true);

    uiDoc.addEventListener('compositionend', e => {
      focusShield.isComposing = false;
      if (isTextField(e.target)) snapshotSelection(e.target);
      if (focusShield.pendingRenderAfterIme) {
        focusShield.pendingRenderAfterIme = false;
        render();
      }
    }, true);

    // 2) 全阶段焦点锁定：pointerdown / mousedown / mouseup / focusin / input / keyup
    const lockFromEvent = (e, shouldReclaim) => {
      const raw = e.target;
      const el = raw && raw.nodeType === 1 ? raw : raw?.parentElement;
      if (!el) return;
      const field = isTextField(el) ? el : el.closest?.('input, textarea, select');
      if (field && isTextField(field)) {
        if (!field.id) field.id = 'st-auto-field-' + Date.now();
        focusShield.lockedInputId = field.id;
        focusShield.reclaimCount = 0;
        snapshotSelection(field);
        e.stopPropagation();
        if (shouldReclaim) scheduleFocusReclaim();
      } else if (e.type === 'pointerdown' || e.type === 'mousedown') {
        // 用户主动点击了输入框之外的区域 → 释放焦点锁
        releaseInputLock();
      }
    };

    uiDoc.addEventListener('pointerdown', e => lockFromEvent(e, false), true);
    uiDoc.addEventListener('mousedown', e => lockFromEvent(e, false), true);
    uiDoc.addEventListener('mouseup', e => lockFromEvent(e, true), true);
    uiDoc.addEventListener('focusin', e => lockFromEvent(e, false), true);
    uiDoc.addEventListener('input', e => {
      if (isTextField(e.target)) snapshotSelection(e.target);
    }, true);
    uiDoc.addEventListener('keyup', e => {
      if (isTextField(e.target)) snapshotSelection(e.target);
    }, true);

    // 3) 阻断键盘事件干扰，Escape 主动退出输入框焦点锁
    ['keydown', 'keyup', 'keypress'].forEach(evtName => {
      uiDoc.addEventListener(evtName, e => {
        if (evtName === 'keydown' && e.key === 'Escape' && focusShield.lockedInputId) {
          const cur = $id(focusShield.lockedInputId);
          releaseInputLock();
          if (cur && typeof cur.blur === 'function') cur.blur();
          return;
        }
        if (isTextField(e.target) || focusShield.lockedInputId) {
          e.stopPropagation();
        }
      }, true);
    });

    // 4) iframe 窗口意外失焦时（父窗口偷走焦点但焦点仍在浏览器标签页内），自动夺回
    uiWin.addEventListener('blur', () => {
      if (focusShield.lockedInputId && state.isOpen) {
        scheduleFocusReclaim();
      }
    });

    // 5) 全局点击事件委托（明确排除文本输入框，防止松开鼠标误触发整树重绘）
    uiDoc.addEventListener('click', async e => {
      const rawTarget = e.target;
      const elTarget = rawTarget && rawTarget.nodeType === 1 ? rawTarget : rawTarget?.parentElement;
      if (!elTarget || typeof elTarget.closest !== 'function') return;

      // 若点击目标是文本输入框/文本域/下拉框：绝不触发重绘，顺手无损关闭悬浮菜单并锁稳焦点
      if (isTextField(elTarget)) {
        if (state.chatMenuOpen) {
          state.chatMenuOpen = false;
          $q('.wx-popover')?.remove();
        }
        snapshotSelection(elTarget);
        scheduleFocusReclaim();
        return;
      }

      const target = elTarget.closest(
        '[data-toggle-phone],[data-open-app],[data-cal-nav],[data-cal-day],[data-char-filter],[data-select-char],[data-back-charlist],[data-char-tab],[data-privacy-mode],[data-privacy-reset],[data-refresh-mvu],[data-tt-day],[data-chat-open],[data-chat-modal],[data-chat-clear],[data-chat-delete-session],[data-del-msg],[data-play-voice],[data-wx-settings],[data-wx-save-ava],[data-wx-reset-ava],[data-wx-save-bg],[data-wx-reset-bg],[data-wx-menu],[data-wx-tab],[data-wx-toggle-stk],[data-send-sticker],[data-open-stickers-cfg],[data-toggle-grp-member],[data-confirm-add-friend],[data-confirm-create-group],[data-send-chat],[data-trigger-ai],[data-wb-gen],[data-wb-post],[data-wb-like],[data-wb-repost],[data-wb-follow],[data-wb-tab],[data-wb-bottom],[data-wb-compose],[data-wb-insert-topic],[data-wb-hot],[data-wb-comment-toggle],[data-wb-cmt-send],[data-set-tab],[data-set-wp],[data-apply-wp-url],[data-clear-wp],[data-add-sticker],[data-del-sticker],[data-fetch-models],[data-cfg-toggle],[data-toggle-preset-item],[data-load-presets],[data-preset-all],[data-preset-none],[data-cfg-save],[data-cfg-test],[data-reset-current-save]'
      );

      if (!target) {
        if (state.chatMenuOpen) {
          state.chatMenuOpen = false;
          $q('.wx-popover')?.remove();
        }
        return;
      }

      if (target.dataset.togglePhone) {
        releaseInputLock();
        state.isOpen = !state.isOpen;
        state.chatMenuOpen = false;
        if (state.isOpen) syncFromMvu();
        else render();
        return;
      }
      if (target.dataset.openApp) {
        if (target.dataset.justDragged) return;
        releaseInputLock();
        state.activeApp = target.dataset.openApp;
        state.chatSettingsOpen = false;
        state.selectedChar = null;
        state.chatModal = null;
        state.chatMenuOpen = false;
        state.chatStickerOpen = false;
        state.weiboComposeOpen = false;
        render();
        return;
      }
      if (target.dataset.openStickersCfg) {
        releaseInputLock();
        state.activeApp = 'settings';
        state.settingsTab = 'stickers';
        state.chatStickerOpen = false;
        render();
        return;
      }

      // 日历
      if (target.dataset.calNav !== undefined) {
        const step = Number(target.dataset.calNav);
        if (step === 0) {
          const p = parseGameTime();
          state.calYear = p.year; state.calMonth = p.month; state.calSelectedDay = p.day;
        } else {
          state.calMonth += step;
          if (state.calMonth < 1) { state.calMonth = 12; state.calYear--; }
          if (state.calMonth > 12) { state.calMonth = 1; state.calYear++; }
          state.calSelectedDay = 1;
        }
        render(); return;
      }
      if (target.dataset.calDay) { state.calSelectedDay = Number(target.dataset.calDay); render(); return; }

      // 人物状态
      if (target.dataset.charFilter) { state.charFilter = target.dataset.charFilter; render(); return; }
      if (target.dataset.selectChar) { state.selectedChar = target.dataset.selectChar; state.charDetailTab = 'face'; state.privacyRevealed = false; state.privacyStripped = false; render(); return; }
      if (target.dataset.backCharlist) { state.selectedChar = null; state.privacyRevealed = false; state.privacyStripped = false; render(); return; }
      if (target.dataset.charTab) { state.charDetailTab = target.dataset.charTab; state.privacyRevealed = false; state.privacyStripped = false; render(); return; }
      if (target.dataset.refreshMvu) { syncFromMvu(); render(); return; }

      // 课程表
      if (target.dataset.ttDay) { state.timetableDay = Number(target.dataset.ttDay); render(); return; }

      // 微信
      if (target.dataset.wxMenu) { state.chatMenuOpen = !state.chatMenuOpen; render(); return; }
      if (target.dataset.wxTab) { releaseInputLock(); state.chatTab = target.dataset.wxTab; state.chatMenuOpen = false; render(); return; }
      if (target.dataset.wxToggleStk) { state.chatStickerOpen = !state.chatStickerOpen; render(); return; }
      if (target.dataset.sendSticker) {
        const stk = state.stickers.find(s => s.id === target.dataset.sendSticker);
        if (stk && state.activeChatId) queueChatMessage(state.activeChatId, '', stk);
        return;
      }
      if (target.dataset.chatOpen !== undefined) {
        releaseInputLock();
        const openId = target.dataset.chatOpen || null;
        if (openId) {
          const sess = state.chatData.contacts.find(c => c.id === openId);
          if (sess && (sess.hiddenInChatList || Number(sess.unread) > 0)) {
            sess.hiddenInChatList = false;
            sess.unread = 0;
            saveChatData();
          }
        }
        state.activeChatId = openId;
        state.chatSyncStatus = '';
        state.chatMenuOpen = false;
        state.chatStickerOpen = false;
        render(); return;
      }
      if (target.dataset.chatModal !== undefined) {
        releaseInputLock();
        state.chatModal = target.dataset.chatModal || null;
        state.chatMenuOpen = false;
        state.newFriendName = ''; state.newFriendBio = '';
        state.newGroupName = ''; state.newGroupMembers = [];
        render(); return;
      }
      if (target.dataset.toggleGrpMember) {
        const mName = target.dataset.toggleGrpMember;
        const gnEl = $id('st-new-group-name');
        if (gnEl) state.newGroupName = gnEl.value;
        state.newGroupMembers = state.newGroupMembers.includes(mName)
          ? state.newGroupMembers.filter(x => x !== mName)
          : [...state.newGroupMembers, mName];
        render(); return;
      }
      if (target.dataset.wxSettings !== undefined) { releaseInputLock(); state.chatSettingsOpen = target.dataset.wxSettings === '1'; render(); return; }
      if (target.dataset.playVoice !== undefined) {
        const idx = Number(target.dataset.playVoice);
        const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
        const msg = session?.messages?.[idx];
        if (msg && msg.type === 'voice') {
          const key = `${session.id}:${idx}`;
          if (state.voicePlayTimer) { clearTimeout(state.voicePlayTimer); state.voicePlayTimer = null; }
          if (!msg.expanded) {
            msg.played = true; msg.expanded = true; state.playingVoiceKey = key;
            saveChatData(); render();
            state.voicePlayTimer = setTimeout(() => {
              state.playingVoiceKey = null; state.voicePlayTimer = null;
              $qa('.wx-voice-playing').forEach(el => el.classList.remove('wx-voice-playing'));
            }, 1400);
          } else {
            msg.expanded = false; state.playingVoiceKey = null; saveChatData(); render();
          }
        }
        return;
      }
      if (target.dataset.delMsg !== undefined) {
        const idx = Number(target.dataset.delMsg);
        const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
        if (session && idx >= 0 && idx < session.messages.length && uiConfirm('确定删除这条消息吗？')) {
          session.messages.splice(idx, 1); saveChatData(); render();
        }
        return;
      }
      if (target.dataset.chatDeleteSession) {
        const sid = target.dataset.chatDeleteSession;
        const sess = state.chatData.contacts.find(c => c.id === sid);
        if (!sess) return;
        if (sess.type === 'group') {
          if (!uiConfirm(`确定删除并退出群聊「${sess.name}」吗？聊天记录也将一并清除。`)) return;
          state.chatData.contacts = state.chatData.contacts.filter(c => c.id !== sid);
        } else {
          if (!uiConfirm(`确定删除与「${sess.name}」的聊天会话并清空记录吗？\n（好友仍保留在「通讯录」中）`)) return;
          sess.messages = []; sess.hiddenInChatList = true;
        }
        if (state.activeChatId === sid) { state.activeChatId = null; state.chatSettingsOpen = false; }
        saveChatData(); render(); return;
      }
      if (target.dataset.wxSaveAva) {
        const u = $id('wx-ava-url')?.value.trim();
        if (u) { state.avatars[target.dataset.wxSaveAva] = u; saveJSON(STORAGE_KEY_AVATARS, state.avatars); render(); }
        return;
      }
      if (target.dataset.wxResetAva) {
        const who = target.dataset.wxResetAva;
        const saved = loadJSON(STORAGE_KEY_AVATARS, {});
        delete saved[who];
        saveJSON(STORAGE_KEY_AVATARS, saved);
        if (DEFAULT_AVATARS[who]) state.avatars[who] = DEFAULT_AVATARS[who];
        else delete state.avatars[who];
        render(); return;
      }
      if (target.dataset.wxSaveBg) {
        const sess = state.chatData.contacts.find(c => c.id === target.dataset.wxSaveBg);
        const u = $id('wx-bg-url')?.value.trim();
        if (sess && u) { sess.chatBg = u; saveChatData(); render(); }
        return;
      }
      if (target.dataset.wxResetBg) {
        const sess = state.chatData.contacts.find(c => c.id === target.dataset.wxResetBg);
        if (sess) { sess.chatBg = ''; saveChatData(); render(); }
        return;
      }
      if (target.dataset.chatClear) {
        const session = state.chatData.contacts.find(c => c.id === target.dataset.chatClear);
        if (session && uiConfirm(`确定清空与「${session.name}」的所有聊天记录吗？`)) {
          session.messages = []; state.chatSettingsOpen = false; saveChatData();
          state.chatSyncStatus = '已清空当前聊天记录'; render();
        }
        return;
      }
      if (target.dataset.confirmAddFriend) {
        const name = ($id('st-new-friend-name')?.value || state.newFriendName || '').trim();
        const bio = ($id('st-new-friend-bio')?.value || state.newFriendBio || '').trim();
        if (!name) { uiAlert('请先输入对方姓名或昵称'); return; }
        const existing = state.chatData.contacts.find(c => c.type === 'single' && c.name === name);
        if (existing) { existing.hiddenInChatList = false; if (bio) existing.bio = bio; }
        else state.chatData.contacts.unshift({ id: 'friend_' + Date.now(), type: 'single', name, members: [name], bio, messages: [], hiddenInChatList: false });
        saveChatData(); releaseInputLock();
        state.newFriendName = ''; state.newFriendBio = ''; state.chatModal = null; state.chatTab = 'chats'; render(); return;
      }
      if (target.dataset.confirmCreateGroup) {
        const name = ($id('st-new-group-name')?.value || state.newGroupName || '').trim();
        const members = Array.isArray(state.newGroupMembers) ? state.newGroupMembers.slice() : [];
        if (!name || members.length < 2) { uiAlert('请填写群名并至少选择 2 名成员'); return; }
        state.chatData.contacts.unshift({ id: 'grp_' + Date.now(), type: 'group', name, members, bio: '', messages: [] });
        saveChatData(); releaseInputLock();
        state.newGroupName = ''; state.newGroupMembers = []; state.chatModal = null; state.chatTab = 'chats'; render(); return;
      }
      if (target.dataset.sendChat) {
        const txt = ($id('st-chat-input')?.value || state.chatDraft || '').trim();
        if (txt) { state.chatDraft = ''; queueChatMessage(target.dataset.sendChat, txt); }
        return;
      }
      if (target.dataset.triggerAi) { releaseInputLock(); await triggerAiReply(target.dataset.triggerAi); return; }

      // 微博
      if (target.dataset.wbTab) { releaseInputLock(); state.weiboTab = target.dataset.wbTab; render(); return; }
      if (target.dataset.wbBottom) { releaseInputLock(); state.weiboBottomTab = target.dataset.wbBottom; render(); return; }
      if (target.dataset.wbCompose !== undefined) { releaseInputLock(); state.weiboComposeOpen = target.dataset.wbCompose === '1'; render(); return; }
      if (target.dataset.wbInsertTopic) {
        const cur = $id('st-wb-draft')?.value ?? state.weiboDraft;
        state.weiboDraft = `${cur}#${target.dataset.wbInsertTopic}# `;
        render(); return;
      }
      if (target.dataset.wbHot) { releaseInputLock(); state.weiboTab = 'recommend'; state.weiboBottomTab = 'home'; await generateWeiboFeed(target.dataset.wbHot); return; }
      if (target.dataset.wbGen) {
        if (state.weiboTab === 'treehole') await generateWeiboTreehole();
        else await generateWeiboFeed();
        return;
      }
      if (target.dataset.wbPost) {
        const draft = $id('st-wb-draft')?.value.trim();
        if (!draft) return;
        releaseInputLock();
        const isTh = state.weiboTab === 'treehole';
        const newPost = isTh
          ? {
              id: 'th_' + Date.now(),
              board: 'treehole',
              isAnonymous: true,
              isMePost: true,
              author: `匿名同学 #${Math.floor(1000 + Math.random() * 9000)}`,
              tag: '校园匿名树洞',
              time: parseGameTime().timeStr,
              content: draft,
              likes: 0,
              reposts: 0,
              liked: false,
              comments: [],
            }
          : { id: 'wb_' + Date.now(), author: '我', tag: '学园客户端', time: parseGameTime().timeStr, content: draft, likes: 0, reposts: 0, liked: false, comments: [] };
        state.weiboData.posts.unshift(newPost);
        state.weiboDraft = ''; state.weiboComposeOpen = false; state.weiboBottomTab = 'home';
        if (!isTh) state.weiboTab = 'recommend';
        saveWeiboData(); render();
        await generateWeiboReactions(newPost, 'post');
        return;
      }
      if (target.dataset.wbFollow) {
        const author = target.dataset.wbFollow;
        state.weiboFollowed = state.weiboFollowed.includes(author)
          ? state.weiboFollowed.filter(x => x !== author)
          : [...state.weiboFollowed, author];
        render(); return;
      }
      if (target.dataset.wbRepost) {
        const post = state.weiboData.posts.find(p => p.id === target.dataset.wbRepost);
        if (post) { post.reposts = (Number(post.reposts) || 0) + 1; saveWeiboData(); render(); }
        return;
      }
      if (target.dataset.wbLike) {
        const post = state.weiboData.posts.find(p => p.id === target.dataset.wbLike);
        if (post) { post.liked = !post.liked; post.likes += post.liked ? 1 : -1; saveWeiboData(); render(); }
        return;
      }
      if (target.dataset.wbCommentToggle) {
        const nextId = target.dataset.wbCommentToggle;
        if (state.weiboCommentTarget === nextId) {
          releaseInputLock();
          state.weiboCommentTarget = null; state.weiboCommentJustOpened = false;
        } else {
          if (state.weiboCommentTarget !== nextId) state.weiboCommentDraft = '';
          state.weiboCommentTarget = nextId; state.weiboCommentJustOpened = true;
        }
        render(); return;
      }
      if (target.dataset.wbCmtSend) {
        const txt = ($id('st-wb-cmt-input')?.value || state.weiboCommentDraft || '').trim();
        const post = state.weiboData.posts.find(p => p.id === target.dataset.wbCmtSend);
        if (post && txt) {
          releaseInputLock();
          const cmtAuthor = post.board === 'treehole' ? (post.isMePost ? '匿名楼主' : '匿名同学') : '我';
          post.comments.push({ author: cmtAuthor, content: txt, isMe: true });
          state.weiboCommentTarget = null; state.weiboCommentDraft = ''; state.weiboCommentJustOpened = false;
          saveWeiboData(); render();
          await generateWeiboReactions(post, 'comment', txt);
        }
        return;
      }

      // 异界来客
      if (target.dataset.visitorTrigger) {
        await triggerVisitorKomaro(target.dataset.visitorTrigger === 'force');
        return;
      }
      if (target.dataset.visitorStory !== undefined) {
        state.visitorStoryOpen = target.dataset.visitorStory === '1';
        render(); return;
      }
      if (target.dataset.visitorChat) {
        ensureDynamicContacts();
        const sess = state.chatData.contacts.find(c => c.type === 'single' && c.name === target.dataset.visitorChat);
        if (sess) {
          sess.hiddenInChatList = false;
          sess.unread = 0;
          saveChatData();
          state.activeApp = 'chat';
          state.activeChatId = sess.id;
          render();
        }
        return;
      }

      // 设置
      if (target.dataset.setTab) {
        releaseInputLock();
        state.settingsTab = target.dataset.setTab;
        state.apiTestStatus = '';
        if (state.settingsTab === 'api' && !state.presetEntries.length) await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
        render(); return;
      }
      if (target.dataset.fetchModels) {
        const curUrl = $id('cfg-url')?.value.trim() || '';
        const curKey = $id('cfg-key')?.value.trim() || '';
        const curModel = $id('cfg-model')?.value.trim() || '';
        state.config.apiBaseUrl = curUrl; state.config.apiKey = curKey;
        if (curModel) state.config.model = curModel;
        await fetchSubApiModels(curUrl, curKey);
        return;
      }
      if (target.dataset.cfgToggle) {
        const key = target.dataset.cfgToggle;
        const curVal = key === 'acuUseSubApiIndex' ? (state.config[key] !== false) : Boolean(state.config[key]);
        state.config[key] = !curVal;
        saveJSON(STORAGE_KEY_CFG, state.config);
        if (key === 'useTavernPreset' && state.config[key] && !state.presetEntries.length) {
          await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
        }
        render(); return;
      }
      if (target.dataset.togglePresetItem) {
        const pid = target.dataset.togglePresetItem;
        const cur = new Set(state.config.selectedPresetPromptIds || []);
        if (cur.has(pid)) cur.delete(pid);
        else cur.add(pid);
        state.config.selectedPresetPromptIds = Array.from(cur);
        saveJSON(STORAGE_KEY_CFG, state.config);
        render(); return;
      }
      if (target.dataset.loadPresets) {
        const selName = $id('cfg-preset-select')?.value || 'in_use';
        state.config.tavernPresetName = selName; state.config.selectedPresetPromptIds = [];
        await refreshTavernPresets(selName);
        saveJSON(STORAGE_KEY_CFG, state.config); render(); return;
      }
      if (target.dataset.presetAll) { state.config.selectedPresetPromptIds = state.presetEntries.filter(p => p.enabled).map(p => p.id); saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.presetNone) { state.config.selectedPresetPromptIds = []; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.setWp) { state.config.wallpaperPreset = target.dataset.setWp; state.config.customWallpaper = ''; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.applyWpUrl) { const u = $id('cfg-wp-url')?.value.trim(); if (u) { state.config.customWallpaper = u; saveJSON(STORAGE_KEY_CFG, state.config); render(); } return; }
      if (target.dataset.clearWp) { state.config.customWallpaper = ''; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.addSticker) {
        const note = ($id('stk-note-input')?.value || state.stickerPendingNote || '').trim();
        const finalUrl = state.stickerPendingDataUrl || ($id('stk-url-input')?.value.trim() || '');
        if (!note || !finalUrl) { state.apiTestStatus = '请填写表情备注，并提供图片链接或上传本地图片'; render(); return; }
        const newItem = { id: 'stk_' + Date.now(), url: finalUrl, note };
        state.stickers.unshift(newItem);
        const res = await saveStickersToStorage();
        if (res.ok) {
          state.stickerPendingDataUrl = '';
          state.stickerPendingNote = '';
          state.apiTestStatus = `已添加表情「${note}」（已存入大容量 ${res.backend}）`;
        } else {
          state.stickers.shift();
          state.apiTestStatus = `保存失败：${res.error || '存储空间不足'}`;
        }
        render(); return;
      }
      if (target.dataset.delSticker) {
        state.stickers = state.stickers.filter(s => s.id !== target.dataset.delSticker);
        await saveStickersToStorage();
        render(); return;
      }
      if (target.dataset.resetCurrentSave) {
        if (!uiConfirm('确定重置当前存档的微信聊天记录、自定义好友/群聊和微博动态，并删除角色主世界书中的旧私聊条目吗？\n（不会重置头像、表情包、副 API 和提示词）')) return;
        releaseInputLock();
        state.apiTestStatus = '正在重置本档数据并清理旧世界书私聊条目...'; render();
        const res = await syncSaveScopedState(true);
        state.apiTestStatus = `本档微信/微博已重置（${res?.msg || '已完成'}）`;
        render(); return;
      }
      if (target.dataset.cfgSave) {
        state.config = Object.assign({}, state.config, {
          apiBaseUrl: $id('cfg-url')?.value.trim() || '',
          apiKey: $id('cfg-key')?.value.trim() || '',
          model: $id('cfg-model')?.value.trim() || '',
          temperature: 0.85,
          contextFloors: Number($id('cfg-floors')?.value) || 8,
          lorebookEntryName: $id('cfg-entry')?.value.trim() || '聊天记录',
          autoSaveLorebook: Boolean(state.config.autoSaveLorebook),
          acuIndexEntryName: $id('cfg-acu-entry')?.value.trim() || 'TavernDB-ACU-CustomExport-纪要索引',
          acuIndexCount: Math.max(0, Math.min(10, Number($id('cfg-acu-count')?.value ?? 3))),
          acuUseSubApiIndex: state.config.acuUseSubApiIndex !== false,
          useToolCalling: Boolean(state.config.useToolCalling),
          customSystemPrompt: $id('cfg-custom-sys')?.value || '',
          useTavernPreset: Boolean(state.config.useTavernPreset),
          tavernPresetName: $id('cfg-preset-select')?.value || state.config.tavernPresetName || 'in_use',
          selectedPresetPromptIds: Array.isArray(state.config.selectedPresetPromptIds) ? state.config.selectedPresetPromptIds : [],
        });
        saveJSON(STORAGE_KEY_CFG, state.config);
        state.apiTestStatus = '配置已保存到本地';
        render(); return;
      }
      if (target.dataset.cfgTest) {
        const curUrl = $id('cfg-url')?.value.trim();
        const curKey = $id('cfg-key')?.value.trim();
        const curModel = $id('cfg-model')?.value.trim();
        if (curUrl !== undefined) state.config.apiBaseUrl = curUrl;
        if (curKey !== undefined) state.config.apiKey = curKey;
        if (curModel !== undefined) state.config.model = curModel;
        state.apiTestStatus = '正在测试连接...'; render();
        try {
          const res = await callSubApi('你是连接测试助手。', '请只回复“连接成功”四个字。');
          state.apiTestStatus = `测试通过：${String(res).slice(0, 40)}`;
        } catch (err) {
          state.apiTestStatus = `连接失败：${err.message}`;
        }
        render();
      }
    });
  }

  // ==================== 12. 父窗口焦点防抢占监听、生命周期启动与清理 ====================
  function isTypingInPhone() {
    if (focusShield.isComposing || focusShield.lockedInputId) return true;
    return isTextField(uiDoc?.activeElement);
  }

  function syncFromMvu(allowProactive = false) {
    state.statData = getStatData();
    const p = parseGameTime();
    state.calYear = p.year;
    state.calMonth = p.month;
    state.calSelectedDay = p.day;
    if (p.weekDayNum >= 1 && p.weekDayNum <= 5) state.timetableDay = p.weekDayNum;
    const world = state.statData?.世界 || {};
    const curKey = `${world.当前时间 || ''}||${world.当前地点 || ''}`;
    if (!state.proactiveInitialized) {
      state.lastProactiveWorldKey = curKey;
      state.proactiveInitialized = true;
    } else if (curKey !== state.lastProactiveWorldKey && curKey !== '||') {
      state.lastProactiveWorldKey = curKey;
      if (allowProactive && state.config.enableProactiveMsg && !state.proactiveBusy && (Date.now() - state.lastProactiveAt > 30000)) {
        void triggerProactiveCharacterMessage(world.当前时间, world.当前地点);
      }
    }
    if (!isTypingInPhone()) render();
  }

  // 当用户主动点击父页面（小手机外部）时，立即释放焦点锁，绝不干扰在酒馆主页面打字
  const onParentPointerDown = e => {
    if (e.target !== host && !host.contains(e.target)) {
      releaseInputLock();
    }
  };

  // 若用户在小手机里锁定了输入框，而酒馆主页面在松手瞬间静默把焦点拉回 #send_textarea 或 body，立刻夺回焦点
  const onParentFocusSteal = e => {
    if (!state.isOpen || !focusShield.lockedInputId) return;
    if (e.target === host) return;
    scheduleFocusReclaim();
  };

  const onResize = () => {
    if (!isTypingInPhone()) applyHostFrameLayout();
  };

  parentDoc.addEventListener('pointerdown', onParentPointerDown, true);
  parentDoc.addEventListener('mousedown', onParentPointerDown, true);
  parentDoc.addEventListener('focusin', onParentFocusSteal, true);
  parentWin.addEventListener('resize', onResize);

  const unsubscribers = [];
  async function boot() {
    try {
      if (typeof waitGlobalInitialized === 'function') await waitGlobalInitialized('Mvu');
    } catch {}

    if (typeof eventOn === 'function') {
      const bind = (evt, fn) => {
        if (!evt) return;
        const off = eventOn(evt, fn);
        if (typeof off === 'function') unsubscribers.push(off);
      };
      if (typeof Mvu !== 'undefined' && Mvu.events) {
        bind(Mvu.events.VARIABLE_INITIALIZED, () => syncFromMvu(false));
        bind(Mvu.events.VARIABLE_UPDATE_ENDED, () => syncFromMvu(true));
      }
      if (typeof tavern_events !== 'undefined') {
        bind(tavern_events.MESSAGE_RECEIVED, () => syncFromMvu(true));
        bind(tavern_events.CHAT_CHANGED, async () => {
          releaseInputLock();
          state.proactiveInitialized = false;
          await syncSaveScopedState(false);
          syncFromMvu(false);
        });
      }
    }

    try { await syncSaveScopedState(false); } catch {}
    syncFromMvu();
  }

  function mountUiInsideIframe() {
    if (uiMounted) return;
    const win = host.contentWindow;
    const doc = host.contentDocument || win?.document;
    const root = doc?.getElementById('st-phone-root');
    if (!win || !doc || !root) return;
    uiWin = win;
    uiDoc = doc;
    rootEl = root;
    uiMounted = true;
    bindUiDocumentEvents();
    render();
    void hydrateStickersFromIdb();
    void boot();
  }

  host.addEventListener('load', mountUiInsideIframe, { once: true });
  // 兼容某些环境下 srcdoc 已同步就绪的情况
  setTimeout(mountUiInsideIframe, 0);

  let cleanedUp = false;
  let frameObserver = null;
  let frameWatchTimer = null;

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;
    releaseInputLock();
    if (state.voicePlayTimer) { clearTimeout(state.voicePlayTimer); state.voicePlayTimer = null; }
    if (frameObserver) { try { frameObserver.disconnect(); } catch {} frameObserver = null; }
    if (frameWatchTimer) { try { parentWin.clearInterval(frameWatchTimer); } catch {} frameWatchTimer = null; }
    try { parentDoc.removeEventListener('pointerdown', onParentPointerDown, true); } catch {}
    try { parentDoc.removeEventListener('mousedown', onParentPointerDown, true); } catch {}
    try { parentDoc.removeEventListener('focusin', onParentFocusSteal, true); } catch {}
    try { parentWin.removeEventListener('resize', onResize); } catch {}
    try { window.removeEventListener('pagehide', cleanup); } catch {}
    try { window.removeEventListener('unload', cleanup); } catch {}
    try { window.removeEventListener('beforeunload', cleanup); } catch {}
    unsubscribers.forEach(fn => { try { fn(); } catch {} });
    unsubscribers.length = 0;
    try { host.remove(); } catch {}
    if (parentWin.__ST_ANDROID_PHONE_CLEANUP__ === cleanup) {
      try { delete parentWin.__ST_ANDROID_PHONE_CLEANUP__; } catch { parentWin.__ST_ANDROID_PHONE_CLEANUP__ = null; }
    }
  }

  parentWin.__ST_ANDROID_PHONE_CLEANUP__ = cleanup;
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('unload', cleanup);
  window.addEventListener('beforeunload', cleanup);

  try {
    const frameEl = window !== parentWin ? window.frameElement : null;
    if (frameEl) {
      if (frameEl.parentNode && typeof parentWin.MutationObserver === 'function') {
        frameObserver = new parentWin.MutationObserver(() => {
          if (!frameEl.isConnected) cleanup();
        });
        frameObserver.observe(frameEl.parentNode, { childList: true });
      }
      frameWatchTimer = parentWin.setInterval(() => {
        if (!frameEl.isConnected) cleanup();
      }, 600);
    }
  } catch {}
})();