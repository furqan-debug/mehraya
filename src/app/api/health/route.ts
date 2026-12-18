import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db, getDbDriver } from "@/server/db";
import { getActiveStorageProviderStatus } from "@/server/integrations/storage";

export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      status: "ok",
      databaseDriver: getDbDriver(),
      storage: getActiveStorageProviderStatus(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        error: error instanceof Error ? error.message : "Database unreachable",
      },
      { status: 500 }
    );
  }
}
