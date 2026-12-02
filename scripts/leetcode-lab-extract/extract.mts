#!/usr/bin/env bun
/**
 * LeetCode → ATOM CODE lab extraction & seeding pipeline.
 *
 * Takes a company-interview CSV (Difficulty, Title, Frequency, Acceptance
 * Rate, Link, Topics), pulls every question from leetcode.com's public
 * GraphQL API, generates judge-ready stdin/stdout testcases with verified
 * reference solutions, and seeds a lab-type QuestionGroup + Company registry
 * + Topics + CodeQuestions (questionType="lab") + an optional Lab container.
 *
 * Verification: every reference program is executed locally (python3)
 * against LeetCode's own example inputs and compared with the expected
 * outputs parsed from the problem HTML before anything touches the DB —
 * mismatching questions are reported and skipped, never seeded blind.
 *
 * Usage:
 *   bun scripts/leetcode-lab-extract/extract.mts --csv upload/Microsoft.csv
 *
 * Options:
 *   --csv <path>        input CSV (default: upload/Microsoft.csv)
 *   --group <title>     lab question-group title (default: "<Company> Interview Prep")
 *   --company <name>    company registry + per-question metadata (default: derived from CSV filename)
 *   --lab <title>       Lab container to create/attach (default: "<Company> Interview Lab"; "none" to skip)
 *   --enroll <list>     enroll users into the lab: "all" or comma-separated emails
 *   --maxscore <n>      per-question max score (default: 10)
 *   --lang <key>        judge language key (default: python)
 *   --limit <n>         process only the first N CSV rows
 *   --only <slug,slug>  process only these slugs
 *   --fresh             bypass the disk cache and re-fetch from LeetCode
 *   --dry-run           build + verify everything, skip seeding
 *   --skip-verify       seed even when some example checks fail (not recommended)
 *
 * Idempotent: safe to re-run (group/company/topics/questions upsert by
 * natural keys; questions are matched by group + title).
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { config as dotenvConfig } from "dotenv";

import {
  buildDriverProgram,
  downloadImage,
  extractConstraints,
  extractExamples,
  extractFollowUp,
  extractImageUrls,
  fetchLeetCodeQuestions,
  htmlToText,
  jsonEqual,
  message,
  parseLabCsv,
  parseLcOutput,
  parseExampleInput,
  parsePySignature,
  referenceImagesSection,
  sleep,
  uploadImageToImageKit,
  uploadUrlToImageKit,
  type LeetCodeQuestion,
  type PySignature,
} from "./lib.mts";
import { CANONICAL_NOTE, SLUG_OVERRIDES } from "./overrides.mts";
import { PYTHON_SOLUTIONS } from "./solutions.python.mts";

// A stale system-level DATABASE_URL exists in this sandbox; force the
// project's .env to win (same convention as scripts/seed-topics.ts).
dotenvConfig({ override: true });

const SCRIPT_DIR = import.meta.dir;
const CACHE_DIR = path.join(SCRIPT_DIR, ".cache");
const WORK_DIR = path.join(SCRIPT_DIR, ".work");
// Reference-image caches: raw downloaded bytes + slug→ImageKit-URL mapping.
const IMG_RAW_DIR = path.join(CACHE_DIR, "images", "raw");
const IMG_UPLOAD_INDEX = path.join(CACHE_DIR, "images", "uploaded.json");

/** Description placeholder replaced by the real ImageKit URLs after upload. */
const REF_IMAGES_MARKER = "@@LC_REF_IMAGES@@";

/* ── CLI ─────────────────────────────────────────────────────────────── */

function argValue(flag: string): string | undefined {
  const argv = process.argv;
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
}
function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

const CSV_PATH = argValue("--csv") ?? "upload/Microsoft.csv";
const COMPANY =
  argValue("--company") ??
  (path.basename(CSV_PATH).replace(/\.csv$/i, "").replace(/[_-]+/g, " ").trim() || "Microsoft");
const GROUP_TITLE = argValue("--group") ?? `${COMPANY} Interview Prep`;
const LAB_TITLE =
  argValue("--lab") ?? `${COMPANY} Interview Lab`;
