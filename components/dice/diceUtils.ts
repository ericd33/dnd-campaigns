export interface CritRoll {
  diceType: string;
  count: number;
  results: number[];
}

export function isNatural20(roll: CritRoll): boolean {
  return roll.diceType === "d20" && roll.count === 1 && roll.results[0] === 20;
}

export function isNatural1(roll: CritRoll): boolean {
  return roll.diceType === "d20" && roll.count === 1 && roll.results[0] === 1;
}
