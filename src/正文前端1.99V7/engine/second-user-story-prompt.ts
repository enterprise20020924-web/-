import { wrapIdentityPresetRgbNames } from './preset-rgb-names';
import { stripRgbTags } from './rgb-names';

export const SECOND_USER_STORY_LEGACY_PROMPT_IDS = [
  'baipo-second-user-shittim-introduction-v1',
  'baipo-second-user-shittim-introduction-shizuya-v1',
  'baipo-second-user-shittim-introduction-v2',
  'baipo-second-user-shittim-introduction-shizuya-v2',
] as const;
export const SECOND_USER_STORY_SOURCE_MESSAGE_ID = 3;
export const SECOND_USER_SHIZUYA_STORY_NOTE = '（学园里没几个人知道什亭之匣，包括神崎凛）';

const secondUserStories = new Map<string, () => Promise<string>>([
  [
    'f_magic_girl',
    async () => {
      const { default: story } = await import(
        /* webpackChunkName: "shizuya-shittim" */ './shizuya-shittim-introduction.txt?raw'
      );
      return `${story.trimEnd()}\n\n${SECOND_USER_SHIZUYA_STORY_NOTE}`;
    },
  ],
  [
    'f_gyaru',
    async () => (await import(/* webpackChunkName: "gyaru-shittim" */ './gyaru-shittim-introduction.txt?raw')).default,
  ],
  [
    'f_chuuni',
    async () => (await import(/* webpackChunkName: "chuuni-shittim" */ './chuuni-shittim-introduction.txt?raw')).default,
  ],
]);

export function usesSecondUserStoryInput(identityId: string | null | undefined) {
  return secondUserStories.has(identityId ?? '');
}

type StoryInputChatMessage = {
  message_id: number;
  role: string;
  is_hidden?: boolean;
  message?: string;
  extra?: Record<string, unknown>;
};

export function isBattleLogStoryMessage(message: { extra?: Record<string, unknown> } | null | undefined) {
  return message?.extra?.bp_battle_log_request === true;
}

export function resolveSecondUserStoryGenerationMessage(messages: readonly StoryInputChatMessage[]) {
  const visibleMessages = messages.filter(message => message.is_hidden !== true);
  const latestMessage = visibleMessages.at(-1);
  if (
    latestMessage?.role === 'user' &&
    latestMessage.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID &&
    !isBattleLogStoryMessage(latestMessage)
  ) {
    return latestMessage;
  }

  const isEmptyFourthMessagePlaceholder =
    latestMessage?.role === 'assistant' &&
    latestMessage.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID + 1 &&
    typeof latestMessage.message === 'string' &&
    latestMessage.message.trim().length === 0;
  if (!isEmptyFourthMessagePlaceholder) {
    return null;
  }

  const sourceUserMessage = visibleMessages.at(-2);
  return sourceUserMessage?.role === 'user' &&
    sourceUserMessage.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID &&
    !isBattleLogStoryMessage(sourceUserMessage)
    ? sourceUserMessage
    : null;
}

export async function buildSecondUserStoryInput(
  message: string,
  userRoleName: string | null | undefined,
  identityId: string | null | undefined,
) {
  const readStory = secondUserStories.get(identityId ?? '');
  if (readStory === undefined) return null;
  const existing =
    /(<amami_opening_instruction\b[^>]*\bscene\s*=\s*["']shittim-introduction["'][^>]*>)([\s\S]*?)(<\/amami_opening_instruction\s*>)/i.exec(
      message,
    );
  if (existing) {
    let body = existing[2];
    if (identityId === 'f_magic_girl' && !stripRgbTags(body).includes(SECOND_USER_SHIZUYA_STORY_NOTE)) {
      body = `${body.trimEnd()}\n\n${SECOND_USER_SHIZUYA_STORY_NOTE}\n`;
    }
    body = wrapIdentityPresetRgbNames(body, identityId, userRoleName);
    if (body === existing[2]) return null;
    const replacement = `${existing[1]}${body}${existing[3]}`;
    return message.replace(existing[0], () => replacement);
  }
  const body = wrapIdentityPresetRgbNames(await readStory(), identityId, userRoleName);
  return `${message.trimEnd()}\n\n<amami_opening_instruction scene="shittim-introduction">\n${body}\n</amami_opening_instruction>`;
}
