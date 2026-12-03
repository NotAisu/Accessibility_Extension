import * as assert from 'assert';
import { analyse } from './every-rule';

const page = (body: string) => [
    '<!DOCTYPE html>',
    '<html lang="en"><head><title>t</title></head><body><main>',
    body,
    '</main></body></html>'
].join('\n');

const slice = (text: string, range: { start: number; end: number }) => text.slice(range.start, range.end);

describe('own rules', () => {
    it('reports a password field that keeps password managers out (3.3.8)', async () => {
        const text = page([
            '<label>Password <input type="password" autocomplete="off"></label>',
            '<label>New <input type="password" autocomplete="new-password"></label>',
            '<label>Old <input type="password"></label>',
            '<label>Code <input type="PASSWORD" autocomplete=" Off "></label>'
        ].join('\n'));

        const { findings } = await analyse({ languageId: 'html', text });

        const own = findings.filter(f => f.ruleId === 'allyward/password-autocomplete');
        assert.deepStrictEqual(own.map(f => slice(text, f.range)), [
            '<input type="password" autocomplete="off">',
            '<input type="PASSWORD" autocomplete=" Off ">'
        ]);
        assert.deepStrictEqual(own[0].criteria, ['3.3.8']);
        assert.strictEqual(own[0].layer, 'check');
        assert.match(own[0].helpUrl, /accessible-authentication-minimum$/);
    });

    it('reports it in every language, from the start tag as written', async () => {
        const documents = [
            { languageId: 'javascriptreact', text: 'export const Login = () => <input type="password" autoComplete="off" />;\n', tag: '<input type="password" autoComplete="off" />' },
            { languageId: 'typescriptreact', text: 'export const Login = (): JSX.Element => <input type="password" autoComplete="off" />;\n', tag: '<input type="password" autoComplete="off" />' },
            { languageId: 'vue', text: '<template>\n  <input type="password" autocomplete="off">\n</template>\n', tag: '<input type="password" autocomplete="off">' },
            { languageId: 'svelte', text: '<input type="password" autocomplete="off" />\n', tag: '<input type="password" autocomplete="off" />' },
            { languageId: 'astro', text: '---\n---\n<input type="password" autocomplete="off" />\n', tag: '<input type="password" autocomplete="off" />' },
            { languageId: 'angular', text: '<input type="password" autocomplete="off">\n', tag: '<input type="password" autocomplete="off">' },
            {
                languageId: 'typescript',
                text: "@Component({ selector: 'app-login', template: '<input type=\"password\" autocomplete=\"off\">' })\nexport class Login {}\n",
                tag: '<input type=\"password\" autocomplete=\"off\">'
            }
        ];
        for (const { languageId, text, tag } of documents) {
            const { findings } = await analyse({ languageId, text });

            const own = findings.filter(f => f.ruleId === 'allyward/password-autocomplete');
            assert.deepStrictEqual(own.map(f => slice(text, f.range)), [tag], languageId);
        }
    });

    it('reports an autocomplete value that is no autofill token sequence where no upstream rule does (1.3.5)', async () => {
        const inputs = [
            '<input autocomplete="emal">',
            '<input autocomplete="section-a shipping work email webauthn">',
            '<input autocomplete=" Given-Name ">',
            '<input autocomplete="off">',
            '<input autocomplete="work name">',
            '<select autocomplete="country"></select>',
            '<input type="hidden" autocomplete="nonsense">',
            '<input type="submit" autocomplete="nonsense">'
        ];
        const documents = [
            { languageId: 'vue', text: `<template>\n${inputs.join('\n')}\n  <input :autocomplete="mode">\n</template>\n` },
            { languageId: 'angular', text: `${inputs.join('\n')}\n<input [autocomplete]="mode">\n` },
            { languageId: 'typescript', text: `@Component({ selector: 'app-form', template: '${inputs[0]}' })\nexport class Form {}\n` }
        ];
        for (const { languageId, text } of documents) {
            const { findings } = await analyse({ languageId, text });

            const own = findings.filter(f => f.ruleId === 'allyward/autocomplete-valid');
            assert.deepStrictEqual(own.map(f => slice(text, f.range)), languageId === 'typescript'
                ? ['<input autocomplete="emal">']
                : ['<input autocomplete="emal">', '<input autocomplete="work name">'], languageId);
            assert.deepStrictEqual(own[0].criteria, ['1.3.5']);
        }

        // Upstream engines check 1.3.5 in the other languages, so the own rule stays out
        const { findings } = await analyse({ languageId: 'html', text: page('<label>Mail <input autocomplete="emal"></label>') });
        assert.deepStrictEqual(findings.filter(f => f.ruleId === 'allyward/autocomplete-valid'), []);
    });

    it('never guesses a bound value', async () => {
        const text = '<template>\n  <input type="password" :autocomplete="mode">\n  <input :type="kind" autocomplete="off">\n</template>\n';

        const { findings } = await analyse({ languageId: 'vue', text });

        assert.deepStrictEqual(findings.filter(f => f.ruleId.startsWith('allyward/')), []);
    });

    it('lists a control declaring a size below 24x24 CSS px as a likely failure at the element (2.5.8)', async () => {
        const text = page([
            '<button style="width: 16px; height: 16px">x</button>',
            '<a href="/next" class="hover:w-8 w-5 h-5">Next</a>',
            '<button class="size-6">ok</button>',
            '<button style="width:1rem;min-width:24px;height:30px">ok</button>',
            '<button class="w-[20px]">x</button>',
            '<div class="w-4 h-4">not a control</div>'
        ].join('\n'));

        const { needsReview } = await analyse({ languageId: 'html', text });

        const located = needsReview.filter(entry => entry.range);
        assert.deepStrictEqual(located.map(entry => [entry.criterion, slice(text, entry.range!)]), [
            ['2.5.8', '<button style="width: 16px; height: 16px">'],
            ['2.5.8', '<a href="/next" class="hover:w-8 w-5 h-5">'],
            ['2.5.8', '<button class="w-[20px]">']
        ]);
        assert.match(located[0].reason, /likely failure/i);
        assert.match(located[0].reason, /16×16 CSS px/);
        assert.match(located[2].reason, /width of 20 CSS px/);
        // The criterion stays listed for what layout decides
        assert.ok(needsReview.some(entry => entry.criterion === '2.5.8' && !entry.range));
    });

    it('reads Tailwind classes and literal style objects in JSX and never guesses a style expression', async () => {
        const text = 'export const Close = ({ size }) => (\n    <>\n        <button className="w-4 h-4">x</button>\n        <button style={{ width: 16, height: 16 }}>x</button>\n        <button style={{ width: size, height: size }}>x</button>\n    </>\n);\n';

        const { needsReview } = await analyse({ languageId: 'javascriptreact', text });

        assert.deepStrictEqual(needsReview.filter(entry => entry.range).map(entry => slice(text, entry.range!)), [
            '<button className="w-4 h-4">',
            '<button style={{ width: 16, height: 16 }}>'
        ]);
    });

    it('reports empty <button> elements in JSX, TSX and Astro (4.1.2)', async () => {
        const jsx = [
            'export const Buttons = ({ label, ...props }) => (',
            '    <>',
            '        <button></button>',
            '        <button />',
            '        <button>   </button>',
            '        <button><span /></button>',
            '        <button><svg aria-hidden="true"><path d="M0 0" /></svg></button>',
            '        <button><svg><path d="M0 0" /></svg></button>',
            '        <button>Save</button>',
            '        <button>{label}</button>',
            '        <button aria-label="Close" />',
            '        <button aria-labelledby="id" />',
            '        <button title="Help" />',
            '        <button {...props} />',
            '        <button aria-hidden="true" />',
            '        <button role="presentation" />',
            '        <button hidden />',
            '        <div hidden><button /></div>',
            '        <button style={{ display: "none" }} />',
            '        <label>Save <button /></label>',
            '        <button id="submit" /><label htmlFor="submit">Submit</label>',
            '        <button hidden={false} />',
            '        <button>{true}</button>',
            '        <button><my-icon /></button>',
            '        <button><Icon /></button>',
            '        <button><img src="x.png" alt="Save" /></button>',
            '        <button><svg><title>Close</title><path d="M0 0" /></svg></button>',
            '        <button dangerouslySetInnerHTML={{ __html: "Go" }} />',
            '        <Trigger render={<button />} />',
            '    </>',
            ');'
        ].join('\n');

        for (const languageId of ['javascriptreact', 'typescriptreact']) {
            const { findings } = await analyse({ languageId, text: jsx }, { proven: () => true });
            const buttons = findings.filter(f => f.ruleId === 'allyward/button-name');
            assert.deepStrictEqual(buttons.map(f => slice(jsx, f.range)), [
                '<button>',
                '<button />',
                '<button>',
                '<button>',
                '<button>',
                '<button>',
                '<button role="presentation" />',
                '<button hidden={false} />',
                '<button>'
            ], languageId);
            assert.deepStrictEqual(buttons[0].criteria, ['4.1.2']);
        }

        const astro = [
            '---',
            'const label = "Save";',
            '---',
            '<button></button>',
            '<button><slot /></button>',
            '<button set:html={label}></button>',
            '<button hidden />',
            '<button style="display: none;" />',
            '<div hidden><button /></div>',
            '<label for="save">Save</label><button id="save"></button>',
            '<button>OK</button>'
        ].join('\n');
        const { findings } = await analyse({ languageId: 'astro', text: astro });
        assert.deepStrictEqual(findings.filter(f => f.ruleId === 'allyward/button-name').map(f => slice(astro, f.range)), [
            '<button>'
        ]);

        const mapped = 'export const Page = () => <><MyButton /><MyButton>Save</MyButton></>;';
        const { findings: mappedFindings } = await analyse(
            { languageId: 'typescriptreact', text: mapped },
            { components: { components: { MyButton: 'button' } } }
        );
        assert.deepStrictEqual(mappedFindings.filter(f => f.ruleId === 'allyward/button-name').map(f => slice(mapped, f.range)), [
            '<MyButton />'
        ]);
    });
    it('reports a widget whose aria-label or aria-labelledby name leaves out its visible text (2.5.3)', async () => {
        const text = page([
            '<a href="/act" aria-label="WCAG">ACT rules</a>',
            '<button aria-label="the full">The full label</button>',
            '<a href="#" aria-label="Discover Italy">Discover It</a>',
            '<button aria-label="11 times 3 equals 33">11×3=33</button>',
            '<div role="link" tabindex="0" aria-label="Home">Start</div>',
            '<span id="other">Other</span><button aria-labelledby="other">Save</button>',
            '<a href="/act" aria-label="  ACT   rules  ">ACT rules</a>',
            '<a href="/act" aria-label="act Rules">ACT rules</a>',
            '<button aria-label="Next Page in the list">Next Page</button>',
            '<button aria-label="anything">X</button>',
            '<button aria-label="Search by date">Search by date (YYYY-MM-DD)</button>',
            '<button aria-label="Next">Next…</button>',
            '<button aria-label="💡 Submit 💡">&gt;&gt;&gt; ** Submit ** &lt;&lt;&lt;</button>',
            '<a aria-label="compose email" href="#">compose &nbsp;<br>email</a>',
            '<button aria-label="Save file"><svg aria-hidden="true"></svg>Save</button>',
            '<span id="save">Save</span><button aria-labelledby="save">Save</button>',
            // Text in children or hidden elements is not known in full, and other roles are no widgets
            '<button aria-label="Download specification">Download <span aria-hidden="true">gizmo</span> specification</button>',
            '<button aria-label="how are you"><span>you</span><span>how</span></button>',
            '<nav aria-label="main nav">W3C navigation</nav>',
            '<div role="tooltip" aria-label="OK">Next</div>',
            '<a aria-label="Home">Start</a>',
            '<button aria-label="Close" hidden>Save</button>',
            '<button aria-label="Close" class="sr-only">Save</button>',
            '<button aria-labelledby="missing">Save</button>'
        ].join('\n'));

        const { findings } = await analyse({ languageId: 'html', text });

        const own = findings.filter(f => f.ruleId === 'allyward/label-in-name');
        assert.deepStrictEqual(own.map(f => slice(text, f.range)), [
            '<a href="/act" aria-label="WCAG">',
            '<button aria-label="the full">',
            '<a href="#" aria-label="Discover Italy">',
            '<button aria-label="11 times 3 equals 33">',
            '<div role="link" tabindex="0" aria-label="Home">',
            '<button aria-labelledby="other">'
        ]);
        assert.deepStrictEqual(own[0].criteria, ['2.5.3']);
        assert.strictEqual(own[0].layer, 'check');
        assert.match(own[0].message, /"WCAG".*"ACT rules"/);
        assert.match(own[0].helpUrl, /label-in-name$/);
    });

    it('reports it in every language, and only when the source shows all of the text', async () => {
        const documents = [
            { languageId: 'javascriptreact', text: 'export const A = ({ t }) => <><button aria-label="Open">Close</button><button aria-label="x">{t}</button><button aria-label="Open"><Icon />Close</button><button {...props} aria-label="Open">Close</button></>;\n' },
            { languageId: 'typescriptreact', text: 'export const A = (): JSX.Element => <><button aria-label="Open">Close</button><button aria-label={label}>Close</button></>;\n' },
            { languageId: 'vue', text: '<template>\n  <button aria-label="Open">Close</button>\n  <button aria-label="Open"><template v-if="a">Close</template></button>\n  <button aria-label="Open" v-html="html">Close</button>\n  <MyButton aria-label="Open">Close</MyButton>\n</template>\n' },
            { languageId: 'svelte', text: '<button aria-label="Open">Close</button>\n<button aria-label="Open">{#if a}Close{/if}</button>\n<button aria-label="Open"><Icon />Close</button>\n<button aria-label="Open"><slot />Close</button>\n' },
            { languageId: 'astro', text: '---\n---\n<button aria-label="Open">Close</button>\n<button aria-label="Open"><slot />Close</button>\n' },
            { languageId: 'angular', text: '<button aria-label="Open">Close</button>\n<button aria-label="Open">@if (a) { Close }</button>\n<button aria-label="Open"><ng-content></ng-content>Close</button>\n<button [attr.aria-label]="label">Close</button>\n' },
            { languageId: 'typescript', text: "@Component({ selector: 'app-a', template: '<button aria-label=\"Open\">Close</button>' })\nexport class A {}\n" }
        ];
        for (const { languageId, text } of documents) {
            const { findings } = await analyse({ languageId, text });

            const own = findings.filter(f => f.ruleId === 'allyward/label-in-name');
            assert.deepStrictEqual(own.map(f => slice(text, f.range)), ['<button aria-label="Open">'], languageId);
        }
    });

    it('reports an inline !important letter, word or line spacing below the 1.4.12 minimum', async () => {
        const sentence = 'The toy brought back fond memories of being lost in the rain forest.';
        const text = page([
            `<p style="letter-spacing: 0.1em !important">${sentence}</p>`,
            `<p style="letter-spacing: normal !important">${sentence}</p>`,
            `<p style="font-size: 20px; letter-spacing: 2px !important">${sentence}</p>`,
            `<p style="word-spacing: 0 !important">${sentence}</p>`,
            `<p style="line-height: 1.2 !important; max-width: 200px;">${sentence}</p>`,
            `<p style="line-height: initial !important; max-width: 200px;">${sentence}</p>`,
            `<p style="letter-spacing: 0.15em !important">${sentence}</p>`,
            `<p style="letter-spacing: 0.1em !important; letter-spacing: 0.15em !important">${sentence}</p>`,
            `<p style="letter-spacing: 0.15em !important; letter-spacing: 0.1em">${sentence}</p>`,
            `<p style="letter-spacing: 0.1em">${sentence}</p>`,
            `<p style="letter-spacing: 2px !important">${sentence}</p>`,
            `<p style="letter-spacing: inherit !important">${sentence}</p>`,
            `<p style="line-height: 1.6 !important; max-width: 200px;">${sentence}</p>`,
            `<p style="line-height: 160% !important; max-width: 200px;">${sentence}</p>`,
            '<p style="line-height: 1 !important">Short</p>',
            '<p style="word-spacing: 0 !important">Word</p>',
            '<div style="letter-spacing: 0.1em !important;"></div>',
            `<p style="display: none; letter-spacing: 0.1em !important;">${sentence}</p>`,
            `<p style="position: absolute; top: -999em; letter-spacing: 0.1em !important;">${sentence}</p>`,
            `<div style="overflow-x: scroll;"><p style="line-height: 1em !important; width: 1000px;">${sentence}</p></div>`,
            `<p class="sr-only" style="letter-spacing: 0 !important">${sentence}</p>`
        ].join('\n'));

        const { findings } = await analyse({ languageId: 'html', text });

        const own = findings.filter(f => f.ruleId === 'allyward/text-spacing');
        assert.deepStrictEqual(own.map(f => slice(text, f.range)), [
            '<p style="letter-spacing: 0.1em !important">',
            '<p style="letter-spacing: normal !important">',
            '<p style="font-size: 20px; letter-spacing: 2px !important">',
            '<p style="word-spacing: 0 !important">',
            '<p style="line-height: 1.2 !important; max-width: 200px;">',
            '<p style="line-height: initial !important; max-width: 200px;">'
        ]);
        assert.deepStrictEqual(own[0].criteria, ['1.4.12']);
        assert.match(own[0].message, /letter-spacing: 0\.1em !important/);
        assert.match(own[0].helpUrl, /text-spacing$/);
    });

    it('reports it where !important reaches the rendered style, and never in React style objects', async () => {
        const documents = [
            { languageId: 'vue', text: '<template>\n  <p style="letter-spacing: 0 !important">Text</p>\n  <p style="letter-spacing: 0 !important" :class="c">Text</p>\n</template>\n', found: true },
            { languageId: 'svelte', text: '<p style="letter-spacing: 0 !important">Text</p>\n<p style="letter-spacing: 0 !important" style:color={c}>Text</p>\n', found: true },
            { languageId: 'astro', text: '---\n---\n<p style="letter-spacing: 0 !important">Text</p>\n', found: true },
            { languageId: 'angular', text: '<p style="letter-spacing: 0 !important">Text</p>\n<p style="letter-spacing: 0 !important" [ngStyle]="s">Text</p>\n', found: true },
            { languageId: 'javascriptreact', text: 'export const A = () => <p style={{ letterSpacing: "0 !important" }}>Text</p>;\n', found: false },
            { languageId: 'typescriptreact', text: 'export const A = () => <p style={{ letterSpacing: "0 !important" }}>Text</p>;\n', found: false }
        ];
        for (const { languageId, text, found } of documents) {
            const { findings } = await analyse({ languageId, text });

            const own = findings.filter(f => f.ruleId === 'allyward/text-spacing');
            assert.deepStrictEqual(own.map(f => slice(text, f.range)), found ? ['<p style="letter-spacing: 0 !important">'] : [], languageId);
        }
    });
});
