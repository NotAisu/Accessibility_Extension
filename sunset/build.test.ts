import * as assert from 'assert';
import { execFileSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import { createRequire } from 'module';
import * as os from 'os';
import * as path from 'path';
import { buildSunset, SunsetBuild } from './build';

const notice = fs.readFileSync(path.join(__dirname, 'notice.txt'), 'utf-8').trim();

describe('sunset stubs (#164)', function () {
    this.timeout(120000);
    let built: SunsetBuild;
    let npmPackage: string;
    let vsix: string;

    before(() => {
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'allyproof-sunset-'));
        built = buildSunset(path.join(tmp, 'out'));
        npmPackage = path.join(tmp, 'npm-unpacked');
        fs.mkdirSync(npmPackage);
        execFileSync('tar', ['-xzf', built.npmTarball, '-C', npmPackage]);
        npmPackage = path.join(npmPackage, 'package');
        vsix = path.join(tmp, 'vsix-unpacked');
        fs.mkdirSync(vsix);
        execFileSync('unzip', ['-q', built.vsix, '-d', vsix]);
    });

    describe('npm allyproof@1.0.0', () => {
        it('is a dependency-free package with only the allyproof bin, no mcpName and only the notice files', () => {
            assert.strictEqual(path.basename(built.npmTarball), 'allyproof-1.0.0.tgz');
            const manifest = JSON.parse(fs.readFileSync(path.join(npmPackage, 'package.json'), 'utf-8')) as Record<string, unknown>;
            assert.strictEqual(manifest.name, 'allyproof');
            assert.strictEqual(manifest.version, '1.0.0');
            assert.deepStrictEqual(manifest.bin, { allyproof: 'cli.mjs' });
            for (const field of ['mcpName', 'dependencies', 'optionalDependencies', 'peerDependencies', 'scripts']) {
                assert.ok(!(field in manifest), `${field} must not be set`);
            }
            assert.deepStrictEqual(fs.readdirSync(npmPackage).sort(), ['LICENSE', 'README.md', 'cli.mjs', 'notice.txt', 'package.json']);
        });

        it('has a README that only says where the tool moved', () => {
            const readme = fs.readFileSync(path.join(npmPackage, 'README.md'), 'utf-8');
            assert.ok(readme.includes(notice), readme);
            assert.ok(!readme.includes('allyproof check'), 'no usage of the old tool');
        });

        for (const args of [[], ['check'], ['mcp'], ['--version'], ['--help'], ['check', '--staged']]) {
            it(`\`allyproof ${args.join(' ')}\` prints the notice to stderr and exits 1`, () => {
                const run = spawnSync(process.execPath, [path.join(npmPackage, 'cli.mjs'), ...args], { encoding: 'utf-8' });
                assert.strictEqual(run.status, 1);
                assert.strictEqual(run.stdout, '');
                assert.strictEqual(run.stderr.trim(), notice);
            });
        }
    });

    describe('VSIX aisu.allyproof@1.0.0', () => {
        it('is renamed and packs aisu.allyward, with no contributions', () => {
            assert.strictEqual(path.basename(built.vsix), 'allyproof-1.0.0.vsix');
            const manifest = JSON.parse(fs.readFileSync(path.join(vsix, 'extension', 'package.json'), 'utf-8')) as Record<string, unknown>;
            assert.strictEqual(`${String(manifest.publisher)}.${String(manifest.name)}`, 'aisu.allyproof');
            assert.strictEqual(manifest.version, '1.0.0');
            assert.strictEqual(manifest.displayName, 'Allyproof (renamed to Allyward)');
            assert.deepStrictEqual(manifest.extensionPack, ['aisu.allyward']);
            for (const field of ['contributes', 'extensionDependencies', 'dependencies']) {
                assert.ok(!(field in manifest), `${field} must not be set`);
            }
        });

        it('has a README that only explains the move', () => {
            const readme = fs.readFileSync(path.join(vsix, 'extension', 'readme.md'), 'utf-8');
            assert.ok(readme.includes(notice), readme);
        });

        it('says once, on its first activation, that Allyproof is now Allyward and can be uninstalled', () => {
            const extensionDir = path.join(vsix, 'extension');
            const fakeVscode = path.join(extensionDir, 'node_modules', 'vscode');
            fs.mkdirSync(fakeVscode, { recursive: true });
            fs.writeFileSync(path.join(fakeVscode, 'index.js'),
                'exports.shown = []; exports.window = { showInformationMessage: async (message) => { exports.shown.push(message); } };');
            const load = createRequire(__filename);
            const shown = (load(fakeVscode) as { shown: string[] }).shown;
            const extension = load(path.join(extensionDir, 'extension.js')) as { activate(context: unknown): void };
            const state = new Map<string, unknown>();
            const context = { globalState: { get: (key: string) => state.get(key), update: (key: string, value: unknown) => { state.set(key, value); return Promise.resolve(); } } };

            extension.activate(context);
            extension.activate(context);

            assert.deepStrictEqual(shown, ['Allyproof is now Allyward; you can uninstall Allyproof.']);
        });
    });
});
