import { NextRequest } from "next/server";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const label = request.nextUrl.searchParams.get("label") || slug;
  const category = (
    request.nextUrl.searchParams.get("category") || "collection"
  ).toUpperCase();

  // Deterministic subtle neutral studio tone from slug hash
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 360;
  }
  const tones = [
    { bg: "#F4F4F5", accent: "#E4E4E7", ink: "#27272A" },
    { bg: "#F5F5F4", accent: "#E7E5E4", ink: "#292524" },
    { bg: "#F3F4F6", accent: "#E5E7EB", ink: "#1F2937" },
    { bg: "#F8FAFC", accent: "#E2E8F0", ink: "#1E293B" },
  ];
  const palette = tones[Math.abs(hash) % tones.length];

  const lines = label.split(" ").reduce<string[]>((acc, word) => {
    const last = acc[acc.length - 1];
    if (!last || (last + " " + word).length > 20) {
      acc.push(word);
    } else {
      acc[acc.length - 1] = `${last} ${word}`;
    }
    return acc;
  }, []);

  const textLines = lines
    .slice(0, 3)
    .map(
      (line, idx) =>
        `<text x="400" y="${430 + idx * 38}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="500" letter-spacing="-0.02em" fill="${palette.ink}">${escapeXml(line)}</text>`
    )
    .join("");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <rect width="800" height="1000" fill="${palette.bg}" />
  <rect x="48" y="48" width="704" height="904" rx="8" fill="none" stroke="${palette.accent}" stroke-width="2" />
  <circle cx="400" cy="300" r="72" fill="${palette.accent}" />
  <rect x="368" y="268" width="64" height="64" rx="12" fill="none" stroke="${palette.ink}" stroke-width="2.5" opacity="0.55" />
  <text x="400" y="130" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" letter-spacing="0.18em" fill="#71717A">${escapeXml(category)}</text>
  ${textLines}
  <text x="400" y="880" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" letter-spacing="0.12em" fill="#A1A1AA">REPLACE WITH PRODUCT PHOTOGRAPHY</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
