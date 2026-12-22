import type { ReactNode } from "react";

/* Each scene is drawn on a 975 grid; the button shows the "event screen" part of it. */

const W = "#fff";
const Face = ({ x, y, s = 1, fill = W }: { x: number; y: number; s?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}><circle cy="-34" r="30" /><path d="M-56 50a56 50 0 0 1 112 0z" /></g>
);
const Shutter = () => <g className="a-tap"><circle cx="106" cy="880" r="38" fill="none" stroke={W} strokeWidth="9" /><circle cx="106" cy="880" r="22" fill={W} /></g>;
const tiles = (() => {
  // A 9 x 9 grid; the "logo" is the T shape in the middle
  const out: { x: number; y: number; on: boolean; d: number }[] = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const on = (r >= 1 && r <= 2 && c >= 1 && c <= 7) || (r >= 3 && r <= 7 && c >= 3 && c <= 5);
    out.push({ x: 419 + c * 58, y: 407 + r * 58, on, d: ((r * 7 + c * 5) % 13) / 5 });
  }
  return out;
})();
const QR = "11110101111 10010001001 10110101101 11110001111 00001010000 10110111010 01001010110 11110100110 10010111001 10110010110 11110101011".split(" ");

const scenes: Record<string, ReactNode> = {
  photobooth: (
    <>
      <Face x={106} y={610} s={1.15} />
      <Shutter />
      <g className="a-develop">
        <rect x="488" y="436" width="387" height="479" fill={W} />
        <rect x="514" y="462" width="335" height="355" fill="#ffd166" />
        <circle cx="770" cy="545" r="46" fill="var(--red)" />
        <path d="M514 817V700l90-70 80 60 90-90 75 60v157z" fill="#2a9d8f" />
        <Face x={681} y={735} s={1.65} fill="#0c182c" />
        <path d="M610 634l28-50 44 34 44-34 28 50z" fill="var(--red)" />
        <rect x="514" y="842" width="190" height="18" fill="#214397" /><rect x="514" y="874" width="120" height="14" fill="#b9c6e2" />
      </g>
    </>
  ),
  entry: (
    <>
      <g transform="translate(29 560) scale(14)" fill={W}>{QR.flatMap((row, r) => [...row].map((v, c) => v === "1" && <rect key={`${r}-${c}`} x={c} y={r} width="1.03" height="1.03" />))}</g>
      <rect className="a-scan" x="16" y="556" width="180" height="9" fill="#ffd166" />
      <g className="a-badge">
        <path d="M640 376h16v70h-16zM706 376h16v70h-16z" fill="#8ea6da" />
        <rect x="500" y="436" width="362" height="470" fill={W} />
        <rect x="500" y="436" width="362" height="74" fill="var(--red)" />
        <Face x={681} y={640} s={1.25} fill="#214397" />
        <rect x="560" y="736" width="242" height="26" fill="#0c182c" /><rect x="600" y="780" width="162" height="16" fill="#b9c6e2" />
      </g>
      <g className="a-tick"><circle cx="850" cy="880" r="58" fill="#2a9d8f" /><path d="M822 880l20 21 37-42" fill="none" stroke={W} strokeWidth="13" /></g>
    </>
  ),
  mosaic: (
    <>
      <Face x={106} y={610} s={1.15} />
      <Shutter />
      {tiles.map((t) => <rect key={`${t.x}-${t.y}`} x={t.x} y={t.y} width="52" height="52" className={t.on ? "a-tile" : undefined} style={t.on ? { animationDelay: `${t.d}s` } : undefined} fill={t.on ? ["#fff", "#ffd166", "#f6b8a6", "#c9d6f2"][(t.x + t.y) % 4] : "#3657ab"} />)}
      <rect className="a-fly" x="80" y="585" width="52" height="52" fill="#ffd166" />
    </>
  ),
  slingshot: (
    <>
      <path className="a-band" d="M30 560L106 560L182 560" fill="none" stroke={W} strokeWidth="9" />
      <g className="a-shot"><circle cx="106" cy="560" r="46" fill={W} /><Face x={106} y={572} s={0.5} fill="var(--red)" /></g>
      {[[500, 500, -7], [700, 470, 5], [590, 690, 4], [795, 680, -5], [480, 850, 6], [710, 870, -3]].map(([x, y, r], i) => (
        <g key={i} className="a-land" style={{ animationDelay: `${i * 0.5}s` }}><g transform={`translate(${x} ${y}) rotate(${r})`}>
          <rect x="-68" y="-74" width="136" height="148" fill={W} /><rect x="-58" y="-64" width="116" height="104" fill={["#ffd166", "#f6b8a6", "#a9dcd3"][i % 3]} /><Face x={0} y={12} s={0.55} fill="#0c182c" />
        </g></g>
      ))}
    </>
  ),
  social: (
    <>
      <text x="106" y="690" textAnchor="middle" fontSize="190" fontWeight="800" fill={W} fontFamily="Red Hat Display, sans-serif">#</text>
      <g className="a-tap" fill={W}><rect x="46" y="850" width="120" height="50" /><path d="M96 862h20v26h-20z" fill="var(--red)" /></g>
      <g>{[412, 600, 788].map((x, i) => (
        <g key={x} className={i === 1 ? "a-roll down" : "a-roll"}>
          {[0, 1, 2, 3, 4, 5].map((k) => { const y = 400 + k * 236 - (i === 1 ? 472 : 0); const c = ["#ffd166", "#f6b8a6", "#a9dcd3"][(k + i) % 3]; return (
            <g key={k}><rect x={x} y={y} width="164" height="212" fill={W} /><rect x={x + 12} y={y + 12} width="140" height="116" fill={c} /><rect x={x + 12} y={y + 146} width="110" height="14" fill="#0c182c" /><rect x={x + 12} y={y + 172} width="74" height="12" fill="#b9c6e2" /></g>
          ); })}
        </g>
      ))}</g>
    </>
  ),
};

/** Moving picture of the event screen for one activity. Decorative: the button carries the name. */
export default function Art({ scene }: { scene: string }) {
  return (
    <svg className="art" viewBox="388 376 587 599" aria-hidden="true">
      {scenes[scene] ?? <path fill="#fff" d="M560 500H803V743H657V594H739V553H560ZM560 594H613V743H560Z" />}
    </svg>
  );
}
