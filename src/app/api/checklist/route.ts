import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { verifyChecklistToken } from "@/lib/leads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serves the investor-readiness checklist PDF to someone holding a valid,
 * unexpired link from the checklist form. The file lives in private/, outside
 * public/, so it has no URL of its own and cannot be listed or guessed.
 */
const FILE = path.join(process.cwd(), "private", "GOP_Investor_Readiness_Checklist.pdf");

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("t") ?? "";
  if (!verifyChecklistToken(token)) {
    return new NextResponse(
      "This download link has expired. Please request the checklist again at https://gop.sbssdigital.com/resources/investor-readiness-checklist/",
      { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } },
    );
  }
  let pdf: Buffer;
  try {
    pdf = await fs.readFile(FILE);
  } catch {
    console.error("[checklist] PDF missing at", FILE);
    return new NextResponse("The checklist is not available right now. Please email gop@sbssdigital.com.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="GOP_Investor_Readiness_Checklist.pdf"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
