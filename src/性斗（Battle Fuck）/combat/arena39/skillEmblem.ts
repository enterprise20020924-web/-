import type { Skill } from '../types';
import type { StageProps } from './stage-types';

export type Glyph =
  | 'strike'
  | 'guard'
  | 'volley'
  | 'eye'
  | 'seal'
  | 'charm'
  | 'spark'
  | 'luck'
  | 'aid'
  | 'veil'
  | 'art';
export type SkillEmblem = { glyph: Glyph; text: string };

export function skillEmblem(skill: Skill, model: Pick<StageProps, 'skillEffects' | 'bindsTarget'>): SkillEmblem {
  const data = skill.data;
  const effects = model.skillEffects(skill);
  const control = effects.find(effect => effect.tone === 'control');
  const primary = control ?? effects[0];
  const source = data?.damageFormula?.[0]?.source ?? data?.damageSource;
  const type = data?.type ?? skill.type;
  if (model.bindsTarget(skill)) return { glyph: 'seal', text: control?.label ?? '束缚' };
  if (data?.hitCount && data.hitCount > 1) return { glyph: 'volley', text: data.hitCount + ' 段连击' };
  if (primary) {
    const glyph = primary.tone === 'resource' ? 'aid' : primary.tone === 'debuff' ? 'veil' : 'eye';
    return { glyph, text: primary.label };
  }
  if (type === 'ultimate') return { glyph: 'art', text: '奥义' };
  if (data && data.critModifier > 0) return { glyph: 'spark', text: '暴击修正 +' + data.critModifier };
  if (source === 'luck') return { glyph: 'luck', text: '幸运' };
  if (source === 'charm' || type === 'charm') return { glyph: 'charm', text: '魅力' };
  if (type === 'support' || type === 'buff') return { glyph: 'aid', text: '辅助' };
  if (type === 'control' || type === 'debuff') return { glyph: 'veil', text: '干扰' };
  if (type === 'mental') return { glyph: 'eye', text: '精神' };
  return { glyph: 'strike', text: source === 'fixed' ? '固定伤害' : '单段攻击' };
}
