import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readPdf } from "@/lib/storage";

// Streams a PDF only to admins and to students of the PDF's course. Never cached.
export async function GET(_request: Request, { params }: RouteContext<"/api/materials/[id]">) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return new Response("Please log in.", { status: 401 });

  const id = Number((await params).id);
  const material = Number.isInteger(id)
    ? await prisma.material.findFirst({
        where: { id, ...(user.role === "ADMIN" ? {} : { topic: { course: user.course ?? "" } }) },
      })
    : null;
  if (!material) return new Response("Not found.", { status: 404 });

  try {
    const bytes = await readPdf(material.storedName);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("File missing.", { status: 404 });
  }
}
