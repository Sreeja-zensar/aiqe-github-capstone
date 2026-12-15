/**
 * Converts reports/results.json (Playwright JSON reporter) into a Markdown
 * table and appends it to the GitHub Actions job summary.
 * Only test titles and outcomes are written - no request data, no secrets.
 */
import fs from 'node:fs';
import path from 'node:path';

interface JsonSpec {
  title: string;
  tests: Array<{ projectName: string; results: Array<{ status: string; duration: number }> }>;
}
interface JsonSuite {
  title: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}
interface JsonReport {
  stats: { expected: number; unexpected: number; skipped: number; flaky: number; duration: number };
  suites: JsonSuite[];
}

const reportPath = path.resolve(process.argv[2] ?? 'reports/results.json');
const title = process.argv[3] ?? 'Playwright results';

function collect(suite: JsonSuite, parents: string[], rows: string[]): void {
  const trail = suite.title ? [...parents, suite.title] : parents;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const last = t.results.at(-1);
      const status = last?.status ?? 'skipped';
      const icon = status === 'passed' ? '✅' : status === 'skipped' ? '⏭️' : '❌';
      const retried = t.results.length > 1 ? ` (attempts: ${t.results.length})` : '';
      rows.push(`| ${icon} ${status}${retried} | ${t.projectName} | ${[...trail.slice(1), spec.title].join(' › ')} |`);
    }
  }
  for (const child of suite.suites ?? []) collect(child, trail, rows);
}

if (!fs.existsSync(reportPath)) {
  console.log(`No report at ${reportPath} - nothing to summarise.`);
  process.exit(0);
}

const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as JsonReport;
const rows: string[] = [];
report.suites.forEach((suite) => collect(suite, [], rows));

const { expected, unexpected, skipped, flaky, duration } = report.stats;
const markdown = [
  `## ${title}`,
  '',
  `**Passed:** ${expected} &nbsp; **Failed:** ${unexpected} &nbsp; **Flaky:** ${flaky} &nbsp; **Skipped:** ${skipped} &nbsp; **Duration:** ${(duration / 1000).toFixed(1)}s`,
  '',
  '| Result | Project | Test |',
  '|---|---|---|',
  ...rows,
  '',
].join('\n');

const summaryFile = process.env.GITHUB_STEP_SUMMARY;
if (summaryFile) {
  fs.appendFileSync(summaryFile, markdown);
} else {
  console.log(markdown);
}
