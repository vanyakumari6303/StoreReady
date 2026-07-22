import { Promotion } from "../types";
import { PROMOTION_PRESETS as INITIAL_PRESETS } from "./constants";

class PresetRegistry {
  private presetsMap = new Map<string, Partial<Promotion>>();

  constructor() {
    INITIAL_PRESETS.forEach((preset) => {
      if (preset.name) {
        this.register(preset.name, preset);
      }
    });
  }

  public register(name: string, preset: Partial<Promotion>): void {
    this.presetsMap.set(name, preset);
  }

  public get(name: string): Partial<Promotion> | undefined {
    return this.presetsMap.get(name);
  }

  public getAll(): Partial<Promotion>[] {
    return Array.from(this.presetsMap.values());
  }

  public clear(): void {
    this.presetsMap.clear();
  }
}

export const presetRegistry = new PresetRegistry();
export { PresetRegistry };
