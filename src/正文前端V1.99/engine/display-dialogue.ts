import type { ContentRendererContext } from '../types/content-renderer';
import type { DialogueMapEntry, DialogueSplitResult } from '../types/narrative';
import { splitDialogueSource } from './dialogue-splitter';
import { deriveKnownCharactersForContent } from './known-characters';

type DisplayInput = {
  content: string;
  fallbackNpc: string;
  role: string | null;
  alias: string;
  systemName?: string;
};

// 同一楼层的内嵌舞台和全屏共用一份只读映射。替换映射后旧解析结果可随它一起释放。
const parsed = new WeakMap<DialogueMapEntry[], DisplayInput & {
  id: number;
  conservative: boolean;
  result: DialogueSplitResult;
}>();

export function readDisplayDialogue(
  context: Pick<ContentRendererContext, 'message_id' | 'dialogue_map' | 'during_streaming'>,
  input: DisplayInput,
): DialogueSplitResult {
  const { message_id: id, dialogue_map: map } = context;
  const { content, fallbackNpc, role, alias, systemName } = input;
  const conservative = !map.length || context.during_streaming || map.some(entry => entry.kind === 'speech');
  const cached = parsed.get(map);
  if (cached && cached.id === id && cached.content === content && cached.fallbackNpc === fallbackNpc &&
      cached.role === role && cached.alias === alias && cached.systemName === systemName &&
      cached.conservative === conservative) return cached.result;

  const primary = role ?? alias;
  const characters = new Set(deriveKnownCharactersForContent(content, fallbackNpc, primary, systemName));
  for (const entry of map) {
    if (entry.speaker?.trim()) characters.add(entry.speaker.trim());
    if (entry.focus?.trim()) characters.add(entry.focus.trim());
  }
  const names = ['{{user}}', primary, alias, systemName, '你', '我'].map(name => name?.trim() ?? '').filter(Boolean);
  const result = splitDialogueSource({
    id: 'content-message-' + id,
    messageId: String(id),
    content,
    knownCharacters: [...characters],
    userAliases: [...new Set(names)],
    primaryUserName: primary,
    dialogueMap: map,
    speakerInferenceMode: conservative ? 'conservative' : 'normal',
  });
  parsed.set(map, { ...input, id, conservative, result });
  return result;
}
