# DreamLens AI

**See the world through sound.**

DreamLens AI is an accessibility-first web app that helps people who are blind
or have low vision understand a photo of their surroundings. Point the camera,
press **Describe What I See**, and hear a concise AI description in English or
Hausa. Cloud AI works when configured; an optional verified on-device model
works offline without sending the photo anywhere.

Live repository: <https://github.com/hafeezmt/dreamlens-ai>

> DreamLens is an assistive description tool. It is **not** a replacement for a
> cane, a guide dog, or other mobility aids, and it must not be used for safe
> navigation, obstacle detection, or emergency guidance.

## The problem

Camera-based accessibility tools are often built as demos: they need a fast
connection, offer one language, hide what happens to the photo, and fail
silently when the AI provider is misconfigured. For blind and low-vision users,
those failures are not cosmetic — they remove trust.

## The solution

DreamLens AI is a production-minded PWA with:

- A one-step camera workflow: capture and describe with one prominent button.
- Large, high-contrast controls and visible focus states.
- English and Hausa interface text, cloud AI prompts, and speech output.
- A server-side cloud AI proxy so credentials never reach the browser.
- Real on-device inference with an explicitly installed, SHA-256-verified model.
- An honest provider orchestrator that never invents a description.
- Image validation by size, MIME type, and file signature.
- An upload and drag-and-drop fallback when no camera is available.
- Copyable descriptions, adjustable speaking speed, and pause/resume speech.
- Cancellable analysis requests and a `Ctrl+Enter` / `Cmd+Enter` capture shortcut.
- An install prompt when the browser supports installing the PWA.
- Installable offline app shell with no caching of photos or API responses.

## Features

- **One-step camera capture** with rear-camera preference, camera switching,
  retake, `Ctrl+Enter` / `Cmd+Enter` keyboard shortcut, and full stream cleanup.
  Pressing **Describe What I See** captures the current frame and starts
  analysis immediately, with a cancel option while waiting.
- **Optional continuous scanning** that is off by default, requires an explicit
  enable + start action, runs at a chosen 5/10/20-second interval, pauses and
  stops on demand, and stops automatically after ten scans. The disclosure says
  that every scan is uploaded when cloud AI is used.
- **Cloud AI description** through a configurable, OpenAI-compatible vision API,
  including OpenRouter image-capability checks and `Retry-After` handling.
- **Real on-device AI** with `Xenova/vit-gpt2-image-captioning` running through
  Transformers.js and ONNX Runtime Web in a dedicated worker. The model is
  English-only, about 237 MB of model files plus 40 MB of runtime, and is
  installed only when the user asks.
- **Speech synthesis** with automatic read-aloud, pause/resume/stop controls,
  three speaking speeds, and clear fallbacks when a Hausa voice is not
  installed.
- **Hybrid provider architecture**: cloud first when online and configured,
  then an installed on-device model (loaded on demand), then a clear
  "unavailable" message. The result always states which provider was used.
- **Offline PWA shell** with an offline route and connection status. An
  installed local model keeps working offline.
- **Privacy by default**: no upload until the user presses “Describe What I See”
  or starts continuous scanning; local inference never uploads the photo; no
  photo retention, analytics, tracking, or database.
- **Accessibility**: WCAG 2.2 AA-oriented semantics, ARIA live announcements,
  keyboard support, reduced-motion support, 44–48 px targets.

## Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, Cache Components) |
| UI | React 19, TypeScript (strict), Tailwind CSS 4 |
| Components | shadcn/ui-style primitives (CVA + Tailwind), Lucide icons |
| Camera | Browser `MediaDevices` API, canvas capture |
| Voice | Web Speech API (`speechSynthesis`) |
| AI | Next.js Route Handlers, OpenAI-compatible vision provider adapter |
| On-device | Transformers.js + ONNX Runtime Web, ViT-GPT2 image captioning (quantized, installed on demand) |
| PWA | Web app manifest + custom service worker |
| Tests | Vitest, Testing Library, axe-core, jsdom, Playwright |

## Architecture

