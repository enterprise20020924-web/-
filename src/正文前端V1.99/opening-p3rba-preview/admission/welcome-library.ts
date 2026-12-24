// 欢迎页“填报资料室”的文案，沿用旧版开局的内容与发布入口。
export interface WelcomeLibraryEntry {
  id: string;
  title: string;
  caption: string;
  icon: 'heart' | 'sliders' | 'check' | 'help';
}

export const WELCOME_LIBRARY: WelcomeLibraryEntry[] = [
  { id: 'credits', title: '制作信息', caption: '作者与发布入口', icon: 'heart' },
  { id: 'models', title: '已测试模型', caption: '模型与预设搭配', icon: 'sliders' },
  { id: 'prepare', title: '准备事项', caption: '开始前逐项确认', icon: 'check' },
  { id: 'faq', title: '常见问题', caption: '使用帮助与排查', icon: 'help' },
];

export const WELCOME_CREDITS = {
  intro:
    '你好，这里是前端作者“𝒱𝒾𝓃”，本卡由“芙芙可爱捏”，“𝒱𝒾𝓃”与“114514·Remilia”共同创作，仅在类脑与旅程免费发布/更新。',
  links: [
    { label: '类脑发布帖', href: 'https://discord.com/channels/1134557553011998840/1423668401422729452' },
    { label: '旅程发布帖', href: 'https://discord.com/channels/1291925535324110879/1415162247139037304' },
  ],
};

export const WELCOME_MODELS = ['Claude opus 4.6: Ny/Mur鹿鹿预设', 'Gemini 3.1 pro: Izumi'];

export const WELCOME_PREPARATIONS = [
  { text: '酒馆助手与提示词模板已安装并更新到', emphasis: '最新版本', rest: '' },
  { text: '酒馆助手渲染已开启，且小白x渲染已关闭', emphasis: '', rest: '' },
  { text: '开梯子！开梯子！开梯子！', emphasis: '', rest: '' },
  { text: '世界书有COT，请自行缝进预设；帖子内看标注有教程，不行去答疑区问。', emphasis: '', rest: '' },
];

export const WELCOME_FAQ = [
  {
    q: '我为什么看不到前端？',
    a: '如果你确保开了梯子的话，那就是你网络太差了。去正则把 正文UI/并行事件UI/选项UI/变量更新UI/战斗UI/开局美化 一共6个正则关闭，并拉到局部正则最下面开启对应的6个备用正则。',
  },
  { q: '我为什么找不到状态栏？', a: '状态栏现在通过屏幕上的小手机悬浮球开启，拖到顺手的位置后会记住。' },
  { q: '世界书好多灰色条目，需要开吗？', a: '别动，不需要开。' },
  {
    q: '不同的难度有什么影响？会不会很难啊？',
    a: '难度直接影响开局点数，升级所需经验与敌人数值，会直接大幅度影响体验。',
  },
  {
    q: '我为什么无法进入性斗？我需要从哪里进入性斗？',
    a: '请确保你的选项UI的外观与其他UI一致，如果不一致就说明你的正则冲突了，其他的选项正则把我的正则覆盖掉了，请自行寻找查找正则表达式带<option>的全局/预设正则并关闭。（正文UI同理，但正文UI没那么重要）',
  },
  {
    q: '为什么我看不到立绘/cg？',
    a: '所有立绘与cg皆在性斗中查看，部分角色暂无cg。想知道哪些角色有cg可以自行在对应帖子下查找。',
  },
  {
    q: '为什么明明AI更新了xxx变量，我却没有在状态栏中看到？',
    a: '绝大部分变量不由AI管理也不能管理，皆有脚本操控。对于目前AI可影响的变量请自行查看“Zod 变量结构”脚本。',
  },
  { q: '为什么AI说的和我的状态栏不一样？', a: '以状态栏为主，AI会口胡。' },
  { q: '更新后需要重开吗？', a: '不需要，只需要重新读取一遍初始变量即可。' },
];

export const WELCOME_FLOW = [
  { index: '01', title: '选择身份', caption: '从空白档案或预设角色开始', icon: 'users' },
  { index: '02', title: '填写档案', caption: '资料、身体、点数与特长', icon: 'file' },
  { index: '03', title: '确认入学', caption: '核对学籍卡后提交', icon: 'stamp' },
] as const;
