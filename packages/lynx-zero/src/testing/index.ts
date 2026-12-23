/**
 * `@sigx/lynx-zero/testing` — the conformance surface that holds lynx-zero
 * components to the SAME contract zero's web components are held to.
 *
 * `expectAnatomy` wraps `@sigx/lynx-testing`'s TestNode tree into
 * `@sigx/zero/testing`'s `ElementLike` and runs `expectAnatomyElements` —
 * the identical seven rules (declared parts, closed state sets, declared
 * presence-only flags, per-part placements, `hiddenIn` both directions, the
 * part tree, modifier namespace). The rules are zero's; only the tree walk
 * is ours.
 *
 * `expectClassGrammar` is the lynx-specific half: on this platform the
 * `data-*` attributes are the machine-readable anatomy but the CLASSES are
 * what the stylesheet matches, and the two are only trustworthy together.
 * For every anatomy-carrying node it recomputes the expected `zx-*` set from
 * the node's own data attributes through the shared grammar and asserts the
 * rendered class list carries exactly that set (consumer extras allowed —
 * they are not in the `zx-` namespace).
 */
import type { Define } from '@sigx/lynx';
import { component } from '@sigx/lynx';
import type { ElementLike, ExpectAnatomyOptions } from '@sigx/zero/testing';
import { expectAnatomyElements } from '@sigx/zero/testing';
import type { Anatomy } from '@sigx/zero/contract/core';
import {
    DOMAIN_FLAG_PREFIX,
    FLAG_VOCABULARY,
    MOD_ATTR_PREFIX,
    axisClass,
    domainFlagKey,
    flagClass,
    layoutClass,
    modClass,
    orientationClass,
    partClass,
    placementClass,
    stateClass,
} from '@sigx/zero/contract/core';
import type { ForcedFlags } from '../contract/axes-context.js';
import { provideForcedFlags } from '../contract/axes-context.js';

export type { ForcedFlags } from '../contract/axes-context.js';
export { provideForcedFlags } from '../contract/axes-context.js';

export type ForceStatesProps =
    /** Flags to force (`{ pressed: true }`, `{ 'focus-visible': true }`, …); a domain flag by its key (`{ 'x-unread': true }`). `false` forces a flag off. */
    & Define.Prop<'flags', Readonly<Record<string, boolean>>, true>
    /** Narrow the forcing to these part names (default: every part whose anatomy declares the flag). */
    & Define.Prop<'parts', readonly string[], false>
    & Define.Slot<'default'>;

/**
 * Force interaction flags onto every lynx-zero part below — for DISPLAY:
 * the showcase state-matrix gallery and screenshot QA, where a held press
 * or a keyboard focus ring cannot be produced without input. Each flag
 * lands only on the parts whose anatomy declares it (a switch's `pressed`
 * on its control, not its root), as both the `zx-f-*` class and the
 * `data-*` attribute, so a forced tree still passes `expectAnatomy` and
 * `expectClassGrammar`. A nearer `ForceStates` replaces an outer one.
 *
 * Reaches every part that stamps its carrier's axes (all pilot components),
 * including a toast viewport's cards: the viewport carries the forcing
 * across its portal into the overlay outlet.
 *
 * ```tsx
 * <ForceStates flags={{ pressed: true }}>
 *     <Button color="primary"><text>Held</text></Button>
 * </ForceStates>
 * ```
 */
export const ForceStates = component<ForceStatesProps>(({ props, slots }) => {
    provideForcedFlags((): ForcedFlags => ({ flags: props.flags, parts: props.parts }));
    return () => slots.default?.();
}, { name: 'ForceStates' });

/**
 * The rendered-node slice the oracles read — STRUCTURAL on purpose, so this
 * subpath carries no type dependency on `@sigx/lynx-testing`:
 * `TestNode` satisfies it as-is, and so would any renderer with the same
 * tree shape.
 */
export interface ConformanceNode {
    props: Record<string, unknown>;
    children: ConformanceNode[];
    parent: ConformanceNode | null;
    _class?: string;
}

/**
 * Attribute semantics over TestNode props: presence-only flags render as
 * `''`, `hidden` may be a boolean, everything else stringifies. `null` means
 * absent — the shape `ElementLike` requires.
 */
function attributeValue(raw: unknown): string | null {
    if (raw === undefined || raw === null || raw === false) return null;
    if (raw === true) return '';
    return String(raw);
}

/**
 * `bridges` maps a portaled node to its logical parent: the parent walk of
 * every node BELOW it crosses the portal boundary too, so a part two portals
 * deep (a submenu's item: sub-popup → popup) still finds its ancestors.
 */
function wrap(node: ConformanceNode, bridges?: ReadonlyMap<ConformanceNode, ConformanceNode>): ElementLike {
    return {
        getAttribute: (name) => attributeValue(node.props[name]),
        getAttributeNames: () =>
            Object.keys(node.props).filter((name) => attributeValue(node.props[name]) !== null),
        parent: () => {
            const parent = bridges?.get(node) ?? node.parent;
            return parent ? wrap(parent, bridges) : null;
        },
    };
}

