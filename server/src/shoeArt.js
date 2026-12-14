// Mahsulot rasmlari uchun oddiy SVG chizmalar (haqiqiy foto yuklanguncha)
/* ---------- Mahsulot rasmlari (SVG) ---------- */
export const SHAPES = {
  sneaker: (c) => `
    <path d="M12 78C20 74 34 60 46 42L70 54C88 62 112 66 140 70C168 74 186 82 188 96V100H12Z" fill="${c.main}"/>
    <path d="M12 78C20 74 34 60 46 42L58 48C50 62 40 76 30 86L12 92Z" fill="${c.dark}" opacity=".5"/>
    <path d="M140 70C168 74 186 82 188 96V100H150C150 86 146 76 140 70Z" fill="${c.dark}" opacity=".35"/>
    <path d="M56 84C92 72 132 74 176 88" fill="none" stroke="${c.accent}" stroke-width="7" stroke-linecap="round"/>
    <path d="M74 56L80 66M86 59L92 69M98 61L104 71M110 63L116 73" stroke="${c.light}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M8 98H192C192 106 186 112 178 112H18C12 112 8 106 8 98Z" fill="${c.sole}"/>
    <path d="M8 104H192" stroke="${c.dark}" stroke-opacity=".18" stroke-width="2"/>`,
  boot: (c) => `
    <path d="M40 6H98V84C122 90 150 96 170 106C184 114 190 122 190 134H22V20C22 12 30 6 40 6Z" fill="${c.main}"/>
    <path d="M98 84C122 90 150 96 170 106C184 114 190 122 190 134H140C140 112 122 96 98 92Z" fill="${c.dark}" opacity=".3"/>
    <path d="M34 4H104V24H34Z" rx="6" fill="${c.light}"/>
    <path d="M60 30V80M48 40H74M48 54H74M48 68H74" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>
    <path d="M18 132H194V142C194 148 190 152 184 152H24C20 152 18 148 18 142Z" fill="${c.sole}"/>`,
  loafer: (c) => `
    <path d="M14 94C14 76 40 66 70 64C102 62 132 56 160 66C180 73 192 84 192 98H14Z" fill="${c.main}"/>
    <path d="M70 64C102 62 132 56 160 66C176 72 186 80 190 90C160 82 120 80 86 86Z" fill="${c.light}" opacity=".25"/>
    <path d="M96 70C120 66 142 66 160 72" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>
    <path d="M10 96H194V102C194 106 190 108 186 108H44V118H12Z" fill="${c.sole}"/>`,
  sandal: (c) => `
    <path d="M8 96C8 88 20 84 34 84H172C186 84 194 90 194 98V106H8Z" fill="${c.sole}"/>
    <path d="M8 92C8 88 20 82 34 82H172C186 82 194 88 194 94" fill="none" stroke="${c.light}" stroke-width="4"/>
    <path d="M44 84C50 58 70 46 92 46S130 60 134 84" fill="none" stroke="${c.main}" stroke-width="14" stroke-linecap="round"/>
    <path d="M118 84C122 66 138 58 152 58S176 68 178 84" fill="none" stroke="${c.accent}" stroke-width="12" stroke-linecap="round"/>`,
  kids: (c) => `
    <path d="M20 82C26 76 40 62 52 46L76 56C96 64 116 66 140 70C166 74 180 84 182 96V100H20Z" fill="${c.main}"/>
    <path d="M84 60L128 70M80 72L130 80" stroke="${c.accent}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="150" cy="84" r="6" fill="${c.light}"/>
    <path d="M14 98H188C188 106 182 112 174 112H24C18 112 14 106 14 98Z" fill="${c.sole}"/>`,
};
export function svg(shape, c) {
  const tall = shape === 'boot';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient></defs>
  <rect width="600" height="800" fill="url(#g)"/>
  <ellipse cx="300" cy="${tall ? 610 : 560}" rx="230" ry="22" fill="#000" opacity=".08"/>
  <g transform="translate(${tall ? 70 : 60} ${tall ? 250 : 300}) scale(${tall ? 2.35 : 2.4})">${SHAPES[shape](c)}</g>
</svg>`;
}
export const PAL = {
  qora:    { main: '#22232a', dark: '#000', light: '#8b8f99', accent: '#e9e9ec', sole: '#f1f0ec', bg1: '#f3f3f1', bg2: '#e4e4e0' },
  oq:      { main: '#f7f7f5', dark: '#9aa0a8', light: '#c9ccd2', accent: '#1d4ed8', sole: '#e6e3dc', bg1: '#e9edf3', bg2: '#d7dee8' },
  jigarrang:{ main: '#7a4a2a', dark: '#3d220f', light: '#d9b48a', accent: '#c58b55', sole: '#2a1a10', bg1: '#f4eee7', bg2: '#e7dccf' },
  kulrang: { main: '#9aa0a6', dark: '#4b5057', light: '#e5e7ea', accent: '#ff5a1f', sole: '#ffffff', bg1: '#eef0f2', bg2: '#dde1e5' },
  qizil:   { main: '#d7263d', dark: '#7a0f1e', light: '#ffd5da', accent: '#ffffff', sole: '#f5f5f5', bg1: '#fbefef', bg2: '#f0dcdc' },
  yashil:  { main: '#2f7d5b', dark: '#123d2b', light: '#bfe6d3', accent: '#f4d35e', sole: '#efeee9', bg1: '#edf4ef', bg2: '#d8e8dd' },
  bej:     { main: '#d9c2a3', dark: '#8a6f4e', light: '#f6ebdc', accent: '#5b4632', sole: '#3a2e24', bg1: '#f7f2ea', bg2: '#ebe1d2' },
  kok:     { main: '#2350c9', dark: '#0f2565', light: '#c9d7ff', accent: '#ffcf33', sole: '#f4f4f4', bg1: '#ecf0fb', bg2: '#d6def4' },
  pushti:  { main: '#f08bb4', dark: '#a3416b', light: '#ffe3ef', accent: '#7c3aed', sole: '#ffffff', bg1: '#fcf0f5', bg2: '#f1dbe5' },
};

export const RANG = { qora: 'Qora', oq: 'Oq', jigarrang: 'Jigarrang', kulrang: 'Kulrang', qizil: 'Qizil', yashil: 'Yashil', bej: 'Bej', kok: 'Ko\'k', pushti: 'Pushti' };
