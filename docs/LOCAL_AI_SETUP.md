# On-device AI setup

DreamLens AI includes a **real, optional on-device image description model**.
When it is installed, the browser can describe photos without sending them to a
server. Nothing is downloaded automatically: the user must press **Install
on-device model** in the “On-device AI (optional)” panel.

The model is intentionally small and honest rather than a general-purpose
assistant. Read the limitations before enabling it.

## What is installed

| Item | Value |
| --- | --- |
| Model | `Xenova/vit-gpt2-image-captioning` |
| Architecture | ViT image encoder + GPT-2 text decoder |
| Format | ONNX, quantized (`q8`) |
| Runtime | `@huggingface/transformers` 4.3.2 + ONNX Runtime Web |
| Model files | 236.7 MB (4,888 B config, 2,107,928 B tokenizer, 87,453,213 B encoder, 158,599,996 B merged decoder) |
| Runtime files | 39.3 MB (four ONNX Runtime Web assets, including a 26.9 MB asyncify WASM binary) |
| Total download | About 277 MB |
| License | Apache-2.0 |
| Source | <https://huggingface.co/Xenova/vit-gpt2-image-captioning> |
| Output language | **English only** |

The model describes the main subject of a photo, for example “a cat lying on a
couch”. It is not a conversational model and will not answer questions. Hausa
descriptions are only available through the cloud provider; the app labels
English-only local results when the interface is set to Hausa.

## Hardware and browser requirements

Supported:

- A browser with WebAssembly, Web Workers, Cache Storage, and
  `crypto.subtle` (current Chrome, Edge, Firefox, and Safari releases).
- HTTPS or `localhost`. Camera access and model installation both require a
  secure context.
- At least **4 GB** of device memory (8 GB or more is recommended).
- At least **600 MB** of free storage. The installer checks available storage
  and refuses to start if there is not enough room.
- Two or more CPU cores. Inference runs single-threaded to avoid
  cross-origin-isolation requirements, so more cores help other work but do not
  make the model much faster.

Not supported:

- Browsers without WebAssembly, Cache Storage, or Web Workers.
- Private windows that block site storage.
- Devices where the browser reports less than 4 GB of memory may still run the
  model, but the app shows a warning and it can be slow or fail under memory
  pressure.
- iOS devices with tight per-tab memory limits. The model is about 237 MB on
  disk and needs additional memory while loading; older iPhones and iPads may
  terminate the tab.

The app never claims that offline AI is active until a verified model is
installed and loaded.

## Installation

1. Open DreamLens AI over HTTPS or `localhost`.
2. Find the **On-device AI (optional)** panel below the camera.
3. Review the size, language, license, memory, and storage information.
4. Press **Install on-device model**.
5. Keep the page open while the download runs. A progress bar shows downloaded
   bytes, the current file, and verification phases.
6. When the status becomes **Installed and verified**, the files are stored in
   Cache Storage under `dreamlens-model-v1`.
7. The first time you describe a photo offline, the model is loaded into memory.
   You can also press **Load and prepare** in the panel to warm it up.

The installer downloads from `huggingface.co`, verifies every file against a
pinned byte length and SHA-256 digest from
`src/lib/ai/local-model-manifest.ts`, and only then writes it to the cache. A
file that fails verification is rejected and the installation fails with a
clear message.

### What is cached

- The model repository files, keyed by their Hugging Face URLs.
- The ONNX Runtime Web `.mjs` and `.wasm` files from this site’s `/ort/`
  directory.
- A small localStorage record containing the model revision, install time,
  total size, and file list.

The service worker preserves caches whose names start with `dreamlens-model-`,
so deploying a new app version does not silently delete the model. A later app
version may pin a different model revision; in that case the old record no
longer matches and the panel shows the model as not installed so the user can
install the new revision deliberately.

## Offline use

After a successful installation:

1. The app shell, static assets, and `/ort/` runtime files are available from
   Cache Storage.
2. The inference worker loads the model with remote loading disabled
   (`env.allowRemoteModels = false`);
3. The captured image is passed to the worker as bytes, processed locally, and
   never uploaded.
4. The result is labelled **On-device AI** and includes a note that it was
   generated on this device.

The camera still requires permission, but it does not require a network
connection. Speech uses the voices installed in the operating system.

To test offline behaviour:

1. Install and load the model while online.
2. Wait for **Ready for offline descriptions in English**.
3. Disable the network in the browser’s developer tools or the operating
   system.
4. Reload the page from the service-worker cache.
5. Start the camera, press **Describe What I See**, and confirm the result is
   labelled **On-device AI**.

If the page was never loaded while online, the service worker cannot provide
the app shell and no inference is possible.

## Removing the model

Open the panel and press **Remove model**, then confirm. This deletes the model
cache and the installation record and frees the storage. It does not affect
cloud AI or the app shell.

Use **Verify files** at any time to re-hash every cached file. If one is missing
or corrupted, remove and reinstall the model.

## Troubleshooting

| Message | Meaning and fix |
| --- | --- |
| This browser cannot run the on-device model | WebAssembly, Cache Storage, or `crypto.subtle` is unavailable. Use a current browser over HTTPS/localhost, not a restricted private window. |
| There is not enough free storage | Free space on the device or increase the browser’s storage quota, then retry. |
| The on-device runtime files are missing | The `/ort/` assets were not built or served. Run `npm run build` (which copies them) and redeploy. |
| The model download was interrupted | Check the connection and press Install again. Already verified files are reused when possible. |
| A downloaded file failed its security check | The download was corrupted or the pinned manifest changed. Remove the model and retry; if it persists, report it. |
| The on-device model could not be loaded | The device may be out of memory or the browser may have evicted the cache. Remove and reinstall, close other tabs, and try a device with more memory. |
| The HTML exists but the page will not open offline | The service worker was not installed before going offline. Load the app online once first. |

Inference time depends on the device. Expect several seconds on a mid-range
phone and longer on low-end hardware. The UI announces that on-device
processing can take longer than cloud AI.

## Development verification

Copy the ONNX Runtime assets before development or build:

```bash
npm run dev    # runs scripts/copy-ort-assets.mjs automatically
npm run build  # runs scripts/copy-ort-assets.mjs automatically
```

Verify the pinned model files in Node (downloads about 237 MB into `.cache/`):

```bash
npm run verify:local
```

The script checks byte lengths and SHA-256 digests. It does not replace a real
browser test: WebAssembly inference, Cache Storage, service-worker offline
behaviour, and speech must be verified in a browser.

Automated tests cover the store and provider lifecycle with fake caches, but the
real model is not downloaded in CI. A manual Chromium run is the source of truth
for end-to-end local inference.

## Security and privacy notes

- The model runs in a dedicated Web Worker. Cancelling or removing it terminates
  the worker and releases its WASM memory.
- Remote model loading is disabled in the worker. Inference cannot silently
  fall back to a CDN or upload the photo.
- The installer stores a verified copy in the browser cache; no server receives
  the model files or the photo.
- The model licence is Apache-2.0. The model card and licence are on Hugging
  Face; review them before redistribution.
- This model must not be used for navigation, obstacle detection, or emergency
  guidance. Descriptions can be wrong or incomplete.
