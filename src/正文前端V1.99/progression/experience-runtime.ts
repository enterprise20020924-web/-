import { syncPlayerIdentityVariable } from '../identity/selection';
import { createAiExperienceSettlement } from './ai-experience';
import { settleExperience } from './experience';

/**
 * 在 V1.99 首屏初始化阶段同步挂载核心经验与身份结算监听，
 * 与 installAmamiStateRuntime() 同级就绪，避免首轮 AI 回复落入懒加载维护分包的空窗期。
 */
export function installCoreExperienceRuntime(): () => void {
  if (typeof eventOn !== 'function') return () => {};

  const aiExperience = createAiExperienceSettlement();
  const readChatVariables = () =>
    typeof getVariables === 'function' ? getVariables({ type: 'chat' }) : {};

  const onCommandParsed = eventOn('mag_command_parsed', (variables, commands) => {
    aiExperience.capture(variables, commands);
  });

  const onUpdateEnded = eventOn('mag_variable_update_ended', (variables, variablesBeforeUpdate) => {
    syncPlayerIdentityVariable(variables, readChatVariables());
    aiExperience.settle(variables, variablesBeforeUpdate);
  });

  const onBeforeMessageUpdate = eventOn('mag_before_message_update', context => {
    syncPlayerIdentityVariable(context.variables, readChatVariables());
    settleExperience(context.variables);
  });

  return () => {
    onCommandParsed.stop();
    onUpdateEnded.stop();
    onBeforeMessageUpdate.stop();
  };
}