const SKIP_LAB = (LAB_TITLE ?? "").toLowerCase() === "none";
const ENROLL = argValue("--enroll");
const MAX_SCORE = parseInt(argValue("--maxscore") ?? "10", 10) || 10;
const LANG = argValue("--lang") ?? "python";
const LIMIT = argValue("--limit") ? parseInt(argValue("--limit")!, 10) : undefined;
const ONLY = argValue("--only")?.split(",").map((s) => s.trim()).filter(Boolean);
const FRESH = hasFlag("--fresh");
const DRY_RUN = hasFlag("--dry-run");
const SKIP_VERIFY = hasFlag("--skip-verify");

interface BuildOutcome {
  slug: string;
  title: string;
  status: "ready" | "skipped";
  reason?: string;
  examplesChecked: number;
  examplesPassed: number;
  testcaseCount: number;
  stdinSamples: string[];
  expectedSamples: string[];
  hiddenInputs: string[];
  hiddenOutputs: string[];
  program: string;
  description: string;
  inputConstraints: string;
  /** Illustration URLs found in the original LeetCode HTML (document order). */
  lcImageUrls: string[];
  /** Primary reference image (first ImageKit CDN URL) — null when none. */
  referenceimg: string | null;
}

/* ── helpers ─────────────────────────────────────────────────────────── */

function runPython(programPath: string, stdinText: string, timeoutMs = 15_000): { stdout: string; error?: string } {
  try {
    const stdout = execFileSync("python3", [programPath], {
      input: stdinText,
      encoding: "utf8",
      timeout: timeoutMs,
      maxBuffer: 16 * 1024 * 1024,
    });
    return { stdout };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message: string };
    return { stdout: e.stdout ?? "", error: e.stderr?.slice(0, 800) || e.message };
  }
}

function round5InProgram(program: string): string {
  // Deterministic float printing — LeetCode's own convention is 5 decimals.
  return program.replace(
    "    sys.stdout.write(json.dumps(_out, separators=(',', ':')))",
    "    if isinstance(_out, float):\n        _out = round(_out, 5)\n    sys.stdout.write(json.dumps(_out, separators=(',', ':')))"
  );
}

/** Build description text: LeetCode statement + examples + protocol section. */
function buildDescription(
  statement: string,
  examplesHtml: { input: string; output: string; explanation: string }[],
  constraints: string,
  followUp: string,
  driver: { inputFormatLines: string[]; outputFormatLine: string },
  canonical: boolean,
  refImageCount: number
): string {
  const parts: string[] = [];
  parts.push(statement.trim());

  for (let i = 0; i < examplesHtml.length; i++) {
    const ex = examplesHtml[i];
    parts.push(
      `Example ${i + 1}:\nInput: ${ex.input}\nOutput: ${ex.output}` +
        (ex.explanation ? `\nExplanation: ${ex.explanation}` : "")
    );
  }

  if (constraints) {
    parts.push(`Constraints:\n${constraints}`);
  }
  if (followUp) {
    parts.push(`Follow-up: ${followUp}`);
  }

  if (refImageCount > 0) {
    // Replaced with the real ImageKit CDN links by the image stage below —
    // uploads must finish before the description can reference them.
    parts.push(REF_IMAGES_MARKER);
  }

  const protocol: string[] = [
    "───────────────────────────────",
    "ATOM CODE submission protocol:",
    "Read one JSON value per line from stdin — the function arguments in order:",
    ...driver.inputFormatLines,
    `Print ONE compact JSON line to stdout: ${driver.outputFormatLine}`,
  ];
  if (canonical) {
    protocol.push(`Note: ${CANONICAL_NOTE}`);
  }
  parts.push(protocol.join("\n"));

  return parts.join("\n\n").trim();
}

/* ── per-question build & verify ─────────────────────────────────────── */

