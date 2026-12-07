import { describe, expect, it } from 'vitest';
import { webLink } from './link';

describe('webLink', () => {
  it('keeps a full address', () => {
    expect(webLink('https://meet.google.com/abc-defg-hij')).toBe('https://meet.google.com/abc-defg-hij');
  });
  it('adds https when the scheme is missing', () => {
    expect(webLink(' meet.google.com/abc ')).toBe('https://meet.google.com/abc');
  });
  it('is empty for nothing or for a word', () => {
    expect(webLink('')).toBeNull();
    expect(webLink(undefined)).toBeNull();
    expect(webLink('hello')).toBeNull();
  });
  it('refuses other schemes', () => {
    expect(webLink('javascript:alert(1)')).toBeNull();
    expect(webLink('file:///etc/passwd')).toBeNull();
  });
});
