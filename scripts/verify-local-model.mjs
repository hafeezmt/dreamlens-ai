#!/usr/bin/env node
/**
 * Download and verify the pinned on-device model files.
 *
 * This is a developer convenience, not an installer for the browser. It writes
 * to `.cache/local-model-files/` and checks the same byte lengths and SHA-256
 * digests that the browser installer enforces.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const projectRoot = process.cwd();
const manifestPath = path.join(projectRoot, "src/lib/ai/local-model-manifest.ts");
const outputDir = path.join(projectRoot, ".cache/local-model-files");

function parseManifest(source) {
  const modelMatch = source.match(/const MODEL_ID = "([^"]+)"/);
  const revisionMatch = source.match(/const REVISION = "([^"]+)"/);
  const entries = [];
  const pattern =
    /file\(\s*"([^"]+)",\s*([\d_]+),\s*"([0-9a-f]{64})",?\s*\)/g;
  for (const match of source.matchAll(pattern)) {
    entries.push({
      path: match[1],
      bytes: Number(match[2].replaceAll("_", "")),
      sha256: match[3],
    });
  }
  if (!modelMatch || !revisionMatch || entries.length === 0) {
    throw new Error("Could not read the pinned model manifest.");
  }
  return {
    modelId: modelMatch[1],
    revision: revisionMatch[1],
    entries,
  };
}

async function hashFile(filePath) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk);
  }
  return hash.digest("hex");
}

async function existingFileMatches(file) {
  try {
    const info = await stat(file.destination);
    if (info.size !== file.bytes) return false;
    return (await hashFile(file.destination)) === file.sha256;
  } catch {
    return false;
  }
}

async function download(file) {
  const temporary = `${file.destination}.part`;
  await mkdir(path.dirname(file.destination), { recursive: true });
  await rm(temporary, { force: true });

  let response;
  try {
    response = await fetch(file.url);
  } catch (error) {
    throw new Error(`Could not reach ${file.url}: ${error.message}`);
  }
  if (!response.ok || !response.body) {
    throw new Error(`Could not download ${file.path} (HTTP ${response.status}).`);
  }

  const hash = createHash("sha256");
  let loaded = 0;
  let reported = 0;
  const meter = new Transform({
    transform(chunk, _encoding, callback) {
      hash.update(chunk);
      loaded += chunk.byteLength;
      if (loaded - reported >= 10 * 1024 * 1024) {
        reported = loaded;
        process.stdout.write(
          `\r  ${file.path}: ${(loaded / 1024 / 1024).toFixed(1)} MB`,
        );
      }
      callback(null, chunk);
    },
  });

  await pipeline(
    Readable.fromWeb(response.body),
    meter,
    createWriteStream(temporary),
  );
  process.stdout.write("\n");

  const digest = hash.digest("hex");
  if (loaded !== file.bytes || digest !== file.sha256) {
    await rm(temporary, { force: true });
    throw new Error(
      `${file.path} failed verification (${loaded} bytes, ${digest}).`,
    );
  }
  await rename(temporary, file.destination);
  return "downloaded";
}

async function verifyRuntimeAssets() {
  const runtimeManifestPath = path.join(projectRoot, "public/ort/manifest.json");
  let manifest;
  try {
    manifest = JSON.parse(await readFile(runtimeManifestPath, "utf8"));
  } catch {
    console.log(
      "Runtime assets are not built yet (run npm run build to verify them).",
    );
    return;
  }
  for (const file of manifest.files ?? []) {
    const target = path.join(projectRoot, "public", file.path.replace(/^\//, ""));
    const digest = await hashFile(target);
    if (digest !== file.sha256) {
      throw new Error(`${file.path} does not match public/ort/manifest.json.`);
    }
  }
  console.log(`Verified ${(manifest.files ?? []).length} runtime asset(s).`);
}

async function main() {
  const source = await readFile(manifestPath, "utf8");
  const { modelId, revision, entries } = parseManifest(source);
  console.log(`Model: ${modelId}@${revision}`);
  console.log(`Files: ${entries.length}; target: ${outputDir}`);

  let downloaded = 0;
  let reused = 0;
  for (const entry of entries) {
    const file = {
      ...entry,
      url: `https://huggingface.co/${modelId}/resolve/${revision}/${entry.path}`,
      destination: path.join(outputDir, entry.path),
    };
    if (await existingFileMatches(file)) {
      reused += 1;
      console.log(`Verified cached ${entry.path}`);
      continue;
    }
    console.log(`Downloading ${entry.path} (${entry.bytes} bytes)`);
    await download(file);
    downloaded += 1;
  }

  await verifyRuntimeAssets();
  console.log(`Done. ${downloaded} downloaded, ${reused} reused from cache.`);
}

main().catch((error) => {
  console.error(`\nVerification failed: ${error.message}`);
  process.exit(1);
});
