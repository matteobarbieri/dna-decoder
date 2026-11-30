// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { loadPage } from '../test/load-page';
import { getById } from '../ui/dom';
import { mountEncodePage } from './encode';

function elements() {
  return {
    input: getById(document, 'input', HTMLTextAreaElement),
    action: getById(document, 'action', HTMLButtonElement),
    error: getById(document, 'error', HTMLParagraphElement),
    output: getById(document, 'output', HTMLTextAreaElement),
  };
}

/** Types `text` into #input and presses Encode. */
function encodeText(text: string): void {
  const { input, action } = elements();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  action.click();
}

describe('Encode page', () => {
  beforeEach(() => {
    loadPage('encode/index.html');
    mountEncodePage(document);
  });

  it('starts with an empty output and a hidden, empty error', () => {
    const { output, error } = elements();
    expect(output.value).toBe('');
    expect(output.readOnly).toBe(true);
    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
  });

  it('encodes Ciao into the output and keeps the error hidden', () => {
    encodeText('Ciao');
    const { output, error } = elements();
    expect(output.value).toBe('CAATCGGCCGACCGTT');
    expect(error.hidden).toBe(true);
  });

  it('shows the error, keeps the input and clears the output for unsupported characters', () => {
    encodeText('Ciao 😀 ✓');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe("These characters can't be encoded: 😀 ✓");
    expect(input.value).toBe('Ciao 😀 ✓');
    expect(output.value).toBe('');
  });

  it('hides the error and shows the DNA once the input is fixed', () => {
    encodeText('Ciao 😀 ✓');
    encodeText('Ciao');
    const { output, error } = elements();
    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
    expect(output.value).toBe('CAATCGGCCGACCGTT');
  });

  it('clears a previous result when the next message fails', () => {
    encodeText('Ciao');
    encodeText('hi 😀');
    const { input, output, error } = elements();
    expect(output.value).toBe('');
    expect(error.hidden).toBe(false);
    expect(input.value).toBe('hi 😀');
  });

  it('encodes an empty message to empty DNA without an error', () => {
    encodeText('');
    const { output, error } = elements();
    expect(output.value).toBe('');
    expect(error.hidden).toBe(true);
  });

  it('throws naming the ID when the markup is missing an element', () => {
    getById(document, 'output', HTMLTextAreaElement).remove();
    expect(() => mountEncodePage(document)).toThrow('"output"');
  });
});
