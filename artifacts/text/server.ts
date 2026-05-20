import { smoothStream } from "ai";
import { streamArtifactText } from "@/lib/ai/artifact-stream";
import { updateDocumentPrompt } from "@/lib/ai/prompts";
import { getLanguageModel } from "@/lib/ai/providers";
import { createDocumentHandler } from "@/lib/artifacts/server";

export const textDocumentHandler = createDocumentHandler<"text">({
  kind: "text",
  onCreateDocument: async ({ title, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system:
        "Write about the given topic. Markdown is supported. Use headings wherever appropriate.",
      experimental_transform: smoothStream({ chunking: "word" }),
      prompt: title,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-textDelta",
        data: text,
        transient: true,
      });
    }

    return draftContent;
  },
  onUpdateDocument: async ({ document, description, dataStream, modelId }) => {
    let draftContent = "";

    for await (const text of streamArtifactText({
      model: getLanguageModel(modelId),
      system: updateDocumentPrompt(document.content, "text"),
      experimental_transform: smoothStream({ chunking: "word" }),
      prompt: description,
    })) {
      draftContent += text;
      dataStream.write({
        type: "data-textDelta",
        data: text,
        transient: true,
      });
    }

    return draftContent;
  },
});
