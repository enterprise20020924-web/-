import {
  getSettledExperience,
  reconcileExperienceUpdate,
  settleExperience,
  type ExperienceData,
} from '../progression/experience';
import {
  MVU_SCHEMA_CHILD_ALIASES,
  MVU_SCHEMA_EQUIPMENT_FIELD_NAMES as EQUIPMENT_FIELD_NAMES,
  MVU_SCHEMA_EQUIPMENT_SLOT_NAMES as EQUIPMENT_SLOT_NAMES,
  MVU_SCHEMA_FIXED_CHILDREN as MVU_FIXED_CHILDREN,
  MVU_SCHEMA_MAIN_TASK_FIELD_NAMES as MAIN_TASK_FIELD_NAMES,
  MVU_SCHEMA_ROOT_ALIASES as MVU_ROOT_ALIASES,
  MVU_SCHEMA_ROOT_KEYS as MVU_ROOT_KEYS,
  MVU_SCHEMA_SIDE_TASK_FIELD_NAMES as SIDE_TASK_FIELD_NAMES,
  isMvuCalibrationSchemaPathKnown,
  normalizeMvuSchemaScalarValue,
  resolveMvuSchemaChildAlias,
  resolveMvuSchemaRelationshipField,
} from '../engine/mvu-calibration-standard';
import { ensureMvuCalibrationStandard } from '../engine/mvu-calibration-standard-loader';
import { runSharedLatestMvuTransaction } from '../state/mvu-transaction-lock';
import type {
  JsonPatchAuditItem,
  JsonPatchAuditItemStatus,
  JsonPatchAuditView,
  JsonPatchOperationView,
} from './panel-runtime';
import { captureJsonPatchAuditFloor, resolveJsonPatchOperationTone } from './panel-runtime';
import {
  calibrateRelationshipNamesInStatData,
  resolveCanonicalRelationshipContactName,
} from './relationship-name-calibration';
import { resolveCanonicalCharacterTargets, splitCharacterNameList } from '../engine/character-name-registry';
import { hydrateAmamiState } from '../state/persistence';
import { commitLedgerStateAt, prepareDataForMessageWrite } from '../state/ledger-store';
import { readAmamiState } from '../state/model';

type MvuMessageOption = { type: 'message'; message_id: number | 'latest' };

type TavernVariableGlobal = typeof globalThis & {
  Mvu?: {
    getMvuData?: (option: MvuMessageOption) => unknown;
    replaceMvuData?: (data: unknown, option: MvuMessageOption) => unknown | Promise<unknown>;
  };
  waitGlobalInitialized?: (name: string) => unknown | Promise<unknown>;
  getVariables?: (option: MvuMessageOption) => unknown;
};

const JSONPATCH_AUDIT_LABELS: Record<JsonPatchAuditItemStatus, string> = {
  ok: '已通过',
  fixed: '已修正',
  applied: '已补写',
  blocked: '已阻止',
  skipped: '未处理',
  error: '失败',
};

const MVU_FORBIDDEN_PATHS = [
  '角色基础.$头像URL',
  '角色基础.段位积分',
  '核心状态._魅力',
  '核心状态._幸运',
  '核心状态._闪避率',
  '核心状态._暴击率',
  '核心状态.$基础性斗力',
  '核心状态.$基础忍耐力',
  '性斗系统.当前回合',
  '性斗系统.高潮次数',
  '性斗系统.战斗摘要',
  '性斗系统.实时性斗力',
  '性斗系统.实时忍耐力',
  '性斗系统.行动日志',
  '性斗系统.战斗物品',
  '性斗系统.对手耐力',
  '性斗系统.对手最大耐力',
  '性斗系统.对手快感',
  '性斗系统.对手最大快感',
  '性斗系统.对手高潮次数',
  '性斗系统.对手性斗力',
  '性斗系统.对手忍耐力',
  '性斗系统.对手魅力',
  '性斗系统.对手幸运',
  '性斗系统.对手闪避率',
  '性斗系统.对手暴击率',
  '性斗系统.对手实时性斗力',
  '性斗系统.对手实时忍耐力',
  '性斗系统.对手临时状态',
  '性斗系统.对手技能冷却',
  '性斗系统.对手可用技能',
  '性斗系统.$可用技能',
  '性斗系统.$技能冷却',
  '临时状态.加成统计',
  '临时状态.七宗罪状态',
  '永久状态.加成统计',
  '物品系统.装备总加成',
  '物品系统.已激活作弊码',
];

