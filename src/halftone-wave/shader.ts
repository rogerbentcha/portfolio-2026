// The halftone wave: a fragment shader that cross-fades two pictures of a card behind a band of
// rainbow dots. Every timing value was read off the reference clip frame by frame.

export const LW = 300
export const LH = 340 // the card canvas, in CSS px
const CARD = [8, 8, 292, 332] // card rectangle in px
const BTN = [150, 294] // centre of the clicked button in px
const BTN_BOX = [25, 274, 275, 314] // the button itself
export const DURATION = 1.78 // seconds: 94 frames at 53 fps

type Rows = [number, number][]

// The timeline. Each row is [t, value]; values in between are eased.
export const KEYS = {
  ro: [[0, 0.06], [0.02, 0.22], [0.06, 0.36], [0.1, 0.4], [0.27, 0.39], [0.29, 0.44], [0.31, 0.53], [0.33, 0.61], [0.35, 0.67], [0.37, 0.76], [0.39, 0.86], [0.41, 0.95], [0.44, 1.06], [0.48, 1.18], [0.54, 1.38], [0.6, 1.56], [0.7, 1.8], [0.8, 2]],
  ri: [[0, -0.06], [0.39, -0.06], [0.42, 0.05], [0.46, 0.13], [0.49, 0.2], [0.53, 0.29], [0.57, 0.4], [0.64, 0.6], [0.72, 0.85], [0.8, 1.05]],
  dissolve: [[0, 0], [0.02, 0.25], [0.06, 0.4], [0.1, 0.5], [0.15, 0.7], [0.2, 0.9], [0.23, 1]],
  arise: [[0, 0], [0.27, 0], [0.29, 1]],
  shape: [[0, 0], [0.28, 0], [0.34, 1]],
  squash: [[0, 0.3], [0.27, 0.3], [0.3, 1], [0.44, 1], [0.48, 0]],
  rim: [[0, 0], [0.44, 0], [0.55, 1], [0.72, 1], [0.86, 0.35], [0.97, 0]],
  bdisp: [[0, 1], [0.5, 1], [0.65, 0.8], [0.75, 0.5], [0.85, 0.2], [0.95, 0]],
  dot: [[0, 0.14], [0.27, 0.17], [0.34, 0.26]],
  hole: [[0, 0], [0.04, 0.005], [0.085, 0.013], [0.13, 0.027], [0.17, 0.045], [0.21, 0.07], [0.25, 0.08], [0.29, 0.077], [0.3, 0.06], [0.31, 0.02], [0.32, -0.006], [0.36, 0]],
  burst: [[0, 0.1], [0.42, 0.1], [0.5, 0.075], [0.57, 0.054], [0.62, 0.042], [0.66, 0.027], [0.72, 0.017], [0.79, 0.01], [0.89, 0]],
} satisfies Record<string, Rows>

/** The value of one keyframed track at progress t, eased between rows. */
export function kf(rows: Rows, t: number) {
  if (t <= rows[0][0]) return rows[0][1]
  for (let i = 1; i < rows.length; i++) {
    const [t1, v1] = rows[i]
    if (t > t1) continue
    const [t0, v0] = rows[i - 1]
    const u = (t - t0) / (t1 - t0)
    return v0 + (v1 - v0) * u * u * (3 - 2 * u)
  }
  return rows[rows.length - 1][1]
}

/** Which of the four phases t falls in. */
export const PHASES = [
  { name: 'Gather', end: 0.28 },
  { name: 'Rise', end: 0.44 },
  { name: 'Release', end: 0.62 },
  { name: 'Settle', end: 1 },
]

export const VS = /* glsl */ `varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`

/** Card geometry in uv (origin bottom left), for the uniforms. */
export const GEOMETRY = {
  card: [CARD[0] / LW, 1 - CARD[3] / LH, CARD[2] / LW, 1 - CARD[1] / LH],
  origin: [BTN[0] / LW, 1 - BTN[1] / LH],
  button: [BTN_BOX[0] / LW, 1 - BTN_BOX[3] / LH, BTN_BOX[2] / LW, 1 - BTN_BOX[1] / LH],
} as const

