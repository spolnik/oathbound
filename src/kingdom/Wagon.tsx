export function Wagon({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
    >
      <path d="M4 14V9a6 6 0 0 1 6-6h8a6 6 0 0 1 6 6v5M4 12h20M16 12V9c0-4 3-6 4-5M2 14h24l-3 6H5zM24 18l7 3" />
      {[8, 21].map((x) => (
        <g key={x} transform={"translate(" + x + ",24)"}>
          <circle r="4.8" />
          <path strokeWidth="1" d="M-4 0h8M0-4v8M-3-3l6 6M-3 3l6-6" />
        </g>
      ))}
    </svg>
  );
}
