// The files the Check analyses, by extension: shared by the editor's workspace Check and the command line

// The VS Code language id of a file the Check analyses, by its extension, since files that are not open have none
const LANGUAGE_OF_EXTENSION: Record<string, string> = {
    html: 'html',
    htm: 'html',
    vue: 'vue',
    svelte: 'svelte',
    jsx: 'javascriptreact',
    tsx: 'typescriptreact',
    astro: 'astro',
    ts: 'typescript'
};

/** The glob of every file the workspace Check may analyse. */
export const WORKSPACE_GLOB = `**/*.{${Object.keys(LANGUAGE_OF_EXTENSION).join(',')}}`;

/** The VS Code language id of the file at `path`, or undefined for a file the Check never analyses. */
export function workspaceLanguageId(path: string): string | undefined {
    const extension = /\.([^./]+)$/.exec(path)?.[1].toLowerCase();
    return extension === undefined ? undefined : LANGUAGE_OF_EXTENSION[extension];
}