export const FS = /* glsl */ `varying vec2 vUv;
uniform sampler2D uFrom, uTo;   // old and new state of the card
uniform vec2  uRes;             // canvas size in pixels
uniform vec4  uCard;            // card rectangle in uv: x0, y0, x1, y1
uniform vec2  uOrigin;          // the click: centre of the button, in uv
uniform float uT;               // progress, 0 to 1
uniform float uTime;            // seconds, for the flicker of the smear
uniform float uCell;            // dot cell size in pixels
uniform float uS;               // pixels per card pixel (retina scale)
uniform float uView;            // 0 final, 1 fronts, 2 dots, 3 coloured dots
uniform vec4  uOn;              // dots, colour, colour split, smear (0 or 1)
uniform float uPull;            // the black hole's pull and the squash (0 or 1)
// the timeline, keyframed in JS from the video
uniform float uRo;              // height reached by the front that eats the old card
uniform float uShape;           // 0 = flat band, 1 = arch
uniform float uSquash;          // old content piled up against the front
uniform float uRim;             // dots left on the card's border
uniform float uBDisp;           // colour split left on the new card
uniform float uDot;             // dot radius in the band, in cells
uniform float uRi;              // radius of the opening in the middle that lets the new card out
uniform float uDissolve;        // how much of the clicked button has dithered away
uniform float uArise;           // 0 while gathering, 1 once the front rises and eats the old card
uniform float uHole;            // old card shrinking into the click (a zoom about it)
uniform float uBurst;           // new card thrown back out of the same hole, settling back
uniform vec4  uBtn;             // the clicked button, in uv: x0, y0, x1, y1

const vec2 CENTRE = vec2(.5, -.3);   // centre of the arch, below the card
const vec2 HOLE   = vec2(.5, .43);   // centre of that opening
const vec3 STAGE  = vec3(.039, .039, .043);   // the page around the card

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec3 rainbow(float h){ return .55 + .45 * cos(6.2832 * (h + vec3(0., .33, .67))); }

// the band: yellow-orange at the front, then red, magenta, violet, blue deep inside
vec3 palette(float p){
  p = clamp(p, 0., 1.);
  vec3 c = mix(vec3(.9, .85, .25), vec3(1., .55, .15), smoothstep(0., .12, p));
  c = mix(c, vec3(1., .16, .22), smoothstep(.1, .3, p));
  c = mix(c, vec3(.92, .22, .6), smoothstep(.28, .48, p));
  c = mix(c, vec3(.6, .28, 1.), smoothstep(.45, .7, p));
  return mix(c, vec3(.33, .42, 1.), smoothstep(.7, 1., p));
}

float aspect(){ return uRes.x / uRes.y; }

float cardSdf(vec2 px){
  vec2 lo = uCard.xy * uRes, hi = uCard.zw * uRes, c = (lo + hi) * .5, b = (hi - lo) * .5;
  float r = 20. * uS;
  vec2 q = abs(px - c) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}

// how far the front must travel to reach uv: a flat line that bends into an arch
float frontDist(vec2 uv){
  float arch = length((uv - CENTRE) * vec2(aspect(), 1.)) + CENTRE.y;
  return mix(uv.y, arch, uShape);
}
float holeDist(vec2 uv){ return length((uv - HOLE) * vec2(aspect() * .55, 1.)); }

// dots live in a band behind the front: a ragged leading edge, then they thin out deep inside
float ringAmt(vec2 uv, out float depth){
  depth = uRo - frontDist(uv);
  float ei = uRi - holeDist(uv);
  return smoothstep(0., .035, depth) * (1. - smoothstep(.5, .68, depth)) * (1. - smoothstep(-.09, 0., ei));
}

// a lens about c: zoom by z (> 0 shrinks the picture into c, < 0 magnifies it out of c),
// spread over 9 reads into a rainbow: red zoomed by z + sz / 2, blue by z - sz / 2
vec3 lens(sampler2D tex, vec2 uv, vec2 c, float z, float sz){
  vec3 sum = vec3(0.), wsum = vec3(0.);
  for (int i = 0; i < 9; i++) {
    float f = float(i) / 8.;
    vec3 w = pow(rainbow(1. - .67 * (1. - f)), vec3(3.));
    sum += texture2D(tex, c + (uv - c) * (1. + z + sz * (f - .5))).rgb * w; wsum += w;
  }
  return sum / wsum;
}

void main(){
  vec2 px = vUv * uRes;
  float a = aspect();
  float sdf = cardSdf(px);
  float inCard = 1. - smoothstep(-.5 * uS, .5 * uS, sdf);   // nothing draws outside the card

  // ---- dots, one per cell, read at the cell centre ----
  // the dot grid falls into the black hole with the old card, then is thrown out with the new one;
  // the rim on the card's edge stays put
  float rD = length((vUv - uOrigin) * vec2(a, 1.));
  float zD = uPull * (uHole - .6 * uBurst * uArise) * (.29 + .5 / max(rD, .1)) * (1. - uRim);
  vec2 pw = (uOrigin + (vUv - uOrigin) * (1. + zD)) * uRes;   // where this pixel falls in the dot grid
  vec2 cid = floor(pw / uCell);
  vec2 c = (cid + .5) * uCell, cu = c / uRes;
  float depth, ring = ringAmt(cu, depth);
  float rim = (1. - smoothstep(4. * uS, 28. * uS, -cardSdf(c))) * uRim * .7;
  float amt = max(ring, rim);
  float h = hash(cid), h2 = hash(cid + 17.);
  float keep = step(h, mix(.8, 1.02, uShape) * smoothstep(0., .5, amt));
  float r = mix(uDot * mix(1., .7, smoothstep(.2, .5, depth)), .24, step(ring, rim)) * (.8 + .4 * h2) * sqrt(amt);
  vec2 dd = abs(pw - c) / uCell;
  float cd = mix(max(dd.x, dd.y), length(dd), .35);            // rounded squares, like an LED panel
  float dotm = (1. - smoothstep(r - .08, r + .02, cd)) * keep * step(cardSdf(c), 0.);
  dotm *= mix(1., .55, smoothstep(.15, .5, depth) * step(rim, ring));   // deep in the band the dots fade to a purple haze
  vec3 dotCol = palette(depth / .55 + .13 - (.5 - cu.x) * .35 + (hash(cid + 5.) - .5) * .22) * (.65 + .35 * hash(cid + 9.));
  float ang = atan(cu.y - .5, (cu.x - .5) * a) / 6.2832;
  vec3 rimCol = rainbow(ang >= 0. ? .9 + 1.7 * ang : .9 - .4 * ang);
  dotCol = mix(dotCol, rimCol, step(ring, rim));

  if (uView > 2.5) { gl_FragColor = vec4(mix(STAGE, dotCol * dotm + .039, inCard), 1.); return; }
  if (uView > 1.5) { gl_FragColor = vec4(mix(STAGE, vec3(dotm) + .039, inCard), 1.); return; }

  // ---- where this pixel sits ----
  float eo = uRo - frontDist(vUv);       // > 0: the front has passed
  float inside = max(uRi - holeDist(vUv), eo - .55);   // > 0: opened, by the middle hole or the band's tail
  float open = smoothstep(-.02, .03, inside);          // the new card shows
  float fresh = 1. - smoothstep(0., .25, inside);      // ...still distorted just after it opened

  // smear: thin rows jump sideways just ahead of the front and at the fresh opening
  float row = floor(px.y / (3. * uS));
  float jit = hash1(row + floor(uTime * 30.) * 13.) - .5;
  float zone = smoothstep(-.07, -.01, eo) * (1. - smoothstep(0., .05, eo)) * (.35 + .65 * uShape)
             + .35 * fresh * open;
  vec2 o = vec2(uOn.w * jit * .09 * zone, 0.);

  // old card: piled up against the front, split into a rainbow toward the click
  vec2 nr = mix(vec2(0., 1.), (vUv - CENTRE) * vec2(a, 1.), uShape);
  nr = nr / max(length(nr), 1e-4) / vec2(a, 1.);
  float squash = uPull * uSquash * 2. * max(-eo, 0.) * exp(min(eo, 0.) / .03);
  // the black hole: one field about the click for both cards, a zoom plus a pull of fixed length,
  // so rows near the click bend more. The clicked button stays put and dithers away.
  float aboveBtn = smoothstep(uBtn.w, uBtn.w + .04, vUv.y);   // 0 on the button row, 1 a few px above it
  float rA = length((vUv - uOrigin) * vec2(a, 1.));
  float bend = uPull * (.29 + .5 / max(rA, .02)) * aboveBtn;
  float zA = uHole * bend;   // the old card falls in
  float sA = uOn.z * (.9 * abs(zA) + .03 * smoothstep(-.1, 0., eo) * uShape / max(rA, .1));   // and just ahead of the front
  vec3 A = lens(uFrom, vUv + o + nr * squash, uOrigin, zA, sA);

  // new card: the same field run backwards, thrown out of the hole and settling back; split into a rainbow, dot-matrix while fresh
  // in the video the new button is clean at once while the content above it still shimmers
  float sB = uOn.z * (.035 * fresh + .03 * uBDisp * smoothstep(.19, .3, vUv.y));
  float zB = -uBurst * bend * smoothstep(uBtn.w, uBtn.w + .12, vUv.y);   // fade out well above the button, or it gets pushed up into view
  vec3 B = lens(uTo, vUv + o, uOrigin, zB, uOn.z * .6 * zB - sB * .8);
  float pix = 1. - smoothstep(.45, .55, cd);

  // the clicked button dithers away: 2 px squares drop out in a 2x2 ordered pattern
  vec2 blk = mod(floor(px / (2. * uS)), 2.);
  float th = (blk.x * 2. + blk.y * 3. - blk.x * blk.y * 4. + .5) / 4.;   // 0.125, 0.875, 0.625, 0.375
  vec2 bl = uBtn.xy * uRes - 4. * uS, bh = uBtn.zw * uRes + 4. * uS;
  float onBtn = step(bl.x, px.x) * step(px.x, bh.x) * step(bl.y, px.y) * step(px.y, bh.y);
  float gone = onBtn * step(th, uDissolve);
  // once the front rises it eats the old card; while gathering the old card stays under the band
  float aVis = (1. - gone) * (1. - smoothstep(0., .02, eo) * uArise);
  float bVis = mix(1., (.45 + .55 * open) * smoothstep(0., .02, eo), uArise);
  B *= mix(1., .25 + .75 * pix, fresh * .9 * open);
  // old over new; while gathering, the new card's bright parts already ghost through the band
  vec3 col = mix(B * min(bVis, 1.), A, aVis) + max(B - .25, 0.) * .5 * smoothstep(0., .1, eo) * (1. - uArise);

  if (uView > .5) {
    float lo = 1. - smoothstep(1. * uS, 2. * uS, abs(eo) * uRes.y);
    float li = 1. - smoothstep(1. * uS, 2. * uS, abs(inside) * uRes.y);
    col = col * .3 + .027 + vec3(ring * step(sdf, 0.)) * .35;   // .027 keeps the stage colour around the card
    gl_FragColor = vec4(mix(STAGE, mix(mix(col, vec3(1., .48, .27), lo), vec3(.35, .8, 1.), li), inCard), 1.);
    return;
  }

  vec3 tint = mix(vec3(1.), dotCol, uOn.y);
  col += uOn.x > .5 ? tint * (dotm + .12 * ring * uShape) : dotCol * ring * .45 * uOn.y;
  gl_FragColor = vec4(mix(STAGE, col, inCard), 1.);
}`

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill() }

