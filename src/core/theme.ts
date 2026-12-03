// The Theme (#38): the CSS custom properties and Tailwind v4 @theme tokens of the project's stylesheets, read as data
// (ADR 0002), so static contrast can resolve `var(--x)` and theme colors such as `bg-primary`. Every theme variant
// (a `.dark` class, a `[data-theme]` attribute, `prefers-color-scheme`) keeps its own values; a value that differs
// by place, condition or file is ambiguous and stays Needs Review. Plain data, so it crosses into the analysis worker.

export interface StyleSheet {
    /** Where the CSS comes from, for the reason of an ambiguous value. */
    file: string;
    text: string;
}

/** A custom property's value, or why it has no single value. */
export type ThemeValue = { value: string } | { ambiguous: string };

export interface ThemeVariant {
    /** The selector or media condition that switches the variant on, such as `.dark` or `prefers-color-scheme: dark`. */
    name: string;
    /** The values it changes; every other property keeps its default value. */
    variables: Record<string, ThemeValue>;
}

export interface Theme {
    /** Values on `:root`, `html`, `:host` and in `@theme`, which every element inherits. */
    variables: Record<string, ThemeValue>;
    variants: ThemeVariant[];
    /** The variant Tailwind's `dark:` classes apply in: `@custom-variant dark`, else the color scheme media query. */
    tailwindDark: string;
    /** `--color-*: initial` in `@theme` removes Tailwind's default colors. */
    noDefaultColors?: boolean;
    /** The `--color-*` names `@theme` declares: only these make color utilities such as `text-muted`. */
    colors: string[];
}

/** The Theme a document is checked against; `project`: it holds the project's stylesheets, not only the file's own. */
export interface ContrastTheme {
    theme: Theme;
    project: boolean;
}

/** Stylesheet files whose custom properties make up the Theme. */
export const STYLESHEET_EXTENSIONS = ['.css', '.scss', '.less', '.pcss', '.postcss'];

/** A larger stylesheet is a build output or a vendored library, not the project's theme. */
export const MAX_STYLESHEET_BYTES = 1024 * 1024;

/** The stylesheets read into a Theme at most, in the editor and on the command line alike. */
export const MAX_STYLESHEETS = 2000;

export const isStylesheet = (file: string) => STYLESHEET_EXTENSIONS.some(extension => file.toLowerCase().endsWith(extension));

export const DARK_SCHEME = 'prefers-color-scheme: dark';