function collect(node: ConformanceNode, scope: string, out: ConformanceNode[]): void {
    if (attributeValue(node.props['data-scope']) === scope) out.push(node);
    for (const child of node.children) collect(child, scope, out);
}

export interface LynxExpectAnatomyOptions extends ExpectAnatomyOptions {
    /**
     * Parts the overlay outlet hosts on this platform. The anatomy's
     * `parent` names the LOGICAL containing part; on the web these parts
     * keep their DOM position (the top layer promotes without moving), but
     * lynx has no top layer, so the runtime teleports them into the outlet —
     * the lynx spelling of the same contract, like unmounting is the lynx
     * spelling of `hiddenIn`. For each listed part the adapter re-parents
     * the node onto the first rendered instance of its declared parent
     * before the oracle's tree rule runs; every other rule sees the node
     * untouched. Single-instance per scope, like these conformance tests
     * generally are.
     */
    portaled?: readonly string[];
}

/**
 * Zero's anatomy oracle over a rendered TestNode tree — pass the `container`
 * from `@sigx/lynx-testing`'s `render()` (or any subtree root).
 */
export function expectAnatomy(root: ConformanceNode, anatomy: Anatomy, options: LynxExpectAnatomyOptions = {}): void {
    const nodes: ConformanceNode[] = [];
    collect(root, anatomy.scope, nodes);
    const { portaled, ...oracleOptions } = options;
    const firstOfPart = new Map<string, ConformanceNode>();
    for (const node of nodes) {
        const part = attributeValue(node.props['data-part']);
        if (part !== null && !firstOfPart.has(part)) firstOfPart.set(part, node);
    }
    const carrier = Object.prototype.hasOwnProperty.call(anatomy.parts, 'root') ? 'root' : anatomy.partNames()[0];
    // Each portaled node's logical parent, so every walk crosses its portal.
    const bridges = new Map<ConformanceNode, ConformanceNode>();
    for (const node of nodes) {
        const part = attributeValue(node.props['data-part']);
        if (part === null || !portaled?.includes(part)) continue;
        const declaredParent = anatomy.parts[part]?.parent;
        const logical = declaredParent !== undefined ? firstOfPart.get(declaredParent) : undefined;
        if (logical) bridges.set(node, logical);
    }
    const mapped = nodes.map((node) => {
        const part = attributeValue(node.props['data-part']);
        const props = part !== null && part !== carrier
            ? withoutPushedDownAxes(node, part, anatomy, carrier, firstOfPart.get(carrier))
            : node.props;
        // Descendants keep their REAL chain up to a portaled node, where the
        // bridge takes the walk to its logical parent.
        const parent = bridges.get(node) ?? node.parent;
        return props === node.props && parent === node.parent
            ? wrap(node, bridges)
            : wrap({ props, children: node.children, parent }, bridges);
    });
    expectAnatomyElements(mapped, anatomy, oracleOptions);
}

const NAMED_AXES = ['color', 'size', 'variant'] as const;

/**
 * Axis push-down is the lynx spelling of the carrier rule. Zero requires a
 * named axis (`data-color`/`-size`/`-variant`) to render on the scope's
 * carrier only, unless a part declares it `carries` the axis. On the web a
 * part inherits the carrier's axis through a descendant selector; lynx CSS
 * has none, so every part STAMPS the carrier's resolved axes
 * (`contract/axes-context.ts`). The same value then appears on parts zero
 * does not expect it on.
 *
 * So a stamped axis is checked HERE, against the provider it came from, and
 * hidden from the oracle's carrier rule (which still checks the value on
 * the carrier itself). The source is the nearest provider above the part —
 * the carrier, or a nearer part that declares it `carries` the axis
 * (zero#94: the nearest carrier wins) — or else the scope's first rendered
 * carrier, for parts that render beside
 * the carrier rather than inside it (a dialog's backdrop beside its
 * trigger). A value that disagrees with that carrier, or that no carrier
 * renders at all, is not push-down, so it fails. A part that declares
 * `carries` keeps its attribute for zero's own rule.
 */
