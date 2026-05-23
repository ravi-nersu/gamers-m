import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCloudinary, CLOUDINARY_FOLDER } from "@/lib/cloudinary";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { itemId?: string } = {};
  try {
    body = await req.json();
  } catch {
    // Allow empty body for pre-upload (new item flow)
  }

  const cloud = getCloudinary();
  const timestamp = Math.round(Date.now() / 1000);
  const itemSegment = body.itemId ? `/${body.itemId}` : "/draft";
  const folder = `${CLOUDINARY_FOLDER}/${session.user.familyId}${itemSegment}`;

  // Sign exactly the params we want the client to send (besides api_key/file)
  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  };

  const signature = cloud.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET!
  );

  return NextResponse.json({
    signature,
    timestamp,
    folder,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  });
}
