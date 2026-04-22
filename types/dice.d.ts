interface DiceNotation {
  result: number[];
  constant: number;
  resultTotal: number;
  resultString: string;
  set: string[];
}

interface DiceBoxInstance {
  setDice(notation: string): void;
  start_throw(
    beforeRoll: (notation: DiceNotation) => number[] | null,
    afterRoll: (notation: DiceNotation) => void
  ): void;
  bind_swipe(
    container: HTMLElement,
    beforeRoll: (notation: DiceNotation) => number[] | null,
    afterRoll: (notation: DiceNotation) => void
  ): void;
  clear(): void;
  reinit(container: HTMLElement): void;
}

interface DiceGlobal {
  dice_box: new (container: HTMLElement) => DiceBoxInstance;
}

interface Window {
  DICE?: DiceGlobal;
  THREE?: unknown;
  CANNON?: unknown;
  $t?: unknown;
}

declare module "@3d-dice/dice-box";
