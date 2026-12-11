# Cloud AI setup

DreamLens AI ships with a working cloud vision integration. To enable real image
descriptions, configure an OpenAI-compatible chat-completions provider on the
server. No code changes are required.

> Never commit real credentials. `DREAMLENS_AI_API_KEY` must only exist in the
> deployment environment or an untracked `.env.local` file.

## Required variables

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `DREAMLENS_AI_BASE_URL` | yes | `https://api.openai.com/v1` | Provider root or full `.../chat/completions` URL |
| `DREAMLENS_AI_API_KEY` | yes | *(secret)* | Server-only bearer token; never `NEXT_PUBLIC_*` |
| `DREAMLENS_AI_MODEL` | yes | *(vision model ID)* | Must accept image input |
| `DREAMLENS_AI_TIMEOUT_MS` | no | `45000` | Minimum 5000, default 45000 |

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

```env
DREAMLENS_AI_BASE_URL=https://api.openai.com/v1
DREAMLENS_AI_API_KEY=replace-with-your-key
DREAMLENS_AI_MODEL=your-vision-capable-model
# DREAMLENS_AI_TIMEOUT_MS=45000
```

`DREAMLENS_AI_BASE_URL` may be either:

- a provider root such as `https://api.openai.com/v1` (the app appends
  `/chat/completions`), or
- a full endpoint such as `https://gateway.example.com/v1/chat/completions`.

## Provider requirements

The adapter sends an OpenAI-style request:

```http
POST {base-url}/chat/completions
Authorization: Bearer <DREAMLENS_AI_API_KEY>
Content-Type: application/json
```

```json
{
  "model": "<DREAMLENS_AI_MODEL>",
  "temperature": 0.2,
  "max_tokens": 260,
  "messages": [
    { "role": "system", "content": "<language-aware safety prompt>" },
    {
      "role": "user",
      "content": [
        { "type": "text", "text": "<description request>" },
        {
          "type": "image_url",
          "image_url": { "url": "data:image/jpeg;base64,..." }
        }
      ]
    }
  ]
}
```

The response must contain text at `choices[0].message.content` (a string or an
array of `{ type: "text", text }` parts).

Compatible options include:

- OpenAI vision models.
- Azure OpenAI through an OpenAI-compatible gateway (Azure's native `api-key`
  header and deployment paths are not used directly).
- OpenRouter and other OpenAI-compatible gateways.
- A self-hosted vision model behind an OpenAI-compatible API.

The model itself must support image input. A text-only model will return a
provider error; the UI will show that analysis failed rather than a fabricated
description.

## Enable Hausa output

No extra variable is needed. The app sends `language=ha` with the image and asks
the provider for a Hausa description in the system prompt. Choose a model with
strong Hausa generation and have the output reviewed by a native speaker.

Speech is separate: the browser needs a Hausa (`ha`/`ha-NG`) voice. If none is
installed, the app says so and keeps the description available as text.

## Verify the integration

1. Start the app with the variables loaded:

   ```bash
   npm run dev
   ```

2. Confirm the server sees a complete configuration:

   ```bash
   curl -s http://localhost:3000/api/ai/status
   ```

   Expected:

   ```json
   {
     "cloudConfigured": true,
     "model": "your-vision-capable-model",
     "localConfigured": false
   }
   ```

3. Send a real image through the backend:

   ```bash
   curl -s -X POST http://localhost:3000/api/analyze \
     -F "image=@public/icons/icon-192.png;type=image/png" \
     -F "language=en"
   ```

   Expected on success:

   ```json
   {
     "description": "...",
     "provider": "cloud",
     "language": "en",
     "model": "..."
   }
   ```

   This endpoint does not expose the key, and `.env.local` is ignored by Git.

4. In the browser, capture a photo and choose **Analyse image**. The description
   must come from the provider; if the provider fails, the UI shows an error and
   no description.

## Missing or invalid configuration

| Symptom | Cause |
| --- | --- |
| `503 ai_not_configured` | One or more required variables are missing |
| `502 provider_error` | Provider rejected the request (e.g. 401, 403, 404, invalid model) |
| `504 provider_timeout` | Upstream exceeded `DREAMLENS_AI_TIMEOUT_MS` |
| `429 rate_limited` | Provider rate limit; wait and retry |
| `415 unsupported_type` | Upload is not JPEG, PNG, or WebP |
| `400 invalid_image` | File signature does not match a supported image |

Provider response bodies and API keys are never forwarded to the browser or
logged by the app.

## Deployment

Set the same variables in the hosting platform's server environment, then
redeploy:

```bash
npm run build
npm start
```

The `/api/analyze` route must run on a Node.js runtime with outbound HTTPS
access. There is no database or object storage.

## Operational recommendations

- Rotate the API key immediately if it is ever committed or shared.
- Add platform-level rate limiting before exposing `/api/analyze` publicly; the
  app itself has no authentication or quota system yet.
- Monitor provider latency and error rates. The client already surfaces
  timeouts and rate limits with plain-language messages.
- Keep the provider abstraction in `src/lib/ai/` so another vendor can be added
  without touching the camera or UI layers.
