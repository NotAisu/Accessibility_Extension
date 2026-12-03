import { inlineDisplayNone, inlineVisibilityHidden } from './inline-visibility';
import type { SourceElement } from './needs-review';

// 2.5.3 Label in Name, as in ACT rule 2ee8b8: a widget whose name comes from content but is set by aria-label or
// aria-labelledby must contain its visible text. Only text known in full from source is compared; text in
// child elements, expressions, slots or components can show in another order or not at all, so it is left out

// Roles that take their name from content and are widgets, as in ACT rule 2ee8b8
const WIDGET_ROLES = new Set([
    'button', 'checkbox', 'gridcell', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'radio', 'switch',
    'tab', 'treeitem'
]);
// Attributes that replace or add content the source does not show
const CONTENT_ATTRIBUTES = ['v-html', 'v-text', 'innerhtml', 'textcontent', 'innertext', 'set:html', 'set:text', 'dangerouslysetinnerhtml'];
// Classes that hide content visually or entirely, in the common CSS frameworks
const HIDING_CLASS = /^(?:sr-only|visually-hidden|visuallyhidden|screen-reader-text|screen-reader-only|hidden|invisible|d-none|hide|is-hidden|cdk-visually-hidden)$/;
// Named character references that stand for something other than a letter or digit, so they count as a space
const SEPARATOR_ENTITIES = new Set([
    'nbsp', 'amp', 'lt', 'gt', 'quot', 'apos', 'times', 'hellip', 'mdash', 'ndash', 'middot', 'bull', 'rsaquo', 'lsaquo',
    'raquo', 'laquo', 'rarr', 'larr', 'uarr', 'darr', 'copy', 'reg', 'trade', 'thinsp', 'ensp', 'emsp', 'zwnj', 'zwj'
]);

export interface LabelMismatch {
    element: SourceElement;
    label: string;
    name: string;
}

/** Widgets whose aria-label or aria-labelledby name leaves out the visible text, in the elements of one document. */
export function labelNotInName(elements: SourceElement[]): LabelMismatch[] {
    const children = new Map<SourceElement, SourceElement[]>();
    for (const element of elements) {
        if (element.parent) children.set(element.parent, [...children.get(element.parent) ?? [], element]);
    }
    const byId = new Map<string, SourceElement[]>();
    for (const element of elements) {
        const id = element.attributes.get('id');
        if (typeof id === 'string') byId.set(id, [...byId.get(id) ?? [], element]);
    }
    const knownText = (element: SourceElement) => visibleText(element, children);
    const mismatches: LabelMismatch[] = [];
    for (const element of elements) {
        if (!isWidget(element) || hidden(element)) continue;
        const label = knownText(element);
        const name = label === undefined ? undefined : accessibleName(element, byId, knownText);
        if (label === undefined || name === undefined) continue;
        const labelTokens = tokens(label);
        if (labelTokens === undefined || isNonText(labelTokens)) continue;
        const nameTokens = tokens(name);
        if (nameTokens !== undefined && !containsInOrder(nameTokens, labelTokens)) mismatches.push({ element, label, name });
    }
    return mismatches;
}

function isWidget(element: SourceElement): boolean {
    if (element.component || element.open) return false;
    const role = element.attributes.get('role');
    if (role === true) return false;
    if (role !== undefined) return WIDGET_ROLES.has(role.trim().toLowerCase().split(/\s+/)[0]);
    return element.tag === 'button' || (element.tag === 'a' && element.attributes.has('href'));
}

// The text a sighted user reads on the element, when the source states it in full: literal text directly inside,
// with children that add no text of their own
function visibleText(element: SourceElement, children: Map<SourceElement, SourceElement[]>): string | undefined {
    if (element.text === undefined || element.boundText || element.uncertainContent || element.open || element.component) return undefined;
    if (CONTENT_ATTRIBUTES.some(name => element.attributes.has(name)) || iconFont(element)) return undefined;
    const quiet = (child: SourceElement): boolean => child.text === undefined && !child.boundText && !child.uncertainContent
        && !child.component && /^[a-z][a-z0-9]*$/.test(child.tag) && !['slot', 'template'].includes(child.tag)
        && !CONTENT_ATTRIBUTES.some(name => child.attributes.has(name))
        && (children.get(child) ?? []).every(quiet);
    return (children.get(element) ?? []).every(quiet) ? element.text : undefined;
}

// Icon fonts draw a ligature such as "close" or "menu" as a symbol, which is no text a user reads
function iconFont(element: SourceElement): boolean {
    const classes = element.attributes.get('class') ?? element.attributes.get('classname');
    return classes === true || /icon|symbol|glyph|\bfa-|\bfa\b/i.test(classes ?? '');
}

// aria-labelledby wins over aria-label; each id has to name exactly one element whose text is known
function accessibleName(
    element: SourceElement,
    byId: Map<string, SourceElement[]>,
    knownText: (element: SourceElement) => string | undefined
): string | undefined {
    const labelledBy = element.attributes.get('aria-labelledby');
    if (labelledBy === true) return undefined;
    if (labelledBy !== undefined && labelledBy.trim()) {
        const texts = labelledBy.trim().split(/\s+/).map(id => {
            const targets = byId.get(id);
            return targets?.length === 1 && targets[0] !== element ? knownText(targets[0]) : undefined;
        });
        return texts.every(text => text !== undefined) ? texts.join(' ') : undefined;
    }
    const label = element.attributes.get('aria-label');
    return typeof label === 'string' && label.trim() ? label : undefined;
}

function hidden(element: SourceElement): boolean {
    for (let current: SourceElement | undefined = element; current; current = current.parent) {
        const { attributes } = current;
        const style = attributes.get('style');
        if (style === true || attributes.get('hidden') !== undefined || attributes.get('aria-hidden') !== undefined
            || inlineDisplayNone(style) || inlineVisibilityHidden(style)) return true;
        const classes = attributes.get('class') ?? attributes.get('classname');
        if (classes === true || (classes ?? '').split(/\s+/).some(name => HIDING_CLASS.test(name.toLowerCase()))) return true;
    }
    return false;
}

/**
 * The label in name algorithm of ACT: text in parentheses goes, the rest is case folded and NFKD normalized, and
 * every character that is no letter or digit separates words. Undefined when a character reference cannot be read.
 */
export function tokens(text: string): string[] | undefined {
    let unreadable = false;
    const decoded = text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (reference, body: string) => {
        if (body.startsWith('#')) {
            const code = body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
            return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
        }
        if (SEPARATOR_ENTITIES.has(body.toLowerCase())) return ' ';
        unreadable = true;
        return reference;
    });
    if (unreadable) return undefined;
    return decoded
        .replace(/\([^()]*\)/g, ' ')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
}

// No words, or a lone "x" that marks a close button: ACT counts both as non-text content, which passes
function isNonText(words: string[]): boolean {
    return words.length === 0 || (words.length === 1 && words[0] === 'x');
}

function containsInOrder(name: string[], label: string[]): boolean {
    for (let start = 0; start + label.length <= name.length; start++) {
        if (label.every((word, index) => name[start + index] === word)) return true;
    }
    return false;
}