const MVU_PATH_MIGRATIONS: Record<string, string> = {
  '核心状态._魅力': '基础属性._魅力',
  '核心状态.魅力': '基础属性._魅力',
  '核心状态._幸运': '基础属性._幸运',
  '核心状态.幸运': '基础属性._幸运',
  '核心状态._闪避率': '基础属性._闪避率',
  '核心状态.闪避率': '基础属性._闪避率',
  '核心状态._暴击率': '基础属性._暴击率',
  '核心状态.暴击率': '基础属性._暴击率',
  '核心状态._最大耐力': '核心状态.$最大耐力',
  '核心状态.最大耐力': '核心状态.$最大耐力',
  '核心状态._耐力': '核心状态.$耐力',
  '核心状态.耐力': '核心状态.$耐力',
  '核心状态._最大快感': '核心状态.$最大快感',
  '核心状态.最大快感': '核心状态.$最大快感',
  '核心状态._快感': '核心状态.$快感',
  '核心状态.快感': '核心状态.$快感',
  '性斗系统.$可用技能': '技能系统.主动技能',
  '性斗系统.可用技能': '技能系统.主动技能',
  '位置系统.当前地点': '位置系统.地点名称',
  '位置系统.地点': '位置系统.地点名称',
  '位置系统.当前位置': '位置系统.地点名称',
  '位置系统.区域': '位置系统.地点名称',
  '位置系统.当前区域': '位置系统.地点名称',
  '物品系统.装备栏': '物品系统._装备栏',
};

const ARRAY_APPEND_SEGMENT = '-';

function createJsonPatchAuditItem(
  index: number,
  status: JsonPatchAuditItemStatus,
  path: string,
  message: string,
): JsonPatchAuditItem {
  return {
    index,
    status,
    path,
    label: JSONPATCH_AUDIT_LABELS[status],
    message,
  };
}

type AuditFloor = ReturnType<typeof captureJsonPatchAuditFloor>;

