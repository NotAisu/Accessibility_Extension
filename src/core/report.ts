import type { Severity } from './analysis';
import { buildCoverageMap, LANGUAGE_LABELS, type CoverageRow } from './coverage';
import { criterionName, TARGET_CRITERIA } from './wcag';

// The Markdown report of a Check (#40), shared by `allyward check --format markdown` and the editor's Export Check Report:
// deterministic, from the Check result and the bundled Coverage map, with no AI Review results.

export interface ReportFinding {
    ruleId: string;
    criteria: string[];
    severity: Severity;
    message: string;
    /** `line` is 1-based. */
    range: { start: { line: number } };
    baselined: boolean;
}

export interface ReportNeedsReview {
    criterion: string;
    reason: string;
    ruleId?: string;
    range?: { start: { line: number } };
}

export interface ReportFile {
    /** Project-relative path with forward slashes. */
    file: string;
    languageId: string;
    status: 'checked' | 'failed';
    error?: string;
    findings: ReportFinding[];
    needsReview: ReportNeedsReview[];
    /** Findings an ignore comment drops. */
    ignored: number;
}

export interface ReportInput {
    project: string;
    /** The report's date, written as its UTC calendar day. */
    date: Date;
    version: string;
    files: ReportFile[];
}

export function markdownReport(input: ReportInput): string {
    const coverage = buildCoverageMap();
    const check = coverage.filter(row => row.layer === 'Check');
    const inCode = check.filter(row => row.provenRules.length > 0).length;
    const checked = input.files.filter(file => file.status === 'checked');
    const ignored = input.files.reduce((sum, file) => sum + file.ignored, 0);
    const lines = [
        `# Allyward Check report: ${escape(input.project)}`,
        '',
        `> This report lists what Allyward's automated Check found. Automated checking covers only part of WCAG 2.2 AA: ${inCode} of ${coverage.length} criteria are checked in code, with a Proven rule in at least one language, and ${check.length - inCode} more give Needs Review only; the rest need a browser audit or a person. It does not establish WCAG conformance or legal compliance and does not replace an audit.`,
        '',
        '| | |',
        '| --- | --- |',
        `| Project | ${escape(input.project)} |`,
        `| Date | ${input.date.toISOString().slice(0, 10)} |`,
        `| Allyward version | ${escape(input.version)} |`,
        `| Files checked | ${checked.length} |`,
        '',
        ...summary(input.files, ignored),
        '',
        ...findingsSection(input.files),
        '',
        ...needsReviewSection(input.files),
        '',
        '## Ignored Findings',
        '',
        `${plural(ignored, 'Finding is', 'Findings are')} ignored by an \`allyward-ignore\` comment and not listed.`,
        ...notChecked(input.files),
        '',
        ...coverageSection(coverage)
    ];
    return lines.join('\n') + '\n';
}

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

function summary(files: ReportFile[], ignored: number): string[] {
    const findings = files.flatMap(file => file.findings);
    const bySeverity = (severity: Severity) => findings.filter(f => f.severity === severity).length;
    const failed = files.filter(file => file.status === 'failed').length;
    return [
        '## Summary',
        '',
        `- ${plural(findings.length, 'Finding')}: ${plural(bySeverity('error'), 'error')}, ${plural(bySeverity('warning'), 'warning')}, ${bySeverity('information')} information`,
        `- ${plural(findings.filter(f => f.baselined).length, 'baselined Finding')}`,
        `- ${plural(ignored, 'ignored Finding')}`,
        `- ${plural(files.reduce((sum, file) => sum + file.needsReview.length, 0), 'Needs Review entry', 'Needs Review entries')}`,
        ...failed ? [`- ${plural(failed, 'file')} could not be checked`] : []
    ];
}

function findingsSection(files: ReportFile[]): string[] {
    const rows = files.flatMap(file => file.findings.map(finding => ({ file: file.file, line: finding.range.start.line, criterion: finding.criteria[0], finding })));
    if (rows.length === 0) return ['## Findings', '', 'The Check found no Findings.'];
    return ['## Findings', '', ...byCriterion(rows, ['Location', 'Severity', 'Rule', 'Message'], ({ file, line, finding }) => [
        code(`${file}:${line}`),
        finding.baselined ? `${finding.severity}, baselined` : finding.severity,
        code(finding.ruleId),
        escape(finding.message) + (finding.criteria.length > 1 ? ` (also WCAG ${finding.criteria.slice(1).join(', ')})` : '')
    ])];
}

