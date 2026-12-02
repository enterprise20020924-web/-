import { NODES, NODE_MAP, DEFAULT_UNLOCKED, STAT_META, RANK_TIERS } from './reference-data.mjs';

// Preview pacing, separate from the main game's economy until integration.
export const PREVIEW_POINTS_PER_LEVEL = 2;
export const MAX_PREVIEW_LEVEL = 100;
const MAX_BONUS_POINTS = 9999;

function boundedInteger(value,minimum,maximum,fallback) {
  const number=Number(value);
  return Number.isFinite(number)?Math.min(maximum,Math.max(minimum,Math.floor(number))):fallback;
}
function previewLevel(value) { return boundedInteger(value,1,MAX_PREVIEW_LEVEL,10); }
function previewBonus(value) { return boundedInteger(value,0,MAX_BONUS_POINTS,0); }
function validIds(ids) { return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>typeof id==='string' && Object.hasOwn(NODE_MAP,id)); }
function isMajor(node) { return node?.kind==='skill' || node?.kind==='passive'; }

export function createInitialState() {
  return {version:5,level:10,rank:'D',bonusPoints:0,unlocked:[...DEFAULT_UNLOCKED]};
}
export function playerRank(level) {
  return [...RANK_TIERS].reverse().find(tier=>previewLevel(level)>=tier.minLevel).rank;
}
export function rankLevel(rank) {
  if(rank==null) return 1;
  return RANK_TIERS.find(tier=>tier.rank===rank)?.minLevel??Infinity;
}
export function rankIndex(rank) { return RANK_TIERS.findIndex(tier=>tier.rank===rank); }
export function effectiveRank(state) { return rankIndex(state.rank)>=0 ? state.rank : playerRank(state.level); }
export function minimumRankForState(state) {
  const highest=Math.max(0,...validIds(state.unlocked).map(id=>rankIndex(NODE_MAP[id].requiredRank)));
  return RANK_TIERS[highest].rank;
}
export function setPreviewRank(state,nextRank) {
  return rankIndex(nextRank)>=rankIndex(minimumRankForState(state)) ? {...state,rank:nextRank} : null;
}
export function rankRequirementMet(node,state) {
  return !isMajor(node) || rankIndex(effectiveRank(state))>=rankIndex(node.requiredRank);
}
export function levelPoints(value) {
  const level=previewLevel(value);
  return level+Math.floor(level/10)*2;
}
export function totalPoints(state) { return levelPoints(state.level)+previewBonus(state.bonusPoints); }
export function spentPoints(state) {
  return validIds(state.unlocked).reduce((sum,id)=>sum+NODE_MAP[id].cost,0);
}
export function remainingPoints(state) { return totalPoints(state)-spentPoints(state); }
export function majorStarLimit(level) { return Math.min(10,Math.floor(previewLevel(level)/10)); }
export function majorStarCount(state) { return validIds(state.unlocked).filter(id=>isMajor(NODE_MAP[id])).length; }
export function nextMajorUnlockLevel(state) {
  const next=(majorStarCount(state)+1)*10;
  return next<=MAX_PREVIEW_LEVEL?next:null;
}
export function minimumLevelForState(state) {
  const needed=spentPoints(state)-previewBonus(state.bonusPoints);
  let level=Math.max(1,majorStarCount(state)*10);
  while(levelPoints(level)<needed && level<=MAX_PREVIEW_LEVEL) level++;
  return level;
}
export function setPreviewLevel(state,nextLevel) {
  if(!Number.isFinite(Number(nextLevel))) return null;
  const level=previewLevel(nextLevel),next={...state,rank:effectiveRank(state),level};
  if(level<minimumLevelForState(state)) return null;
  return next;
}
export function addPreviewPoints(state,amount=12) {
  const increment=boundedInteger(amount,0,MAX_BONUS_POINTS,0);
  return {...state,bonusPoints:Math.min(MAX_BONUS_POINTS,previewBonus(state.bonusPoints)+increment)};
}
export function prerequisitesMet(node,unlocked) {
  if(node.id==='origin') return true;
  return node.requireMode==='any'?node.requires.some(id=>unlocked.includes(id)):node.requires.every(id=>unlocked.includes(id));
}
export function getNodeStatus(node,state) {
  if(state.unlocked.includes(node.id)) return 'learned';
  if(!prerequisitesMet(node,state.unlocked)) return 'locked';
  if(isMajor(node) && majorStarCount(state)>=majorStarLimit(state.level)) return 'level-locked';
  if(!rankRequirementMet(node,state)) return 'rank-locked';
  return remainingPoints(state)<node.cost?'unaffordable':'available';
}
export function unlockNode(state,id) {
  if(!Object.hasOwn(NODE_MAP,id)) return null;
  const node=NODE_MAP[id];
  if(!node || getNodeStatus(node,state)!=='available') return null;
  return {...state,unlocked:[...state.unlocked,id]};
}
function reachableNodes(ids) {
  const wanted=validIds(ids),valid=['origin'];
  for(let pass=0;pass<NODES.length;pass++) {
    let changed=false;
    for(const id of wanted) {
      if(valid.includes(id) || !prerequisitesMet(NODE_MAP[id],valid)) continue;
      valid.push(id);changed=true;
    }
    if(!changed) break;
  }
  return valid;
}
export function refundBlockers(state,id) {
  if(id==='origin') return ['origin'];
  const remaining=validIds(state.unlocked).filter(key=>key!==id),reachable=reachableNodes(remaining);
  return remaining.filter(key=>!reachable.includes(key));
}
export function refundNode(state,id) {
  if(id==='origin' || !state.unlocked.includes(id) || refundBlockers(state,id).length) return null;
  return {...state,unlocked:state.unlocked.filter(key=>key!==id)};
}

