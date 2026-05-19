import { tool } from "ai";
import type { Session } from "next-auth";
import { z } from "zod";
import { createAudioArtifact } from "@/lib/db/queries";

type GenerateAudioProps = {
  session: Session;
  chatId: string;
};

/**
 * Creates a pending AudioArtifact and returns its id immediately. The actual
 * Tencent TTS synthesis runs in /api/audio/[id]/run, triggered by the client —
 * never inline here, so a slow synthesis can't block or be killed with the
 * chat stream.
 */
export const generateAudio = ({ session, chatId }: GenerateAudioProps) =>
  tool({
    description:
      "Convert text to speech (TTS). Use when the user wants to LISTEN to content — a podcast, narration, or reading a story aloud. Pass the full text to narrate.",
    inputSchema: z.object({
      text: z.string().describe("The full text to convert to speech"),
      voice: z
        .enum(["female", "male"])
        .optional()
        .describe("Narration voice. Defaults to female."),
    }),
    execute: async ({ text, voice }) => {
      if (!session?.user?.id) {
        return { error: "Unauthorized" };
      }
      const voiceType = voice === "male" ? 1 : 0;
      const row = await createAudioArtifact({
        chatId,
        userId: session.user.id,
        sourceText: text,
        voiceType,
      });
      return {
        audioId: row.id,
        status: "pending" as const,
        message: "Audio is being generated and will appear shortly.",
      };
    },
  });
