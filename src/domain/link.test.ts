import { describe, expect, it } from 'vitest';
import { lessonLinks, webLink } from './link';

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

describe('lessonLinks', () => {
  const students = [
    { id: 'a', name: 'Ann', link: 'meet.google.com/x' },
    { id: 'b', name: 'Bob', link: 'https://meet.google.com/x' },
    { id: 'c', name: 'Cy' },
  ];
  it('lists each address once and skips students without one', () => {
    expect(lessonLinks({ studentIds: ['a', 'b', 'c'] }, students)).toEqual([
      { name: 'Ann', url: 'https://meet.google.com/x' },
    ]);
  });
});