export function normalizeState(input) {
  if(!input || ![1,2,3,4,5].includes(input.version)) return createInitialState();
  const level=previewLevel(input.level);
  const state={version:5,level,rank:input.version===5?effectiveRank(input):playerRank(level),bonusPoints:previewBonus(input.bonusPoints),unlocked:['origin']};
  if(input.version===5){
    for(const id of reachableNodes(input.unlocked)) {
      if(getNodeStatus(NODE_MAP[id],state)==='available') state.unlocked.push(id);
    }
  }
  return state;
}
export function summarizeState(state) {
  const bonuses={},skills=[],passives=[];
  for(const id of validIds(state.unlocked)) {
    const node=NODE_MAP[id];
    for(const [stat,value] of Object.entries(node.bonuses??{})) bonuses[stat]=(bonuses[stat]??0)+value;
    if(node.kind==='skill') skills.push(node);
    if(node.kind==='passive') passives.push(node);
  }
  return {
    stats:Object.entries(bonuses).filter(([,value])=>value>0).map(([key,value])=>({key,value,...STAT_META[key]})),
    skills,passives,
    learned:validIds(state.unlocked).filter(id=>id!=='origin').length,
  };
}
export function routeTo(id,state) {
  const distance={origin:0},previous={},pending=new Set(NODES.map(node=>node.id));
  const unlocked = new Set(state.unlocked);
  while(pending.size) {
    let current, smallest = Infinity;
    for (const candidate of pending) {
      if (distance[candidate] < smallest) {
        current = candidate;
        smallest = distance[candidate];
      }
    }
    if (current === undefined) break;
    pending.delete(current);
    if(current===id) break;
    for(const node of NODES) {
      if(!pending.has(node.id) || !node.requires.includes(current)) continue;
      const cost=smallest+(unlocked.has(node.id)?.01:node.cost+.01);
      if(cost<(distance[node.id]??Infinity)) { distance[node.id]=cost;previous[node.id]=current; }
    }
  }
  if(!Number.isFinite(distance[id])) return [];
  const path=[id];
  while(path[0]!=='origin' && previous[path[0]]) path.unshift(previous[path[0]]);
  return path;
}