function needsReviewSection(files: ReportFile[]): string[] {
    const rows = files.flatMap(file => file.needsReview.map(entry => ({ file: file.file, line: entry.range?.start.line ?? 0, criterion: entry.criterion, entry })));
    return [
        '## Needs Review (not Findings)',
        '',
        'These are not Findings: the Check cannot decide them from source code alone, so a person, an AI Review or a browser audit has to verify each one.',
        ...rows.length ? ['', ...byCriterion(rows, ['Location', 'Rule', 'Reason'], ({ file, entry }) => [
            code(entry.range ? `${file}:${entry.range.start.line}` : file),
            entry.ruleId ? code(entry.ruleId) : '',
            escape(entry.reason)
        ])] : ['', 'The Check left nothing to review.']
    ];
}

function notChecked(files: ReportFile[]): string[] {
    const failed = files.filter(file => file.status === 'failed').sort((a, b) => compare(a.file, b.file));
    if (failed.length === 0) return [];
    return ['', '## Files not checked', '', '| File | Reason |', '| --- | --- |', ...failed.map(file => `| ${code(file.file)} | ${escape(file.error ?? 'unknown')} |`)];
}

function coverageSection(coverage: CoverageRow[]): string[] {
    const languages = Object.keys(LANGUAGE_LABELS);
    const proof = (row: CoverageRow) => {
        if (row.layer !== 'Check') return '';
        const proven = languages.filter(languageId => row.provenRules.some(rule => rule.languageId === languageId));
        const rest = languages.filter(languageId => !proven.includes(languageId)).map(languageId => LANGUAGE_LABELS[languageId]);
        if (proven.length === 0) return 'No Proven rule yet: Needs Review only';
        return `Proven in ${proven.map(languageId => LANGUAGE_LABELS[languageId]).join(', ')}${rest.length ? `; Needs Review only in ${rest.join(', ')}` : ''}`;
    };
    return [
        '## WCAG 2.2 AA coverage',
        '',
        'Every WCAG 2.2 level A and AA criterion (4.1.1 Parsing is obsolete) with the Layer that verifies it: the Check in code, an AI Review, a browser audit or a person. A Check criterion reports Findings only in the languages where it has a Proven rule; elsewhere its matches are Needs Review.',
        '',
        '| Criterion | Level | Layer | Check proof status per language |',
        '| --- | --- | --- | --- |',
        ...coverage.map(row => `| [${row.criterion} ${escape(row.name)}](${row.url}) | ${row.level} | ${row.layer} | ${proof(row)} |`)
    ];
}

/** A table per WCAG criterion, the criteria in WCAG order and the rows by file and line. */
function byCriterion<T extends { file: string; line: number; criterion: string }>(rows: T[], header: string[], cells: (row: T) => string[]): string[] {
    const order = (criterion: string) => {
        const index = TARGET_CRITERIA.indexOf(criterion);
        return index === -1 ? TARGET_CRITERIA.length : index;
    };
    const criteria = [...new Set(rows.map(row => row.criterion))].sort((a, b) => order(a) - order(b) || a.localeCompare(b));
    return criteria.flatMap(criterion => [
        `### ${criterion} ${escape(criterionName(criterion))}`,
        '',
        `| ${header.join(' | ')} |`,
        `| ${header.map(() => '---').join(' | ')} |`,
        ...rows.filter(row => row.criterion === criterion)
            .sort((a, b) => compare(a.file, b.file) || a.line - b.line)
            .map(row => `| ${cells(row).join(' | ')} |`),
        ''
    ]).slice(0, -1);
}

// By code unit, never by locale, so the report is the same on every machine
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

/** A code span in a table cell; a pipe would end the cell even inside it. */
function code(text: string): string {
    const content = text.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|');
    const fence = '`'.repeat(Math.max(0, ...[...content.matchAll(/`+/g)].map(m => m[0].length)) + 1);
    return fence.length > 1 ? `${fence} ${content} ${fence}` : `\`${content}\``;
}

/** Text as literal Markdown on one line, also inside a table cell. */
function escape(text: string): string {
    return text.replace(/\s*[\r\n]+\s*/g, ' ').replace(/[\\`*_[\]<>|#~&!]/g, char => `\\${char}`);
}
