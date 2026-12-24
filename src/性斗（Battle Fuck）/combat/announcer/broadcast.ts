import type { SceneCue } from '../arena39/director';
import type { ActionView, Forecast, StageProps } from '../arena39/stage-types';
import type { ArenaTheme } from './stage';

export type Broadcast = {
  turn: number;
  tag: string;
  message: string;
  headline: string;
  tone: 'blue' | 'gold' | 'rose';
};

// Keep names, skill titles and numbers as text nodes, including custom player names.
export function splitCall(text: string, player: string, enemy: string) {
  const names = [player, enemy].filter(Boolean).sort((a, b) => b.length - a.length);
  const pieces: { text: string; style: string }[] = [];
  for (let i = 0; i < text.length; ) {
    const name = names.find(n => text.startsWith(n, i));
    const hot = name || /^(?:「[^」]+」|\d+(?:\.\d+)?%?)/.exec(text.slice(i))?.[0];
    if (hot) {
      pieces.push({ text: hot, style: name ? 'name' : hot.startsWith('「') ? 'skill' : 'digit' });
      i += hot.length;
    } else {
      if (!pieces.length || pieces[pieces.length - 1].style) pieces.push({ text: '', style: '' });
      pieces[pieces.length - 1].text += text[i++];
    }
  }
  return pieces;
}

export function openingCall(model: StageProps, light: ArenaTheme): Broadcast {
  const welcome = {
    daylight: '前排的应援牌低一点喵！' + model.player.name + '和' + model.enemy.name + '已经入场了！',
    dusk: '放学铃刚停，' + model.player.name + '和' + model.enemy.name + '就抢到了今天的主场！',
    night: '灯光师，追上去！今晚是' + model.player.name + '对阵' + model.enemy.name + '，好戏开场喵！',
  };
  return {
    turn: model.turnState.currentTurn,
    tag: '开场',
    tone: 'blue',
    headline: '天海学园',
    message: welcome[light],
  };
}

// The ring reports the result. The host explains it without rolling combat RNG.
export function callExchange(cue: SceneCue, model: StageProps): Broadcast {
  const who = model[cue.side].name;
  const other = model[cue.side === 'player' ? 'enemy' : 'player'].name;
  const turn = model.turnState.currentTurn;
  const line = (tag: string, headline: string, message: string, tone: Broadcast['tone'] = 'blue'): Broadcast => ({
    turn,
    tag,
    headline,
    message,
    tone,
  });
  if (cue.decision) {
    const special = {
      eden: '刚才谁把我的话筒关了？等等，伊甸醒了！',
      deadline: '最后一颗星熄了。手柄给我，让我再按一下！',
      break: '漂亮的收尾！先别走，马上看这场的关键一手。',
      vacuum: '两边都到了临界。嘘，这一手我可不敢眨眼。',
      unyielding: '先别庆祝，刚才那一下被不屈扛住了！',
      survive: '压线撑住了！刚才看台上那口气终于能吐出来了。',
      tide: '场边的水位变了，把摄影机往高处挪！',
      undertow: '潮水倒灌！束缚拦不住这一下。',
      mirror: '镜子把道具和投降都封住了，先找破镜的机会。',
      release: '镜面碎了，刚刚被封住的指令回来了！',
      transition: '场灯换色了，下一阶段开始！',
      withdraw: '对手撤离，先听裁判怎么说！',
    };
    return line('现场', cue.name, special[cue.decision], 'gold');
  }
  if (cue.charge)
    return line(
      '续星',
      '倒计时  ' + cue.charge.join(' → '),
      '刚才还剩 ' + cue.charge[0] + ' 星，这一下追回到 ' + cue.charge[1] + ' 星了！',
      'gold',
    );
  if (cue.contract)
    return line(
      '改价',
      '下次消耗 ×' + cue.contract.rate,
      '金章盖下来了。再用「' + cue.name + '」要算 ' + cue.contract.rate + ' 倍耐力！',
      'gold',
    );
  if (cue.self) return line('反转', '误伤自身', who + '这一下打回自己身上了！', 'rose');
  if (cue.name === '待机') return line('待机', who + '  待机', '先喘一口气，把这一手让给了' + other + '。');
  const contacts = cue.hits.filter(hit => !hit.isDodged);
  const landed = contacts.length;
  const total = cue.hits.length;
  const partial = contacts.filter(hit => hit.isPartiallyDodged).length;
  const critical = contacts.filter(hit => hit.isCritical).length;
  if (cue.label === '完全闪避' || (total && !landed))
    return line('闪避', other + '  完全闪避', other + '把「' + cue.name + '」整个躲过去了！我得回看慢镜头。', 'gold');
  if (total > 1) {
    if (partial === total)
      return line(
        '连击',
        cue.name + '  ' + total + ' 段擦过',
        '「' + cue.name + '」连中 ' + total + ' 段，' + other + '居然每次都躲掉了一半！',
      );
    const extra = [critical && critical + ' 段暴击', partial && partial + ' 段被部分闪避'].filter(Boolean);
    return line(
      '连击',
      cue.name + '  ' + landed + '/' + total + ' 命中',
      who +
        '的「' +
        cue.name +
        '」' +
        total +
        ' 段命中 ' +
        landed +
        ' 段' +
        (extra.length ? '，' + extra.join('，') : '') +
        '！',
      critical ? 'gold' : 'blue',
    );
  }
  if (partial || cue.label === '部分闪避')
    return line('擦过', '部分闪避', other + '躲开了一部分，刚才那下只擦到了边！');
  if (critical || cue.critical)
    return line('暴击', cue.name + '  暴击', '这一下看清了吗？' + who + '的「' + cue.name + '」打出了暴击！', 'gold');
  if (cue.style === 'bind' && (cue.side === 'player' ? model.enemyBoundTurns : model.playerBoundTurns))
    return line('控制', '束缚生效', other + '被限制住了，接下来怎么挣脱？', 'rose');
  if (cue.style === 'recover') return line('调整', cue.name, who + '用上了「' + cue.name + '」，节奏要变了。');
  return line(
    landed ? '命中' : '出招',
    cue.name,
    who + (landed ? '用「' + cue.name + '」拿下这一击！' : '使出了「' + cue.name + '」！'),
  );
}

