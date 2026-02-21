declare module "@3d-dice/dice-box" {
  interface DiceBoxConfig {
    selector: string;
    assetPath: string;
    scale?: number;
    gravity?: number;
    theme?: string;
  }

  interface DiceRollResult {
    [key: string]: number[];
  }

  class DiceBox {
    constructor(config: DiceBoxConfig);
    init(): Promise<void>;
    roll(notation: string): Promise<DiceRollResult>;
    clear(): void;
    destroy(): void;
  }

  export default DiceBox;
}