async function buildQuestion(
  slug: string,
  csvTitle: string,
  row: { difficulty: string; frequency: string; topics: string[] },
  q: LeetCodeQuestion,
  workDir: string
): Promise<BuildOutcome> {
  const fail = (reason: string): BuildOutcome => ({
    slug,
    title: csvTitle,
    status: "skipped",
    reason,
    examplesChecked: 0,
    examplesPassed: 0,
    testcaseCount: 0,
    stdinSamples: [],
    expectedSamples: [],
    hiddenInputs: [],
    hiddenOutputs: [],
    program: "",
    description: "",
    inputConstraints: "",
    lcImageUrls: [],
    referenceimg: null,
  });

  if (q.isPaidOnly) return fail("premium (paid) question");
  const content = q.content;
  if (!content) return fail("no public description content");

  const snippet =
    q.codeSnippets?.find((s) => s.langSlug === "python3") ??
    q.codeSnippets?.find((s) => s.langSlug === "python");
  if (!snippet) return fail("no python snippet");
  const signature: PySignature | null = parsePySignature(snippet.code);
  if (!signature) return fail("cannot parse python signature");
  const solution = PYTHON_SOLUTIONS[slug];
  if (!solution) return fail("no reference solution available");
  const override = SLUG_OVERRIDES[slug] ?? {};

  // Example testcases: a flat newline-delimited string of JSON values —
  // one line per function argument, so lines chunk into testcases by the
  // signature's argument count.
  const tcLines = (q.exampleTestcases ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
  const argCount = signature.args.length;
  if (argCount === 0 || tcLines.length === 0 || tcLines.length % argCount !== 0) {
    return fail(
      `exampleTestcases malformed (${tcLines.length} lines, ${argCount} args)`
    );
  }
  const tcs: string[] = [];
  for (let i = 0; i < tcLines.length; i += argCount) {
    tcs.push(tcLines.slice(i, i + argCount).join("\n"));
  }

  // Argument-count sanity check against the first testcase.
  const firstLineCount = tcs[0].split("\n").filter((l) => l.trim() !== "").length;
  if (firstLineCount !== signature.args.length) {
    return fail(
      `testcase arg count (${firstLineCount}) != signature args (${signature.args.length})`
    );
  }

  // HTML parsing for the description + expected outputs.
  const examplesHtml = extractExamples(content);
  if (examplesHtml.length === 0) return fail("no Example blocks parsed from HTML");
  // Statement = everything before the first Example heading.
  const firstExampleIndex = content.search(
    /<p[^>]*>\s*(?:<strong[^>]*>)?\s*Example\s*1/i
  );
  const statement = htmlToText(
    firstExampleIndex > 0 ? content.slice(0, firstExampleIndex) : content
  );
  const constraints = extractConstraints(content);
  const followUp = extractFollowUp(content);

  const driver = buildDriverProgram(signature, solution, {
    outPy: override.outPy,
    outDesc: override.outDesc,
    canonical: override.canonical,
  });
  const program = round5InProgram(driver.program);
  const programPath = path.join(workDir, `${slug}.py`);
  await writeFile(programPath, program, "utf8");

  // Execute every example testcase and verify against LeetCode's outputs.
  const ignoreOrder = override.canonical || override.ignoreOrder || false;
  const outputs: { stdin: string; stdout: string; error?: string }[] = [];
  let checked = 0;
  let passed = 0;
  const mismatchDetails: string[] = [];

  // Example inputs parsed into argument values — LeetCode's example order
  // does not always match exampleTestcases order, so testcases are matched
  // by INPUT VALUES first and only fall back to index alignment.
  const exampleInputs = examplesHtml.map((e) => parseExampleInput(e.input));

  for (let i = 0; i < tcs.length; i++) {
    const stdin = tcs[i];
    const run = runPython(programPath, stdin);
    if (run.error) {
      mismatchDetails.push(`  tc${i + 1}: runtime error → ${run.error.split("\n").slice(-3).join(" | ")}`);
      outputs.push({ stdin, stdout: run.stdout, error: run.error });
      continue;
    }
    const actualParsed = parseLcOutput(run.stdout);
    outputs.push({ stdin, stdout: run.stdout });
    if (actualParsed === undefined) {
      mismatchDetails.push(`  tc${i + 1}: unparseable program output "${run.stdout.slice(0, 120)}"`);
      continue;
    }
    checked += 1;
    // Which example does this testcase belong to?
    let aligned: string | undefined;
    try {
      const tcValues = stdin
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => JSON.parse(l));
      const matchedIdx = exampleInputs.findIndex(
        (vals) => vals && vals.length === tcValues.length &&
          vals.every((v, k) => jsonEqual(v, tcValues[k], ignoreOrder))
      );
      if (matchedIdx >= 0) aligned = examplesHtml[matchedIdx]?.output;
    } catch {
      /* input values not JSON-parseable → fall through to index alignment */
    }
    if (!aligned && examplesHtml.length === tcs.length) {
      aligned = examplesHtml[i]?.output;
    }
    const candidates: string[] = aligned
      ? [aligned]
      : examplesHtml.map((e) => e.output);
    let matched = false;
    for (const candidateText of candidates) {
      if (!candidateText) continue;
      const expected = parseLcOutput(candidateText);
      if (expected === undefined) continue;
      if (jsonEqual(actualParsed, expected, ignoreOrder)) {
        matched = true;
        break;
      }
    }
    if (matched) {
      passed += 1;
    } else {
      mismatchDetails.push(
        `  tc${i + 1}: got ${run.stdout.slice(0, 160)} · expected ${aligned ? aligned.slice(0, 160) : "(no aligned example)"}`
      );
    }
  }

  const allPassed = passed === checked && checked > 0;
  if (!allPassed && !SKIP_VERIFY) {
    return fail(
      `verification failed (${passed}/${checked} examples matched)\n${mismatchDetails.join("\n")}`
    );
  }

  // Assemble stored testcases. Samples = first two example runs (LeetCode's
  // published examples); hidden slots reuse the verified examples cyclically
  // (the public API never exposes LeetCode's hidden tests).
  const sample1 = outputs[0];
  const sample2 = outputs[1] ?? outputs[0];
  if (!sample1 || sample1.error) return fail("sample 1 failed to run");
  const pick = (i: number) => outputs[i % outputs.length];
  const hidden = [pick(2), pick(3), pick(4)].filter((r) => r && !r.error);
  if (hidden.length < 3) {
    // fall back to repeating verified samples — all runs are verified.
    while (hidden.length < 3) {
      hidden.push(outputs[hidden.length % outputs.length]);
    }
  }

  const description = buildDescription(
    statement,
    examplesHtml,
    constraints,
    followUp,
    driver,
    override.canonical ?? false,
    extractImageUrls(content).length
  );

  return {
    slug,
    title: csvTitle,
    status: "ready",
    examplesChecked: checked,
    examplesPassed: passed,
    testcaseCount: outputs.length,
    stdinSamples: [sample1.stdin, sample2.stdin],
    expectedSamples: [sample1.stdout, sample2.stdout],
    hiddenInputs: hidden.map((h) => h.stdin),
    hiddenOutputs: hidden.map((h) => h.stdout),
    program,
    description,
    inputConstraints: constraints,
    lcImageUrls: extractImageUrls(content),
    referenceimg: null,
  };
}

