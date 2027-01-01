import { resolveFullbodyAssetUrl } from '../portrait-registry';

export const choiceChibiUrls = [
  new URL(
    '阿洛娜_Q版立绘_v1.png',
    'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@a43f8af59b/llm1/全身立绘/',
  ).href,
  resolveFullbodyAssetUrl('普拉娜_Q版立绘_v1.png'),
];
