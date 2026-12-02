/**
 * Per-slug behaviour overrides for the LeetCode lab extraction.
 *
 * LeetCode problems are function-style, but ATOM CODE judges stdin/stdout
 * programs. Most questions map cleanly ("print the JSON result"), but a few
 * families need special treatment:
 *
 * 1. Void / in-place problems (`-> None`, mutating an argument) — there is
 *    no return value, so the driver prints the mutated argument instead.
 * 2. Count + mutation problems (remove-duplicates / remove-element) — the
 *    driver prints `[k, first k elements]` so both the return value AND the
 *    in-place mutation are graded.
 * 3. Any-order results (3Sum, permutations, subsets, …) — combinatorial
 *    answers may come out in any valid order; the driver canonicalizes the
 *    result with a recursive sort so string comparison stays fair, and the
 *    description tells students to print results sorted the same way.
 */

export interface SlugOverride {
  /** Python snippet that computes `_out` from `_result` / `_args`. */
  outPy?: string;
  /** Human-readable output-format sentence for the question description. */
  outDesc?: string;
  /** Recursively sort list results before printing (any-order problems). */
  canonical?: boolean;
  /** Compare stored results order-insensitively during verification
   *  (count+mutate problems keep the retained elements in any order). */
  ignoreOrder?: boolean;
}

const VOID_FIRST_ARG = "_out = _args[0]";
const COUNT_MUTATE = "_out = [_result, _args[0][:_result]]";

export const SLUG_OVERRIDES: Record<string, SlugOverride> = {
  // ── void / in-place problems: print the mutated argument ──────────────
  "merge-sorted-array": {
    outPy: VOID_FIRST_ARG,
    outDesc: "the final merged nums1 array as a JSON array (the function sorts nums1 in place)",
  },
  "rotate-image": {
    outPy: VOID_FIRST_ARG,
    outDesc: "the rotated matrix as a JSON array of arrays (the function rotates in place)",
  },
  "sort-colors": {
    outPy: VOID_FIRST_ARG,
    outDesc: "the sorted nums array as a JSON array (the function sorts in place)",
  },
  "set-matrix-zeroes": {
    outPy: VOID_FIRST_ARG,
    outDesc: "the modified matrix as a JSON array of arrays (zeroing happens in place)",
  },
  "next-permutation": {
    outPy: VOID_FIRST_ARG,
    outDesc: "the next permutation as a JSON array (the function mutates nums in place)",
  },
  "sudoku-solver": {
    outPy: VOID_FIRST_ARG,
    outDesc:
      'the solved board as a JSON array of arrays (the function fills the board in place; cells stay strings, empty cells are ".")',
  },
  "recover-binary-search-tree": {
    outPy: "_out = _serialize_tree(_args[0])",
    outDesc:
      "the recovered tree as a level-order JSON array (the function swaps the two wrong nodes in place)",
  },
  "flatten-binary-tree-to-linked-list": {
    outPy: "_out = _serialize_tree(_args[0])",
    outDesc:
      "the flattened tree as a level-order JSON array (the linked list runs through the right pointers; every left child is null)",
  },
  "move-zeroes": {
    outPy: VOID_FIRST_ARG,
    outDesc:
      "the final nums array as a JSON array (non-zeros keep their relative order, zeros move to the end in place)",
  },
  "rotate-array": {
    outPy: VOID_FIRST_ARG,
    outDesc:
      "the final nums array as a JSON array (rotated to the right by k steps in place)",
  },

  // ── count + in-place mutation: print [k, first k elements] ────────────
  // LeetCode accepts the retained elements in any order — verification
  // compares the mutated array as a multiset.
  "remove-duplicates-from-sorted-array": {
    outPy: COUNT_MUTATE,
    outDesc:
      "a JSON array [k, first k unique values] — k is the return value, followed by the first k slots of the mutated nums",
    ignoreOrder: true,
  },
  "remove-duplicates-from-sorted-array-ii": {
    outPy: COUNT_MUTATE,
    outDesc:
      "a JSON array [k, first k values] — k is the return value (each value appears at most twice), followed by the first k slots of the mutated nums",
    ignoreOrder: true,
  },
  "remove-element": {
    outPy: COUNT_MUTATE,
    outDesc:
      "a JSON array [k, first k values] — k is the return value, followed by the first k slots of the mutated nums (the remaining slots do not matter)",
    ignoreOrder: true,
  },

  // ── any-order results: canonicalize with a recursive sort ─────────────
  "3sum": { canonical: true },
  "4sum": { canonical: true },
  "group-anagrams": { canonical: true },
  permutations: { canonical: true },
  "permutations-ii": { canonical: true },
  subsets: { canonical: true },
  "subsets-ii": { canonical: true },
  "combination-sum": { canonical: true },
  "combination-sum-ii": { canonical: true },
  "letter-combinations-of-a-phone-number": { canonical: true },
  "generate-parentheses": { canonical: true },
  "restore-ip-addresses": { canonical: true },
  "substring-with-concatenation-of-all-words": { canonical: true },
  "n-queens": { canonical: true },
  "unique-binary-search-trees-ii": { canonical: true },
  "word-search-ii": { canonical: true },
};

/**
 * Extra sentence appended to canonical problems' Output Format section so
 * students know results must be sorted (their own programs must match).
 */
export const CANONICAL_NOTE =
  "If multiple valid answers exist, print them in ascending sorted order (same ordering as the samples) — sorting is applied recursively to every level of the answer.";
