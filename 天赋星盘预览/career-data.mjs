// First interactive layout draft, inspired by Shizuya's existing light/dark constitution.
// These node names and effects are proposals, not battle skills imported from the main game.
export const CAREER_PROFILE = {
  id:'shizuya', name:'小夜月静夜', romanName:'SHIZUYA / AMAMI',
  profession:'光暗魔装', subtitle:'光与暗交融的魔法少女',
};
export const CAREER_STORAGE_KEY='amami:career-talents:shizuya:v1';
const outer=(angle)=>({x:450+312*Math.cos(angle*Math.PI/180),y:450+312*Math.sin(angle*Math.PI/180),angle});
export const CAREER_NODES=[
  {id:'light-awakening',name:'月辉初醒',kind:'passive',branch:'light',icon:'bloom',x:348,y:348,rank:'D',cost:3,requires:[],text:'进入战斗时获得一次月辉守护，使首次受到的伤害降低 10%。'},
  {id:'shadow-awakening',name:'影月初醒',kind:'passive',branch:'shadow',icon:'sword',x:552,y:348,rank:'D',cost:3,requires:[],text:'进入战斗后的首次主动攻击，伤害提高 5%。'},
  {id:'moon-reserve',name:'月光积蓄',kind:'stat',branch:'light',icon:'wave',...outer(-105),rank:'C',cost:2,requires:['light-guard'],text:'最大耐力提高 4。',bonuses:{stamina:4}},
  {id:'light-guard',name:'流光护身',kind:'stat',branch:'light',icon:'shield',...outer(225),rank:'D',cost:1,requires:['light-awakening'],text:'忍耐力提高 2。',bonuses:{defense:2}},
  {id:'moon-step',name:'银月步伐',kind:'stat',branch:'light',icon:'wing',...outer(195),rank:'D',cost:1,requires:['light-guard'],text:'闪避率提高 1%。',bonuses:{dodge:1}},
  {id:'night-vigil',name:'守夜决意',kind:'stat',branch:'light',icon:'crest',...outer(165),rank:'C',cost:2,requires:['moon-step'],text:'忍耐力成算提高 2%。',bonuses:{defensePercent:2}},
  {id:'moon-shelter',name:'月下庇护',kind:'stat',branch:'light',icon:'shield',...outer(135),rank:'C',cost:2,requires:['night-vigil'],text:'忍耐力提高 2。',bonuses:{defense:2}},
  {id:'quiet-sanctuary',name:'静夜守护',kind:'skill',branch:'light',icon:'flower',x:348,y:552,rank:'C',cost:4,requires:['moon-shelter'],text:'受到的伤害降低 12%，持续 1 回合。',skillCost:10,cooldown:4},
  {id:'white-night',name:'白夜誓约',kind:'passive',branch:'light',icon:'crest',...outer(105),rank:'A',cost:5,requires:['quiet-sanctuary'],text:'月辉守护消耗后，恢复 4 点耐力。每场战斗仅触发一次。'},
  {id:'shadow-reserve',name:'暗潮积蓄',kind:'stat',branch:'shadow',icon:'orbit',...outer(-75),rank:'C',cost:2,requires:['shadow-blade'],text:'性斗力成算提高 2%。',bonuses:{powerPercent:2}},
  {id:'shadow-blade',name:'影刃凝形',kind:'stat',branch:'shadow',icon:'sword',...outer(-45),rank:'D',cost:1,requires:['shadow-awakening'],text:'性斗力提高 2。',bonuses:{power:2}},
  {id:'crescent-insight',name:'残月洞察',kind:'stat',branch:'shadow',icon:'eye',...outer(-15),rank:'D',cost:1,requires:['shadow-blade'],text:'暴击率提高 1%。',bonuses:{crit:1}},
  {id:'eclipse-rhythm',name:'蚀月节律',kind:'stat',branch:'shadow',icon:'clock',...outer(15),rank:'C',cost:2,requires:['crescent-insight'],text:'最大耐力提高 4。',bonuses:{stamina:4}},
  {id:'shadow-return',name:'影返',kind:'stat',branch:'shadow',icon:'wing',...outer(45),rank:'B',cost:3,requires:['eclipse-rhythm'],text:'闪避率提高 1%。',bonuses:{dodge:1}},
  {id:'dark-refrain',name:'暗月回响',kind:'skill',branch:'shadow',icon:'comet',x:552,y:552,rank:'B',cost:4,requires:['shadow-return'],text:'造成 110% 性斗力伤害；若本回合触发闪避，伤害提高至 125%。',skillCost:14,cooldown:3},
  {id:'final-night',name:'终夜回响',kind:'passive',branch:'shadow',icon:'constellation',...outer(75),rank:'S',cost:6,requires:['quiet-sanctuary','dark-refrain'],text:'施放静夜守护后，下次暗月回响消耗降低 3 点耐力。每 3 回合至多触发一次。'},
];
export const CAREER_NODE_MAP=Object.fromEntries(CAREER_NODES.map(node=>[node.id,node]));
export const CAREER_EDGES=CAREER_NODES.flatMap(node=>(node.requires.length?node.requires:['core']).map(from=>({from,to:node.id})));
export const CAREER_DEFAULT_UNLOCKED=['light-awakening','light-guard','moon-step','shadow-awakening'];