/** A file's `<style>` blocks, which add to the Theme of the files it renders with. */
export function styleBlocks(text: string): string[] {
    return [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(([, css]) => css);
}

interface Definition {
    file: string;
    value: string;
}

/** The Theme of the stylesheets, in a stable order so the same files give the same Theme. */
export function buildTheme(sheets: StyleSheet[]): Theme {
    const defaults = new Map<string, Definition[]>();
    const variants = new Map<string, Map<string, Definition[]>>();
    const scoped = new Map<string, string>();
    let tailwindDark: string | undefined;
    let noDefaultColors = false;
    const colors = new Set<string>();
    const add = (map: Map<string, Definition[]>, name: string, definition: Definition) => {
        const list = map.get(name) ?? [];
        // Within one file the later declaration wins, as the cascade has it
        const same = list.findIndex(d => d.file === definition.file);
        if (same === -1) list.push(definition);
        else list[same] = definition;
        map.set(name, list);
    };
    for (const sheet of [...sheets].sort((a, b) => a.file.localeCompare(b.file))) {
        walk(sheet.text, {
            statement: prelude => {
                const dark = /^@custom-variant\s+dark\s*\((.+)\)$/s.exec(prelude)?.[1];
                const name = dark === undefined ? undefined : variantOfVariantSelector(dark);
                if (name) tailwindDark = name;
            },
            declaration: (stack, property, value) => {
                if (!property.startsWith('--')) return;
                const definition = { file: sheet.file, value };
                const context = contextOf(stack);
                if (context.kind === 'theme' && /^--color(-\*)?$/.test(property) && value === 'initial') {
                    noDefaultColors = true;
                    return;
                }
                if (context.kind === 'theme' && property.startsWith('--color-')) colors.add(property);
                if (context.kind === 'theme' || context.kind === 'root') add(defaults, property, definition);
                else if (context.kind === 'variant') {
                    for (const name of context.names) add(variants.get(name) ?? variants.set(name, new Map()).get(name)!, property, definition);
                    if (context.alsoRoot) add(defaults, property, definition);
                } else if (!scoped.has(property)) scoped.set(property, context.where);
            }
        });
    }
    const values = (map: Map<string, Definition[]>) => Object.fromEntries([...map].sort(([a], [b]) => a.localeCompare(b)).map(([name, list]) => {
        const where = scoped.get(name);
        if (where) return [name, { ambiguous: `${name} is also set ${where}` }];
        const distinct = [...new Set(list.map(d => d.value))];
        return [name, distinct.length === 1 ? { value: distinct[0] } : { ambiguous: `${name} has different values in ${list.map(d => d.file).join(' and ')}` }];
    }));
    const defaultValues: Record<string, ThemeValue> = values(defaults);
    // A property set only in some places is ambiguous for every variant that does not set it itself
    for (const [name, where] of scoped) if (!defaults.has(name)) defaultValues[name] = { ambiguous: `${name} is set ${where}` };
    return {
        variables: defaultValues,
        variants: [...variants].sort(([a], [b]) => a.localeCompare(b)).map(([name, map]) => ({ name, variables: values(map) })),
        tailwindDark: tailwindDark ?? DARK_SCHEME,
        ...noDefaultColors ? { noDefaultColors } : {},
        colors: [...colors].sort()
    };
}

type Context =
    | { kind: 'root' }
    | { kind: 'theme' }
    | { kind: 'variant'; names: string[]; alsoRoot: boolean }
    | { kind: 'scoped'; where: string };

// Where a declaration applies, from the at-rules and selectors around it
function contextOf(stack: string[]): Context {
    let media: string | undefined;
    let selector: string | undefined;
    let theme = false;
    for (const prelude of stack) {
        if (/^@layer\b/.test(prelude)) continue;
        if (/^@theme\b/.test(prelude)) {
            theme = true;
            continue;
        }
        const scheme = /^@media\s*\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)$/i.exec(prelude)?.[1];
        if (scheme && media === undefined) {
            media = `prefers-color-scheme: ${scheme.toLowerCase()}`;
            continue;
        }
        if (prelude.startsWith('@')) return { kind: 'scoped', where: `under ${prelude}` };
        if (selector !== undefined) return { kind: 'scoped', where: `in the nested rule ${selector} ${prelude}` };
        selector = prelude;
    }
    if (theme) return media || selector ? { kind: 'scoped', where: `in @theme under ${media ?? selector}` } : { kind: 'theme' };
    if (selector === undefined) return media ? { kind: 'scoped', where: `under @media (${media}) outside a rule` } : { kind: 'scoped', where: 'outside a rule' };
    const names: string[] = [];
    let root = false;
    for (const part of splitList(selector)) {
        const s = part.trim();
        if (ROOT.test(s)) root = true;
        else {
            const variant = variantOfSelector(s);
            if (variant === undefined) return { kind: 'scoped', where: `for ${selector}` };
            names.push(variant);
        }
    }
    if (media) {
        // A root selector under the color scheme query is that variant; a class under it is not one place
        if (names.length > 0) return { kind: 'scoped', where: `for ${selector} under @media (${media})` };
        return { kind: 'variant', names: [media], alsoRoot: false };
    }
    if (names.length === 0) return { kind: 'root' };
    return { kind: 'variant', names, alsoRoot: root };
}

// Selectors that match the document's root, whose custom properties every element inherits
const ROOT = /^(?::root|html|:host|body|\*)$/i;

// A class or attribute on the root, alone or after a root selector: `.dark`, `:root.dark`, `html[data-theme="dark"]`,
// `:root:where(.dark)`; its name with quotes made alike. Alone, a class or attribute could be any element's, so only
// one named for a theme (dark, light, theme, mode, scheme, contrast) is a variant
function variantOfSelector(selector: string): string | undefined {
    const match = /^(:root|html|body)?(?::(?:where|is)\(\s*((?:\.[\w-]+|\[[^\]]+\])+)\s*\)|((?:\.[\w-]+|\[[^\]]+\])+))$/i.exec(selector);
    const qualifier = match?.[2] ?? match?.[3];
    if (qualifier === undefined || (!match?.[1] && !THEMED.test(qualifier))) return undefined;
    return qualifier.replace(/\s+/g, '').replace(/'/g, '"').replace(/=([^"\]]+)\]/g, '="$1"]');
}

const THEMED = /dark|light|theme|mode|scheme|contrast/i;

