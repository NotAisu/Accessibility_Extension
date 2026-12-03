import { inlineDisplayNone, inlineVisibilityHidden } from './inline-visibility';
import type { SourceElement } from './needs-review';

// 1.4.12 Text Spacing, as in ACT rules 24afc2, 9e45ec and 78fd32: an inline !important declaration beats the
// user's own style sheet, so a letter, word or line spacing below the minimum is one the user cannot raise.
// Only the element's own literal style is read; a size relative to an unknown font size is not guessed

export type SpacingProperty = 'letter-spacing' | 'word-spacing' | 'line-height';

const MINIMUM: Record<SpacingProperty, number> = { 'letter-spacing': 0.12, 'word-spacing': 0.16, 'line-height': 1.5 };
// Classes that hide content, or keep text on one line, in the common CSS frameworks
const HIDING_CLASS = /^(?:sr-only|visually-hidden|visuallyhidden|screen-reader-text|screen-reader-only|hidden|invisible|d-none|hide|is-hidden|cdk-visually-hidden)$/;
const ONE_LINE_CLASS = /^(?:truncate|text-truncate|text-nowrap|whitespace-nowrap|text-ellipsis|nowrap|line-clamp-\d+)$/;
// Text this long wraps at the viewport widths 1.4.10 asks for, unless something keeps it on one line
const WRAPPING_TEXT_LENGTH = 120;
// A generous average glyph width, so text counted as wrapping in a declared width does wrap
const GLYPH_EM = 0.6;
const DEFAULT_FONT_PX = 16;
const SKIPPED_TAGS = new Set(['script', 'style', 'template', 'noscript', 'title', 'textarea', 'option']);

export interface TightSpacing {
    element: SourceElement;
    property: SpacingProperty;
    value: string;
}

/** The spacings an element's inline style forces below the 1.4.12 minimum on its own visible text. */
export function tightSpacing(element: SourceElement): TightSpacing[] {
    const style = element.attributes.get('style');
    if (typeof style !== 'string' || element.boundStyle || element.open || element.component) return [];
    if (!/[\p{L}\p{N}]/u.test(element.text ?? '') || SKIPPED_TAGS.has(element.tag) || hidden(element)) return [];
    const declarations = parse(style);
    const tight: TightSpacing[] = [];
    for (const property of Object.keys(MINIMUM) as SpacingProperty[]) {
        const declared = declarations.get(property);
        if (!declared?.important) continue;
        const ratio = emRatio(declared.value, property, declarations);
        if (ratio === undefined || ratio >= MINIMUM[property]) continue;
        if (property === 'word-spacing' && !/\S\s+\S/.test(element.text ?? '')) continue;
        if (property === 'line-height' && !wraps(element, declarations)) continue;
        tight.push({ element, property, value: declared.value });
    }
    return tight;
}

interface Declared {
    value: string;
    important: boolean;
}

// The cascade within one style attribute: the last declaration wins, but a later one without !important
// does not override one with it
function parse(style: string): Map<string, Declared> {
    const declarations = new Map<string, Declared>();
    for (const declaration of style.replace(/\/\*[\s\S]*?\*\//g, '').split(';')) {
        const colon = declaration.indexOf(':');
        if (colon === -1) continue;
        const property = declaration.slice(0, colon).trim().toLowerCase();
        const raw = declaration.slice(colon + 1).trim().toLowerCase();
        const important = /!\s*important$/.test(raw);
        const value = raw.replace(/!\s*important$/, '').trim();
        if (!value || (declarations.get(property)?.important && !important)) continue;
        declarations.set(property, { value, important });
    }
    return declarations;
}

// The spacing as a multiple of the font size; undefined when it depends on something the source does not say
function emRatio(value: string, property: SpacingProperty, declarations: Map<string, Declared>): number | undefined {
    // normal is 0 for letter and word spacing and about 1.2 for line height; initial is normal
    if (value === 'normal' || value === 'initial') return property === 'line-height' ? 1.2 : 0;
    const match = /^(-?\d*\.?\d+)(em|px|%)?$/.exec(value);
    if (!match) return undefined;
    const number = Number(match[1]);
    const unit = match[2];
    if (unit === 'em') return number;
    if (number === 0) return 0;
    if (unit === undefined) return property === 'line-height' ? number : undefined;
    if (unit === '%') return property === 'line-height' ? number / 100 : undefined;
    const fontSize = pxValue(declarations.get('font-size')?.value);
    return fontSize ? number / fontSize : undefined;
}

function pxValue(value: string | undefined): number | undefined {
    const match = value === undefined ? null : /^(\d*\.?\d+)px$/.exec(value);
    return match ? Number(match[1]) : undefined;
}

// Line height only shows between lines: the text has to wrap. It does when it is long, or longer than a width
// the element declares, and nothing around it keeps it on one line or lets it scroll sideways
function wraps(element: SourceElement, declarations: Map<string, Declared>): boolean {
    for (let current: SourceElement | undefined = element; current; current = current.parent) {
        const style = current.attributes.get('style');
        if (typeof style === 'string' && /(?:white-space|text-wrap|overflow(?:-x)?|text-overflow)\s*:/i.test(style)) return false;
        if (style === true || classes(current).some(name => ONE_LINE_CLASS.test(name))) return false;
        if (current !== element && typeof style === 'string' && /(?:^|;)\s*(?:min-)?width\s*:/i.test(style)) return false;
    }
    const text = element.text ?? '';
    const width = pxValue(declarations.get('max-width')?.value) ?? pxValue(declarations.get('width')?.value);
    const fontSize = pxValue(declarations.get('font-size')?.value) ?? DEFAULT_FONT_PX;
    if (declarations.has('width') && width === undefined) return false;
    if (width !== undefined) return text.length * GLYPH_EM * fontSize > width * 1.5 && /\S\s+\S/.test(text);
    return text.length >= WRAPPING_TEXT_LENGTH;
}

function hidden(element: SourceElement): boolean {
    for (let current: SourceElement | undefined = element; current; current = current.parent) {
        const style = current.attributes.get('style');
        if (current.attributes.get('hidden') !== undefined || inlineDisplayNone(style) || inlineVisibilityHidden(style)) return true;
        // Positioned out of view, as screen-reader-only text is
        if (typeof style === 'string' && /position\s*:\s*(?:absolute|fixed)/i.test(style) && /(?:top|left|right|bottom|clip|clip-path)\s*:/i.test(style)) return true;
        if (classes(current).some(name => HIDING_CLASS.test(name))) return true;
    }
    return false;
}

function classes(element: SourceElement): string[] {
    const value = element.attributes.get('class') ?? element.attributes.get('classname');
    return typeof value === 'string' ? value.toLowerCase().split(/\s+/) : [];
}
