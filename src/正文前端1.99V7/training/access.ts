import { resolveOpponentExperienceEntry } from '../progression/opponent-experience';
import { readBankLoans } from '../state/compact';
import { resolveLedgerStateAt } from '../state/ledger-store';
import { readAmamiState } from '../state/model';
import { getHostSillyTavernContext } from '../state/host-context';
import { momoInvitationStore } from '../phone/terminal/性斗学园脚本/momotalk/store/invitationStore';
import { SEVEN_SIN_LEGACY_DROP_NAMES, type SevenSinKey } from '../phone/terminal/shared/legendaryEquipment';
import { requireChallenge, seats, type ChallengeFacts } from './challenges';
import { isTrainingTier, sparringPartner, type ChallengeId } from './roster';

export function readChallengeFacts(messageId: number, data: Record<string, any>): ChallengeFacts {
  const ledger = resolveLedgerStateAt(messageId, undefined, getHostSillyTavernContext()) ?? readAmamiState(data);
  const factions = new Set<string>();
  for (const name of ledger?.experience?.firstWinOpponents ?? []) {
    const entry = resolveOpponentExperienceEntry(name);
    if (entry) factions.add(entry.faction);
  }
  const stat = data.stat_data;
  const progress = { ...ledger?.trials };
  // 老战利品与本楼一起回退；聊天级的七罪王冠领奖标记不能代替当前分支的胜场。
  const owned = new Set(Object.keys(stat?.物品系统?.背包 ?? {}));
  for (const slot of Object.values<any>(stat?.物品系统?._装备栏 ?? {})) {
    if (slot?.名称) owned.add(slot.名称);
  }
  const victories = new Set(progress.victories);
  for (const seat of seats) {
    if (seat.circle === 'sins' && owned.has(SEVEN_SIN_LEGACY_DROP_NAMES[seat.title as SevenSinKey])) victories.add(seat.id);
  }
  progress.victories = [...victories];
  return {
    rank: String(stat?.角色基础?._段位 ?? '无段位').trim(),
    progress,
    factions: [...factions],
    completed: momoInvitationStore.readActiveSnapshot(messageId).completed,
    paidOffLoan: !!ledger?.bank && readBankLoans(ledger.bank).some(
      loan => loan.balance === 0 && loan.interestDue === 0 && loan.interestPaid > 0,
    ),
  };
}

export function resolveChallengeTarget(id: ChallengeId, messageId: number, data: Mvu.MvuData) {
  if (isTrainingTier(id)) return sparringPartner;
  return requireChallenge(id, readChallengeFacts(messageId, data));
}
