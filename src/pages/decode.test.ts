// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeClock, type FakeClock } from '../test/fake-clock';
import { loadPage } from '../test/load-page';
import { getById } from '../ui/dom';
import { decodeErrorMessage } from '../ui/messages';
import { MIN_REVEAL_MS } from '../ui/reveal';
import { mountDecodePage } from './decode';
import { mountEncodePage } from './encode';

function elements() {
  return {
    input: getById(document, 'input', HTMLTextAreaElement),
    action: getById(document, 'action', HTMLButtonElement),
    error: getById(document, 'error', HTMLParagraphElement),
    output: getById(document, 'output', HTMLTextAreaElement),
    middle: getById(document, 'middle', HTMLDivElement),
  };
}

/** Every decode animation `<img>` on the page, wherever it is. */
function animations(): HTMLImageElement[] {
  return Array.from(document.querySelectorAll('img.decode-animation'));
}

/** Exactly one decode animation is showing, and it sits in #middle. */
function expectAnimationShowing(): void {
  const shown = animations();
  expect(shown).toHaveLength(1);
  const [img] = shown;
  expect(img.parentElement).toBe(elements().middle);
  expect(img.alt).toBe('Decoding…');
  expect(img.getAttribute('src')).toBeTruthy();
}

/** Pastes `text` into #input and presses the page's action button. */
function submit(text: string): void {
  const { input, action } = elements();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  action.click();
}

/** Mounts the Decode page on the current document with `clock` driving the reveal. */
function mountWithClock(clock: FakeClock): void {
  mountDecodePage(document, { now: clock.now, schedule: clock.schedule });
}

