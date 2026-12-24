/**
 * Local zero-CDN implementation of MVU Zod schema registration.
 * Protocol-compatible with StageDog/tavern_resource `mvu_zod.js` without its
 * 5 unused/remote jsDelivr ESM sub-imports.
 */

const HOST_REGISTERED_KEY = '__amamiMvuSchemaRegisteredV1';

type RegisterableSchema = any;
type SchemaInput = RegisterableSchema | (() => RegisterableSchema);

function getHostWindow(): any {
  if (typeof window === 'undefined') return globalThis;
  try {
    if (window.parent && window.parent !== window && (window.parent as any).SillyTavern) {
      return window.parent;
    }
  } catch {
    // Cross-origin parent inaccessible; stay on current window.
  }
  return window;
}

function toDotPath(path: ReadonlyArray<PropertyKey>): string {
  const parts: string[] = [];
  for (const segment of path) {
    if (typeof segment === 'number') {
      parts.push(`[${segment}]`);
    } else if (typeof segment === 'symbol') {
      parts.push(`[${JSON.stringify(String(segment))}]`);
    } else if (/[^\w$\u4e00-\u9fa5-]/.test(segment)) {
      parts.push(`[${JSON.stringify(segment)}]`);
    } else {
      if (parts.length > 0) parts.push('.');
      parts.push(segment);
    }
  }
  return parts.join('');
}

function deepClone<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Fallback for non-cloneable properties.
    }
  }
  if (Array.isArray(value)) {
    return value.map(item => deepClone(item)) as unknown as T;
  }
  if (value instanceof Date) {
    return new Date(value.getTime()) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = deepClone(v);
  }
  return out as T;
}

function stripQuotes(text: string): string {
  return text.replace(/^[\\"'` ]*(.*?)[\\"'` ]*$/, '$1');
}

function normalizeTargetPath(raw: string): string {
  return stripQuotes(String(raw ?? '')).replace(/^(?:stat_data|status_current_variables)\./, '');
}

function parseCommandValue(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  const parsed = (() => {
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    if (trimmed === 'null') return null;
    if (trimmed === 'undefined') return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
        try {
          const evaluated = new Function(`return ${trimmed};`)();
          if (evaluated && typeof evaluated === 'object') return evaluated;
        } catch {
          // Ignore JS-literal fallback error.
        }
      }
    }
    try {
      const yamlApi = (globalThis as any).YAML ?? (typeof window !== 'undefined' ? (window as any).YAML : undefined);
      if (yamlApi && typeof yamlApi.parse === 'function') {
        return yamlApi.parse(trimmed);
      }
    } catch {
      // Fall through to trimmed string.
    }
    return stripQuotes(raw);
  })();

  if (parsed instanceof Date) return parsed.toISOString();
  if (Array.isArray(parsed)) {
    return parsed.map(item => (item instanceof Date ? item.toISOString() : item));
  }
  return parsed;
}

function notify(level: 'warn' | 'error', body: string, title: string) {
  const globalAny = globalThis as any;
  const toastrApi = globalAny.toastr;
  if (toastrApi) {
    toastrApi[level === 'warn' ? 'warning' : 'error'](body.replaceAll('\n', '<br>'), `[MVU zod]${title}`, {
      escapeHtml: false,
    });
  }
  console[level](`${title}\n${body}`);
}

interface SchemaRegistrationHandle {
  token: string;
  stop: () => void;
}

export interface RegisterMvuSchemaResult {
  registered: boolean;
  stop: () => void;
}

