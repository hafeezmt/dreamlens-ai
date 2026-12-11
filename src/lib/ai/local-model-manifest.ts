/**
 * Pinned on-device model manifest.
 *
 * The model is a quantized ViT-GPT2 image-captioning model converted to ONNX by
 * Hugging Face Xenova. It is a real image encoder + language decoder that runs
 * through Transformers.js and ONNX Runtime Web. It is English-only.
 *
 * Every file is pinned by byte length and SHA-256 so the browser can verify the
 * download before the model is allowed to run. If the model revision changes,
 * this manifest must be regenerated deliberately.
 */
export interface LocalModelFile {
  /** Path inside the model repository, also used for display. */
  path: string;
  /** Absolute URL used as the Cache Storage key. */
  url: string;
  bytes: number;
  sha256: string;
}

export interface LocalModelManifest {
  id: string;
  name: string;
  publisher: string;
  license: string;
  sourceUrl: string;
  revision: string;
  dtype: "q8";
  languages: readonly ("en" | "ha")[];
  description: string;
  cacheName: string;
  ortManifestUrl: string;
  ortEstimatedBytes: number;
  minimumDeviceMemoryGb: number;
  recommendedDeviceMemoryGb: number;
  minimumCores: number;
  files: readonly LocalModelFile[];
  totalBytes: number;
  /** Model files plus the estimated ONNX Runtime Web download. */
  totalDownloadBytes: number;
}

const MODEL_ID = "Xenova/vit-gpt2-image-captioning";
const REVISION = "main";
const BASE_URL = `https://huggingface.co/${MODEL_ID}/resolve/${REVISION}`;

function file(
  path: string,
  bytes: number,
  sha256: string,
): LocalModelFile {
  return {
    path,
    url: `${BASE_URL}/${path}`,
    bytes,
    sha256,
  };
}

const files = [
  file(
    "config.json",
    4_888,
    "f65c81039a672962d686f71ee0242f0c89dc020a0e3f193a989a696bf3f9515e",
  ),
  file(
    "generation_config.json",
    184,
    "997e1f943576edcc46e1b93078ec0e72054a62b4c7f521da42a1eab43c4c1d0c",
  ),
  file(
    "preprocessor_config.json",
    378,
    "76304e9a1deb0d5f78349a57ad9d8057f36476c29bd292e907e2e8c451c93e9d",
  ),
  file(
    "tokenizer_config.json",
    456,
    "5b477c376e81670409e943fc7c8233a0356c8488e05a8aa246082a1d29e8d609",
  ),
  file(
    "tokenizer.json",
    2_107_928,
    "6e785cd4f004c9291dadeba7d8d1c2871318d368a1cfcd416c0571dcd8f11413",
  ),
  file(
    "onnx/encoder_model_quantized.onnx",
    87_453_213,
    "6f6e2e27c11303cf533682184543333e7ecb930a734197a0272a1e408aba2766",
  ),
  file(
    "onnx/decoder_model_merged_quantized.onnx",
    158_599_996,
    "1f3ec53b5fc3614c0b54ee786755a7ec3007841f57543f8e241499edfadfa98f",
  ),
] as const;

const totalBytes = files.reduce((total, entry) => total + entry.bytes, 0);
const ortEstimatedBytes = 41_204_053;

export const LOCAL_MODEL_MANIFEST: LocalModelManifest = {
  id: MODEL_ID,
  name: "ViT-GPT2 image captioning (quantized)",
  publisher: "Hugging Face · Xenova",
  license: "Apache-2.0",
  sourceUrl: `https://huggingface.co/${MODEL_ID}`,
  revision: REVISION,
  dtype: "q8",
  languages: ["en"],
  description:
    "An English-only image-captioning model that runs entirely on this device. It describes the main subject of a photo, but it is less conversational than cloud models.",
  cacheName: "dreamlens-model-v1",
  ortManifestUrl: "/ort/manifest.json",
  ortEstimatedBytes,
  minimumDeviceMemoryGb: 4,
  recommendedDeviceMemoryGb: 6,
  minimumCores: 2,
  files,
  totalBytes,
  totalDownloadBytes: totalBytes + ortEstimatedBytes,
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 MB";
  }
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? Math.round(value) : value.toFixed(1)} ${units[exponent]}`;
}
