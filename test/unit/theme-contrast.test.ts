import * as assert from 'assert';
import { type AnalysisResult } from '../../src/core/analysis';
import { buildTheme } from '../../src/core/theme';
import { analyse } from './every-rule';

// Contrast from the project's CSS custom properties and Tailwind v4 @theme (#38): the stylesheets are data, every
// theme variant is checked on its own, and anything ambiguous stays Needs Review

const theme = (css: string, file = 'src/app.css') => buildTheme([{ file, text: css }]);

function contrastFindings(result: AnalysisResult): string[] {
    return result.findings.filter(f => f.ruleId === 'allyward/text-contrast').map(f => f.message);
}

function contrastReasons(result: AnalysisResult): string[] {
    return result.needsReview.filter(entry => entry.criterion === '1.4.3' && !entry.range).map(entry => entry.reason);
}

const jsx = (markup: string) => `export const A = () => ${markup};\n`;

describe('theme contrast: CSS custom properties', () => {
    it('resolves a variable of :root in a style attribute', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--muted)\', background: \'#fff\' }}>Muted</p>') },
            { theme: theme(':root { --muted: #999; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 2.84:1, below the required 4.5:1']);
    });

    it('fails a theme variant on its own and names it', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--fg)\', background: \'var(--bg)\' }}>Text</p>') },
            { theme: theme(':root { --fg: #111; --bg: #fff; }\n.dark { --fg: #555; --bg: #000; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 2.81:1 in the theme variant .dark, below the required 4.5:1']);
    });

    it('leaves a variable with different values in two stylesheets to review', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--muted)\', background: \'#fff\' }}>Muted</p>') },
            { theme: buildTheme([{ file: 'a.css', text: ':root { --muted: #999; }' }, { file: 'b.css', text: ':root { --muted: #111; }' }]) }
        );

        assert.deepStrictEqual(contrastFindings(result), []);
        assert.ok(contrastReasons(result).some(reason => reason.includes('--muted has different values in a.css and b.css')), contrastReasons(result).join('\n'));
    });

    it('leaves a variable a component rule overrides to review', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--muted)\', background: \'#fff\' }}>Muted</p>') },
            { theme: theme(':root { --muted: #999; }\n.card { --muted: #111; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), []);
        assert.ok(contrastReasons(result).some(reason => reason.includes('--muted is also set for .card')), contrastReasons(result).join('\n'));
    });

    it('reads a theme class on the root and a data-theme attribute as variants', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--fg)\', background: \'#fff\' }}>Text</p>') },
            { theme: theme(':root { --fg: #111; }\nhtml.contrast { --fg: #000; }\n[data-theme=\'sepia\'] { --fg: #aaa; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 2.32:1 in the theme variant [data-theme="sepia"], below the required 4.5:1']);
    });

    it('leaves a variable only a theme variant sets to review for the default theme', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--fg)\', background: \'#fff\' }}>Text</p>') },
            { theme: theme('.dark { --fg: #111; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), []);
        assert.ok(contrastReasons(result).some(reason => reason.includes('the CSS variable --fg is set only in the theme variant .dark')), contrastReasons(result).join('\n'));
    });

    it('says when the project sets no such variable', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p style={{ color: \'var(--nope)\', background: \'#fff\' }}>Text</p>') },
            { theme: theme(':root { --muted: #999; }') }
        );

        assert.ok(contrastReasons(result).some(reason => reason.includes('the CSS variable --nope is not set in the project\'s stylesheets')), contrastReasons(result).join('\n'));
    });

    it('resolves a variable an ancestor sets inline, and a var() fallback', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<div style={{ \'--fg\': \'#aaa\', background: \'var(--bg, #fff)\' }}><p style={{ color: \'var(--fg)\' }}>Text</p></div>') },
            { theme: theme(':root { --other: #000; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 2.32:1, below the required 4.5:1']);
    });
});

describe('theme contrast: Tailwind v4', () => {
    it('resolves a theme color of @theme', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p className="text-muted bg-white">Muted</p>') },
            { theme: theme('@import "tailwindcss";\n@theme { --color-muted: #999; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 2.84:1, below the required 4.5:1']);
    });

    it('makes no color utility of a --color-* variable outside @theme', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p className="text-brand bg-white">Brand</p>') },
            { theme: theme('@import "tailwindcss";\n:root { --color-brand: #bbb; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), []);
    });

    it('applies dark: classes in the dark variant only', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p className="text-gray-900 bg-white dark:bg-gray-800">Text</p>') },
            { theme: theme('@import "tailwindcss";\n@custom-variant dark (&:where(.dark, .dark *));') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 1.20:1 in the theme variant .dark, below the required 4.5:1']);
    });

    it('resolves the (--x) shorthand and the theme color it names', async () => {
        const result = await analyse(
            { languageId: 'javascriptreact', text: jsx('<p className="text-(--brand) bg-white">Brand</p>') },
            { theme: theme('@theme { --color-brand: var(--brand-raw); }\n:root { --brand: var(--color-brand); --brand-raw: #bbb; }') }
        );

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 1.91:1, below the required 4.5:1']);
    });
});

describe('theme contrast: the file\'s own <style>', () => {
    it('resolves variables a Vue component\'s <style> sets, without the project\'s stylesheets', async () => {
        const text = '<template>\n  <p style="color: var(--muted); background: #fff">Muted</p>\n</template>\n<style>\n:root { --muted: #999; }\n</style>\n';
        const result = await analyse({ languageId: 'vue', text });

        assert.deepStrictEqual(contrastFindings(result), ['Text contrast is 2.84:1, below the required 4.5:1']);
    });

    it('resolves variables an HTML page\'s <style> sets, and leaves an unset one as before', async () => {
        const page = (body: string) => `<!doctype html><html lang="en"><head><title>T</title><style>:root { --muted: #999; }</style></head><body>${body}</body></html>`;
        const set = await analyse({ languageId: 'html', text: page('<p style="color: var(--muted); background: #fff">Muted</p>') });
        const unset = await analyse({ languageId: 'html', text: page('<p style="color: var(--other); background: #fff">Other</p>') });

        assert.deepStrictEqual(contrastFindings(set), ['Text contrast is 2.84:1, below the required 4.5:1']);
        assert.ok(contrastReasons(unset).some(reason => reason.includes('the color var(--other) is a CSS variable')), contrastReasons(unset).join('\n'));
    });
});
