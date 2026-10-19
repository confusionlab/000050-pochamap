# Puzzle variation catalog

The testing lab catalog contains 17 puzzle types in five groups. The daily journey now implements date-seeded generators for seven of these families: number machines, patterns, picture numbers, Sudoku, block stacks, mazes, and keys-and-doors mazes. Make a number (including Make 24) also generates solvable rounds in the lab, with draggable number and sign tiles; its reusable generator accepts other targets. Other lab entries retain their demos.

## Main groups

| Group | Puzzle | How to make different rounds |
| --- | --- | --- |
| Number fun | Picture numbers | Pick hidden character values, build consistent equations, and check that the requested value is uniquely determined. |
| Number fun | Number machine | Pick a simple arithmetic rule, generate example inputs and an unseen input, and calculate the answer. |
| Number fun | Make a number | Implemented: seed-generated four-number sets, exact-fraction solver and answer checker, matching hint and solution, and a New puzzle control. Lab rounds vary the target among 12, 18, 20, 24, 30, and 36; the reusable generator accepts other targets. |
| Number fun | Pick the signs | Generate a bracketed equation from operations, hide the signs, and enumerate the possible answers. |
| Number fun | Pattern detective | Generate sequences from a small set of clear rules: increasing steps, repeating steps, or alternating patterns. |
| Number fun | Water puzzle | Pick capacities and a target; search the fill, empty, and pour states for a solution and a suitable number of moves. |
| Number fun | Which one is different? | Generate values following a clear arithmetic rule and replace one with a value outside that rule. |
| Clue hunt | Heaviest wins | Shuffle a weight order and generate comparisons that uniquely establish the heaviest friend. |
| Number squares | Number squares | Generate a valid small Sudoku, remove clues, and retain boards with exactly one solution. |
| Number squares | Add-up squares | Generate a valid row/column number board and connected clue groups; keep boards with a unique solution. |
| Find a path | Maze runner; Keys & doors | Generate corridor mazes. Place keys before their doors, verify reachability, and measure path length and branching. |
| Find a path | Draw every line | Generate connected graphs with an Euler trail and an unambiguous drawing. |
| Find a path | Island hop | Construct a route through every island, add extra bridges, then verify an allowed start-to-finish route. |
| Picture play | Move one stick | Enumerate seven-segment equations and single-stick moves; keep incorrect starting equations with valid corrections. |
| Picture play | Count the blocks | Generate solid, supported height maps and count every cube, including hidden cubes. |
| Picture play | Lights out | Scramble the all-off board with legal taps and check its shortest solution. |

AI can supply themes, words, characters, and clue wording. Mathematical answers, solvability, and difficulty should come from the corresponding deterministic model or solver. New generated data must replace the hard-coded boards, prompts, hints, and answer checks together.

## Saved for later

| Puzzle | Why it is out of the main catalog |
| --- | --- |
| Triangle puzzle | Rotating or shuffling the same six pieces preserves the same rectangle solution. New targets need a verified tiling generator. |
| Fit the pieces | The current seven-piece square is one target. A catalog of other valid silhouettes needs additional layout and fit validation. |
| River crossing | The current three-passenger conflict story always has the same solution. Changing names is cosmetic; different constraints require new puzzle design. |
| Last pick | After learning the leave-a-multiple-of-three strategy, changing the starting count alone gives little new challenge. |
| Open the door | The current code uses three fixed clues. It can return when it composes fresh, independently generated clue puzzles. |

Saved puzzles remain accessible in the collapsed “Saved for later” section of the testing lab at `/?view=lab`. In that lab, Next puzzle stays within the current group, including the saved group. The main page opens calendar days instead.
