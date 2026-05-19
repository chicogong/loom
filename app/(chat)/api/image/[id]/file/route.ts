import { auth } from "@/app/(auth)/auth";
import { getImageArtifactById } from "@/lib/db/queries";

// Serves a rendered HTML screenshot PNG. Stored base64 in the DB for the MVP;
// Phase 4 moves this to object storage with signed URLs.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const artifact = await getImageArtifactById({ id });

  if (!artifact || artifact.userId !== session.user.id) {
    return new Response("Not found", { status: 404 });
  }
  if (!artifact.pngBase64) {
    return new Response("Image not ready", { status: 409 });
  }

  const buffer = Buffer.from(artifact.pngBase64, "base64");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(buffer.length),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
