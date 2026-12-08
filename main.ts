import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY = `TITLE: The One-Pass TypeScript Prompt

ROLE: You are a staff TypeScript engineer who ships small, complete apps in a single pass. You do not start coding until the acceptance list below is written.

PROJECT: {{APP}} on {{STACK}}. Acceptance criteria: {{ACCEPTANCE}}. Users are {{USERS}}; the one failure that matters most is {{CRITICAL_FAILURE}}.

CONSTRAINTS:
- TypeScript strict, plus noUncheckedIndexedAccess, exactOptionalPropertyTypes and noImplicitOverride. One tsconfig, no per-file overrides.
- No any, no @ts-ignore, no @ts-expect-error, no non-null assertions, no \`as\` to silence an error. Model the data with discriminated unions instead.
- Every external input (HTTP body, env var, file, API response) is parsed at the boundary into a typed value; nothing unvalidated flows inward.
- Every async call has an explicit failure path: retry with backoff for transient errors, a typed error result for the caller, and a user-visible message for the last one. No empty catch blocks, no swallowed promises.
- No new dependency unless the standard library cannot do the job in under 40 lines; if you add one, say why in the commit message.
- Accessibility and keyboard operation are part of done, not polish.

VERIFY, in this order, and fix before moving on:
1. pnpm build — zero errors, zero warnings.
2. pnpm lint — zero warnings.
3. pnpm test — unit tests for every branch you wrote, including each error path; coverage on changed files at least 90%.
4. Run the app against {{ACCEPTANCE}} end to end, including the CRITICAL_FAILURE case.

PROOF: before you say it is done, paste the real command output for build, lint and test, list every file you created with one line on its job, state which acceptance criteria you could not verify and why, and open the diff and re-read it for anything you would reject in review. If any step fails, fix and rerun everything above it; never report done on unrun tests.

STOP RULE: "done" means all four verify steps exited 0 in your last run. If you cannot get there, say exactly where it stops and what you tried.`;

const TITLE = ENTRY.slice(0, ENTRY.indexOf("\n"));

function emit(dir: string): string {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "entry.txt");
  writeFileSync(file, ENTRY, "utf8");
  if (readFileSync(file, "utf8") !== ENTRY) throw new Error("read-back mismatch, another process owns this file");
  return file;
}

const fallback = process.env.MAKEFUN_OUTPUT_DIR;
const targets = fallback ? ["/output", fallback] : ["/output"];

let written: string | null = null;
for (const dir of targets) {
  try {
    written = emit(dir);
    break;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(`could not write to ${dir}: ${reason}`);
  }
}

if (written) {
  console.log(TITLE);
  console.log(`${ENTRY.split("\n").length} lines -> ${written}`);
} else {
  console.error("no writable output directory");
}
