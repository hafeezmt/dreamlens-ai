import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/analyze/route";

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

function analyzeRequest(type = "image/jpeg", bytes = JPEG, language = "en") {
  const form = new FormData();
  form.set("image", new File([bytes], "photo.jpg", { type }));
  form.set("language", language);
  // Avoid undici/jsdom FormData interop issues by supplying the parsed form
  // directly; the route only reads headers and formData().
  return {
    headers: new Headers(),
    formData: async () => form,
  } as unknown as Request;
}

beforeEach(() => {
  vi.stubEnv("DREAMLENS_AI_BASE_URL", "https://ai.example.com/v1");
  vi.stubEnv("DREAMLENS_AI_API_KEY", "server-test-key");
  vi.stubEnv("DREAMLENS_AI_MODEL", "vision-test");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/analyze", () => {
  it("returns a real provider description and never echoes credentials", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [
              { message: { content: "A bicycle leaning against a wall." } },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const response = await POST(analyzeRequest());
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      description: "A bicycle leaning against a wall.",
      provider: "cloud",
      language: "en",
    });
    expect(JSON.stringify(payload)).not.toContain("server-test-key");
  });

  it("returns a clear 503 when cloud AI is not configured", async () => {
    delete process.env.DREAMLENS_AI_BASE_URL;
    delete process.env.DREAMLENS_AI_API_KEY;
    delete process.env.DREAMLENS_AI_MODEL;

    const response = await POST(analyzeRequest());
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload.error.code).toBe("ai_not_configured");
  });

  it("rejects unsupported file types with a structured error", async () => {
    const response = await POST(analyzeRequest("image/gif"));
    const payload = await response.json();

    expect(response.status).toBe(415);
    expect(payload.error.code).toBe("unsupported_type");
  });

  it("rejects spoofed image content", async () => {
    const response = await POST(
      analyzeRequest("image/png", Uint8Array.from([0x25, 0x50, 0x44, 0x46])),
    );
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("invalid_image");
  });

  it("maps provider failures to a structured 502", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 500 })),
    );

    const response = await POST(analyzeRequest());
    const payload = await response.json();

    expect(response.status).toBe(502);
    expect(payload.error.code).toBe("provider_error");
  });

  it("maps an invalid API key to a safe provider error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ error: { message: "invalid key sk-secret" } }),
            { status: 401, headers: { "Content-Type": "application/json" } },
          ),
      ),
    );

    const response = await POST(analyzeRequest());
    const payload = await response.json();

    expect(response.status).toBe(502);
    expect(payload.error.code).toBe("provider_error");
    expect(JSON.stringify(payload)).not.toContain("sk-secret");
  });

  it("refuses an OpenRouter model that does not accept images", async () => {
    vi.stubEnv("DREAMLENS_AI_BASE_URL", "https://openrouter.ai/api/v1");
    vi.stubEnv("DREAMLENS_AI_MODEL", "text-only-test-model");
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe("https://openrouter.ai/api/v1/models");
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "text-only-test-model",
              architecture: { input_modalities: ["text"] },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(analyzeRequest());
    const payload = await response.json();

    expect(response.status).toBe(502);
    expect(payload.error.code).toBe("provider_error");
    expect(payload.error.message).toMatch(/does not accept image input/i);
    // The image must never be sent after the capability check fails.
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("sends the image to an OpenRouter model that accepts images", async () => {
    vi.stubEnv("DREAMLENS_AI_BASE_URL", "https://openrouter.ai/api/v1");
    vi.stubEnv("DREAMLENS_AI_MODEL", "vision-test-model");
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, _init?: RequestInit) => {
        if (String(input) === "https://openrouter.ai/api/v1/models") {
          return new Response(
            JSON.stringify({
              data: [
                {
                  id: "vision-test-model",
                  architecture: { input_modalities: ["text", "image"] },
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "Wani kofa." } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(analyzeRequest("image/jpeg", JPEG, "ha"));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.description).toBe("Wani kofa.");
    const completion = fetchMock.mock.calls.find(
      ([input]) => String(input) !== "https://openrouter.ai/api/v1/models",
    );
    expect(completion).toBeDefined();
    const body = JSON.parse(String(completion?.[1]?.body));
    expect(JSON.stringify(body)).toContain("data:image/jpeg;base64,");
  });

  it("passes the selected language to the provider prompt", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "Wani kujera." } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(analyzeRequest("image/jpeg", JPEG, "ha"));
    const payload = await response.json();

    expect(payload).toMatchObject({
      description: "Wani kujera.",
      language: "ha",
    });
    const init = fetchMock.mock.calls[0][1];
    const body = JSON.parse(String(init?.body));
    expect(body.messages[0].content).toContain("Hausa");
  });
});
