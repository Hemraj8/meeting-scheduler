/** The first letters of someone's first and last name. */
export function Avatar({ name }: { name: string }) {
  const words = name.split(/\s+/).filter(Boolean);
  const initials = [words[0], words.length > 1 && words.at(-1)]
    .map((word) => (word ? [...word][0].toUpperCase() : ''))
    .join('');
  return (
    <span className="avatar" aria-hidden="true">
      {initials}
    </span>
  );
}
