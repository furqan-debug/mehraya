import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { ulid } from "ulid";

export interface UploadInput {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  folder: "products" | "categories" | "receipts" | "brand";
}

export interface UploadResult {
  url: string;
  key: string;
  provider: "local" | "s3" | "cloudinary";
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/pdf",
]);

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB

function getExtension(mimeType: string, filename: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
    "application/pdf": "pdf",
  };
  if (map[mimeType]) return map[mimeType];
  const ext = path.extname(filename).replace(".", "").toLowerCase();
  return ext || "bin";
}

async function uploadToLocal(input: UploadInput): Promise<UploadResult> {
  const ext = getExtension(input.mimeType, input.filename);
  const key = `${input.folder}/${ulid()}.${ext}`;
  const fullPath = path.join(process.cwd(), "public", "uploads", key);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, input.buffer);
  return {
    url: `/uploads/${key}`,
    key,
    provider: "local",
  };
}

async function uploadToS3(input: UploadInput): Promise<UploadResult> {
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  const region = process.env.S3_REGION?.trim() || "auto";
  const endpoint = process.env.S3_ENDPOINT?.trim() || undefined;
  const publicUrlBase = process.env.S3_PUBLIC_URL?.trim();

  if (!bucket || !accessKeyId || !secretAccessKey || !publicUrlBase) {
    throw new Error(
      "S3 storage credentials are not fully configured (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL)."
    );
  }

  const client = new S3Client({
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: Boolean(endpoint),
  });

  const ext = getExtension(input.mimeType, input.filename);
  const key = `${input.folder}/${ulid()}.${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: input.buffer,
      ContentType: input.mimeType,
    })
  );

  return {
    url: `${publicUrlBase.replace(/\/+$/, "")}/${key}`,
    key,
    provider: "s3",
  };
}

async function uploadToCloudinary(input: UploadInput): Promise<UploadResult> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const rootFolder = process.env.CLOUDINARY_FOLDER?.trim() || "commerce";

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary credentials are not fully configured (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)."
    );
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = `${rootFolder}/${input.folder}`;
  const signString = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(signString)
    .digest("hex");

  const form = new FormData();
  const blob = new Blob([new Uint8Array(input.buffer)], {
    type: input.mimeType,
  });
  form.append("file", blob, input.filename);
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`,
    { method: "POST", body: form }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Cloudinary upload failed: ${errText}`);
  }

  const data = (await response.json()) as {
    secure_url: string;
    public_id: string;
  };

  return {
    url: data.secure_url,
    key: data.public_id,
    provider: "cloudinary",
  };
}

export async function uploadFile(input: UploadInput): Promise<UploadResult> {
  if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
    throw new Error(
      "Unsupported file type. Upload a JPG, PNG, WebP, AVIF, or PDF file."
    );
  }
  if (input.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 6 MB upload limit.");
  }

  const provider = (
    process.env.STORAGE_PROVIDER?.trim().toLowerCase() || "local"
  ) as "local" | "s3" | "cloudinary";

  if (provider === "s3") return uploadToS3(input);
  if (provider === "cloudinary") return uploadToCloudinary(input);
  return uploadToLocal(input);
}

export function getActiveStorageProviderStatus() {
  const provider = (
    process.env.STORAGE_PROVIDER?.trim().toLowerCase() || "local"
  ) as "local" | "s3" | "cloudinary";

  const s3Configured = Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY &&
      process.env.S3_PUBLIC_URL
  );

  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  return {
    activeProvider: provider,
    s3Configured,
    cloudinaryConfigured,
  };
}
