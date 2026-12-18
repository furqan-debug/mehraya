import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { isAdminRole } from "@/server/auth/rbac";
import { uploadFile } from "@/server/integrations/storage";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "products");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided." },
        { status: 400 }
      );
    }

    const folder = (
      ["products", "categories", "receipts", "brand"].includes(folderRaw)
        ? folderRaw
        : "products"
    ) as "products" | "categories" | "receipts" | "brand";

    // Admin roles required for catalog & brand uploads; receipts can be uploaded by checkout customers
    if (folder !== "receipts") {
      const user = await getCurrentUser();
      if (!user || !isAdminRole(user.role)) {
        return NextResponse.json(
          { error: "Administrator authentication required." },
          { status: 403 }
        );
      }
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await uploadFile({
      buffer: Buffer.from(arrayBuffer),
      filename: file.name || "upload.jpg",
      mimeType: file.type || "image/jpeg",
      folder,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "File upload failed.",
      },
      { status: 400 }
    );
  }
}