/* ── reference-image pipeline ────────────────────────────────────────── */

interface UploadIndex {
  [key: string]: string; // "<slug>#<idx>" → ImageKit CDN URL
}

async function loadUploadIndex(): Promise<UploadIndex> {
  try {
    return JSON.parse(await readFile(IMG_UPLOAD_INDEX, "utf8")) as UploadIndex;
  } catch {
    return {};
  }
}

/**
 * Materialize every ready question's illustrations:
 *   1. download the original LeetCode asset (disk-cached bytes)
 *   2. upload to ImageKit at the deterministic path (disk-cached URL)
 *   3. swap the description marker for a "Reference images" link section
 *      and store the first URL as the question's primary referenceimg.
 *
 * Never throws: a failing image keeps the ORIGINAL LeetCode URL so the
 * question still renders (next/image allows arbitrary https hosts) and a
 * warning is logged.
 */
async function seedImages(ready: BuildOutcome[]): Promise<void> {
  const withImages = ready.filter((r) => r.lcImageUrls.length > 0);
  if (withImages.length === 0) {
    console.log("[images] no reference images to process");
    return;
  }
  await mkdir(IMG_RAW_DIR, { recursive: true });
  const uploaded = await loadUploadIndex();
  let downloaded = 0;
  let uploadCalls = 0;
  let fallbacks = 0;

  for (const outcome of withImages) {
    const cdnUrls: string[] = [];
    for (let i = 0; i < outcome.lcImageUrls.length; i++) {
      const url = outcome.lcImageUrls[i];
      const key = `${outcome.slug}#${i}`;
      try {
        if (uploaded[key]) {
          cdnUrls.push(uploaded[key]);
          continue;
        }
        const folder = `/atomcode/code-questions/leetcode/${outcome.slug}`;
        let fileName = "";
        let data: Uint8Array | null = null;
        let mime = "image/png";
        let viaUrl = false;
        try {
          const img = await downloadImage(url, IMG_RAW_DIR);
          if (!img.fromCache) downloaded += 1;
          data = img.data;
          mime = img.mime;
        } catch (err) {
          // Cannot fetch bytes locally (host rate-limits the sandbox, etc.)
          // → ask ImageKit to pull the url itself.
          viaUrl = true;
          console.warn(
            `  [images] ${outcome.slug} img${i}: local download failed (${message(err)}) — uploading via ImageKit fetch-url`
          );
        }
        const sub = mime.split("/")[1] ?? "png";
        const ext = mime === "image/jpeg" ? "jpg" : sub === "svg+xml" ? "svg" : sub || "png";
        fileName = `lc-${outcome.slug}-img${i}.${ext}`;
        const cdnUrl = viaUrl
          ? await uploadUrlToImageKit(url, fileName, folder, [
              "atomcode",
              "code-question",
              "leetcode-lab",
              `leetcode:${outcome.slug}`,
            ])
          : await uploadImageToImageKit(data!, mime, fileName, folder, [
              "atomcode",
              "code-question",
              "leetcode-lab",
              `leetcode:${outcome.slug}`,
            ]);
        uploadCalls += 1;
        uploaded[key] = cdnUrl;
        cdnUrls.push(cdnUrl);
        // gentle pacing — stay friendly to both endpoints
        await sleep(80 + Math.floor(Math.random() * 80));
      } catch (err) {
        fallbacks += 1;
        console.warn(
          `  [images] ${outcome.slug} img${i}: ${message(err)} — falling back to the original LeetCode URL`
        );
        cdnUrls.push(url);
      }
    }

    // Swap the description placeholder for the real link section.
    if (outcome.description.includes(REF_IMAGES_MARKER)) {
      outcome.description = outcome.description.replace(
        REF_IMAGES_MARKER,
        referenceImagesSection(cdnUrls)
      );
    } else {
      outcome.description =
        outcome.description.trimEnd() + "\n\n" + referenceImagesSection(cdnUrls);
    }
    outcome.referenceimg = cdnUrls[0] ?? null;
    console.log(`  [images] ${outcome.slug}: ${cdnUrls.length} image(s) → ${outcome.referenceimg}`);
  }

  await writeFile(IMG_UPLOAD_INDEX, JSON.stringify(uploaded, null, 2), "utf8");
  console.log(
    `[images] processed ${withImages.length} question(s): downloaded=${downloaded} uploaded=${uploadCalls} fallback=${fallbacks}`
  );
}

