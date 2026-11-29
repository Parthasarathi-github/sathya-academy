import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cloudStorage, pdfReadUrl, readPdf } from "@/lib/storage";

// Gives a PDF only to admins and to students of the PDF's course. Never cached.
export async function GET(request: Request, { params }: RouteContext<"/api/materials/[id]">) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return new Response("Please log in.", { status: 401 });

  const id = Number((await params).id);
  const material = Number.isInteger(id)
    ? await prisma.material.findFirst({
        where: { id, ...(user.role === "ADMIN" ? {} : { topic: { course: user.course ?? "" } }) },
      })
    : null;
  if (!material) return new Response("Not found.", { status: 404 });

  // ?link=1 → where the viewer should load the file from: a 10-minute R2 link, or this route itself.
  if (new URL(request.url).searchParams.has("link")) {
    return Response.json(
      { url: cloudStorage() ? pdfReadUrl(material.storedName) : `/api/materials/${material.id}` },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  if (cloudStorage()) return Response.redirect(pdfReadUrl(material.storedName), 302);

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
