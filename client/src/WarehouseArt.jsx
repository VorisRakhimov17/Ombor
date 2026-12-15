import { Icon } from './ui.jsx';

// Kirish sahifasidagi markaziy tasvir: yorug' halqa ichida izometrik ombor (qutilar to'plami)
const S = 30; // bitta quti o'lchami
const iso = (x, y, z) => [(x - y) * S * 0.866, (x + y) * S * 0.5 - z * S];
const pts = (arr) => arr.map((p) => iso(...p).map((n) => n.toFixed(1)).join(',')).join(' ');

// Har bir katakdagi qutilar balandligi (javonlar)
const HEIGHTS = [
  [4, 3, 3, 2, 1],
  [3, 4, 2, 2, 1],
  [3, 2, 3, 1, 0],
  [2, 2, 1, 2, 1],
  [1, 1, 0, 1, 2],
];
// Yorug' (hozir harakatdagi) qutilar: [x, y, z]
const LIVE = new Set(['1,1,3', '3,3,1', '0,2,2']);

const cubes = [];
HEIGHTS.forEach((row, x) => row.forEach((h, y) => { for (let z = 0; z < h; z++) cubes.push([x, y, z]); }));
cubes.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2]);

const N = HEIGHTS.length;
const floor = [];
for (let i = 0; i <= N + 1; i++) {
  floor.push([iso(i - 0.5, -0.5, 0), iso(i - 0.5, N + 0.5, 0)]);
  floor.push([iso(-0.5, i - 0.5, 0), iso(N + 0.5, i - 0.5, 0)]);
}

// Halqa atrofidagi nuqtalar: [burchak, ikonka, nomi]
const NODES = [
  [-128, 'in', 'Kirim'],
  [-52, 'scan', 'Hisob'],
  [8, 'out', 'Sotuv'],
  [62, 'chart', 'Hisobot'],
  [128, 'tag', 'Narx'],
  [196, 'history', 'Tarix'],
];

export default function WarehouseArt() {
  const R = 45.4; // foizda: halqa radiusi 236 / 520
  return (
    <div className="wh-art" aria-hidden="true">
      <svg viewBox="-260 -260 520 520" className="wh-svg">
        <defs>
          <radialGradient id="whGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0" stopColor="#1e5bd8" stopOpacity=".55" />
            <stop offset=".55" stopColor="#0d2a66" stopOpacity=".35" />
            <stop offset="1" stopColor="#060c1a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="whRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7fb2ff" />
            <stop offset=".5" stopColor="#2a6cf0" stopOpacity=".35" />
            <stop offset="1" stopColor="#7fb2ff" />
          </linearGradient>
          <filter id="whBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
        </defs>

        <circle r="236" fill="url(#whGlow)" />
        <circle r="236" fill="none" stroke="url(#whRing)" strokeWidth="1.6" opacity=".9" />
        <circle r="236" fill="none" stroke="#4d8dff" strokeWidth="10" opacity=".08" filter="url(#whBlur)" />
        <g className="wh-spin">
          <circle r="212" fill="none" stroke="#3b7bff" strokeOpacity=".28" strokeDasharray="2 10" />
          <circle r="178" fill="none" stroke="#3b7bff" strokeOpacity=".14" strokeDasharray="60 18 4 18" />
        </g>
        <g className="wh-spin rev">
          <path d="M-150 -170 A230 230 0 0 1 170 -150" fill="none" stroke="#9cc3ff" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M120 190 A230 230 0 0 1 -200 110" fill="none" stroke="#9cc3ff" strokeOpacity=".3" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* markazdan nuqtalarga chiziqlar */}
        {NODES.map(([a]) => {
          const r = (a * Math.PI) / 180;
          return <line key={a} className="wh-link" x1="0" y1="-10" x2={(Math.cos(r) * 236).toFixed(1)} y2={(Math.sin(r) * 236).toFixed(1)} />;
        })}

        <g transform="translate(0 -10)">
          {floor.map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1] - 36} x2={b[0]} y2={b[1] - 36} stroke="#3b7bff" strokeOpacity=".18" strokeWidth=".8" />
          ))}
          <g transform="translate(0 -36)">
            {cubes.map(([x, y, z]) => {
              const live = LIVE.has(`${x},${y},${z}`);
              return (
                <g key={`${x}${y}${z}`} className={live ? 'wh-cube live' : 'wh-cube'}>
                  <polygon className="f-top" points={pts([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]])} />
                  <polygon className="f-left" points={pts([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]])} />
                  <polygon className="f-right" points={pts([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]])} />
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {NODES.map(([a, icon, name], i) => {
        const r = (a * Math.PI) / 180;
        return (
          <span key={name} className="wh-node" style={{ left: 50 + Math.cos(r) * R + '%', top: 50 + Math.sin(r) * R + '%', animationDelay: i * 0.6 + 's' }} title={name}>
            <Icon name={icon} size={16} />
          </span>
        );
      })}
    </div>
  );
}
