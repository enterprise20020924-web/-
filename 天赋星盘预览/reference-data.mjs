export const WORLD = { width: 1400, height: 920, x: 700, y: 460 };
export const BRANCHES = [
  ['offense','攻势星轨','锋芒象限','#f0b36a','#ffd28e','I'],
  ['defense','守御星轨','守望象限','#8cc8fa','#c2e7ff','III'],
  ['rhythm','韵律星轨','流光象限','#5ee2d2','#a0f7ec','II'],
  ['campus','校园星轨','学园象限','#c3a0ff','#e3d0ff','IV'],
  ['apex','极星交汇','双极星枢','#7ce9ff','#d8fbff',''],
].map(([id,name,constellation,color,highlight,numeral])=>({id,name,constellation,color,highlight,numeral}));
export const RANK_TIERS = ['无段位','D','C','B','A','S','SS','SSS'].map((rank,i)=>({rank,minLevel:[1,10,20,30,40,60,80,100][i]}));
export const STAT_META = Object.fromEntries([
  ['power','性斗力','','sword','基础性斗力加成'],['powerPercent','性斗力','%','sword','基础性斗力成算'],
  ['defense','忍耐力','','shield','基础忍耐力加成'],['defensePercent','忍耐力','%','shield','基础忍耐力成算'],
  ['stamina','最大耐力','','wave','最大耐力加成'],['charm','魅力','','flower','魅力加成'],['luck','幸运','','star','幸运加成'],
  ['crit','暴击率','%','eye','暴击率加成'],['dodge','闪避率','%','wing','闪避率加成'],
  ['pleasure','最大快感','','heart','最大快感加成'],['finalDamagePercent','独立最终伤害','%','sword','星盘独立终伤'],
  ['critDamagePercent','暴击伤害','%','spark','暴击伤害加成'],['accuracy','技能命中','%','eye','技能命中加成'],
  ['suppressionBreak','越级破压','%','lance','越级压制削减'],['finalReductionPercent','独立受击减伤','%','shield','星盘独立减伤'],
  ['debuffResist','敏感与持续快感抗性','%','ward','敏感持续抗性'],['turnStaminaRegen','回合自然回耐','%','pulse','回合自然回耐加成'],
  ['partialDodgeBonus','部分闪避额外减伤','%','feather','部分闪避减伤加成'],['dialogueStaminaRecovery','对话体力恢复','%','tea','对话回复耐力加成'],
  ['dialoguePleasureRelief','对话快感缓释','%','moon','对话降低快感加成'],['shopDiscount','商店消费折扣','%','coin','星盘商店折扣'],
  ['creditRewardBonus','任务与打工信用点','%','briefcase','任务打工信用点加成'],
].map(([id,name,unit,icon,key])=>[id,{name,unit,icon,key}]));

