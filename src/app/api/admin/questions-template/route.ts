import { getCurrentUser } from "@/lib/auth";
import { CSV_COLUMNS } from "@/lib/content";

const sample = [
  "Indian Polity",
  "Who is the head of the Indian state?",
  "இந்திய நாட்டின் தலைவர் யார்?",
  "Prime Minister",
  "பிரதமர்",
  "President",
  "குடியரசுத் தலைவர்",
  "Chief Justice",
  "தலைமை நீதிபதி",
  "Speaker",
  "சபாநாயகர்",
  "B",
  "Article 52: there shall be a President of India.",
  "விதி 52: இந்தியாவுக்கு ஒரு குடியரசுத் தலைவர் இருப்பார்.",
];

const quote = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not allowed.", { status: 403 });

  // BOM so Excel opens the Tamil text as UTF-8.
  const csv = "\uFEFF" + [CSV_COLUMNS.join(","), sample.map(quote).join(",")].join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="question-bank-template.csv"',
    },
  });
}
