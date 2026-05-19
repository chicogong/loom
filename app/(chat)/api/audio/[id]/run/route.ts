import { auth } from "@/app/(auth)/auth";
import { synthesize } from "@/lib/ai/tts/azure";
import {
  claimAudioArtifact,
  getAudioArtifactById,
  updateAudioArtifact,
} from "@/lib/db/queries";

// Synthesis runs here — in its own request budget, not inside the chat stream.
export const maxDuration = 300;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const artifact = await getAudioArtifactById({ id });

  if (!artifact || artifact.userId !== session.user.id) {
    return new Response("Not found", { status: 404 });
  }

  // Already done or in flight — idempotent no-op.
  if (artifact.status === "complete" || artifact.status === "processing") {
    return Response.json({ status: artifact.status });
  }

  // Atomically claim the job so concurrent /run calls don't double-synthesize.
  const claimed = await claimAudioArtifact({ id });
  if (!claimed) {
    const fresh = await getAudioArtifactById({ id });
    return Response.json({ status: fresh?.status ?? "pending" });
  }

  try {
    const audio = await synthesize(artifact.sourceText, artifact.voiceType);
    await updateAudioArtifact({
      id,
      status: "complete",
      audioBase64: audio.toString("base64"),
    });
    return Response.json({ status: "complete" });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateAudioArtifact({ id, status: "failed", errorMessage: message });
    return Response.json({ status: "failed", errorMessage: message });
  }
}