```text
Browser
  ├─ Camera (MediaDevices) → canvas → JPEG Blob
  ├─ AIOrchestrator
  │    ├─ cloud: POST /api/analyze (multipart)
  │    └─ local: Web Worker → Transformers.js → ONNX Runtime Web
  │         └─ Cache Storage (verified model, no remote loading)
  ├─ Speech synthesis (English / Hausa)
  └─ Service worker (app shell + /ort/ runtime, preserves model cache)

Next.js server
  ├─ POST /api/analyze
  │    ├─ size + MIME + magic-byte validation
  │    ├─ CloudVisionProvider → provider chat-completions API
  │    └─ structured JSON errors (no secrets, no image storage)
  └─ GET /api/ai/status  (capability flags only)
```

### Provider selection

`src/lib/ai/ai-orchestrator.ts` follows a strict order:

1. If cloud AI is configured and the browser is online, call the cloud route.
2. If the cloud call fails for a transient reason and a verified local model is
   installed, load it on demand and try the local worker.
3. If neither is available, return a structured error. The UI never displays a
   fabricated description.

The chosen provider is announced while the request is running and labelled on
the result. Cloud failures that indicate a bad request (unsupported image,
invalid input) are not hidden behind a local fallback.

### On-device AI

`LocalVisionProvider` is a real integration, not a placeholder:

- `Xenova/vit-gpt2-image-captioning` (quantized ONNX ViT encoder + GPT-2 decoder)
  is downloaded from Hugging Face only after the user presses Install.
- Every file is pinned by byte length and SHA-256 in
  `src/lib/ai/local-model-manifest.ts` and verified before it enters Cache
  Storage.
- Inference runs in a dedicated Web Worker with remote model loading disabled,
  single-threaded WASM, progress reporting, cancellation, and worker
  termination on demand.
- The model is English-only. Hausa local output is not offered; results are
  labelled in English and the UI explains why.
- About 277 MB is downloaded in total. Devices need at least 4 GB of memory
  (6 GB recommended), two CPU cores, WebAssembly, Cache Storage, and
  `crypto.subtle`.
- The model is never auto-downloaded, and the app never implies offline AI is
  active before a verified model is installed and loaded.

See [docs/LOCAL_AI_SETUP.md](./docs/LOCAL_AI_SETUP.md) for hardware, storage,
licensing, removal, troubleshooting, and offline verification.

## Getting started

Requirements: Node.js 20.9+ (developed on Node 24), npm 10+.

```bash
git clone https://github.com/hafeezmt/dreamlens-ai.git
cd dreamlens-ai
npm install
cp .env.example .env.local
# add your provider credentials to .env.local
npm run dev
```

Open <http://localhost:3000>. Camera access works on `localhost` without HTTPS;
other hosts need HTTPS.

On-device AI needs no environment variable. After the app is running, open the
**On-device AI (optional)** panel and press **Install on-device model** if you
want offline descriptions. The app never downloads the model without that
explicit action.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DREAMLENS_AI_BASE_URL` | yes (cloud) | Provider root (`https://api.openai.com/v1`) or full chat-completions URL |
| `DREAMLENS_AI_API_KEY` | yes (cloud) | Server-only bearer token |
| `DREAMLENS_AI_MODEL` | yes (cloud) | Vision-capable model identifier |
| `DREAMLENS_AI_TIMEOUT_MS` | no | Upstream timeout, default 45000, minimum 5000 |
| `DREAMLENS_AI_REFERER` | no | OpenRouter `HTTP-Referer` attribution (no secret) |
| `DREAMLENS_AI_TITLE` | no | OpenRouter `X-Title` attribution (no secret) |
| `DREAMLENS_AI_HAUSA_MODEL` | no | Fixed multilingual vision model for Hausa requests; strongly recommended because free routers can pick models with weak Hausa |

The on-device model is configured in the browser, not through environment
variables. There is no `NEXT_PUBLIC_*` model URL.

If the three required variables are missing, the UI shows a setup notice and
the API returns `503` with `error.code = "ai_not_configured"`. It does not
pretend to analyse anything.

See [docs/CLOUD_AI_SETUP.md](./docs/CLOUD_AI_SETUP.md) for exact configuration,
OpenRouter notes, provider requirements, verification commands, and
troubleshooting. See [docs/LOCAL_AI_SETUP.md](./docs/LOCAL_AI_SETUP.md) for the
on-device model, hardware needs, licensing, and offline testing.

