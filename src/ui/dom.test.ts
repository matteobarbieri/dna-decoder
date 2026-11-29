// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { getById } from './dom';

describe('getById', () => {
  beforeEach(() => {
    document.body.innerHTML = '<textarea id="box"></textarea><div id="block"></div>';
  });

  it('returns the element when it exists and has the expected type', () => {
    const box = getById(document, 'box', HTMLTextAreaElement);
    expect(box).toBe(document.querySelector('textarea'));
  });

  it('throws naming the ID when the element is missing', () => {
    expect(() => getById(document, 'nope', HTMLTextAreaElement)).toThrow(
      'No element with id "nope" found.',
    );
  });

  it('throws naming the ID, the element found and the expected type', () => {
    expect(() => getById(document, 'block', HTMLTextAreaElement)).toThrow(
      'Element #block is a <div>, expected HTMLTextAreaElement.',
    );
  });
});
