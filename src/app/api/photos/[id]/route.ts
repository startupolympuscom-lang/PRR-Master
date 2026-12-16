import { getPhoto } from "@/lib/repo";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPhoto(id);
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(p.data, "base64"), {
    headers: { "Content-Type": p.mime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
