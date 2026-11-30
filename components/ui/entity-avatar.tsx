export function EntityAvatar({
  name,
  imageUrl,
  size = 'md',
}: {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const sizeCls = size === 'lg' ? 'h-14 w-14 text-lg' : size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm';

  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        className={`${sizeCls} shrink-0 rounded-full border border-line bg-cream object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeCls} inline-flex shrink-0 items-center justify-center rounded-full border border-burgundy/25 bg-burgundy/10 font-display font-bold text-burgundy`}
    >
      {initial}
    </span>
  );
}
