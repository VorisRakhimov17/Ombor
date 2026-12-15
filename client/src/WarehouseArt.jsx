// Kirish sahifasidagi sahna: izometrik ombor zali — javon qatorlari, yo'laklar va pol belgilari
const S = 26; // bitta quti o'lchami
const iso = (x, y, z) => [(x - y) * S * 0.866, (x + y) * S * 0.5 - z * S];
const pts = (arr) => arr.map((p) => iso(...p).map((n) => n.toFixed(1)).join(',')).join(' ');

// Javon qatorlari: har biri [x boshlanishi, y, uzunlik, balandliklar]
const RACKS = [
  [0, 0, [3, 4, 2, 4, 3, 2, 3]],
  [0, 3, [2, 3, 4, 1, 3, 4, 2]],
  [0, 6, [4, 2, 3, 3, 1, 2, 4]],
  [0, 9, [1, 3, 2, 4, 2, 3, 1]],
];
// Hozir harakatdagi (yorug') qutilar
const LIVE = new Set(['3,0,3', '2,3,3', '5,6,1', '1,9,2', '6,6,3']);

const cubes = [];
RACKS.forEach(([x0, y, hs]) => hs.forEach((h, i) => { for (let z = 0; z < h; z++) cubes.push([x0 + i, y, z]); }));
cubes.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[2] - b[2]);

const W = 7, D = 10; // zal o'lchami (katakda)
const grid = [];
for (let i = -1; i <= W + 1; i++) grid.push([iso(i, -1, 0), iso(i, D + 1, 0)]);
for (let j = -1; j <= D + 1; j++) grid.push([iso(-1, j, 0), iso(W + 1, j, 0)]);
// yo'lak belgilari (javonlar orasidagi sariq chiziqlar)
const aisles = [1.5, 4.5, 7.5].map((y) => [iso(-0.6, y + 0.5, 0), iso(W + 0.6, y + 0.5, 0)]);

export default function WarehouseArt() {
  return (
    <svg viewBox="-292 -128 520 400" className="wh-svg" aria-hidden="true">
      <g>
        {grid.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="wh-grid" />)}
        {aisles.map(([a, b], i) => <line key={'a' + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="wh-aisle" />)}
      </g>
      {cubes.map(([x, y, z]) => {
        const live = LIVE.has(`${x},${y},${z}`);
        return (
          <g key={`${x}-${y}-${z}`} className={live ? 'wh-cube live' : 'wh-cube'}>
            <polygon className="f-top" points={pts([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]])} />
            <polygon className="f-left" points={pts([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]])} />
            <polygon className="f-right" points={pts([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]])} />
          </g>
        );
      })}
    </svg>
  );
}