export async function auditJsonPatchOperations(
  operations: JsonPatchOperationView[],
  targetFloor: number | AuditFloor,
  isViewCurrent: () => boolean = () => true,
): Promise<JsonPatchAuditView> {
  const floor = typeof targetFloor === 'number' ? captureJsonPatchAuditFloor(targetFloor) : targetFloor;
  const { messageId } = floor;
  function checkTarget() {
    if (!floor.isCurrent() || !isViewCurrent()) throw Error('校对期间楼层、分支或变量已变更。');
  }
  const standard = await ensureMvuCalibrationStandard();
  checkTarget();
  return runSharedLatestMvuTransaction('JSONPatch 状态校对', async () => {
    checkTarget();
    const target = await getWritableMvuTarget(floor);
    checkTarget();
    const previous = readPreviousMvuData(messageId);
    hydrateAmamiState(target.data, messageId, floor.swipeId, floor.owner);
    if (previous) hydrateAmamiState(previous.data, previous.messageId, undefined, floor.owner);
    const previousData = previous?.data;
    const previousStatData = previousData?.stat_data ?? null;
    const items: JsonPatchAuditItem[] = [];
    const counts = { ok: 0, fixed: 0, applied: 0, blocked: 0, skipped: 0, error: 0 };
    let changed = false;
    let calibrationIndex = -1;
    function record(item: JsonPatchAuditItem) {
      items.push(item);
      counts[item.status]++;
    }
    record(createJsonPatchAuditItem(calibrationIndex--, standard.source === 'local-fallback' ? 'skipped' : 'ok',
      '变量结构标准', standard.message));

    function* calibrate() {
      for (const change of calibrateStatData(target.data.stat_data)) {
        if (change) {
          changed = true;
          record(createJsonPatchAuditItem(calibrationIndex--, 'fixed', change.path, change.message));
        }
        yield;
      }
    }

    function* runSteps() {
      yield* calibrate();
      const compiled: CompiledOperation[] = [];
      let experience = getSettledExperience(previousData);
      for (const operation of operations) {
        const entry = compileAuditOperation(operation);
        compiled.push(entry);
        if (entry.path.status === 'ok' && entry.path.key === '角色基础.经验值' && operation.hasValue && experience !== undefined) {
          const value = Number(resolveAuditWriteValue(entry, experience));
          if (Number.isFinite(value)) experience = value;
        }
        yield;
      }
      for (const entry of compiled) {
        const { operation, path } = entry;
        const key = path.status === 'ok' ? path.key : '';
        if (key === '角色基础._等级') {
          const settled = settleExperience(target.data, previousData);
          changed = settled.changed || changed;
          if (settled.requiresInitialization) {
            record(createJsonPatchAuditItem(operation.index, 'skipped', key, '当前存档尚未建立经验账本，已跳过等级写入。'));
          } else {
            record(createJsonPatchAuditItem(operation.index, 'ok', key, '等级由累计经验阈值计算，已按成长规则同步。'));
          }
        } else if (key === '角色基础.经验值') {
          if (previousData && operation.hasValue && experience !== undefined && Number.isFinite(experience)) {
            const applied = reconcileExperienceUpdate(target.data, previousData, experience);
            changed ||= applied;
            record(createJsonPatchAuditItem(operation.index, applied ? 'applied' : 'ok', key,
              applied ? '已补齐经验并同步等级、升级奖励。' : '经验已由成长脚本结算，保留天赋加成及后续奖励。'));
          } else {
            const settled = settleExperience(target.data, previousData);
            changed = settled.changed || changed;
            if (settled.requiresInitialization) {
              record(createJsonPatchAuditItem(operation.index, 'skipped', key, '当前存档缺少经验账本，已阻止直接覆盖经验值。'));
            } else {
              record(createJsonPatchAuditItem(operation.index, settled.changed ? 'fixed' : 'ok', key,
                settled.changed ? '已按只读等级补建经验账本并对齐面板经验。' : '经验由成长账本维护，已跳过原始经验覆盖。'));
            }
          }
        } else {
          const result = applyJsonPatchAuditOperation(entry, target.data.stat_data, previousStatData);
          changed ||= result.changed;
          record(result.item);
        }
        yield;
      }
      yield* calibrate();
    }

    const host = globalThis.window?.parent ?? globalThis;
    let deadline = performance.now() + 2;
    const steps = runSteps();
    while (!steps.next().done) {
      if (performance.now() < deadline) continue;
      await new Promise<void>(resolve => host.setTimeout(resolve, 0));
      checkTarget();
      deadline = performance.now() + 2;
    }

    if (changed) {
      settleExperience(target.data, previousData);
      checkTarget();
      const payload = prepareDataForMessageWrite(target.data, messageId, floor.owner);
      await target.mvu.replaceMvuData!(payload, { type: 'message', message_id: messageId });
      if (!floor.isCurrent()) throw Error('校对期间楼层或分支已变更。');
      commitLedgerStateAt(readAmamiState(target.data), messageId, floor.swipeId, floor.owner);
    }

    const pending = counts.skipped + counts.error;
    const summaryParts = [
      counts.fixed && `修正 ${counts.fixed}`,
      counts.applied && `补写 ${counts.applied}`,
      counts.blocked && `阻止 ${counts.blocked}`,
      pending && `待人工 ${pending}`,
    ].filter(Boolean);
    return {
      status: 'done',
      summary: summaryParts.length ? `校对完成：${summaryParts.join(' / ')}` : '校对完成：当前变量路径和值均已同步。',
      items,
    };
  });
}

interface CalibrationChange {
  path: string;
  message: string;
}

function migrateAuditField(
  source: Record<string, unknown>, oldKey: string, target: Record<string, unknown>,
  key: string, parent: string, oldPath: string,
): CalibrationChange {
  const incoming = source[oldKey];
  const existing = target[key];
  if (existing === undefined) target[key] = incoming;
  else if (Array.isArray(existing) && Array.isArray(incoming)) target[key] = [...new Set([...existing, ...incoming])];
  else if (asRecord(existing) && asRecord(incoming)) target[key] = { ...asRecord(incoming), ...asRecord(existing) };
  delete source[oldKey];
  const path = parent + '.' + key;
  return { path, message: `${oldPath} -> ${path} 已迁移到发布变量结构。` };
}

function* normalizeAuditScalars(record: Record<string, unknown>, parent: string[]): Generator<CalibrationChange | undefined> {
  for (const key of Object.keys(record)) {
    const path = [...parent, key];
    const value = record[key];
    const child = asRecord(value);
    if (child) {
      yield;
      yield* normalizeAuditScalars(child, path);
    } else if (!Array.isArray(value)) {
      const normalization = normalizeMvuSchemaScalarValue(path, value);
      if (normalization.changed) {
        record[key] = normalization.value;
        const name = path.join('.');
        yield { path: name, message: `${name} 已按发布变量结构校准为 ${String(normalization.value)}。` };
      } else yield;
    } else yield;
  }
}

