import assert from 'node:assert/strict';
import { NODES,NODE_MAP,EDGES,ENTRY_IDS,BRANCHES } from './reference-data.mjs';
import { createInitialState,levelPoints,totalPoints,spentPoints,remainingPoints,majorStarLimit,majorStarCount,
  effectiveRank,minimumRankForState,setPreviewLevel,setPreviewRank,addPreviewPoints,unlockNode,refundNode,
  normalizeState,summarizeState,getNodeStatus } from './talent-model.mjs';

assert.equal(NODES.length,51);
assert.equal(Object.keys(NODE_MAP).length,51);
assert.equal(NODES.filter(n=>n.kind==='stat').length,40);
assert.equal(NODES.filter(n=>n.kind==='passive').length,10);
assert.deepEqual(NODES.filter(n=>n.requires.includes('origin')).map(n=>n.id),ENTRY_IDS);
assert.deepEqual(ENTRY_IDS,['of01','df01','rh01','cp01']);
assert.deepEqual(NODE_MAP.origin.requires,[]);
assert.equal(EDGES.length,76);
for(const edge of EDGES){
  assert(NODE_MAP[edge.to].requires.includes(edge.from));
  if(edge.from!=='origin') assert(NODE_MAP[edge.from].requires.includes(edge.to));
}
assert.deepEqual(EDGES.filter(edge=>edge.bridge).map(({from,to,bends,branch})=>[from,to,bends,branch]),[
  ['of02','rh02',[[700,214]],'apex'],['df02','cp02',[[700,706]],'apex'],
  ['of03','df03',[[454,460]],'apex'],['rh03','cp03',[[946,460]],'apex'],
]);
for(const prefix of ['of','df','rh','cp']){
  const smallDepths=Array.from({length:10},(_,i)=>NODE_MAP[prefix+String(i+1).padStart(2,'0')].depth);
  assert.deepEqual(smallDepths,[1,2,2,3,4,4,5,5,6,6]);
  assert.equal(NODE_MAP['gold-'+prefix].depth,3);
  assert.equal(NODE_MAP['red-'+prefix].depth,6);
}
assert.equal(NODE_MAP['blue-west'].depth,7);
assert.equal(NODE_MAP['blue-east'].depth,7);
for(const branch of BRANCHES.slice(0,4)){
  assert.equal(NODES.filter(n=>n.branch===branch.id).reduce((sum,n)=>sum+n.cost,0),26);
}
for(const [i,a] of NODES.entries()) for(const b of NODES.slice(i+1)) {
  assert(Math.hypot(a.x-b.x,a.y-b.y)>=(a.majorTier||b.majorTier?88:72),`${a.id} / ${b.id} spacing`);
}
const segments=EDGES.flatMap(edge=>{
  const points=[NODE_MAP[edge.from],...edge.bends.map(([x,y])=>({x,y})),NODE_MAP[edge.to]];
  return points.slice(1).map((point,i)=>[points[i],point]);
});
const side=(a,b,c)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
for(const [i,[a,b]] of segments.entries()) for(const [c,d] of segments.slice(i+1)) {
  assert(!(side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0),'star tracks intersect');
}
const initial=createInitialState();
assert.deepEqual(summarizeState({...initial,unlocked:['origin']}).stats,[]);
assert.deepEqual(summarizeState(initial).stats.map(s=>[s.name,s.value]),[['独立最终伤害',2],['技能命中',4]]);
assert.deepEqual(initial,{version:5,level:10,rank:'D',bonusPoints:0,unlocked:['origin','of01','of02','gold-of']});
assert.equal(spentPoints(initial),5);
assert.equal(remainingPoints(initial),7);
assert.deepEqual([1,10,50,100].map(levelPoints),[1,12,60,120]);
assert.equal(setPreviewLevel(initial,9),null);
assert.equal(setPreviewRank(initial,'无段位'),null);
assert.equal(setPreviewLevel(initial,100).rank,'D');
assert.equal(effectiveRank({level:40}),'A');
assert.equal(refundNode(initial,'of02'),null);
assert(refundNode(unlockNode(initial,'of03'),'of02'));
assert.equal(refundNode(initial,'origin'),null);
function learn(state,ids){
  for(const id of ids){state=unlockNode(state,id);assert(state,`Unable to light ${id}`);}
  return state;
}
const crossRing=learn({...initial,unlocked:['origin']},['of01','of02','rh02']);
assert.equal(refundNode(crossRing,'of02'),null);
const closedRing=learn(crossRing,['rh01']);
assert(refundNode(closedRing,'of02'));
assert(refundNode(closedRing,'rh01'));
const reverseCrossing=learn({...initial,unlocked:['origin']},['rh01','rh02','of02']);
assert.equal(refundNode(reverseCrossing,'rh02'),null);

let trial=setPreviewRank(setPreviewLevel(initial,30),'A');
trial=learn(trial,['of06','of08','of09','blue-west']);
assert.equal(minimumRankForState(trial),'A');
assert.equal(majorStarLimit(trial.level),3);
trial=addPreviewPoints(trial,100);
trial=refundNode(trial,'blue-west');
trial=learn(trial,['rh02','gold-rh','rh06','rh08','rh09']);
assert.equal(getNodeStatus(NODE_MAP['blue-east'],trial),'rank-locked');
trial=learn(trial,['blue-west']);
assert.equal(majorStarCount(trial),3);
assert.equal(getNodeStatus(NODE_MAP['blue-east'],setPreviewRank(trial,'S')),'level-locked');
assert.equal(setPreviewLevel(trial,29),null);
let full=setPreviewRank(setPreviewLevel(initial,100),'SSS');
for(const node of NODES) if(!full.unlocked.includes(node.id)) full=learn(full,[node.id]);
assert.equal(full.unlocked.length,51);
assert.equal(spentPoints(full),120);
assert.equal(totalPoints(full),120);
assert.equal(remainingPoints(full),0);
assert.equal(summarizeState(full).passives.length,10);
const fullStats=summarizeState(full).stats;
assert.equal(fullStats.length,17);
const totals=Object.fromEntries(fullStats.map(s=>[s.name,s.value]));
assert.deepEqual(totals,{'独立最终伤害':10,'技能命中':8,'暴击伤害':18,'越级破压':20,'最大快感':190,'独立受击减伤':9,'敏感与持续快感抗性':20,'最大耐力':190,'闪避率':6,'回合自然回耐':3,'部分闪避额外减伤':5,'魅力':48,'幸运':48,'对话体力恢复':25,'对话快感缓释':25,'商店消费折扣':6,'任务与打工信用点':10});
const lean=learn({...initial,unlocked:['origin']},['of01','of02','of04','of05','of07','of10']);
assert.equal(setPreviewLevel(lean,9),null);
assert(setPreviewLevel(addPreviewPoints(lean),1));
for(const version of [1,2,3,4]){
  assert.deepEqual(normalizeState({version,rank:'SSS',level:30,bonusPoints:8.9,unlocked:['nw01','bad','of01']}),{version:5,rank:'B',level:30,bonusPoints:8,unlocked:['origin']});
}
assert.deepEqual(normalizeState(initial),initial);
assert.deepEqual(normalizeState(full),full);
console.log('Passed: 51 nodes, 120 points, quadrant spacing and tracks, all stat totals, rank and quota gates, refunds, full reachability, v1–v5 persistence.');
