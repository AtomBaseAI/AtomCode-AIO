/**
 * LeetCode lab-extraction toolkit — shared helpers for extract.mts.
 *
 * Everything the pipeline needs outside the DB:
 *   - CSV parsing (RFC4180-ish, quoted commas handled)
 *   - LeetCode GraphQL client (disk cache + retry + pacing)
 *   - HTML → plain-text description conversion (app renders text, not HTML)
 *   - Example I/O extraction from the HTML (expected outputs for verification)
 *   - python3 code-snippet signature parsing (bracket-aware)
 *   - Judge-driver generator (stdin = one JSON value per argument line,
 *     stdout = compact JSON of the result — LeetCode-style null literals)
 *   - Semantic JSON comparison (numeric tolerance, optional order-insensitive)
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/* ════════════════════════════════════════════════════════════════════
 * CSV
 * ════════════════════════════════════════════════════════════════════ */

export interface LabCsvRow {
  difficulty: string;
  title: string;
  frequency: string;
  acceptanceRateRaw: string;
  url: string;
  slug: string;
  topics: string[];
}

/** Minimal RFC4180 parser — quoted fields, embedded commas, CRLF safe. */
export function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  // BOM
  if (content.charCodeAt(0) === 0xfeff) content = content.slice(1);

  while (i < content.length) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ",") {
      row.push(field);
      field = "";
      i += 1;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && content[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  row.push(field);
  if (row.length > 1 || row[0] !== "") rows.push(row);
  return rows;
}

export function parseLabCsv(content: string): LabCsvRow[] {
  const rows = parseCsv(content);
  if (rows.length === 0) throw new Error("CSV is empty");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.findIndex((h) => h.startsWith(name));
  const iDiff = idx("difficulty");
  const iTitle = idx("title");
  const iFreq = idx("frequency");
  const iAcc = idx("acceptance");
  const iLink = idx("link");
  const iTopics = idx("topics");
  if (iTitle < 0 || iLink < 0) {
    throw new Error(
      `CSV header missing required columns (need at least Title + Link): ${header.join(", ")}`
    );
  }

  const seen = new Set<string>();
  const out: LabCsvRow[] = [];
  for (const row of rows.slice(1)) {
    const title = (row[iTitle] ?? "").trim();
    const url = (row[iLink] ?? "").trim();
    if (!title || !url) continue;
    const slug = slugFromUrl(url);
    if (!slug) {
      console.warn(`  [csv] skip — cannot derive slug from "${url}"`);
      continue;
    }
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push({
      difficulty: ((row[iDiff] ?? "").trim() || "").toLowerCase(),
      title,
      frequency: (row[iFreq] ?? "").trim(),
      acceptanceRateRaw: (row[iAcc] ?? "").trim(),
      url,
      slug,
      topics: (row[iTopics] ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }
  return out;
}

export function slugFromUrl(url: string): string | null {
  const m = url.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
  if (m) return m[1].toLowerCase();
  // Fall back to the last non-empty path segment.
  const parts = url
    .replace(/^https?:\/\/[^/]+/i, "")
    .split("/")
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1].toLowerCase() : null;
}

/* ════════════════════════════════════════════════════════════════════
 * LeetCode GraphQL client
 * ════════════════════════════════════════════════════════════════════ */

export interface LeetCodeSnippet {
  lang: string;
  langSlug: string;
  code: string;
}

export interface LeetCodeQuestion {
  questionId: string;
  title: string;
  content: string | null;
  difficulty: string;
  exampleTestcases: string | null;
  codeSnippets: LeetCodeSnippet[] | null;
  topicTags: { name: string }[] | null;
  hints: string[] | null;
  isPaidOnly: boolean;
}

const QUESTION_QUERY = `
query extractQuestion($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionId
    title
    content
    difficulty
    exampleTestcases
    codeSnippets { lang langSlug code }
    topicTags { name }
    hints
    isPaidOnly
  }
}`;

export interface FetchStats {
  fetched: number;
  cached: number;
  failed: string[];
}

/** Fetch all questions with a disk cache, bounded concurrency and retries. */
export async function fetchLeetCodeQuestions(
  slugs: string[],
  cacheDir: string,
  opts?: { concurrency?: number; fresh?: boolean }
): Promise<Map<string, LeetCodeQuestion>> {
  await mkdir(cacheDir, { recursive: true });
  const results = new Map<string, LeetCodeQuestion>();
  const stats: FetchStats = { fetched: 0, cached: 0, failed: [] };
  const queue = [...slugs];
  const concurrency = Math.min(Math.max(opts?.concurrency ?? 3, 1), 6);

  async function worker() {
    while (queue.length > 0) {
      const slug = queue.shift()!;
      const cachePath = path.join(cacheDir, `${slug}.json`);
      if (!opts?.fresh) {
        try {
          const raw = await readFile(cachePath, "utf8");
          const parsed = JSON.parse(raw) as LeetCodeQuestion;
          if (parsed && parsed.title) {
            results.set(slug, parsed);
            stats.cached += 1;
            continue;
          }
        } catch {
          /* cache miss → fetch */
        }
      }
      const q = await fetchOne(slug);
      if (q) {
        await writeFile(cachePath, JSON.stringify(q, null, 2), "utf8");
        results.set(slug, q);
        stats.fetched += 1;
        // gentle pacing to stay friendly to the public endpoint
        await sleep(120 + Math.floor(Math.random() * 120));
      } else {
        stats.failed.push(slug);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(
    `[leetcode] fetched=${stats.fetched} cached=${stats.cached} failed=${stats.failed.length}` +
      (stats.failed.length ? ` → ${stats.failed.join(", ")}` : "")
  );
  return results;
}

async function fetchOne(slug: string, attempts = 4): Promise<LeetCodeQuestion | null> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          Referer: "https://leetcode.com",
        },
        body: JSON.stringify({
          query: QUESTION_QUERY,
          variables: { titleSlug: slug },
          operationName: "extractQuestion",
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { data?: { question?: LeetCodeQuestion | null } };
      const q = body?.data?.question ?? null;
      if (!q || !q.title) throw new Error("question not found");
      return q;
    } catch (err) {
      if (attempt === attempts) {
        console.warn(`  [leetcode] "${slug}" failed after ${attempts} attempts: ${message(err)}`);
        return null;
      }
      await sleep(600 * attempt + Math.floor(Math.random() * 400));
    }
  }
  return null;
}

/* ════════════════════════════════════════════════════════════════════
 * HTML → plain text + example I/O extraction
 * ════════════════════════════════════════════════════════════════════ */

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&times;": "x",
  "&minus;": "-",
  "&le;": "<=",
  "&ge;": ">=",
  "&larr;": "<-",
  "&rarr;": "->",
  "&hellip;": "...",
  "&mdash;": "-",
  "&ndash;": "-",
};

function decodeEntities(text: string): string {
  let out = text;
  for (const [ent, ch] of Object.entries(ENTITIES)) {
    out = out.split(ent).join(ch);
  }
  out = out.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
    String.fromCodePoint(parseInt(hex, 16))
  );
  out = out.replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
  return out;
}

/** Normalize a code span: strip tags, decode, trim trailing blank lines. */
function cleanCode(raw: string): string {
  return decodeEntities(raw.replace(/<[^>]+>/g, ""))
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Convert LeetCode question HTML into clean plain text (app renders text). */
export function htmlToText(content: string): string {
  // Inline <code> spans must flow with the surrounding sentence — protect
  // their raw content before segmentation (only <pre> stays a block).
  const protectedContent = content.replace(
    /<code[^>]*>([\s\S]*?)<\/code>/gi,
    (_m, inner) => `\u0001${inner}\u0002`
  );
  const segments = segmentContent(protectedContent);
  let out = "";
  for (const seg of segments) {
    if (seg.kind === "code") {
      // Block-level <pre> — keep its layout as its own paragraph.
      out += seg.text + "\n\n";
    } else {
      let t = seg.text;
      // paragraph boundaries become newlines
      t = t.replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n");
      t = t.replace(/<br\s*\/?>/gi, "\n");
      t = t.replace(/<li[^>]*>/gi, "\n- ");
      t = t.replace(/<sup>([^<]*)<\/sup>/gi, "^$1");
      t = t.replace(/<sub>([^<]*)<\/sub>/gi, "_$1");
      t = t.replace(/<[^>]+>/g, "");
      t = decodeEntities(t);
      // collapse whitespace but keep meaningful newlines
      t = t
        .split("\n")
        .map((l) => l.replace(/[ \t]+/g, " ").trim())
        .join("\n")
        .replace(/\n{3,}/g, "\n\n");
      out += t;
      out += "\n";
    }
  }
  // Restore protected inline code spans as plain flowing text.
  out = out.replace(/\u0001([\s\S]*?)\u0002/g, (_m, inner) =>
    decodeEntities(inner.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim()
  );
  return out
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .trim();
}

function segmentContent(content: string) {
  const segments: Array<{ kind: "text" | "code"; text: string }> = [];
  const re = /<(pre|code)([^>]*)>([\s\S]*?)<\/\1>/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    if (m.index > last) {
      segments.push({ kind: "text", text: content.slice(last, m.index) });
    }
    segments.push({ kind: "code", text: cleanCode(m[3]) });
    last = m.index + m[0].length;
  }
  if (last < content.length) {
    segments.push({ kind: "text", text: content.slice(last) });
  }
  return segments;
}

export interface LeetCodeExample {
  input: string;
  output: string;
  explanation: string;
}

/** Matches both legacy (<strong>) and current (<strong class="example">) markup. */
const STRONG_OPEN = "(?:<strong[^>]*>)?";

const HEADING_RE = new RegExp(
  `<p[^>]*>\\s*${STRONG_OPEN}\\s*(Example\\s*\\d+|Constraints|Follow-up)\\s*:?\\s*(?:<\\/strong>)?\\s*<\\/p>`,
  "gi"
);

const SECTION_LABEL_RE = new RegExp(
  `<p[^>]*>\\s*${STRONG_OPEN}\\s*(Constraints|Follow-up)\\s*:?\\s*(?:<\\/strong>)?\\s*<\\/p>`,
  "i"
);

/**
 * Extract Example blocks (input/output/explanation) from the question HTML.
 * Handles both `<code>`-style and `<pre>`-style bodies.
 */
export function extractExamples(content: string): LeetCodeExample[] {
  const examples: LeetCodeExample[] = [];
  const marks: { index: number; end: number }[] = [];

  HEADING_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  const headings: { index: number; label: string }[] = [];
  while ((m = HEADING_RE.exec(content)) !== null) {
    headings.push({ index: m.index, label: m[1].toLowerCase() });
  }

  for (let i = 0; i < headings.length; i++) {
    if (!/^example/.test(headings[i].label)) continue;
    const start = headings[i].index;
    // End at the next heading of any kind, or at the section label search
    // horizon (constraints/follow-up), or the end of the document.
    let end = content.length;
    if (i + 1 < headings.length) end = headings[i + 1].index;
    const section = SECTION_LABEL_RE.exec(content.slice(start));
    if (section && start + (section.index ?? 0) < end) {
      end = start + section.index;
    }
    marks.push({ index: start, end });
  }

  for (const { index: start, end } of marks) {
    const chunk = content.slice(start, end);
    const input = extractLabeled(chunk, "Input");
    const output = extractLabeled(chunk, "Output");
    const explanation = extractLabeled(chunk, "Explanation");
    if (input !== null && output !== null) {
      examples.push({ input, output, explanation: explanation ?? "" });
    }
  }
  return examples;
}

/** Pull the text following "<strong>Label:</strong>" from code/pre bodies. */
function extractLabeled(chunk: string, label: string): string | null {
  // 1. Value follows the label inline — same paragraph (code/span style),
  //    or the same <pre> line (LeetCode's current pre-block style where
  //    Input/Output/Explanation lines share one pre).
  const inlineRe = new RegExp(
    `<strong[^>]*>\\s*${label}\\s*:?\\s*</strong>([\\s\\S]*?)(?=<strong|</pre>|</div>|</p>|$)`,
    "i"
  );
  const inline = inlineRe.exec(chunk);
  if (inline) {
    const text = decodeEntities(inline[1].replace(/<[^>]+>/g, "")).trim();
    if (text) return text;
  }
  // 2. Value lives in a bare <pre> right after the label paragraph
  //    (label-only heading style: <p><strong>Input:</strong></p><pre>…</pre>).
  const preRe = new RegExp(
    `<strong[^>]*>\\s*${label}\\s*:?\\s*</strong>\\s*(?:</p>)?\\s*<pre[^>]*>([\\s\\S]*?)</pre>`,
    "i"
  );
  const pre = preRe.exec(chunk);
  if (pre) return cleanCode(pre[1]);
  return null;
}

/** Constraints section text (goes into the inputconstrains column). */
export function extractConstraints(content: string): string {
  const m = new RegExp(
    `<p[^>]*>\\s*${STRONG_OPEN}\\s*Constraints\\s*:?\\s*(?:<\\/strong>)?\\s*<\\/p>([\\s\\S]*?)(?=<p[^>]*>\\s*${STRONG_OPEN}\\s*(Follow-up|Example)\\b|<\\/div>\\s*$|$)`,
    "i"
  ).exec(content);
  if (!m) return "";
  // Turn each list item into its own line.
  const seg = m[1].replace(/<li[^>]*>/gi, "\n").replace(/<[^>]+>/g, "");
  const text = decodeEntities(seg)
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
  return text.trim();
}

export function extractFollowUp(content: string): string {
  const m = new RegExp(
    `<p[^>]*>\\s*${STRONG_OPEN}\\s*Follow-up\\s*:?\\s*(?:<\\/strong>)?\\s*<\\/p>([\\s\\S]*?)(?=<p[^>]*>\\s*${STRONG_OPEN}\\s*(Constraints|Example)\\b|<\\/div>\\s*$|$)`,
    "i"
  ).exec(content);
  if (!m) return "";
  const text = decodeEntities(m[1].replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
  return text;
}

/* ════════════════════════════════════════════════════════════════════
 * python3 signature parsing
 * ════════════════════════════════════════════════════════════════════ */

export interface PySignature {
  method: string;
  args: { name: string; annotation: string | null }[];
  returnAnnotation: string | null;
}

/** Parse the def-line of a LeetCode python3 snippet (bracket-aware). */
export function parsePySignature(snippet: string): PySignature | null {
  // Line-anchored so the commented-out ListNode definition ("#     def
  // __init__(self, val=0, next=None):") never matches.
  const m = /^\s*def\s+([A-Za-z_]\w*)\s*\(\s*self\s*,\s*(.+?)\)\s*(?:->\s*(.+?))?\s*:\s*$/m.exec(
    snippet
  );
  if (!m) return null;
  const method = m[1];
  const argText = m[2].trim();
  const ret = (m[3] ?? "").trim() || null;

  const args: { name: string; annotation: string | null }[] = [];
  if (argText) {
    for (const part of splitTopLevel(argText, ",")) {
      const colon = splitTopLevel(part, ":");
      if (colon.length >= 2) {
        args.push({
          name: colon[0].trim().split(/\s*=/)[0].trim(),
          annotation: colon.slice(1).join(":").trim(),
        });
      } else {
        const name = part.trim().split(/\s*=/)[0].trim();
        args.push({ name, annotation: null });
      }
    }
  }
  return { method, args, returnAnnotation: ret };
}

/** Split on a top-level separator, ignoring separators nested in [] () {}. */
export function splitTopLevel(text: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if ("([{".includes(ch)) depth += 1;
    else if (")]}".includes(ch)) depth -= 1;
    if (ch === sep && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((p) => p.trim());
}

/* ════════════════════════════════════════════════════════════════════
 * Judge driver generation (python)
 *
 * Protocol (mirrors LeetCode's own textual I/O):
 *   stdin  : one line per function argument — a LeetCode-style JSON value
 *            ([2,7,11,15] / 9 / "abc" / true / [3,9,20,null,null,15,7])
 *   stdout : ONE compact JSON line of the return value (null for None,
 *            trees serialized as level-order arrays, linked lists as arrays)
 * ════════════════════════════════════════════════════════════════════ */

const DRIVER_RUNTIME = `import sys, json


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def _deserialize_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    queue = [root]
    i = 1
    while queue and i < len(arr):
        node = queue.pop(0)
        if i < len(arr):
            v = arr[i]
            i += 1
            if v is not None:
                node.left = TreeNode(v)
                queue.append(node.left)
        if i < len(arr):
            v = arr[i]
            i += 1
            if v is not None:
                node.right = TreeNode(v)
                queue.append(node.right)
    return root


def _serialize_tree(root):
    if root is None:
        return []
    out = []
    queue = [root]
    while queue:
        node = queue.pop(0)
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out


def _deserialize_list(arr):
    dummy = ListNode(0)
    cur = dummy
    for v in arr:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def _serialize_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out


def _canon(value):
    if isinstance(value, list):
        return sorted(
            [_canon(v) for v in value],
            key=lambda x: json.dumps(x, separators=(',', ':')),
        )
    return value


def _read_args():
    vals = []
    for line in sys.stdin:
        line = line.strip()
        if line == "":
            continue
        vals.append(json.loads(line))
    return vals
`;

export interface DriverPlan {
  /** Full runnable python program (driver + solution). */
  program: string;
  /** Human-readable per-argument input format lines for the description. */
  inputFormatLines: string[];
  /** Human-readable output format line for the description. */
  outputFormatLine: string;
  /** True when the signature carries tree/list-node arguments. */
  usesTree: boolean;
  usesList: boolean;
}

export interface DriverOptions {
  /** Slug-specific output override python snippet (see overrides.mts). */
  outPy?: string;
  /** Human description of the output override. */
  outDesc?: string;
  /** Recursively sort list results (any-order problems). */
  canonical?: boolean;
}

/**
 * Build the full runnable python program for one question.
 * `signature` comes from the LeetCode python3 snippet; `solutionCode` is the
 * reference solution (annotation-free `class Solution:` block).
 */
export function buildDriverProgram(
  signature: PySignature,
  solutionCode: string,
  opts: DriverOptions = {}
): DriverPlan {
  const usesTree =
    signature.args.some((a) => a.annotation?.includes("TreeNode")) ||
    signature.returnAnnotation?.includes("TreeNode") ||
    opts.outPy?.includes("_serialize_tree") ||
    false;
  const usesList =
    signature.args.some((a) => a.annotation?.includes("ListNode")) ||
    signature.returnAnnotation?.includes("ListNode") ||
    opts.outPy?.includes("_serialize_list") ||
    false;

  const lines: string[] = [];
  lines.push(DRIVER_RUNTIME);
  lines.push("# ── reference solution ──");
  lines.push(solutionCode.trim());
  lines.push("");
  lines.push("def _main():");
  lines.push("    _vals = _read_args()");
  lines.push("    _sol = Solution()");
  const argRefs: string[] = [];
  signature.args.forEach((arg, index) => {
    const conv = argConversion(arg.annotation ?? "", `_vals[${index}]`);
    lines.push(`    ${arg.name} = ${conv}`);
    argRefs.push(arg.name);
  });
  lines.push(`    _result = _sol.${signature.method}(${argRefs.join(", ")})`);
  lines.push(`    _args = [${argRefs.join(", ")}]  # deserialized arguments, in order`);
  lines.push(`    ${opts.outPy?.trim() || "_out = _result"}`);
  // Result serialization decided by the RETURN type (unless the override
  // already produced a plain JSON value) — canonicalization happens AFTER
  // serialization so tree/list-node elements are already plain JSON.
  lines.push(`    _out = ${returnConversion(signature.returnAnnotation ?? "", "_out")}`);
  if (opts.canonical) {
    lines.push("    _out = _canon(_out)");
  }
  lines.push(`    sys.stdout.write(json.dumps(_out, separators=(',', ':')))`);
  lines.push("");
  lines.push("");
  lines.push("if __name__ == '__main__':");
  lines.push("    _main()");
  lines.push("");

  const inputFormatLines = signature.args.map((arg, index) => {
    const typeName = describeType(arg.annotation ?? "");
    return `  Line ${index + 1} — ${arg.name} (${typeName}): one JSON value, e.g. ${exampleForType(arg.annotation ?? "")}`;
  });

  const outputFormatLine =
    opts.outDesc ??
    describeReturn(signature.returnAnnotation ?? "") ??
    "the result as a single compact JSON line";

  return {
    program: lines.join("\n"),
    inputFormatLines,
    outputFormatLine,
    usesTree,
    usesList,
  };
}

function argConversion(annotation: string, valueRef: string): string {
  const a = annotation.replace(/\s+/g, " ").trim();
  // List of nodes FIRST — list[Optional[TreeNode]] also matches /TreeNode/.
  // Case-insensitive: modern snippets use lowercase `list[...]`.
  if (/list\s*\[.*ListNode.*\]/i.test(a)) {
    return `[_deserialize_list(v) for v in ${valueRef}]`;
  }
  if (/list\s*\[.*TreeNode.*\]/i.test(a)) {
    return `[_deserialize_tree(v) for v in ${valueRef}]`;
  }
  if (/TreeNode/.test(a)) return `_deserialize_tree(${valueRef})`;
  if (/ListNode/.test(a)) return `_deserialize_list(${valueRef})`;
  return valueRef; // int / float / str / bool / lists of primitives → JSON-native
}

function returnConversion(annotation: string, ref: string): string {
  const a = annotation.replace(/\s+/g, " ").trim();
  // List of trees / list of linked lists → serialize each element.
  if (/list\s*\[.*TreeNode.*\]/i.test(a)) return `[_serialize_tree(t) for t in ${ref}]`;
  if (/list\s*\[.*ListNode.*\]/i.test(a)) return `[_serialize_list(t) for t in ${ref}]`;
  if (/TreeNode/.test(a)) return `_serialize_tree(${ref})`;
  if (/ListNode/.test(a)) return `_serialize_list(${ref})`;
  return ref;
}

function describeType(annotation: string): string {
  const a = annotation.replace(/\s+/g, " ").trim();
  if (!a) return "value";
  if (/optional\[TreeNode\]|TreeNode\s*\|\s*None|^TreeNode$/i.test(a)) return "binary tree (level-order array)";
  if (/optional\[ListNode\]|ListNode\s*\|\s*None|^ListNode$/i.test(a)) return "linked list (array)";
  if (/list\s*\[\s*list\s*\[\s*str/i.test(a)) return "matrix of strings";
  if (/list\s*\[\s*list/i.test(a)) return "matrix (2D array)";
  if (/list\s*\[\s*str\]/i.test(a)) return "array of strings";
  if (/list/i.test(a)) return "array";
  if (/^float$/i.test(a)) return "float";
  if (/^int$/i.test(a)) return "integer";
  if (/^str$/i.test(a)) return "string";
  if (/^bool$/i.test(a)) return "boolean";
  return a;
}

function exampleForType(annotation: string): string {
  const a = annotation.replace(/\s+/g, " ").trim();
  if (/TreeNode/.test(a)) return "[3,9,20,null,null,15,7]";
  if (/ListNode/.test(a)) return "[1,2,3]";
  if (/list\s*\[\s*list\s*\[\s*str/i.test(a)) return '[["5","3","."],["6",".","."]]';
  if (/list\s*\[\s*list\s*\[\s*int/i.test(a)) return "[[1,2],[3,4]]";
  if (/list\s*\[\s*str\]/i.test(a)) return '["abc","def"]';
  if (/list/i.test(a)) return "[1,2,3]";
  if (/^float$/i.test(a)) return "2.5";
  if (/^int$/i.test(a)) return "9";
  if (/^str$/i.test(a)) return '"abc"';
  if (/^bool$/i.test(a)) return "true";
  return "value";
}

function describeReturn(annotation: string): string | null {
  const a = annotation.replace(/\s+/g, " ").trim();
  if (/list\s*\[.*TreeNode.*\]/i.test(a)) return "a JSON array of trees (each level-order, nulls included)";
  if (/TreeNode/i.test(a)) return "the tree as a level-order JSON array (nulls included)";
  if (/list\s*\[.*ListNode.*\]/i.test(a)) return "a JSON array of linked lists (each as an array)";
  if (/ListNode/i.test(a)) return "the linked list as a JSON array";
  if (/list\s*\[\s*list/i.test(a)) return "a JSON array of arrays";
  if (/list\s*\[\s*str/i.test(a)) return "a JSON array of strings";
  if (/list/i.test(a)) return "a JSON array";
  if (/^float$/i.test(a)) return "the result as a single JSON number";
  if (/^bool$/i.test(a)) return "true or false (JSON booleans)";
  if (/^str$/i.test(a)) return "the result as a JSON string (quoted)";
  if (/^int$/i.test(a)) return "the result as a single JSON number";
  return null;
}

/* ════════════════════════════════════════════════════════════════════
 * Comparison (LeetCode expected vs our computed output)
 * ════════════════════════════════════════════════════════════════════ */

/**
 * Parse a LeetCode-style expected output string into a JSON value.
 * Handles numbers with trailing zeros, booleans, strings, nested arrays
 * with null literals, and the "k, nums=[...]" shape of in-place problems.
 */
export function parseLcOutput(text: string): unknown {
  const t = text.replace(/\s+$/, "").trim();
  if (t === "") return undefined;
  try {
    return JSON.parse(t);
  } catch {
    /* fall through */
  }
  // "2, nums=[1,2,_]" — count + mutated array shape
  const mm = /^(\d+)\s*,\s*nums\s*=\s*\[(.*)\]$/.exec(t);
  if (mm) {
    const k = parseInt(mm[1], 10);
    const items = mm[2]
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "" && s !== "_");
    try {
      return [k, items.map((s) => JSON.parse(s))];
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/**
 * Parse a LeetCode example INPUT line like "nums = [2,7,11,15], target = 9"
 * into the ordered list of argument values. Returns null when the text does
 * not follow the "name = value" shape (used as a fallback signal).
 */
export function parseExampleInput(text: string): unknown[] | null {
  const t = text.trim();
  if (!t) return null;
  const parts = splitTopLevel(t, ",");
  const values: unknown[] = [];
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq < 0) return null;
    const raw = part.slice(eq + 1).trim();
    try {
      values.push(JSON.parse(raw));
    } catch {
      return null;
    }
  }
  return values;
}

/** Deep equality with numeric tolerance. `ignoreOrder` sorts list levels. */
export function jsonEqual(a: unknown, b: unknown, ignoreOrder = false): boolean {
  const norm = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      const items = value.map(norm);
      if (ignoreOrder) {
        return items
          .map((v) => JSON.stringify(v))
          .sort()
          .map((s) => JSON.parse(s));
      }
      return items;
    }
    if (typeof value === "number") {
      return Math.round(value * 1e6) / 1e6;
    }
    return value;
  };
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

/* ── misc ── */

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Round to 2 decimals (acceptance-rate column). */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* ════════════════════════════════════════════════════════════════════
 * Reference images (statement illustrations)
 *
 * LeetCode question HTML embeds content images on assets.leetcode.com.
 * The app stores ONE primary image in CodeQuestion.referenceimg (rendered
 * above the description by the student UI) plus explicit links inside the
 * description text. To keep assets durable, every image is downloaded and
 * re-uploaded to the project's ImageKit CDN under a deterministic path:
 *
 *   /atomcode/code-questions/leetcode/<slug>/lc-<slug>-img<n>.<ext>
 *
 * The path is stable across runs AND across companies (the same slug's
 * illustration is identical wherever the question is reused), so uploads
 * are idempotent — re-runs overwrite the same CDN object instead of
 * piling up duplicates. A disk cache avoids re-downloading/re-uploading.
 * ════════════════════════════════════════════════════════════════════ */

/** Extract all content-image URLs from question HTML, in document order. */
export function extractImageUrls(content: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const tag of content.match(/<img\b[^>]*>/gi) ?? []) {
    const attr = (name: string): string | null => {
      const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(tag);
      return m ? (m[2] ?? m[3] ?? "") : null;
    };
    let url = attr("src") ?? "";
    if (!url) {
      // srcset fallback — take the first candidate ("url width" pairs).
      const srcset = attr("srcset");
      if (srcset) {
        const first = srcset.split(",")[0]?.trim().split(/\s+/)[0] ?? "";
        url = first;
      }
    }
    if (!url || url.startsWith("data:")) continue;
    url = url.replace(/&amp;/g, "&").trim();
    if (url.startsWith("//")) url = "https:" + url;
    if (!/^https?:\/\//i.test(url)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    urls.push(url);
  }
  return urls;
}

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

function mimeFromUrl(url: string): string | null {
  const ext = /\.([a-z0-9]{2,5})(?:\?|$)/i.exec(url)?.[1]?.toLowerCase();
  return ext ? MIME_BY_EXT[ext] ?? null : null;
}

function extFromMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/gif":
      return "gif";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    default:
      return "png";
  }
}

export interface DownloadedImage {
  data: Uint8Array;
  mime: string;
  /** Disk-cache path the bytes were read from / written to. */
  cachedPath: string;
  fromCache: boolean;
}

/**
 * Download one image with a disk cache (bytes never change for a given
 * URL, so re-runs and company re-seeds skip the network entirely).
 */
export async function downloadImage(
  url: string,
  cacheDir: string
): Promise<DownloadedImage> {
  const { createHash } = await import("node:crypto");
  const hash = createHash("sha1").update(url).digest("hex").slice(0, 16);
  const mimeGuess = mimeFromUrl(url) ?? "image/png";
  const cachedPath = path.join(cacheDir, `${hash}.${extFromMime(mimeGuess)}`);
  try {
    const data = await readFile(cachedPath);
    return { data: new Uint8Array(data), mime: mimeGuess, cachedPath, fromCache: true };
  } catch {
    /* miss → fetch */
  }

  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          Referer: "https://leetcode.com",
        },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.byteLength === 0) throw new Error("empty body");
      const mime = (res.headers.get("content-type") ?? "").split(";")[0].trim();
      const resolved =
        MIME_BY_EXT[mime] === undefined && !mime.startsWith("image/") ? mimeGuess : mime || mimeGuess;
      await mkdir(cacheDir, { recursive: true });
      await writeFile(cachedPath, buf);
      return { data: buf, mime: resolved, cachedPath, fromCache: false };
    } catch (err) {
      lastError = message(err);
      await sleep(500 * attempt + Math.floor(Math.random() * 300));
    }
  }
  throw new Error(`download failed after 3 attempts: ${lastError}`);
}

const IMAGEKIT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";

/**
 * Ask ImageKit to fetch a REMOTE url and store it at the deterministic path.
 * Bypasses local download failures (e.g. hosts that rate-limit the sandbox
 * IP) because the bytes are fetched by ImageKit's own servers.
 * Returns the public CDN URL of the uploaded asset.
 */
export async function uploadUrlToImageKit(
  fileUrl: string,
  fileName: string,
  folder: string,
  tags: string[]
): Promise<string> {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY ?? "";
  if (!privateKey) {
    throw new Error("ImageKit not configured (IMAGEKIT_PRIVATE_KEY)");
  }

  const body = new FormData();
  body.append("file", fileUrl);
  body.append("fileName", fileName);
  body.append("folder", folder);
  body.append("useUniqueFileName", "false");
  body.append("overwriteFile", "true");
  body.append("tags", tags.join(","));

  const auth = Buffer.from(`${privateKey}:`).toString("base64");
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(IMAGEKIT_UPLOAD_URL, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}` },
        body,
        signal: AbortSignal.timeout(90_000),
      });
      const payload = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
      if (!res.ok || !payload?.url) {
        throw new Error(payload?.message ? payload.message : `HTTP ${res.status}`);
      }
      return payload.url;
    } catch (err) {
      lastError = message(err);
      await sleep(700 * attempt + Math.floor(Math.random() * 400));
    }
  }
  throw new Error(`ImageKit fetch-url upload failed after 3 attempts: ${lastError}`);
}

/**
 * Upload one image to ImageKit at a DETERMINISTIC path (overwrite mode) so
 * repeated runs and multiple companies reuse the same CDN URL.
 * Returns the public CDN URL of the uploaded asset.
 */
export async function uploadImageToImageKit(
  data: Uint8Array,
  mime: string,
  fileName: string,
  folder: string,
  tags: string[]
): Promise<string> {
  const endpoint = (process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ?? "").replace(/\/+$/, "");
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY ?? "";
  if (!endpoint || !privateKey) {
    throw new Error("ImageKit not configured (NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT / IMAGEKIT_PRIVATE_KEY)");
  }

  const body = new FormData();
  // NOTE: a bare Blob/Buffer in this FormData gets truncated by Bun's
  // multipart serializer (ImageKit stored 39-byte husks) — a named File
  // object is serialized correctly in every runtime.
  body.append("file", new File([new Uint8Array(data)], fileName, { type: mime }));
  body.append("fileName", fileName);
  body.append("folder", folder);
  body.append("useUniqueFileName", "false");
  body.append("overwriteFile", "true");
  body.append("tags", tags.join(","));

  const auth = Buffer.from(`${privateKey}:`).toString("base64");
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(IMAGEKIT_UPLOAD_URL, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}` },
        body,
        signal: AbortSignal.timeout(60_000),
      });
      const payload = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
      if (!res.ok || !payload?.url) {
        throw new Error(payload?.message ? payload.message : `HTTP ${res.status}`);
      }
      return payload.url;
    } catch (err) {
      lastError = message(err);
      await sleep(700 * attempt + Math.floor(Math.random() * 400));
    }
  }
  throw new Error(`ImageKit upload failed after 3 attempts: ${lastError}`);
}

/** Build the "Reference images" section appended to a question description. */
export function referenceImagesSection(urls: string[]): string {
  if (urls.length === 0) return "";
  if (urls.length === 1) return `Reference image: ${urls[0]}`;
  return `Reference images:\n${urls.map((u, i) => `${i + 1}. ${u}`).join("\n")}`;
}
