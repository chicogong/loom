import { streamArtifactText } from "@/lib/ai/artifact-stream";
import { sheetPrompt, updateDocumentPrompt } from "@/lib/ai/prompts";
import { getLanguageModel } from "@/lib/ai/providers";
import { createDocumentHandler } from "@/lib/artifacts/server";

export const sheetDocumentHandler = createDocumentHandler<"sheet">({
  kind: "sheet",
  onCreateDocument: async ({ title, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system: `${sheetPrompt}\n\nOutput ONLY the raw CSV data. No explanations, no markdown fences.`,
      prompt: title,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-sheetDelta",
        data: draftContent,
        transient: true,
      });
    }

    return draftContent;
  },
  onUpdateDocument: async ({ document, description, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system: `${updateDocumentPrompt(document.content, "sheet")}\n\nOutput ONLY the raw CSV data. No explanations, no markdown fences.`,
      prompt: description,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-sheetDelta",
        data: draftContent,
        transient: true,
      });
    }

    return draftContent;
  },
});
