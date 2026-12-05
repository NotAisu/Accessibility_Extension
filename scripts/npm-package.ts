// Writes the npm package of the command line (#79) to out/npm from the bundle: the launcher that checks the Node
// version (#192), the CLI, the worker and the engine chunks it loads, the JSON Schema of its output and the notices.
// Every dependency is bundled, so it has none.
//   npm run bundle && npx ts-node scripts/npm-package.ts && npm publish out/npm --provenance
import * as fs from 'fs';
import * as path from 'path';

export interface RootManifest {
    name: string;
    version: string;
    license: string;
    repository?: unknown;
    homepage?: string;
    engines?: { node?: string };
}

export function buildNpmManifest(manifest: RootManifest) {
    return {
        name: manifest.name,
        version: manifest.version,
        mcpName: 'io.github.NotAisu/allyward',
        description: 'Check HTML, React, Vue, Svelte, Angular and Astro code against WCAG 2.2 AA from the command line',
        license: manifest.license,
        homepage: manifest.homepage ?? 'https://github.com/NotAisu/allyward#readme',
        repository: manifest.repository,
        keywords: [
            'accessibility', 'a11y', 'wcag', 'wcag-2-2',
            'mcp', 'mcp-server', 'agent-skills', 'linter',
            'html', 'react', 'vue', 'svelte', 'angular', 'astro'
        ],
        type: 'module',
        bin: { allyward: 'cli.mjs' },
        exports: { './schema/check-result.v1.json': './schema/check-result.v1.json' },
        // No engines: cli.mjs checks the Node version itself (#192)
        files: ['cli.mjs', 'main.mjs', 'worker.mjs', 'chunks', 'schema', 'LICENSE', 'THIRD-PARTY-NOTICES.txt', 'README.md']
    };
}

function main(): void {
    const root = path.join(__dirname, '..');
    const out = path.join(root, 'out', 'npm');
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8')) as RootManifest;

    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(path.join(out, 'schema'), { recursive: true });
    fs.cpSync(path.join(root, 'dist', 'chunks'), path.join(out, 'chunks'), { recursive: true });
    fs.copyFileSync(path.join(root, 'dist', 'worker.mjs'), path.join(out, 'worker.mjs'));
    fs.copyFileSync(path.join(root, 'dist', 'cli.mjs'), path.join(out, 'main.mjs'));
    fs.copyFileSync(path.join(root, 'scripts', 'npm-launcher.mjs'), path.join(out, 'cli.mjs'));
    fs.chmodSync(path.join(out, 'cli.mjs'), 0o755);
    fs.copyFileSync(path.join(root, 'schema', 'check-result.v1.json'), path.join(out, 'schema', 'check-result.v1.json'));
    for (const file of ['LICENSE', 'dist/THIRD-PARTY-NOTICES.txt']) fs.copyFileSync(path.join(root, file), path.join(out, path.basename(file)));
    fs.writeFileSync(path.join(out, 'README.md'), [
        '# allyward',
        '',
        'The command line of [Allyward](https://github.com/NotAisu/allyward): the same WCAG 2.2 AA Check as the VS Code extension, for commit hooks, CI and coding agents. No network, no AI; your code is parsed, never run.',
        '',
        '```sh',
        'npx allyward check            # the repository',
        'npx allyward check --staged   # what is about to be committed',
        'npx allyward explain image-alt',
        'npx allyward mcp              # an MCP server over stdio for coding agents: the Check, rule docs and the Skill',
        '```',
        '',
        'Run `npx allyward --help` for every option and exit code. The JSON output follows `schema/check-result.v1.json`.',
        ''
    ].join('\n'));
    fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify(buildNpmManifest(manifest), null, 2) + '\n');
    console.log(`Wrote ${path.relative(root, out)} (${manifest.name}@${manifest.version})`);
}

if (require.main === module) {
    main();
}