export function registerMvuSchemaWithDisposer(
  schemaInput: SchemaInput,
  options?: { force?: boolean; takeover?: boolean },
): RegisterMvuSchemaResult {
  const noop = () => {};
  const host = getHostWindow();
  const existing = host[HOST_REGISTERED_KEY] as SchemaRegistrationHandle | boolean | undefined;
  if (!options?.force && !options?.takeover && existing) {
    return { registered: false, stop: noop };
  }

  const globalAny = globalThis as any;
  const zodRoot = globalAny.z ?? host.z;
  const lodash = globalAny._ ?? host._;
  const eventOnFn = globalAny.eventOn ?? host.eventOn;
  const registerVariableSchemaFn = globalAny.registerVariableSchema ?? host.registerVariableSchema;
  const jq = globalAny.$ ?? host.$;

  if (!zodRoot || !lodash || typeof eventOnFn !== 'function') {
    console.warn('[性斗学园] 缺少 z / _ / eventOn 运行时，跳过本地 MVU Schema 注册');
    return { registered: false, stop: noop };
  }

  if (existing && typeof existing === 'object' && typeof existing.stop === 'function') {
    try {
      existing.stop();
    } catch {
      // Ignore cleanup errors from an already-unloaded script frame.
    }
  }

  const zodNs = zodRoot.z ?? zodRoot;

  const resolveSchema = () => {
    const raw = typeof schemaInput === 'function' ? schemaInput() : schemaInput;
    const schema =
      zodNs.ZodObject && raw instanceof zodNs.ZodObject && typeof zodNs.looseObject === 'function'
        ? zodNs.looseObject(raw.shape)
        : raw;
    if (typeof registerVariableSchemaFn === 'function') {
      registerVariableSchemaFn(zodNs.object({ stat_data: schema }), { type: 'message' });
    }
    return schema;
  };

  resolveSchema();

  const stopHandles: Array<() => void> = [];
  const bindEvent = (eventName: string, listener: (...args: any[]) => void) => {
    const handle = eventOnFn(eventName, listener);
    if (handle && typeof handle.stop === 'function') {
      stopHandles.push(() => handle.stop());
    }
  };

  const token = `amami_schema_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    while (stopHandles.length > 0) {
      const fn = stopHandles.pop();
      try {
        fn?.();
      } catch {
        // Ignore teardown errors when the frame is already closing.
      }
    }
    const current = host[HOST_REGISTERED_KEY] as SchemaRegistrationHandle | undefined;
    if (current && typeof current === 'object' && current.token === token) {
      delete host[HOST_REGISTERED_KEY];
    }
  };

  host[HOST_REGISTERED_KEY] = { token, stop } satisfies SchemaRegistrationHandle;
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', stop, { once: true });
    stopHandles.push(() => window.removeEventListener('pagehide', stop));
  }

  bindEvent('mag_variable_initialized', (variables: any, swipeIndex: number) => {
    const schema = resolveSchema();
    try {
      const parsed = schema.safeParse(lodash.get(variables, 'stat_data', {}), { reportInput: true });
      if (parsed.success) {
        variables.stat_data = { ...variables.stat_data, ...parsed.data };
        return;
      }
      const message = typeof zodNs.prettifyError === 'function' ? zodNs.prettifyError(parsed.error) : String(parsed.error);
      notify('error', message, `开局 '${(swipeIndex ?? 0) + 1}' 变量初始化失败`);
    } catch (error: any) {
      notify(
        'error',
        error?.stack ? String(error.stack) : `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}`,
        `第 ${(swipeIndex ?? 0) + 1} 条开场白的变量初始化失败`,
      );
    }
  });

  bindEvent('mag_command_parsed_for_zod', (variables: any, commands: any[], _ctx: any, reportError?: (msg: string) => void) => {
    const schema = resolveSchema();
    const notifyEnabled = typeof jq === 'function' ? Boolean(jq('#mvu_notification_error').prop('checked')) : false;

    const emitCommandError = (detail: string, command: any) => {
      const title = `发生变量更新错误, 可能需要重Roll: ${command.full_match}`;
      if (typeof reportError === 'function') {
        reportError(`${title}\n${detail}`);
      } else if (notifyEnabled) {
        notify('warn', detail, title);
      }
    };

    const validateDraft = (draft: any, command: any, shouldReport: boolean) => {
      let detail = '';
      try {
        const parsed = schema.safeParse(draft, { reportInput: true });
        if (parsed.success) return parsed.data;
        const issues = lodash.sortBy([...(parsed.error?.issues ?? [])], (issue: any) => issue.path?.length ?? 0);
        detail = issues
          .flatMap((issue: any) => {
            const lines = [`[校验失败] ${issue.message}`];
            if (issue.path?.length) lines.push(`  -> 路径: ${toDotPath(issue.path)}`);
            if (issue.input !== undefined) lines.push(`  -> 输入: ${JSON.stringify(issue.input)}`);
            return lines;
          })
          .join('\n');
      } catch (error: any) {
        detail = error?.stack ? String(error.stack) : `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}`;
      }
      if (shouldReport) emitCommandError(detail, command);
      return null;
    };

    const isReadOnlyPath = (pathInput: string | string[]) => {
      const segments = typeof pathInput === 'string' ? lodash.toPath(pathInput) : pathInput;
      return segments.some((segment: string) => segment.startsWith('_'));
    };

    const applyCommand = (draft: any, command: any): any => {
      switch (command.type) {
        case 'set': {
          if (command.args.length === 3) command.args.splice(1, 1);
          const target = normalizeTargetPath(command.args[0]);
          if (isReadOnlyPath(target)) return null;
          if (target) {
            lodash.set(draft, target, parseCommandValue(command.args[1]));
          } else {
            draft = parseCommandValue(command.args[1]);
          }
          return validateDraft(draft, command, true);
        }
        case 'add': {
          const target = normalizeTargetPath(command.args[0]);
          if (!target || isReadOnlyPath(target)) return null;
          const current = lodash.get(draft, target);
          const currentType = typeof current;
          if (currentType !== 'number') {
            emitCommandError(
              [
                `[校验失败] 不能对非数字类型 '${currentType}' 进行加减运算`,
                `  -> 路径: ${target}`,
                `  -> 原值: ${JSON.stringify(current)}`,
              ].join('\n'),
              command,
            );
            return null;
          }
          const delta = parseCommandValue(command.args[1]);
          lodash.update(draft, target, (v: number) => v + Number(delta));
          return validateDraft(draft, command, true);
        }
        case 'insert': {
          const target = normalizeTargetPath(command.args[0]);
          if (isReadOnlyPath(target)) return null;
          const keyOrIndex = parseCommandValue(command.args[1]);
          const value = parseCommandValue(command.args.at(-1));
          const insertInto = (state: any, shouldReport: boolean) => {
            const container = target === '' ? state : lodash.get(state, target);
            const isArr = Array.isArray(container);
            if (command.args.length === 2) {
              if (isArr) container.push(value);
              else lodash.assign(container, value);
            } else if (isArr) {
              container.splice(keyOrIndex === '-' ? container.length : Number(keyOrIndex), 0, value);
            } else {
              container[String(keyOrIndex)] = value;
            }
            return validateDraft(state, command, shouldReport);
          };
          const existing = target === '' ? draft : lodash.get(draft, target);
          const isNil = existing === null || existing === undefined;
          if (!isNil && !Array.isArray(existing) && !lodash.isPlainObject(existing)) return null;
          if (!isNil) return insertInto(draft, true);
          const asObject = deepClone(draft);
          lodash.set(asObject, target, {});
          const objectResult = insertInto(asObject, false);
          if (objectResult) return objectResult;
          const asArray = deepClone(draft);
          lodash.set(asArray, target, []);
          return insertInto(asArray, true);
        }
        case 'delete': {
          const joined = command.args.map(normalizeTargetPath).join('.');
          const segments = lodash.toPath(joined);
          if (isReadOnlyPath(segments)) return null;
          const parentPath = lodash.dropRight(segments);
          const parent = lodash.get(draft, parentPath);
          if (Array.isArray(parent)) {
            lodash.pullAt(parent, Number(lodash.last(segments)));
          } else {
            lodash.unset(draft, segments);
          }
          return validateDraft(draft, command, true);
        }
        default:
          return null;
      }
    };

    const handledIndices: number[] = [];
    commands.forEach((command, idx) => {
      let draft = deepClone(variables.stat_data);
      if (command.type === 'move') {
        const src = normalizeTargetPath(command.args[0]);
        if (!lodash.has(draft, src)) {
          emitCommandError(`移动源路径不存在: ${src}`, command);
          return;
        }
        const movedValue = lodash.get(draft, src);
        const dest = normalizeTargetPath(command.args[1]);
        draft = applyCommand(draft, { ...command, type: 'delete', args: [src] });
        if (draft !== null) {
          draft = applyCommand(draft, { ...command, type: 'set', args: [dest, movedValue] });
        }
      } else {
        draft = applyCommand(draft, command);
      }

      const deletedPaths =
        command.type === 'delete'
          ? [lodash.toPath(command.args.map(normalizeTargetPath).join('.'))]
          : command.type === 'move'
            ? [lodash.toPath(normalizeTargetPath(command.args[0]))]
            : [];
      const removedKey =
        draft !== null && deletedPaths.some(p => lodash.has(variables.stat_data, p) && !lodash.has(draft, p));

      if (draft === null || (!removedKey && lodash.isEqual(draft, lodash.pick(variables.stat_data, Object.keys(draft))))) {
        return;
      }

      deletedPaths.forEach(p => {
        if (!lodash.has(draft, p)) lodash.unset(variables.stat_data, p);
      });
      variables.stat_data = { ...variables.stat_data, ...draft };
      handledIndices.push(idx);
    });
    lodash.pullAt(commands, handledIndices);
  });

  bindEvent('mag_command_parsed_ended_for_zod', (_variables: any, commands: any[]) => {
    commands.length = 0;
  });

  bindEvent('mag_variable_update_ended_for_zod', (variables: any) => {
    lodash.set(variables, 'schema', '没有用别管这个');
    lodash.unset(variables, 'display_data');
    lodash.unset(variables, 'delta_data');
  });

  console.info('[性斗学园] 本地零网络 MVU Schema 注册成功');
  return { registered: true, stop };
}

export function registerMvuSchema(
  schemaInput: SchemaInput,
  options?: { force?: boolean; takeover?: boolean },
): boolean {
  return registerMvuSchemaWithDisposer(schemaInput, options).registered;
}
