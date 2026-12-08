// Shows a photo when there is one, otherwise the person's initials.
export default function Avatar({ src, name = '', className = '', size }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || '?';

  const sizeStyle = size ? { width: size, height: size } : {};

  if (src) {
    return <img src={src} alt={name} className={className} style={sizeStyle} referrerPolicy="no-referrer" />;
  }
  return (
    <div
      className={className}
      style={{
        ...sizeStyle,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#E6F4EF',
        color: '#044E3B',
        fontWeight: 700,
        fontSize: size ? `calc(${typeof size === 'number' ? `${size}px` : size} * 0.38)` : '1.25rem',
        borderRadius: '50%',
        userSelect: 'none',
      }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}
