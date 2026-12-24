/**
 * Marks toggled at a caret (richtext 0.6's stored marks): the text typed next
 * gets them, through the field's own typing formats, and through the bridge
 * where the field has none (the web element, older native builds).
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { fireEvent, waitForUpdate, type TestNode } from '@sigx/lynx-testing';
import { composeIn, docOf, element, installFakeElement, mountEditor, press, resetFakeElement, spies, tapAt, typeIn, type Mounted } from './editor/harness';

beforeEach(installFakeElement);
afterEach(resetFakeElement);

const button = (m: Mounted, label: string): TestNode =>
    m.container.findAllByType('view').find((v) => v._handlers.has('bindtap') && v.findByText(label))!;
const tap = async (m: Mounted, label: string): Promise<void> => {
    fireEvent.tap(button(m, label));
    await waitForUpdate();
};
const active = (m: Mounted, label: string): boolean => button(m, label).props['accessibility-status'] === 'selected';

for (const native of [true, false]) {
    describe(native ? 'a field with typing formats (iOS, Android)' : 'a field without them (web, older native builds)', () => {
        beforeEach(() => {
            element.typingFormats = native;
        });

        it('types with a mark turned on at the caret, and without it once turned off', async () => {
            const m = await mountEditor({ value: 'a', toolbar: true });
            const f = m.field(0);
            tapAt(f, 1);
            await tap(m, 'B');
            expect(active(m, 'B')).toBe(true);
            typeIn(f, 'b');
            typeIn(f, 'c');
            await waitForUpdate();
            expect(active(m, 'B')).toBe(true);
            await tap(m, 'B');
            expect(active(m, 'B')).toBe(false);
            typeIn(f, 'd');
            typeIn(f, 'e');
            await waitForUpdate();
            expect(m.controller.getMarkdown()).toBe('a**bc**de\n');
            expect(docOf(f).spans).toEqual([{ start: 1, end: 3, type: 'bold' }]);
        });

        it('types with a mark turned on in an empty block', async () => {
            const m = await mountEditor({ value: '', toolbar: true });
            const f = m.field(0);
            tapAt(f, 0);
            await tap(m, 'B');
            typeIn(f, 'a');
            typeIn(f, 'b');
            await waitForUpdate();
            expect(m.controller.getMarkdown()).toBe('**ab**\n');
            expect(active(m, 'B')).toBe(true);
        });

        it('combines marks, and drops them when the caret moves', async () => {
            const m = await mountEditor({ value: 'ab', toolbar: true });
            const f = m.field(0);
            tapAt(f, 1);
            await tap(m, 'B');
            await tap(m, 'I');
            typeIn(f, 'x');
            await waitForUpdate();
            expect(docOf(f).spans.map((s) => `${s.type}:${s.start}-${s.end}`).sort()).toEqual(['bold:1-2', 'italic:1-2']);
            tapAt(f, 1);
            await tap(m, 'S');
            tapAt(f, 3);
            typeIn(f, 'y');
            await waitForUpdate();
            expect(docOf(f).text).toBe('axby');
            expect(docOf(f).spans.some((s) => s.type === 'strike' || s.end > 2)).toBe(false);
        });
    });
}

describe('typing marks', () => {
    it('hold through an IME composition, without writing to the field', async () => {
        const m = await mountEditor({ value: 'a', toolbar: true });
        const f = m.field(0);
        tapAt(f, 1);
        await tap(m, 'B');
        composeIn(f, ['h', 'he', 'hey']);
        expect(docOf(f).spans).toEqual([{ start: 1, end: 4, type: 'bold' }]);
        typeIn(f, '!');
        await waitForUpdate();
        expect(m.controller.getMarkdown()).toBe('a**hey!**\n');
        expect(spies.setDocument).not.toHaveBeenCalled();
    });

    it('a mark toggled on and off again leaves the field as it was', async () => {
        const m = await mountEditor({ value: 'a', toolbar: true });
        const f = m.field(0);
        tapAt(f, 1);
        await tap(m, 'B');
        await tap(m, 'B');
        typeIn(f, 'b');
        await waitForUpdate();
        expect(m.controller.getMarkdown()).toBe('ab\n');
    });

    it('a command that drops them also resets the field', async () => {
        const m = await mountEditor({ value: 'a', toolbar: true });
        const f = m.field(0);
        tapAt(f, 1);
        await tap(m, 'B');
        await tap(m, 'H1');
        expect(active(m, 'B')).toBe(false);
        typeIn(f, 'b');
        await waitForUpdate();
        expect(m.controller.getMarkdown()).toBe('# ab\n');
    });

    it('only the field with the caret is told', async () => {
        const m = await mountEditor({ value: 'a\n\nb', toolbar: true });
        tapAt(m.field(1), 1);
        await tap(m, 'B');
        expect(spies.setTypingFormats).toHaveBeenCalledTimes(1);
        expect(spies.setTypingFormats.mock.calls[0][0]).toBe(m.field(1));
    });

    it('the heading buttons toggle back to a paragraph; controller.setHeading only sets', async () => {
        const m = await mountEditor({ value: 'a', toolbar: true });
        tapAt(m.field(0), 0);
        await tap(m, 'H2');
        expect(m.controller.getMarkdown()).toBe('## a\n');
        await tap(m, 'H2');
        expect(m.controller.getMarkdown()).toBe('a\n');
        m.controller.setHeading(2);
        m.controller.setHeading(2);
        await waitForUpdate();
        expect(m.controller.getMarkdown()).toBe('## a\n');
    });
});

describe('tables', () => {
    const TABLE = '| a | b |\n| - | - |\n| c | d |';

    it('Tab goes to the next cell and selects it, and adds a row after the last one', async () => {
        const m = await mountEditor({ value: TABLE });
        tapAt(m.field(0), 0);
        press(m.field(0), 'Tab');
        await waitForUpdate();
        expect(m.controller.getSelection()).toMatchObject({ anchor: { key: 'b-0.0.1', offset: 0 }, head: { key: 'b-0.0.1', offset: 1 } });
        tapAt(m.field(3), 1);
        press(m.field(3), 'Tab');
        await waitForUpdate();
        expect(m.fields()).toHaveLength(6);
    });

    it('ArrowDown keeps the column', async () => {
        const m = await mountEditor({ value: TABLE });
        tapAt(m.field(1), 0);
        press(m.field(1), 'ArrowDown');
        await waitForUpdate();
        expect(m.controller.getSelection()).toMatchObject({ anchor: { key: 'b-0.1.1' } });
    });
});
