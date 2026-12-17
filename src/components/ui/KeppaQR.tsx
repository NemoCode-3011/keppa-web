import { useMemo } from "react";
import qrcode from "qrcode-generator";

const INK = "#0E3B2E";

// A real, scannable QR in Keppa's style: round dots, soft corner markers, and the logo in the middle.
// It uses the highest error correction, so the code still scans with the logo covering the centre.
export function KeppaQR({ value, size = 168 }: { value: string; size?: number }) {
  const { n, dots } = useMemo(() => {
    const qr = qrcode(0, "H");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    const mid = count / 2;
    const hole = count * 0.13;

    const inCorner = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);
    const inLogo = (r: number, c: number) => Math.abs(r + 0.5 - mid) < hole && Math.abs(c + 0.5 - mid) < hole;

    const list: [number, number][] = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c) && !inCorner(r, c) && !inLogo(r, c)) list.push([r, c]);
      }
    }
    return { n: count, dots: list };
  }, [value]);

  const s = 100 / n; // one module, in viewBox units
  const logo = n * 0.13 * 2 * s * 0.9;
  const logoAt = 50 - logo / 2;
  const corners: [number, number][] = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ];

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="QR code to open Keppa in Pi Browser">
      {dots.map(([r, c]) => (
        <circle key={`${r}-${c}`} cx={(c + 0.5) * s} cy={(r + 0.5) * s} r={s * 0.42} fill={INK} />
      ))}

      {corners.map(([r, c]) => (
        <g key={`${r}-${c}`}>
          <rect
            x={c * s + s * 0.5}
            y={r * s + s * 0.5}
            width={s * 6}
            height={s * 6}
            rx={s * 1.8}
            fill="none"
            stroke={INK}
            strokeWidth={s}
          />
          <rect x={c * s + s * 2} y={r * s + s * 2} width={s * 3} height={s * 3} rx={s * 0.9} fill={INK} />
        </g>
      ))}

      {/* The Keppa mark in the middle, on a paper patch so it reads cleanly */}
      <rect x={logoAt - 1.5} y={logoAt - 1.5} width={logo + 3} height={logo + 3} rx={logo * 0.28} fill="#F4F2EC" />
      <g transform={`translate(${logoAt} ${logoAt}) scale(${logo / 96})`}>
        <rect width="96" height="96" rx="24" fill={INK} />
        <path d="M32 22V74M66 22L36 50" stroke="#F4F2EC" strokeWidth="10" strokeLinecap="round" />
        <path d="M40 52L52 66L72 40" stroke="#C8F25A" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  );
}