// Keep the published migration order while letting the scheduler pause between fields and contacts.
function* calibrateStatData(stat: Record<string, unknown>): Generator<CalibrationChange | undefined> {
  for (const [oldKey, root, key] of [
    ['经验', '角色基础', '经验值'], ['经验值', '角色基础', '经验值'],
    ['堕落', '核心状态', '堕落度'], ['堕落度', '核心状态', '堕落度'],
  ]) {
    if (!(oldKey in stat)) continue;
    const target = asRecord(stat[root]) ?? (stat[root] = {});
    yield migrateAuditField(stat, oldKey, target, key, root, oldKey);
  }
  for (const root of Object.keys(MVU_SCHEMA_CHILD_ALIASES)) {
    const record = asRecord(stat[root]);
    if (!record) continue;
    for (const key of Object.keys(record)) {
      const alias = resolveMvuSchemaChildAlias(root, key);
      yield alias && alias !== key ? migrateAuditField(record, key, record, alias, root, root + '.' + key) : undefined;
    }
  }
  const relationships = asRecord(stat['关系系统']);
  if (relationships) {
    for (const [name, value] of Object.entries(relationships)) {
      const contact = asRecord(value);
      if (name === '在场人物' || !contact) { yield; continue; }
      const parent = '关系系统.' + name;
      for (const key of Object.keys(contact)) {
        const alias = resolveMvuSchemaRelationshipField(key);
        yield alias && alias !== key ? migrateAuditField(contact, key, contact, alias, parent, parent + '.' + key) : undefined;
      }
      yield;
    }
  }
  yield* normalizeAuditScalars(stat, []);
  if (!relationships) return;
  for (const name of Object.keys(relationships)) {
    const canonical = resolveCanonicalRelationshipContactName(name);
    if (canonical && canonical !== name) {
      const pair = { [canonical]: relationships[canonical], [name]: relationships[name], 在场人物: [] };
      const { changes } = calibrateRelationshipNamesInStatData({ 关系系统: pair });
      relationships[canonical] = pair[canonical];
      delete relationships[name];
      yield* changes;
    } else yield;
  }
  const original = relationships['在场人物'];
  const unique = new Set<string>();
  for (const item of Array.isArray(original) ? original : [original]) {
    for (const name of splitCharacterNameList(item)) {
      for (const canonical of resolveCanonicalCharacterTargets(name)) if (canonical) unique.add(canonical);
      yield;
    }
    yield;
  }
  const names = [...unique];
  if (!Array.isArray(original) || original.length !== names.length || names.some((name, i) => original[i] !== name)) {
    relationships['在场人物'] = names;
    yield { path: '关系系统.在场人物', message: `关系系统.在场人物 已校准为 ${names.join('、') || '空列表'}。` };
  }
}

type CompiledOperation = ReturnType<typeof compileAuditOperation>;

function compileAuditOperation(operation: JsonPatchOperationView) {
  const original = parseMvuPatchPath(operation.path);
  const numericValue = toFiniteNumber(operation.rawValue);
  let delta = resolveJsonPatchNumericDelta(operation.op, numericValue);
  if (delta === null && typeof operation.rawValue === 'string') {
    const signed = operation.rawValue.trim().match(/^([+-])\s*(\d+(?:\.\d+)?)$/);
    if (signed) delta = (signed[1] === '-' ? -1 : 1) * Number(signed[2]);
  }
  return { operation, original, path: resolveMvuPatchPath(original), tone: resolveJsonPatchOperationTone(operation.op),
    numericValue, delta };
}

