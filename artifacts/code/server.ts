import { streamArtifactText } from "@/lib/ai/artifact-stream";
import { codePrompt, updateDocumentPrompt } from "@/lib/ai/prompts";
import { getLanguageModel } from "@/lib/ai/providers";
import { createDocumentHandler } from "@/lib/artifacts/server";

function stripFences(code: string): string {
  return code
    .replace(/^```[\w]*\n?/, "")
    .replace(/\n?```\s*$/, "")
    .trim();
}

export const codeDocumentHandler = createDocumentHandler<"code">({
  kind: "code",
  onCreateDocument: async ({ title, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system: `${codePrompt}\n\nOutput ONLY the code. No explanations, no markdown fences, no wrapping.`,
      prompt: title,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-codeDelta",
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
      system: `${updateDocumentPrompt(document.content, "code")}\n\nOutput ONLY the complete updated code. No explanations, no markdown fences, no wrapping.`,
      prompt: description,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-codeDelta",
        data: stripFences(draftContent),
        transient: true,
      });
    }

    return stripFences(draftContent);
  },
});
