import * as assert from 'assert';
import { baselinedIn, repositoryRootOf, type Baseline } from '../../src/core/baseline';

describe('baseline match of one file (#39)', () => {
    const text = '<main>\n  <img   src="a.png">\n  <img src="a.png">\n  <img src="b.png">\n</main>';
    const at = (needle: string, from = 0) => {
        const start = text.indexOf(needle, from);
        return { ruleId: 'axe/image-alt', range: { start, end: start + needle.length } };
    };
    const findings = [at('<img   src="a.png">'), at('<img src="a.png">'), at('<img src="b.png">')];
    const baseline: Baseline = {
        version: 1,
        findings: [
            { ruleId: 'axe/image-alt', file: 'web/index.html', element: '<img src="a.png">', count: 1 },
            { ruleId: 'axe/image-alt', file: 'web/other.html', element: '<img src="b.png">', count: 1 }
        ]
    };

    it('covers as many Findings on an equal start tag as the baseline counts, in that file only', () => {
        assert.deepStrictEqual(baselinedIn(baseline, 'web/index.html', text, findings), [true, false, false]);
    });

    it('covers nothing without a baseline or in a file it does not name', () => {
        assert.deepStrictEqual(baselinedIn(undefined, 'web/index.html', text, findings), [false, false, false]);
        assert.deepStrictEqual(baselinedIn(baseline, 'index.html', text, findings), [false, false, false]);
    });
});

describe('the directory a baseline names files from (#39)', () => {
    const repositories = new Set(['/work/mono']);
    const hasGit = (dir: string) => Promise.resolve(repositories.has(dir));

    it('is the nearest folder holding .git, like git rev-parse --show-toplevel, so a monorepo package finds the root baseline', async () => {
        assert.strictEqual(await repositoryRootOf('/work/mono/packages/web', hasGit), '/work/mono');
        assert.strictEqual(await repositoryRootOf('/work/mono', hasGit), '/work/mono');
    });

    it('is the folder itself outside a repository', async () => {
        assert.strictEqual(await repositoryRootOf('/work/plain/site', hasGit), '/work/plain/site');
    });
});
