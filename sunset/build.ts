// Builds the final versions of the old Allyproof listings (#164) into out/sunset-dist: the npm stub allyproof@1.0.0 as a
// tarball and the VS Code stub aisu.allyproof@1.0.0 as a VSIX. Publishing them is a manual step (runbook on #164).
//   npx ts-node sunset/build.ts
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const sunset = __dirname;
const root = path.join(sunset, '..');

export interface SunsetBuild {
    npmTarball: string;
    vsix: string;
}

export function buildSunset(outDir: string): SunsetBuild {
    const npmDir = path.join(outDir, 'npm');
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.cpSync(path.join(sunset, 'npm'), npmDir, { recursive: true });
    fs.copyFileSync(path.join(sunset, 'notice.txt'), path.join(npmDir, 'notice.txt'));
    fs.copyFileSync(path.join(root, 'LICENSE'), path.join(npmDir, 'LICENSE'));
    const packed = execFileSync('npm', ['pack', '--json', '--pack-destination', outDir], { cwd: npmDir, encoding: 'utf-8' });
    const [{ filename }] = JSON.parse(packed) as { filename: string }[];

    const vscodeDir = path.join(outDir, 'vscode');
    fs.cpSync(path.join(sunset, 'vscode'), vscodeDir, { recursive: true });
    fs.copyFileSync(path.join(root, 'LICENSE'), path.join(vscodeDir, 'LICENSE'));
    fs.copyFileSync(path.join(root, 'media', 'icon.png'), path.join(vscodeDir, 'icon.png'));
    const vsix = path.join(outDir, 'allyproof-1.0.0.vsix');
    execFileSync(process.execPath, [require.resolve('@vscode/vsce/vsce'), 'package', '--no-dependencies', '--out', vsix], { cwd: vscodeDir, stdio: 'pipe' });

    return { npmTarball: path.join(outDir, filename), vsix };
}

if (require.main === module) {
    const built = buildSunset(path.join(root, 'out', 'sunset-dist'));
    console.log(`Wrote ${path.relative(root, built.npmTarball)} and ${path.relative(root, built.vsix)}`);
}
