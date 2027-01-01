import { resolveStageBackgroundFiles, resolveStageBackgroundUrls } from '../engine/stage-backgrounds';
import {
  iterateVariableSnapshots,
  readFirstPathValue,
  readPath,
  unwrapMvuValue,
} from '../engine/tavern-variable-runtime';

export interface MobileStageSceneView {
  timeLabel: string;
  locationLabel: string;
  backgroundUrls: string[];
}

const FALLBACK_STAGE_LOCATION_LABELS = new Set(['初始点', '初始地'].map(normalizeStageLocationName));

const STAGE_DATE_PATHS = [
  ['stat_data', '时间系统', '日期'],
  ['时间系统', '日期'],
];
const STAGE_WEEKDAY_PATHS = [
  ['stat_data', '时间系统', '星期'],
  ['时间系统', '星期'],
];
const STAGE_TIME_PATHS = [
  ['stat_data', '时间系统', '时间'],
  ['时间系统', '时间'],
];
const STAGE_LOCATION_PATHS = [
  ['stat_data', '位置系统', '地点名称'],
  ['位置系统', '地点名称'],
  ['stat_data', '位置系统', '当前地点'],
  ['位置系统', '当前地点'],
  ['stat_data', '位置系统', '地点'],
  ['位置系统', '地点'],
  ['stat_data', '位置系统', '当前位置'],
  ['位置系统', '当前位置'],
  ['stat_data', '位置系统', '区域'],
  ['位置系统', '区域'],
  ['stat_data', '位置系统', '当前区域'],
  ['位置系统', '当前区域'],
  ['stat_data', '世界', '当前地点'],
  ['世界', '当前地点'],
  ['stat_data', '地点名称'],
  ['地点名称'],
  ['stat_data', '当前地点'],
  ['当前地点'],
  ['stat_data', '地点'],
  ['地点'],
  ['stat_data', '当前位置'],
  ['当前位置'],
  ['stat_data', '区域'],
  ['区域'],
  ['stat_data', '当前区域'],
  ['当前区域'],
];

export function readMobileStageSceneView(messageId: number, variableRevision = 0): MobileStageSceneView {
  return deriveMobileStageSceneView(iterateVariableSnapshots(messageId, variableRevision));
}

export function deriveMobileStageSceneView(snapshots: Iterable<unknown>): MobileStageSceneView {
  const timeLabel = readStageTimeLabel(snapshots);
  const locationLabel = readStageLocationLabel(snapshots);

  return {
    timeLabel,
    locationLabel,
    backgroundUrls: resolveStageBackgroundUrls(locationLabel),
  };
}

export function resolveMobileStageBackgroundFiles(locationName: string) {
  return resolveStageBackgroundFiles(locationName);
}

function readStageTimeLabel(snapshots: Iterable<unknown>) {
  const date = readFirstPathValue(snapshots, STAGE_DATE_PATHS);
  const weekday = readFirstPathValue(snapshots, STAGE_WEEKDAY_PATHS);
  const time = readFirstPathValue(snapshots, STAGE_TIME_PATHS);
  const parts = uniqueNonEmpty([formatStageDate(date), formatStageWeekday(weekday), formatStageClock(time)]);

  return parts.length > 0 ? parts.join(' ') : '时间未同步';
}

function readStageLocationLabel(snapshots: Iterable<unknown>) {
  for (const snapshot of snapshots) {
    for (const path of STAGE_LOCATION_PATHS) {
      const normalizedValue = String(unwrapMvuValue(readPath(snapshot, path)) ?? '').trim();
      if (normalizedValue.length > 0 && !isFallbackStageLocationLabel(normalizedValue)) {
        return normalizedValue;
      }
    }
  }

  return '地点未同步';
}

function normalizeStageLocationName(value: string) {
  return value
    .trim()
    .replace(/\s+/g, '')
    .replace(/[／]/g, '/')
    .replace(/[－–—−]/g, '-');
}

function isFallbackStageLocationLabel(locationName: string) {
  return FALLBACK_STAGE_LOCATION_LABELS.has(normalizeStageLocationName(locationName));
}

function formatStageDate(value: unknown) {
  const normalizedValue = String(unwrapMvuValue(value) ?? '').trim();
  const dateMatch = normalizedValue.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
  if (dateMatch === null) {
    return normalizedValue;
  }

  return `${dateMatch[1]}年${Number(dateMatch[2])}月${Number(dateMatch[3])}日`;
}

function formatStageWeekday(value: unknown) {
  const normalizedValue = String(unwrapMvuValue(value) ?? '').trim();
  const weekdayMap: Record<string, string> = {
    '0': '星期日',
    '1': '星期一',
    '2': '星期二',
    '3': '星期三',
    '4': '星期四',
    '5': '星期五',
    '6': '星期六',
    '7': '星期日',
    日: '星期日',
    天: '星期日',
    一: '星期一',
    二: '星期二',
    三: '星期三',
    四: '星期四',
    五: '星期五',
    六: '星期六',
  };

  return weekdayMap[normalizedValue] ?? normalizedValue.replace(/^周/, '星期');
}

function formatStageClock(value: unknown) {
  const normalizedValue = String(unwrapMvuValue(value) ?? '').trim();
  const timeMatch = normalizedValue.match(/^(\d{1,2})[:：](\d{1,2})$/);
  if (timeMatch === null) {
    return normalizedValue;
  }

  return `${timeMatch[1].padStart(2, '0')}:${timeMatch[2].padStart(2, '0')}`;
}

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map(value => value?.trim() ?? '').filter(value => value.length > 0)));
}
