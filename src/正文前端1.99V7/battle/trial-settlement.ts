import { runLatestMvuTransaction } from '../phone/terminal/shared/mvuStore';
import { getExperienceGainMultiplier, grantExperience, settleExperience } from '../progression/experience';
import { resolveOpponentExperienceEntry } from '../progression/opponent-experience';
import { commitLedgerStateAt, prepareDataForMessageWrite } from '../state/ledger-store';
import { getAmamiState } from '../state/model';
import { hydrateAmamiState } from '../state/persistence';
import { applyTrialResult, trainingExperience, type TrialResult } from '../training/results';
import { isTrainingTier } from '../training/roster';
import { currentBattleRecord, markBattleSettled, syncSessionPlayer, type InlineCombatSession } from './inline-session';

export function settleTrial(session: InlineCombatSession, result: TrialResult) {
  const campus = session.challengeId ? null : resolveOpponentExperienceEntry(session.enemyName);
  if (!session.challengeId && !campus) return;
  return runLatestMvuTransaction('结算挑战记录', async target => {
    const record = currentBattleRecord(session);
    if (!record || record.settled) return;
    const id = session.sourceMessageId;
    const data = Mvu.getMvuData({ type: 'message', message_id: id });
    hydrateAmamiState(data, id, session.swipeId);
    const ledger = getAmamiState(data);
    const previouslyWon = campus && ledger.experience?.firstWinOpponents?.includes(campus.name);
    applyTrialResult(ledger.trials ??= {}, result, session.challengeId, campus?.name, !!previouslyWon);
    let reward;
    if (isTrainingTier(session.challengeId)) {
      const prepared = settleExperience(data);
      if (!ledger.experience) throw new Error('请完成入学建档后再参加特训');
      const multiplier = getExperienceGainMultiplier(data);
      const experience = trainingExperience(session.challengeId, result.output, result.won, multiplier);
      const { levelsGained, goldEarned } = grantExperience(data, experience / multiplier, prepared);
      reward = { experience, levels: levelsGained, credit: goldEarned };
      if (experience > 0 || prepared.changed) {
        session.writing++;
        try {
          await Mvu.replaceMvuData(prepareDataForMessageWrite(data, id), { type: 'message', message_id: id });
        } finally {
          session.writing--;
        }
        target.assertCurrent();
        if (currentBattleRecord(session)?.id !== record.id) throw new Error('对战楼层已切换');
      }
    }
    commitLedgerStateAt(ledger, id, session.swipeId);
    syncSessionPlayer(session, data);
    markBattleSettled(session);
    return reward;
  });
}
