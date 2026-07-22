// ─────────────────────────────────────────────────────────────
// StoreReady Security — JWT Manager Abstraction and Simulation
// Encodes and verifies tokens using Base64Url and deterministic signatures
// ─────────────────────────────────────────────────────────────

import { Result, failureResult, successResult, ERROR_CODES } from "../core/result";

export interface AccessTokenPayload {
  sub: string; // userId
  tenantId: string;
  sessionId: string;
  issuedAt: number;
  expiresAt: number;
  tokenVersion: number;
  deviceId: string;
  fingerprint: string;
}

export interface IAuthJwtManager {
  generateToken(payload: AccessTokenPayload, secret: string): Promise<string>;
  verifyToken(token: string, secret: string): Promise<Result<AccessTokenPayload>>;
}

// ───── Base64Url Utilities ─────
function base64UrlEncode(str: string): string {
  const base64 = typeof window !== "undefined"
    ? btoa(unescape(encodeURIComponent(str)))
    : Buffer.from(str, "utf-8").toString("base64");
  return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return typeof window !== "undefined"
    ? decodeURIComponent(escape(atob(base64)))
    : Buffer.from(base64, "base64").toString("utf-8");
}

// ───── Pure JS SHA-256 implementation ─────
export function sha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = "length";
  let i, j;
  let result = "";
  const words: number[] = [];
  const asciiLength = ascii[lengthProperty];
  const hash = [] as number[];
  const k = [] as number[];
  const primeCounter = 0;

  const isPrime = (n: number) => {
    for (let factor = 2; factor * factor <= n; factor++) {
      if (n % factor === 0) return false;
    }
    return true;
  };

  let candidate = 2;
  while (hash[lengthProperty] < 64) {
    if (isPrime(candidate)) {
      if (hash[lengthProperty] < 8) {
        hash.push((mathPow(candidate, 0.5) * maxWord) | 0);
      }
      k.push((mathPow(candidate, 1 / 3) * maxWord) | 0);
    }
    candidate++;
  }

  ascii += "\x80";
  while (ascii[lengthProperty] % 64 - 56) ascii += "\x00";

  for (i = 0; i < ascii[lengthProperty]; i++) {
    j = ascii.charCodeAt(i);
    if (j >> 8) return ""; // only support ASCII
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words[lengthProperty]] = (asciiLength * 8 / maxWord) | 0;
  words[words[lengthProperty]] = asciiLength * 8;

  for (j = 0; j < words[lengthProperty]; j += 16) {
    const w = words.slice(j, j + 16);
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w16 = w[i - 16], w15 = w[i - 15], w7 = w[i - 7], w2 = w[i - 2];
      const s0 = i < 16 ? w[i] : (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
        w16 + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10)) + w7;
      w[i] = s0 | 0;

      const a = hash[0], b = hash[1], c = hash[2], d = hash[3];
      const e = hash[4], f = hash[5], g = hash[6], h = hash[7];

      const temp1 = h + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & f) ^ (~e & g)) + k[i] + w[i];
      const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & b) ^ (a & c) ^ (b & c));

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (d + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const byte = (hash[i] >> (j * 8)) & 0xff;
      result += (byte < 16 ? "0" : "") + byte.toString(16);
    }
  }
  return result;
}

export class AuthJwtManager implements IAuthJwtManager {
  public async generateToken(payload: AccessTokenPayload, secret: string): Promise<string> {
    const header = { alg: "HS256", typ: "JWT" };
    const encodedHeader = base64UrlEncode(JSON.stringify(header));
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const signatureInput = `${encodedHeader}.${encodedPayload}`;
    const signature = sha256(secret + signatureInput);
    const encodedSignature = base64UrlEncode(signature);

    return `${encodedHeader}.${encodedPayload}.${encodedSignature}`;
  }

  public async verifyToken(token: string, secret: string): Promise<Result<AccessTokenPayload>> {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return failureResult(ERROR_CODES.AUTH_INVALID_TOKEN, "Malformed JWT structure.");
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const signatureInput = `${encodedHeader}.${encodedPayload}`;
    const calculatedSignature = sha256(secret + signatureInput);
    const expectedSignature = base64UrlEncode(calculatedSignature);

    if (encodedSignature !== expectedSignature) {
      return failureResult(ERROR_CODES.AUTH_INVALID_SIGNATURE, "Signature verification failed.");
    }

    let payload: AccessTokenPayload;
    try {
      payload = JSON.parse(base64UrlDecode(encodedPayload));
    } catch {
      return failureResult(ERROR_CODES.AUTH_INVALID_TOKEN, "Unable to parse token payload JSON.");
    }

    // Verify properties
    if (payload.expiresAt < Date.now()) {
      return failureResult(ERROR_CODES.AUTH_EXPIRED_TOKEN, "Token has expired.");
    }

    if (payload.tokenVersion !== 1) {
      return failureResult(ERROR_CODES.AUTH_VERSION_MISMATCH, "Unsupported JWT token version.");
    }

    return successResult(payload);
  }
}

export const defaultJwtManager = new AuthJwtManager();