export function sideline(
  model: StageProps,
  action: ActionView | undefined,
  forecast: Forecast,
  index: number,
): Broadcast {
  const turn = model.turnState.currentTurn;
  const notes: string[] = [];
  if (action) {
    if (action.disables) notes.push('「' + action.name + '」现在用不了，' + action.disables + '。');
    else if (action.command.kind === 'skill') {
      notes.push(
        '「' +
          action.name +
          '」要 ' +
          action.cost +
          ' 点耐力，' +
          (action.cooldown ? '冷却 ' + action.cooldown + ' 回合。' : '下轮也能用。'),
      );
      if (forecast?.count)
        notes.push(
          '这招有 ' +
            forecast.count +
            ' 段。' +
            (forecast.crit === 100 ? '命中就会暴击。' : '普通命中预估 ' + forecast.normal + '，还得看对手躲不躲得开。'),
        );
    } else
      notes.push(
        '「' + action.name + '」' + (action.turn === '自由行动' ? '用完还能接着出招。' : '的代价看仔细了再决定喵！'),
      );
  }
  if (model.playerBoundTurns) notes.push('还有 ' + model.playerBoundTurns + ' 回合束缚，先看两种挣脱各要多少耐力。');
  const intent = model.turnState.enemyIntention;
  if (intent) notes.push('我看见了！' + model.enemy.name + '准备的是「' + intent.name + '」。');
  const left = model.player.stats.currentEndurance;
  const ready = model.player.skills.filter(skill => !model.isSkillDisabled(skill)).length;
  if (model.turnState.phase === 'playerInput' && !model.playerBoundTurns)
    notes.push('我数过啦，' + model.player.name + '还剩 ' + Math.floor(left) + ' 点耐力，能选 ' + ready + ' 招。');
  notes.push('喂喂，话筒开着呢！偷偷问我战术，另一边也听得见喵。', '别老戳我耳朵，再戳一下就请你坐上来解说。');
  return { turn, tag: '插话', headline: '', message: notes[index % notes.length], tone: 'blue' };
}
