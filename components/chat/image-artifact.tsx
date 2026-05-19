const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// The htmlToImage tool renders synchronously, so by the time this shows the
// PNG is already stored — just display it and offer a download.
export function ImageArtifactView({ imageId }: { imageId: string }) {
  const src = `${BASE}/api/image/${imageId}/file`;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-muted/30 p-3">
      <div className="text-muted-foreground text-xs font-medium">
        🖼 网页截图
      </div>
      {/* biome-ignore lint/performance/noImgElement: dynamic per-user artifact */}
      <img
        alt="HTML screenshot"
        className="w-full rounded-lg border border-border/40"
        src={src}
      />
      <a
        className="w-fit text-muted-foreground text-xs underline hover:text-foreground"
        download="page.png"
        href={src}
      >
        下载 PNG
      </a>
    </div>
  );
}
