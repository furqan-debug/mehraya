import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const order = request.nextUrl.searchParams.get("order") || "";
  const token = request.nextUrl.searchParams.get("token") || "";

  if (!order || !token) {
    return NextResponse.redirect(new URL("/track", request.url));
  }

  return NextResponse.redirect(
    new URL(
      `/orders/${encodeURIComponent(order)}/confirmation?token=${encodeURIComponent(token)}&gateway=${encodeURIComponent(provider)}`,
      request.url
    )
  );
}
