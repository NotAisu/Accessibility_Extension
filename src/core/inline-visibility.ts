import type { SourceElement } from './needs-review';

export interface Declared {
    value: string;
    important: boolean;
}

/**
 * The declarations of a style attribute, lowercased, as the cascade within it leaves them: the last declaration
 * wins, but a later one without !important does not override one with it.
 */
export function inlineDeclarations(style: string): Map<string, Declared> {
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

function inlineValue(style: string | true | undefined, property: 'display' | 'visibility'): string | undefined {
    return typeof style === 'string' ? inlineDeclarations(style).get(property)?.value : undefined;
}

export function inlineDisplayNone(style: string | true | undefined): boolean {
    return inlineValue(style, 'display') === 'none';
}

/** Undefined means the element can still inherit visibility from its parent. */
export function inlineVisibilityHidden(style: string | true | undefined): boolean | undefined {
    const value = inlineValue(style, 'visibility');
    if (value === 'hidden' || value === 'collapse') return true;
    if (value === 'visible' || value === 'initial') return false;
    return undefined;
}

// Classes that hide content visually or entirely, in the common CSS frameworks
const HIDING_CLASS = /^(?:sr-only|visually-hidden|visuallyhidden|screen-reader-text|screen-reader-only|hidden|invisible|d-none|hide|is-hidden|cdk-visually-hidden)$/;

/** The element's literal class names, lowercased; none when the class is bound to an expression. */
export function classNames(element: SourceElement): string[] {
    const value = element.attributes.get('class') ?? element.attributes.get('classname');
    return typeof value === 'string' ? value.toLowerCase().split(/\s+/).filter(Boolean) : [];
}

/** Whether a literal class of the element hides it, as sr-only or d-none do. */
export function hidingClass(element: SourceElement): boolean {
    return classNames(element).some(name => HIDING_CLASS.test(name));
}
