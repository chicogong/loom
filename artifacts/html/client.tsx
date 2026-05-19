import { useState } from "react";
import { toast } from "sonner";
import { Artifact } from "@/components/chat/create-artifact";
import {
  CodeIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  ImageIcon,
  RedoIcon,
  UndoIcon,
} from "@/components/chat/icons";

type Metadata = Record<string, never>;

function HtmlContent({
  content,
  isInline,
}: {
  content: string;
  isInline: boolean;
}) {
  const [view, setView] = useState<"preview" | "code">("preview");

  // sandbox WITHOUT allow-same-origin — generated JS cannot reach our origin,
  // cookies or storage. This is the security boundary for model-authored HTML.
  const frame = (
    <iframe
      className="size-full border-0 bg-white"
      sandbox="allow-scripts"
      srcDoc={content}
      title="HTML preview"
    />
  );

  if (isInline) {
    return <div className="h-[280px] w-full overflow-hidden">{frame}</div>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b border-border/50 px-3 py-1.5">
        <button
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
            view === "preview"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setView("preview")}
          type="button"
        >
          <EyeIcon size={14} />
          Preview
        </button>
        <button
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
            view === "code"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setView("code")}
          type="button"
        >
          <CodeIcon size={14} />
          Code
        </button>
      </div>
      <div className="min-h-0 flex-1">
        {view === "preview" ? (
          frame
        ) : (
          <pre className="size-full overflow-auto bg-muted/30 p-4 text-xs leading-relaxed">
            <code>{content}</code>
          </pre>
        )}
      </div>
    </div>
  );
}

export const htmlArtifact = new Artifact<"html", Metadata>({
  kind: "html",
  description:
    "Useful for generating web pages — landing pages, UI mockups, interactive HTML.",
  onStreamPart: ({ streamPart, setArtifact }) => {
    if (streamPart.type === "data-htmlDelta") {
      setArtifact((draftArtifact) => ({
        ...draftArtifact,
        content: streamPart.data,
        isVisible:
          draftArtifact.status === "streaming" &&
          draftArtifact.content.length > 120 &&
          draftArtifact.content.length < 320
            ? true
            : draftArtifact.isVisible,
        status: "streaming",
      }));
    }
  },
  content: ({ content, isInline }) => (
    <HtmlContent content={content} isInline={isInline} />
  ),
  actions: [
    {
      icon: <UndoIcon size={18} />,
      description: "View Previous version",
      onClick: ({ handleVersionChange }) => {
        handleVersionChange("prev");
      },
      isDisabled: ({ currentVersionIndex }) => currentVersionIndex === 0,
    },
    {
      icon: <RedoIcon size={18} />,
      description: "View Next version",
      onClick: ({ handleVersionChange }) => {
        handleVersionChange("next");
      },
      isDisabled: ({ isCurrentVersion }) => isCurrentVersion,
    },
    {
      icon: <CopyIcon size={18} />,
      description: "Copy HTML to clipboard",
      onClick: ({ content }) => {
        navigator.clipboard.writeText(content);
        toast.success("Copied to clipboard!");
      },
    },
    {
      icon: <DownloadIcon size={18} />,
      description: "Download as .html",
      onClick: ({ content }) => {
        const blob = new Blob([content], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "page.html";
        anchor.click();
        URL.revokeObjectURL(url);
        toast.success("Downloaded page.html");
      },
    },
  ],
  toolbar: [
    {
      icon: <ImageIcon />,
      description: "Turn this page into an image",
      onClick: ({ sendMessage }) => {
        sendMessage({
          role: "user",
          parts: [
            { type: "text", text: "把当前这个 HTML 网页转成图片" },
          ],
        });
      },
    },
  ],
});
