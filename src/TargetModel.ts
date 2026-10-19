import type { Puzzle } from "./data.ts";

export const targetSigns = ["+", "−", "×", "÷", "(", ")"];
export type TargetToken = { value: string; numberId?: number };
type Fraction = { n: number; d: number };
type Node = { value: Fraction; expression: string; firstStep?: string };
function fraction(n: number, d = 1): Fraction {
  if (!d) throw Error("Cannot share by zero.");
  const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
  const divisor = gcd(Math.abs(n), Math.abs(d)) || 1, sign = d < 0 ? -1 : 1;
  return { n: sign * n / divisor, d: sign * d / divisor };
}
function calculate(a: Fraction, sign: string, b: Fraction): Fraction {
  if (sign === "+") return fraction(a.n * b.d + b.n * a.d, a.d * b.d);
  if (sign === "−") return fraction(a.n * b.d - b.n * a.d, a.d * b.d);
  if (sign === "×") return fraction(a.n * b.n, a.d * b.d);
  if (sign === "÷") return fraction(a.n * b.d, a.d * b.n);
  throw Error("Choose a math sign.");
}
/** A bounded four-number solver. Fractions stay exact, including 8 ÷ (3 − 8 ÷ 3). */
export function solveTarget(numbers: number[], target = 24): { expression: string; hint: string } | null {
  if (numbers.length !== 4 || numbers.some(n => !Number.isInteger(n) || n < 1 || n > 99) || !Number.isInteger(target)) return null;
  const search = (nodes: Node[]): Node | null => {
    if (nodes.length === 1) return nodes[0].value.n === target * nodes[0].value.d ? nodes[0] : null;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const rest = nodes.filter((_, index) => index !== i && index !== j), a = nodes[i], b = nodes[j];
      for (const [left, sign, right] of [[a, "+", b], [a, "×", b], [a, "−", b], [b, "−", a], [a, "÷", b], [b, "÷", a]] as const) {
        if (sign === "÷" && right.value.n === 0) continue;
        const expression = `${left.expression} ${sign} ${right.expression}`;
        const found = search([...rest, {
          value: calculate(left.value, sign, right.value), expression: `(${expression})`,
          firstStep: left.firstStep ?? right.firstStep ?? expression,
        }]);
        if (found) return found;
      }
    }
    return null;
  };
  const answer = search(numbers.map(n => ({ value: fraction(n), expression: String(n) })));
  return answer ? { expression: answer.expression.slice(1, -1), hint: `Try ${answer.firstStep} first.` } : null;
}
export function evaluateTarget(tokens: TargetToken[], numbers: number[], target = 24): { ok: boolean; text: string } {
  const ids = tokens.filter(token => token.numberId !== undefined).map(token => token.numberId!);
  if (ids.length !== numbers.length || new Set(ids).size !== numbers.length || ids.some(id => id < 0 || id >= numbers.length || !Number.isInteger(id)))
    return { ok: false, text: "Use all four number tiles once." };
  if (tokens.some(token => token.numberId === undefined ? !targetSigns.includes(token.value) : token.value !== String(numbers[token.numberId])))
    return { ok: false, text: "Use the given number tiles and math signs." };
  try {
    let index = 0;
    const atom = (): Fraction => {
      const token = tokens[index++];
      if (token?.value === "(") {
        const value = expression();
        if (tokens[index++]?.value !== ")") throw Error("Match each ( with a ).");
        return value;
      }
      if (token?.numberId === undefined) throw Error("Put a sign between numbers. Match each ( with a ).");
      return fraction(numbers[token.numberId]);
    };
    const term = (): Fraction => {
      let value = atom();
      while (["×", "÷"].includes(tokens[index]?.value)) value = calculate(value, tokens[index++].value, atom());
      return value;
    };
    const expression = (): Fraction => {
      let value = term();
      while (["+", "−"].includes(tokens[index]?.value)) value = calculate(value, tokens[index++].value, term());
      return value;
    };
    const value = expression();
    if (index !== tokens.length) throw Error("Put a sign between numbers. Match each ( with a ).");
    const ok = value.n === target * value.d;
    return { ok, text: ok ? `${tokens.map(token => token.value).join(" ")} = ${target}. You made ${target}!` : `Your line makes ${Number((value.n / value.d).toFixed(3))}. Try to make ${target}.` };
  } catch (error) { return { ok: false, text: error instanceof Error ? error.message : "Try moving your tiles." }; }
}
export function generateTarget(seed: number, target = 24): { numbers: number[]; solution: string; hint: string } {
  let state = seed >>> 0;
  const pick = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return 1 + Math.floor(state / 2 ** 32 * 9); };
  for (let attempt = 0; attempt < 256; attempt++) {
    const numbers = Array.from({ length: 4 }, pick), answer = solveTarget(numbers, target);
    if (answer) return { numbers, solution: answer.expression, hint: answer.hint };
  }
  throw Error(`Could not generate a four-number puzzle for ${target}.`);
}
export function targetPuzzle(base: Puzzle, seed: number, target = 24): Puzzle {
  const round = generateTarget(seed, target);
  return { ...base, name: `Make ${target}`, task: `Drag the four numbers and signs into the line to make ${target}. Use every number once. You can use ( ) to do a part first.`,
    visual: [], hint: round.hint, explanation: `${round.solution} = ${target}.`,
    round: { dateKey: base.round?.dateKey ?? "", seed, targetNumbers: round.numbers, targetValue: target } };
}
