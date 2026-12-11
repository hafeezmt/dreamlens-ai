/**
 * Message protocol between the main thread and the inference worker.
 * Keeping this in a module without browser-only imports lets both sides share
 * the types and keeps the worker bundle small.
 */

export interface WorkerInitMessage {
  type: "init";
  cacheName: string;
  modelId: string;
  wasmBaseUrl: string;
}

export interface WorkerAnalyzeMessage {
  type: "analyze";
  requestId: number;
  /** Transferred to the worker, so the main thread keeps no copy. */
  bytes: ArrayBuffer;
  mimeType: string;
  maxNewTokens?: number;
}

export interface WorkerDisposeMessage {
  type: "dispose";
}

export type WorkerRequest =
  | WorkerInitMessage
  | WorkerAnalyzeMessage
  | WorkerDisposeMessage;

export interface WorkerModelProgress {
  file: string;
  progress: number;
  loaded: number;
  total: number;
}

export type WorkerResponse =
  | { type: "loading" }
  | ({ type: "progress" } & WorkerModelProgress)
  | { type: "ready" }
  | { type: "result"; requestId: number; text: string; durationMs: number }
  | {
      type: "error";
      requestId?: number;
      message: string;
      code?: "local_model_error" | "local_unavailable";
    }
  | { type: "disposed" };
