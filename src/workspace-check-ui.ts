import * as vscode from 'vscode';
import type { CheckDiagnostics } from './check-diagnostics';
import type { EditorBaseline } from './editor-baseline';
import type { FindingsTree } from './findings-tree';
import { markdownReport } from './core/report';
import { WORKSPACE_GLOB } from './core/languages';
import { positionAtIn } from './text-positions';
import { checkForReport, Gitignore, ignoredFiles, ShownOutcome, WorkspaceCheck, WorkspaceFile, WorkspaceCheckSummary } from './workspace-check';

/**
 * The "Check Workspace" command (#34): checks every supported file that `files.exclude` and `.gitignore` leave, in
 * the analysis worker, with cancellable progress. Its Findings fill the Findings tree only; diagnostics stay with
 * the open files, so the Problems panel never fills with files nobody opened.
 */
export class WorkspaceCheckCommand {
    private readonly workspace: WorkspaceCheck;
    private running: Promise<void> | undefined;
    // The last finished Check per file with the text it read, filtered again when the baseline changes; replaced by
    // every newer Check or showing, so only the latest one lands
    private readonly lastOutcomes = new Map<string, { file: WorkspaceFile; text: string; outcome: ShownOutcome }>();

    constructor(private readonly check: CheckDiagnostics, private readonly tree: FindingsTree, private readonly log: vscode.LogOutputChannel, private readonly baseline: EditorBaseline) {
        this.workspace = new WorkspaceCheck({
            read: async file => new TextDecoder().decode(await vscode.workspace.fs.readFile(vscode.Uri.parse(file.uri))),
            options: file => check.optionsFor(vscode.Uri.parse(file.uri)),
            check: (file, document) => check.checkFile(vscode.Uri.parse(file.uri), document),
            report: (file, text, outcome) => this.show(file, text, outcome),
            remove: uri => {
                this.lastOutcomes.delete(uri);
                this.tree.deleteCheck(vscode.Uri.parse(uri));
            }
        });
    }

    /** Shows the workspace Check's files again, after the baseline or the setting that hides baselined Findings changed. */
    async baselineChanged(): Promise<void> {
        for (const { file, text, outcome } of [...this.lastOutcomes.values()]) {
            // An open file's own Check shows it
            if (this.check.shows(vscode.Uri.parse(file.uri))) continue;
            await this.show(file, text, outcome);
        }
    }

    private async show(file: WorkspaceFile, text: string, outcome: ShownOutcome): Promise<void> {
        const uri = vscode.Uri.parse(file.uri);
        if (outcome.status === 'paused') {
            this.lastOutcomes.delete(file.uri);
            return this.tree.setPaused(uri, outcome.reason);
        }
        const shown = { file, text, outcome };
        this.lastOutcomes.set(file.uri, shown);
        // Findings the committed baseline covers stay hidden in the tree (#39)
        const result = await this.baseline.shown(uri, text, outcome.result);
        if (this.lastOutcomes.get(file.uri) !== shown) return;
        this.tree.setCheck({ uri, positionAt: positionAtIn(text) }, result);
    }

    /** Runs the workspace Check; while one runs, invoking it again only shows its progress. */
    run(): Promise<void> {
        this.running ??= this.checkWorkspace().finally(() => this.running = undefined);
        return this.running;
    }

