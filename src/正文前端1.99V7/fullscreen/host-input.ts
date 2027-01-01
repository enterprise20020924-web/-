type HostInput = HTMLTextAreaElement | HTMLInputElement;
type InputHost = { document?: Document; $?: JQueryStatic; jQuery?: JQueryStatic };

const inputSelectors = [
  '#send_textarea',
  'textarea[name="send_textarea"]',
  '.send_textarea',
  'textarea[placeholder*="Message"]',
  'textarea[placeholder*="消息"]',
  '.chat-input textarea',
  '#chat-input textarea',
];

export function findHostInput(doc: Document): HostInput | null {
  for (const selector of inputSelectors) {
    const el = doc.querySelector<HostInput>(selector);
    if (el?.tagName === 'TEXTAREA' || el?.tagName === 'INPUT') return el;
  }
  return null;
}

export function writeTextToTavernInput(text: string, mode: 'replace' | 'append' = 'replace', field?: HostInput | null) {
  const value = text.trim();
  if (!value) return false;
  const nextValue = (draft: string) =>
    mode === 'append' && draft ? draft + (draft.endsWith('\n') ? '' : '\n') + value : value;

  function write(input: HostInput) {
    input.value = nextValue(input.value);
    const HostEvent = input.ownerDocument.defaultView!.Event;
    input.dispatchEvent(new HostEvent('input', { bubbles: true }));
    input.dispatchEvent(new HostEvent('change', { bubbles: true }));
    input.focus();
    input.setSelectionRange?.(input.value.length, input.value.length);
    return true;
  }

  if (field) return write(field);
  const runtimes: InputHost[] = [globalThis];
  if (typeof window !== 'undefined' && window.parent !== window) runtimes.push(window.parent);
  for (const runtime of runtimes) {
    const query = runtime.$ ?? runtime.jQuery;
    if (typeof query === 'function') {
      for (const selector of inputSelectors) {
        const match = query<HostInput>(selector);
        const input = match[0];
        if (typeof input?.value !== 'string' || !match.val) continue;
        match.val(nextValue(input.value));
        match.trigger?.('input');
        match.trigger?.('change');
        match.trigger?.('focus');
        input.focus();
        input.setSelectionRange?.(input.value.length, input.value.length);
        return true;
      }
    }
    const input = runtime.document && findHostInput(runtime.document);
    if (input) return write(input);
  }
  return false;
}