const tracks = [
  ['of','offense',[
    ['锐势 · Ⅰ','finalDamagePercent',2],['洞察 · Ⅰ','accuracy',4],['锋芒 · Ⅰ','critDamagePercent',6],['锐势 · Ⅱ','finalDamagePercent',2],
    ['锋芒 · Ⅱ','critDamagePercent',6],['洞察 · Ⅱ','accuracy',4],['锐势 · Ⅲ','finalDamagePercent',3],['锋芒 · Ⅲ','critDamagePercent',6],
    ['锐势 · Ⅳ','finalDamagePercent',3],['破压','suppressionBreak',20],
  ]],
  ['df','defense',[
    ['凝心 · Ⅰ','pleasure',20],['固守 · Ⅰ','finalReductionPercent',2],['凝心 · Ⅱ','pleasure',30],['清明 · Ⅰ','debuffResist',10],
    ['凝心 · Ⅲ','pleasure',40],['固守 · Ⅱ','finalReductionPercent',3],['凝心 · Ⅳ','pleasure',45],['清明 · Ⅱ','debuffResist',10],
    ['凝心 · Ⅴ','pleasure',55],['固守 · Ⅲ','finalReductionPercent',4],
  ]],
  ['rh','rhythm',[
    ['蓄息 · Ⅰ','stamina',20],['轻身 · Ⅰ','dodge',3],['蓄息 · Ⅱ','stamina',30],['回潮 · Ⅰ','turnStaminaRegen',1.5],
    ['蓄息 · Ⅲ','stamina',40],['轻身 · Ⅱ','dodge',3],['蓄息 · Ⅳ','stamina',45],['回潮 · Ⅱ','turnStaminaRegen',1.5],
    ['蓄息 · Ⅴ','stamina',55],['卸力','partialDodgeBonus',5],
  ]],
  ['cp','campus',[
    ['仪态 · Ⅰ','charm',12],['吉兆 · Ⅰ','luck',12],['休憩','dialogueStaminaRecovery',25],['调息','dialoguePleasureRelief',25],
    ['仪态 · Ⅱ','charm',16],['吉兆 · Ⅱ','luck',16],['议价','shopDiscount',6],['勤工','creditRewardBonus',10],
    ['仪态 · Ⅲ','charm',20],['吉兆 · Ⅲ','luck',20],
  ]],
];
const descriptions = {
  accuracy:'技能命中率提高 {v}%。', suppressionBreak:'敌方越级等级压制减伤降低 {v}%。',
  finalReductionPercent:'最终受到的快感伤害降低 {v}%。', debuffResist:'受到的「敏感」与持续快感效果降低 {v}%。',
  turnStaminaRegen:'每回合自然回耐额外提高 {v}% 最大耐力。', partialDodgeBonus:'部分闪避的快感伤害减免由 50% 提升至 55%。',
  dialogueStaminaRecovery:'每次对话自然回复的体力提高 {v}%。', dialoguePleasureRelief:'每次对话自然降低的快感提高 {v}%。',
  shopDiscount:'商店所有商品价格降低 {v}%。', creditRewardBonus:'任务与打工获得的天海信用点提高 {v}%。',
};
const perks = {
  'gold-of':['余波蚀防','D','comet','单段伤害触及 40% 快感上限时，给目标附加 1 层「敏感」（+10%，2 回合），并削减其 5% 当前耐力。'],
  'gold-df':['稳态护心','D','shield','自身快感高于 60% 时，受到的最终快感伤害额外降低 8%。'],
  'gold-rh':['以柔克刚','D','wing','触发部分闪避时，立即回复 5% 最大耐力并降低 3% 最大快感的快感。'],
  'gold-cp':['学园积淀','D','bloom','获取的新增经验额外 +15%（可与「经验丰富」叠加，不改变经验曲线与 AI 单轮上限）。'],
  'red-of':['连势追击','C','sword','每累计命中 3 次，追加一次 35% 基础伤害的独立追击（每回合至多 1 次）。'],
  'red-df':['守心一线','B','crest','每场战斗一次，快感首次将达 100% 时锁在 95%，且本回合剩余伤害降低 30%。'],
  'red-rh':['蓄势调息','C','orbit','待机时额外降低 8% 最大快感的快感，并使下个主动技能耐力消耗降低 30%。'],
  'red-cp':['魅影气运','B','flower','魅力高于对手时最终伤害 +8%；超出 100% 的溢出暴击率按 1:1 转为暴击伤害（最高 +30%）。'],
  'blue-west':['破势反压','A','lance','无视对手 30% 越级等级压制减伤；每累计受击 3 次，下次攻击必中且最终伤害 +15%。'],
  'blue-east':['星轨演算','S','constellation','每连续使用 2 种不同主动技能，随机 1 个冷却中技能减少 1 回合冷却（每回合至多 1 次）。'],
};
export const NODE_COST_TIERS = [
  {tier:1,name:'内环星轨',maxStatDepth:3,majorTier:'gold',statCost:1,majorCost:3},
  {tier:2,name:'中环星轨',maxStatDepth:5,majorTier:'red',statCost:2,majorCost:5},
  {tier:3,name:'外环星轨',maxStatDepth:Infinity,majorTier:'blue',statCost:3,majorCost:8},
];
const layout = [
  ['01',['origin'],  {of:[597,357], df:[597,563], rh:[803,357], cp:[803,563]}],
  ['02',['01'],      {of:[633,227], df:[633,693], rh:[767,227], cp:[767,693]}],
  ['03',['01'],      {of:[467,393], df:[467,527], rh:[933,393], cp:[933,527]}],
  ['04',['02'],      {of:[485,160], df:[490,755], rh:[915,158], cp:[912,755]}],
  ['gold',['02','03'],{of:[518,278], df:[518,642], rh:[882,278], cp:[882,642]}],
  ['05',['04','gold'],{of:[375,215], df:[375,745], rh:[1030,195],cp:[1025,735]}],
  ['06',['gold'],    {of:[365,315], df:[360,620], rh:[1045,308],cp:[1038,615]}],
  ['07',['05'],      {of:[280,155], df:[275,770], rh:[1135,142],cp:[1130,765]}],
  ['08',['06'],      {of:[255,290], df:[260,635], rh:[1150,282],cp:[1148,635]}],
  ['red',['07','08'],{of:[180,210], df:[185,710], rh:[1228,200],cp:[1222,705]}],
  ['09',['08','red'],{of:[175,345], df:[175,575], rh:[1225,345],cp:[1225,575]}],
  ['10',['07','red'],{of:[245,78],  df:[350,840], rh:[1080,72], cp:[1068,838]}],
];
export const NODES = [{id:'origin',name:'初始命星',kind:'origin',icon:'origin',x:WORLD.x,y:WORLD.y,cost:0,costTier:0,depth:0,requires:[],text:''}];
function addNode(base, stat) {
  const node={...base,requires:[],requireMode:'any'};
  if(stat){
    const [name,key,value]=stat, meta=STAT_META[key];
    const text=descriptions[key]?.replace('{v}',value) ?? `${meta.name}提高 ${value}${meta.unit}。`;
    NODES.push({...node,kind:'stat',name,icon:meta.icon,bonuses:{[key]:value},text});
  } else {
    const [name,requiredRank,icon,text]=perks[node.id];
    NODES.push({...node,kind:'passive',name,requiredRank,icon,text});
  }
}
function trackId(prefix,key) {
  if(key==='origin') return key;
  return key==='gold'||key==='red' ? `${key}-${prefix}` : prefix+key;
}
for(const [prefix,branch,stats] of tracks){
  for(const [key,,positions] of layout){
    const [x,y]=positions[prefix], stat=stats[Number(key)-1];
    addNode({id:trackId(prefix,key),branch,x,y,...(!stat&&{majorTier:key})},stat);
  }
}
addNode({id:'blue-west',branch:'apex',majorTier:'blue',x:92,y:460});
addNode({id:'blue-east',branch:'apex',majorTier:'blue',x:1308,y:460});
export const NODE_MAP=Object.fromEntries(NODES.map(n=>[n.id,n]));
export const EDGES=[];
function connect(from,to,bends=[],bridge=false) {
  const branch=bridge ? 'apex' : NODE_MAP[to].branch;
  EDGES.push({id:`${from}~${to}`,from,to,branch,bends,bridge});
  if(from!=='origin') NODE_MAP[from].requires.push(to);
  NODE_MAP[to].requires.push(from);
}
for(const [prefix] of tracks){
  for(const [key,neighbors] of layout){
    for(const neighbor of neighbors) connect(trackId(prefix,neighbor),trackId(prefix,key));
  }
}
connect('of02','rh02',[[700,214]],true);
connect('df02','cp02',[[700,706]],true);
connect('of03','df03',[[454,460]],true);
connect('rh03','cp03',[[946,460]],true);
connect('of09','blue-west');
connect('df09','blue-west');
connect('rh09','blue-east');
connect('cp09','blue-east');
export const ENTRY_IDS=EDGES.filter(edge=>edge.from==='origin').map(edge=>edge.to);
const queue=[NODE_MAP.origin];
for(let i=0;i<queue.length;i++){
  const current=queue[i];
  for(const id of current.id==='origin'?ENTRY_IDS:current.requires){
    const neighbor=NODE_MAP[id];
    if(neighbor.depth!==undefined) continue;
    neighbor.depth=current.depth+1;
    queue.push(neighbor);
  }
}
for(const node of NODES){
  if(node.kind==='origin') continue;
  const stat=node.kind==='stat';
  const tier=NODE_COST_TIERS.find(t=>stat ? node.depth<=t.maxStatDepth : node.majorTier===t.majorTier);
  node.costTier=tier.tier;
  node.cost=stat?tier.statCost:tier.majorCost;
}
export const DEFAULT_UNLOCKED=['origin','of01','of02','gold-of'];
export const KIND_NAMES={origin:'命星',stat:'属性节点',skill:'主动技能',passive:'核心被动'};
export const STORAGE_KEY='amami:talent-astrolabe-reference-preview:v2';
export const LEARNABLE_COUNT=NODES.length-1;
export const MAJOR_COUNT=NODES.filter(n=>n.kind==='passive').length;
