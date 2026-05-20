import { streamArtifactText } from "@/lib/ai/artifact-stream";
import { htmlPrompt, updateDocumentPrompt } from "@/lib/ai/prompts";
import { getLanguageModel } from "@/lib/ai/providers";
import { createDocumentHandler } from "@/lib/artifacts/server";

function stripFences(code: string): string {
  return code
    .replace(/^```[\w]*\n?/, "")
    .replace(/\n?```\s*$/, "")
    .trim();
}

export const htmlDocumentHandler = createDocumentHandler<"html">({
  kind: "html",
  onCreateDocument: async ({ title, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system: htmlPrompt,
      prompt: title,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-htmlDelta",
        data: stripFences(draftContent),
        transient: true,
      });
    }

    return stripFences(draftContent);
  },
  onUpdateDocument: async ({ document, description, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system: `${updateDocumentPrompt(document.content, "html")}\n\nOutput ONLY the complete updated HTML document. No explanations, no markdown fences.`,
      prompt: description,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-htmlDelta",
        data: stripFences(draftContent),
        transient: true,
      });
    }

    return stripFences(draftContent);
  },
});
