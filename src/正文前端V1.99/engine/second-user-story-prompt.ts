import { wrapIdentityPresetRgbNames } from './preset-rgb-names';
import { stripRgbTags } from './rgb-names';

export const SECOND_USER_STORY_LEGACY_PROMPT_IDS = [
  'baipo-second-user-shittim-introduction-v1',
  'baipo-second-user-shittim-introduction-shizuya-v1',
  'baipo-second-user-shittim-introduction-v2',
  'baipo-second-user-shittim-introduction-shizuya-v2',
] as const;
export const SECOND_USER_STORY_SOURCE_MESSAGE_ID = 3;
export const SECOND_USER_SHIZUYA_STORY_NOTE = '（学园里没几个人知道什亭之匣，包括神崎凛）';

export const SECOND_USER_GYARU_STORY_PROMPT = `亮着丝绸干洗费与精神赔偿条款的手机屏幕悬在半空，金额栏后面跟着一长串零。<RGB><user></RGB>扫了一眼那串把把自己卖了都凑不齐的数字后索性懒得鸟她这索赔，把金属球棒往腋下一夹，双臂抱拢在胸前，凭着一米八二的身高垂眼俯视<RGB>维多利亚戈德温</RGB>头顶的金发发旋。

“哈，不赖，老娘从小到大，还真没被仗着几个臭钱就敢乱汪汪的豆芽菜这么狂过。”

旁边两名拎着社团招新花篮的女生倒抽一口凉气。<RGB><user></RGB>探出两根手指，顺手替对方弹掉落在定制制服肩头的一小片棕榈碎叶，视线顺着那截单薄锁骨滑向十厘米细高跟。

“都这么高的跟了还比我矮一个头，也不知道哪来的勇气呢。”

“本来想直接赏你一拳长长记性的……可瞅瞅你这风一吹就倒的小身板，我这一拳下去你怕是能额外放个小长假来呢~要不干脆就揍你一顿吧，把你揍进医院了还能再多按几个0呢。”

“不过我看你怕我怕得要死吧，豆芽菜？”

“你、你说谁是豆芽菜——？！”<RGB>维多利亚戈德温</RGB>攥着手机的指骨绷紧，手腕上的珍珠链子撞得乱响，胸口剧烈起伏着往前顶了半步。

“天哪，那个白毛新生连女权协会的调教部长都敢拍肩膀？”围在花坛边的眼镜男生压低脑袋往同伴身后缩。

“好啦好啦~两边都把拳头收一收，大清早的火气这么大，脸上可是要长痘痘的哦？”

一块烫金封皮的学生会巡查夹板横空探出，恰好隔在两人快要撞上鼻尖的视线中央。<RGB>响木天音</RGB>头顶那撮金色呆毛一晃一晃，笑眯眯地拨开前排人群站定。她收起夹板，熟稔地挽起双臂抱在胸前，偏过脑袋睨向肩膀发抖的<RGB>维多利亚戈德温</RGB>。

“差不多得了吧，<RGB>维多利亚</RGB>。你是知道我手段的，我办事可不像<RGB>神崎</RGB>委员长那样一板一眼只讲究『公平秩序』——真在我眼皮子底下闹大了，你应该也不想害得<RGB>莎拉</RGB>专门黑着一张脸，亲自来学生会总部领你回去吧？”

“副会长倒是来得巧，我不过是在教新生懂点礼数罢了。”<RGB>维多利亚戈德温</RGB>指尖按灭手机屏幕，脸上端着的淑女笑意僵硬了一瞬。她恨恨地咬了咬牙，从跟班女生的花篮里抽出一块蕾丝手帕擦了擦刚被拍过的肩头，鼻腔里挤出一记冷气，甩开裙摆踩着细高跟大步离去。

“呼……总算消停了。走吧走吧，<RGB><user></RGB>同学，再待下去你可就要被当成大猩猩围观咯~”

不等四周看呆的新生回过神，<RGB>响木天音</RGB>已经自来熟地一把拽住<RGB><user></RGB>的敞怀校服袖口，拉着她拐进了右侧安静的林荫校道。路边一名正发着游泳部传单的矮个子男生冷不丁对上<RGB><user></RGB>的金瞳与鲨鱼齿，手一哆嗦，半沓彩印传单哗啦散了一地，贴着樟树干滑到了灌木丛后头。
还真把自己当动物园猛兽防着啊。<RGB><user></RGB>翻了个白眼，迈开长腿跟上前面的金发学姐。

樟树浓荫滤掉了大道上的喧闹。走出几十米远，<RGB>响木天音</RGB>松开手，夸张地叹了口气，双手合十朝<RGB><user></RGB>露出苦笑。

“嘛嘛，真是抱歉啦，让你入学第一天就撞见这么倒胃口的事情~其实对刚才那帮家伙，我们学生会也很头疼呢。里面不少都是家里手眼通天*的大小姐，哪怕想取缔都下不去手。”

“看得出来，出门还自带捧花篮擦肩膀的跟班，排场够足的。”<RGB><user></RGB>把球棒换到左手，随口接了一句。

<RGB>响木天音</RGB>只能尴尬地笑笑，单手拉开随身的制服包，从一叠签批完毕的公文袋旁摸出一台银白色的轻薄平板。她捏着平板边缘在<RGB><user></RGB>胸前挂着的临时入学铭牌上轻轻一贴，机身侧面滴地闪过一星绿灯，随后便被她随手塞进了<RGB><user></RGB>掌心里。

“啊，对了，顺便送你一份入学见面礼吧~这是我母亲的公司『天蚀科技』所最新研发的次世代个人终端平板——『什亭之匣』。有了这孩子，全校绝大部分学生的档案与特性你都能随时调出来看。顺带还集成了不少妙妙小功能哦，不过具体怎么玩，就交给你自己慢慢探索啦。”

“你们这就没有那种家境比较平凡的人？”

“你觉得自己平凡？”被呛了一句后，<RGB><user></RGB>还是选择闭上了嘴。

玻璃屏幕亮起半秒，一个有着浅蓝短发的水手服小人剪影在角落里飞快眨了下眼，转瞬又隐回待机黑屏。
这玩意儿里头居然还养着电子宠物？<RGB><user></RGB>新奇地拿指腹蹭了蹭微凉的金属边框，跟在<RGB>响木天音</RGB>身侧一路闲聊着穿过树影，很快走到了第七教学楼前的分岔路口。

台阶下正有两名男新生弯着腰，怀里高高摞着四五个粉色化妆箱与软垫教材，大气不敢出地跟在几个空手谈笑的女生屁股后面往楼里挪。往前走出两步的<RGB>响木天音</RGB>瞥见这一幕，停下高跟乐福鞋，转过身回过头来。

“哦对了，<RGB><user></RGB>同学，其实我这边……还有一个小小的私人委托想拜托你呢。”

“嗯？学姐尽管说。”<RGB><user></RGB>停住步子，目光从那两个快被化妆箱压垮脊梁的男生背影上收回来。

“你应该也对这所学园里男生的现状感到很不爽吧？既然如此，我希望你能亲手教会他们——除了窝囊的『畏缩』和『妥协』之外，其实还存在着第三条道路。”

<RGB>响木天音</RGB>竖起一根食指抵在唇边，促狭地眨了眨眼。

“只要不闹出什么真正过分的大乱子，哪怕你想在学校里拉着他们扯旗子拉帮派……我们学生会，也会默契地保持『睁一只眼闭一只眼』的立场哦~？”

手里拎着新平板的<RGB><user></RGB>先是一愣，随即单手把“什亭之匣”往空中抛起半寸又稳稳接住，咧开嘴露出一整排白亮尖锐的鲨鱼齿。

“哦豁？那可真是——正合我意啊！”

<RGB>响木天音</RGB>弯起眉眼挥了挥手，转身步入通往中央权力之塔的主干道。八点整的早课预备铃声从教学楼顶层传开，不远处那个扛着一摞粉色化妆箱的瘦弱男生脚下一绊，最顶上的箱子打着旋儿直朝<RGB><user></RGB>脚边滑了过来。`;