function withoutPushedDownAxes(
    node: ConformanceNode,
    part: string,
    anatomy: Anatomy,
    carrier: string,
    firstCarrier: ConformanceNode | undefined,
): Record<string, unknown> {
    const carries: readonly string[] = anatomy.parts[part]?.carries ?? [];
    let props: Record<string, unknown> | null = null;
    for (const axis of NAMED_AXES) {
        const attr = `data-${axis}`;
        const value = attributeValue(node.props[attr]);
        if (value === null || carries.includes(axis)) continue;
        const source = nearestProvider(node, anatomy, carrier, axis) ?? firstCarrier;
        const expected = source ? attributeValue(source.props[attr]) : null;
        if (expected !== value) {
            const sourcePart = source ? attributeValue(source.props['data-part']) : null;
            throw new Error(
                `[@sigx/lynx-zero] expectAnatomy(${anatomy.scope}): part "${part}" renders ${attr}="${value}" but `
                + (expected === null
                    ? `no carrier ("${carrier}") renders ${attr} for it to be pushed down from`
                    : sourcePart !== null && sourcePart !== carrier
                        ? `its nearest provider ("${sourcePart}", which carries "${axis}") renders ${attr}="${expected}" — a pushed-down axis must match its provider`
                        : `its carrier ("${carrier}") renders ${attr}="${expected}" — a pushed-down axis must match the carrier`),
            );
        }
        props ??= { ...node.props };
        delete props[attr];
    }
    return props ?? node.props;
}

/**
 * The nearest provider of `axis` above a part: the carrier, or — nearer —
 * a part whose anatomy declares it `carries` the axis and renders it (a
 * re-carrying part stamps its own value, or passes its provider's through,
 * so the attribute it renders IS the value below it). Nearest wins, the
 * lynx spelling of zero's "nearest carrier wins".
 */
function nearestProvider(node: ConformanceNode, anatomy: Anatomy, carrier: string, axis: string): ConformanceNode | undefined {
    for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
        if (attributeValue(ancestor.props['data-scope']) !== anatomy.scope) continue;
        const part = attributeValue(ancestor.props['data-part']);
        if (part === carrier) return ancestor;
        if (part === null) continue;
        const carries: readonly string[] = anatomy.parts[part]?.carries ?? [];
        if (carries.includes(axis) && attributeValue(ancestor.props[`data-${axis}`]) !== null) return ancestor;
    }
    return undefined;
}

export interface ExpectClassGrammarOptions {
    /** Custom axes the component renders (`data-<axis>`), like `expectAnatomy`. */
    axes?: readonly string[];
}

const CONTRACT_VALUE_ATTRS = new Set(['data-color', 'data-size', 'data-variant']);
const FLAGS = new Set<string>(FLAG_VOCABULARY);

/**
 * The classes' own oracle: recompute the expected `zx-*` set from each
 * anatomy-carrying node's data attributes and assert the rendered class list
 * matches it exactly (extras outside the `zx-` namespace are consumer
 * classes and pass through).
 *
 * Throws a plain `Error` like the anatomy oracle, so it runs under any test
 * runner.
 */
export function expectClassGrammar(root: ConformanceNode, anatomy: Anatomy, options: ExpectClassGrammarOptions = {}): void {
    const nodes: ConformanceNode[] = [];
    collect(root, anatomy.scope, nodes);
    if (nodes.length === 0) {
        throw new Error(`[@sigx/lynx-zero] expectClassGrammar(${anatomy.scope}): no parts rendered for this scope`);
    }
    const customAxisAttrs = new Set((options.axes ?? []).map((axis) => `data-${axis}`));

    for (const node of nodes) {
        const el = wrap(node);
        const part = el.getAttribute('data-part') ?? '(missing data-part)';
        const expected = new Set<string>([partClass(anatomy.scope, part)]);
        for (const attr of el.getAttributeNames()) {
            const value = el.getAttribute(attr)!;
            if (attr === 'data-state') expected.add(stateClass(value));
            else if (attr === 'data-orientation') expected.add(orientationClass(value));
            else if (attr === 'data-placement') expected.add(placementClass(value));
            else if (attr.startsWith('data-l-')) expected.add(layoutClass(attr.slice(7), value));
            else if (CONTRACT_VALUE_ATTRS.has(attr) || customAxisAttrs.has(attr)) {
                expected.add(axisClass(attr.slice(5), value));
            } else if (attr.startsWith(MOD_ATTR_PREFIX)) {
                expected.add(modClass(attr.slice(MOD_ATTR_PREFIX.length)));
            } else if (attr.startsWith(DOMAIN_FLAG_PREFIX)) {
                expected.add(flagClass(domainFlagKey(attr.slice(DOMAIN_FLAG_PREFIX.length))));
            } else if (attr.startsWith('data-') && FLAGS.has(attr.slice(5))) {
                expected.add(flagClass(attr.slice(5)));
            }
        }
        const rendered = new Set(
            String(node._class ?? node.props['class'] ?? '')
                .split(/\s+/)
                .filter((cls) => cls.startsWith('zx-')),
        );
        const missing = [...expected].filter((cls) => !rendered.has(cls));
        const extra = [...rendered].filter((cls) => !expected.has(cls));
        if (missing.length > 0 || extra.length > 0) {
            throw new Error(
                `[@sigx/lynx-zero] expectClassGrammar(${anatomy.scope}): part "${part}" classes disagree with its data attributes`
                + (missing.length ? ` — missing: ${missing.join(', ')}` : '')
                + (extra.length ? ` — unexpected: ${extra.join(', ')}` : ''),
            );
        }
    }
}
