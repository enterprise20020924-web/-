// One fixed floor for comparing the same lines, portraits and location in each camera.
const lines = [
  [null, '钟声传过中心广场。一枚银色的校徽在水池边闪了一下。'],
  ['响木天音', '静夜，借我一分钟。'],
  ['小夜月静夜', '我刚好路过。怎么了？'],
  ['响木天音', '刚好路过学生会？那可真是稀罕事。'],
  ['小夜月静夜', '我是来还图书馆的钥匙的。'],
  ['响木天音', '那你的校徽，怎么会落在昨晚锁着的钟楼里？'],
  [null, '小夜月静夜攥紧了背包的肩带。'],
  ['响木天音', '别紧张。我只想知道，你当时有没有听见第二声钟响。', '小夜月静夜'],
  ['小夜月静夜', '……你也听见了？'],
  ['响木天音', '钟楼的电源已经断了三年了。昨晚八点整，值班室的录音里却有两声钟响，第二声比第一声晚了足足七秒。'],
  ['中岛诗织', '天音，你要的图纸。西侧连廊下面，还有一间没登记的房间。'],
  ['响木天音', '两位，愿意陪我再去一趟吗？'],
];

export function cameraFloor() {
  const map = [];
  const paragraphs = lines.map(([speaker, text, focus], index) => {
    if (!speaker) return text;
    const line = '“' + text + '”';
    map.push({ i: map.length + 1, p: index + 1, speaker, focus: focus || speaker, kind: 'speech',
      anchor: text.slice(0, 12), line_start: line.slice(0, 10), line_end: line.slice(-10) });
    return line;
  });
  return { content: paragraphs.join('\n\n'), map };
}