describe('Decode page', () => {
  let clock: FakeClock;

  beforeEach(() => {
    loadPage('decode/index.html');
    clock = createFakeClock();
    mountWithClock(clock);
  });

  /** No reveal is running: nothing scheduled, button enabled, output not busy, no animation. */
  function expectNoReveal(): void {
    const { action, output } = elements();
    expect(clock.pending()).toBe(0);
    expect(action.disabled).toBe(false);
    expect(output.hasAttribute('aria-busy')).toBe(false);
    expect(animations()).toHaveLength(0);
  }

  it('starts with an empty output and a hidden, empty error', () => {
    const { output, error } = elements();
    expect(output.value).toBe('');
    expect(output.readOnly).toBe(true);
    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
    expectNoReveal();
  });

  it('reveals CAATCGGCCGACCGTT as Ciao letter by letter, with the button disabled until the end', () => {
    submit('CAATCGGCCGACCGTT');
    const { action, output, error } = elements();
    expect(output.value).toBe('');
    expect(action.disabled).toBe(true);
    expect(output.getAttribute('aria-busy')).toBe('true');
    expect(error.hidden).toBe(true);
    expectAnimationShowing();

    clock.runUntil(MIN_REVEAL_MS / 2);
    expect(output.value).toBe('Ci');
    expect(action.disabled).toBe(true);
    expect(output.getAttribute('aria-busy')).toBe('true');
    expectAnimationShowing();

    clock.runUntil(MIN_REVEAL_MS);
    expect(output.value).toBe('Ciao');
    expect(action.disabled).toBe(false);
    expect(output.hasAttribute('aria-busy')).toBe(false);
    expect(error.hidden).toBe(true);
    expect(clock.pending()).toBe(0);
    expect(animations()).toHaveLength(0);
    expect(elements().middle.childElementCount).toBe(0);
  });

  it('ignores whitespace and case', () => {
    submit('caat cggc');
    clock.runToEnd();
    expect(elements().output.value).toBe('Ci');
  });

  it('clears the previous message before revealing the next one', () => {
    submit('CAATCGGCCGACCGTT');
    clock.runToEnd();
    submit('CAATCGGC');
    expect(elements().output.value).toBe('');
    expectAnimationShowing();
    clock.runToEnd();
    expect(elements().output.value).toBe('Ci');
    expectNoReveal();
  });

  it('shows the invalid-letters message, keeps the input and clears the output', () => {
    submit('CAAX');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe(decodeErrorMessage({ kind: 'invalid-letters', chars: ['X'] }));
    expect(input.value).toBe('CAAX');
    expect(output.value).toBe('');
    expectNoReveal();
  });

  it('shows the length message when the letters are not a multiple of four', () => {
    submit('CAATC');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe(decodeErrorMessage({ kind: 'bad-length', length: 5 }));
    expect(input.value).toBe('CAATC');
    expect(output.value).toBe('');
    expectNoReveal();
  });

  it('shows the unsupported-group message for a group with no character', () => {
    submit('GAAC');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe(
      decodeErrorMessage({ kind: 'unsupported-groups', groups: ['GAAC'] }),
    );
    expect(input.value).toBe('GAAC');
    expect(output.value).toBe('');
    expectNoReveal();
  });

  it('hides the error and shows the message once the input is fixed', () => {
    submit('CAAX');
    submit('CAATCGGCCGACCGTT');
    clock.runToEnd();
    const { output, error } = elements();
    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
    expect(output.value).toBe('Ciao');
  });

  it('clears a previous result when the next input fails', () => {
    submit('CAATCGGCCGACCGTT');
    clock.runToEnd();
    submit('CAATC');
    const { input, output, error } = elements();
    expect(output.value).toBe('');
    expect(error.hidden).toBe(false);
    expect(input.value).toBe('CAATC');
    expectNoReveal();
  });

  it('decodes empty or whitespace-only input to an empty message without an error', () => {
    submit('  \n');
    const { output, error } = elements();
    expect(output.value).toBe('');
    expect(error.hidden).toBe(true);
    expectNoReveal();
  });

  describe('with a header above a ==== separator', () => {
    const header = 'Some instructions\n\nAn url\n\nhttp://www.google.com/\n====\n';

    it('decodes only the DNA below the separator and keeps the paste in #input', () => {
      const pasted = `${header}CAATCGGCCGACCGTT`;
      submit(pasted);
      clock.runToEnd();
      const { input, output, error } = elements();
      expect(output.value).toBe('Ciao');
      expect(error.hidden).toBe(true);
      expect(error.textContent).toBe('');
      expect(input.value).toBe(pasted);
      expectNoReveal();
    });

    it('reports errors about the DNA below the separator, not the header', () => {
      // GATT is 0x8F and ACTG is 0x1E, neither a supported character. The header's own
      // letters would be an invalid-letters error if it were not ignored.
      const pasted = `${header}GATTACTG`;
      submit(pasted);
      const { input, output, error } = elements();
      expect(error.hidden).toBe(false);
      expect(error.textContent).toBe(
        decodeErrorMessage({ kind: 'unsupported-groups', groups: ['GATT', 'ACTG'] }),
      );
      expect(input.value).toBe(pasted);
      expect(output.value).toBe('');
      expectNoReveal();
    });
  });

  it('throws naming the ID when the markup is missing an element', () => {
    getById(document, 'error', HTMLParagraphElement).remove();
    expect(() => mountDecodePage(document)).toThrow('"error"');
  });
});

describe('Encode page to Decode page round trip', () => {
  // ’ is U+2019, è is U+00E8, … is U+2026 and € is U+20AC: all outside ASCII, all in the
  // supported set.
  const message = 'L’è bello… 5€';

  it('decodes the DNA the Encode page produced back to the exact message', () => {
    loadPage('index.html');
    mountEncodePage(document);
    submit(message);
    const encoded = elements();
    expect(encoded.error.hidden).toBe(true);
    const dna = encoded.output.value;
    expect(dna).toHaveLength(Array.from(message).length * 4);

    loadPage('decode/index.html');
    const clock = createFakeClock();
    mountWithClock(clock);
    submit(dna);
    clock.runToEnd();
    const decoded = elements();
    expect(decoded.error.hidden).toBe(true);
    expect(decoded.output.value).toBe(message);
  });
});
