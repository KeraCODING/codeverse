/// <reference lib="webworker" />
import { analyze, type SourceFile } from "./analyzer";

self.onmessage = (e: MessageEvent<SourceFile[]>) => {
  try {
    postMessage({ ok: true, analysis: analyze(e.data) });
  } catch (err) {
    postMessage({ ok: false, error: (err as Error).message });
  }
};
