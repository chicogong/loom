import "server-only";
import { streamText } from "ai";

type StreamTextParams = Parameters<typeof streamText>[0];

// The LLM gateway occasionally accepts a connection then never streams a
// token. Without a guard the artifact hangs at "Generating…" until the
// serverless function is killed. Abort if no token arrives in time.
const TTFT_TIMEOUT_MS = 30_000;

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Streams the text output of an artifact-generation LLM call with a
 * time-to-first-token guard. If no token arrives within 30s the call is
 * aborted and an error is thrown so the caller can surface it. Once streaming
 * starts the timer is cleared, so long generations run freely.
 */
export async function* streamArtifactText(
  params: StreamTextParams
): AsyncGenerator<string> {
  const abort = new AbortController();
  let firstChunkSeen = false;
  const ttftTimer = setTimeout(() => {
    abort.abort(new Error("LLM did not respond in time"));
  }, TTFT_TIMEOUT_MS);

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
