// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Tamper-Evident Audit Chain Engine
// Extends audit logging with SHA-256 hash block linking
// ─────────────────────────────────────────────────────────────

import { sha256 } from "../../security/jwt";
import { AuditRecord } from "../types";
import { readFromStorage, writeToStorage } from "../storage";

const AUDIT_CHAIN_KEY = "storeready_admin_audit_chain_v1";

export interface AuditBlock extends AuditRecord {
  previousHash: string;   // SHA-256 of previous block
  currentHash: string;    // SHA-256 of this block's canonical data
  blockIndex: number;
  durationMs?: number;
  oldValue?: string;
  newValue?: string;
  successFlag: boolean;
  failureReason?: string;
  browser?: string;
  device?: string;
}

export interface IAuditChainEngine {
  appendBlock(tenantId: string, record: Omit<AuditRecord, "id">, extras?: Partial<AuditBlock>): Promise<AuditBlock>;
  verifyChain(tenantId: string): Promise<{ valid: boolean; firstBrokenIndex?: number }>;
  getBlocks(tenantId: string): Promise<AuditBlock[]>;
}

export class AuditChainEngine implements IAuditChainEngine {
  private getBlocks_internal(): AuditBlock[] {
    return readFromStorage<AuditBlock[]>(AUDIT_CHAIN_KEY, []);
  }

  private save(blocks: AuditBlock[]): void {
    writeToStorage(AUDIT_CHAIN_KEY, blocks);
  }

  private computeHash(block: Omit<AuditBlock, "currentHash">): string {
    const canonical = JSON.stringify({
      blockIndex: block.blockIndex,
      previousHash: block.previousHash,
      tenantId: block.tenantId,
      userId: block.userId,
      module: block.module,
      action: block.action,
      timestamp: block.timestamp,
      severity: block.severity,
    });
    return sha256(canonical);
  }

  public async appendBlock(
    tenantId: string,
    record: Omit<AuditRecord, "id">,
    extras: Partial<AuditBlock> = {}
  ): Promise<AuditBlock> {
    const blocks = this.getBlocks_internal();
    const tenantBlocks = blocks.filter((b) => b.tenantId === tenantId);

    const blockIndex = tenantBlocks.length;
    const previousHash = blockIndex === 0
      ? "0000000000000000000000000000000000000000000000000000000000000000"
      : tenantBlocks[tenantBlocks.length - 1].currentHash;

    const id = `aud_${Date.now()}_${blockIndex}`;

    const partial: Omit<AuditBlock, "currentHash"> = {
      ...record,
      id,
      blockIndex,
      previousHash,
      successFlag: extras.successFlag !== false,
      failureReason: extras.failureReason,
      durationMs: extras.durationMs,
      oldValue: extras.oldValue,
      newValue: extras.newValue,
      browser: extras.browser,
      device: extras.device,
    };

    const currentHash = this.computeHash(partial);
    const block: AuditBlock = { ...partial, currentHash };

    blocks.push(block);
    this.save(blocks);

    return block;
  }

  public async verifyChain(tenantId: string): Promise<{ valid: boolean; firstBrokenIndex?: number }> {
    const blocks = this.getBlocks_internal().filter((b) => b.tenantId === tenantId);

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const { currentHash, ...rest } = block;
      const recomputed = this.computeHash(rest);

      if (recomputed !== currentHash) {
        return { valid: false, firstBrokenIndex: i };
      }

      if (i > 0 && block.previousHash !== blocks[i - 1].currentHash) {
        return { valid: false, firstBrokenIndex: i };
      }
    }

    return { valid: true };
  }

  public async getBlocks(tenantId: string): Promise<AuditBlock[]> {
    return this.getBlocks_internal().filter((b) => b.tenantId === tenantId);
  }
}

export const defaultAuditChain = new AuditChainEngine();