function applyJsonPatchAuditOperation(
  entry: CompiledOperation,
  statData: Record<string, unknown>,
  previousStatData: Record<string, unknown> | null,
) {
  const { operation, path: resolvedPath, original: originalSegments, tone: opTone } = entry;
  if (resolvedPath.status === 'blocked') {
    return {
      changed: false,
      item: createJsonPatchAuditItem(
        operation.index,
        'blocked',
        operation.path,
        `${operation.path} 是运行态或废弃路径，已跳过。`,
      ),
    };
  }

  if (resolvedPath.status === 'skipped') {
    return {
      changed: false,
      item: createJsonPatchAuditItem(
        operation.index,
        'skipped',
        operation.path,
        `${operation.path} 无法安全匹配到性斗学园 v2 路径。`,
      ),
    };
  }

  const { canonicalPath, pathWasFixed } = resolvedPath;
  const previousValue =
    previousStatData === null ? undefined : readRecordPath(previousStatData, resolvedPath.valueSegments);
  const numericPrevious = toFiniteNumber(previousValue);
  const diffNote = formatJsonPatchAuditDiffNote(entry, numericPrevious);
  let changed = false;

  if (opTone === 'remove') {
    const hadCanonicalValue = readRecordPath(statData, resolvedPath.valueSegments) !== undefined;
    if (hadCanonicalValue) {
      unsetRecordPath(statData, resolvedPath.valueSegments);
      changed = true;
    }

    changed ||= unsetOriginalWrongPath(statData, originalSegments, resolvedPath.valueSegments);
    const status: JsonPatchAuditItemStatus = changed ? (pathWasFixed ? 'fixed' : 'applied') : 'ok';
    const message = changed ? `${canonicalPath} 已移除。` : `${canonicalPath} 本来就未写入。`;
    return {
      changed,
      item: createJsonPatchAuditItem(operation.index, status, canonicalPath, message),
    };
  }

  if (!operation.hasValue) {
    return {
      changed: false,
      item: createJsonPatchAuditItem(operation.index, 'skipped', canonicalPath, `${canonicalPath} 没有 value，无法补写。`),
    };
  }

  const rawWriteValue = resolveAuditWriteValue(entry, numericPrevious);
  const schemaNormalization = normalizeMvuSchemaScalarValue(resolvedPath.valueSegments, rawWriteValue);
  const writeValue = schemaNormalization.value;
  if (resolvedPath.append) {
    const appendChanged = appendRecordPathValue(statData, resolvedPath.valueSegments, writeValue);
    changed ||= appendChanged;
  } else {
    const currentValue = readRecordPath(statData, resolvedPath.valueSegments);
    if (!areMvuValuesEqual(currentValue, writeValue)) {
      setMvuRecordPath(statData, resolvedPath.valueSegments, copyWriteValue(writeValue));
      changed = true;
    }
  }

  changed ||= unsetOriginalWrongPath(statData, originalSegments, resolvedPath.valueSegments);
  const valueWasFixed = schemaNormalization.changed;
  const status: JsonPatchAuditItemStatus = changed
    ? pathWasFixed || valueWasFixed
      ? 'fixed'
      : 'applied'
    : pathWasFixed || valueWasFixed
      ? 'fixed'
      : 'ok';
  const pathMessage = pathWasFixed ? `${operation.path} -> ${canonicalPath}` : canonicalPath;
  const actionMessage = changed ? '已写回' : '已同步';

  return {
    changed,
    item: createJsonPatchAuditItem(
      operation.index,
      status,
      canonicalPath,
      `${pathMessage} ${actionMessage}${diffNote}${schemaNormalization.note}`,
    ),
  };
}

function resolveAuditWriteValue(entry: CompiledOperation, previous: number | null) {
  return previous !== null && entry.delta !== null ? previous + entry.delta : entry.operation.rawValue;
}

function formatJsonPatchAuditDiffNote(entry: CompiledOperation, numericPrevious: number | null) {
  const { numericValue: numericRawValue, delta } = entry;
  if (numericPrevious !== null && delta !== null) {
    return `（上一楼 ${numericPrevious} ${delta >= 0 ? '+' : ''}${delta}）`;
  }

  if (numericPrevious !== null && numericRawValue !== null) {
    const delta = numericRawValue - numericPrevious;
    if (delta !== 0) {
      return `（上一楼 ${numericPrevious} -> ${numericRawValue}，差值 ${delta >= 0 ? '+' : ''}${delta}）`;
    }
  }

  return '';
}

function resolveJsonPatchNumericDelta(operation: string, numericRawValue: number | null) {
  if (numericRawValue === null) {
    return null;
  }

  const op = operation.toLowerCase();
  if (op === 'delta' || op === 'inc' || op === 'increase') {
    return numericRawValue;
  }

  if (op === 'dec' || op === 'decrease') {
    return -numericRawValue;
  }

  return null;
}

function parseMvuPatchPath(path: string) {
  const trimmedPath = path.trim();
  const parts = trimmedPath.includes('/')
    ? trimmedPath.split('/').map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'))
    : trimmedPath.split(/[.．]/);

  return parts.map(part => part.trim()).filter(part => part.length > 0 && part !== 'stat_data');
}

function resolveMvuPatchPath(
  originalSegments: string[],
):
  | { status: 'ok'; canonicalPath: string; key: string; pathWasFixed: boolean; valueSegments: string[]; append: boolean }
  | { status: 'blocked' }
  | { status: 'skipped' } {
  if (originalSegments.length === 0) {
    return { status: 'skipped' };
  }

  const originalPath = formatMvuPath(originalSegments);
  const migratedPath = MVU_PATH_MIGRATIONS[originalPath];
  const migratedSegments = migratedPath?.split('.');
  const canonicalSegments = canonicalizeMvuPathSegments(migratedSegments ?? originalSegments);
  if (canonicalSegments === null || canonicalSegments.length === 0) {
    return { status: 'skipped' };
  }

  if (isForbiddenMvuPathSegments(canonicalSegments)) {
    return { status: 'blocked' };
  }

  const append = canonicalSegments.at(-1) === ARRAY_APPEND_SEGMENT;
  const valueSegments = append ? canonicalSegments.slice(0, -1) : canonicalSegments;
  const key = formatMvuPath(valueSegments);
  if (!isWritableMvuPathSegments(valueSegments, key, append)) {
    return { status: 'skipped' };
  }

  const canonicalPath = append ? key + '.-' : key;
  return {
    status: 'ok', canonicalPath, key, pathWasFixed: canonicalPath !== originalPath,
    valueSegments,
    append,
  };
}

