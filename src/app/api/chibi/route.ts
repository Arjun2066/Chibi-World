import { type NextRequest } from "next/server";
import { renderChibiSvg } from "@/lib/svg";
import { parseChibiParams } from "@/lib/svg/sanitize";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const config = parseChibiParams(searchParams);
  const svg = renderChibiSvg(config);

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