const SECOND_USER_CHUUNI_STORY_PROMPT = `“来吧，抓住我的手，我把时间暂停了慢慢讲。”

还没等<user>从强制解体的冲击中回过神来，站在面前的<RGB>响木天音</RGB>便一把拉住了<user>的手腕。
紧接着，她抬起另一只手打了个响指。

一瞬间，整个世界一起被彻底抽干了色彩。
窗棂间洒落的阳光、空气里漂浮的微尘，乃至远处隐约传来的校园喧嚣，都在眨眼间凝固成了死寂的黑白相片——唯有被<RGB>响木天音</RGB>牢牢牵住手的<user>在这片静止的时空里正常呼吸与行动。

确认隔绝了外界的一切视线与声响后，天音竖起一根手指：

“首先，现在的这个社会中有一些魔族是很正常的——比如说，我们那位‘敬爱’的理事长<RGB>阿斯莫德</RGB>夫人，她本人就是魅魔女王哦？你不可能对着一个金字塔顶端本就混着魔族的现有政权，去全盘否定生活在身边的魔族，对吧？”

“所以这方面就稍微忍一忍吧。刚一进校门就闹出太出格的事情，无论是对你，还是对你准备找的那个人来说，可都不是什么好事呢~你只要乖乖听我的安排，在该配合我的地方好好配合我就行了。毕竟，我费尽心思把你弄进这所学园，可不是为了给自己找个到处惹祸的拖油瓶来坏事的。”

话音未落，她身侧的半空中忽然荡开了一圈小小的涟漪。
<RGB>响木天音</RGB>随手往里一探，摸出了一台银白色的轻薄平板——『什亭之匣』，顺手塞进了<user>怀里。

“之后有什么情况，我们就在这个上面单线联系吧。记住，先学会忍耐，至少在明面上先把你自己当成一个随处可见的普通学生。至于今天校门口那场闹剧嘛……我自然会出面帮你全部盖过去的，不过仅此一次，下不为例哦？”

交接完毕，<RGB>响木天音</RGB>轻巧地退后半步，重新抬起右手做好了打响指的准备。

“我再打一次响指后，周围的时间就会恢复流动了。至于出去之后什么该说、什么不该说……我想，我们的侦探小姐心里应该也有本谱吧？”`;

