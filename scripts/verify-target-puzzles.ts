import assert from "node:assert/strict";
import { evaluateTarget, generateTarget, solveTarget, type TargetToken } from "../src/TargetModel.ts";
function tokensFor(expression: string, numbers: number[]): TargetToken[] {
  const used = new Set<number>();
  return expression.match(/\d+|[+−×÷()]/g)!.map(value => {
    if (!/^\d+$/.test(value)) return { value };
    const numberId = numbers.findIndex((n, i) => n === Number(value) && !used.has(i));
    assert(numberId >= 0, "Solution used a number that was not given"); used.add(numberId);
    return { value, numberId };
  });
}
const unique = new Set<string>();
for (let seed = 0; seed < 1000; seed++) {
  const round = generateTarget(seed);
  assert.deepEqual(generateTarget(seed), round, "Seed should replay the same round");
  assert(round.numbers.every(n => n >= 1 && n <= 9));
  unique.add(round.numbers.slice().sort().join());
  // Independently evaluate the generated, trusted arithmetic expression using JS precedence.
  const arithmetic = round.solution.replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/");
  assert(/^[\d\s()+*/.-]+$/.test(arithmetic));
  const value = new Function(`return (${arithmetic})`)();
  assert(Math.abs(value - 24) < 1e-8, `Seed ${seed} has no valid solution`);
  assert(evaluateTarget(tokensFor(round.solution, round.numbers), round.numbers).ok);
  assert(round.hint.startsWith("Try "));
}
assert(unique.size > 250, `Only ${unique.size} different sets`);
for (const target of [10, 12, 18, 20, 30, 36]) for (let seed = 1; seed <= 30; seed++) {
  const round = generateTarget(seed, target);
  assert(evaluateTarget(tokensFor(round.solution, round.numbers), round.numbers, target).ok);
}
const fractionCase = [3, 3, 8, 8];
assert(evaluateTarget(tokensFor("8 ÷ (3 − 8 ÷ 3)", fractionCase), fractionCase).ok);
assert(solveTarget(fractionCase));
assert.equal(solveTarget([1, 1, 1, 1]), null);
assert(!evaluateTarget(tokensFor("2 + 3 + 4 + 6", [2, 3, 4, 6]), [2, 3, 4, 6]).ok);
assert(!evaluateTarget(tokensFor("2 ÷ (3 − 3) + 4", [2, 3, 3, 4]), [2, 3, 3, 4]).ok);
const valid = tokensFor("6 × 4 × (3 − 2)", [2, 3, 4, 6]);
assert(evaluateTarget(valid, [2, 3, 4, 6]).ok);
assert(!evaluateTarget(valid.slice(1), [2, 3, 4, 6]).ok);
assert(!evaluateTarget([...valid, { value: ")" }], [2, 3, 4, 6]).ok);
assert(!evaluateTarget(valid.map(t => t.numberId === 3 ? { ...t, numberId: 2 } : t), [2, 3, 4, 6]).ok);
assert(!evaluateTarget(valid.map(t => t.numberId === 3 ? { ...t, value: "24" } : t), [2, 3, 4, 6]).ok);
console.log(`Passed 1,000 solvable Make 24 rounds (${unique.size} distinct sets), 180 rounds with other targets, exact fractional answers, and invalid/missing/reused tile checks.`);
