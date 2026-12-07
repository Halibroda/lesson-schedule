/** How a student's name is shown in the schedule. */
export function scheduleName(name: string): string {
  return name.trim().toLowerCase() === 'tolia' ? 'The Best Student (Anatolii)' : name;
}