The provider must accept an OpenAI-style request:

```json
{
  "model": "your-model",
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": [
      { "type": "text", "text": "..." },
      { "type": "image_url", "image_url": { "url": "data:image/jpeg;base64,..." } }
    ] }
  ]
}
```

and return `choices[0].message.content` as text. Anthropic, Google, and other
providers can be used through a compatible gateway.

### Hausa output

The selected language is sent to the provider with a language-specific system
prompt; descriptions are requested in Hausa rather than translated afterwards.
Quality depends on the chosen model and must be reviewed by native speakers.
Speech uses `ha-NG` when a Hausa voice is installed. When it is not, the app
says so and uses the default voice; the text description remains available.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # production server
npm run lint       # ESLint
npm run typecheck  # TypeScript, no emit
npm test           # Vitest suite (109 tests)
npm run test:watch # watch mode
npm run test:e2e   # Playwright browser tests (builds and starts the app)
npm run verify:local # download and verify pinned model hashes (about 237 MB)
```

`dev` and `build` run `scripts/copy-ort-assets.mjs` first so ONNX Runtime Web
uses same-origin `/ort/` assets instead of a CDN.

## Testing

The unit suite covers:

- image size, MIME, spoofing, and magic-byte validation;
- cloud provider request shape, language prompts, auth header, OpenRouter
  attribution headers, image-capability checks, HTTP/network/rate-limit error
  mapping, `Retry-After`, cancellation, empty responses, and timeouts;
- provider orchestration (cloud → installed-but-unloaded local → explicit
  failure), fallback rules, and provider reporting;
- local model installation, progress, storage checks, SHA-256 integrity,
  persistence, removal, and cache-loss detection;
- local provider worker loading, ready/error states, Hausa labelling, inference,
  cancellation, and worker termination;
- one-step camera capture, continuous scanning opt-in, pause/stop, and the
  analysis-busy guard;
- immediate capture-and-describe, visible cloud-processing state, rate-limit
  wait, retake, and real provider labels;
- canvas capture, scaling, encoding failures, permission denial, switching, and
  stream cleanup;
- speech voice selection, speaking, pause/resume, stopping, auto-read
  preferences, and unsupported browsers;
- language switching, dictionary parity, and formatted messages;
- API route success, missing configuration, invalid uploads, and provider errors;
- an axe-core WCAG A/AA audit of the main view (colour contrast is excluded
  because jsdom does not paint);
- accessible landmarks, labels, and live regions in the idle assistant view.

The Playwright suite runs in Chromium with a fake camera and verifies:

- no horizontal overflow at 320, 390, 768, and 1440 px;
- the language selector switches the entire interface and `<html lang>` to Hausa;
- start camera → **Describe What I See** → preview and immediate analysis;
- analysing without credentials shows a real error and never invents a
  description;
- continuous scanning is hidden until enabled and discloses uploads;
- retake restarts the camera automatically;
- the offline page reports whether an on-device model is actually installed;
- a previously loaded app shell opens with the network disabled.

Verified locally on 2026-12-11:

```text
Typecheck: passed
Lint:      passed (0 errors)
Unit:      Test Files 15 passed (15)
           Tests      109 passed (109)