    /**
     * "Export Check Report" (#40): checks every supported file of the workspace, open files as they are in their editor,
     * and opens the Markdown report as a new untitled document.
     */
    async exportReport(version: string): Promise<void> {
        if (!vscode.workspace.workspaceFolders?.length) {
            void vscode.window.showInformationMessage('Open a folder to report on its files.');
            return;
        }
        const files = await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Allyward: Checking workspace for the report',
            cancellable: true
        }, async (progress, token) => {
            progress.report({ message: 'Finding files…' });
            const listed = await workspaceFiles(token);
            let reported = 0;
            return checkForReport(listed, {
                read: async file => vscode.workspace.textDocuments.find(document => document.uri.toString() === file.uri)?.getText()
                    ?? new TextDecoder().decode(await vscode.workspace.fs.readFile(vscode.Uri.parse(file.uri))),
                check: (file, document) => this.check.checkFile(vscode.Uri.parse(file.uri), document),
                relative: file => vscode.workspace.asRelativePath(vscode.Uri.parse(file.uri)),
                // The report splits new and baselined Findings like the command line, whatever the editor hides (#39)
                baselined: (file, text, findings) => this.baseline.covered(vscode.Uri.parse(file.uri), text, findings)
            }, {
                progress: (done, total) => {
                    const percent = total === 0 ? 100 : Math.floor(done / total * 100);
                    progress.report({ message: `${done} of ${total} files`, increment: percent - reported });
                    reported = percent;
                },
                cancelled: () => token.isCancellationRequested
            });
        });
        if (!files) return;
        const content = markdownReport({ project: vscode.workspace.name ?? 'Workspace', date: new Date(), version, files });
        await vscode.window.showTextDocument(await vscode.workspace.openTextDocument({ language: 'markdown', content }));
    }

    /** Whether the workspace Check shows results for the file, which then stay in the tree once its editor closes. */
    covers(uri: vscode.Uri): boolean {
        return this.workspace.covers(uri.toString());
    }

    /** A file whose editor closed shows its text on disk again, which may differ from the unsaved text last checked. */
    async closed(uri: vscode.Uri): Promise<void> {
        if (!this.covers(uri)) return;
        await this.workspace.recheck({ uri: uri.toString(), path: uri.path });
    }

    private async checkWorkspace(): Promise<void> {
        if (!vscode.workspace.workspaceFolders?.length) {
            void vscode.window.showInformationMessage('Open a folder to check its files.');
            return;
        }
        void vscode.commands.executeCommand('allyward.findings.focus');
        const summary = await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Allyward: Checking workspace',
            cancellable: true
        }, async (progress, token) => {
            progress.report({ message: 'Finding files…' });
            const files = await workspaceFiles(token);
            let reported = 0;
            return this.workspace.run(files, {
                isOpen: uri => vscode.workspace.textDocuments.some(document => document.uri.toString() === uri),
                progress: (done, total) => {
                    const percent = total === 0 ? 100 : Math.floor(done / total * 100);
                    progress.report({ message: `${done} of ${total} files`, increment: percent - reported });
                    reported = percent;
                },
                cancelled: () => token.isCancellationRequested
            });
        });
        this.log.info(summaryLine(summary));
    }
}

// Every supported file of the workspace that `files.exclude` (findFiles's default exclude) and `.gitignore` leave
async function workspaceFiles(token: vscode.CancellationToken): Promise<WorkspaceFile[]> {
    const [candidates, gitignoreUris] = await Promise.all([
        vscode.workspace.findFiles(WORKSPACE_GLOB, undefined, undefined, token),
        vscode.workspace.findFiles('**/.gitignore', undefined, undefined, token)
    ]);
    const gitignores = await Promise.all(gitignoreUris.map(async (uri): Promise<Gitignore> => ({
        dir: uri.path.slice(0, -'/.gitignore'.length),
        content: new TextDecoder().decode(await vscode.workspace.fs.readFile(uri))
    })));
    const ignored = ignoredFiles(gitignores);
    return candidates
        .filter(uri => !ignored(uri.path))
        .map(uri => ({ uri: uri.toString(), path: uri.path }))
        .sort((a, b) => a.path.localeCompare(b.path));
}

function summaryLine({ files, checked, unchanged, paused, cancelled }: WorkspaceCheckSummary): string {
    return `Workspace Check ${cancelled ? 'cancelled' : 'done'}: ${files} files, ${checked} checked, ${unchanged} unchanged, ${paused} paused`;
}
