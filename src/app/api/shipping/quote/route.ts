import { NextRequest, NextResponse } from "next/server";
import { calculateShippingQuote } from "@/server/integrations/couriers";

export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city") || "";
  const province = request.nextUrl.searchParams.get("province") || "";
  const subtotalPaisas = Number(
    request.nextUrl.searchParams.get("subtotalPaisas") || "0"
  );
  const totalWeightGrams = Number(
    request.nextUrl.searchParams.get("totalWeightGrams") || "500"
  );

  if (!city && !province) {
    return NextResponse.json(
      { error: "city or province is required" },
      { status: 400 }
    );
  }

  const quote = await calculateShippingQuote({
    city,
    province,
    subtotalPaisas: Number.isFinite(subtotalPaisas) ? subtotalPaisas : 0,
    totalWeightGrams: Number.isFinite(totalWeightGrams)
      ? totalWeightGrams
      : 500,
  });

  return NextResponse.json(quote);
}