Build:     passed
E2E:       10 passed
```

A separate manual Chromium run installed the real 277 MB model, loaded it in the
worker, produced a non-empty on-device description, then reloaded with the
network disabled and produced another on-device description from the service
worker cache. That run is the source of truth for real browser inference; the
automated suite uses fake caches and does not download the model.

If the Playwright browser cache is unavailable, point Playwright at an existing
Chromium build:

```bash
PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome npm run test:e2e
```

Layout, colour contrast, speech voices, and real camera permissions should still
be checked manually on iOS Safari and Android Chrome; jsdom and headless
Chromium cannot fully represent those environments.

## Deployment

The app deploys to any Node.js host that supports Next.js 16 (for example
Vercel, a container, or a VPS).

1. Set the server environment variables on the platform.
2. Build with `npm run build` and start with `npm start`.
3. Serve over HTTPS so camera access works on mobile.
4. Set `PORT` if your host requires it.

Because the app sends photos through `/api/analyze`, the route must run on a
Node.js runtime with outbound network access. No database, auth provider, or
object storage is required.

## Offline behaviour

- The app shell, icons, manifest, and `/offline` page are cached by `public/sw.js`.
- Navigations are network-first with an offline fallback.
- `/_next/static/*` assets are stale-while-revalidate.
- `/ort/*` ONNX Runtime assets are cache-first, so an installed model can run
  offline.
- Caches named `dreamlens-model-*` are preserved across service-worker upgrades.
- `/api/*` requests and photos are **never** cached.
- Cloud analysis requires connectivity. On-device analysis is available only
  after the user installs and loads the verified model; otherwise the UI
  explains that no offline provider is available.

The service worker registers in production builds only, so development hot
reloads are not shadowed by a stale cache.

## Privacy and security

- API keys live only in server environment variables.
- Uploads are capped at 8 MB and must be JPEG, PNG, or WebP by both MIME type
  and file signature.
- Photos are processed in memory and are not written to disk or a database.
- The browser only uploads after the user presses “Describe What I See” or
  explicitly starts continuous scanning.
- With on-device analysis, the photo is processed in the browser worker and is
  never uploaded. The model runs with remote loading disabled.
- Provider errors are mapped to safe messages; keys and image data are not
  logged.
- `/api/ai/status` exposes capability flags only, never credentials or URLs.
- There is no analytics, advertising, or tracking script.
- AI output is labelled as assistive and potentially inaccurate.

## Project structure

```text
src/
  app/
    api/ai/status/route.ts
    api/analyze/route.ts
    offline/page.tsx
    layout.tsx
    manifest.ts
    page.tsx
    globals.css
  components/
    accessibility/  camera/  layout/  local-model/  pwa/  ui/  voice/  assistant/
  hooks/            useCamera, useLocalModel, useSpeech, useOnlineStatus
  lib/
    ai/             types, prompts, cloud/openrouter, local store/provider/worker,
                    manifest, orchestrator
    camera/         capture + error mapping
    i18n/           English/Hausa dictionaries and provider
    speech/         voice matching
    validation/     image validation
public/
  icons/            PWA icons
  ort/              generated ONNX Runtime Web assets (gitignored)
  sw.js             service worker
scripts/            ORT asset copy + pinned model verification
tests/              Vitest unit/component suites
e2e/                Playwright camera, language, and responsive tests
docs/               cloud and local AI setup guides
playwright.config.ts
vitest.config.mts
```

## Known limitations and next steps

- **Cloud AI needs credentials.** The repository contains no live key. The
  adapter, prompt, error handling, and OpenRouter capability checks are tested
  against mocks; a deployment must verify its chosen model with a real key.
- **The on-device model is English-only and small.** ViT-GPT2 produces a short
  caption of the main subject, not a conversational scene analysis. Hausa local
  output is unsupported and shown as such. It needs about 277 MB of downloads,
  4 GB of memory minimum, and several seconds per image on mid-range phones.
- **Model quality varies.** Real browser testing produced valid captions for a
  synthetic camera frame, but the model can miss small or distant objects.
- **Hausa translation needs native review.** The dictionary is complete but
  should be checked by a native speaker, and Hausa voice availability is limited.
- **Provider compatibility** assumes OpenAI-style chat completions with image
  URLs; other APIs need a gateway or another adapter.
- **No authentication or rate limiting** is included. A public deployment should
  add rate limiting at the platform or proxy level to protect the API key and
  costs, especially when continuous scanning is used.
- **No automated cross-browser E2E tests yet.** Camera, speech, and local model
  behaviour were verified in headless Chromium with a fake camera; they should
  also be checked on real iOS Safari, Firefox, and Android Chrome, including
  low-memory devices.
- **No hazard guarantee.** Descriptions may miss obstacles; the product must not
  be marketed as a navigation or safety device.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Please do not include real API keys,
sample photos of people, or unreviewed Hausa copy in issues or pull requests.

## License

No license has been chosen yet. The repository owner must select one before
external reuse; none is granted by default.
