#!/usr/bin/env node
/**
 * Copy the ONNX Runtime Web WASM assets used by Transformers.js into `public/ort`
 * so on-device inference never depends on a third-party CDN. This runs before
 * `dev` and `build`; the generated directory is intentionally not committed.
 */
import { createHash } from "node:crypto";
import { statSync } from "node:fs";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const candidates = [
  path.join(
    projectRoot,
    "node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist",
  ),
  path.join(projectRoot, "node_modules/onnxruntime-web/dist"),
];

const assetNames = [
  "ort-wasm-simd-threaded.asyncify.mjs",
  "ort-wasm-simd-threaded.asyncify.wasm",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
];

const sourceDir = candidates.find((candidate) =>
  assetNames.every((name) => {
    try {
      return statSync(path.join(candidate, name)).isFile();
    } catch {
      return false;
    }
  }),
);

if (!sourceDir) {
  console.error(
    "[dreamlens] Could not find ONNX Runtime Web assets. Run npm install first.",
  );
  process.exit(1);
}

const targetDir = path.join(projectRoot, "public/ort");
await mkdir(targetDir, { recursive: true });

const files = [];
for (const name of assetNames) {
  const source = path.join(sourceDir, name);
  const target = path.join(targetDir, name);
  await copyFile(source, target);
  const [info, bytes] = await Promise.all([stat(target), readFile(target)]);
  files.push({
    path: `/ort/${name}`,
    bytes: info.size,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}

const packageJson = JSON.parse(
  await readFile(
    path.join(
      projectRoot,
      "node_modules/@huggingface/transformers/package.json",
    ),
    "utf8",
  ),
);

await writeFile(
  path.join(targetDir, "manifest.json"),
  `${JSON.stringify(
    {
      runtime: "@huggingface/transformers",
      version: packageJson.version,
      generatedAt: new Date().toISOString(),
      totalBytes: files.reduce((total, file) => total + file.bytes, 0),
      files,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `[dreamlens] copied ${files.length} ONNX Runtime Web assets to public/ort`,
);
