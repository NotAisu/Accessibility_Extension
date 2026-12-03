import * as vscode from 'vscode';
import { buildTheme, MAX_STYLESHEET_BYTES, MAX_STYLESHEETS, STYLESHEET_EXTENSIONS, type Theme } from './core/theme';

// The Theme of each workspace folder's stylesheets (#38), read as data like the command line reads them: rebuilt when a
// stylesheet changes, so open files are checked again against the new values

const PATTERN = `**/*{${STYLESHEET_EXTENSIONS.join(',')}}`;
// Installed dependencies and dot folders are not the project's theme, as in the command line's file list
const EXCLUDE = '{**/node_modules/**,**/.*/**}';
const EXCLUDED = /[\\/](node_modules|\.[^\\/]*)[\\/]/;
const REBUILD_DELAY_MS = 500;

export class WorkspaceThemes implements vscode.Disposable {
    private readonly themes = new Map<string, Theme | undefined>();
    private readonly changed = new vscode.EventEmitter<void>();
    private readonly watcher = vscode.workspace.createFileSystemWatcher(PATTERN);
    private readonly folders: vscode.Disposable;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private generation = 0;
    /** Fires once the Themes were rebuilt after a stylesheet changed. */
    readonly onDidChange = this.changed.event;

    constructor(private readonly log: vscode.LogOutputChannel) {
        const rebuild = (uri?: vscode.Uri) => {
            // An install in node_modules changes no stylesheet of the project
            if (uri && EXCLUDED.test(uri.path)) return;
            clearTimeout(this.timer);
            this.timer = setTimeout(() => void this.build().then(() => this.changed.fire()), REBUILD_DELAY_MS);
        };
        this.watcher.onDidChange(rebuild);
        this.watcher.onDidCreate(rebuild);
        this.watcher.onDidDelete(rebuild);
        this.folders = vscode.workspace.onDidChangeWorkspaceFolders(() => rebuild());
    }

    /** Reads every workspace folder's stylesheets; checks before it ends go without a Theme. */
    async build(): Promise<void> {
        const generation = ++this.generation;
        const built = new Map<string, Theme | undefined>();
        for (const folder of vscode.workspace.workspaceFolders ?? []) {
            try {
                built.set(folder.uri.toString(), await themeOf(folder));
            } catch (error) {
                this.log.warn(`The stylesheets of a workspace folder could not be read: ${error instanceof Error ? error.name : 'error'}`);
            }
        }
        // A newer build started meanwhile has the newer files
        if (generation !== this.generation) return;
        this.themes.clear();
        for (const [folder, theme] of built) this.themes.set(folder, theme);
    }

    /** Whether any workspace folder has stylesheets. */
    any(): boolean {
        return [...this.themes.values()].some(theme => theme !== undefined);
    }

    /** The Theme of the file's workspace folder; for code without a file, the only folder's. */
    of(uri: vscode.Uri | undefined): Theme | undefined {
        const folders = vscode.workspace.workspaceFolders ?? [];
        const folder = uri ? vscode.workspace.getWorkspaceFolder(uri) : folders.length === 1 ? folders[0] : undefined;
        return folder ? this.themes.get(folder.uri.toString()) : undefined;
    }

    dispose(): void {
        clearTimeout(this.timer);
        this.watcher.dispose();
        this.folders.dispose();
        this.changed.dispose();
    }
}

async function themeOf(folder: vscode.WorkspaceFolder): Promise<Theme | undefined> {
    const uris = await vscode.workspace.findFiles(new vscode.RelativePattern(folder, PATTERN), EXCLUDE, MAX_STYLESHEETS);
    const sheets: { file: string; text: string }[] = [];
    for (const uri of uris) {
        const stat = await vscode.workspace.fs.stat(uri);
        // A symlink may point out of the workspace, so only regular files are read, as on the command line
        if (stat.type !== vscode.FileType.File || stat.size > MAX_STYLESHEET_BYTES) continue;
        sheets.push({ file: vscode.workspace.asRelativePath(uri, false), text: new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)) });
    }
    return sheets.length > 0 ? buildTheme(sheets) : undefined;
}