// a dot-matrix number, like the clock digits on the card
function dotText(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string) {
  const c = document.createElement('canvas'), W = Math.ceil(size * .62 * s.length + 4), H = Math.ceil(size * 1.1)
  c.width = W; c.height = H
  const k = c.getContext('2d', { willReadFrequently: true })!; k.font = `600 ${size}px ui-monospace, Menlo, monospace`; k.textBaseline = 'middle'; k.fillStyle = '#fff'; k.fillText(s, 2, H / 2)
  const d = k.getImageData(0, 0, W, H).data, step = Math.max(2, size / 12)
  g.fillStyle = col
  for (let yy = 0; yy < H; yy += step) for (let xx = 0; xx < W; xx += step) {
    if (d[(Math.floor(yy) * W + Math.floor(xx)) * 4 + 3] > 110) { g.beginPath(); g.arc(x + xx, y - H / 2 + yy, step * .42, 0, 7); g.fill() }
  }
  return W
}

// one state of the boarding card, drawn into a 2D canvas used as a texture
export function cardTex(kind: 'a' | 'b', S: number) {
  const cv = document.createElement('canvas')
  cv.width = Math.round(LW * S); cv.height = Math.round(LH * S)
  const g = cv.getContext('2d')!; g.scale(S, S)
  const ink = 'rgba(255,255,255,.93)', mut = 'rgba(255,255,255,.52)', F = 'Inter, system-ui, sans-serif'
  const t = (s: string, x: number, y: number, font: string, col: string, al: CanvasTextAlign = 'center') => { g.font = font; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y) }
  g.textBaseline = 'middle'
  g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, LW, LH)   // card colour everywhere: the shader cuts the card's shape, so warps never pull its edge in
  if (kind === 'a') {
    g.fillStyle = ink; g.beginPath()
    ;[[150, 36], [154, 46], [154, 50], [170, 58], [170, 62], [154, 58], [154, 66], [159, 70], [159, 72], [150, 70], [141, 72], [141, 70], [146, 66], [146, 58], [130, 62], [130, 58], [146, 50], [146, 46]].forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b))
    g.fill()
    t('TP 209 · Lisbon to New York', 150, 87, `500 12px ${F}`, mut)
    dotText(g, '08:40', 76, 118, 26, ink)
    t('departs', 166, 121, `13px ${F}`, mut, 'left')
    rr(g, 24, 140, 252, 118, 12, 'rgba(255,255,255,.045)')
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(36, 178, 228, 1); g.fillRect(36, 217, 228, 1)
    ;[['Passenger', 'Ana Ribeiro'], ['Seat', '14A · Window'], ['Bags', '1 cabin · 1 checked']].forEach(([l, v], i) => {
      t(l, 38, 160 + i * 38, `13px ${F}`, mut, 'left'); t(v, 262, 160 + i * 38, `500 13px ${F}`, ink, 'right')
    })
    rr(g, 25, 274, 250, 40, 20, '#fff'); t('Confirm check-in', 150, 294, `500 13px ${F}`, '#161618')
  } else {
    g.fillStyle = '#3fbf6a'
    for (let y = -14; y <= 14; y += 3) for (let x = -14; x <= 14; x += 3) if (x * x + y * y <= 196) { g.beginPath(); g.arc(150 + x, 47 + y, 1.2, 0, 7); g.fill() }
    g.strokeStyle = '#0c2a18'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'
    g.beginPath(); g.moveTo(143, 47); g.lineTo(148, 52); g.lineTo(158, 41); g.stroke()
    t('Boarding pass · Ana Ribeiro', 150, 84, `500 12px ${F}`, mut)
    dotText(g, '08:05', 76, 110, 26, ink)
    t('boarding', 166, 113, `13px ${F}`, mut, 'left')
    rr(g, 24, 134, 252, 122, 12, 'rgba(255,255,255,.045)')
    ;[['Gate', 'B12', 46, 'left'], ['Seat', '14A', 150, 'center'], ['Group', '3', 254, 'right']].forEach(([l, v, x, al]) => {
      t(l as string, x as number, 156, `12px ${F}`, mut, al as CanvasTextAlign); t(v as string, x as number, 175, `600 13px ${F}`, ink, al as CanvasTextAlign)
    })
    g.fillStyle = ink
    for (let x = 38, i = 1; x < 262; i++) { const w = 1 + (i * 7919 % 4); for (let y = 196; y < 240; y += 3) g.fillRect(x, y, w, 2); x += w + 1 + (i * 104729 % 3) }
    rr(g, 25, 273, 250, 42, 21, 'rgba(255,255,255,.1)'); t('Add to Wallet', 150, 294, `500 13px ${F}`, ink)
  }
  return cv
}

