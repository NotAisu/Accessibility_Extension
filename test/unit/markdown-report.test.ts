import * as assert from 'assert';
import { markdownReport, type ReportInput } from '../../src/core/report';

const at = (line: number) => ({ start: { line } });

const INPUT: ReportInput = {
    project: 'shop',
    date: new Date('2026-12-01T23:30:00Z'),
    version: '1.0.0',
    files: [{
        file: 'src/Chart.vue',
        languageId: 'vue',
        status: 'checked',
        ignored: 2,
        findings: [
            { ruleId: 'vuejs-accessibility/alt-text', criteria: ['1.1.1'], severity: 'error', message: 'img elements must have an alt attribute', range: at(2), baselined: false },
            { ruleId: 'vuejs-accessibility/form-control-has-label', criteria: ['4.1.2', '1.3.1'], severity: 'warning', message: 'Each form element must have a label', range: at(9), baselined: true }
        ],
        needsReview: [
            { criterion: '1.4.3', reason: 'Text color contrast cannot be computed from the source' },
            { criterion: '2.4.4', reason: 'Likely failure, verify: Links need text', ruleId: 'vuejs-accessibility/anchor-has-content', range: at(5) }
        ]
    }, {
        file: 'index.html',
        languageId: 'html',
        status: 'checked',
        ignored: 0,
        findings: [{ ruleId: 'axe/image-alt', criteria: ['1.1.1'], severity: 'error', message: 'Images must have alternative text', range: at(1), baselined: false }],
        needsReview: []
    }, {
        file: 'src/Broken.svelte',
        languageId: 'svelte',
        status: 'failed',
        error: 'Parse error at 3:1',
        ignored: 0,
        findings: [],
        needsReview: []
    }]
};

const section = (report: string, heading: string) => {
    const start = report.indexOf(`\n## ${heading}\n`);
    assert.ok(start >= 0, `no section ${heading}`);
    const end = report.indexOf('\n## ', start + 1);
    return report.slice(start, end === -1 ? undefined : end);
};

describe('Markdown report', () => {
    it('opens with the project, date, version, files checked and the coverage statement, claiming no conformance', () => {
        const report = markdownReport(INPUT);

        assert.match(report, /^# Allyward Check report: shop\n/);
        assert.ok(report.includes('This report lists what Allyward\'s automated Check found. Automated checking covers only part of WCAG 2.2 AA: 11 of 55 criteria are checked in code, with a Proven rule in at least one language, and 2 more give Needs Review only; the rest need a browser audit or a person. It does not establish WCAG conformance or legal compliance and does not replace an audit.'));
        assert.ok(report.includes('| Date | 2026-12-01 |'));
        assert.ok(report.includes('| Allyward version | 1.0.0 |'));
        assert.ok(report.includes('| Files checked | 2 |'));
        assert.doesNotMatch(report.replace(/It does not establish WCAG conformance or legal compliance/, ''), /conform|complian/i);
    });

    it('counts Findings by severity, baselined and ignored Findings, Needs Review and files not checked', () => {
        const summary = section(markdownReport(INPUT), 'Summary');

        assert.ok(summary.includes('- 3 Findings: 2 errors, 1 warning, 0 information'), summary);
        assert.ok(summary.includes('- 1 baselined Finding'), summary);
        assert.ok(summary.includes('- 2 ignored Findings'), summary);
        assert.ok(summary.includes('- 2 Needs Review entries'), summary);
        assert.ok(summary.includes('- 1 file could not be checked'), summary);
    });

    it('groups Findings by their first WCAG criterion in WCAG order, each with file:line, rule and message', () => {
        const findings = section(markdownReport(INPUT), 'Findings');

        assert.deepStrictEqual(findings.match(/^### .*/gm), ['### 1.1.1 Non-text Content', '### 4.1.2 Name, Role, Value']);
        const nonText = findings.slice(0, findings.indexOf('### 4.1.2'));
        assert.ok(nonText.indexOf('`index.html:1`') < nonText.indexOf('`src/Chart.vue:2`'), 'sorted by file and line');
        assert.ok(nonText.includes('| `src/Chart.vue:2` | error | `vuejs-accessibility/alt-text` | img elements must have an alt attribute |'), nonText);
        assert.ok(findings.includes('| `src/Chart.vue:9` | warning, baselined | `vuejs-accessibility/form-control-has-label` | Each form element must have a label (also WCAG 1.3.1) |'), findings);
    });

    it('lists Needs Review in its own section, marked as not Findings, and keeps it out of the Findings', () => {
        const report = markdownReport(INPUT);
        const needsReview = section(report, 'Needs Review (not Findings)');

        assert.ok(needsReview.includes('the Check cannot decide them from source code alone'), needsReview);
        assert.deepStrictEqual(needsReview.match(/^### .*/gm), ['### 1.4.3 Contrast (Minimum)', '### 2.4.4 Link Purpose (In Context)']);
        assert.ok(needsReview.includes('| `src/Chart.vue` |  | Text color contrast cannot be computed from the source |'), needsReview);
        assert.ok(needsReview.includes('| `src/Chart.vue:5` | `vuejs-accessibility/anchor-has-content` | Likely failure, verify: Links need text |'), needsReview);
        assert.ok(!section(report, 'Findings').includes('anchor-has-content'));
    });

    it('states the ignored Findings and names the files that could not be checked', () => {
        const report = markdownReport(INPUT);

        assert.ok(section(report, 'Ignored Findings').includes('2 Findings are ignored by an `allyward-ignore` comment and not listed.'));
        assert.ok(section(report, 'Files not checked').includes('| `src/Broken.svelte` | Parse error at 3:1 |'));
    });

    it('ends with every WCAG 2.2 A and AA criterion, its Layer and, for the Check, its proof status per language', () => {
        const coverage = section(markdownReport(INPUT), 'WCAG 2.2 AA coverage');
        const rows = coverage.split('\n').filter(line => line.startsWith('| ['));

        assert.strictEqual(rows.length, 55);
        assert.ok(rows.includes('| [1.2.1 Audio-only and Video-only (Prerecorded)](https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded) | A | Person |  |'), rows[1]);
        assert.ok(rows.includes('| [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) | AA | Browser audit |  |'));
        assert.ok(rows.includes('| [3.3.2 Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions) | A | AI Review |  |'));
        assert.match(rows[0], /^\| \[1\.1\.1 Non-text Content\]\(https:\/\/www\.w3\.org\/WAI\/WCAG22\/Understanding\/non-text-content\) \| A \| Check \| Proven in HTML, /);
        assert.ok(rows.filter(row => row.includes('| Check |')).every(row => /\| (Proven in|No Proven rule yet)/.test(row)));
        assert.ok(rows.filter(row => !row.includes('| Check |')).every(row => row.endsWith('|  |')));
    });

    it('escapes Markdown in messages, so markup and table syntax stay text', () => {
        const report = markdownReport({ ...INPUT, files: [{
            file: 'a|b.html', languageId: 'html', status: 'checked', ignored: 0, needsReview: [],
            findings: [{ ruleId: 'axe/x', criteria: ['4.1.2'], severity: 'error', message: '<button> needs a *name* | [label](x)\nsecond line', range: at(3), baselined: false }]
        }] });

        assert.ok(report.includes('| `a\\|b.html:3` | error | `axe/x` | \\<button\\> needs a \\*name\\* \\| \\[label\\](x) second line |'), report);
    });
});
