// ─────────────────────────────────────────────────────────────
// StoreReady Security — Refresh Token Rotation (RTR) Engine
// Issues, rotates, and revokes refresh tokens to prevent reuse
// ─────────────────────────────────────────────────────────────

import { Result, successResult, failureResult, ERROR_CODES } from "../core/result";
import { readFromStorage, writeToStorage } from "../admin/storage";
import { generateId } from "../admin/engine/helpers";

const REFRESH_STORAGE_KEY = "storeready_security_refresh_tokens_v1";

export interface RefreshToken {
  id: string; // tokenId
  userId: string;
  issuedAt: number;
  expiresAt: number;
  revoked: boolean;
  rotatedFrom?: string; // ID of the token rotated to produce this one
}

export interface IRefreshTokenRotation {
  issueRefreshToken(userId: string, rotatedFrom?: string): Promise<string>;
  rotateRefreshToken(tokenStr: string): Promise<Result<{ accessToken: string; refreshToken: string }>>;
  invalidateUserTokens(userId: string): Promise<void>;
  getToken(tokenId: string): Promise<RefreshToken | null>;
}

export class RefreshTokenRotation implements IRefreshTokenRotation {
  // Uses localStorage backing via administrative storage driver
  private getTokens(): RefreshToken[] {
    return readFromStorage<RefreshToken[]>(REFRESH_STORAGE_KEY, []);
  }

  private saveTokens(tokens: RefreshToken[]): void {
    writeToStorage(REFRESH_STORAGE_KEY, tokens);
  }

  public async issueRefreshToken(userId: string, rotatedFrom?: string): Promise<string> {
    const tokenId = `rt_${generateId("token")}`;
    const tokens = this.getTokens();

    const newToken: RefreshToken = {
      id: tokenId,
      userId,
      issuedAt: Date.now(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
      revoked: false,
      rotatedFrom,
    };

    tokens.push(newToken);
    this.saveTokens(tokens);

    return tokenId;
  }

  public async rotateRefreshToken(tokenStr: string): Promise<Result<{ accessToken: string; refreshToken: string }>> {
    const tokens = this.getTokens();
    const tokenIdx = tokens.findIndex((t) => t.id === tokenStr);

    if (tokenIdx === -1) {
      return failureResult(ERROR_CODES.AUTH_INVALID_TOKEN, "Refresh token not found.");
    }

    const token = tokens[tokenIdx];

    // Reuse detection: If the refresh token is already revoked, revoke the ENTIRE chain!
    if (token.revoked) {
      // Evict all active tokens for this user as a safety precaution
      const updated = tokens.map((t) => {
        if (t.userId === token.userId) {
          return { ...t, revoked: true };
        }
        return t;
      });
      this.saveTokens(updated);
      return failureResult(ERROR_CODES.AUTH_INVALID_TOKEN, "Breach detected: Refresh token has already been rotated or revoked. All sessions revoked.");
    }

    if (Date.now() > token.expiresAt) {
      return failureResult(ERROR_CODES.AUTH_EXPIRED_TOKEN, "Refresh token has expired.");
    }

    // Revoke the old token
    token.revoked = true;
    tokens[tokenIdx] = token;

    // Issue new pair
    const newRefreshTokenStr = await this.issueRefreshToken(token.userId, token.id);
    this.saveTokens(tokens);

    // Mock access token generation (simulated JWT signed token)
    const mockAccessToken = `at_${generateId("at")}.${base64UrlEncode(JSON.stringify({ userId: token.userId, version: 1 }))}`;

    return successResult({
      accessToken: mockAccessToken,
      refreshToken: newRefreshTokenStr,
    });
  }

  public async invalidateUserTokens(userId: string): Promise<void> {
    const tokens = this.getTokens();
    const updated = tokens.map((t) => {
      if (t.userId === userId) {
        return { ...t, revoked: true };
      }
      return t;
    });
    this.saveTokens(updated);
  }

  public async getToken(tokenId: string): Promise<RefreshToken | null> {
    const tokens = this.getTokens();
    return tokens.find((t) => t.id === tokenId) || null;
  }
}

function base64UrlEncode(str: string): string {
  const base64 = typeof window !== "undefined"
    ? btoa(unescape(encodeURIComponent(str)))
    : Buffer.from(str, "utf-8").toString("base64");
  return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

export const defaultRefreshTokenRotation = new RefreshTokenRotation();
