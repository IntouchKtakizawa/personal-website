export function TagList({ items, strong }: { items: string[]; strong?: boolean }) {
  return (
    <ul className={`tag-list${strong ? " tag-list--strong" : ""}`}>
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
