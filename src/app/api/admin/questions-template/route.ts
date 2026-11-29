import { getCurrentUser } from "@/lib/auth";
import { CSV_COLUMNS, csvResponse } from "@/lib/content";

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
  "EASY",
];

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not allowed.", { status: 403 });
  return csvResponse("question-bank-template.csv", [[...CSV_COLUMNS], sample]);
}
