// ─────────────────────────────────────────────────────────────
// StoreReady Core — Platform Abstractions Barrel Exports
// ─────────────────────────────────────────────────────────────

export * from "./result/result";
export * from "./result/error-codes";
export * from "./result/exceptions";

export * from "./validation/validator";
export * from "./validation/rules";
export * from "./validation/validation-engine";

export * from "./storage/storage-provider";
export * from "./storage/storage-keys";

export * from "./di/container";
export * from "./di/service-registry";
export * from "./di/inject";

export * from "./logging/logger";
export * from "./ids/id-generator";
export * from "./time/clock";
export * from "./pagination/pagination";

export * from "./repository/base-repository";
export * from "./engine/base-engine";

export * from "./config/config-provider";
export * from "./config/config-registry";
export * from "./config/defaults";

export * from "./benchmark/benchmark-runner";
export * from "./context";
