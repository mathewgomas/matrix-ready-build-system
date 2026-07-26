import { describe, it, expect } from 'vitest';
import { add } from '../src/utils/add';

describe('add', () => {
  it('adds two numbers', () => {
    expect(add(1, 1)).toBe(2);
  });
});
