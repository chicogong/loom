import { auth } from "@/app/(auth)/auth";
import { getAudioArtifactById } from "@/lib/db/queries";

// Status endpoint — the client polls this until status is complete/failed.
export async function GET(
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

  return Response.json({
    id: artifact.id,
    status: artifact.status,
    errorMessage: artifact.errorMessage,
  });
}
