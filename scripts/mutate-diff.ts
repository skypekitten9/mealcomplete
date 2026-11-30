/**
 * Diff-based mutation testing.
 *
 * Limits Stryker to the lines a change touches. A full run is too slow for a normal verification
 * loop, and a mutant on a line you did not write grades code that is not yours.
 *
 * A line is "touched" if one of these is true:
 * - A commit on this branch added or changed it since the merge base with `main`.
 * - It is staged or unstaged in the work tree now.
 * - It is in an untracked file. A new file is yours, so every line counts.
 *
 * Name files or directories to skip the diff and grade every line of them:
 *
 *     vp run test:mutation apps/website/app/modules/theme
 *
 * The mutation-testing skill explains how to read the result.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * Tools outside node_modules that a run depends on. `jq` is what the mutation-testing skill reads
 * the report with; check it now rather than after a minute-long run produces a report no one can
 * query.
 */
const REQUIRED_TOOLS = [
  { name: "git", install: "https://git-scm.com/downloads" },
  {
    name: "jq",
    install: "sudo apt install jq (Debian/Ubuntu/WSL) or brew install jq (macOS)",
  },
];

const missing = REQUIRED_TOOLS.filter(({ name }) => {
  try {
    execFileSync(name, ["--version"], { stdio: "ignore" });
    return false;
  } catch {
    return true;
  }
});
if (missing.length > 0) {
  console.error("Mutation testing needs tools that are not installed:\n");
  for (const { name, install } of missing) console.error(`  - ${name}: ${install}`);
  process.exit(1);
}

/**
 * Git reports paths from the top of the repository, but `existsSync` resolves them from the
 * current directory. Resolve every path against this, or a run from a subdirectory finds nothing
 * and reports "nothing to mutate": a false pass.
 */
const repoRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], {
  encoding: "utf8",
}).trim();

/**
 * The directories that hold code a test can reach. Everywhere else every mutant comes back
 * `NoCoverage`, which you already knew, and the run costs minutes to tell you.
 */
const TESTED_ROOTS = ["apps/website/app/", "packages/utils/src/"];

/**
 * Run git and return its output, one line per entry. A failure throws: a diff git could not
 * produce must stop the run, not read as "nothing changed" and pass. Pass `optional` only where a
 * failure is an answer, such as a ref that does not exist.
 */