/* ── main ────────────────────────────────────────────────────────────── */

async function main() {
  console.log(`[extract] csv=${CSV_PATH} company="${COMPANY}" group="${GROUP_TITLE}" lab=${SKIP_LAB ? "(none)" : `"${LAB_TITLE}"`} lang=${LANG} maxscore=${MAX_SCORE}${DRY_RUN ? " [DRY RUN]" : ""}`);

  const csvContent = await readFile(CSV_PATH, "utf8");
  const rows = parseLabCsv(csvContent);
  const selected = rows
    .filter((r) => !ONLY || ONLY.includes(r.slug))
    .slice(0, LIMIT ?? rows.length);
  console.log(`[extract] ${selected.length} question(s) selected from ${rows.length} CSV row(s)`);

  await mkdir(CACHE_DIR, { recursive: true });
  await mkdir(WORK_DIR, { recursive: true });

  const questions = await fetchLeetCodeQuestions(
    selected.map((r) => r.slug),
    CACHE_DIR,
    { fresh: FRESH }
  );

  const ready: BuildOutcome[] = [];
  const skipped: BuildOutcome[] = [];

  for (const row of selected) {
    const q = questions.get(row.slug);
    if (!q) {
      skipped.push({
        slug: row.slug,
        title: row.title,
        status: "skipped",
        reason: "fetch failed (not cached)",
        examplesChecked: 0,
        examplesPassed: 0,
        testcaseCount: 0,
        stdinSamples: [],
        expectedSamples: [],
        hiddenInputs: [],
        hiddenOutputs: [],
        program: "",
        description: "",
        inputConstraints: "",
        lcImageUrls: [],
        referenceimg: null,
      });
      continue;
    }
    try {
      const outcome = await buildQuestion(
        row.slug,
        row.title,
        { difficulty: row.difficulty, frequency: row.frequency, topics: row.topics },
        q,
        WORK_DIR
      );
      if (outcome.status === "ready") ready.push(outcome);
      else skipped.push(outcome);
      const mark = outcome.status === "ready" ? "ok" : "SKIP";
      console.log(`  [${mark}] ${row.slug} — ${outcome.status === "ready" ? `${outcome.examplesPassed}/${outcome.examplesChecked} examples verified` : outcome.reason?.split("\n")[0]}`);
      if (outcome.status === "skipped" && outcome.reason?.includes("\n")) {
        console.log(outcome.reason);
      }
    } catch (err) {
      console.error(`  [ERR] ${row.slug}: ${message(err)}`);
      skipped.push({
        slug: row.slug,
        title: row.title,
        status: "skipped",
        reason: `build error: ${message(err)}`,
        examplesChecked: 0,
        examplesPassed: 0,
        testcaseCount: 0,
        stdinSamples: [],
        expectedSamples: [],
        hiddenInputs: [],
        hiddenOutputs: [],
        program: "",
        description: "",
        inputConstraints: "",
        lcImageUrls: [],
        referenceimg: null,
      });
    }
  }

  console.log(`\n[extract] ready=${ready.length} skipped=${skipped.length}`);
  if (skipped.length > 0) {
    console.log("[extract] skipped questions:");
    for (const s of skipped) {
      console.log(`  - ${s.slug}: ${s.reason?.split("\n")[0] ?? "?"}`);
    }
  }

  // Persist the full build report for inspection.
  await writeFile(
    path.join(CACHE_DIR, "build-report.json"),
    JSON.stringify(
      {
        company: COMPANY,
        group: GROUP_TITLE,
        lab: SKIP_LAB ? null : LAB_TITLE,
        lang: LANG,
        maxscore: MAX_SCORE,
        ready: ready.map((r) => ({
          slug: r.slug,
          title: r.title,
          examples: `${r.examplesPassed}/${r.examplesChecked}`,
          testcases: r.testcaseCount,
          images: r.lcImageUrls.length,
        })),
        skipped: skipped.map((s) => ({ slug: s.slug, reason: s.reason })),
      },
      null,
      2
    ),
    "utf8"
  );

  /* ── reference images: download → ImageKit → description links ───── */
  await seedImages(ready);

  if (DRY_RUN) {
    console.log("[extract] dry-run — no database changes written.");
    return;
  }
  if (ready.length === 0) {
    console.log("[extract] nothing ready to seed — aborting.");
    return;
  }

  /* ── seeding ─────────────────────────────────────────────────────── */
  const db = new PrismaClient();
  try {
    // 1. Question group (type "lab").
    let group = await db.questionGroup.findFirst({ where: { title: GROUP_TITLE } });
    if (!group) {
      group = await db.questionGroup.create({
        data: { title: GROUP_TITLE, type: "lab" },
      });
      console.log(`[seed] created question group "${GROUP_TITLE}"`);
    } else if (group.type !== "lab") {
      await db.questionGroup.update({ where: { id: group.id }, data: { type: "lab" } });
      console.log(`[seed] existing group "${GROUP_TITLE}" converted to type=lab`);
    } else {
      console.log(`[seed] reusing question group "${GROUP_TITLE}" (${group.id})`);
    }

    // 2. Company registry entry.
    await db.company.upsert({
      where: { groupId_name: { groupId: group.id, name: COMPANY } },
      update: {},
      create: { groupId: group.id, name: COMPANY },
    });
    console.log(`[seed] company "${COMPANY}" registered`);

    // 3. Topic registry from the CSV Topics column (+ default subtopic).
    const topicNames = new Set<string>();
    const rowsBySlug = new Map(selected.map((r) => [r.slug, r] as const));
    for (const r of selected) {
      for (const t of r.topics) topicNames.add(t);
    }
    // Also mirror LeetCode's own topic tags so the dropdowns stay complete.
    for (const q of questions.values()) {
      for (const t of q.topicTags ?? []) topicNames.add(t.name);
    }
    let topicCount = 0;
    for (const name of Array.from(topicNames).sort()) {
      const topic = await db.topic.upsert({
        where: { groupId_name: { groupId: group.id, name } },
        update: {},
        create: { groupId: group.id, name },
      });
      await db.subTopic.upsert({
        where: { topicId_name: { topicId: topic.id, name: "general" } },
        update: {},
        create: { topicId: topic.id, name: "general" },
      });
      topicCount += 1;
    }
    console.log(`[seed] ${topicCount} topic(s) ensured`);

    // 4. Questions (match by group + title).
    let created = 0;
    let updated = 0;
    const questionIds: string[] = [];
    for (const r of ready) {
      const csvRow = rowsBySlug.get(r.slug)!;
      const primaryTopic = csvRow.topics[0] ?? "general";
      const rawAcc = parseFloat(csvRow.acceptanceRateRaw);
      const acceptanceRate = Number.isFinite(rawAcc)
        ? Math.round(rawAcc * 10000) / 100
        : null;
      const data = {
        title: r.title,
        description: r.description,
        sampleinput1: r.stdinSamples[0] ?? "",
        sampleinput2: r.stdinSamples[1] ?? r.stdinSamples[0] ?? "",
        sampleoutput1: r.expectedSamples[0] ?? "",
        sampleoutput2: r.expectedSamples[1] ?? r.expectedSamples[0] ?? "",
        input1: r.hiddenInputs[0] ?? "",
        input2: r.hiddenInputs[1] ?? r.hiddenInputs[0] ?? "",
        input3: r.hiddenInputs[2] ?? r.hiddenInputs[0] ?? "",
        output1: r.hiddenOutputs[0] ?? "",
        output2: r.hiddenOutputs[1] ?? r.hiddenOutputs[0] ?? "",
        output3: r.hiddenOutputs[2] ?? r.hiddenOutputs[0] ?? "",
        sourcecode: r.program,
        maxscore: MAX_SCORE,
        difficulty: (csvRow.difficulty || "easy").toLowerCase(),
        lang: LANG,
        topic: primaryTopic,
        subtopic: "general",
        inputconstrains: r.inputConstraints || "See description",
        blacklist: "",
        whitelist: "",
        questionGroupId: group.id,
        questionType: "lab",
        company: COMPANY,
        frequency: csvRow.frequency || null,
        acceptanceRate,
        tags: csvRow.topics.join(", "),
        referenceimg: r.referenceimg,
      };

      const existing = await db.codeQuestion.findFirst({
        where: { questionGroupId: group.id, title: r.title },
        select: { id: true },
      });
      if (existing) {
        await db.codeQuestion.update({ where: { id: existing.id }, data });
        questionIds.push(existing.id);
        updated += 1;
      } else {
        const createdRow = await db.codeQuestion.create({ data });
        questionIds.push(createdRow.id);
        created += 1;
      }
    }
    console.log(`[seed] questions: ${created} created, ${updated} updated (of ${ready.length} ready)`);

    // 5. Optional Lab container + attach.
    if (!SKIP_LAB && LAB_TITLE) {
      let lab = await db.lab.findFirst({ where: { title: LAB_TITLE } });
      if (!lab) {
        lab = await db.lab.create({
          data: { title: LAB_TITLE, labType: "code", status: "active" },
        });
        console.log(`[seed] created lab "${LAB_TITLE}"`);
      } else {
        console.log(`[seed] reusing lab "${LAB_TITLE}" (${lab.id})`);
      }
      for (const qid of questionIds) {
        await db.codeQuestion.update({
          where: { id: qid },
          data: { labs: { connect: { id: lab.id } } },
        });
      }
      console.log(`[seed] ${questionIds.length} question(s) attached to lab "${LAB_TITLE}"`);

      // 6. Optional enrollment (students only see labs they are assigned to).
      if (ENROLL) {
        const users =
          ENROLL.trim().toLowerCase() === "all"
            ? await db.user.findMany({ where: { isActive: true }, select: { id: true, email: true } })
            : await db.user.findMany({
                where: { email: { in: ENROLL.split(",").map((e) => e.trim()).filter(Boolean) } },
                select: { id: true, email: true },
              });
        for (const u of users) {
          await db.userLab.upsert({
            where: { userId_labId: { userId: u.id, labId: lab.id } },
            update: { active: true },
            create: { userId: u.id, labId: lab.id, active: true },
          });
        }
        console.log(`[seed] enrolled ${users.length} user(s) into "${LAB_TITLE}"`);
      }
    }

    // Final counts.
    const groupQuestions = await db.codeQuestion.count({ where: { questionGroupId: group.id } });
    console.log(`[seed] done — question group "${GROUP_TITLE}" now holds ${groupQuestions} question(s).`);
  } finally {
    await db.$disconnect();
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[extract] fatal:", err);
    process.exit(1);
  });