const secondUserStories = new Map<string, () => string | Promise<string>>([
  [
    'f_magic_girl',
    async () => {
      const { default: story } = await import(
        /* webpackChunkName: "shizuya-shittim" */ './shizuya-shittim-introduction.txt?raw'
      );
      return `${story.trimEnd()}\n\n${SECOND_USER_SHIZUYA_STORY_NOTE}`;
    },
  ],
  ['f_gyaru', () => SECOND_USER_GYARU_STORY_PROMPT],
  ['f_chuuni', () => SECOND_USER_CHUUNI_STORY_PROMPT],
]);

export function usesSecondUserStoryInput(identityId: string | null | undefined) {
  return secondUserStories.has(identityId ?? '');
}

type StoryInputChatMessage = {
  message_id: number;
  role: string;
  is_hidden?: boolean;
  message?: string;
  extra?: Record<string, unknown>;
};

export function isBattleLogStoryMessage(message: { extra?: Record<string, unknown> } | null | undefined) {
  return message?.extra?.bp_battle_log_request === true;
}

export function resolveSecondUserStoryGenerationMessage(messages: readonly StoryInputChatMessage[]) {
  const visibleMessages = messages.filter(message => message.is_hidden !== true);
  const latestMessage = visibleMessages.at(-1);
  if (
    latestMessage?.role === 'user' &&
    latestMessage.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID &&
    !isBattleLogStoryMessage(latestMessage)
  ) {
    return latestMessage;
  }

  const isEmptyFourthMessagePlaceholder =
    latestMessage?.role === 'assistant' &&
    latestMessage.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID + 1 &&
    typeof latestMessage.message === 'string' &&
    latestMessage.message.trim().length === 0;
  if (!isEmptyFourthMessagePlaceholder) {
    return null;
  }

  const sourceUserMessage = visibleMessages.at(-2);
  return sourceUserMessage?.role === 'user' &&
    sourceUserMessage.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID &&
    !isBattleLogStoryMessage(sourceUserMessage)
    ? sourceUserMessage
    : null;
}

export async function buildSecondUserStoryInput(
  message: string,
  userRoleName: string | null | undefined,
  identityId: string | null | undefined,
) {
  const readStory = secondUserStories.get(identityId ?? '');
  if (readStory === undefined) return null;
  const existing =
    /(<amami_opening_instruction\b[^>]*\bscene\s*=\s*["']shittim-introduction["'][^>]*>)([\s\S]*?)(<\/amami_opening_instruction\s*>)/i.exec(
      message,
    );
  if (existing) {
    let body = existing[2];
    if (identityId === 'f_magic_girl' && !stripRgbTags(body).includes(SECOND_USER_SHIZUYA_STORY_NOTE)) {
      body = `${body.trimEnd()}\n\n${SECOND_USER_SHIZUYA_STORY_NOTE}\n`;
    }
    body = wrapIdentityPresetRgbNames(body, identityId, userRoleName);
    if (body === existing[2]) return null;
    const replacement = `${existing[1]}${body}${existing[3]}`;
    return message.replace(existing[0], () => replacement);
  }
  const body = wrapIdentityPresetRgbNames(await readStory(), identityId, userRoleName);
  return `${message.trimEnd()}\n\n<amami_opening_instruction scene="shittim-introduction">\n${body}\n</amami_opening_instruction>`;
}
