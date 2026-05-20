import "server-only";
import { streamText } from "ai";

type StreamTextParams = Parameters<typeof streamText>[0];

// The LLM gateway occasionally accepts a connection then never streams a
// token. Without a guard the artifact hangs at "Generating…" until the
// serverless function is killed. Each attempt has its own time-to-first-token
// budget; if it fires we abort and retry once with a wider window.
const TTFT_TIMEOUTS_MS = [45_000, 75_000];

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function* attemptStream(
  params: StreamTextParams,
  ttftTimeoutMs: number
): AsyncGenerator<string> {
  const abort = new AbortController();
  let firstChunkSeen = false;
  const ttftTimer = setTimeout(() => {
    abort.abort(new Error("LLM did not respond in time"));
  }, ttftTimeoutMs);

  const { fullStream } = streamText({
    ...params,
    abortSignal: abort.signal,
    onChunk: () => {
      if (!firstChunkSeen) {
        firstChunkSeen = true;
        clearTimeout(ttftTimer);
      }
    },
  });

  try {
    for await (const part of fullStream) {
      if (part.type === "text-delta") {
        yield part.text;
      } else if (part.type === "error") {
        throw new Error(
          `Artifact generation failed: ${describeError(part.error)}`
        );
      }
    }
  } finally {
    clearTimeout(ttftTimer);
  }

  // Stream ended without ever producing a token (aborted or empty response).
  if (!firstChunkSeen) {
    throw new Error("LLM did not respond in time");
  }
}

/**
 * Streams the text output of an artifact-generation LLM call with a
 * time-to-first-token guard and a single automatic retry. If no token arrives
 * within the first attempt's window the call is aborted and retried once with
 * a wider window. Retries only kick in before any token has been emitted —
 * once streaming starts to the caller, we commit to that attempt and surface
 * any subsequent failure.
 */
export async function* streamArtifactText(
  params: StreamTextParams
): AsyncGenerator<string> {
  let lastError: unknown;
  for (const timeoutMs of TTFT_TIMEOUTS_MS) {
    let yielded = false;
    try {
      for await (const text of attemptStream(params, timeoutMs)) {
        yielded = true;
        yield text;
      }
      return;
    } catch (err) {
      // If we already streamed bytes to the caller, we can't safely restart —
      // the consumer has accumulated partial output. Surface the failure.
      if (yielded) {
        throw err;
      }
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("LLM did not respond in time");
}