function canonicalizeMvuPathSegments(segments: string[]) {
  const normalizedSegments = [...segments];
  let root = findCanonicalSegment(normalizedSegments[0], MVU_ROOT_KEYS);
  if (root === null) {
    const rootAlias = MVU_ROOT_ALIASES[normalizedSegments[0]];
    if (rootAlias === undefined) {
      return null;
    }

    root = rootAlias;
    if (rootAlias !== normalizedSegments[0]) {
      const aliasAsChild = canonicalizeMvuChildSegment(root, normalizedSegments[0]);
      normalizedSegments[0] = root;
      if (aliasAsChild !== null && aliasAsChild !== root && normalizedSegments[1] !== aliasAsChild) {
        normalizedSegments.splice(1, 0, aliasAsChild);
      }
    }
  } else {
    normalizedSegments[0] = root;
  }

  const children = MVU_FIXED_CHILDREN[root] ?? [];
  if (normalizedSegments[1] !== undefined) {
    const child =
      canonicalizeMvuChildSegment(root, normalizedSegments[1]) ??
      findCanonicalSegment(normalizedSegments[1], children);
    if (child !== null) {
      normalizedSegments[1] = child;
    }
  }

  canonicalizeNestedMvuSegments(normalizedSegments);
  return normalizedSegments;
}

function canonicalizeMvuChildSegment(root: string, segment: string) {
  const fixedChild = findCanonicalSegment(segment, MVU_FIXED_CHILDREN[root] ?? []);
  if (fixedChild !== null) {
    return fixedChild;
  }

  return resolveMvuSchemaChildAlias(root, segment);
}

function canonicalizeNestedMvuSegments(segments: string[]) {
  if (segments[0] === '性斗系统' && segments[1] === '胜负规则' && segments[2] !== undefined) {
    const field = findCanonicalSegment(segments[2], ['高潮次数上限', '允许认输']);
    if (field !== null) {
      segments[2] = field;
    }
  }

  if (segments[0] === '关系系统') {
    if (segments[1] !== undefined && segments[1] !== '在场人物') {
      const canonicalName = resolveCanonicalRelationshipContactName(segments[1]);
      if (canonicalName.length > 0) {
        segments[1] = canonicalName;
      }
    }

    if (segments[2] !== undefined) {
      const field = resolveMvuSchemaRelationshipField(segments[2]);
      if (field !== null) {
        segments[2] = field;
      }
    }
  }

  if (segments[0] === '物品系统' && segments[1] === '_装备栏' && segments[2] !== undefined) {
    const slot = findCanonicalSegment(segments[2], EQUIPMENT_SLOT_NAMES);
    if (slot !== null) {
      segments[2] = slot;
    }

    if (segments[3] !== undefined) {
      const field = findCanonicalSegment(segments[3], EQUIPMENT_FIELD_NAMES);
      if (field !== null) {
        segments[3] = field;
      }
    }
  }

  if (segments[0] === '任务系统' && segments[1] === '主线任务' && segments[2] !== undefined) {
    const field = findCanonicalSegment(segments[2], MAIN_TASK_FIELD_NAMES);
    if (field !== null) {
      segments[2] = field;
    }
  }

  if (segments[0] === '任务系统' && ['支线任务', '自由任务'].includes(segments[1]) && segments[3] !== undefined) {
    const field = findCanonicalSegment(segments[3], SIDE_TASK_FIELD_NAMES);
    if (field !== null) {
      segments[3] = field;
    }
  }
}

