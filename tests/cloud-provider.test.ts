import { describe, expect, it, vi } from "vitest";

import {
  chatCompletionsUrl,
  CloudVisionProvider,
  readCloudProviderConfig,
  type CloudProviderConfig,
} from "@/lib/ai/cloud-provider";
import { AIError } from "@/lib/ai/types";

const image = {
  bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]),
  mimeType: "image/jpeg",
};

function config(
  overrides: Partial<CloudProviderConfig> = {},
): CloudProviderConfig {
  return {
    baseUrl: "https://ai.example.com/v1",
    apiKey: "test-key",
    model: "vision-test",
    timeoutMs: 5_000,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("cloud provider configuration", () => {
  it("returns null when any required variable is missing", () => {
    expect(readCloudProviderConfig({})).toBeNull();
    expect(
      readCloudProviderConfig({
        DREAMLENS_AI_BASE_URL: "https://ai.example.com",
        DREAMLENS_AI_API_KEY: "key",
      }),
    ).toBeNull();
  });

  it("reads a complete configuration and ignores invalid timeouts", () => {
    expect(
      readCloudProviderConfig({
        DREAMLENS_AI_BASE_URL: "https://ai.example.com/v1",
        DREAMLENS_AI_API_KEY: "key",
        DREAMLENS_AI_MODEL: "model",
        DREAMLENS_AI_TIMEOUT_MS: "100",
      }),
    ).toMatchObject({ timeoutMs: 45_000 });
  });

  it("builds chat-completions URLs", () => {
    expect(chatCompletionsUrl("https://ai.example.com/v1/")).toBe(
      "https://ai.example.com/v1/chat/completions",
    );
    expect(
      chatCompletionsUrl("https://ai.example.com/v1/chat/completions"),
    ).toBe("https://ai.example.com/v1/chat/completions");
  });
});

describe("CloudVisionProvider", () => {
  it("sends an authenticated, language-aware request and returns the description", async () => {
    const fetchImpl = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        jsonResponse({
          model: "vision-test-2026",
          choices: [
            {
              message: {
                content: "  A wooden table with two chairs beside a window.  ",
              },
            },
          ],
        }),
    );

    const provider = new CloudVisionProvider(
      config({ fetchImpl: fetchImpl as unknown as typeof fetch }),
    );
    const result = await provider.analyze({ image, language: "ha" });

    expect(result).toEqual({
      description: "A wooden table with two chairs beside a window.",
      language: "ha",
      provider: "cloud",
      model: "vision-test-2026",
    });

    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://ai.example.com/v1/chat/completions");
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer test-key",
    });
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe("vision-test");
    expect(JSON.stringify(body)).toContain("Hausa");
    expect(JSON.stringify(body)).toContain("data:image/jpeg;base64,");
  });

  it("supports text parts returned as an array", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        choices: [
          {
            message: {
              content: [{ type: "text", text: "A red door." }],
            },
          },
        ],
      }),
    );
    const provider = new CloudVisionProvider(
      config({ fetchImpl: fetchImpl as unknown as typeof fetch }),
    );
    await expect(provider.analyze({ image, language: "en" })).resolves.toMatchObject(
      { description: "A red door." },
    );
  });

  it("maps HTTP 429 to a rate-limit error", async () => {
    const provider = new CloudVisionProvider(
      config({
        fetchImpl: (async () => jsonResponse({}, 429)) as unknown as typeof fetch,
      }),
    );
    await expect(provider.analyze({ image, language: "en" })).rejects.toMatchObject(
      { code: "rate_limited", status: 429 },
    );
  });

  it("maps provider failures without leaking response bodies", async () => {
    const provider = new CloudVisionProvider(
      config({
        fetchImpl: (async () =>
          jsonResponse({ error: "secret internal detail" }, 401)) as unknown as typeof fetch,
      }),
    );
    await expect(provider.analyze({ image, language: "en" })).rejects.toMatchObject(
      { code: "provider_error" },
    );
  });

  it("rejects empty descriptions instead of inventing text", async () => {
    const provider = new CloudVisionProvider(
      config({
        fetchImpl: (async () =>
          jsonResponse({
            choices: [{ message: { content: "   " } }],
          })) as unknown as typeof fetch,
      }),
    );
    await expect(provider.analyze({ image, language: "en" })).rejects.toBeInstanceOf(
      AIError,
    );
  });

  it("maps network failures to network_error", async () => {
    const provider = new CloudVisionProvider(
      config({
        fetchImpl: (async () => {
          throw new TypeError("Failed to fetch");
        }) as unknown as typeof fetch,
      }),
    );
    await expect(provider.analyze({ image, language: "en" })).rejects.toMatchObject(
      { code: "network_error" },
    );
  });

  it("times out stalled requests", async () => {
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    const provider = new CloudVisionProvider(
      config({
        timeoutMs: 20,
        fetchImpl: fetchImpl as unknown as typeof fetch,
      }),
    );
    await expect(provider.analyze({ image, language: "en" })).rejects.toMatchObject(
      { code: "provider_timeout", status: 504 },
    );
  });
});
