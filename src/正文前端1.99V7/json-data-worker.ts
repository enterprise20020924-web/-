async function readPackedJson(response: Response) {
  const reader = response.body!.getReader();
  const prefix: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (size < 2) {
    const part = await reader.read();
    if (part.done) break;
    if (part.value.length) {
      prefix.push(part.value);
      size += part.value.length;
    }
  }
  const gzip = prefix[0]?.[0] === 31 && (prefix[0][1] ?? prefix[1]?.[0]) === 139;
  const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      for (const chunk of prefix) controller.enqueue(chunk);
      prefix.length = 0;
    },
    async pull(controller) {
      const part = await reader.read();
      if (part.done) controller.close();
      else controller.enqueue(part.value);
    },
    cancel: reason => reader.cancel(reason),
  });
  return new Response(gzip ? body.pipeThrough(new DecompressionStream('gzip')) : body).json();
}

self.onmessage = async ({ data: { id, urls } }: MessageEvent<{ id: number; urls: string[] }>) => {
  let error: unknown;
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
      self.postMessage({ id, value: await readPackedJson(response) });
      return;
    } catch (cause) {
      error = cause;
    }
  }
  self.postMessage({ id, error: String(error) });
};