function isWritableMvuPathSegments(valueSegments: string[], key: string, append: boolean) {
  const [root, second, third] = valueSegments;
  if (!MVU_ROOT_KEYS.includes(root)) {
    return false;
  }

  if (append) {
    return (
      key === '关系系统.在场人物' || key === '任务系统.已完成记录'
    );
  }

  if (valueSegments.length >= 2 && isMvuCalibrationSchemaPathKnown(valueSegments)) {
    return true;
  }

  if (
    key === '关系系统.在场人物' ||
    key === '任务系统.已完成记录'
  ) {
    return true;
  }

  if (root === '临时状态' || root === '永久状态') {
    return second === '状态列表' && valueSegments.length >= 3;
  }

  if (root === '关系系统') {
    return (
      second !== undefined &&
      (second === '在场人物' || valueSegments.length === 2 || resolveMvuSchemaRelationshipField(third ?? '') !== null)
    );
  }

  if (root === '物品系统') {
    return (
      key === '物品系统._天海信用点' ||
      (second === '背包' && valueSegments.length >= 3) ||
      (second === '_装备栏' && valueSegments.length >= 2)
    );
  }

  if (root === '技能系统') {
    return (second === '主动技能' || second === '$天赋') && valueSegments.length >= 2;
  }

  if (root === '任务系统') {
    return (
      (second === '主线任务' && valueSegments.length >= 3) ||
      (['支线任务', '自由任务'].includes(second) && valueSegments.length >= 3)
    );
  }

  if (root === '性斗系统') {
    return (
      ['性斗系统.对手名称', '性斗系统.性斗类型'].includes(key) ||
      (second === '胜负规则' && ['高潮次数上限', '允许认输'].includes(third))
    );
  }

  const fixedChildren = MVU_FIXED_CHILDREN[root] ?? [];
  return valueSegments.length === 2 && fixedChildren.includes(second);
}

function isForbiddenMvuPathSegments(segments: string[]) {
  const path = formatMvuPath(segments.filter(segment => segment !== ARRAY_APPEND_SEGMENT));
  return MVU_FORBIDDEN_PATHS.some(forbidden => path === forbidden || path.startsWith(`${forbidden}.`));
}

function findCanonicalSegment(segment: string | undefined, candidates: string[]) {
  if (segment === undefined) {
    return null;
  }

  const direct = candidates.find(candidate => candidate === segment);
  if (direct !== undefined) {
    return direct;
  }

  const normalizedSegment = normalizeMvuSegment(segment);
  return candidates.find(candidate => normalizeMvuSegment(candidate) === normalizedSegment) ?? null;
}

function normalizeMvuSegment(segment: string) {
  return segment.replace(/[ _$.\-—/\\\s]/g, '').toLowerCase();
}

function formatMvuPath(segments: string[]) {
  return segments.filter(segment => segment.length > 0).join('.');
}

function readPreviousMvuData(messageId: number) {
  for (let id = messageId - 1; id >= Math.max(0, messageId - 8); id--) {
    const data = asRecord(readMvuData(id));
    if (asRecord(data?.stat_data)) return { messageId: id, data: structuredClone(data) as ExperienceData };
  }
  return null;
}

async function getWritableMvuTarget(floor: AuditFloor) {
  for (const runtime of getTavernRuntimeCandidates()) {
    try {
      await runtime.waitGlobalInitialized?.('Mvu');
    } catch {
      // Detached renderers can still expose the initialized MVU directly.
    }
    const mvu = runtime.Mvu;
    if (!mvu?.getMvuData || !mvu.replaceMvuData) continue;
    let record = asRecord(mvu.getMvuData({ type: 'message', message_id: floor.messageId }));
    if (!record && floor.owner?.chat?.length === floor.messageId + 1) {
      record = asRecord(mvu.getMvuData({ type: 'message', message_id: 'latest' }));
    }
    if (record) {
      const data = structuredClone(record) as ExperienceData;
      if (!asRecord(data.stat_data)) data.stat_data = {};
      return { mvu, data };
    }
  }
  throw Error('MVU replaceMvuData is unavailable');
}

function readRecordPath(source: unknown, path: string[]) {
  let current: unknown = source;
  for (const segment of path) {
    if (Array.isArray(current)) {
      if (!/^\d+$/.test(segment)) {
        return undefined;
      }

      current = current[Number(segment)];
      continue;
    }

    const record = asRecord(current);
    if (record === null || !(segment in record)) {
      return undefined;
    }

    current = record[segment];
  }

  return current;
}

