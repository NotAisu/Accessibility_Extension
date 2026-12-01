// npx ts-node scripts/plugin-repo.ts <dir>: writes the Claude Code plugin into <dir>, a checkout of NotAisu/allyward-plugin.
// Plugin directories take a repository of at most 10,000 files and this one holds the ground truth, so the plugin also
// lives in that small repository (#113). The release workflow runs this for every release; everything but .git is replaced.
import * as fs from 'fs';
import * as path from 'path';

const root = path.join(__dirname, '..');
export const PLUGIN_FILES = ['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', '.claude-plugin/icon.png', '.mcp.json', 'skills', 'LICENSE'];

export const pluginReadme = (version: string): string => `# Allyward plugin for Claude Code

Checks HTML, React, Vue, Svelte, Angular and Astro code against WCAG 2.2 AA with Allyward's deterministic Check and a
verified fix loop. The plugin adds the Allyward MCP server (\`npx -y allyward@${version} mcp\`) and the \`allyward\` and
\`allyward-browser-audit\` Skills. The Check runs on your machine; your code is not sent anywhere.

\`\`\`
/plugin install allyward --marketplace NotAisu/allyward-plugin
\`\`\`

This repository is a copy of the plugin in [NotAisu/allyward](https://github.com/NotAisu/allyward), written by each
release. Report issues and send changes there. Website: https://notaisu.github.io/allyward/
`;

export function writePluginRepo(target: string): void {
    for (const entry of fs.readdirSync(target)) {
        if (entry !== '.git') fs.rmSync(path.join(target, entry), { recursive: true, force: true });
    }
    for (const file of PLUGIN_FILES) {
        fs.cpSync(path.join(root, file), path.join(target, file), { recursive: true });
    }
    const { version } = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin', 'plugin.json'), 'utf-8')) as { version: string };
    fs.writeFileSync(path.join(target, 'README.md'), pluginReadme(version));
}

if (require.main === module) {
    const target = process.argv[2];
    if (!target || !fs.existsSync(target)) {
        console.error('Usage: npx ts-node scripts/plugin-repo.ts <existing dir>');
        process.exit(1);
    }
    writePluginRepo(target);
    console.log(`Wrote the plugin to ${target}`);
}
