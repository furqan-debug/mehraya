import { NextRequest } from "next/server";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const MEHRAYA_M_PATH =
  "M 1349.5 1424.94 C 1341.69 1425.65 1334.24 1426.18 1327.14 1426.53 C 1320.05 1426.89 1312.59 1427.07 1304.79 1427.07 C 1250.88 1427.07 1204.07 1414.3 1164.35 1388.75 C 1124.63 1363.22 1089.34 1330.07 1058.48 1289.28 C 1027.61 1248.48 1000.12 1202.38 976 1150.94 C 951.88 1099.52 928.83 1047.73 906.83 995.61 C 884.84 943.47 862.68 893.64 840.33 846.11 C 818 798.58 793.35 758.14 766.39 724.8 L 766.39 1133.4 C 766.39 1153.97 772.07 1170.82 783.41 1183.94 C 794.76 1197.05 809.66 1206.45 828.1 1212.13 L 699.35 1212.13 C 738.36 1200.08 757.88 1173.83 757.88 1133.4 L 757.88 715.21 C 733.05 685.42 703.27 660.07 668.52 639.15 C 633.76 618.22 596.51 607.75 556.77 607.75 C 541.18 607.75 525.93 609 511.04 611.48 C 496.14 613.96 481.59 616.97 467.39 620.53 L 464.21 613.07 C 498.27 603.14 532.66 598.17 567.41 598.17 C 612.11 598.17 652.54 605.98 688.71 621.59 C 724.88 637.2 757.7 658.13 787.14 684.38 C 816.59 710.62 842.83 740.94 865.88 775.34 C 888.93 809.74 909.85 845.74 928.64 883.34 C 947.45 920.94 964.83 958.89 980.79 997.19 C 996.76 1035.5 1011.84 1071.68 1026.02 1105.73 L 1214.35 690.75 L 1310.12 690.75 C 1295.22 695 1285.11 703.34 1279.79 715.75 C 1274.47 728.17 1271.81 741.47 1271.81 755.65 L 1271.81 1144.03 C 1271.81 1158.22 1274.29 1171.88 1279.25 1185 C 1284.22 1198.12 1294.51 1207.16 1310.12 1212.13 L 1168.6 1212.13 C 1184.21 1207.88 1194.5 1199.02 1199.46 1185.55 C 1204.43 1172.06 1206.91 1158.22 1206.91 1144.03 L 1206.91 724.8 L 1030.27 1115.3 C 1041.63 1144.38 1055.11 1176.48 1070.71 1211.61 C 1086.32 1246.72 1104.76 1279.53 1126.04 1310.03 C 1147.32 1340.53 1172.32 1366.05 1201.04 1386.63 C 1229.77 1407.2 1262.59 1417.48 1299.48 1417.48 C 1307.99 1417.48 1316.32 1417.3 1324.48 1416.94 C 1332.64 1416.59 1340.62 1415.71 1348.41 1414.3 Z";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const label = request.nextUrl.searchParams.get("label") || slug;
  const category = (
    request.nextUrl.searchParams.get("category") || "MEHRAYA"
  ).toUpperCase();

  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 360;
  }

  // Official Mehraya Warm Stone & Taupe Studio Variations
  const tones = [
    { bg: "#EAE5DC", frame: "#C8BFB2", ink: "#13100C", sub: "#6C6052" },
    { bg: "#E7E2DB", frame: "#ABA093", ink: "#13100C", sub: "#6C6052" },
    { bg: "#E2DCD2", frame: "#B7ADA0", ink: "#3E3327", sub: "#6C6052" },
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
        `<text x="400" y="${540 + idx * 42}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="400" letter-spacing="0.02em" fill="${palette.ink}">${escapeXml(line)}</text>`
    )
    .join("");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <rect width="800" height="1000" fill="${palette.bg}" />
  <rect x="44" y="44" width="712" height="912" fill="none" stroke="${palette.frame}" stroke-width="1.25" />
  <path d="M 270 430 L 270 290 A 130 130 0 0 1 530 290 L 530 430 Z" fill="none" stroke="${palette.frame}" stroke-width="1" />
  <g transform="translate(262, 232) scale(0.155)">
    <path d="${MEHRAYA_M_PATH}" fill="${palette.sub}" fill-opacity="0.65" />
  </g>
  <text x="400" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" letter-spacing="0.28em" fill="${palette.sub}">${escapeXml(category)}</text>
  ${textLines}
  <text x="400" y="892" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" letter-spacing="0.32em" fill="${palette.sub}">MEHRAYA · LUXURY HOME DÉCOR</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
