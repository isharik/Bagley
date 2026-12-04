/** Three independent paths meeting at a shared center. Original Bagley identity. */
export function Logo({
  wordmark = true,
  inverse = false,
  size = 32,
}: {
  wordmark?: boolean;
  inverse?: boolean;
  size?: number;
}) {
  return (
    <span className={`bagley-logo ${inverse ? 'inverse' : ''}`}>
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 5c-7.7 0-14 6.3-14 14v5h8v-5a6 6 0 0 1 6-6h5V5h-5Z" fill="currentColor" />
        <path
          d="M24 5c-7.7 0-14 6.3-14 14v5h8v-5a6 6 0 0 1 6-6h5V5h-5Z"
          transform="rotate(120 24 24)"
          fill="currentColor"
        />
        <path
          d="M24 5c-7.7 0-14 6.3-14 14v5h8v-5a6 6 0 0 1 6-6h5V5h-5Z"
          transform="rotate(240 24 24)"
          fill="currentColor"
        />
      </svg>
      {wordmark && <span>bagley</span>}
    </span>
  );
}
