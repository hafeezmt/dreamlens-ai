# DreamLens AI

**See the world through sound.**

DreamLens AI is an accessibility-first web app that helps people who are blind
or have low vision understand a photo of their surroundings. Capture an image,
get a concise AI description, and listen to it in English or Hausa.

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

- A camera-first workflow designed for touch and screen readers.
- Large, high-contrast controls and visible focus states.
- English and Hausa interface text, AI prompts, and speech output.
- A server-side cloud AI proxy so credentials never reach the browser.
- An honest provider orchestrator that never invents a description.
- Image validation by size, MIME type, and file signature.
- Installable offline app shell with no caching of photos or API responses.

## Features

- **Camera capture** with rear-camera preference, camera switching, retake, and
  full stream cleanup.
- **AI description** through a configurable, OpenAI-compatible vision API.
- **Speech synthesis** with play/stop controls and clear fallbacks when a Hausa
  voice is not installed.
- **Hybrid provider architecture**: cloud first when online and configured,
  then an optional on-device ONNX model, then a clear "unavailable" message.
- **Offline PWA shell** with an offline route and connection status.
- **Privacy by default**: no upload until the user presses “Analyse image”, no
  photo retention, no analytics, no tracking, no database.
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
| On-device | ONNX Runtime Web (architecture prepared; no model bundled) |
| PWA | Web app manifest + custom service worker |
| Tests | Vitest, Testing Library, axe-core, jsdom, Playwright |

## Architecture

```text
Browser
  ├─ Camera (MediaDevices) → canvas → JPEG Blob
  ├─ AIOrchestrator
  │    ├─ cloud: POST /api/analyze (multipart)
  │    └─ local: ONNX Runtime Web (only if installed + adapter present)
  ├─ Speech synthesis (English / Hausa)
  └─ Service worker (app shell only)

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
2. If the cloud call fails for a transient reason and a **loaded** local model
   exists, try the local model.
3. If neither is available, return a structured error. The UI never displays a
   fabricated description.

### On-device AI status

`LocalVisionProvider` is a real ONNX Runtime Web integration boundary, but no
vision-language model is shipped or claimed to work yet. A model URL **and** a
tested model adapter are required (preprocessing, tokenisation, decoding, and
memory handling are model-specific). Until then:

- no model is downloaded automatically;
- the UI reports on-device analysis as unavailable;
- the app never falls back to a fake description.

This is intentional honesty, not a missing error path.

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

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DREAMLENS_AI_BASE_URL` | yes (cloud) | Provider root (`https://api.openai.com/v1`) or full chat-completions URL |
| `DREAMLENS_AI_API_KEY` | yes (cloud) | Server-only bearer token |
| `DREAMLENS_AI_MODEL` | yes (cloud) | Vision-capable model identifier |
| `DREAMLENS_AI_TIMEOUT_MS` | no | Upstream timeout, default 45000, minimum 5000 |
| `NEXT_PUBLIC_DREAMLENS_LOCAL_MODEL_URL` | no | Experimental ONNX model URL; requires an adapter and rebuild |

If the three required variables are missing, the UI shows a setup notice and
the API returns `503` with `error.code = "ai_not_configured"`. It does not
pretend to analyse anything.

See [docs/CLOUD_AI_SETUP.md](./docs/CLOUD_AI_SETUP.md) for exact configuration,
provider requirements, verification commands, and troubleshooting.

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
npm test           # Vitest suite (65 tests)
npm run test:watch # watch mode
npm run test:e2e   # Playwright browser tests (builds and starts the app)
```

## Testing

The unit suite covers:

- image size, MIME, spoofing, and magic-byte validation;
- cloud provider request shape, language prompts, auth header, HTTP and network
  error mapping, empty responses, and timeouts;
- provider orchestration (cloud → local → explicit failure);
- local provider configuration, adapter gating, loading, and empty output;
- camera start, permission denial, unsupported browsers, switching, and stream
  cleanup;
- canvas capture, scaling, encoding failures, and track cleanup;
- speech voice selection, speaking, stopping, and unsupported browsers;
- language switching, dictionary parity, and formatted messages;
- API route success, missing configuration, invalid uploads, and provider errors;
- an axe-core WCAG A/AA audit of the main view (colour contrast is excluded
  because jsdom does not paint);
- accessible landmarks, labels, and live regions in the idle assistant view.

The Playwright suite runs in Chromium with a fake camera and verifies:

- no horizontal overflow at 320, 390, 768, and 1440 px;
- the language selector switches the entire interface and `<html lang>` to Hausa;
- start camera → capture → preview works with a real media stream;
- analysing without credentials shows a real error and never invents a
  description;
- retake returns to the camera start state.

Verified locally on 2026-12-11:

```text
Unit:  Test Files  11 passed (11)
       Tests       65 passed (65)

E2E:   7 passed (54.8s)
```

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
- `/api/*` requests and photos are **never** cached.
- Cloud analysis requires connectivity. On-device analysis is only offered when
  a compatible model is loaded; otherwise the UI explains the limitation.

The service worker registers in production builds only, so development hot
reloads are not shadowed by a stale cache.

## Privacy and security

- API keys live only in server environment variables.
- Uploads are capped at 8 MB and must be JPEG, PNG, or WebP by both MIME type
  and file signature.
- Photos are processed in memory and are not written to disk or a database.
- The browser only uploads after the user presses “Analyse image”.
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
    accessibility/  camera/  layout/  pwa/  ui/  voice/  assistant/
  hooks/            useCamera, useSpeech, useOnlineStatus
  lib/
    ai/             types, prompts, cloud provider, local provider, orchestrator
    camera/         capture + error mapping
    i18n/           English/Hausa dictionaries and provider
    speech/         voice matching
    validation/     image validation
public/
  icons/            PWA icons
  sw.js             service worker
tests/              Vitest unit/component suites
e2e/                Playwright camera, language, and responsive tests
docs/               cloud AI setup and operational notes
playwright.config.ts
vitest.config.mts
```

## Known limitations and next steps

- **Cloud AI is not configured in this repository.** Add the environment
  variables above to enable real descriptions. The route and UI are complete and
  tested against mocked provider responses.
- **No on-device model is bundled.** The ONNX Runtime Web boundary is in place;
  the next step is to integrate a lightweight, tested vision-language model and
  adapter, then measure memory on low-end Android devices.
- **Hausa translation needs native review.** The dictionary is complete but
  should be checked by a native speaker, and Hausa voice availability is limited.
- **Provider compatibility** assumes OpenAI-style chat completions with image
  URLs; other APIs need a gateway or another adapter.
- **No authentication or rate limiting** is included. A public deployment should
  add rate limiting at the platform or proxy level to protect the API key and
  costs.
- **No automated cross-browser E2E tests yet.** Camera and speech behaviour are
  verified in headless Chromium with a fake camera; they should also be checked
  on real iOS Safari, Firefox, and Android Chrome.
- **No hazard guarantee.** Descriptions may miss obstacles; the product must not
  be marketed as a navigation or safety device.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Please do not include real API keys,
sample photos of people, or unreviewed Hausa copy in issues or pull requests.

## License

No license has been chosen yet. The repository owner must select one before
external reuse; none is granted by default.
