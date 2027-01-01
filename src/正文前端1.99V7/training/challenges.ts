import type { TrialProgress } from './results';
import { isTrainingTier, sparringPartner, specialOpponents, type ChallengeId, type SeatId } from './roster';

export const challengeRules = {
  ranks: ['A', 'S', 'SS', 'SSS'],
  recommendedLevel: 90,
  recommendedPower: 900,
  recoveryTurns: 2,
  comeback: 75,
  skipChain: 2,
  speedTurns: 3,
  factions: 3,
  skills: 3,
  invitationWaiver: 2,
} as const;

export interface ChallengeFacts {
  rank: string;
  progress: TrialProgress;
  paidOffLoan: boolean;
  factions: string[];
  completed: Readonly<Record<string, unknown>>;
}

type Condition = { text: string; done: boolean; count?: string };
type Seat = {
  id: SeatId;
  title: string;
  circle: 'sins' | 'apex';
  opening: string;
  events: [id: string, title: string][];
  requirement: (facts: ChallengeFacts) => Condition;
};

const r = challengeRules;
const goal = (text: string, current: number, total: number): Condition => ({
  text,
  done: current >= total,
  count: `${Math.min(current, total)}/${total}`,
});

export const seats: readonly Seat[] = [
  {
    id: 'lust', title: '色欲', circle: 'sins',
    opening: '一截断绳从眼前垂下。「原来你跑得掉呀。那我可要认真追了。」',
    events: [['薇丝佩菈::ev2', '命运的狩猎对决'], ['薇丝佩菈::ev4', '雄性的末路']],
    requirement: ({ progress: p }) => ({ text: '普通性斗中，巧劲挣脱或强行挣脱成功一次', done: !!p.escaped }),
  },
  {
    id: 'gluttony', title: '暴食', circle: 'sins',
    opening: '银质餐铃轻晃，桌上多摆了一副餐具。「才第二份，你就吃饱了？」',
    events: [['艾格妮丝蔷薇::ev1', '失窃的丝袜']],
    requirement: ({ progress: p }) => goal(`一场普通性斗中，分 ${r.recoveryTurns} 回合使用恢复道具`, p.recoveryTurns ?? 0, r.recoveryTurns),
  },
  {
    id: 'envy', title: '嫉妒', circle: 'sins',
    opening: '第三张约战单自动填上了「茉莉」。「你就这么喜欢找她练习？……是茉莉让我问的。」',
    events: [['沐芯兰::ev1', '故障的处刑人']],
    requirement: ({ progress: p }) => goal('与同一位普通对手打完两场，不限胜负', p.rematch ? 2 : p.met?.length ? 1 : 0, 2),
  },
  {
    id: 'wrath', title: '暴怒', circle: 'sins',
    opening: '书记在战报上写下「辛苦了」。另一种笔迹把它划掉，补上「换我来」。',
    events: [['克莉丝汀::ev1', '兔子急了']],
    requirement: ({ progress: p }) => ({
      text: `普通性斗中，自身快感达到 ${r.comeback}% 后获胜`,
      done: (p.peakWin ?? 0) >= r.comeback,
      count: `${p.peakWin ?? 0}%`,
    }),
  },
  {
    id: 'greed', title: '贪婪', circle: 'sins',
    opening: '盖好结清章后，打印机又吐出半截凭条。「账面上的事清了。咱俩的呢？」',
    events: [['黑崎晴雯::ev1', '风纪委员的深夜检查']],
    requirement: ({ paidOffLoan }) => ({ text: '在如月银行结清一笔实际付过利息的贷款', done: paidOffLoan }),
  },
  {
    id: 'pride', title: '傲慢', circle: 'sins',
    opening: '诏书上的「准予觐见」被金笔改成了「准予平视」。',
    events: [['伊丽莎白夜羽::ev1', '永夜典当行的初拥血契']],
    requirement: ({ progress: p }) => ({ text: '普通性斗获胜，全程不用道具、不待机', done: !!p.cleanWin }),
  },
  {
    id: 'sloth', title: '怠惰', circle: 'sins',
    opening: '训练计时器旁的「挂机人数」从 1 跳到 2。「喂，你怎么比我还闲？」',
    events: [['伊甸芙宁::ev1', '玄学抽卡祭品']],
    requirement: ({ progress: p }) => goal(`单场欧鲸鲸特训中，连续「待机」${r.skipChain} 次`, p.skipChain ?? 0, r.skipChain),
  },
  {
    id: 'amane', title: '一秒之差', circle: 'apex',
    opening: '一粒焦糖酥的碎屑悬在半空。秒针再动时，天音已经划掉了战书上的「让九成」。',
    events: [['响木天音::ev2', '让九成实力的试招']],
    requirement: ({ progress: p }) => ({
      text: `在己方前 ${r.speedTurns} 个回合内赢下一场普通性斗`,
      done: !!p.quickestWin && p.quickestWin <= r.speedTurns,
      count: p.quickestWin ? `最快 ${p.quickestWin} 回合` : undefined,
    }),
  },
  {
    id: 'erin', title: '本人签发', circle: 'apex',
    opening: '申请书上，「批准人」和「对手」两栏，落下了同一个签名。',
    events: [['艾琳海德::ev1', '会长的传唤']],
    requirement: ({ factions }) => goal(`对 ${r.factions} 个不同势力的校内对手取得首胜`, factions.length, r.factions),
  },
  {
    id: 'alice', title: '最后一课', circle: 'apex',
    opening: '拆开老师递来的草莓奶糖，糖纸内侧写着最后一道考题：「这节课，由你示范怎么赢我。」',
    events: [['爱丽丝温特::ev1', '爱丽丝的特别授课']],
    requirement: ({ progress: p }) => goal(`单场欧鲸鲸特训中，施放 ${r.skills} 种不同的主动技能`, p.differentSkills ?? 0, r.skills),
  },
];

export function evaluateChallenges(facts: ChallengeFacts) {
  const accessible = r.ranks.some(rank => rank === facts.rank);
  const wins = new Set(facts.progress.victories);
  const sinsWon = seats.filter(s => s.circle === 'sins' && wins.has(s.id)).length;
  const waiver = sinsWon >= r.invitationWaiver;
  const entries = seats.map(seat => {
    const task = seat.requirement(facts);
    const completed = seat.events.some(([id]) => !!facts.completed[id]);
    const apex = seat.circle === 'apex';
    const story = {
      done: completed || (apex && waiver),
      text: apex && !completed && waiver
        ? '七罪战绩已获认可'
        : '完成' + seat.events.map(([, title]) => `「${title}」`).join(' 或 '),
    };
    const won = wins.has(seat.id);
    const earned = won || (apex ? task.done && story.done : task.done || story.done);
    return { ...seat, name: specialOpponents[seat.id], task, story, won, unlocked: accessible && earned };
  });
  return { accessible, entries, sinsWon, waiver, rank: facts.rank };
}

export function requireChallenge(id: ChallengeId, facts: ChallengeFacts) {
  if (isTrainingTier(id)) return sparringPartner;
  const hall = evaluateChallenges(facts);
  if (!hall.accessible) throw new Error('特殊战在 A 阶开放');
  const entry = hall.entries.find(seat => seat.id === id);
  if (!entry?.unlocked) throw new Error('尚未达成挑战条件');
  return entry.name;
}
