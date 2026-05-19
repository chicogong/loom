import { tool } from "ai";
import type { Session } from "next-auth";
import { z } from "zod";
import { renderHtmlToPng } from "@/lib/ai/screenshot/render";
import { createImageArtifact, getDocumentById } from "@/lib/db/queries";

type HtmlToImageProps = {
  session: Session;
  chatId: string;
};

/**
 * Renders a previously created HTML artifact to a PNG. Fast enough (~2-4s) to
 * run synchronously inside the tool call — no pending row / polling needed.
 */
export const htmlToImage = ({ session, chatId }: HtmlToImageProps) =>
  tool({
    description:
      "Render a previously created HTML artifact into a PNG image the user can download and share. Use after an HTML page exists and the user wants an image/screenshot of it. Pass the documentId returned by createDocument.",
    inputSchema: z.object({
      documentId: z
        .string()
        .describe("The id of the HTML artifact to capture"),
    }),
    execute: async ({ documentId }) => {
      if (!session?.user?.id) {
        return { error: "Unauthorized" };
      }

      const doc = await getDocumentById({ id: documentId });
      if (!doc || doc.userId !== session.user.id) {
        return { error: "Document not found" };
      }
      if (doc.kind !== "html") {
        return { error: "Only HTML artifacts can be turned into images" };
      }

      const html = doc.content ?? "";
      if (!html.trim()) {
        return { error: "The document is empty" };
      }

      try {
        const { png, width, height } = await renderHtmlToPng(html);
        const row = await createImageArtifact({
          chatId,
          userId: session.user.id,
          sourceDocumentId: documentId,
          pngBase64: png.toString("base64"),
          width,
          height,
        });
        return { imageId: row.id, width, height };
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
  });
