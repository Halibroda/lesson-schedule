/**
 * A link a person typed, made safe to open: only http and https, and a missing
 * scheme is added. Returns null when it is empty or not a usable web address.
 */
export function webLink(raw: string | undefined): string | null {
  const text = (raw ?? '').trim();
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.hostname.includes('.') || url.hostname === 'localhost' ? url.href : null;
  } catch {
    return null;
  }
}

/** The distinct, usable lesson links of the students in a lesson. */
export function lessonLinks(
  lesson: { studentIds: string[] },
  students: { id: string; name: string; link?: string }[],
): { name: string; url: string }[] {
  const seen = new Set<string>();
  const links: { name: string; url: string }[] = [];
  for (const id of lesson.studentIds) {
    const student = students.find((s) => s.id === id);
    const url = webLink(student?.link);
    if (student && url && !seen.has(url)) {
      seen.add(url);
      links.push({ name: student.name, url });
    }
  }
  return links;
}
