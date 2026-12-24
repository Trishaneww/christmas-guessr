export function MapTileButton({ onClick, hasPin }: { onClick: () => void; hasPin: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={hasPin ? "Open the map to move your pin" : "Open the map to place your pin"}
      className="absolute right-3 bottom-3 block size-[88px] overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(16,24,40,.18),0_0_0_1px_rgba(16,24,40,.06)]"
    >
      <svg width="88" height="88" viewBox="0 0 96 96" aria-hidden="true">
        <defs>
          <radialGradient id="map-tile-ocean" cx="36%" cy="30%" r="80%">
            <stop offset="0" stopColor="#D4ECFB" />
            <stop offset=".5" stopColor="#A3D3F2" />
            <stop offset="1" stopColor="#74AEDA" />
          </radialGradient>
          <clipPath id="map-tile-clip">
            <circle cx="48" cy="50" r="40" />
          </clipPath>
        </defs>
        <circle cx="48" cy="50" r="40" fill="url(#map-tile-ocean)" />
        <g clipPath="url(#map-tile-clip)" fill="#B9DC9C" stroke="#8FBF74" strokeWidth=".8">
          <path d="M14 34 C24 22 42 20 56 22 C64 24 66 30 64 38 C58 44 56 52 50 56 C48 62 52 68 55 74 L51 75 C44 68 36 60 32 54 C24 50 18 44 14 34 Z" />
          <path d="M54 78 C60 76 68 80 70 86 L58 92 C56 86 52 82 54 78 Z" />
        </g>
        <path d="M52 40 C50 36 46 33 46 29 A6 6 0 0 1 58 29 C58 33 54 36 52 40 Z" fill="#C8322F" stroke="#fff" strokeWidth="1.5" />
        <circle cx="52" cy="29" r="2.2" fill="#fff" />
      </svg>
    </button>
  );
}