// The variant a `@custom-variant dark (...)` selector names: `&:where(.dark, .dark *)` is the `.dark` variant
function variantOfVariantSelector(selector: string): string | undefined {
    const first = splitList(selector.replace(/^&\s*:(?:where|is)\(/, '').replace(/\)\s*$/, ''))[0]?.trim().replace(/\s+\*$/, '');
    if (first === undefined) return undefined;
    return /^@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)/i.test(selector) ? DARK_SCHEME : variantOfSelector(first);
}

// A comma-separated list, split outside parentheses and brackets
function splitList(list: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < list.length; i++) {
        const char = list[i];
        if (char === '(' || char === '[') depth++;
        else if (char === ')' || char === ']') depth--;
        else if (char === ',' && depth === 0) {
            parts.push(list.slice(start, i));
            start = i + 1;
        }
    }
    parts.push(list.slice(start));
    return parts;
}

interface Visitor {
    /** An at-rule without a block, such as `@custom-variant dark (&:where(.dark, .dark *));`. */
    statement(prelude: string): void;
    /** A declaration with the preludes of the blocks around it, outermost first. */
    declaration(stack: string[], property: string, value: string): void;
}

// A tolerant walk over CSS blocks and declarations: comments dropped, strings kept whole, nesting followed.
// SCSS and Less read the same way; a value with their own syntax is then simply not a color
function walk(css: string, visitor: Visitor): void {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
    const stack: string[] = [];
    let buffer = '';
    let parens = 0;
    const flush = () => {
        const item = buffer.trim();
        buffer = '';
        if (!item) return;
        if (item.startsWith('@')) {
            visitor.statement(item.replace(/\s+/g, ' '));
            return;
        }
        const colon = item.indexOf(':');
        if (colon === -1 || stack.length === 0) return;
        const property = item.slice(0, colon).trim();
        const value = item.slice(colon + 1).trim().replace(/\s*!important$/i, '');
        if (/^--[\w-]+$|^--[\w-]*\*$/.test(property)) visitor.declaration(stack, property, value);
    };
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"' || char === '\'') {
            const end = text.indexOf(char, i + 1);
            const stop = end === -1 ? text.length : end;
            buffer += text.slice(i, stop + 1);
            i = stop;
        } else if (char === '(') {
            parens++;
            buffer += char;
        } else if (char === ')') {
            parens = Math.max(0, parens - 1);
            buffer += char;
        } else if (parens > 0) {
            buffer += char;
        } else if (char === '{') {
            stack.push(buffer.trim().replace(/\s+/g, ' '));
            buffer = '';
        } else if (char === ';') {
            flush();
        } else if (char === '}') {
            flush();
            stack.pop();
        } else {
            buffer += char;
        }
    }
}

/** A variable's value in a variant: its own value there, else the default one. */
export function themeValue(theme: Theme | undefined, variant: ThemeVariant | undefined, name: string): ThemeValue | undefined {
    return variant?.variables[name] ?? theme?.variables[name];
}

/** Two Themes as one: a value both set alike stays, a value they set differently is ambiguous. */
export function mergeThemes(project: Theme, own: Theme): Theme {
    const merge = (a: Record<string, ThemeValue>, b: Record<string, ThemeValue>): Record<string, ThemeValue> => {
        const merged = { ...a };
        for (const [name, value] of Object.entries(b)) {
            const other = merged[name];
            if (other === undefined || ('value' in other && 'value' in value && other.value === value.value)) merged[name] = value;
            else if ('ambiguous' in other) continue;
            else merged[name] = 'ambiguous' in value ? value : { ambiguous: `${name} has different values in the project's stylesheets and the file's <style>` };
        }
        return merged;
    };
    const names = [...new Set([...project.variants, ...own.variants].map(variant => variant.name))].sort((a, b) => a.localeCompare(b));
    const variables = (theme: Theme, name: string) => theme.variants.find(variant => variant.name === name)?.variables ?? {};
    return {
        variables: merge(project.variables, own.variables),
        variants: names.map(name => ({ name, variables: merge(variables(project, name), variables(own, name)) })),
        tailwindDark: own.tailwindDark !== DARK_SCHEME ? own.tailwindDark : project.tailwindDark,
        ...project.noDefaultColors || own.noDefaultColors ? { noDefaultColors: true } : {},
        colors: [...new Set([...project.colors, ...own.colors])].sort()
    };
}
