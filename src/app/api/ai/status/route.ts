import { connection, NextResponse } from "next/server";

import { readCloudProviderConfig } from "@/lib/ai/cloud-provider";

/**
 * Public, non-secret capability report used by the client to explain whether
 * cloud analysis is configured. Credentials and base URLs are never exposed.
 */
export async function GET() {
  // Configuration is read per request, so the response must not be prerendered.
  await connection();
  const config = readCloudProviderConfig();

  return NextResponse.json(
    {
      cloudConfigured: config !== null,
      model: config?.model ?? null,
      localConfigured: Boolean(
        process.env.NEXT_PUBLIC_DREAMLENS_LOCAL_MODEL_URL?.trim(),
      ),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
