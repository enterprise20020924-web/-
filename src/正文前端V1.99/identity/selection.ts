import {
  CHAT_ADMISSION_IDENTITY_VARIABLE_KEY,
  resolveAdmissionIdentity,
} from '../../性斗学园测试版/shared/admissionIdentity';
import { getIdentityNameEntryById, getIdentityNameEntryByName } from './identity-names';
import { readAmamiState } from '../state/model';
import { readIdentityMechanismMeters } from './mechanisms';
import { readDisplayVariables } from '../engine/tavern-variable-runtime';

export function resolvePlayerIdentityId(
  data: Record<string, any>,
  chatVariables?: Record<string, unknown>,
): string | null {
  const rawIdentity = data.stat_data?.角色基础?.身份;
  const identityName = String((Array.isArray(rawIdentity) ? rawIdentity[0] : rawIdentity) ?? '').trim();
  if (identityName) {
    if (identityName === '魔法少女') return 'f_magic_girl';
    return getIdentityNameEntryById(identityName)?.id ?? getIdentityNameEntryByName(identityName)?.id ?? '';
  }
  chatVariables ??= getVariables({ type: 'chat' });
  const chatIdentity = resolveAdmissionIdentity(chatVariables);
  if (chatIdentity || Object.hasOwn(chatVariables, CHAT_ADMISSION_IDENTITY_VARIABLE_KEY)) {
    return chatIdentity;
  }
  const legacy = readAmamiState(data)?.identity;
  return legacy ? legacy.id : null;
}

/** 为旧楼层补入可见身份字段，只使用已保存的身份，不根据玩家姓名猜测。 */
export function syncPlayerIdentityVariable(data: Record<string, any>, chatVariables: Record<string, unknown>): boolean {
  const base = data.stat_data?.角色基础;
  if (!base) return false;
  const rawIdentity = Array.isArray(base.身份) ? base.身份[0] : base.身份;
  if (typeof rawIdentity === 'string' && rawIdentity.trim()) return false;
  const identityId = resolvePlayerIdentityId(data, chatVariables);
  if (identityId === null) return false;
  base.身份 = getIdentityNameEntryById(identityId)?.name ?? '泛泛之辈';
  return true;
}

function readIdentityData(messageId: number | 'latest', variableRevision?: number) {
  return variableRevision === undefined
    ? getVariables({ type: 'message', message_id: messageId })
    : readDisplayVariables(messageId, variableRevision);
}

export function readPlayerIdentityId(messageId: number | 'latest', variableRevision?: number) {
  return resolvePlayerIdentityId(readIdentityData(messageId, variableRevision));
}

export function readPlayerIdentityMechanismMeters(messageId: number | 'latest', variableRevision?: number) {
  const data = readIdentityData(messageId, variableRevision);
  return readIdentityMechanismMeters(data, resolvePlayerIdentityId(data) ?? '');
}