function git(args: string[], { optional = false } = {}): string[] {
  try {
    return execFileSync("git", args, {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    })
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (error) {
    if (optional) return [];
    throw error;
  }
}

/** The merge base with `origin/main`, then `main`. Null means only uncommitted changes count. */
function findDiffBase(): string | null {
  for (const ref of ["origin/main", "main"]) {
    const [sha] = git(["merge-base", "HEAD", ref], { optional: true });
    if (sha) return sha;
  }
  return null;
}

function isSource(file: string): boolean {
  return /\.tsx?$/.test(file) && !/\.(test|d)\.tsx?$/.test(file) && !file.includes("/tests/");
}

function isTestFile(file: string): boolean {
  return /\.test\.tsx?$/.test(file) || file.includes("/tests/");
}

function isTested(file: string): boolean {
  return TESTED_ROOTS.some((root) => file.startsWith(root));
}

/** Every source file below a directory, as a path from the repository root. */
function walk(dir: string): string[] {
  return readdirSync(resolve(repoRoot, dir), { withFileTypes: true }).flatMap((entry) => {
    const child = join(dir, entry.name);
    if (entry.isDirectory()) return walk(child);
    return isSource(child) ? [child] : [];
  });
}

/** The files the arguments name, with a directory expanded to its contents. */
function namedFiles(args: string[]): string[] {
  return args.flatMap((arg) => {
    const absolute = resolve(repoRoot, arg);
    if (!existsSync(absolute)) {
      console.error(`No such file or directory: ${arg}`);
      process.exit(1);
    }
    return statSync(absolute).isDirectory() ? walk(arg) : [arg];
  });
}

/** A file to mutate, and the line ranges ("70-73") to limit it to. Null means every line. */
type Target = { file: string; lines: string[] | null };

/**
 * The lines your diff added or changed, file by file. `git diff -U0 <base>` compares the base with
 * the work tree, so one diff holds the committed, staged and unstaged changes. Each hunk header
 * (`@@ -a,b +start,count @@`) gives the new lines; a count of 0 only deletes, so it is skipped.
 */
function changedTargets(): Target[] {
  const base = findDiffBase();
  console.log(`Diffing against ${base ? base.slice(0, 7) : "HEAD (no main found)"}.\n`);
  const lines = new Map<string, string[]>();
  let file: string | null = null;
  for (const line of git(["diff", "-U0", "--no-color", base ?? "HEAD"])) {
    if (line.startsWith("+++ ")) {
      file = line === "+++ /dev/null" ? null : line.slice("+++ b/".length);
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!hunk || !file) continue;
    const start = Number(hunk[1]);
    const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
    if (count === 0) continue;
    lines.set(file, [...(lines.get(file) ?? []), `${start}-${start + count - 1}`]);
  }

  const untracked = git(["ls-files", "--others", "--exclude-standard"]);
  return [
    ...[...lines].map(([changed, ranges]) => ({ file: changed, lines: ranges })),
    ...untracked.map((added) => ({ file: added, lines: null })),
  ].filter((target) => existsSync(resolve(repoRoot, target.file))); // drop deletions
}

const args = process.argv.slice(2);
const fromDiff = args.length === 0;
const candidates: Target[] = fromDiff
  ? changedTargets()
  : namedFiles(args).map((file) => ({ file, lines: null }));

const targets = candidates
  .filter(({ file }) => isSource(file) && isTested(file))
  .sort((a, b) => a.file.localeCompare(b.file));

if (targets.length === 0) {
  console.log(
    fromDiff
      ? `No changed source files below ${TESTED_ROOTS.join(" or ")}. Nothing worth mutating.\n` +
          "Change a file there, or name what to mutate:\n\n" +
          "  vp run test:mutation apps/website/app/modules/theme\n"
      : `Nothing to mutate. Mutation testing covers ${TESTED_ROOTS.join(" and ")} only.\n`,
  );
  process.exit(0);
}

console.log(`Mutation testing against ${targets.length} file(s):`);
for (const { file, lines } of targets) {
  console.log(`  - ${file}${lines ? ` (lines ${lines.join(", ")})` : ""}`);
}
console.log();

// Stryker reads `file:70-73` as lines 70 to 73 of that file.
const mutate = targets.flatMap(({ file, lines }) =>
  lines ? lines.map((range) => `${file}:${range}`) : [file],
);

/**
 * Stryker's incremental cache reuses a mutant's old result when its source line is unchanged, even
 * if a test added on this branch now kills it: a stale "Survived" that sends you hunting for a gap
 * that is not there. When the branch touches a test, rerun every targeted mutant.
 */
const base = findDiffBase() ?? "HEAD";
const changedTests = [
  ...git(["diff", "--name-only", base]),
  ...git(["ls-files", "--others", "--exclude-standard"]),
].filter(isTestFile);
const force = changedTests.length > 0;
if (force) {
  console.log(`Test files changed (${changedTests.length}), so ignoring the incremental cache.\n`);
}

// Pass the list as one argument, not through a shell, so a path with a space or a shell character
// cannot change the command.
try {
  const stryker = [
    "exec",
    "stryker",
    "run",
    "--mutate",
    mutate.join(","),
    ...(force ? ["--force"] : []),
  ];
  execFileSync("pnpm", stryker, {
    cwd: repoRoot,
    stdio: "inherit",
  });
} catch (error) {
  const status = (error as { status?: number }).status;
  process.exit(typeof status === "number" ? status : 1);
}
