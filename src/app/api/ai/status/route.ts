import { connection, NextResponse } from "next/server";

import { readCloudProviderConfig } from "@/lib/ai/cloud-provider";
import { checkOpenRouterModelSupportsImages } from "@/lib/ai/openrouter";

/**
 * Public, non-secret capability report used by the client to explain whether
 * cloud analysis is configured. Credentials and base URLs are never exposed.
 */
export async function GET() {
  // Configuration is read per request, so the response must not be prerendered.
  await connection();
  const config = readCloudProviderConfig();
  const cloudModelSupportsImages = config
    ? await checkOpenRouterModelSupportsImages(config)
    : null;

  return NextResponse.json(
    {
      cloudConfigured: config !== null,
      model: config?.model ?? null,
      cloudModelSupportsImages,
      // The on-device model is installed by the user in the browser, so there
      // is no server-side model URL to configure.
      localConfigured: true,
      onDeviceSupported: true,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