function setMvuRecordPath(target: Record<string, unknown>, path: string[], value: unknown) {
  let current: unknown = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index];
    const nextSegment = path[index + 1];

    if (Array.isArray(current)) {
      const arrayIndex = Number(segment);
      if (!Number.isInteger(arrayIndex) || arrayIndex < 0) {
        return;
      }

      if (
        current[arrayIndex] === undefined ||
        typeof current[arrayIndex] !== 'object' ||
        current[arrayIndex] === null
      ) {
        current[arrayIndex] = /^\d+$/.test(nextSegment) || nextSegment === ARRAY_APPEND_SEGMENT ? [] : {};
      }

      current = current[arrayIndex];
      continue;
    }

    const record = asRecord(current);
    if (record === null) {
      return;
    }

    const next = record[segment];
    if (next === null || typeof next !== 'object') {
      record[segment] = /^\d+$/.test(nextSegment) || nextSegment === ARRAY_APPEND_SEGMENT ? [] : {};
    }

    current = record[segment];
  }

  const lastSegment = path.at(-1);
  if (lastSegment === undefined) {
    return;
  }

  if (Array.isArray(current)) {
    if (lastSegment === ARRAY_APPEND_SEGMENT) {
      current.push(value);
      return;
    }

    const arrayIndex = Number(lastSegment);
    if (Number.isInteger(arrayIndex) && arrayIndex >= 0) {
      current[arrayIndex] = value;
    }
    return;
  }

  const record = asRecord(current);
  if (record !== null) {
    record[lastSegment] = value;
  }
}

function appendRecordPathValue(target: Record<string, unknown>, path: string[], value: unknown) {
  const currentValue = readRecordPath(target, path);
  let arrayValue: unknown[];
  if (Array.isArray(currentValue)) {
    arrayValue = currentValue;
  } else {
    arrayValue = [];
    setMvuRecordPath(target, path, arrayValue);
  }

  if (arrayValue.some(item => areMvuValuesEqual(item, value))) {
    return false;
  }

  arrayValue.push(copyWriteValue(value));
  return true;
}

function unsetRecordPath(target: Record<string, unknown>, path: string[]) {
  let current: unknown = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index];
    current = Array.isArray(current) ? current[Number(segment)] : asRecord(current)?.[segment];
    if (current === undefined || current === null) {
      return false;
    }
  }

  const lastSegment = path.at(-1);
  if (lastSegment === undefined) {
    return false;
  }

  if (Array.isArray(current)) {
    const arrayIndex = Number(lastSegment);
    if (Number.isInteger(arrayIndex) && arrayIndex >= 0 && arrayIndex < current.length) {
      current.splice(arrayIndex, 1);
      return true;
    }
    return false;
  }

  const record = asRecord(current);
  if (record !== null && lastSegment in record) {
    delete record[lastSegment];
    return true;
  }

  return false;
}

function unsetOriginalWrongPath(
  statData: Record<string, unknown>,
  originalSegments: string[],
  canonicalSegments: string[],
) {
  if (
    originalSegments.length === 0 ||
    originalSegments.includes(ARRAY_APPEND_SEGMENT) ||
    formatMvuPath(originalSegments) === formatMvuPath(canonicalSegments)
  ) {
    return false;
  }

  return unsetRecordPath(statData, originalSegments);
}

function areMvuValuesEqual(left: unknown, right: unknown) {
  const leftNumber = toFiniteNumber(left);
  const rightNumber = toFiniteNumber(right);
  if (leftNumber !== null && rightNumber !== null) {
    return leftNumber === rightNumber;
  }

  return JSON.stringify(left) === JSON.stringify(right);
}

function toFiniteNumber(value: unknown) {
  const unwrapped = unwrapMvuValue(value);
  if (typeof unwrapped === 'number' && Number.isFinite(unwrapped)) {
    return unwrapped;
  }

  if (typeof unwrapped === 'string' && unwrapped.trim().length > 0) {
    const parsed = Number(unwrapped);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function copyWriteValue(value: unknown) {
  return value !== null && typeof value === 'object' ? structuredClone(value) : value;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function unwrapMvuValue(value: unknown) {
  return Array.isArray(value) ? value[0] : value;
}

function readMvuData(messageId: number | 'latest') {
  for (const runtime of getTavernRuntimeCandidates()) {
    try {
      const value = runtime.Mvu?.getMvuData?.({ type: 'message', message_id: messageId });
      if (value !== null && value !== undefined) {
        return value;
      }
    } catch {
      // Try the next runtime candidate. Iframes may expose MVU only on the parent window.
    }
  }

  return null;
}

function getTavernRuntimeCandidates() {
  const candidates: TavernVariableGlobal[] = [globalThis as TavernVariableGlobal];
  try {
    if (typeof window !== 'undefined' && window.parent !== window) {
      candidates.push(window.parent as unknown as TavernVariableGlobal);
    }
  } catch {
    // Cross-frame access may be blocked in some preview containers.
  }

  return candidates.filter((candidate, index) => candidates.indexOf(candidate) === index);
}
