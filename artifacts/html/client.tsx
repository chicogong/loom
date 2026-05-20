import { Monitor, Smartphone, Tablet } from "lucide-react";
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

type Device = "desktop" | "tablet" | "mobile";

const DEVICE_WIDTH: Record<Device, number | null> = {
  desktop: null,
  tablet: 820,
  mobile: 390,
};

function HtmlContent({
  content,
  isInline,
}: {
  content: string;
  isInline: boolean;
}) {
  const [view, setView] = useState<"preview" | "code">("preview");
  const [device, setDevice] = useState<Device>("desktop");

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

  const deviceWidth = DEVICE_WIDTH[device];
  const framed =
    deviceWidth === null ? (
      frame
    ) : (
      <div
        className="h-full overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/10"
        style={{ width: deviceWidth, maxWidth: "100%" }}
      >
        {frame}
      </div>
    );

  return (
    <div className="flex h-full flex-col bg-muted/30">
      {/* Toolbar — macOS-style window chrome */}
      <div className="flex shrink-0 items-center gap-3 border-b border-border/50 bg-background/80 px-3 py-2 backdrop-blur">
        {/* Traffic-light dots (decorative) */}
        <div className="flex items-center gap-1.5 pl-0.5">
          <span aria-hidden className="size-3 rounded-full bg-[#ff5f57]" />
          <span aria-hidden className="size-3 rounded-full bg-[#febc2e]" />
          <span aria-hidden className="size-3 rounded-full bg-[#28c840]" />
        </div>

        {/* Faux address bar */}
        <div className="hidden flex-1 items-center justify-center sm:flex">
          <div className="flex w-full max-w-md items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3 py-1 text-muted-foreground text-xs">
            <svg
              aria-hidden
              className="size-3.5 shrink-0 opacity-70"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="truncate font-mono">loom · preview</span>
          </div>
        </div>

        {/* Device toggle (preview only) */}
        {view === "preview" && (
          <div className="hidden items-center gap-0.5 rounded-md border border-border/60 bg-muted/40 p-0.5 md:flex">
            <DeviceButton
              active={device === "desktop"}
              icon={<Monitor className="size-3.5" />}
              label="Desktop"
              onClick={() => setDevice("desktop")}
            />
            <DeviceButton
              active={device === "tablet"}
              icon={<Tablet className="size-3.5" />}
              label="Tablet"
              onClick={() => setDevice("tablet")}
            />
            <DeviceButton
              active={device === "mobile"}
              icon={<Smartphone className="size-3.5" />}
              label="Mobile"
              onClick={() => setDevice("mobile")}
            />
          </div>
        )}

        {/* View tabs */}
        <div className="ml-auto flex items-center gap-0.5 rounded-md border border-border/60 bg-muted/40 p-0.5">
          <ViewTab
            active={view === "preview"}
            icon={<EyeIcon size={13} />}
            label="Preview"
            onClick={() => setView("preview")}
          />
          <ViewTab
            active={view === "code"}
            icon={<CodeIcon size={13} />}
            label="Code"
            onClick={() => setView("code")}
          />
        </div>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1">
        {view === "preview" ? (
          <div className="flex size-full items-center justify-center overflow-auto p-4">
            {framed}
          </div>
        ) : (
          <pre className="size-full overflow-auto bg-background p-4 font-mono text-xs leading-relaxed">
            <code>{content}</code>
          </pre>
        )}
      </div>
    </div>
  );
}

function DeviceButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className={`flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors ${
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      }`}
      onClick={onClick}
      title={label}
      type="button"
    >
      {icon}
    </button>
  );
}

function ViewTab({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`flex items-center gap-1.5 rounded px-2.5 py-1 font-medium text-xs transition-colors ${
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      }`}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
    </button>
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
          parts: [{ type: "text", text: "把当前这个 HTML 网页转成图片" }],
        });
      },
    },
  ],
});
