import type { DialogueMapEntry, DialogueSegment, DialogueSource, DialogueSplitResult } from '../types/narrative';
import { resolveRegisteredCanonicalCharacterName } from './character-name-registry';
import { matchesUserIdentityName } from './user-identity';
import { calibrateDialogueMapEntriesForSource, isPortraitLabel, stripDialogueMapBlocks } from './dialogue-map';
import { maskTucaoBlocks, TUCAO_SPEAKER } from './tucao-cameo';
import { joinRgbSpans, parseRgbText, projectRgbSpans, stripRgbTags } from './rgb-names';

const SPEECH_VERB_PATTERN =
  /(?:打招呼道|招呼道|低声说|低声道|答道|回答道|解释道|提醒道|回应道|说道|问道|喊道|压低声音|笑道|轻笑说|微笑说|补了一句|骂道|吼道|叫道|冷声说|厉声说|轻声说|回答|解释|提醒|开口|回应|嘟囔|念叨|冷声|厉声|轻声|低语|喃喃|说|问|喊)(?=\s*(?:[：:，,“「『"]|[。！？!?；;]?\s*$))/;
const BARE_DAO_AFTER_SPEAKER_PATTERN =
  /^(?:\s*|[^。！？!?；;\n]{0,24}[，,]\s*)道(?=\s*(?:[：:，,“「『"]|[。！？!?；;]?\s*$))/;
const BARE_DAO_PRONOUN_PATTERN =
  /(?:^|[。！？!?；;，,\s])(?:她|他|TA|Ta|ta|对方|那人|这人|这个人|那个人)\s*道(?=\s*(?:[：:，,“「『"]|[。！？!?；;]?\s*$))/;
const LEADING_ATTRIBUTION_PATTERN =
  /(说|问|喊|道|答道|回答|回答道|解释|解释道|提醒|开口|回应|嘟囔|念叨|压低声音|笑道|轻笑说|微笑说|骂道|吼道|叫道|冷声|冷声说|厉声|厉声说|轻声|轻声说|低语|喃喃|轻笑|微笑|错愕|惊讶|恼火|睁大眼|抬头|抬起头|转头|转过头|转身|转过身|回头|看向|垂眸|停步|攥紧|松了口气|舒了口气)[：:，,。！？!?]*$/;
const ATTRIBUTION_BOUNDARY_PATTERN = /[。！？!?；;]\s*$/;
const SPEECH_VERB_TAIL_PATTERN =
  /(?:低声说|低声道|回答道|解释道|提醒道|压低声音|补了一句|轻笑说|微笑说|冷声说|厉声说|轻声说|答道|回答|解释|提醒|嘟囔|念叨|笑道|骂道|吼道|叫道|冷声|厉声|轻声|低语|喃喃|开口|回应|说|问|喊|道)$/;
const SPEECH_TAG_TAIL_PATTERN =
  /(?:[，,]\s*)?(?:(?:[\u4e00-\u9fa5A-Za-z]{1,8}地|低声|轻声|柔声|冷声|厉声|小声|大声|沉声|淡淡|缓缓|慢慢|认真|平静|温柔|急切|犹豫|一字一顿|压低声音)\s*)?(?:低声说|低声道|回答道|解释道|提醒道|补了一句|轻笑说|微笑说|冷声说|厉声说|轻声说|答道|回答|解释|提醒|嘟囔|念叨|笑道|骂道|吼道|叫道|低语|喃喃|开口|回应|说|问|喊|道)$/;
const INLINE_QUOTE_ATTRIBUTION_MAX_CHARS = 32;
const INLINE_QUOTE_ATTRIBUTION_PATTERN =
  /^(?:[，,]\s*)?(?:(?:她|他|TA|Ta|ta|对方|那人|这人|这个人|那个人|[\u4e00-\u9fa5A-Za-z]{1,12})\s*)?(?:(?:有些|略微|微微|轻轻|怯怯|小心翼翼|结结巴巴|吞吞吐吐|不好意思|低声|轻声|柔声|冷声|厉声|小声|大声|沉声|淡淡|缓缓|慢慢|认真|平静|温柔|急切|犹豫|迟疑|不安|皱眉|垂眸|低头|抬头|压低声音)(?:地)?\s*){0,3}(?:打招呼道|招呼道|低声说|低声道|轻声说|冷声说|厉声说|柔声说|小声说|沉声说|说道|问道|喊道|答道|回答道|解释道|提醒道|回应道|补了一句|又问|追问|继续问|开口|出声|发声|回答|解释|提醒|回应|嘟囔|念叨|低语|喃喃|笑道|说|问|喊|道)(?:[，,。！？!?；;]\s*)?$/;
const TRAILING_SPEECH_ATTRIBUTION_DISPLAY_PATTERN = INLINE_QUOTE_ATTRIBUTION_PATTERN;
const TRAILING_VOICE_NOTE_DISPLAY_PATTERN =
  /^(?:她|他|TA|Ta|ta|对方|那人|这人|这个人|那个人|[\u4e00-\u9fa5A-Za-z]{1,12})\s*的(?:声音|嗓音|声线|话音)[^。！？!?；;\n]{0,32}[，,。！？!?；;]?$/;
const TRAILING_VOICE_NOTE_TAIL_DISPLAY_PATTERN =
  /(?:^|[”」』"。！？!?；;，,\s])(?:她|他|TA|Ta|ta|对方|那人|这人|这个人|那个人|[\u4e00-\u9fa5A-Za-z]{1,12})\s*的(?:声音|嗓音|声线|话音)[^。！？!?；;\n]{0,32}[，,。！？!?；;]?\s*$/;
const DISPLAY_NOISE_SEGMENT_PATTERN = /^[*＊﹡·・•‧∙･\s]{1,4}$/;
const INLINE_QUOTE_ATTRIBUTION_ACTION_BLOCK_PATTERN =
  /(伸手|伸出|抓住|抓|攥住|攥|捏住|捏|拿起|拿着|拿|放下|放|推开|推|拉开|拉|扶|抱着|抱|拎|拖|扯|递|接过|举起|打开|关上|合上|收回|移开|转身|离开|走|跑|退|坐|站|靠|把|将|踢|踩|碰到|碰|摸|贴|蹭|压住|压)/;
const CROSS_PARAGRAPH_ATTRIBUTION_TAIL_PATTERN =
  /(?:这么|这样|如此)?(?:向[^。！？!?；;\n]{0,20})?(?:打招呼道|招呼道|低声说|低声道|回答道|解释道|提醒道|补了一句|轻笑说|微笑说|冷声说|厉声说|轻声说|说道|问道|喊道|答道|笑道|骂道|吼道|叫道|回答|解释|提醒|嘟囔|念叨|低语|喃喃|开口|回应|说|问|喊|道)[。！？!?]*$/;
const COLON_SPEECH_LABEL_PATTERN =
  /(?:低声说|低声道|回答道|解释道|提醒道|压低声音|补了一句|轻笑说|微笑说|冷声说|厉声说|轻声说|说道|问道|喊道|答道|回答|解释|提醒|嘟囔|念叨|笑道|骂道|吼道|叫道|冷声|厉声|轻声|低声|柔声|小声|大声|沉声|低语|喃喃|开口|回应|说|问|喊|道)$/;
const COLON_SPEAKER_TITLE_PATTERN =
  /^(?:老师|学姐|学长|会长|副会长|学生会会长|学生会副会长|同学|前辈|小姐|先生|主任|部长|队长|社长)$/;
const COLON_MENTAL_LABEL_PATTERN = /(?:心里|内心|心中|脑海|默念|心想|想道|想着)/;
const CONTEXTUAL_MENTION_BEFORE_PATTERN = /(?:是|为|叫做|名叫|名为|自称|正是|便是|就是)\s*$/;
const INTRODUCED_SPEAKER_BEFORE_PATTERN = /(?:那是|这是|她是|他是|正是|便是|就是)[^。！？!?；;\n]{0,24}[，,\s]*$/;
const CONTEXTUAL_MENTION_AFTER_PATTERN =
  /^\s*(?:，|,)?\s*(?:正|正在|仍然|仍旧|依旧|始终|一直|只是|低头|抬手|抬头|抬起头|转头|转过头|转身|回头|看向|垂眸|坐|站|靠|走|走来|走过来|走进|走进来|跑|停|拿|拿着|捧|捧着|抱|抱着|夹|夹着|翻|把|向|朝|对|在|坐在|站在|靠在|位于)/;
const FOCUS_MENTION_AFTER_PATTERN =
  /^\s*(?:，|,)?\s*(?:的[^。！？!?；;\n]{0,24})?(?:(?:已经|刚刚|刚|立刻|随即|猛地|突然|悄悄|几乎|快要)[^。！？!?；;\n]{0,12})?(?:正|正在|仍然|仍旧|依旧|始终|一直|只是|不知道|不知|什么时候|低头|抬手|抬脚|抬头|抬起头|转头|转过头|转身|转过身|回头|看向|看着|望向|望着|盯着|注视|凝视|垂眸|坐|站|靠|走|走来|走过来|走进|走进来|跑|停|拿|拿着|拿起|捧|捧着|抱|抱着|夹|夹着|翻|把|向|朝|对|在|坐在|站在|靠在|位于|端|端着|喝|喝了|写|写下|合上|停|停了|落|落回|移|移开|清点|核对|打勾|打着勾|触碰|碰到|碰|摸|伸向|伸出|抓住|攥住|捏住|抽出|脱|脱掉|放下|收回|迎着|对准|踩|踢|贴|贴着|贴开|摩擦|蹭|压|压住)/;
const FOCUS_MENTION_BEFORE_BLOCK_PATTERN = /(?:眼皮子底下|关于|提到|想到|说起|谈到|针对|对于|比|让|给)\s*$/;
const QUOTE_REFERENCE_BEFORE_PATTERN =
  /(?:刚才|刚刚|方才|前面|上一句|上句|原本|那句|这句|那句话|这句话|那话|这话|原话|台词|内容|字样|词条|选项|栏目|栏里|名单|事项|问题|关键词|几个字|所谓|名为|叫做|称为|重复了[^。！？!?；;\n]{0,12}的|复述了[^。！？!?；;\n]{0,12}的)\s*$/;
const QUOTE_REFERENCE_ACTION_BEFORE_PATTERN =
  /(?:准备|打算|试图|想要|开始|重复|复述|引用|提起|提到|念|念出|读|读出|写|写下|写出|填|填上|标注|打上|划掉|删掉|把|将)[^。！？!?；;\n]{0,32}$/;
const QUOTE_REFERENCE_AFTER_PATTERN =
  /^\s*(?:说出来|说出口|念出来|念出口|读出来|读出口|写下|写出来|填上|标上|记下|重复|复述|引用|当成|作为|这句话|那句话|这话|那话|几个字|这一句|那一句)/;
const VOICE_ATTRIBUTION_AFTER_SPEAKER_PATTERN =
  /^\s*的(?:声音|嗓音|声线|话音)[^。！？!?；;\n]{0,64}(?:传来|传出|响起|响了起来|响在|冒出来|飘来|落下|钻进)/;
const SPEECH_ATTRIBUTION_AFTER_SPEAKER_PATTERN =
  /^\s*[^。！？!?；;\n]{0,36}(?:低声|轻声|柔声|冷声|厉声|小声|大声|沉声|淡淡|缓缓|慢慢|不紧不慢|懒洋洋|平静|温柔|急切|犹豫)?(?:地)?(?:开口|出声|发声|说道|问道|喊道|答道|回答|解释|提醒|回应|说|问|喊|道)(?:[，,。！？!?；;]|$)/;
const INVERTED_ATTRIBUTION_BEFORE_SPEAKER_PATTERN =
  /(?:说话的|开口的|出声的|发声的|回答的|问话的|这(?:道|个)?声音|那(?:道|个)?声音|声音|嗓音|声线|话音|那是|这是|来源|来自)\s*(?:正是|就是|是|来自)?\s*$/;
const INVERTED_ATTRIBUTION_AFTER_SPEAKER_PATTERN = /^\s*(?:[，,。！？!?；;]|$|的(?:声音|嗓音|声线|话音))/;
const VOICE_ATTRIBUTION_PREFIX_BLOCK_PATTERN = /(?:不是|不像|并非|没有|没听见|听不见)\s*$/;
const SELF_NAMED_SPEAKER_PATTERN =
  /(?:我叫|名叫|叫做)([\u4e00-\u9fa5A-Za-z]{2,10})(?=[，,。！？!?、\s“”"'「」『』]|$)|自称([\u4e00-\u9fa5A-Za-z]{2,10}?)(?=的那位|这位|那位|同学|学姐|学长|老师|先生|小姐|女士|[，,。！？!?、\s“”"'「」『』]|$)/g;
const DIALOGUE_QUOTE_PUNCTUATION_PATTERN = /[，,。！？!?；;…—\u{2753}\u{2757}]|\.\.\./u;
const SOUND_EFFECT_QUOTE_WORDS = new Set([
  '啪嗒',
  '啪',
  '砰',
  '嘭',
  '咚',
  '咔',
  '咔嗒',
  '咔哒',
  '咔嚓',
  '哐',
  '哐当',
  '铛',
  '叮',
  '滴答',
  '扑通',
  '噗通',
  '哗啦',
  '沙沙',
  '窸窣',
  '咻',
  '嗖',
]);
const SHORT_NARRATION_MAX_CHARS = 56;
const DISPLAY_NARRATION_MERGE_MAX_CHARS = 96;
const DISPLAY_NARRATION_GROUP_MAX_CHARS = 220;
const DISPLAY_NARRATION_GROUP_MAX_SEGMENTS = 4;
const NARRATIVE_SPEAKER_LABEL_PATTERN =
  /旁白|叙述|系统|提示|说明|补充|备注|注释|小字|文字|标题|规则|选项|状态|环境|地点|时间|画面|镜头|场景|内心|心理|独白|心声|声音|广播|公告|通知|字幕|旁注|前情|总结|信息|面板|日志|内容|下一行|下面|上面|本段/;
const NON_PERSON_SPEAKER_LABEL_PATTERN =
  /^(?:[一二三四五六七八九十0-9]+楼|[一二三四五六七八九十0-9]+层|(?:这|那)(?:个|种|些|套|件|份|张|条|段|句|本)?[\u4e00-\u9fa5]{0,6}|.*(?:制服|校服|裙摆|锁骨|空气|气氛|阳光|地板|窗外|门口|角落|地方|过场|记录|记录表|文件|资料|纸张|走廊|楼道|楼梯|教室|办公室|宿舍|餐厅|食堂|商业街|训练场|图书馆|宫殿|海滩|学生会|协会|联盟))$/;
const UNSAFE_SPEAKER_LABEL_PATTERN =
  /^(?:没有人|没人|无人|没有谁|没有对手|没有值得|没有任何|谁|什么|怎么|这里|那里|这种|那种|这个|那个)|(?:谁敢|没有人|没人|无人|没有任何|没有值得|没有对手|多说一句|特别关注)/;
const LOCATION_LIKE_SPEAKER_LABEL_PATTERN =
  /(?:位置|座位|窗边|门边|门口|角落|中央|中间|前排|后排|左侧|右侧|旁边|附近|尽头|入口|出口|桌旁|桌边|椅子|沙发|讲台|设备柜|教室|走廊|楼道|楼梯|办公室|宿舍|餐厅|食堂|商业街|训练场|图书馆|宫殿|海滩|学生会|协会|联盟)/;
const LOCATED_KNOWN_SPEAKER_PREFIX_PATTERN =
  /(?:^|[。！？!?；;，,、—-]\s*)[^。！？!?；;\n]{0,32}(?:位置|座位|窗边|门边|门口|角落|中央|中间|前排|后排|左侧|右侧|旁边|附近|尽头|入口|出口|桌旁|桌边|椅子|沙发|讲台|设备柜)[^。！？!?；;\n]{0,12}(?:坐着|站着|靠着|待着|蹲着|躺着|趴着|坐在|站在|靠在|有|是)\s*$/;
const PRONOUN_ACTION_LABEL_PATTERN =
  /^(?:她|他|它|TA|Ta|ta|我|你).*(?:心里|内心|心中|脑海|默念|心想|想道|想着|低声|轻声|柔声|冷声|厉声|开口|回应|说|问|喊|道|念叨|嘟囔|低语|喃喃|抬头|抬起头|低头|转头|转过头|回头|看向|垂眸|没有抬头|刚才|刚刚|重复|复述|准备|打算|那句|这句|那话|这话|的)$/;
const PRONOUN_CLAUSE_FRAGMENT_LABEL_PATTERN =
  /^(?:她|他|它|TA|Ta|ta|我|你)(?:并?没(?:有)?|没有|未曾|不(?:再|会|能)?|无法|无|已经|仍然|仍旧|依旧|只是|正在|正|终于|缓缓|慢慢|从|向|朝|对|把|被|在).*$/;
const CONTEXTUAL_ACTION_LABEL_PATTERN =
  /^(?:她|他|TA|Ta|ta|这个女人|那个女人|这女人|那女人|这个男人|那个男人|这男人|那男人|这个人|那个人|对方|女人|男人|少女|少年|女生|男生|女学生|男学生).*(?:心里|内心|心中|脑海|默念|心想|想道|想着|低声|轻声|柔声|冷声|厉声|开口|回应|说|问|喊|道|念叨|嘟囔|低语|喃喃|抬手|抬头|抬起头|低头|转头|转过头|回头|看向|垂眸|没有抬头)$/;
const CONTEXTUAL_ACTION_PARAGRAPH_PATTERN =
  /(?:^|[。！？!?；;，,、—-]\s*)(?:她|他|TA|Ta|ta|这个女人|那个女人|这女人|那女人|这个男人|那个男人|这男人|那男人|这个人|那个人|对方|女人|男人|少女|少年|女生|男生|女学生|男学生)[^。！？!?；;\n]{0,56}(?:心里|内心|心中|脑海|默念|心想|想道|想着|低声|轻声|柔声|冷声|厉声|开口|回应|说|问|喊|道|念叨|嘟囔|低语|喃喃|抬手|抬头|抬起头|低头|转头|转过头|回头|看向|垂眸|没有抬头)/;
const CONTEXTUAL_ATTRIBUTION_PATTERN =
  /(?:^|[。！？!?；;，,]\s*)(?:她(?:的声音)?|他(?:的声音)?|TA|Ta|ta|这个女人|那个女人|这女人|那女人|这个男人|那个男人|这男人|那男人|这个人|那个人|对方|女人|男人|少女|少年|女生|男生|女学生|男学生)[^。！？!?；;\n]{0,48}(?:低声说|低声道|回答道|解释道|提醒道|压低声音|补了一句|轻笑说|微笑说|冷声说|厉声说|轻声说|答道|回答|解释|提醒|嘟囔|念叨|笑道|骂道|吼道|叫道|低语|喃喃|开口|回应|打招呼|招呼|说|问|喊|道|抬头|抬起头|低头|转头|转过头|回头|看向|垂眸|没有抬头)[：:，,。！？!?]*$/;
const CONTEXTUAL_REPEAT_ATTRIBUTION_PATTERN =
  /(?:^|[。！？!?；;，,]\s*)(?:她|他|TA|Ta|ta|这个女人|那个女人|这女人|那女人|这个男人|那个男人|这男人|那男人|这个人|那个人|对方|女人|男人|少女|少年|女生|男生|女学生|男学生)[^。！？!?；;\n]{0,40}(?:重复|复述|又问|再问|追问|继续问|补问|问了一遍|说了一遍|重新问|重新说)/;
const SPEAKER_LOOKUP_SEPARATOR_PATTERN = /[{}·・•‧∙･．.\s]/g;
const GENERIC_USER_ALIAS_PATTERN = /^(?:\{\{user\}\}|我|你)$/;
const ANONYMOUS_NPC_SPEAKER_LABEL = '路人';
const SPEAKER_LABEL_MAX_LENGTH = 8;
const SPEAKER_CARRY_MAX_PARAGRAPHS = 4;
const MISSING_MAP_SPEAKER_CARRY_MAX_PARAGRAPHS = 2;
const QUOTE_ATTRIBUTION_LOOKAHEAD_PARAGRAPHS = 3;
const EVIDENCE_ACCEPT_SCORE = 65;
const EVIDENCE_TIE_MARGIN = 6;
const EVIDENCE_EXPLICIT_ATTRIBUTION_SCORE = 140;
const EVIDENCE_LOOKAHEAD_ATTRIBUTION_SCORE = 130;
const EVIDENCE_LOOKAHEAD_FOCUS_SCORE = 118;
const EVIDENCE_LOCAL_SPEECH_VERB_SCORE = 100;
const EVIDENCE_CONTEXTUAL_ATTRIBUTION_SCORE = 86;
const EVIDENCE_CURRENT_FOCUS_SCORE = 80;
const EVIDENCE_RECENT_FOCUS_SCORE = 72;
const EVIDENCE_PREVIOUS_ACTOR_ADDRESS_SCORE = 122;
const EVIDENCE_PREVIOUS_DIALOGUE_SCORE = 35;
const EVIDENCE_SELF_NAMED_SCORE = 45;
const EVIDENCE_INITIAL_RESOLUTION_SCORE = 20;
const ADDRESS_SUFFIXES = ['同学', '老师', '学姐', '学妹', '学长', '前辈', '小姐', '先生', '女士', '夫人'];
const ADDRESS_ONLY_QUOTE_WORDS = new Set([
  '同学',
  '老师',
  '学姐',
  '学妹',
  '学长',
  '前辈',
  '小姐',
  '先生',
  '女士',
  '夫人',
]);
const QUOTE_PAIRS = [
  ['“', '”'],
  ['「', '」'],
  ['『', '』'],
  ['"', '"'],
] as const;
const COLON_LINE_PATTERN = /^([^：:]{1,18})[：:]\s*(.+)$/;
const ATTRIBUTION_ACTION_TAIL_PATTERN = LEADING_ATTRIBUTION_PATTERN;
const LEADING_ACTION_AFTER_SPEAKER_PATTERN =
  /^(?:自始至终|始终|一直|仍然|仍旧|依旧|还是|只是|正|正在|终于|缓缓|慢慢|并没有|没有|未曾|从|向|朝|对|把|被|在|低头|抬手|抬脚|抬头|抬起头|转头|转过头|转身|转过身|回头|看向|看着|望向|望着|盯着|注视|凝视|垂眸|走|走来|走过来|走进|走进来|跑|站|坐|靠|停|凑|退|伸|收|拿|拿着|拿起|捧|捧着|放|放下|推|拉|扶|抱|抱着|夹|夹着|拍|点|摇|眨|睁|眯|皱|抿|咬|捂|笑|轻笑|微笑|苦笑|愣|怔|叹|合上|脱|脱掉|迎着|对准|踩|踢|贴|摩擦|蹭|压|压住|开口|回应|说|问|喊|道)/;
const LEADING_ACTION_SUBJECT_PATTERN =
  /^([\u4e00-\u9fa5A-Za-z]{2,10})(?=(?:自始至终|始终|一直|仍然|仍旧|依旧|还是|只是|正|正在|终于|缓缓|慢慢|并没有|没有|未曾|从|向|朝|对|把|被|在|低头|抬手|抬脚|抬头|抬起头|转头|转过头|转身|转过身|回头|看向|看着|望向|望着|盯着|注视|凝视|垂眸|走|走来|走过来|走进|走进来|跑|站|坐|靠|停|凑|退|伸|收|拿|拿着|拿起|捧|捧着|放|放下|推|拉|扶|抱|抱着|夹|夹着|拍|点|摇|眨|睁|眯|皱|抿|咬|捂|笑|轻笑|微笑|苦笑|愣|怔|叹|合上|脱|脱掉|迎着|对准|踩|踢|贴|摩擦|蹭|压|压住|开口|回应|说|问|喊|道))/;
const EMBEDDED_ACTION_PREFIX_BOUNDARY_PATTERN = /[。！？!?；;，,]\s*$/;
const GENERIC_ACTION_SUBJECT_PATTERN =
  /^(?:这|那|这个|那个|这种|那种|这些|那些|有人|众人|大家|所有人|声音|笑声|话语|目光|空气|气氛|文件|资料|纸张|书页|门|窗|光线|脚步|教室|走廊|楼道|楼梯|制服|校服)$/;
const ANONYMOUS_PERSON_SUBJECT_PATTERN =
  /^(?:(?:(?:这|那)(?:个|名)?|一(?:个|名))[\u4e00-\u9fa5A-Za-z]{0,12})?(?:男生|女生|男人|女人|男孩|女孩|少年|少女|学生|学员|老师|教师|店员|服务员|工作人员|路人|保安|守卫|司机|主持人|观众|同学)/;

type QuoteMatch = {
  start: number;
  end: number;
  text: string;
};

type ParagraphEvidence = { attributionSpeaker: string | null; actorSpeaker: string | null };
type SpeakerEvidence = { speaker: string; score: number };
type IndexedEntry = { entry: DialogueMapEntry; entryIndex: number; anchor: string };
type ParserSource = DialogueSource & {
  names: ReturnType<typeof createSpeakerCandidates>;
  resolvedNames: Map<string, string | null>;
  lookups: Map<string, ReturnType<typeof createLookupTextMap>>;
  quotes: Map<string, QuoteMatch[]>;
  speechQuotes: Map<string, QuoteMatch[]>;
  segmentQuotes: WeakMap<DialogueSegment, { matches: QuoteMatch[]; index: number }>;
  entriesByParagraph: Map<number, IndexedEntry[]>;
  chatSpeakers: Map<number, Set<string>>;
};

const closingQuote = new Uint16Array(65536);
for (const [open, close] of QUOTE_PAIRS) closingQuote[open.charCodeAt(0)] = close.charCodeAt(0);

function updateHash(hash: number, code: number) {
  return ((hash << 5) + hash) ^ code;
}

function hashContent(input: string) {
  let hash = 5381;
  for (let index = 0; index < input.length; index++) hash = updateHash(hash, input.charCodeAt(index));
  return hash;
}

function normalizeText(content: string) {
  const normalizedContent = content
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .trim();
  const withoutHiddenBlocks = stripDialogueMapBlocks(normalizedContent)
    .replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, '')
    .replace(/<option>[\s\S]*?<\/option>/gi, '')
    .replace(/<w2p\b[^>]*>[\s\S]*?<\/w2p>/gi, '')
    .replace(/<sum>[\s\S]*?<\/sum>/gi, '');
  const contentMatches = Array.from(withoutHiddenBlocks.matchAll(/<content>([\s\S]*?)<\/content>/gi));
  const maintextMatches = Array.from(withoutHiddenBlocks.matchAll(/<maintext>([\s\S]*?)<\/maintext>/gi));
  const visibleMatches = contentMatches.length > 0 ? contentMatches : maintextMatches;
  const visibleContent = visibleMatches.length > 0 ? visibleMatches[visibleMatches.length - 1][1] : withoutHiddenBlocks;

  return visibleContent
    .replace(/<\/?(?:content|maintext)>/gi, '')
    .replace(/^\s*<[^>\n]+>\s*$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function withEmotion(
  segment: Omit<DialogueSegment, 'mood' | 'moodConfidence'>,
  mood?: DialogueMapEntry['mood'],
): DialogueSegment {
  if (segment.presentation !== 'cameo') {
    segment.focusSpeaker ??= null;
    segment.speakerSource ??= 'fallback';
    segment.mapAnchor ??= null;
    segment.mapKind ??= null;
  }
  return Object.assign(segment, { mood: mood ?? 'neutral', moodConfidence: mood ? 1 : 0 });
}

function splitNarrationParagraph(paragraph: string, paragraphIndex: number, idPrefix = 'narration') {
  const sentences = paragraph
    .split(/(?<=[。！？!?；;…])/)
    .map(sentence => sentence.trim())
    .filter(sentence => sentence.length > 0);

  if (sentences.length === 0) {
    return [
      withEmotion({
        id: `segment-${paragraphIndex}-${idPrefix}-0`,
        kind: 'narration',
        side: 'center',
        speaker: null,
        text: paragraph,
        sourceIndex: paragraphIndex,
      }),
    ];
  }

  return sentences.map((sentence, sentenceIndex) =>
    withEmotion({
      id: `segment-${paragraphIndex}-${idPrefix}-${sentenceIndex}`,
      kind: 'narration',
      side: 'center',
      speaker: null,
      text: sentence,
      sourceIndex: paragraphIndex,
    }),
  );
}

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    if (value === null || value === undefined) {
      continue;
    }

    const normalizedValue = value.trim();
    if (normalizedValue.length === 0 || seen.has(normalizedValue)) {
      continue;
    }

    seen.add(normalizedValue);
    result.push(normalizedValue);
  }

  return result;
}

function normalizeSpeakerLookupText(value: string) {
  return value.replace(SPEAKER_LOOKUP_SEPARATOR_PATTERN, '').trim();
}

function isGenericUserAlias(alias: string) {
  return GENERIC_USER_ALIAS_PATTERN.test(alias.trim());
}

function getSourcePrimaryUserIdentityName(source: DialogueSource) {
  const primaryName = source.primaryUserName?.trim() ?? '';
  if (primaryName.length === 0 || isGenericUserAlias(primaryName)) {
    return null;
  }

  return primaryName;
}

function isSameSpeakerName(left: string, right: string) {
  const normalizedLeft = normalizeSpeakerLookupText(left);
  const normalizedRight = normalizeSpeakerLookupText(right);
  if (normalizedLeft.length === 0 || normalizedRight.length === 0) {
    return false;
  }

  return (
    normalizedLeft === normalizedRight ||
    (normalizedLeft.length >= 2 &&
      normalizedRight.length >= 2 &&
      (normalizedLeft.includes(normalizedRight) || normalizedRight.includes(normalizedLeft)))
  );
}

function resolveUserIdentitySpeaker(label: string, source: DialogueSource) {
  const primaryName = getSourcePrimaryUserIdentityName(source);
  if (label.trim() === '{{user}}') {
    return primaryName ?? '{{user}}';
  }

  if (primaryName !== null && matchesUserIdentityName(label, primaryName)) {
    return primaryName;
  }

  return null;
}

function isSourceUserSpeaker(speaker: string, source: DialogueSource) {
  return resolveUserIdentitySpeaker(speaker, source) !== null;
}

function createLookupTextMap(text: string) {
  const normalized = normalizeSpeakerLookupText(text);
  if (normalized === text) return { normalized, indexes: null };
  const indexes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (!/[{}·・•‧∙･．.\s]/.test(text[i])) indexes.push(i);
  }
  return { normalized, indexes };
}

function findSpeakerRange(text: string, speaker: string, source: ParserSource, last = false) {
  const direct = last ? text.lastIndexOf(speaker) : text.indexOf(speaker);
  if (direct >= 0) return { index: direct, end: direct + speaker.length };
  const name = source.names.normalized.get(speaker) ?? normalizeSpeakerLookupText(speaker);
  if (name.length < 2) return null;
  let lookup = source.lookups.get(text);
  if (!lookup) {
    lookup = createLookupTextMap(text);
    source.lookups.set(text, lookup);
  }
  if (!lookup.indexes && name === speaker) return null;
  const at = last ? lookup.normalized.lastIndexOf(name) : lookup.normalized.indexOf(name);
  if (at < 0) return null;
  return {
    index: lookup.indexes?.[at] ?? at,
    end: (lookup.indexes?.[at + name.length - 1] ?? at + name.length - 1) + 1,
  };
}

function findSpeakerRangeAtStart(text: string, speaker: string, source: ParserSource) {
  const range = findSpeakerRange(text, speaker, source);
  return range !== null && text.slice(0, range.index).trim().length === 0 ? range : null;
}

function createSpeakerCandidates(source: DialogueSource) {
  const known = new Set(source.knownCharacters.filter(isPlausibleSpeakerLabel));
  const primary = getSourcePrimaryUserIdentityName(source);
  const all = uniqueNonEmpty([...known, primary]);
  const normalized = new Map(all.map(name => [name, normalizeSpeakerLookupText(name)]));
  all.sort((a, b) => normalized.get(b)!.length - normalized.get(a)!.length);
  return {
    all,
    known,
    normalized,
    plausible: all.filter(isPlausibleSpeakerLabel),
    npc: all.filter(name => primary === null || !matchesUserIdentityName(name, primary)),
    colonAliases: new Set([...normalized.values(), ...source.userAliases.map(normalizeSpeakerLookupText)]),
  };
}

function findKnownSpeaker(label: string, source: ParserSource) {
  const key = label.trim();
  const cached = source.resolvedNames.get(key);
  if (cached !== undefined) return cached;
  let speaker = resolveUserIdentitySpeaker(key, source);
  if (speaker === null && (source.userAliases.includes(key) || isPlausibleSpeakerLabel(key))) {
    speaker = source.names.npc.find(name => isSameSpeakerName(name, key)) ?? null;
  }
  source.resolvedNames.set(key, speaker);
  return speaker;
}

function hasSpeechVerbEvidence(text: string, source: ParserSource) {
  if (SPEECH_VERB_PATTERN.test(text)) {
    return true;
  }

  if (BARE_DAO_PRONOUN_PATTERN.test(text)) {
    return true;
  }

  return source.names.all.some(speaker => {
    const range = findSpeakerRange(text, speaker, source, true);
    return range !== null && BARE_DAO_AFTER_SPEAKER_PATTERN.test(text.slice(range.end));
  });
}

function hasSpeechContentAfter(text: string, offset: number) {
  return /^[：:，,]\s*[^，,。！？!?；;：:\s]/.test(text.slice(offset));
}

function hasUnquotedSpeechContent(text: string, source: ParserSource) {
  const speechVerbMatch = SPEECH_VERB_PATTERN.exec(text);
  if (
    speechVerbMatch !== null &&
    hasSpeechContentAfter(text, (speechVerbMatch.index ?? 0) + speechVerbMatch[0].length)
  ) {
    return true;
  }

  const pronounMatch = BARE_DAO_PRONOUN_PATTERN.exec(text);
  if (pronounMatch !== null && hasSpeechContentAfter(text, (pronounMatch.index ?? 0) + pronounMatch[0].length)) {
    return true;
  }

  return source.names.all.some(speaker => {
    const range = findSpeakerRange(text, speaker, source, true);
    if (range === null) {
      return false;
    }

    const afterSpeaker = text.slice(range.end);
    const bareDaoMatch = BARE_DAO_AFTER_SPEAKER_PATTERN.exec(afterSpeaker);
    return bareDaoMatch !== null && hasSpeechContentAfter(afterSpeaker, bareDaoMatch[0].length);
  });
}

function isStableContextSpeaker(speaker: string, source: ParserSource) {
  return findKnownSpeaker(speaker, source) !== null;
}

function findSelfNamedSpeaker(text: string, source: ParserSource) {
  SELF_NAMED_SPEAKER_PATTERN.lastIndex = 0;

  for (const match of text.matchAll(SELF_NAMED_SPEAKER_PATTERN)) {
    const speaker = findKnownSpeaker(match[1] ?? match[2] ?? '', source);
    if (speaker !== null) {
      return speaker;
    }
  }

  return null;
}

function hasDialoguePunctuation(text: string) {
  return DIALOGUE_QUOTE_PUNCTUATION_PATTERN.test(text);
}

function normalizeQuotedSoundEffect(text: string) {
  return text
    .trim()
    .replace(/^[“「『"]+/, '')
    .replace(/[”」』"]+$/, '')
    .replace(/[，,。！？!?；;…—\-\s]/g, '')
    .trim();
}

function isSoundEffectQuote(text: string) {
  const normalizedText = normalizeQuotedSoundEffect(text);
  return normalizedText.length > 0 && SOUND_EFFECT_QUOTE_WORDS.has(normalizedText);
}

function getCompactTextLength(text: string) {
  return text.replace(/\s+/g, '').length;
}

function hasDialogueMapEntries(source: ParserSource) {
  return (source.dialogueMap?.length ?? 0) > 0;
}

function shouldUseConservativeSpeakerInference(source: ParserSource) {
  return source.speakerInferenceMode === 'conservative';
}

function hasDialogueLikeQuote(text: string, source: ParserSource) {
  return findQuoteMatches(text, source).some(
    match =>
      hasDialoguePunctuation(match.text) && !isSoundEffectQuote(match.text) && !isQuoteReferenceMatch(text, match),
  );
}

function isMergeableShortNarration(segment: DialogueSegment, source: ParserSource) {
  return (
    segment.kind === 'narration' &&
    segment.speaker === null &&
    (segment.mapKind ?? null) !== 'speech' &&
    getCompactTextLength(segment.text) <= DISPLAY_NARRATION_MERGE_MAX_CHARS &&
    !hasDialogueLikeQuote(segment.text, source) &&
    !isDirectSpeechMapSegment(segment)
  );
}

function isNonPersonSpeakerLabel(label: string) {
  const normalizedLabel = label.trim();
  return (
    NARRATIVE_SPEAKER_LABEL_PATTERN.test(normalizedLabel) ||
    UNSAFE_SPEAKER_LABEL_PATTERN.test(normalizedLabel) ||
    NON_PERSON_SPEAKER_LABEL_PATTERN.test(normalizedLabel) ||
    GENERIC_ACTION_SUBJECT_PATTERN.test(normalizedLabel) ||
    LOCATION_LIKE_SPEAKER_LABEL_PATTERN.test(normalizedLabel)
  );
}

function isPlausibleSpeakerLabel(label: string) {
  const normalizedLabel = label.trim();
  if (normalizedLabel.length === 0 || normalizedLabel.length > SPEAKER_LABEL_MAX_LENGTH) {
    return false;
  }

  if (isNonPersonSpeakerLabel(normalizedLabel)) {
    return false;
  }

  if (
    PRONOUN_ACTION_LABEL_PATTERN.test(normalizedLabel) ||
    PRONOUN_CLAUSE_FRAGMENT_LABEL_PATTERN.test(normalizedLabel)
  ) {
    return false;
  }

  return !/[，,。！？!?；;、]/.test(normalizedLabel);
}

function findSpeakerInText(text: string, source: ParserSource) {
  const matches = source.names.all
    .map(speaker => ({ speaker, range: findSpeakerRange(text, speaker, source) }))
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .sort((left, right) => left.range.index - right.range.index || right.speaker.length - left.speaker.length);
  return matches[0]?.speaker ?? null;
}

function scoreSpeakerCandidate(speaker: string, contextBefore: string, contextAfter: string, source: ParserSource) {
  let score = Number.NEGATIVE_INFINITY;
  const beforeRange = findSpeakerRange(contextBefore, speaker, source, true);

  if (beforeRange !== null) {
    const distance = contextBefore.length - beforeRange.end;
    const afterName = contextBefore.slice(beforeRange.end);
    score = Math.max(
      score,
      240 -
        distance * 4 +
        (SPEECH_VERB_PATTERN.test(afterName) || BARE_DAO_AFTER_SPEAKER_PATTERN.test(afterName) ? 120 : 0),
    );
  }

  const afterRange = findSpeakerRange(contextAfter, speaker, source);
  if (afterRange !== null) {
    const afterName = contextAfter.slice(afterRange.end, afterRange.end + 16);
    score = Math.max(
      score,
      220 -
        afterRange.index * 4 +
        (SPEECH_VERB_PATTERN.test(afterName) || BARE_DAO_AFTER_SPEAKER_PATTERN.test(afterName) ? 120 : 0),
    );
  }

  return score;
}

function inferSpeaker(contextBefore: string, contextAfter: string, source: ParserSource) {
  const scoredCandidates = source.names.all
    .map(speaker => ({ speaker, score: scoreSpeakerCandidate(speaker, contextBefore, contextAfter, source) }))
    .filter(candidate => Number.isFinite(candidate.score))
    .sort((left, right) => right.score - left.score || right.speaker.length - left.speaker.length);
  const bestCandidate = scoredCandidates[0];
  if (bestCandidate !== undefined) {
    return bestCandidate.speaker;
  }

  const windowText = `${contextBefore}${contextAfter}`;
  const fallbackMatch = windowText.match(/([\u4e00-\u9fa5A-Za-z{}]{1,10})(?=.{0,6}(?:说|问|喊|答|提醒|开口))/);
  return fallbackMatch !== null ? findKnownSpeaker(fallbackMatch[1], source) : null;
}

function inferLeadingAttribution(leadingText: string, source: ParserSource) {
  const trimmedText = leadingText.trim();
  if (trimmedText.length === 0 || !LEADING_ATTRIBUTION_PATTERN.test(trimmedText)) {
    return null;
  }

  const speakerCandidates = source.names.all;
  const speakerMatches = speakerCandidates
    .map(speaker => ({ speaker, range: findSpeakerRange(trimmedText, speaker, source) }))
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .sort((left, right) => left.range.index - right.range.index || right.speaker.length - left.speaker.length);
  const firstMatch = speakerMatches[0];

  if (firstMatch === undefined) {
    return null;
  }

  const prefix = trimmedText.slice(0, firstMatch.range.index).trim();
  if (prefix.length > 0 && !ATTRIBUTION_BOUNDARY_PATTERN.test(prefix)) {
    return null;
  }

  return {
    prefix,
    speaker: firstMatch.speaker,
    text: trimmedText.slice(firstMatch.range.index).trim(),
  };
}

function extractLeadingActionText(attributionText: string, speaker: string) {
  const normalizedText = attributionText.replace(/[：:，,。！？!?]*$/, '').trim();
  const actionText = normalizedText.replace(SPEECH_TAG_TAIL_PATTERN, '').replace(SPEECH_VERB_TAIL_PATTERN, '').trim();

  if (actionText.length === 0 || actionText === speaker) {
    return null;
  }

  return actionText;
}

function inferTrailingAttribution(trailingText: string, source: ParserSource) {
  const trimmedText = trailingText.trimStart();
  const leadingWhitespaceLength = trailingText.length - trimmedText.length;
  const match = trimmedText.match(/^([^“”「」『』"\n]{1,36}[。！？!?，,；;]?)/);
  const candidate = match?.[1]?.trim() ?? '';

  if (candidate.length === 0 || !ATTRIBUTION_ACTION_TAIL_PATTERN.test(candidate)) {
    return null;
  }

  const speaker = findSpeakerInText(candidate, source);
  if (speaker === null) {
    return null;
  }

  return {
    consumedLength: leadingWhitespaceLength + (match?.[1]?.length ?? 0),
    speaker,
    text: candidate,
  };
}

function isSafeInlineQuoteAttribution(text: string) {
  const trimmedText = text.trim();
  if (
    trimmedText.length === 0 ||
    trimmedText.includes('\n') ||
    /[“”「」『』"]/.test(trimmedText) ||
    getCompactTextLength(trimmedText) > INLINE_QUOTE_ATTRIBUTION_MAX_CHARS
  ) {
    return false;
  }

  return (
    INLINE_QUOTE_ATTRIBUTION_PATTERN.test(trimmedText) &&
    !INLINE_QUOTE_ATTRIBUTION_ACTION_BLOCK_PATTERN.test(trimmedText)
  );
}

function getQuoteTextParts(text: string) {
  const trimmedText = text.trim();
  for (const [openQuote, closeQuote] of QUOTE_PAIRS) {
    if (
      trimmedText.startsWith(openQuote) &&
      trimmedText.endsWith(closeQuote) &&
      trimmedText.length > openQuote.length + closeQuote.length
    ) {
      return {
        openQuote,
        closeQuote,
        innerText: trimmedText.slice(openQuote.length, trimmedText.length - closeQuote.length),
      };
    }
  }

  return null;
}

function mergeQuoteTexts(leftText: string, rightText: string) {
  const leftParts = getQuoteTextParts(leftText);
  const rightParts = getQuoteTextParts(rightText);
  if (
    leftParts === null ||
    rightParts === null ||
    leftParts.openQuote !== rightParts.openQuote ||
    leftParts.closeQuote !== rightParts.closeQuote
  ) {
    return null;
  }

  return `${leftParts.openQuote}${leftParts.innerText}${rightParts.innerText}${leftParts.closeQuote}`;
}

type QuoteSpeechMapMatch = {
  speaker: string | null;
  focus: string | null;
};

function findSpeechMapMatchForQuote(paragraphIndex: number, quoteText: string, source: ParserSource) {
  if (!hasDialogueMapEntries(source)) return undefined;
  const paragraph = getSourceParagraphNumber(paragraphIndex);
  const normalizedQuote = normalizeMapAnchorText(quoteText);
  if (!normalizedQuote) return undefined;
  let bestMatch: IndexedEntry | undefined;
  // 有段号的锚优先，无段号的旧条目仅参与引号配对。
  for (const number of [paragraph, 0]) {
    for (const candidate of source.entriesByParagraph.get(number) ?? []) {
      if (candidate.entry.kind !== 'speech' || !candidate.anchor || !normalizedQuote.includes(candidate.anchor))
        continue;
      if (
        !bestMatch ||
        candidate.anchor.length > bestMatch.anchor.length ||
        (candidate.anchor.length === bestMatch.anchor.length && candidate.entry.i < bestMatch.entry.i)
      ) {
        bestMatch = candidate;
      }
    }
    if (bestMatch) break;
  }
  if (!bestMatch) return undefined;

  const focus = resolveMapKnownSpeaker(bestMatch.entry.focus, source);
  const speaker = resolveMapDisplaySpeaker(bestMatch.entry.speaker, source);
  return {
    speaker: resolveAnonymousMapSpeechSpeaker(bestMatch.entry, speaker, focus),
    focus,
  } satisfies QuoteSpeechMapMatch;
}

function getQuoteMapIdentity(match: QuoteSpeechMapMatch | undefined) {
  return match?.speaker ?? match?.focus ?? null;
}

function hasQuoteMapSpeakerConflict(left: QuoteSpeechMapMatch | undefined, right: QuoteSpeechMapMatch | undefined) {
  if (left === undefined || right === undefined) {
    return false;
  }

  const leftIdentity = getQuoteMapIdentity(left);
  const rightIdentity = getQuoteMapIdentity(right);
  if (leftIdentity === null || rightIdentity === null) {
    return leftIdentity !== rightIdentity;
  }

  return !isSameSpeakerName(leftIdentity, rightIdentity);
}

function hasQuoteSpeakerConflict(leftSpeaker: string | null, rightSpeaker: string | null) {
  return leftSpeaker !== null && rightSpeaker !== null && !isSameSpeakerName(leftSpeaker, rightSpeaker);
}

function hasMergeableInlineQuotePair(paragraph: string, quoteMatches: QuoteMatch[]) {
  return quoteMatches.some((match, index) => {
    const nextMatch = quoteMatches[index + 1];
    return (
      nextMatch !== undefined &&
      isSafeInlineQuoteAttribution(paragraph.slice(match.end, nextMatch.start)) &&
      mergeQuoteTexts(match.text, nextMatch.text) !== null
    );
  });
}

function tryMergeInlineAttributedQuote(
  paragraph: string,
  paragraphIndex: number,
  source: ParserSource,
  quoteMatches: QuoteMatch[],
  quoteIndex: number,
  nextParagraphs: string[],
  previousSpeaker: string | null,
  conservativeSpeakerInference: boolean,
) {
  const match = quoteMatches[quoteIndex];
  const nextMatch = quoteMatches[quoteIndex + 1];
  if (match === undefined || nextMatch === undefined) {
    return null;
  }

  if (!isSafeInlineQuoteAttribution(paragraph.slice(match.end, nextMatch.start))) {
    return null;
  }

  const mergedText = mergeQuoteTexts(match.text, nextMatch.text);
  if (mergedText === null) {
    return null;
  }

  const currentMapMatch = findSpeechMapMatchForQuote(paragraphIndex, match.text, source);
  const nextMapMatch = findSpeechMapMatchForQuote(paragraphIndex, nextMatch.text, source);
  if (hasQuoteMapSpeakerConflict(currentMapMatch, nextMapMatch)) {
    return null;
  }

  const mapShowsSameSpeaker =
    currentMapMatch !== undefined &&
    nextMapMatch !== undefined &&
    getQuoteMapIdentity(currentMapMatch) !== null &&
    getQuoteMapIdentity(nextMapMatch) !== null;
  const currentSpeaker = inferQuoteSpeaker(
    paragraph,
    match,
    source,
    nextParagraphs,
    previousSpeaker,
    conservativeSpeakerInference,
  );
  const nextSpeaker = inferQuoteSpeaker(
    paragraph,
    nextMatch,
    source,
    nextParagraphs,
    currentSpeaker ?? previousSpeaker,
    conservativeSpeakerInference,
  );

  if (!mapShowsSameSpeaker && hasQuoteSpeakerConflict(currentSpeaker, nextSpeaker)) {
    return null;
  }

  return {
    text: mergedText,
    end: nextMatch.end,
  };
}

function findQuoteMatches(paragraph: string, source: ParserSource) {
  let matches = source.quotes.get(paragraph);
  if (matches) return matches;
  matches = [];
  let start = 0;
  let close = 0;
  for (let i = 0; i < paragraph.length; i++) {
    const code = paragraph.charCodeAt(i);
    if (close === 0) {
      close = closingQuote[code];
      if (close) start = i;
    } else if (code === close && (code !== 34 || paragraph.charCodeAt(i - 1) !== 92)) {
      matches.push({ start, end: i + 1, text: paragraph.slice(start, i + 1) });
      close = 0;
    }
  }
  source.quotes.set(paragraph, matches);
  return matches;
}

function getSpeechQuotes(paragraph: string, source: ParserSource) {
  let quotes = source.speechQuotes.get(paragraph);
  if (!quotes) {
    quotes = findQuoteMatches(paragraph, source).filter(
      match =>
        hasDialoguePunctuation(match.text) &&
        !isSoundEffectQuote(match.text) &&
        (!isQuoteReferenceMatch(paragraph, match) || hasAnonymousPersonLeadingAttribution(paragraph, match)),
    );
    source.speechQuotes.set(paragraph, quotes);
  }
  return quotes;
}

function isStandaloneQuoteMatch(paragraph: string, match: QuoteMatch) {
  return paragraph.slice(0, match.start).trim().length === 0 && paragraph.slice(match.end).trim().length === 0;
}

function isQuoteReferenceMatch(paragraph: string, match: QuoteMatch) {
  if (isStandaloneQuoteMatch(paragraph, match)) {
    return false;
  }

  const before = paragraph.slice(0, match.start).trimEnd();
  const after = paragraph.slice(match.end).trimStart();
  const beforeWindow = before.slice(Math.max(0, before.length - 48));
  const afterWindow = after.slice(0, 32);

  if (QUOTE_REFERENCE_BEFORE_PATTERN.test(beforeWindow)) {
    return true;
  }

  return QUOTE_REFERENCE_ACTION_BEFORE_PATTERN.test(beforeWindow) && QUOTE_REFERENCE_AFTER_PATTERN.test(afterWindow);
}

function sliceTrailingAttributionWindow(text: string, maxLength: number) {
  const window = text.slice(0, maxLength);
  const at = window.search(/[“「『"]/);
  return at < 0 ? window : window.slice(0, at);
}

function inferVoiceAttributionParagraphSpeaker(paragraph: string, source: ParserSource) {
  const matches = source.names.plausible
    .map(speaker => ({ speaker, range: findSpeakerRange(paragraph, speaker, source) }))
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .map(match => ({
      ...match,
      before: paragraph.slice(Math.max(0, match.range.index - 16), match.range.index),
      after: paragraph.slice(match.range.end, match.range.end + 80),
    }))
    .filter(match => !VOICE_ATTRIBUTION_PREFIX_BLOCK_PATTERN.test(match.before))
    .filter(
      match =>
        VOICE_ATTRIBUTION_AFTER_SPEAKER_PATTERN.test(match.after) ||
        SPEECH_ATTRIBUTION_AFTER_SPEAKER_PATTERN.test(match.after) ||
        (INVERTED_ATTRIBUTION_BEFORE_SPEAKER_PATTERN.test(match.before) &&
          INVERTED_ATTRIBUTION_AFTER_SPEAKER_PATTERN.test(match.after)),
    )
    .sort(
      (left, right) =>
        left.range.index - right.range.index ||
        normalizeSpeakerLookupText(right.speaker).length - normalizeSpeakerLookupText(left.speaker).length,
    );

  return matches[0]?.speaker ?? null;
}

function inferAttributionParagraphSpeaker(paragraph: string | undefined, source: ParserSource) {
  const trimmedText = paragraph?.trim() ?? '';
  if (trimmedText.length === 0 || findQuoteMatches(trimmedText, source).length > 0) {
    return null;
  }

  const voiceSpeaker = inferVoiceAttributionParagraphSpeaker(trimmedText, source);
  if (voiceSpeaker !== null) {
    return voiceSpeaker;
  }

  if (trimmedText.length > 96) {
    return null;
  }

  if (!CROSS_PARAGRAPH_ATTRIBUTION_TAIL_PATTERN.test(trimmedText)) {
    return null;
  }

  return findSpeakerInText(trimmedText, source);
}

function inferLookaheadAttributionSpeaker(nextParagraphs: string[], source: ParserSource) {
  for (let index = 0; index < nextParagraphs.length; index += 1) {
    const paragraph = nextParagraphs[index]?.trim() ?? '';
    if (paragraph.length === 0) {
      continue;
    }

    if (hasDialogueLikeQuote(paragraph, source)) {
      return null;
    }

    const speaker = inferAttributionParagraphSpeaker(paragraph, source);
    if (speaker !== null) {
      return speaker;
    }

    const paragraphActor = inferParagraphActorSpeaker(paragraph, source, null, speaker);
    const canSkipBriefNarration =
      index === 0 && paragraphActor === null && getCompactTextLength(paragraph) <= SHORT_NARRATION_MAX_CHARS;
    if (!canSkipBriefNarration) {
      return null;
    }
  }

  return null;
}

function inferLookaheadFocusSpeaker(nextParagraphs: string[], source: ParserSource) {
  for (let index = 0; index < nextParagraphs.length; index += 1) {
    const paragraph = nextParagraphs[index]?.trim() ?? '';
    if (paragraph.length === 0) {
      continue;
    }

    if (hasDialogueLikeQuote(paragraph, source)) {
      return null;
    }

    const attributionSpeaker = inferAttributionParagraphSpeaker(paragraph, source);
    if (attributionSpeaker !== null) {
      return attributionSpeaker;
    }

    const actorSpeaker = inferParagraphActorSpeaker(paragraph, source, null, attributionSpeaker);
    if (actorSpeaker !== null) {
      return actorSpeaker;
    }

    const canSkipBriefNarration = index === 0 && getCompactTextLength(paragraph) <= SHORT_NARRATION_MAX_CHARS;
    if (!canSkipBriefNarration) {
      return null;
    }
  }

  return null;
}

function isLikelyAddressedSpeakerInQuote(quoteText: string, speaker: string) {
  const normalizedQuote = normalizeSpeakerLookupText(quoteText);
  const normalizedSpeaker = normalizeSpeakerLookupText(speaker);
  if (normalizedQuote.length === 0 || normalizedSpeaker.length < 2) {
    return false;
  }

  const lookupKeys = uniqueNonEmpty([
    normalizedSpeaker,
    normalizedSpeaker.length >= 3 ? normalizedSpeaker.slice(0, 3) : null,
    normalizedSpeaker.length >= 2 ? normalizedSpeaker.slice(0, 2) : null,
  ]);

  return lookupKeys.some(key => {
    const index = normalizedQuote.indexOf(key);
    if (index < 0 || index > 4) {
      return false;
    }

    const rest = normalizedQuote.slice(index + key.length);
    return ADDRESS_SUFFIXES.some(suffix => rest.startsWith(suffix));
  });
}

function hasGenericAddressOpening(quoteText: string) {
  const quoteParts = getQuoteTextParts(quoteText);
  const normalizedQuote = normalizeSpeakerLookupText(quoteParts?.innerText ?? quoteText).replace(
    /^[，,。！？!?；;：:…—-]+/,
    '',
  );
  return ADDRESS_SUFFIXES.some(suffix => normalizedQuote.startsWith(suffix));
}

function normalizeAddressOnlyQuoteText(quoteText: string) {
  return normalizeMapAnchorText(quoteText).replace(/[，,。！？!?；;…—-]/g, '');
}

function isAddressOnlyQuote(quoteText: string) {
  return ADDRESS_ONLY_QUOTE_WORDS.has(normalizeAddressOnlyQuoteText(quoteText));
}

function inferContextualAttributionSpeaker(text: string, previousSpeaker: string | null) {
  const trimmedText = text.trim();
  if (previousSpeaker === null || trimmedText.length === 0) {
    return null;
  }

  return CONTEXTUAL_ATTRIBUTION_PATTERN.test(trimmedText) || CONTEXTUAL_REPEAT_ATTRIBUTION_PATTERN.test(trimmedText)
    ? previousSpeaker
    : null;
}

function inferContextualActionSpeaker(paragraph: string, previousSpeaker: string | null) {
  const trimmedParagraph = paragraph.trim();
  if (previousSpeaker === null || trimmedParagraph.length === 0) {
    return null;
  }

  return CONTEXTUAL_ACTION_PARAGRAPH_PATTERN.test(trimmedParagraph) ? previousSpeaker : null;
}

function inferLocatedKnownSpeaker(paragraph: string, source: ParserSource) {
  const matches = source.names.all
    .filter(speaker => speaker.length >= 2)
    .map(speaker => {
      const range = findSpeakerRange(paragraph, speaker, source);
      return { speaker, range };
    })
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .map(match => ({
      ...match,
      prefix: paragraph.slice(0, match.range.index).trim(),
      rest: paragraph.slice(match.range.end).trimStart(),
    }))
    .filter(match => LOCATED_KNOWN_SPEAKER_PREFIX_PATTERN.test(match.prefix))
    .filter(match => match.rest.length === 0 || /^[，,。！？!?；;\s]/.test(match.rest))
    .sort(
      (left, right) =>
        left.range.index - right.range.index ||
        normalizeSpeakerLookupText(right.speaker).length - normalizeSpeakerLookupText(left.speaker).length,
    );

  return matches[0]?.speaker ?? null;
}

function normalizeColonLabel(label: string) {
  return label.replace(/[：:，,。！？!?；;]*$/g, '').trim();
}

function isMentalColonParagraph(paragraph: string) {
  const match = paragraph.match(COLON_LINE_PATTERN);
  return match !== null && COLON_MENTAL_LABEL_PATTERN.test(normalizeColonLabel(match[1]));
}

function shouldSplitColonAsDialogue(label: string, speaker: string, source: ParserSource) {
  const normalizedLabel = normalizeColonLabel(label);
  if (normalizedLabel.length === 0 || COLON_MENTAL_LABEL_PATTERN.test(normalizedLabel)) {
    return false;
  }

  if (isDirectColonSpeakerLabel(normalizedLabel, speaker, source)) {
    return true;
  }

  const namedSpeaker = findSpeakerInText(normalizedLabel, source);
  if (namedSpeaker !== null && COLON_SPEECH_LABEL_PATTERN.test(normalizedLabel)) {
    return true;
  }

  return CONTEXTUAL_ACTION_LABEL_PATTERN.test(normalizedLabel) && COLON_SPEECH_LABEL_PATTERN.test(normalizedLabel);
}

function isDirectColonSpeakerLabel(label: string, speaker: string, source: ParserSource) {
  const normalizedLabel = normalizeSpeakerLookupText(label);
  if (normalizedLabel.length === 0) {
    return false;
  }

  const normalizedSpeaker = normalizeSpeakerLookupText(speaker);
  if (source.names.colonAliases.has(normalizedLabel) || normalizedSpeaker === normalizedLabel) return true;

  if (normalizedSpeaker.length === 0) {
    return false;
  }

  if (normalizedLabel.startsWith(normalizedSpeaker)) {
    return COLON_SPEAKER_TITLE_PATTERN.test(normalizedLabel.slice(normalizedSpeaker.length));
  }

  if (normalizedLabel.endsWith(normalizedSpeaker)) {
    return COLON_SPEAKER_TITLE_PATTERN.test(normalizedLabel.slice(0, -normalizedSpeaker.length));
  }

  return false;
}

function resolveSegmentKind(speaker: string | null, source: ParserSource) {
  if (speaker === null) {
    return { kind: 'narration' as const, side: 'center' as const };
  }

  const isUser = isSourceUserSpeaker(speaker, source);
  if (isUser) {
    return { kind: 'user' as const, side: 'left' as const };
  }

  if (speaker === ANONYMOUS_NPC_SPEAKER_LABEL) {
    return { kind: 'npc' as const, side: 'right' as const };
  }

  if (source.names.known.has(speaker)) {
    return { kind: 'npc' as const, side: 'right' as const };
  }

  return { kind: 'narration' as const, side: 'center' as const };
}

function normalizeSpeakerForResolvedRole(
  speaker: string | null,
  role: Pick<DialogueSegment, 'kind'>,
  source: ParserSource,
) {
  if (role.kind === 'narration' || speaker === null) {
    return null;
  }

  return role.kind === 'user' ? (resolveUserIdentitySpeaker(speaker, source) ?? speaker) : speaker;
}

function inferEmbeddedActionSpeaker(paragraph: string, source: ParserSource) {
  const matches = source.names.all
    .filter(speaker => speaker.length >= 2)
    .map(speaker => {
      const range = findSpeakerRange(paragraph, speaker, source);
      return { speaker, range };
    })
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .map(match => ({
      ...match,
      prefix: paragraph.slice(0, match.range.index).trim(),
      rest: paragraph.slice(match.range.end).trimStart(),
    }))
    .filter(match => LEADING_ACTION_AFTER_SPEAKER_PATTERN.test(match.rest))
    .filter(match => match.prefix.length === 0 || EMBEDDED_ACTION_PREFIX_BOUNDARY_PATTERN.test(match.prefix))
    .sort((left, right) => left.range.index - right.range.index || right.speaker.length - left.speaker.length);

  return matches[0]?.speaker ?? null;
}

function isCompositeActionSpeakerCandidate(speaker: string, source: ParserSource) {
  const normalizedSpeaker = normalizeSpeakerLookupText(speaker);
  if (normalizedSpeaker.length < 3) {
    return false;
  }

  return source.names.all.some(candidate => {
    const normalizedCandidate = normalizeSpeakerLookupText(candidate);
    if (normalizedCandidate.length < 2 || normalizedCandidate.length >= normalizedSpeaker.length) {
      return false;
    }

    if (!normalizedSpeaker.startsWith(normalizedCandidate)) {
      return false;
    }

    return LEADING_ACTION_AFTER_SPEAKER_PATTERN.test(normalizedSpeaker.slice(normalizedCandidate.length));
  });
}

function inferLeadingActionSpeaker(paragraph: string, source: ParserSource) {
  const trimmedParagraph = paragraph.trim();
  const candidateMatch = source.names.all
    .map(speaker => {
      const range = findSpeakerRangeAtStart(trimmedParagraph, speaker, source);
      return range === null ? null : { speaker, rest: trimmedParagraph.slice(range.end).trimStart() };
    })
    .filter((match): match is { speaker: string; rest: string } => match !== null)
    .filter(match => !isCompositeActionSpeakerCandidate(match.speaker, source))
    .filter(match => LEADING_ACTION_AFTER_SPEAKER_PATTERN.test(match.rest))
    .sort((left, right) => right.speaker.length - left.speaker.length)[0];

  if (candidateMatch !== undefined) {
    return candidateMatch.speaker;
  }

  const locatedKnownSpeaker = inferLocatedKnownSpeaker(trimmedParagraph, source);
  if (locatedKnownSpeaker !== null) {
    return locatedKnownSpeaker;
  }

  const embeddedSpeaker = inferEmbeddedActionSpeaker(trimmedParagraph, source);
  if (embeddedSpeaker !== null) {
    return embeddedSpeaker;
  }

  const rawMatch = trimmedParagraph.match(LEADING_ACTION_SUBJECT_PATTERN);
  if (rawMatch === null || !isPlausibleSpeakerLabel(rawMatch[1])) {
    return null;
  }

  const knownSpeaker = findKnownSpeaker(rawMatch[1], source);
  if (knownSpeaker !== null) {
    return knownSpeaker;
  }

  return null;
}

function splitNamedActionParagraph(
  paragraph: string,
  paragraphIndex: number,
  source: ParserSource,
  previousSpeaker: string | null,
) {
  if (isMentalColonParagraph(paragraph)) {
    return null;
  }

  const leadingSpeaker = inferLeadingActionSpeaker(paragraph, source);
  const contextualActionSpeaker = inferContextualActionSpeaker(paragraph, previousSpeaker);
  const focus =
    leadingSpeaker ?? findFocusMentionedSpeaker(paragraph, source) ?? findContextualMentionedSpeaker(paragraph, source);
  const speechSpeaker = leadingSpeaker ?? contextualActionSpeaker ?? focus;
  const narrationFocusSpeaker = focus ?? contextualActionSpeaker;
  if (speechSpeaker === null && narrationFocusSpeaker === null) {
    return null;
  }

  if (
    hasDirectDialogueQuote(paragraph, source) &&
    (!hasSpeechVerbEvidence(paragraph, source) || speechSpeaker === null)
  ) {
    return null;
  }

  if (
    !hasSpeechVerbEvidence(paragraph, source) ||
    !hasUnquotedSpeechContent(paragraph, source) ||
    speechSpeaker === null
  ) {
    return [
      withEmotion({
        id: `segment-${paragraphIndex}-action-narration-0`,
        kind: 'narration',
        side: 'center',
        speaker: null,
        focusSpeaker: narrationFocusSpeaker,
        text: paragraph,
        sourceIndex: paragraphIndex,
      }),
    ];
  }

  const role = resolveSegmentKind(speechSpeaker, source);

  return [
    withEmotion({
      id: `segment-${paragraphIndex}-action-0`,
      kind: role.kind,
      side: role.side,
      speaker: normalizeSpeakerForResolvedRole(speechSpeaker, role, source),
      text: paragraph,
      sourceIndex: paragraphIndex,
    }),
  ];
}

function resolveColonSpeaker(label: string, source: ParserSource, previousSpeaker: string | null) {
  const normalizedLabel = label.trim();
  const directSpeaker = findKnownSpeaker(normalizedLabel, source) ?? findSpeakerInText(normalizedLabel, source);
  if (directSpeaker !== null) {
    return directSpeaker;
  }

  if (previousSpeaker !== null && CONTEXTUAL_ACTION_LABEL_PATTERN.test(normalizedLabel)) {
    return previousSpeaker;
  }

  return null;
}

function splitColonParagraph(
  paragraph: string,
  paragraphIndex: number,
  source: ParserSource,
  previousSpeaker: string | null,
) {
  const match = paragraph.match(COLON_LINE_PATTERN);
  if (match === null) {
    return null;
  }

  const speaker = resolveColonSpeaker(match[1], source, previousSpeaker);
  if (speaker === null) {
    return null;
  }

  if (!shouldSplitColonAsDialogue(match[1], speaker, source)) {
    return null;
  }

  const role = resolveSegmentKind(speaker, source);
  return [
    withEmotion(
      {
        id: `segment-${paragraphIndex}-colon-0`,
        kind: role.kind,
        side: role.side,
        speaker: normalizeSpeakerForResolvedRole(speaker, role, source),
        text: match[2].trim(),
        sourceIndex: paragraphIndex,
      },
    ),
  ];
}

function inferQuoteSpeaker(
  paragraph: string,
  match: QuoteMatch,
  source: ParserSource,
  nextParagraphs: string[] = [],
  previousSpeaker: string | null = null,
  conservativeSpeakerInference = false,
) {
  if (isQuoteReferenceMatch(paragraph, match)) {
    return null;
  }

  const leading = paragraph.slice(0, match.start).trim();
  const quoteText = match.text;
  const trailingText = paragraph.slice(match.end);
  const trailingAttribution = inferTrailingAttribution(trailingText, source);
  const trailingWindow = sliceTrailingAttributionWindow(
    trailingText,
    Math.max(64, trailingAttribution?.consumedLength ?? 0),
  );
  const leadingWindow = paragraph.slice(Math.max(0, match.start - 64), match.start);
  const leadingAttribution = inferLeadingAttribution(leading, source);
  const colonAttributionSpeaker = findColonAttributionSpeakerBeforeQuote(paragraph, match, source);
  const contextualAttributionSpeaker = conservativeSpeakerInference
    ? null
    : (inferContextualAttributionSpeaker(leading, previousSpeaker) ??
      inferContextualAttributionSpeaker(trailingWindow, previousSpeaker));
  const speakerCandidate = inferSpeaker(leadingWindow, trailingWindow, source);
  const withVerb = hasSpeechVerbEvidence(`${leadingWindow}${trailingWindow}`, source);
  const selfNamedSpeaker = conservativeSpeakerInference ? null : findSelfNamedSpeaker(quoteText, source);
  const nextParagraphSpeaker = isStandaloneQuoteMatch(paragraph, match)
    ? inferLookaheadAttributionSpeaker(nextParagraphs, source)
    : null;
  const nextParagraphFocusSpeaker = isStandaloneQuoteMatch(paragraph, match)
    ? conservativeSpeakerInference
      ? null
      : inferLookaheadFocusSpeaker(nextParagraphs, source)
    : null;
  const safeNextParagraphFocusSpeaker =
    nextParagraphFocusSpeaker !== null && !isLikelyAddressedSpeakerInQuote(quoteText, nextParagraphFocusSpeaker)
      ? nextParagraphFocusSpeaker
      : null;

  return (
    colonAttributionSpeaker ??
    leadingAttribution?.speaker ??
    trailingAttribution?.speaker ??
    nextParagraphSpeaker ??
    safeNextParagraphFocusSpeaker ??
    contextualAttributionSpeaker ??
    (withVerb ? speakerCandidate : null) ??
    selfNamedSpeaker ??
    (conservativeSpeakerInference ? null : isStandaloneQuoteMatch(paragraph, match) ? previousSpeaker : null)
  );
}

function splitQuotedParagraph(
  paragraph: string,
  paragraphIndex: number,
  source: ParserSource,
  nextParagraphs: string[] = [],
  previousSpeaker: string | null = null,
  conservativeSpeakerInference = false,
  forceSplitQuotes = false,
) {
  const segments: DialogueSegment[] = [];
  const quoteMatches = getSpeechQuotes(paragraph, source);
  if (
    !forceSplitQuotes &&
    !quoteMatches.some(match => hasAnonymousPersonLeadingAttribution(paragraph, match)) &&
    !quoteMatches.some(
      match =>
        inferQuoteSpeaker(paragraph, match, source, nextParagraphs, previousSpeaker, conservativeSpeakerInference) !==
        null,
    ) &&
    !hasMergeableInlineQuotePair(paragraph, quoteMatches)
  ) {
    return [
      withEmotion({
        id: `segment-${paragraphIndex}-quote-narration-0`,
        kind: 'narration',
        side: 'center',
        speaker: null,
        text: paragraph,
        sourceIndex: paragraphIndex,
      }),
    ];
  }

  let lastCursor = 0;
  let quoteIndex = 0;

  while (quoteIndex < quoteMatches.length) {
    const match = quoteMatches[quoteIndex];
    const leading = paragraph.slice(lastCursor, match.start).trim();
    const inlineQuoteMerge = tryMergeInlineAttributedQuote(
      paragraph,
      paragraphIndex,
      source,
      quoteMatches,
      quoteIndex,
      nextParagraphs,
      previousSpeaker,
      conservativeSpeakerInference,
    );
    const quoteText = inlineQuoteMerge?.text ?? match.text;
    const trailingText = paragraph.slice(match.end);
    const trailingAttribution = inferTrailingAttribution(trailingText, source);
    const trailingWindow = sliceTrailingAttributionWindow(
      trailingText,
      Math.max(64, trailingAttribution?.consumedLength ?? 0),
    );
    const leadingWindow = paragraph.slice(Math.max(0, match.start - 64), match.start);
    const leadingAttribution = inferLeadingAttribution(leading, source);
    const colonAttributionSpeaker = findColonAttributionSpeakerBeforeQuote(paragraph, match, source);
    const contextualAttributionSpeaker = conservativeSpeakerInference
      ? null
      : (inferContextualAttributionSpeaker(leading, previousSpeaker) ??
        inferContextualAttributionSpeaker(trailingWindow, previousSpeaker));
    if (leadingAttribution !== null) {
      if (leadingAttribution.prefix.length > 0) {
        segments.push(...splitNarrationParagraph(leadingAttribution.prefix, paragraphIndex, `prequote-${quoteIndex}`));
      }

      const actionText = extractLeadingActionText(leadingAttribution.text, leadingAttribution.speaker);
      if (actionText !== null) {
        segments.push(...splitNarrationParagraph(actionText, paragraphIndex, `prequote-action-${quoteIndex}`));
      }
    } else if (leading.length > 0) {
      segments.push(...splitNarrationParagraph(leading, paragraphIndex, `prequote-${quoteIndex}`));
    }

    const speakerCandidate = inferSpeaker(leadingWindow, trailingWindow, source);
    const withVerb = hasSpeechVerbEvidence(`${leadingWindow}${trailingWindow}`, source);
    const selfNamedSpeaker = conservativeSpeakerInference ? null : findSelfNamedSpeaker(quoteText, source);
    const nextParagraphSpeaker = isStandaloneQuoteMatch(paragraph, match)
      ? inferLookaheadAttributionSpeaker(nextParagraphs, source)
      : null;
    const nextParagraphFocusSpeaker = isStandaloneQuoteMatch(paragraph, match)
      ? conservativeSpeakerInference
        ? null
        : inferLookaheadFocusSpeaker(nextParagraphs, source)
      : null;
    const safeNextParagraphFocusSpeaker =
      nextParagraphFocusSpeaker !== null && !isLikelyAddressedSpeakerInQuote(quoteText, nextParagraphFocusSpeaker)
        ? nextParagraphFocusSpeaker
        : null;
    const speaker = hasAnonymousPersonLeadingAttribution(paragraph, match)
      ? ANONYMOUS_NPC_SPEAKER_LABEL
      : (colonAttributionSpeaker ??
        leadingAttribution?.speaker ??
        trailingAttribution?.speaker ??
        nextParagraphSpeaker ??
        safeNextParagraphFocusSpeaker ??
        contextualAttributionSpeaker ??
        (withVerb ? speakerCandidate : null) ??
        selfNamedSpeaker ??
        (conservativeSpeakerInference ? null : isStandaloneQuoteMatch(paragraph, match) ? previousSpeaker : null));
    const role = resolveSegmentKind(speaker, source);

    const segment = withEmotion(
      {
        id: `segment-${paragraphIndex}-quote-${quoteIndex}`,
        kind: role.kind,
        side: role.side,
        speaker: normalizeSpeakerForResolvedRole(speaker, role, source),
        text: quoteText,
        sourceIndex: paragraphIndex,
      },
    );
    source.segmentQuotes.set(segment, { matches: quoteMatches, index: quoteIndex });
    segments.push(segment);

    lastCursor = inlineQuoteMerge?.end ?? match.end + (trailingAttribution?.consumedLength ?? 0);
    quoteIndex += inlineQuoteMerge === null ? 1 : 2;
  }

  const tail = paragraph.slice(lastCursor).trim();
  if (tail.length > 0) {
    segments.push(...splitNarrationParagraph(tail, paragraphIndex, 'tail'));
  }

  return segments;
}

function splitParagraph(
  paragraph: string,
  paragraphIndex: number,
  source: ParserSource,
  nextParagraphs: string[] = [],
  previousSpeaker: string | null = null,
  conservativeSpeakerInference = false,
) {
  const colonSegments = splitColonParagraph(paragraph, paragraphIndex, source, previousSpeaker);
  if (colonSegments !== null) {
    return colonSegments;
  }

  if (findQuoteMatches(paragraph, source).length > 0) {
    return splitQuotedParagraph(
      paragraph,
      paragraphIndex,
      source,
      nextParagraphs,
      previousSpeaker,
      conservativeSpeakerInference,
      hasDialogueMapEntries(source),
    );
  }

  const namedActionSegments = splitNamedActionParagraph(paragraph, paragraphIndex, source, previousSpeaker);
  if (namedActionSegments !== null) {
    return namedActionSegments;
  }

  return splitNarrationParagraph(paragraph, paragraphIndex);
}

function findLastStableExplicitSpeaker(segments: DialogueSegment[], source: ParserSource) {
  for (let index = segments.length - 1; index >= 0; index -= 1) {
    const speaker = segments[index]?.speaker;
    if (speaker !== null && speaker !== undefined && isStableContextSpeaker(speaker, source)) {
      return speaker;
    }
  }

  return null;
}

function findContextualMentionedSpeaker(paragraph: string, source: ParserSource) {
  const matches = source.names.plausible
    .map(speaker => ({ speaker, range: findSpeakerRange(paragraph, speaker, source) }))
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .map(match => ({
      ...match,
      before: paragraph.slice(Math.max(0, match.range.index - 18), match.range.index),
      after: paragraph.slice(match.range.end, match.range.end + 32),
    }))
    .filter(
      match =>
        CONTEXTUAL_MENTION_BEFORE_PATTERN.test(match.before) ||
        INTRODUCED_SPEAKER_BEFORE_PATTERN.test(match.before) ||
        CONTEXTUAL_MENTION_AFTER_PATTERN.test(match.after),
    )
    .sort(
      (left, right) =>
        left.range.index - right.range.index ||
        normalizeSpeakerLookupText(right.speaker).length - normalizeSpeakerLookupText(left.speaker).length,
    );

  return matches[0]?.speaker ?? null;
}

function findFocusMentionedSpeaker(paragraph: string, source: ParserSource) {
  const matches = source.names.plausible
    .map(speaker => ({ speaker, range: findSpeakerRange(paragraph, speaker, source) }))
    .filter((match): match is { speaker: string; range: { index: number; end: number } } => match.range !== null)
    .map(match => ({
      ...match,
      before: paragraph.slice(Math.max(0, match.range.index - 18), match.range.index),
      after: paragraph.slice(match.range.end, match.range.end + 40),
    }))
    .filter(match => !FOCUS_MENTION_BEFORE_BLOCK_PATTERN.test(match.before))
    .filter(match => FOCUS_MENTION_AFTER_PATTERN.test(match.after))
    .sort(
      (left, right) =>
        left.range.index - right.range.index ||
        normalizeSpeakerLookupText(right.speaker).length - normalizeSpeakerLookupText(left.speaker).length,
    );

  return matches[0]?.speaker ?? null;
}

function inferParagraphActorSpeaker(
  paragraph: string,
  source: ParserSource,
  previousSpeaker: string | null,
  attribution = inferAttributionParagraphSpeaker(paragraph, source),
) {
  return (
    attribution ??
    inferLeadingActionSpeaker(paragraph, source) ??
    findFocusMentionedSpeaker(paragraph, source) ??
    findContextualMentionedSpeaker(paragraph, source) ??
    inferContextualActionSpeaker(paragraph, previousSpeaker)
  );
}

function collectParagraphEvidence(
  evidence: ParagraphEvidence[],
  through: number,
  paragraphs: string[],
  source: ParserSource,
) {
  let recent: string | null = null;
  let distance = Infinity;
  for (let i = evidence.length - 1; i >= Math.max(0, evidence.length - 1 - SPEAKER_CARRY_MAX_PARAGRAPHS); i--) {
    const { attributionSpeaker, actorSpeaker } = evidence[i];
    recent =
      attributionSpeaker ??
      (actorSpeaker !== null && isStableContextSpeaker(actorSpeaker, source) ? actorSpeaker : null);
    if (recent !== null) {
      distance = evidence.length - i - 1;
      break;
    }
  }
  for (let i = evidence.length; i <= through; i++) {
    const carried =
      !hasDialogueMapForSourceParagraph(source, i) && distance <= SPEAKER_CARRY_MAX_PARAGRAPHS ? recent : null;
    const attributionSpeaker = inferAttributionParagraphSpeaker(paragraphs[i], source);
    const actorSpeaker = inferParagraphActorSpeaker(paragraphs[i], source, carried, attributionSpeaker);
    evidence.push({ attributionSpeaker, actorSpeaker });
    const context =
      attributionSpeaker ??
      (actorSpeaker !== null && isStableContextSpeaker(actorSpeaker, source) ? actorSpeaker : null);
    if (context !== null) {
      recent = context;
      distance = 0;
    } else distance++;
  }
}

function addSpeakerEvidence(
  candidates: Map<string, SpeakerEvidence>,
  rawSpeaker: string | null,
  score: number,
  source: ParserSource,
) {
  if (rawSpeaker === null) {
    return;
  }

  const speaker = findKnownSpeaker(rawSpeaker, source);
  if (speaker === null || !isPlausibleSpeakerLabel(speaker)) {
    return;
  }

  const existing = candidates.get(speaker);
  if (existing === undefined) {
    candidates.set(speaker, { speaker, score });
    return;
  }

  existing.score += score;
}

function chooseSpeakerByEvidence(candidates: Map<string, SpeakerEvidence>) {
  const rankedCandidates = Array.from(candidates.values()).sort(
    (left, right) =>
      right.score - left.score ||
      normalizeSpeakerLookupText(right.speaker).length - normalizeSpeakerLookupText(left.speaker).length,
  );
  const bestCandidate = rankedCandidates[0];
  if (bestCandidate === undefined || bestCandidate.score < EVIDENCE_ACCEPT_SCORE) {
    return null;
  }

  const secondCandidate = rankedCandidates[1];
  if (secondCandidate !== undefined && bestCandidate.score - secondCandidate.score < EVIDENCE_TIE_MARGIN) {
    return null;
  }

  return bestCandidate.speaker;
}

function findSegmentQuoteMatch(segment: DialogueSegment, paragraph: string, source: ParserSource) {
  const quote = source.segmentQuotes.get(segment);
  return quote
    ? quote.matches[quote.index]
    : (getSpeechQuotes(paragraph, source).find(match => match.text === segment.text.trim()) ?? null);
}

function findExplicitQuoteAttributionSpeaker(segment: DialogueSegment, paragraphs: string[], source: ParserSource) {
  const paragraph = paragraphs[segment.sourceIndex] ?? '';
  const match = findSegmentQuoteMatch(segment, paragraph, source);
  if (match === null) {
    return null;
  }

  const leadingText = paragraph.slice(0, match.start);
  const leadingAttribution = inferLeadingAttribution(leadingText, source);
  const trailingAttribution = inferTrailingAttribution(paragraph.slice(match.end), source);
  const colonSpeaker = findColonAttributionSpeakerBeforeQuote(paragraph, match, source);
  return colonSpeaker ?? leadingAttribution?.speaker ?? trailingAttribution?.speaker ?? null;
}

function findColonAttributionSpeakerBeforeQuote(paragraph: string, match: QuoteMatch, source: ParserSource) {
  const leadingText = paragraph.slice(0, match.start);
  const previousQuoteEnd = Math.max(
    leadingText.lastIndexOf('”'),
    leadingText.lastIndexOf('」'),
    leadingText.lastIndexOf('』'),
    leadingText.lastIndexOf('"'),
  );
  const localLeadingText = leadingText.slice(previousQuoteEnd + 1).trim();
  const colonLabel = localLeadingText.match(/^([^：:\n]{1,36})[：:]\s*$/)?.[1] ?? null;
  return colonLabel === null ? null : resolveColonSpeaker(colonLabel, source, null);
}

function hasAnonymousPersonLeadingAttribution(paragraph: string, match: QuoteMatch) {
  const leadingText = paragraph.slice(0, match.start);
  const previousQuoteEnd = Math.max(
    leadingText.lastIndexOf('”'),
    leadingText.lastIndexOf('」'),
    leadingText.lastIndexOf('』'),
    leadingText.lastIndexOf('"'),
  );
  const attributionText = leadingText.slice(previousQuoteEnd + 1).trim();
  return /[：:]\s*$/.test(attributionText) && ANONYMOUS_PERSON_SUBJECT_PATTERN.test(attributionText);
}

function findRecentFocusEvidence(paragraphIndex: number, paragraphEvidence: ParagraphEvidence[]) {
  for (let index = paragraphIndex; index >= Math.max(0, paragraphIndex - SPEAKER_CARRY_MAX_PARAGRAPHS); index -= 1) {
    const evidence = paragraphEvidence[index];
    const speaker = evidence?.actorSpeaker ?? evidence?.attributionSpeaker ?? null;
    if (speaker === null) {
      continue;
    }

    return { speaker, distance: paragraphIndex - index };
  }

  return null;
}

function hasConflictingFocusBeforeQuote(
  speaker: string,
  paragraphIndex: number,
  paragraphEvidence: ParagraphEvidence[],
) {
  const recentFocus = findRecentFocusEvidence(paragraphIndex, paragraphEvidence);
  return recentFocus !== null && !isSameSpeakerName(recentFocus.speaker, speaker) && recentFocus.distance <= 1;
}

function resolveQuoteSegmentSpeakerByEvidence(
  segment: DialogueSegment,
  match: QuoteMatch,
  paragraphs: string[],
  paragraphEvidence: ParagraphEvidence[],
  source: ParserSource,
  previousDialogueSpeaker: string | null,
  previousDialogueParagraphIndex: number | null,
  conservativeSpeakerInference: boolean,
  allowCrossParagraphEvidence: boolean,
) {
  const paragraph = paragraphs[segment.sourceIndex] ?? '';
  const candidates = new Map<string, SpeakerEvidence>();
  const addressOnlyQuote = isStandaloneQuoteMatch(paragraph, match) && isAddressOnlyQuote(segment.text);
  const suppressAddressedSpeaker = (speaker: string | null) =>
    speaker !== null && isLikelyAddressedSpeakerInQuote(segment.text, speaker) ? null : speaker;
  const suppressWeakContextSpeaker = (speaker: string | null) =>
    hasGenericAddressOpening(segment.text) ? null : suppressAddressedSpeaker(speaker);
  const previousParagraphActor =
    allowCrossParagraphEvidence && addressOnlyQuote && segment.sourceIndex > 0
      ? (paragraphEvidence[segment.sourceIndex - 1]?.actorSpeaker ?? null)
      : null;

  if (hasAnonymousPersonLeadingAttribution(paragraph, match)) {
    return ANONYMOUS_NPC_SPEAKER_LABEL;
  }

  const leading = paragraph.slice(0, match.start).trim();
  const trailingText = paragraph.slice(match.end);
  const trailingAttribution = inferTrailingAttribution(trailingText, source);
  const trailingWindow = sliceTrailingAttributionWindow(
    trailingText,
    Math.max(64, trailingAttribution?.consumedLength ?? 0),
  );
  const leadingWindow = paragraph.slice(Math.max(0, match.start - 64), match.start);
  const leadingAttribution = inferLeadingAttribution(leading, source);
  const colonAttributionSpeaker = findColonAttributionSpeakerBeforeQuote(paragraph, match, source);
  const contextualBaseSpeaker =
    conservativeSpeakerInference || !allowCrossParagraphEvidence
      ? null
      : (previousDialogueSpeaker ?? findRecentFocusEvidence(segment.sourceIndex, paragraphEvidence)?.speaker ?? null);
  const contextualAttributionSpeaker =
    inferContextualAttributionSpeaker(leading, contextualBaseSpeaker) ??
    inferContextualAttributionSpeaker(trailingWindow, contextualBaseSpeaker);
  const speakerCandidate = inferSpeaker(leadingWindow, trailingWindow, source);
  const withVerb = hasSpeechVerbEvidence(`${leadingWindow}${trailingWindow}`, source);
  const nextParagraphSpeaker =
    allowCrossParagraphEvidence && isStandaloneQuoteMatch(paragraph, match)
      ? inferLookaheadAttributionSpeaker(
          paragraphs.slice(segment.sourceIndex + 1, segment.sourceIndex + 1 + QUOTE_ATTRIBUTION_LOOKAHEAD_PARAGRAPHS),
          source,
        )
      : null;
  const nextParagraphFocusSpeaker =
    allowCrossParagraphEvidence && isStandaloneQuoteMatch(paragraph, match)
      ? conservativeSpeakerInference
        ? null
        : inferLookaheadFocusSpeaker(
            paragraphs.slice(segment.sourceIndex + 1, segment.sourceIndex + 1 + QUOTE_ATTRIBUTION_LOOKAHEAD_PARAGRAPHS),
            source,
          )
      : null;
  const safeNextParagraphFocusSpeaker = suppressWeakContextSpeaker(nextParagraphFocusSpeaker);

  addSpeakerEvidence(candidates, colonAttributionSpeaker, EVIDENCE_EXPLICIT_ATTRIBUTION_SCORE, source);
  addSpeakerEvidence(candidates, leadingAttribution?.speaker ?? null, EVIDENCE_EXPLICIT_ATTRIBUTION_SCORE, source);
  addSpeakerEvidence(candidates, trailingAttribution?.speaker ?? null, EVIDENCE_EXPLICIT_ATTRIBUTION_SCORE, source);
  addSpeakerEvidence(candidates, nextParagraphSpeaker, EVIDENCE_LOOKAHEAD_ATTRIBUTION_SCORE, source);
  if (!conservativeSpeakerInference && allowCrossParagraphEvidence) {
    addSpeakerEvidence(candidates, safeNextParagraphFocusSpeaker, EVIDENCE_LOOKAHEAD_FOCUS_SCORE, source);
    addSpeakerEvidence(
      candidates,
      suppressAddressedSpeaker(contextualAttributionSpeaker),
      EVIDENCE_CONTEXTUAL_ATTRIBUTION_SCORE,
      source,
    );
  }
  addSpeakerEvidence(candidates, withVerb ? speakerCandidate : null, EVIDENCE_LOCAL_SPEECH_VERB_SCORE, source);
  if (!conservativeSpeakerInference) {
    addSpeakerEvidence(candidates, findSelfNamedSpeaker(segment.text, source), EVIDENCE_SELF_NAMED_SCORE, source);
  }

  if (!conservativeSpeakerInference) {
    const currentActor = paragraphEvidence[segment.sourceIndex]?.actorSpeaker ?? null;
    addSpeakerEvidence(candidates, suppressAddressedSpeaker(currentActor), EVIDENCE_CURRENT_FOCUS_SCORE, source);

    if (allowCrossParagraphEvidence) {
      addSpeakerEvidence(candidates, previousParagraphActor, EVIDENCE_PREVIOUS_ACTOR_ADDRESS_SCORE, source);

      const recentFocus = findRecentFocusEvidence(segment.sourceIndex - 1, paragraphEvidence);
      if (
        recentFocus !== null &&
        (!addressOnlyQuote ||
          (previousParagraphActor !== null && isSameSpeakerName(recentFocus.speaker, previousParagraphActor)))
      ) {
        addSpeakerEvidence(
          candidates,
          suppressWeakContextSpeaker(recentFocus.speaker),
          Math.max(EVIDENCE_RECENT_FOCUS_SCORE - recentFocus.distance * 8, EVIDENCE_ACCEPT_SCORE),
          source,
        );
      }

      if (
        previousDialogueSpeaker !== null &&
        previousDialogueParagraphIndex !== null &&
        !addressOnlyQuote &&
        segment.sourceIndex - previousDialogueParagraphIndex <= SPEAKER_CARRY_MAX_PARAGRAPHS &&
        !hasConflictingFocusBeforeQuote(previousDialogueSpeaker, segment.sourceIndex, paragraphEvidence)
      ) {
        addSpeakerEvidence(
          candidates,
          suppressWeakContextSpeaker(previousDialogueSpeaker),
          EVIDENCE_PREVIOUS_DIALOGUE_SCORE,
          source,
        );
      }
    }
  }

  if (!addressOnlyQuote) {
    addSpeakerEvidence(
      candidates,
      suppressWeakContextSpeaker(segment.speaker),
      EVIDENCE_INITIAL_RESOLUTION_SCORE,
      source,
    );
  }

  return chooseSpeakerByEvidence(candidates);
}

function resolveSegmentsWithEvidence(
  segments: DialogueSegment[],
  paragraphs: string[],
  evidence: ParagraphEvidence[],
  source: ParserSource,
  state: ParagraphState,
) {
  const conservative = shouldUseConservativeSpeakerInference(source);
  const trackSpeaker = !conservative || hasDialogueMapEntries(source);
  for (const segment of segments) {
    if (segment.presentation === 'cameo') continue;
    let mapped = segment.speakerSource === 'map';
    const quote = mapped ? undefined : source.segmentQuotes.get(segment);
    if (quote) {
      const index = segment.sourceIndex;
      if (!conservative && evidence.length <= index) collectParagraphEvidence(evidence, index, paragraphs, source);
      const missingMap = !hasDialogueMapForSourceParagraph(source, index);
      let speaker = resolveQuoteSegmentSpeakerByEvidence(
        segment,
        quote.matches[quote.index],
        paragraphs,
        evidence,
        source,
        state.previousSpeaker,
        state.previousIndex,
        conservative,
        missingMap,
      );
      if (
        speaker === null &&
        state.previousMapped &&
        missingMap &&
        state.previousIndex !== null &&
        index - state.previousIndex <= MISSING_MAP_SPEAKER_CARRY_MAX_PARAGRAPHS
      ) {
        speaker = state.previousSpeaker;
        mapped = true;
      }
      const role = resolveSegmentKind(speaker, source);
      segment.kind = role.kind;
      segment.side = role.side;
      segment.speaker = normalizeSpeakerForResolvedRole(speaker, role, source);
    }
    if (trackSpeaker && segment.speaker !== null && isStableContextSpeaker(segment.speaker, source)) {
      state.previousSpeaker = segment.speaker;
      state.previousIndex = segment.sourceIndex;
      state.previousMapped = mapped;
    }
  }
  return segments;
}

function isDisplayNoiseSegment(segment: DialogueSegment) {
  return (
    segment.kind === 'narration' && segment.speaker === null && DISPLAY_NOISE_SEGMENT_PATTERN.test(segment.text.trim())
  );
}

function isSpeechDisplaySegment(segment: DialogueSegment, source: ParserSource) {
  return (
    segment.kind === 'npc' ||
    segment.kind === 'user' ||
    segment.mapKind === 'speech' ||
    isDirectSpeechMapSegment(segment) ||
    hasDialogueLikeQuote(segment.text, source)
  );
}

function isTrailingSpeechAttributionDisplayText(text: string) {
  const trimmedText = text.trim();
  if (
    trimmedText.length === 0 ||
    trimmedText.includes('\n') ||
    /[“”「」『』"]/.test(trimmedText) ||
    getCompactTextLength(trimmedText) > INLINE_QUOTE_ATTRIBUTION_MAX_CHARS
  ) {
    return false;
  }

  return (
    (TRAILING_SPEECH_ATTRIBUTION_DISPLAY_PATTERN.test(trimmedText) ||
      TRAILING_VOICE_NOTE_DISPLAY_PATTERN.test(trimmedText)) &&
    !INLINE_QUOTE_ATTRIBUTION_ACTION_BLOCK_PATTERN.test(trimmedText)
  );
}

function canMergeTrailingAttributionIntoSpeech(
  previousSegment: DialogueSegment,
  segment: DialogueSegment,
  source: ParserSource,
) {
  if (
    segment.kind !== 'narration' ||
    segment.speaker !== null ||
    !isTrailingSpeechAttributionDisplayText(segment.text) ||
    !isSpeechDisplaySegment(previousSegment, source)
  ) {
    return false;
  }

  const mentionedSpeaker = findSpeakerInText(segment.text, source);
  if (
    mentionedSpeaker !== null &&
    previousSegment.speaker !== null &&
    previousSegment.speaker !== undefined &&
    !isSameSpeakerName(mentionedSpeaker, previousSegment.speaker)
  ) {
    return false;
  }

  return segment.sourceIndex <= previousSegment.sourceIndex + 1;
}

function hasTrailingVoiceNoteDisplayText(text: string) {
  return TRAILING_VOICE_NOTE_TAIL_DISPLAY_PATTERN.test(text.trim());
}

function canMergeVoiceContinuedSpeech(
  previousSegment: DialogueSegment,
  segment: DialogueSegment,
  source: ParserSource,
) {
  if (
    previousSegment.mood !== segment.mood ||
    previousSegment.speaker === null ||
    previousSegment.speaker === undefined ||
    segment.speaker === null ||
    segment.speaker === undefined ||
    !isSameSpeakerName(previousSegment.speaker, segment.speaker) ||
    !hasTrailingVoiceNoteDisplayText(previousSegment.text) ||
    !isSpeechDisplaySegment(previousSegment, source) ||
    !isSpeechDisplaySegment(segment, source)
  ) {
    return false;
  }

  return segment.sourceIndex <= previousSegment.sourceIndex + 2;
}

function joinVoiceContinuedSpeechText(leftText: string, rightText: string) {
  const normalizedLeftText = leftText.trim();
  const normalizedRightText = rightText.trim();
  if (/[，,]\s*$/.test(normalizedLeftText)) {
    return `${normalizedLeftText}${normalizedRightText}`;
  }

  return `${normalizedLeftText} ${normalizedRightText}`.trim();
}

function mergeVoiceContinuation(previousSegment: DialogueSegment, segment: DialogueSegment) {
  const mergedText = joinVoiceContinuedSpeechText(previousSegment.text, segment.text);
  return {
    ...previousSegment,
    id: `${previousSegment.id}-voice-continuation`,
    focusSpeaker: previousSegment.focusSpeaker ?? segment.focusSpeaker ?? null,
    mapAnchor: previousSegment.mapAnchor ?? segment.mapAnchor ?? null,
    mapKind: previousSegment.mapKind ?? segment.mapKind ?? null,
    speakerSource: segment.speakerSource === 'map' ? 'map' : previousSegment.speakerSource,
    moodConfidence: Math.max(previousSegment.moodConfidence, segment.moodConfidence),
    text: mergedText,
    ...joinRgbSpans([previousSegment, segment], mergedText),
  } satisfies DialogueSegment;
}

function mergeNarrationGroup(group: DialogueSegment[], groupFocusSpeaker: string | null) {
  if (group.length === 1) return group[0];
  const mergedText = group.map(item => item.text).join('\n');
  const mapAnchor = group.map(item => item.mapAnchor ?? null).find(anchor => anchor !== null) ?? null;
  const mapKind = group.map(item => item.mapKind ?? null).find(kind => kind !== null) ?? null;
  const speakerSource = group.some(item => item.speakerSource === 'map') ? 'map' : group[0].speakerSource;
  return withEmotion(
    {
      ...group[0],
      id: `${group[0].id}-merged-${group.length}`,
      focusSpeaker: groupFocusSpeaker,
      speakerSource,
      mapAnchor,
      mapKind,
      text: mergedText,
      ...joinRgbSpans(group, mergedText),
    },
  );
}

function normalizeMapAnchorText(value: string) {
  return stripRgbTags(value)
    .normalize('NFKC')
    .replace(/[{}·・•‧∙･．.\s"'“”「」『』]/g, '')
    .trim();
}

function resolveMapKnownSpeaker(label: string | null, source: ParserSource) {
  if (label === null) {
    return null;
  }

  if (isPortraitLabel(label)) return resolveUserIdentitySpeaker(label, source) ?? label;
  const registeredName = resolveRegisteredCanonicalCharacterName(label);
  if (registeredName === null) return findKnownSpeaker(label, source);
  return resolveUserIdentitySpeaker(label, source) ?? registeredName;
}

function resolveMapDisplaySpeaker(label: string | null, source: ParserSource) {
  if (label === null) {
    return null;
  }

  return resolveMapKnownSpeaker(label, source) ?? (isPlausibleSpeakerLabel(label) ? label.trim() : null);
}

function resolveAnonymousMapSpeechSpeaker(
  mapEntry: DialogueMapEntry,
  speaker: string | null,
  focusSpeaker: string | null,
) {
  if (mapEntry.kind !== 'speech' || mapEntry.speaker !== null || speaker !== null) {
    return speaker;
  }

  return focusSpeaker ?? ANONYMOUS_NPC_SPEAKER_LABEL;
}

function resolveMappedSegmentRole(mapEntry: DialogueMapEntry, displaySpeaker: string | null, source: ParserSource) {
  const kind =
    mapEntry.kind !== 'speech' || displaySpeaker === null
      ? 'narration'
      : isSourceUserSpeaker(displaySpeaker, source)
        ? 'user'
        : 'npc';
  return {
    kind,
    side: kind === 'user' ? 'left' : kind === 'npc' ? 'right' : 'center',
  } as const;
}

type DialogueMapEntryMatch = { entry: DialogueMapEntry; consumedIndex?: number };

function getDialogueMapParagraphNumber(entry: DialogueMapEntry) {
  return Number.isInteger(entry.p) && entry.p !== null && entry.p > 0 ? entry.p : null;
}

function getSourceParagraphNumber(sourceIndex: number) {
  return sourceIndex + 1;
}

function hasDialogueMapForSourceParagraph(source: ParserSource, sourceIndex: number) {
  const sourceParagraphNumber = getSourceParagraphNumber(sourceIndex);
  return source.entriesByParagraph.has(sourceParagraphNumber);
}

function getDialogueMapCandidatePriority(
  segment: DialogueSegment,
  entry: DialogueMapEntry,
  anchorIndex: number,
  matchPriority: number,
) {
  const directSpeech = isDirectSpeechMapSegment(segment);
  const kindPriority = directSpeech && entry.kind === 'speech' ? 0 : !directSpeech && entry.kind !== 'speech' ? 0 : 1;
  return [matchPriority, kindPriority, anchorIndex, entry.i] as const;
}

function compareDialogueMapCandidatePriority(
  left: readonly [number, number, number, number],
  right: readonly [number, number, number, number],
) {
  for (let index = 0; index < left.length; index += 1) {
    const diff = left[index] - right[index];
    if (diff !== 0) {
      return diff;
    }
  }

  return 0;
}

function hasDirectDialogueQuote(paragraphText: string, source: ParserSource) {
  return getSpeechQuotes(paragraphText, source).length > 0;
}

function isDialogueMapEntryCompatibleWithSegment(
  segment: DialogueSegment,
  entry: DialogueMapEntry,
  paragraphText: string,
  source: ParserSource,
) {
  const directSpeech = isDirectSpeechMapSegment(segment);
  if (entry.kind === 'speech') {
    return directSpeech || !hasDirectDialogueQuote(paragraphText, source);
  }

  return !directSpeech;
}

function canUseParagraphDefaultMap(
  segment: DialogueSegment,
  entry: DialogueMapEntry,
  paragraphText: string,
  source: ParserSource,
) {
  if (!isDialogueMapEntryCompatibleWithSegment(segment, entry, paragraphText, source)) {
    return false;
  }

  const normalizedAnchor = normalizeMapAnchorText(entry.anchor);
  const normalizedParagraphText = normalizeMapAnchorText(paragraphText);
  const paragraphAnchorIndex = normalizedAnchor.length > 0 ? normalizedParagraphText.indexOf(normalizedAnchor) : -1;
  if (paragraphAnchorIndex < 0) {
    return false;
  }

  if (entry.kind !== 'speech') {
    return true;
  }

  if (!isDirectSpeechMapSegment(segment)) {
    return false;
  }

  return !findQuoteMatches(paragraphText, source).some(match =>
    normalizeMapAnchorText(match.text).includes(normalizedAnchor),
  );
}

function findWholeParagraphSpeechMapEntry(paragraph: string, paragraphIndex: number, source: ParserSource) {
  const bucket = source.entriesByParagraph.get(getSourceParagraphNumber(paragraphIndex));
  if (!bucket || bucket.some(({ entry }) => entry.kind !== 'speech') || hasDirectDialogueQuote(paragraph, source))
    return null;
  const normalizedParagraphText = normalizeMapAnchorText(paragraph);
  if (bucket.some(({ anchor }) => !anchor || !normalizedParagraphText.includes(anchor))) return null;

  const firstEntry = bucket[0].entry;
  if (bucket.length === 1) return firstEntry;
  const firstSpeaker = resolveMapDisplaySpeaker(firstEntry.speaker, source);
  const firstFocusSpeaker = resolveMapKnownSpeaker(firstEntry.focus, source);
  if (firstEntry.speaker === null || firstSpeaker === null) {
    return null;
  }

  const sameSpeechOwner = bucket.every(({ entry }) => {
    if (entry.speaker === null) {
      return false;
    }

    return (
      resolveMapDisplaySpeaker(entry.speaker, source) === firstSpeaker &&
      resolveMapKnownSpeaker(entry.focus, source) === firstFocusSpeaker
    );
  });

  return sameSpeechOwner ? firstEntry : null;
}

function createWholeParagraphMapSpeechSegment(paragraph: string, paragraphIndex: number, source: ParserSource) {
  const mapEntry = findWholeParagraphSpeechMapEntry(paragraph, paragraphIndex, source);
  if (mapEntry === null) {
    return null;
  }

  const speaker = resolveMapDisplaySpeaker(mapEntry.speaker, source);
  const focusSpeaker = resolveMapKnownSpeaker(mapEntry.focus, source);
  const displaySpeaker = resolveAnonymousMapSpeechSpeaker(mapEntry, speaker, focusSpeaker);
  const role = resolveMappedSegmentRole(mapEntry, displaySpeaker, source);

  return [
    withEmotion(
      {
        id: `segment-${paragraphIndex}-map-speech-0`,
        kind: role.kind,
        side: role.side,
        speaker: displaySpeaker,
        focusSpeaker,
        speakerSource: 'map',
        mapAnchor: mapEntry.anchor,
        mapKind: mapEntry.kind,
        text: paragraph,
        sourceIndex: paragraphIndex,
      },
      displaySpeaker ? mapEntry.mood : undefined,
    ),
  ];
}

function findAnonymousSpeechMapEntryForSourceParagraph(
  segment: DialogueSegment,
  bucket: IndexedEntry[],
  paragraphs: string[],
  source: ParserSource,
): DialogueMapEntryMatch | null {
  if (!isDirectSpeechMapSegment(segment)) {
    return null;
  }

  if (findExplicitQuoteAttributionSpeaker(segment, paragraphs, source) !== null) {
    return null;
  }

  const paragraphSpeechEntries = bucket.filter(({ entry }) => entry.kind === 'speech');
  if (paragraphSpeechEntries.length === 0 || paragraphSpeechEntries.some(({ entry }) => entry.speaker !== null)) {
    return null;
  }

  const bestMatch = paragraphSpeechEntries.sort((left, right) => left.entry.i - right.entry.i)[0];
  return { entry: bestMatch.entry };
}

function findForwardSpeechContinuationMapEntry(
  segment: DialogueSegment,
  bucket: IndexedEntry[],
  usedEntries: Set<number>,
  paragraphs: string[],
  source: ParserSource,
): DialogueMapEntryMatch | null {
  if (!isDirectSpeechMapSegment(segment)) {
    return null;
  }

  const paragraphText = paragraphs[segment.sourceIndex] ?? '';
  const quote = source.segmentQuotes.get(segment);
  const quoteMatches = quote?.matches ?? getSpeechQuotes(paragraphText, source);
  const targetQuoteIndex =
    quote?.index ??
    quoteMatches.findIndex(match => normalizeMapAnchorText(match.text) === normalizeMapAnchorText(segment.text));
  if (targetQuoteIndex <= 0 || quoteMatches[targetQuoteIndex] === undefined) {
    return null;
  }

  const candidates = bucket
    .filter(({ entry, entryIndex }) => usedEntries.has(entryIndex) && entry.kind === 'speech' && entry.speaker !== null)
    .map(({ entry, entryIndex, anchor: normalizedAnchor }) => {
      const anchorQuoteIndex = quoteMatches.findIndex(match =>
        normalizeMapAnchorText(match.text).includes(normalizedAnchor),
      );
      if (normalizedAnchor.length === 0 || anchorQuoteIndex < 0 || anchorQuoteIndex >= targetQuoteIndex) {
        return null;
      }

      const mappedSpeaker = resolveMapDisplaySpeaker(entry.speaker, source);
      if (mappedSpeaker === null) {
        return null;
      }

      const bridgeText = paragraphText
        .slice(quoteMatches[anchorQuoteIndex].end, quoteMatches[targetQuoteIndex].start)
        .trim();
      if (bridgeText.length === 0) {
        return null;
      }

      const mappedSpeakerRange = findSpeakerRange(bridgeText, mappedSpeaker, source);
      const conflictingBridgeSpeaker = source.names.all.find(speaker => {
        if (isSameSpeakerName(speaker, mappedSpeaker)) {
          return false;
        }

        const candidateRange = findSpeakerRange(bridgeText, speaker, source);
        if (candidateRange === null) {
          return false;
        }

        return !(
          mappedSpeakerRange !== null &&
          candidateRange.index >= mappedSpeakerRange.index &&
          candidateRange.end <= mappedSpeakerRange.end
        );
      });
      if (conflictingBridgeSpeaker !== undefined) {
        return null;
      }

      const bridgeSpeaker =
        inferTrailingAttribution(bridgeText, source)?.speaker ?? findSpeakerInText(bridgeText, source);
      if (bridgeSpeaker !== null && !isSameSpeakerName(bridgeSpeaker, mappedSpeaker)) {
        return null;
      }

      return { entry, entryIndex, anchorQuoteIndex };
    })
    .filter((match): match is NonNullable<typeof match> => match !== null)
    .sort((left, right) => right.anchorQuoteIndex - left.anchorQuoteIndex || left.entry.i - right.entry.i);

  const bestMatch = candidates[0];
  if (bestMatch === undefined) {
    return null;
  }

  return { entry: bestMatch.entry };
}

function findDialogueMapEntryForSegment(
  segment: DialogueSegment,
  bucket: IndexedEntry[],
  usedEntries: Set<number>,
  paragraphs: string[],
  source: ParserSource,
): DialogueMapEntryMatch | null {
  const normalizedSegmentText = normalizeMapAnchorText(segment.text);
  const paragraphText = paragraphs[segment.sourceIndex] ?? segment.text;
  const availableParagraphEntryMatches = bucket.filter(match => !usedEntries.has(match.entryIndex));

  if (normalizedSegmentText.length > 0) {
    const paragraphAnchorMatches = availableParagraphEntryMatches
      .map(({ entry, entryIndex, anchor: normalizedAnchor }) => {
        if (!isDialogueMapEntryCompatibleWithSegment(segment, entry, paragraphText, source)) {
          return null;
        }

        const anchorIndex = normalizedAnchor.length > 0 ? normalizedSegmentText.indexOf(normalizedAnchor) : -1;
        if (anchorIndex < 0) {
          return null;
        }

        return {
          entry,
          entryIndex,
          anchorIndex,
          priority: getDialogueMapCandidatePriority(segment, entry, anchorIndex, 0),
        };
      })
      .filter((match): match is NonNullable<typeof match> => match !== null);

    if (paragraphAnchorMatches.length > 0) {
      paragraphAnchorMatches.sort((left, right) => compareDialogueMapCandidatePriority(left.priority, right.priority));
      const bestMatch = paragraphAnchorMatches[0];
      return { entry: bestMatch.entry, consumedIndex: bestMatch.entryIndex };
    }
  }

  if (availableParagraphEntryMatches.length === 1) {
    const match = availableParagraphEntryMatches[0];
    if (canUseParagraphDefaultMap(segment, match.entry, paragraphText, source)) {
      return { entry: match.entry };
    }
  }

  const forwardSpeechContinuationMatch = findForwardSpeechContinuationMapEntry(
    segment,
    bucket,
    usedEntries,
    paragraphs,
    source,
  );
  if (forwardSpeechContinuationMatch !== null) {
    return forwardSpeechContinuationMatch;
  }

  const anonymousParagraphMatch = findAnonymousSpeechMapEntryForSourceParagraph(segment, bucket, paragraphs, source);
  if (anonymousParagraphMatch !== null) {
    return anonymousParagraphMatch;
  }

  return null;
}

function isDirectSpeechMapSegment(segment: DialogueSegment) {
  const text = segment.text.trim();
  return (
    segment.id.includes('-quote-') ||
    segment.id.includes('-colon-') ||
    QUOTE_PAIRS.some(([openQuote, closeQuote]) => {
      if (!text.startsWith(openQuote)) {
        return false;
      }

      const closeIndex = text.indexOf(closeQuote, openQuote.length);
      return closeIndex > openQuote.length;
    }) ||
    /^[^：:\n]{1,16}[：:]/.test(text)
  );
}

function applyDialogueMapToSegments(
  segments: DialogueSegment[],
  index: number,
  source: ParserSource,
  paragraphs: string[],
) {
  const bucket = source.entriesByParagraph.get(index + 1);
  if (!bucket) return segments;

  const usedEntries = new Set<number>();
  return segments.map(segment => {
    if (segment.presentation === 'cameo') return segment;
    const mapMatch = findDialogueMapEntryForSegment(segment, bucket, usedEntries, paragraphs, source);
    if (mapMatch === null) return segment;

    if (mapMatch.consumedIndex !== undefined) usedEntries.add(mapMatch.consumedIndex);

    const mapEntry = mapMatch.entry;
    const speaker = resolveMapDisplaySpeaker(mapEntry.speaker, source);
    const focusSpeaker = resolveMapKnownSpeaker(mapEntry.focus, source);
    const displaySpeaker = resolveAnonymousMapSpeechSpeaker(mapEntry, speaker, focusSpeaker);
    const role = resolveMappedSegmentRole(mapEntry, displaySpeaker, source);
    const mappedSpeaker = normalizeSpeakerForResolvedRole(displaySpeaker, role, source);
    const mappedFocusSpeaker =
      role.kind === 'narration' ? (focusSpeaker ?? resolveMapKnownSpeaker(mapEntry.speaker, source)) : focusSpeaker;

    return withEmotion({
      ...segment,
      kind: role.kind,
      side: role.side,
      speaker: mappedSpeaker,
      focusSpeaker: mappedFocusSpeaker,
      speakerSource: 'map',
      mapAnchor: mapEntry.anchor,
      mapKind: mapEntry.kind,
    }, mapEntry.kind === 'speech' && mappedSpeaker ? mapEntry.mood : undefined);
  });
}

type RgbParagraph = ReturnType<typeof parseRgbText>;

function isChatSpokenSegment(part: DialogueSegment) {
  return part.kind !== 'narration' && !/(?:-prequote(?:-action)?-|-tail-)/.test(part.id);
}

function buildChatParagraphs(
  original: RgbParagraph,
  segments: DialogueSegment[],
  source: ParserSource,
): DialogueSegment[] {
  const group = segments.filter(segment => !isDisplayNoiseSegment(segment));
  const first = group[0];
  if (!first) return [];
  if (first.presentation === 'cameo') return [{ ...first, id: `chat-${first.sourceIndex}-0` }];

  const spokenCount = group.reduce((count, part) => count + (isChatSpokenSegment(part) ? 1 : 0), 0);
  if (spokenCount === 0) {
    return [{ ...first, ...original, id: `chat-${first.sourceIndex}-0`, kind: 'narration', side: 'center', speaker: null }];
  }
  if (group.length === 1 && spokenCount === 1) {
    return [{ ...first, ...original, id: `chat-${first.sourceIndex}-0` }];
  }

  // 同自然段内同时出现旁白与台词（或多位说话人台词）时，拆分为独立的旁白条与角色台词气泡。
  const rows: DialogueSegment[] = [];
  let cursor = 0;
  let pendingNarration: DialogueSegment | null = null;
  let pendingNarrationParts: string[] = [];

  const flushPendingNarration = () => {
    if (!pendingNarration || pendingNarrationParts.length === 0) {
      pendingNarration = null;
      pendingNarrationParts = [];
      return;
    }
    const mergedText = pendingNarrationParts.join('').trim();
    if (mergedText.length > 0) {
      let rgbSpans = pendingNarration.rgbSpans;
      if (original.rgbSpans.length > 0) {
        const projection = projectRgbSpans(original.text, original.rgbSpans, mergedText, cursor);
        cursor = projection.end;
        rgbSpans = projection.rgbSpans.length > 0 ? projection.rgbSpans : undefined;
      }
      rows.push({
        ...pendingNarration,
        id: `chat-${first.sourceIndex}-${rows.length}`,
        kind: 'narration',
        side: 'center',
        speaker: null,
        text: mergedText,
        rgbSpans,
      });
    }
    pendingNarration = null;
    pendingNarrationParts = [];
  };

  for (const part of group) {
    const partText = part.text.trim();
    if (!partText) continue;
    if (!isChatSpokenSegment(part)) {
      pendingNarration ??= part;
      pendingNarrationParts.push(partText);
      continue;
    }
    flushPendingNarration();
    let rgbSpans = part.rgbSpans;
    if (original.rgbSpans.length > 0) {
      const projection = projectRgbSpans(original.text, original.rgbSpans, partText, cursor);
      cursor = projection.end;
      rgbSpans = projection.rgbSpans.length > 0 ? projection.rgbSpans : undefined;
    }
    rows.push({
      ...part,
      id: `chat-${first.sourceIndex}-${rows.length}`,
      text: partText,
      rgbSpans,
    });
  }
  flushPendingNarration();

  return rows.length > 0
    ? rows
    : [{ ...first, ...original, id: `chat-${first.sourceIndex}-0`, kind: 'narration', side: 'center', speaker: null }];
}

function createParserSource(
  input: DialogueSource,
  map: DialogueMapEntry[],
  names = createSpeakerCandidates(input),
): ParserSource {
  const source: ParserSource = {
    ...input,
    dialogueMap: map,
    speakerInferenceMode: map.some(entry => entry.kind === 'speech') ? 'conservative' : input.speakerInferenceMode,
    names,
    resolvedNames: new Map(),
    lookups: new Map(),
    quotes: new Map(),
    speechQuotes: new Map(),
    segmentQuotes: new WeakMap(),
    entriesByParagraph: new Map(),
    chatSpeakers: new Map(),
  };
  map.forEach((entry, entryIndex) => {
    const number = getDialogueMapParagraphNumber(entry) ?? 0;
    const indexed = { entry, entryIndex, anchor: normalizeMapAnchorText(entry.anchor) };
    const bucket = source.entriesByParagraph.get(number);
    if (bucket) bucket.push(indexed);
    else source.entriesByParagraph.set(number, [indexed]);
    if (number && entry.kind === 'speech' && entry.speaker) {
      const name = resolveMapDisplaySpeaker(entry.speaker, source) ?? entry.speaker;
      const speakers = source.chatSpeakers.get(number);
      if (speakers) speakers.add(name);
      else source.chatSpeakers.set(number, new Set([name]));
    }
  });
  return source;
}

interface ParagraphState {
  recentSpeaker: string | null;
  recentDistance: number;
  previousSpeaker: string | null;
  previousIndex: number | null;
  previousMapped: boolean;
  lastClean: DialogueSegment | null;
  voice: DialogueSegment | null;
  group: DialogueSegment[];
  groupLength: number;
  groupFocus: string | null;
}

function initialState(): ParagraphState {
  return {
    recentSpeaker: null,
    recentDistance: Infinity,
    previousSpeaker: null,
    previousIndex: null,
    previousMapped: false,
    lastClean: null,
    voice: null,
    group: [],
    groupLength: 0,
    groupFocus: null,
  };
}

function flushNarration(out: DialogueSegment[], state: ParagraphState) {
  if (!state.group.length) return;
  out.push(mergeNarrationGroup(state.group, state.groupFocus));
  state.group = [];
  state.groupLength = 0;
  state.groupFocus = null;
}

function appendNarration(
  out: DialogueSegment[],
  state: ParagraphState,
  segment: DialogueSegment,
  source: ParserSource,
) {
  if (!isMergeableShortNarration(segment, source)) {
    flushNarration(out, state);
    out.push(segment);
    return;
  }
  const length = getCompactTextLength(segment.text);
  const focus = segment.focusSpeaker ?? null;
  if (
    state.groupLength + length > DISPLAY_NARRATION_GROUP_MAX_CHARS ||
    (focus !== null && state.groupFocus !== null && focus !== state.groupFocus)
  )
    flushNarration(out, state);
  state.group = [...state.group, segment];
  state.groupLength += length;
  state.groupFocus ??= focus;
  if (state.group.length === DISPLAY_NARRATION_GROUP_MAX_SEGMENTS) flushNarration(out, state);
}

function appendDisplaySegments(
  out: DialogueSegment[],
  state: ParagraphState,
  segments: DialogueSegment[],
  rgb: RgbParagraph,
  source: ParserSource,
) {
  let cursor = 0;
  for (let segment of segments) {
    if (
      isDisplayNoiseSegment(segment) ||
      (state.lastClean && canMergeTrailingAttributionIntoSpeech(state.lastClean, segment, source))
    )
      continue;
    state.lastClean = segment;
    if (segment.presentation !== 'cameo' && rgb.rgbSpans.length) {
      const projection = projectRgbSpans(rgb.text, rgb.rgbSpans, segment.text, cursor);
      cursor = projection.end;
      if (projection.rgbSpans.length) segment = { ...segment, rgbSpans: projection.rgbSpans };
    }
    if (state.voice && canMergeVoiceContinuedSpeech(state.voice, segment, source)) {
      state.voice = mergeVoiceContinuation(state.voice, segment);
    } else {
      if (state.voice) appendNarration(out, state, state.voice, source);
      state.voice = segment;
    }
  }
}

function finishDisplay(out: DialogueSegment[], state: ParagraphState, source: ParserSource) {
  if (state.voice) appendNarration(out, state, state.voice, source);
  flushNarration(out, state);
}

function firstPass(
  paragraphs: string[],
  index: number,
  cameo: string | undefined,
  source: ParserSource,
  state: ParagraphState,
) {
  if (cameo !== undefined) {
    return cameo
      ? [
          withEmotion({
            id: `segment-${index}-tucao`,
            kind: 'npc',
            side: 'center',
            speaker: TUCAO_SPEAKER,
            focusSpeaker: null,
            speakerSource: 'tucao',
            presentation: 'cameo',
            ...parseRgbText(cameo),
            sourceIndex: index,
            ...(hasDialogueMapEntries(source) ? {} : { mapAnchor: null, mapKind: null }),
          }),
        ]
      : [];
  }
  const paragraph = paragraphs[index];
  const conservative = shouldUseConservativeSpeakerInference(source);
  const mapped = hasDialogueMapForSourceParagraph(source, index);
  const carried =
    !conservative && !mapped && state.recentDistance <= SPEAKER_CARRY_MAX_PARAGRAPHS ? state.recentSpeaker : null;
  const segments =
    createWholeParagraphMapSpeechSegment(paragraph, index, source) ??
    splitParagraph(
      paragraph,
      index,
      source,
      paragraphs.slice(index + 1, index + 1 + QUOTE_ATTRIBUTION_LOOKAHEAD_PARAGRAPHS),
      carried,
      conservative || mapped,
    );
  if (conservative) return segments;
  let recent = findLastStableExplicitSpeaker(segments, source);
  if (recent === null) {
    const actor = inferParagraphActorSpeaker(paragraph, source, carried);
    if (actor !== null && isStableContextSpeaker(actor, source)) recent = actor;
  }
  if (recent !== null) {
    state.recentSpeaker = recent;
    state.recentDistance = 0;
  } else state.recentDistance++;
  return segments;
}

function readParagraph(tagged: string): RgbParagraph {
  return tagged.includes('<') ? parseRgbText(tagged) : { text: tagged, rgbSpans: [] };
}

function prepareContent(raw: string) {
  const cameo = maskTucaoBlocks(raw);
  const tagged = raw.includes('<')
    ? normalizeText(cameo.content)
    : raw
        .replace(/\r\n/g, '\n')
        .replace(/\u00a0/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
  const visible = stripRgbTags(tagged);
  return {
    tagged: tagged
      .split(/\n(?:[ \t]*\n)+/)
      .map(text => text.trim())
      .filter(Boolean),
    cameos: cameo.blocks,
    visible,
    hash: hashContent(cameo.blocks.size ? raw : visible),
  };
}

function parseParagraphAt(
  index: number,
  paragraphs: string[],
  rgb: RgbParagraph,
  cameo: string | undefined,
  source: ParserSource,
  state: ParagraphState,
  evidence: ParagraphEvidence[],
  out: DialogueSegment[],
  chat: DialogueSegment[],
) {
  const original = firstPass(paragraphs, index, cameo, source, state);
  const mapped = applyDialogueMapToSegments(original, index, source, paragraphs);
  const resolved = resolveSegmentsWithEvidence(mapped, paragraphs, evidence, source, state);
  appendDisplaySegments(out, state, resolved, rgb, source);
  const rows = buildChatParagraphs(rgb, resolved, source);
  if (rows.length > 0) chat.push(...rows);
}

function result(
  source: DialogueSource,
  hash: number,
  segments: DialogueSegment[],
  chatParagraphs: DialogueSegment[],
): DialogueSplitResult {
  return {
    segments,
    chatParagraphs,
    sourceMessageId: source.messageId,
    sourceContentHash: 'bp-' + (hash >>> 0).toString(16),
    knownCharacters: source.knownCharacters,
  };
}

export function splitDialogueSource(source: DialogueSource): DialogueSplitResult {
  const content = prepareContent(source.content);
  const parser = createParserSource(
    source,
    calibrateDialogueMapEntriesForSource(source.dialogueMap ?? [], content.visible),
  );
  const rgb = content.tagged.map(readParagraph);
  const paragraphs = rgb.map(part => part.text);
  const state = initialState();
  const evidence: ParagraphEvidence[] = [];
  const out: DialogueSegment[] = [];
  const chat: DialogueSegment[] = [];
  for (let i = 0; i < paragraphs.length; i++) {
    parseParagraphAt(i, paragraphs, rgb[i], content.cameos.get(paragraphs[i]), parser, state, evidence, out, chat);
  }
  finishDisplay(out, state, parser);
  return result(source, content.hash, out, chat);
}

type StreamInput = Omit<DialogueSource, 'content'> & { content?: string };
type StreamUpdate = Partial<Omit<DialogueSource, 'id' | 'messageId' | 'content'>>;

function sameNames(left: string[], right: string[]) {
  return left.length === right.length && left.every((value, i) => value === right[i]);
}

function firstMapChange(before: DialogueMapEntry[], after: DialogueMapEntry[]) {
  if (!before.length || !after.length) return before.length === after.length ? Infinity : 0;
  let from = Infinity;
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const a = before[i],
      b = after[i];
    if (
      a &&
      b &&
      a.i === b.i &&
      a.p === b.p &&
      a.anchor === b.anchor &&
      a.kind === b.kind &&
      a.mood === b.mood &&
      a.speaker === b.speaker &&
      a.focus === b.focus
    )
      continue;
    if (a) from = Math.min(from, (getDialogueMapParagraphNumber(a) ?? 1) - 1);
    if (b) from = Math.min(from, (getDialogueMapParagraphNumber(b) ?? 1) - 1);
  }
  return from;
}

/**
 * append 接收新增原文，replace 从指定 UTF-16 位置换掉余文，finish 返回当前完整快照。
 * 可随更新传入新的角色表或映射。按正文发现角色时，可提供与整篇解析一致的取名函数。
 */
export function createIncrementalDialogueSplitter(
  initial: StreamInput,
  knownCharactersForContent?: (text: string) => string[],
) {
  let input: DialogueSource = { ...initial, content: '' };
  let parser: ParserSource | undefined;
  let names: string[] = [],
    aliases: string[] = [];
  let plain = true,
    tailStart = 0,
    sealed = 0;
  let hash = 5381,
    visibleHash = 5381,
    started = false,
    lineFeeds = 0;
  let snapshot: DialogueSplitResult | undefined;

  const tagged: string[] = [];
  const paragraphs: string[] = [];
  const rgb: RgbParagraph[] = [];
  const cameos: (string | undefined)[] = [];
  const out: DialogueSegment[] = [];
  const chat: DialogueSegment[] = [];
  const evidence: ParagraphEvidence[] = [];
  const marks = [{ state: initialState(), out: 0, chat: 0 }];
  const lookahead: boolean[] = [];

  function updateParagraphs(from: number, next: string[], blocks?: Map<string, string>) {
    let dirty = Infinity;
    for (let j = 0; j < next.length; j++) {
      const i = from + j;
      const changed = tagged[i] !== next[j];
      const part = changed ? readParagraph(next[j]) : rgb[i];
      const cameo = blocks?.get(part.text);
      if (changed || cameo !== cameos[i]) {
        dirty = Math.min(dirty, i);
        tagged[i] = next[j];
        paragraphs[i] = part.text;
        rgb[i] = part;
        cameos[i] = cameo;
      }
    }
    const length = from + next.length;
    if (length < tagged.length) dirty = Math.min(dirty, length);
    tagged.length = paragraphs.length = rgb.length = cameos.length = length;
    return dirty;
  }

  function appendPlain(delta: string) {
    for (let i = 0; i < delta.length; i++) {
      const code = delta.charCodeAt(i);
      const space = /\s/.test(delta[i]);
      if (!started && space) continue;
      started = true;
      lineFeeds = code === 10 ? lineFeeds + 1 : 0;
      if (lineFeeds > 2) continue;
      hash = updateHash(hash, code);
      if (!space) visibleHash = hash;
    }
    const tail = input.content.slice(tailStart);
    const next: string[] = [];
    const from = sealed;
    let start = 0;
    for (const match of tail.matchAll(/\n(?:[ \t]*\n)+/g)) {
      const paragraph = tail.slice(start, match.index).trim();
      if (paragraph) next.push(paragraph);
      start = match.index + match[0].length;
    }
    sealed += next.length;
    tailStart += start;
    const last = tail.slice(start).trim();
    if (last) next.push(last);
    return updateParagraphs(from, next);
  }

  function publish(delta: string, update?: StreamUpdate, replaceFrom?: number) {
    const edit = replaceFrom !== undefined;
    const content = (edit ? input.content.slice(0, replaceFrom) : input.content) + delta;
    input = { ...input, ...update, content };
    if (knownCharactersForContent && !update?.knownCharacters)
      input.knownCharacters = knownCharactersForContent(content);
    if (edit) {
      plain = true;
      tailStart = sealed = lineFeeds = 0;
      hash = visibleHash = 5381;
      started = false;
    }
    const added = edit ? content : delta;
    plain = plain && !/[<\r\u00a0]/.test(added);
    let dirty: number;
    let visible: string;
    if (plain) {
      dirty = appendPlain(added);
      visible = input.dialogueMap?.length ? content.replace(/\n{3,}/g, '\n\n').trim() : '';
    } else {
      const prepared = prepareContent(content);
      dirty = updateParagraphs(0, prepared.tagged, prepared.cameos);
      visible = prepared.visible;
      visibleHash = prepared.hash;
    }

    // 一个后到的全名可以激活早先的单字简称。段界重复或全局偏移也可以撤销已生效的映射。
    const rosterChanged =
      !parser ||
      !sameNames(names, input.knownCharacters) ||
      !sameNames(aliases, input.userAliases) ||
      parser.primaryUserName !== input.primaryUserName;
    const map = calibrateDialogueMapEntriesForSource(input.dialogueMap ?? [], visible);
    const mapFrom = firstMapChange(parser?.dialogueMap ?? [], map);
    const mode = map.some(entry => entry.kind === 'speech') ? 'conservative' : input.speakerInferenceMode;
    if (!parser || rosterChanged || mode !== parser.speakerInferenceMode || mapFrom < Infinity) {
      if (rosterChanged || mode !== parser?.speakerInferenceMode) dirty = 0;
      else dirty = Math.min(dirty, mapFrom);
      if (rosterChanged) {
        names = input.knownCharacters.slice();
        aliases = input.userAliases.slice();
      }
      parser = createParserSource(
        input,
        map.map(entry => ({ ...entry })),
        rosterChanged ? undefined : parser?.names,
      );
    } else {
      parser.resolvedNames.clear();
      parser.lookups.clear();
      parser.quotes.clear();
      parser.speechQuotes.clear();
      parser.segmentQuotes = new WeakMap();
    }
    if (dirty < Infinity) {
      dirty = Math.min(dirty, paragraphs.length, marks.length - 1);
      for (let i = Math.max(0, dirty - QUOTE_ATTRIBUTION_LOOKAHEAD_PARAGRAPHS); i < dirty; i++) {
        if (lookahead[i]) {
          dirty = i;
          break;
        }
      }
      const mark = marks[dirty];
      const state = { ...mark.state };
      out.length = mark.out;
      chat.length = mark.chat;
      evidence.length = Math.min(dirty, evidence.length);
      marks.length = dirty + 1;
      lookahead.length = dirty;
      for (let i = dirty; i < paragraphs.length; i++) {
        parseParagraphAt(i, paragraphs, rgb[i], cameos[i], parser, state, evidence, out, chat);
        const firstQuote = findQuoteMatches(paragraphs[i], parser)[0];
        lookahead.push(!!firstQuote && isStandaloneQuoteMatch(paragraphs[i], firstQuote));
        marks.push({ state: { ...state }, out: out.length, chat: chat.length });
      }
    }
    const display = out.slice();
    finishDisplay(display, { ...marks[marks.length - 1].state }, parser);
    snapshot = result(input, visibleHash, display, chat.slice());
    return snapshot;
  }

  if (initial.content) publish(initial.content);
  return {
    append: (delta: string, update?: StreamUpdate) => publish(delta, update),
    replace: (fromOffset: number, text: string, update?: StreamUpdate) => publish(text, update, fromOffset),
    finish: () => snapshot ?? publish(''),
  };
}
