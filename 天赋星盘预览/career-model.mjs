import { CAREER_NODES,CAREER_NODE_MAP,CAREER_DEFAULT_UNLOCKED } from './career-data.mjs';
import { rankLevel,PREVIEW_POINTS_PER_LEVEL } from './talent-model.mjs';
import { STAT_META } from './reference-data.mjs';

const validIds=ids=>[...new Set(Array.isArray(ids)?ids:[])].filter(id=>typeof id==='string'&&Object.hasOwn(CAREER_NODE_MAP,id));
const bonus=value=>Math.min(9999,Math.max(0,Number.isFinite(Number(value))?Math.floor(Number(value)):0));
export const initialCareerState=()=>({version:1,bonusPoints:4,unlocked:[...CAREER_DEFAULT_UNLOCKED]});
export const careerTotalPoints=(state,level)=>Math.min(100,Math.max(1,Math.floor(Number(level)||10)))*PREVIEW_POINTS_PER_LEVEL+bonus(state.bonusPoints);
export const careerSpent=state=>validIds(state.unlocked).reduce((sum,id)=>sum+CAREER_NODE_MAP[id].cost,0);
export const careerRemaining=(state,level)=>careerTotalPoints(state,level)-careerSpent(state);
export const careerPrerequisitesMet=(node,state)=>node.requires.every(id=>state.unlocked.includes(id));
export function careerNodeStatus(node,state,level){
  if(state.unlocked.includes(node.id))return 'learned';
  if(!careerPrerequisitesMet(node,state))return 'locked';
  if(level<rankLevel(node.rank))return 'rank-locked';
  return careerRemaining(state,level)<node.cost?'unaffordable':'available';
}
export function unlockCareerNode(state,id,level){
  if(!Object.hasOwn(CAREER_NODE_MAP,id)||careerNodeStatus(CAREER_NODE_MAP[id],state,level)!=='available')return null;
  return {...state,unlocked:[...state.unlocked,id]};
}
export function careerRefundBlockers(state,id){
  const remaining=validIds(state.unlocked).filter(key=>key!==id),reached=[];
  for(let pass=0;pass<CAREER_NODES.length;pass++)for(const key of remaining){
    if(!reached.includes(key)&&CAREER_NODE_MAP[key].requires.every(parent=>reached.includes(parent)))reached.push(key);
  }
  return remaining.filter(key=>!reached.includes(key));
}
export function refundCareerNode(state,id){
  if(!state.unlocked.includes(id)||careerRefundBlockers(state,id).length)return null;
  return {...state,unlocked:state.unlocked.filter(key=>key!==id)};
}
export const addCareerPoints=state=>({...state,bonusPoints:Math.min(9999,bonus(state.bonusPoints)+12)});
export const minimumCareerLevel=state=>Math.max(1,...validIds(state.unlocked).map(id=>rankLevel(CAREER_NODE_MAP[id].rank)),Math.ceil((careerSpent(state)-bonus(state.bonusPoints))/PREVIEW_POINTS_PER_LEVEL));
export function normalizeCareerState(input,level){
  if(!input||input.version!==1||!Array.isArray(input.unlocked))input=initialCareerState();
  let state={version:1,bonusPoints:bonus(input.bonusPoints),unlocked:[]};
  const desired=validIds(input.unlocked);
  for(let pass=0;pass<CAREER_NODES.length;pass++){
    const size=state.unlocked.length;
    for(const id of desired)state=unlockCareerNode(state,id,level)??state;
    if(size===state.unlocked.length)break;
  }
  return state;
}
export function summarizeCareer(state){
  const bonuses={},skills=[],passives=[];
  for(const id of validIds(state.unlocked)){
    const node=CAREER_NODE_MAP[id];
    for(const [key,value] of Object.entries(node.bonuses??{}))bonuses[key]=(bonuses[key]??0)+value;
    if(node.kind==='skill')skills.push(node);
    if(node.kind==='passive')passives.push(node);
  }
  return {stats:Object.entries(bonuses).map(([key,value])=>({key,value,...STAT_META[key]})),skills,passives,learned:validIds(state.unlocked).length};
}
