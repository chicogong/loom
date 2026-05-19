"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderIcon } from "./icons";

type AudioStatus = "pending" | "processing" | "complete" | "failed";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const STATUS_LABEL: Record<AudioStatus, string> = {
  pending: "音频排队中…",
  processing: "正在合成语音…",
  complete: "",
  failed: "音频生成失败",
};

export function AudioArtifactView({ audioId }: { audioId: string }) {
  const [status, setStatus] = useState<AudioStatus>("pending");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    let cancelled = false;

    // Kick off synthesis (idempotent server-side); don't block polling on it.
    if (!started.current) {
      started.current = true;
      fetch(`${BASE}/api/audio/${audioId}/run`, { method: "POST" }).catch(
        () => {
          /* poll loop surfaces any real failure */
        }
      );
    }

    async function poll() {
      while (!cancelled) {
        try {
          const res = await fetch(`${BASE}/api/audio/${audioId}`);
          if (res.ok) {
            const data = (await res.json()) as {
              status: AudioStatus;
              errorMessage?: string | null;
            };
            if (cancelled) {
              return;
            }
            setStatus(data.status);
            if (data.status === "complete") {
              return;
            }
            if (data.status === "failed") {
              setError(data.errorMessage ?? "未知错误");
              return;
            }
          }
        } catch {
          /* transient — retry */
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [audioId]);

  if (status === "complete") {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-muted/30 p-3">
        <div className="text-muted-foreground text-xs font-medium">🎧 语音</div>
        {/* biome-ignore lint/a11y/useMediaCaption: generated narration audio */}
        <audio
          className="w-full"
          controls
          src={`${BASE}/api/audio/${audioId}/file`}
        />
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-600 text-sm dark:border-red-900 dark:bg-red-950/50">
        {STATUS_LABEL.failed}
        {error ? <div className="mt-1 text-xs opacity-80">{error}</div> : null}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-muted/30 p-3 text-muted-foreground text-sm">
      <div className="animate-spin">
        <LoaderIcon size={14} />
      </div>
      {STATUS_LABEL[status]}
    </div>
  );
}
