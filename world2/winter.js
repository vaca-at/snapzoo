// 스냅주 시즌 2 · 우리나라 겨울 땅 (2026-11-28, 시안 https://claude.ai/artifact/Ra6osucwb21w3Vn7PBLmGK 중 A 한반도 겨울 땅)
// 실제 해안선(Natural Earth 1:10m)으로 만든 남한 땅(world2/korea.bin, tools/build_korea.py) 위를 겨울기차 순환선 12역이 돌아요.
// 서울 한옥 마을에서 시작 → 역에서 기차 · 나루에서 배(제주 · 백령도 · 울릉도). 건물은 한옥(기와 역사 · 초가 · 정자).
// 시즌 1(world/world.js)의 걷기 · 사진 · 도감 · 앨범 · 꾸미기 · 집 · 친구 코드를 그대로 가져와 땅 · 구역 · 이동만 바꿨어요.
// 동물은 world2/fauna2.js (우리 겨울 식구, 도감 id 는 k_). 코인 · 옷 · 집 · 도감 저장은 시즌 1과 같은 곳이라 이어져요.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ICON, BADGE_ICON, SYM, lookIcon, hairIcon } from '../world/icons.js?v=20261128e';
import { addPhoto, listPhotos, removePhoto, getPhoto } from '../world/album.js?v=20261128e';
import { IslandNet, myName, myLook, setMyName, NAME_A, NAME_B, CAP as NET_CAP } from '../world/net.js?v=20261128e';
import { IslandSound } from '../world/sound.js?v=20261128e';
import { ROSTER as ROSTER1 } from '../world/fauna.js?v=20261128e';   // 시즌 1 식구 (도감의 '시즌 1' 칸 · 사진 출처)
import { ROSTER, PLACE } from './fauna2.js?v=20261128e';
import { DEX_PHOTOS as DP1 } from '../world/dexphotos.js?v=20261128e';
import { DEX_PHOTOS2 } from './dexphotos2.js?v=20261128e';   // 시즌 2 도감의 실제 사진 (tools/fetch_dex2.py)
const DEX_PHOTOS = { ...DP1, ...DEX_PHOTOS2 };   // 구역마다 10종 (zoo3d.js 의 SPECIES 에 더해져요)
import { person as makeWalker, BODIES, START_BODY, CAMERAS, HAIRS, ACCS } from '../world/person.js?v=20261128e';
import { HATS, LOOKS, plain, SPECIES as ZOO, skyDome, cloudTex, LOOK, acaciaGeos, NOISE } from '../world/zoo3d.js?v=20261128e';
const LK = LOOK.soft, SUN_DIR = new THREE.Vector3(0.7, 0.42, -0.58).normalize();   // 해 질 녘보다 조금 높은 해 (그림자가 너무 길지 않게)

const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const IPAD = /iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;   // 키보드 · 트랙패드를 붙인 아이패드도 가볍게
const MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 700 || IPAD;
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ───────── 땅 높이 ─────────
// 값 노이즈 (그림 파일 없이 코드로 울퉁불퉁)
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v) * 2 - 1;
}
const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3) * 0.17;

// ───────── 땅: 실제 해안선으로 만든 높이 지도 (world2/korea.bin) ─────────
const KR = await fetch('world2/korea.bin?v=20261128e').then((r) => r.arrayBuffer());
const KV = new DataView(KR), NX = KV.getUint16(4, true), NZ = KV.getUint16(6, true), GX0 = KV.getFloat32(8, true), GZ0 = KV.getFloat32(12, true), GST = KV.getFloat32(16, true);
const KHB = new Uint8Array(KR, 24, NX * NZ), KFL = new Uint8Array(KR, 24 + NX * NZ, NX * NZ), GX1 = GX0 + (NX - 1) * GST, GZ1 = GZ0 + (NZ - 1) * GST;
const C36 = Math.cos(36 * Math.PI / 180);
const geo = (lon, lat) => new THREE.Vector3((((lon - 124.3) * C36 * 100) - 290) * 1.6, 0, (((39.3 - lat) * 100) - 330) * 1.6);
function gridH(x, z) {
  const fi = clamp((x - GX0) / GST, 0, NX - 1.001), fj = clamp((z - GZ0) / GST, 0, NZ - 1.001), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, k = j * NX + i;
  return lerp(lerp(KHB[k] / 2 - 16, KHB[k + 1] / 2 - 16, u), lerp(KHB[k + NX] / 2 - 16, KHB[k + NX + 1] / 2 - 16, u), v);
}
// 칸 표시: 1 남쪽 땅 · 2 북쪽 땅(지도에만, 가지 않아요) · 4 갯벌 · 0 바다
const flagAt = (x, z) => { const i = Math.round((x - GX0) / GST), j = Math.round((z - GZ0) / GST); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : KFL[j * NX + i]; };
const isNorth = (x, z) => flagAt(x, z) === 2, isMud = (x, z) => flagAt(x, z) === 4;
// 서울 한옥 마을 (한강 북쪽 언덕)
const VIL = new THREE.Vector3(-110, 0, -292);
// 강: 화천 → 북한강 → 한강 → 강화 앞바다
const RIVER = new THREE.CatmullRomCurve3([[127.71, 38.11], [127.74, 37.95], [127.62, 37.84], [127.48, 37.72], [127.32, 37.6], [127.15, 37.53], [126.98, 37.5], [126.84, 37.52], [126.68, 37.6], [126.55, 37.69], [126.42, 37.75]].map(([lo, la]) => geo(lo, la)));
const RS = RIVER.getSpacedPoints(520);
const CELL = 20, buckets = new Map();
RS.forEach((p, i) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = `${Math.floor(p.x / CELL) + dx},${Math.floor(p.z / CELL) + dz}`; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i); } });
function riverNear(x, z) {
  const list = buckets.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
  if (!list) return { d: 99, i: -1 };
  let d = 99, bi = -1;
  for (const i of list) { const p = RS[i], dd = Math.hypot(p.x - x, p.z - z); if (dd < d) { d = dd; bi = i; } }
  return { d, i: bi };
}
const riverW = (i) => lerp(5, 13, i / RS.length);
// 평평하게 다지는 곳 (마을 · 역 · 마당): [x, z, 안쪽 r, 바깥 r, 높이]
const FLATS = [];
const flatAdd = (x, z, r0, r1) => { FLATS.push([x, z, r0, r1, Math.max(2.6, rawH(x, z))]); };
function rawH(x, z) {
  let h = gridH(x, z);
  if (h > 1.4) h += 1.6 * fbm(x * 0.06, z * 0.06) * smooth(1.4, 6, h);   // 땅 잔굴곡
  for (const [fx, fz, r0, r1, fh] of FLATS) { const d = Math.hypot(x - fx, z - fz); if (d < r1) h = lerp(fh, h, smooth(r0, r1, d)); }
  return h;
}
function height(x, z) {
  let h = rawH(x, z);
  const { d, i } = riverNear(x, z);
  if (i >= 0) { const w = riverW(i); h -= (1 - smooth(w * 0.35, w * 1.1, d)) * 3.6; }
  return h;
}
flatAdd(VIL.x, VIL.z, 30, 44);

// ───────── 구역 ─────────
const ZONES = {
  seoul: ['서울 · 한강', '기와지붕에 눈이 소복, 마당엔 까치와 원앙이 놀아요'],
  river: ['서울 · 한강', '맑은 강물에 쉬리 · 열목어 · 수달이 살아요'],
  cheorwon: ['강원 겨울 산', '눈 덮인 논에 두루미가 겨울을 나요'],
  gangwon: ['강원 겨울 산', '산양 · 하늘다람쥐가 사는 하얀 능선이에요'],
  east: ['동해 · 울릉도', '대게 · 도루묵 배가 들어오는 푸른 바다예요'],
  wetland: ['들판 · 늪', '큰고니 · 따오기가 쉬어 가는 늪이에요'],
  south: ['서남해 갯벌', '갈대밭 흑두루미와 다도해 상괭이를 만나요'],
  west: ['서남해 갯벌', '넓은 갯벌에 저어새 · 가창오리 · 물범이 살아요'],
  jeju: ['제주', '노루가 뛰노는 오름, 바다엔 남방큰돌고래'],
  farisle: ['동해 · 울릉도', '동해 먼바다의 섬, 흑비둘기와 슴새가 살아요'],
  field: ['들판 · 늪', '눈 쌓인 논밭 사이로 겨울기차가 달려요'],
  north: ['북쪽 땅', '지금은 갈 수 없는 땅이에요'],
  home: ['우리 집', '침대 · 소파 · 책장을 써 보세요'],
};
// 지역: 가장 가까운 기준점의 구역 (바다도 가까운 바닷가 구역으로)
const ANCH = [['cheorwon', 127.3, 38.2], ['cheorwon', 127.05, 38.02], ['gangwon', 128.3, 37.9], ['gangwon', 128.6, 37.4], ['gangwon', 128.85, 37.05], ['gangwon', 127.9, 37.75],
  ['east', 128.98, 37.7], ['east', 129.28, 37.1], ['east', 129.42, 36.5], ['east', 129.45, 35.9], ['east', 129.3, 35.4],
  ['wetland', 128.45, 35.52], ['wetland', 128.68, 35.3], ['south', 127.5, 34.85], ['south', 126.9, 34.6], ['south', 128.3, 34.85], ['south', 128.85, 34.95], ['south', 127.95, 34.7],
  ['west', 126.5, 36.6], ['west', 126.68, 36.0], ['west', 126.5, 37.3], ['west', 126.5, 35.4], ['west', 124.7, 37.95], ['west', 126.3, 35.0], ['west', 126.6, 37.65],
  ['jeju', 126.55, 33.4], ['farisle', 130.87, 37.5], ['farisle', 131.87, 37.24],
  ['field', 127.2, 37.25], ['field', 127.6, 36.7], ['field', 127.3, 36.2], ['field', 127.0, 35.6], ['field', 128.2, 36.3], ['field', 128.6, 36.0], ['field', 127.6, 35.6], ['field', 127.0, 37.55], ['field', 127.85, 35.25]].map(([z, lo, la]) => [z, geo(lo, la)]);
const COAST = new Set(['east', 'west', 'south', 'jeju', 'farisle']);
function regionAt(x, z) { let best = 'field', bd = Infinity; for (const [zn, p] of ANCH) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = zn; } } return best; }
function zoneAt(x, z, y = height(x, z)) {
  if (isNorth(x, z)) return 'north';
  const r = regionAt(x, z);
  if (y < 1.2) return COAST.has(r) ? r : 'west';
  if (y > 40 && r !== 'jeju' && r !== 'farisle') return 'gangwon';
  return r;
}

// ───────── 장면 ─────────
const canvas = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance' }); }
catch (e) { $('#loading').innerHTML = '<b>Snapzoo</b><span>이 기기 · 브라우저에서는 3D 섬을 그릴 수 없어요.<br>크롬 · 사파리 · 엣지 최신판에서, 또는 설정의 ‘하드웨어 가속’을 켜고 다시 들어와 주세요.</span>'; throw e; }
// ⚙ 그래픽: 휴대폰은 처음부터 '가볍게'(해상도 1배 · 그림자 작게 · 풀 · 동물 보이는 거리 줄임). 설정에서 바꾸면 다시 불러와요
const LOWQ = (() => { try { const v = JSON.parse(localStorage.getItem('snapzoo-island-settings') || '{}').lowq; return v === undefined ? MOBILE : !!v; } catch { return MOBILE; } })();
renderer.setPixelRatio(LOWQ ? 1 : Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = LK.exp;
const scene = new THREE.Scene();
const FOG = new THREE.Color(LK.fog);
scene.fog = new THREE.Fog(FOG, 120, 720);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2600);

// 하늘: 위는 푸른 저녁빛, 지평선은 금빛, 해 둘레가 환하게
const sky = skyDome(LK.top, LK.mid, LK.hor, SUN_DIR, LK.glow); sky.scale.setScalar(1.3); scene.add(sky);
const hemi = new THREE.HemisphereLight(LK.hemi[0], LK.hemi[1], LK.hemi[2] * 1.4); scene.add(hemi);   // 역광이어도 동물 얼굴이 보이게
const sun = new THREE.DirectionalLight(LK.sunC, LK.sunI);
sun.castShadow = true;
sun.shadow.mapSize.set(LOWQ ? 1024 : 2048, LOWQ ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 400 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// 높은 구름 (노을빛 솜구름)
const clouds = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + rnd() * 0.4, d = 900 + rnd() * 400; const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(['#fff1dc', '#c89a8a', '#ffe0c4'], i * 7 + 1, 8), fog: false, depthWrite: false, transparent: true, opacity: 0.85 })); c.position.set(Math.sin(a) * d, 230 + rnd() * 160, Math.cos(a) * d); c.scale.set(380, 190, 1); scene.add(c); clouds.push(c); }

// 재질: 매끈한 면 (③). toon() 이름은 그대로 두고 속은 부드러운 재질
const toon = (color, extra = {}) => plain(color, extra);

// 🚂 겨울기차 순환선 12역 (서울역은 한옥 마을 남쪽 한강가). 역 자리는 강 · 바다를 피해 가까운 땅으로 옮겨요
const STATIONS = [['seoul', '서울역', null], ['cheorwon', '철원역', [127.31, 38.15]], ['hwacheon', '화천역', [127.86, 38.0]], ['seorak', '설악역', [128.45, 38.1]],
  ['gangneung', '강릉역', [128.93, 37.77]], ['yeongdeok', '영덕역', [129.33, 36.42]], ['upo', '우포역', [128.42, 35.55]], ['suncheon', '순천만역', [127.5, 34.95]],
  ['mokpo', '목포역', [126.45, 34.82]], ['seocheon', '서천역', [126.74, 36.05]], ['cheonsu', '천수만역', [126.58, 36.62]], ['ganghwa', '강화역', [126.5, 37.7]]].map(([id, name, ll]) => {
  let p = ll ? geo(...ll) : new THREE.Vector3(-100, 0, -252);
  if (ll) { let best = null; for (let r = 0; r < 40 && !best; r += 2) for (let k = 0; k < 16 && !best; k++) { const a = k / 16 * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = gridH(x, z); if (flagAt(x, z) === 1 && y > 2.6 && y < 64 && riverNear(x, z).d > 16) best = new THREE.Vector3(x, 0, z); } if (best) p = best; }
  return { id, name, pos: p };
});
// 기찻길: 역 + 사이 길목 (서울은 한옥 마을을 비켜 가요)
const RAILPTS = [STATIONS[0].pos, new THREE.Vector3(-70, 0, -282), STATIONS[1].pos, STATIONS[2].pos, STATIONS[3].pos, STATIONS[4].pos, geo(129.32, 37.05), STATIONS[5].pos, STATIONS[6].pos, STATIONS[7].pos, STATIONS[8].pos, STATIONS[9].pos, STATIONS[10].pos, STATIONS[11].pos, new THREE.Vector3(-145, 0, -255)];
for (const s of STATIONS) flatAdd(s.pos.x, s.pos.z, s.id === 'seorak' ? 30 : 10, s.id === 'seorak' ? 60 : 22);   // 설악역은 넓게 평평하게
const RAIL = new THREE.CatmullRomCurve3(RAILPTS.map((p) => p.clone()), true, 'centripetal');
const RLEN = RAIL.getLength(), RSN = Math.ceil(RLEN / 1.5), RSP = RAIL.getSpacedPoints(RSN);
{ const raw = RSP.map((p) => Math.max(rawH(p.x, p.z), 1.6) + 0.45); for (let i = 0; i < RSP.length; i++) { let a = 0, n = 0; for (let k = -6; k <= 6; k++) { a += raw[(i + k + RSP.length) % RSP.length]; n++; } RSP[i].y = a / n; } }
const railY = (u) => { const f = ((u % 1) + 1) % 1 * (RSP.length - 1), i = Math.floor(f); return lerp(RSP[i].y, RSP[Math.min(i + 1, RSP.length - 1)].y, f - i); };
const RB = new Map(); RSP.forEach((p, i) => { const k = `${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`; if (!RB.has(k)) RB.set(k, []); RB.get(k).push(i); });
// 기찻길에서 걸어갈 만한 곳(약 110 m 안)인지: 40 m 칸 표시
const RFAR = new Set(); for (let i = 0; i < RSP.length; i += 3) { const cx = Math.floor(RSP[i].x / 40), cz = Math.floor(RSP[i].z / 40); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx * dx + dz * dz <= 6) RFAR.add(`${cx + dx},${cz + dz}`); }
const nearTrack = (x, z) => RFAR.has(`${Math.floor(x / 40)},${Math.floor(z / 40)}`);
function railNear(x, z) { let d = 99; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const L = RB.get(`${Math.floor(x / CELL) + dx},${Math.floor(z / CELL) + dz}`); if (L) for (const i of L) d = Math.min(d, Math.hypot(RSP[i].x - x, RSP[i].z - z)); } return d; }
// 역마다 기찻길 위치(0~1)와 옆 방향
for (const s of STATIONS) { let bi = 0, bd = Infinity; RSP.forEach((p, i) => { const d = (p.x - s.pos.x) ** 2 + (p.z - s.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } }); s.u = bi / RSN; const t = RAIL.getTangentAt(s.u); s.n = new THREE.Vector3(-t.z, 0, t.x).normalize(); s.track = RSP[bi].clone(); }
// 땅 위 평평한 빈자리 (마당 자리): 그 구역 땅 · 강 · 기찻길에서 떨어진 곳
function yardSpot(zone, base) {
  for (let r = 0; r < 90; r += 3) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + r, x = base.x + Math.sin(a) * r, z = base.z + Math.cos(a) * r, y = height(x, z);
    if (y < 2.8 || y > 60 || flagAt(x, z) !== 1 || zoneAt(x, z, y) !== zone || riverNear(x, z).d < 14 || railNear(x, z) < 10 || Math.hypot(x - VIL.x, z - VIL.z) < 45) continue; let ok = true;
    for (let k = 0; k < 8 && ok; k++) { const b = k / 8 * Math.PI * 2, px = x + Math.sin(b) * 7, pz = z + Math.cos(b) * 7, py = height(px, pz); if (Math.abs(py - y) > 1.6 || py < 2.6) ok = false; }
    if (ok) return new THREE.Vector3(x, 0, z); }
  return base.clone();
}
// 역마다 역사 쪽(높고 마른 쪽) · 역사 자리 · 마당 자리를 미리 정하고 땅을 다져요 (땅 그물을 만들기 전에)
for (const s of STATIONS) {
  s.zone = s.id === 'seoul' ? 'seoul' : zoneAt(s.pos.x, s.pos.z);
  const side = s.n.clone(); { const a = s.track.clone().addScaledVector(side, 9), b = s.track.clone().addScaledVector(side, -9); if (height(b.x, b.z) > height(a.x, a.z) + 1 || riverNear(a.x, a.z).d < 12 || height(a.x, a.z) < 2) side.negate(); }
  s.side = side; s.at = s.track.clone().addScaledVector(side, 7); flatAdd(s.at.x, s.at.z, 7, 13);
  if (s.id !== 'seoul') { s.yc = yardSpot(s.zone, s.track.clone().addScaledVector(side, 21)); flatAdd(s.yc.x, s.yc.z, 9, 14); }
}
// ❄ 화천 얼음낚시터 자리: 땅을 평평하게 다져 얼음판과 땅 높이를 맞춰요 (2026-11-28: 얼음 아래로 빠지던 문제)
const ICE = STATIONS[2].yc.clone().addScaledVector(STATIONS[2].side, 12); flatAdd(ICE.x, ICE.z, 8, 12);
// 🚢 섬 가는 배: 목포 → 제주, 강화 → 백령도, 강릉 → 울릉도 (뭍 나루 a ↔ 섬 나루 b). 자리만 먼저, 나루 판 · 표지판은 뒤에서
function islandYard(lon, lat, label, zone) {
  const c = geo(lon, lat); let best = c, bh = -1; for (let r = 0; r < 40; r += 2) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = height(x, z); if (y > bh && y < 30 && flagAt(x, z) === 1) { bh = y; best = new THREE.Vector3(x, 0, z); } }
  const y = { c: best, label, zone }; return y;
}
function ferryOf(from, isl) {
  const dx = isl.c.x - from.pos.x, dz = isl.c.z - from.pos.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; let a = null, b = null;
  // 뭍 나루: 역에서 가장 가까운 물(갯벌 아닌 곳)을 섬 쪽으로 조금 기울여 찾아요 (작은 섬에 나루가 생기지 않게)
  { let bd = Infinity; for (let r = 4; r < 90; r += 2) for (let k = 0; k < 36; k++) { const ang = k / 36 * Math.PI * 2, x = from.pos.x + Math.sin(ang) * r, z = from.pos.z + Math.cos(ang) * r; if (height(x, z) > 0.2 || isMud(x, z)) continue; const sc = r - 25 * (Math.sin(ang) * ux + Math.cos(ang) * uz); if (sc < bd) { bd = sc; a = new THREE.Vector3(x, 0, z); } } }
  for (let r = 0; r < L; r += 0.5) { const x = isl.c.x - ux * r, z = isl.c.z - uz * r; if (height(x, z) < 0.4) { b = new THREE.Vector3(x - ux * 3, 0, z - uz * 3); break; } }
  a ||= from.pos.clone().addScaledVector(new THREE.Vector3(ux, 0, uz), 30); b ||= isl.c.clone().addScaledVector(new THREE.Vector3(-ux, 0, -uz), 10);
  // 나루(땅 끝): 물 쪽 점에서 뭍(역 · 섬 가운데) 쪽으로 걸어가다 처음 닿는 땅
  const land = (p, q) => { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; for (let r = 0; r < l; r += 0.5) { const x = p.x + dx / l * r, z = p.z + dz / l * r; if (height(x, z) > 1.0) return new THREE.Vector3(x, height(x, z), z); } return q.clone(); };
  const curve = new THREE.QuadraticBezierCurve3(a.clone(), new THREE.Vector3((a.x + b.x) / 2 - uz * 18, 0, (a.z + b.z) / 2 + ux * 18), b.clone());
  const f = { from, to: isl, a, b, ux, uz, curve, dur: clamp(L / 22, 10, 22), landA: land(a, from.pos), landB: land(b, isl.c) };
  return f;
}
const ISL = { jeju: islandYard(126.53, 33.5, '제주', 'jeju'), baeng: islandYard(124.69, 37.96, '백령도', 'west'), ulleung: islandYard(130.87, 37.5, '울릉도', 'farisle') };
const FERRIES = [ferryOf(STATIONS[8], ISL.jeju), ferryOf(STATIONS[11], ISL.baeng), ferryOf(STATIONS[4], ISL.ulleung)];
for (const f of FERRIES) { f.to.key = f.to.label === '제주' ? 'jeju' : f.to.label === '백령도' ? 'baeng' : 'ulleung'; f.to.yc = yardSpot(f.to.zone, f.landB.clone().lerp(f.to.c, 0.45)); flatAdd(f.to.yc.x, f.to.yc.z, 9, 14); }
// 구역마다 자리 모음 (나무 · 동물 · 마당 자리 찾기를 빠르게): 3 m 칸마다 땅 · 바닷가 · 얕은 바다
const ZS = new Map(); const zsPush = (k, x, z) => { if (!ZS.has(k)) ZS.set(k, []); ZS.get(k).push(x, z); };
for (let z = GZ0 + 4; z < GZ1 - 4; z += 3) for (let x = GX0 + 4; x < GX1 - 4; x += 3) {
  const y = height(x, z); if (y < -7) continue; const zn = zoneAt(x, z, y);
  if (y > 2.8) zsPush(zn, x, z); else if (y > 0.7) zsPush(regionAt(x, z) + 'shore', x, z); else if (y < -1.2) zsPush(regionAt(x, z) + 'sea', x, z);
}
const zsPick = (k) => { const L = ZS.get(k); if (!L || !L.length) return null; const i = Math.floor(rnd() * L.length / 2) * 2; return [L[i] + (rnd() - 0.5) * 2.4, L[i + 1] + (rnd() - 0.5) * 2.4]; };
// ───────── 땅 ─────────
const SIZE = GX1 - GX0, SIZEZ = GZ1 - GZ0, SEG = MOBILE ? 250 : 400;
const tg = new THREE.PlaneGeometry(SIZE, SIZEZ, SEG, Math.round(SEG * SIZEZ / SIZE));
tg.rotateX(-Math.PI / 2); tg.translate((GX0 + GX1) / 2, 0, (GZ0 + GZ1) / 2);
const pos = tg.attributes.position, col = new Float32Array(pos.count * 3);
const C = {
  snow: new THREE.Color('#f4f6f8'), snow2: new THREE.Color('#e4eaf0'), rock: new THREE.Color('#8a8680'), field: new THREE.Color('#cdbf9c'), field2: new THREE.Color('#b8a882'),
  mud: new THREE.Color('#9a8668'), mud2: new THREE.Color('#b29c7a'), reed: new THREE.Color('#c8b48a'), jeju: new THREE.Color('#6f7f5a'), jeju2: new THREE.Color('#4f5a46'),
  sand: new THREE.Color('#e2dccb'), seabed: new THREE.Color('#4a7f98'), bank: new THREE.Color('#9aa08a'), north: new THREE.Color('#dfe4e8'),
};
const tmp = new THREE.Color();
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i), y = height(x, z);
  pos.setY(i, y);
  const n = fbm(x * 0.05, z * 0.05) * 0.5 + 0.5, zn = zoneAt(x, z, y);
  const snowK = smooth(0.1, 0.65, fbm(x * 0.03 + 3, z * 0.03) * 0.9 + 0.62 - smooth(120, 400, z) * 0.5);   // 눈 얼룩: 북쪽일수록 많이
  if (y < 0) tmp.copy(C.seabed).lerp(C.sand, smooth(-8, 0, y));
  else if (isMud(x, z)) tmp.copy(C.mud).lerp(C.mud2, n);
  else if (y < 2.6) tmp.copy(C.sand);
  else if (zn === 'north') tmp.copy(C.north).lerp(C.rock, n * 0.25);
  else if (zn === 'jeju') tmp.copy(C.jeju).lerp(C.jeju2, n).lerp(C.snow, smooth(14, 19, y) * 0.8);   // 한라산 꼭대기만 눈
  else if (zn === 'gangwon') tmp.copy(C.snow2).lerp(C.snow, n).lerp(C.rock, smooth(0.55, 0.9, fbm(x * 0.08, z * 0.08) + 0.5) * 0.35);
  else if (zn === 'wetland') tmp.copy(C.reed).lerp(C.field2, n).lerp(C.snow2, snowK * 0.5);
  else tmp.copy(C.field).lerp(C.field2, n).lerp(C.snow2, snowK * (zn === 'cheorwon' ? 0.95 : 0.7));
  const { d, i: ri } = riverNear(x, z);
  if (ri >= 0 && y > 2.6) tmp.lerp(C.bank, (1 - smooth(riverW(ri) * 0.9, riverW(ri) * 2.2, d)) * 0.7);
  col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
}
tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
tg.computeVertexNormals();
const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
ground.receiveShadow = true;
scene.add(ground);

// ───────── 바다 (출렁) ─────────
const wg = new THREE.PlaneGeometry(2800, 2800, 110, 110); wg.rotateX(-Math.PI / 2); wg.translate((GX0 + GX1) / 2, 0, (GZ0 + GZ1) / 2);
const sea = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#4f86a6', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9 }));
sea.position.y = 0;
scene.add(sea);
const seaBase = Float32Array.from(wg.attributes.position.array);

// ───────── 강 (흐르는 물결) ─────────
const flowC = document.createElement('canvas'); flowC.width = 64; flowC.height = 256;
{ const g = flowC.getContext('2d'); g.fillStyle = '#4f9fd0'; g.fillRect(0, 0, 64, 256); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(8 + (y % 64) / 4, y); g.quadraticCurveTo(32, y + 10, 56 - (y % 64) / 4, y + 4); g.stroke(); } }
const flowT = new THREE.CanvasTexture(flowC); flowT.wrapS = flowT.wrapT = THREE.RepeatWrapping; flowT.colorSpace = THREE.SRGBColorSpace;
{
  const vs = [], uvs = [], idx = [];
  RS.forEach((p, i) => {
    const t = RIVER.getTangentAt(i / (RS.length - 1)), nx = -t.z, nz = t.x, w = riverW(i) * 0.62;
    const y = Math.max(height(p.x, p.z) + 1.0, 0.25);
    vs.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w);
    uvs.push(0, i / 6, 1, i / 6);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); rg.setIndex(idx); rg.computeVertexNormals();
  const river = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: flowT, roughness: 0.3, transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
  river.receiveShadow = true;
  scene.add(river);
}

// ───────── 강가 마을 · 케이블카 자리 (나무를 심기 전에 먼저 정해 비워 둬요) ─────────
VIL.y = height(VIL.x, VIL.z);
const YARDC = [ICE, ...STATIONS.map((s) => s.yc).filter(Boolean), ...FERRIES.map((f) => f.to.yc), ...FERRIES.flatMap((f) => [f.landA, f.landB])];   // 마당 · 나루 둘레는 나무 없이
const clearAt = (x, z) => Math.hypot(x - VIL.x, z - VIL.z) > 30 && railNear(x, z) > 5 && STATIONS.every((s) => Math.hypot(x - s.pos.x, z - s.pos.z) > 24) && YARDC.every((c) => Math.hypot(x - c.x, z - c.z) > 15);

// ───────── 나무 · 바위 (한 번에 많이: InstancedMesh) ─────────
function findSpot(zone, test = () => true, tries = 400) {
  for (let k = 0; k < tries; k++) {
    const q = zsPick(zone); if (!q) return null; const [x, z] = q, y = height(x, z);
    if (y > 2.8 && zoneAt(x, z, y) === zone && riverNear(x, z).d > 10 && clearAt(x, z) && test(x, z, y)) return new THREE.Vector3(x, y, z);
  }
  return null;
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// parts: [geometry, material, offsetY, scale(x,y,z)] 같은 자리에 여러 부품을 겹쳐 하나의 나무로
// 🚧 사진을 가리는 것: 집 · 나무 잎 · 바위 등을 공 모양으로 모아 둬요 (10 m 칸). 뒤에 가려진 동물은 안 찍혀요
const OCC = new Map(), OC = 10;
function addOcc(x, y, z, r) { const a = Math.floor((x - r) / OC), b = Math.floor((x + r) / OC), c = Math.floor((z - r) / OC), d = Math.floor((z + r) / OC); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = i + ',' + j; if (!OCC.has(k)) OCC.set(k, []); OCC.get(k).push([x, y, z, r * r]); } }
function occAt(x, y, z) { const L = OCC.get(Math.floor(x / OC) + ',' + Math.floor(z / OC)); if (L) for (const o of L) { const a = x - o[0], b = y - o[1], c = z - o[2]; if (a * a + b * b + c * c < o[3]) return true; } return false; }
function scatter(zone, n, parts, sMin = 0.8, sMax = 1.3, test) {
  const spots = []; for (let i = 0; i < n; i++) { const p = findSpot(zone, test); if (p) spots.push([p, sMin + rnd() * (sMax - sMin), rnd() * Math.PI * 2]); }
  for (const [geo, mat, oy, sx = 1, sy = 1, sz = 1] of parts) {
    const im = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach(([p, s, r], i) => { Q.setFromAxisAngle(UP, r); M4.compose(V.set(p.x, p.y + oy * s, p.z), Q, SC.set(sx * s, sy * s, sz * s)); im.setMatrixAt(i, M4); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im); (spots.ims ||= []).push(im);
    // 가늘고 긴 줄기는 빼고, 잎 · 덤불 · 바위만 가림으로 쳐요
    if (!geo.boundingSphere) geo.computeBoundingSphere(); const bs = geo.boundingSphere, thin = geo.type === 'CylinderGeometry' && geo.parameters.radiusBottom < 0.6, rr = bs.radius * (sx + sy + sz) / 3 * 0.8;
    if (!thin && rr >= 0.5) spots.forEach(([p, s2]) => addOcc(p.x + bs.center.x * s2, p.y + (oy + bs.center.y) * s2, p.z + bs.center.z * s2, rr * s2));
  }
  return spots;
}
const trunkM = new THREE.MeshStandardMaterial({ color: '#6a5038', roughness: 0.85 }), leafJ = new THREE.MeshStandardMaterial({ color: '#4a7a30', roughness: 0.8 }), leafJ2 = new THREE.MeshStandardMaterial({ color: '#5f8c38', roughness: 0.8 }), pineM = new THREE.MeshStandardMaterial({ color: '#3f6438', roughness: 0.8 }), snowCap = toon('#f6f4f2'), acaciaM = toon('#6f8a36'), bushM = toon('#8a9a48'), cactusM = toon('#4f8a4a'), rockM = toon('#9a8f80'), mesaM = toon('#c98a5a'), iceM = toon('#d8ecf6');
const cyl = (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
const blob = (r, d = 3) => new THREE.IcosahedronGeometry(r, d);
// 백두대간: 눈 덮인 소나무 숲 (카메라와 나 사이를 가리면 그 나무만 잠깐 숨겨요)
const birchM = toon('#efeae2'), bareM = toon('#8a7a6a'), reedM = toon('#d2bf92'), bambooM = toon('#6f9a4a'), camelM = toon('#2f5a3a'), redM = toon('#c8283a'), orangeM = toon('#f29a2a'), baleM = toon('#f6f6f2'), lavaM = toon('#3a3836'), seaPineM = toon('#35563a');
const pineParts = [[cyl(0.25, 0.35, 3, 10), trunkM, 1.5], [new THREE.ConeGeometry(2.2, 6, 18), pineM, 5.5], [new THREE.ConeGeometry(1.5, 2.2, 18), snowCap, 6.6], [new THREE.ConeGeometry(1.1, 2.2, 18), snowCap, 8]];
const JT = []; JT.push(scatter('gangwon', MOBILE ? 900 : 1700, pineParts, 0.8, 1.5));
JT.push(scatter('gangwon', MOBILE ? 160 : 320, [[cyl(0.14, 0.18, 6.5, 8), birchM, 3.25], [blob(1.3, 1), bareM, 6.4, 1, 1.2, 1]], 0.8, 1.2));   // 자작나무
const bareTree = [[cyl(0.18, 0.26, 3.4, 8), trunkM, 1.7], [blob(1.8, 1), bareM, 4.2, 1, 0.9, 1], [blob(1.0, 1), snowCap, 4.9, 1, 0.5, 1]];
scatter('field', MOBILE ? 260 : 520, pineParts, 0.6, 1.1); scatter('field', MOBILE ? 260 : 520, bareTree, 0.7, 1.3);
scatter('cheorwon', 60, bareTree, 0.7, 1.2);
scatter('cheorwon', 140, [[cyl(0.75, 0.75, 1.3, 16), baleM, 0.75, 1, 1, 1]], 0.9, 1.1);   // 논에 놓인 하얀 볏짚 뭉치
scatter('field', 160, [[cyl(0.75, 0.75, 1.3, 16), baleM, 0.75, 1, 1, 1]], 0.9, 1.1);
const reed = [[cyl(0.04, 0.06, 1.6, 5), reedM, 0.8], [new THREE.ConeGeometry(0.12, 0.5, 6), reedM, 1.7]];
scatter('wetland', 420, [[blob(0.9, 1), reedM, 0.6, 1, 1.1, 1]], 0.7, 1.5); scatter('wetland', 80, bareTree, 0.7, 1.2);
scatter('south', 520, [[blob(0.9, 1), reedM, 0.6, 1, 1.1, 1]], 0.7, 1.6, (x, z, y) => y < 9);   // 순천만 갈대
scatter('south', 160, [[cyl(0.08, 0.1, 6, 6), bambooM, 3], [cyl(0.08, 0.1, 5, 6), bambooM, 2.5, 1, 1, 1], [blob(1.0, 1), bambooM, 5.6, 1, 1.5, 1]], 0.8, 1.2, (x, z, y) => y > 6);   // 대숲
scatter('south', 120, [[cyl(0.16, 0.22, 2, 8), trunkM, 1], [blob(1.4, 2), camelM, 2.6], [blob(0.16, 1), redM, 3.6, 1, 1, 1]], 0.8, 1.2);   // 동백
scatter('east', 260, [[cyl(0.22, 0.32, 3.4, 8), trunkM, 1.7], [blob(2.0, 1), seaPineM, 4.4, 1, 0.75, 1], [blob(1.2, 1), snowCap, 5.2, 1, 0.4, 1]], 0.7, 1.2);   // 바닷가 해송
scatter('east', 120, [[new THREE.DodecahedronGeometry(1.4, 0), rockM, 0.5, 1, 0.7, 1]], 0.6, 1.6, (x, z, y) => y < 8);
scatter('west', 220, [[blob(0.9, 1), reedM, 0.6, 1, 1.1, 1]], 0.7, 1.4, (x, z, y) => y < 7); scatter('west', 160, bareTree, 0.7, 1.2);
scatter('jeju', 160, [[cyl(0.16, 0.22, 2, 8), trunkM, 1], [blob(1.4, 2), camelM, 2.6], [blob(0.16, 1), redM, 3.6, 1, 1, 1]], 0.8, 1.2);
scatter('jeju', 110, [[cyl(0.14, 0.2, 1.4, 8), trunkM, 0.7], [blob(1.2, 2), camelM, 2.0], [blob(0.14, 1), orangeM, 2.6, 1, 1, 1]], 0.8, 1.1, (x, z, y) => y < 22);   // 귤나무
scatter('jeju', 260, [[new THREE.DodecahedronGeometry(1.1, 0), lavaM, 0.4, 1, 0.6, 1]], 0.6, 1.6);   // 현무암
scatter('farisle', 80, pineParts, 0.6, 1.0); scatter('farisle', 50, [[new THREE.DodecahedronGeometry(1.3, 0), rockM, 0.5, 1, 0.8, 1]], 0.6, 1.5);
scatter('north', MOBILE ? 300 : 600, pineParts, 0.8, 1.4);
// 정글 나무가 카메라와 나 사이를 가리면 그 나무만 잠깐 숨겨요 (숲 전체를 비치게 하지 않고)
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0), keepM = new Map();
function clearView() {
  const ax = camera.position.x, az = camera.position.z, bx = me.pos.x, bz = me.pos.z, lx = bx - ax, lz = bz - az, L2 = lx * lx + lz * lz || 1;
  for (const sp of JT) sp.forEach(([p], i) => {
    const t = clamp(((p.x - ax) * lx + (p.z - az) * lz) / L2, 0, 1), d = Math.hypot(ax + lx * t - p.x, az + lz * t - p.z);
    const hide = curZone === 'gangwon' && t > 0.02 && t < 0.97 && d < 3.6 && p.y + 12 > camera.position.y - 6;   // 정글을 벗어나면 모두 되돌려요
    const key = sp.ims[0].id + ':' + i, was = keepM.has(key);
    if (hide === was) return;
    sp.ims.forEach((im, k) => { if (hide) { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); keepM.set(key + ':' + k, m); im.setMatrixAt(i, HIDE); } else { im.setMatrixAt(i, keepM.get(key + ':' + k)); keepM.delete(key + ':' + k); } im.instanceMatrix.needsUpdate = true; });
    if (hide) keepM.set(key, true); else keepM.delete(key);
  });
}

// ───────── 강가 마을 (모이는 곳): 둥근 모서리 흰 벽 · 처마 나온 박공지붕 · 창 · 문 · 굴뚝 · 꽃 화분 ─────────
function gable(w, d, h, over = 0.5) {   // 박공지붕: 세모 단면을 길게 밀어 낸 모양
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - over, 0); sh.lineTo(0, h); sh.lineTo(w / 2 + over, 0); sh.lineTo(w / 2 + over, -0.22); sh.lineTo(0, h - 0.26); sh.lineTo(-w / 2 - over, -0.22); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: d + over * 2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -(d + over * 2) / 2); return g;
}
const GLASS = new THREE.MeshStandardMaterial({ color: '#7fa6c0', roughness: 0.15, metalness: 0.2, emissive: '#ffbe6a', emissiveIntensity: 0 });   // 밤엔 창에 불이 켜져요
let villageFire = null;
// 🧱 집 · 우물은 통과하지 못해요: 네모(hw · hd, 돌림 r) 또는 동그라미(rad). 안에 들어오면 가장 가까운 바깥으로 밀어내요
const SOLIDS = [];
function pushOut(p) {
  for (const b of SOLIDS) {
    const dx = p.x - b.x, dz = p.z - b.z;
    if (b.rad) { const d = Math.hypot(dx, dz); if (d < b.rad) { const k = b.rad / (d || 0.01); p.x = b.x + dx * k; p.z = b.z + dz * k; } continue; }
    const c = Math.cos(b.r), s = Math.sin(b.r); let lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) >= b.hw || Math.abs(lz) >= b.hd) continue;
    if (b.hw - Math.abs(lx) < b.hd - Math.abs(lz)) lx = Math.sign(lx || 1) * b.hw; else lz = Math.sign(lz || 1) * b.hd;
    p.x = b.x + lx * c + lz * s; p.z = b.z - lx * s + lz * c;
  }
}
// 🏯 한옥: 돌 기단 · 나무 기둥 · 흰 벽 · 창호지 문 · 끝이 살짝 들린 팔작지붕(기와) · 지붕 위 눈. 앞(문)은 +z
const TILE = toon('#59636b'), WOOD = toon('#7a5638'), HWALL = toon('#f1ece2'), HPAPER = toon('#efe6d2'), HSTONE = toon('#b8b3a8'), STRAW = toon('#c9a86a');
function hanokRoof(w, d, h, lift) {
  const g = new THREE.PlaneGeometry(w * 2, d * 2, 24, 12); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = Math.abs(x) / w, v = Math.abs(z) / d; p.setY(i, h * Math.pow(Math.max(0, 1 - v), 1.35) + lift * Math.pow(u, 4) * (0.4 + v) + lift * 0.5 * Math.pow(v, 3)); }
  g.computeVertexNormals(); const grp = new THREE.Group();
  grp.add(new THREE.Mesh(g, toon('#59636b', { side: THREE.DoubleSide })));
  const sn = new THREE.Mesh(g.clone(), toon('#f6f8fa', { side: THREE.DoubleSide })); sn.position.y = 0.05; sn.scale.set(0.92, 1, 0.84); grp.add(sn);
  const ridge = new THREE.Mesh(cyl(0.16, 0.16, w * 1.5, 10), TILE); ridge.rotation.z = Math.PI / 2; ridge.position.y = h + 0.08; grp.add(ridge);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), TILE); e.position.set(s * w * 0.76, h + 0.26, 0); grp.add(e); }
  return grp;
}
function house(w, d, wallH = 2.6) {
  const h = new THREE.Group(), hw = w / 2, hd = d / 2;
  const base = new THREE.Mesh(new RoundedBoxGeometry(w + 1.0, 0.6, d + 0.9, 2, 0.08), HSTONE); base.position.y = 0.3; h.add(base);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, wallH, d - 0.6), HWALL); wall.position.y = 0.6 + wallH / 2; h.add(wall);
  for (let i = 0; i <= 3; i++) { const px = -hw + 0.3 + i * (w - 0.6) / 3; for (const s of [-1, 1]) { const c = new THREE.Mesh(cyl(0.13, 0.15, wallH + 0.2, 10), WOOD); c.position.set(px, 0.6 + wallH / 2, s * (hd - 0.3)); h.add(c); } }
  for (const x of [-hw + 1.2, hw - 1.2]) { const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.05), GLASS); win.position.set(x, 0.6 + wallH * 0.55, hd - 0.28); h.add(win); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.34, 0.03), WOOD); fr.position.set(x, 0.6 + wallH * 0.55, hd - 0.31); h.add(fr); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.06), HPAPER); door.position.set(0, 1.6, hd - 0.27); h.add(door);
  for (let k = 0; k < 3; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.07), WOOD); bar.position.set(0, 1.0 + k * 0.6, hd - 0.24); h.add(bar); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.2, d + 0.1), WOOD); beam.position.y = 0.6 + wallH + 0.05; h.add(beam);
  const r = hanokRoof(hw + 1.1, hd + 1.1, 1.6, 0.75); r.position.y = 0.6 + wallH + 0.15; h.add(r);
  h.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return h;
}
function choga(w = 4.6, d = 3) {
  const h = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.4, d + 0.8), HSTONE); base.position.y = 0.2; h.add(base);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 2, d), HWALL); wall.position.y = 1.4; h.add(wall);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.3, 0.05), HPAPER); door.position.set(-0.8, 1.2, d / 2 + 0.02); h.add(door);
  const rf = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), STRAW); rf.scale.set(w * 0.7, 1.4, d * 0.78); rf.position.y = 2.35; h.add(rf);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2.6), snowCap); sn.scale.set(w * 0.66, 1.42, d * 0.71); sn.position.y = 2.4; h.add(sn);
  h.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return h;
}
{
  const g = new THREE.Group(); g.position.copy(VIL); scene.add(g);
  const walls = ['#f6eee0', '#f2e6d2', '#f8f2e6', '#efe2cc', '#f6ece0', '#f3e8d8'], roofs = ['#c8553d', '#4f7aa8', '#d9a33a', '#6b8f4a', '#a8604a', '#5a6a8a'];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, r = 15, hx = Math.cos(a) * r, hz = Math.sin(a) * r, hy = height(VIL.x + hx, VIL.z + hz) - VIL.y;
    const hs = house(5 + (k % 3) * 0.8, 4.4 + (k % 2) * 0.6, 2.4 + (k % 2) * 0.3); hs.position.set(hx, hy - 0.15, hz); hs.rotation.y = -a - Math.PI / 2; g.add(hs);
    addOcc(VIL.x + hx, VIL.y + hy + 1.6, VIL.z + hz, 3.1); addOcc(VIL.x + hx, VIL.y + hy + 3.8, VIL.z + hz, 2.7);
    SOLIDS.push({ x: VIL.x + hx, z: VIL.z + hz, hw: (5 + (k % 3) * 0.8) / 2 + 0.35, hd: (4.4 + (k % 2) * 0.6) / 2 + 0.35, r: hs.rotation.y });
  }
  SOLIDS.push({ x: VIL.x, z: VIL.z, rad: 1.8 });   // 우물
  // 우물: 돌 둘레 · 나무 지붕
  const well = new THREE.Group(); g.add(well);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.35, 12, 28), toon('#a89a86')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.7; well.add(ring);
  const wall2 = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.7, 28, 1, true), toon('#9a8c78')); wall2.position.y = 0.35; well.add(wall2);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24), new THREE.MeshStandardMaterial({ color: '#4f7a90', roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.45; well.add(water);
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 10), toon('#7a5a40')); post.position.set(s * 1.25, 1.2, 0); well.add(post); }
  const wr = hanokRoof(1.6, 1.2, 0.7, 0.3); wr.position.y = 2.3; well.add(wr);
  well.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const fire = new THREE.PointLight('#ffb070', 4, 26); fire.position.set(0, 3, 0); g.add(fire); villageFire = fire;
}

// ───────── 🚂 기찻길 · 겨울기차 · 한옥 역 ─────────
{
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.14, 3.0), toon('#6a5440'), RSP.length), up = new THREE.Vector3(0, 1, 0);
  const ballast = [], bIdx = [], rails = [[], []];
  RSP.forEach((p, i) => { const q = RSP[(i + 1) % RSP.length], a = Math.atan2(q.x - p.x, q.z - p.z); Q.setFromAxisAngle(up, a); M4.compose(V.set(p.x, p.y + 0.05, p.z), Q, SC.set(1, 1, 1)); sleepers.setMatrixAt(i, M4);
    const nx = Math.cos(a), nz = -Math.sin(a); ballast.push(p.x + nx * 2.1, p.y - 0.12, p.z + nz * 2.1, p.x - nx * 2.1, p.y - 0.12, p.z - nz * 2.1);
    if (i) { const k = (i - 1) * 2; bIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    rails[0].push(new THREE.Vector3(p.x + nx * 0.75, p.y + 0.2, p.z + nz * 0.75)); rails[1].push(new THREE.Vector3(p.x - nx * 0.75, p.y + 0.2, p.z - nz * 0.75)); });
  sleepers.receiveShadow = true; scene.add(sleepers);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(ballast, 3)); bg.setIndex(bIdx); bg.computeVertexNormals();
  const bm = new THREE.Mesh(bg, toon('#a59f94', { side: THREE.DoubleSide })); bm.receiveShadow = true; scene.add(bm);
  for (const r of rails) { const c = new THREE.CatmullRomCurve3(r, true); scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, RSP.length, 0.07, 5, true), toon('#6f767c', { metalness: 0.4, roughness: 0.4 }))); }
  // 물 위 · 골짜기를 지나는 곳엔 다리 기둥
  const piers = []; RSP.forEach((p, i) => { if (i % 6) return; const gh = height(p.x, p.z); if (p.y - gh > 2.2) piers.push([p, gh]); });
  const pim = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 0.9), toon('#9a958c'), piers.length);
  piers.forEach(([p, gh], i) => { const h = p.y - gh + 2; M4.compose(V.set(p.x, gh - 2 + h / 2, p.z), Q.identity(), SC.set(1, h, 1)); pim.setMatrixAt(i, M4); }); pim.castShadow = true; scene.add(pim);
}
// 겨울기차: 앞칸 + 객차 둘 (빨간 몸 · 크림 띠 · 눈 덮인 지붕)
function makeTrain() {
  const tr = new THREE.Group(), red = toon('#a8392c'), cream = toon('#f2e9d8'), dark = toon('#2b2f33'), gl = new THREE.MeshStandardMaterial({ color: '#2e3b45', roughness: 0.15, metalness: 0.2, emissive: '#ffcf8a', emissiveIntensity: 0 });
  const cars = [];
  for (let c = 0; c < 3; c++) { const g = new THREE.Group(), L = c ? 7.4 : 6.4; tr.add(g); cars.push(g);
    const body = new THREE.Mesh(new RoundedBoxGeometry(L, 2.0, 2.2, 3, 0.25), red); body.position.y = 1.75; g.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(L + 0.04, 0.5, 2.24), cream); band.position.y = 2.15; g.add(band);
    for (let i = 0; i < (c ? 4 : 2); i++) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.05), gl); w.position.set(-L / 2 + 1.2 + i * 1.5 + (c ? 0 : 1.5), 2.2, s * 1.12); g.add(w); }
    const roof = new THREE.Mesh(new RoundedBoxGeometry(L - 0.2, 0.24, 2.0, 2, 0.1), toon('#5a2a22')); roof.position.y = 2.85; g.add(roof);
    const sn = new THREE.Mesh(new RoundedBoxGeometry(L - 0.6, 0.16, 1.7, 2, 0.08), snowCap); sn.position.y = 3.0; g.add(sn);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const wh = new THREE.Mesh(cyl(0.42, 0.42, 0.25, 16), dark); wh.rotation.x = Math.PI / 2; wh.position.set(s * (L / 2 - 1.1), 0.55, t * 0.85); g.add(wh); }
    if (!c) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff1c9' })); lamp.position.set(0, 1.6, L / 2 + 0.05); g.add(lamp); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.rotation.y = 0; g.children.forEach((m) => { m.position.applyAxisAngle(UP, Math.PI / 2); m.rotation.y += Math.PI / 2; }); }
  tr.userData = { cars, gl }; scene.add(tr); return tr;
}
// 기찻길 위 u(0~1)에 칸들을 놓아요 (뒤 칸은 차례로 뒤에)
function placeTrain(tr, u, dir) {
  const gap = [0, 7.2, 14.8];
  tr.userData.cars.forEach((g, i) => { const uu = (((u - dir * gap[i] / RLEN) % 1) + 1) % 1, p = RAIL.getPointAt(uu), t = RAIL.getTangentAt(uu); g.position.set(p.x, railY(uu) + 0.15, p.z); g.rotation.y = Math.atan2(t.x * dir, t.z * dir); });
}
const train = makeTrain(), rideTrain = makeTrain(); rideTrain.visible = false;
// 한옥 역: 역사 · 이름 현판 · 승강장 · 바닥 고리. 곁에 가면 '겨울기차 타기' 단추가 떠요
function stationHouse(s) {
  const side = s.side, at = s.at, y = height(at.x, at.z), g = new THREE.Group(); g.position.set(at.x, y - 0.1, at.z); g.rotation.y = Math.atan2(-side.x, -side.z); scene.add(g);
  const hs = house(7, 4.4, 2.6); g.add(hs); SOLIDS.push({ x: at.x, z: at.z, hw: 4.2, hd: 3.0, r: g.rotation.y });
  const plat = new THREE.Mesh(new RoundedBoxGeometry(16, 0.5, 2.6, 2, 0.08), HSTONE); plat.position.set(0, 0.25, 3.9); plat.receiveShadow = true; g.add(plat);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 40), new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.55, 3.9); g.add(ring);
  const c = document.createElement('canvas'); c.width = 512; c.height = 140; const tex = new THREE.CanvasTexture(c);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sign.scale.set(4.6, 1.26, 1); sign.position.set(0, 5.6, 0); g.add(sign);
  document.fonts.load('40px OngleipUnz').catch(() => {}).then(() => { const x = c.getContext('2d'); x.fillStyle = 'rgba(92,62,40,.96)'; x.beginPath(); x.roundRect(6, 10, 500, 120, 22); x.fill(); x.strokeStyle = '#e8c88a'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#fff6e6'; x.font = '64px OngleipUnz, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s.name, 256, 74); tex.needsUpdate = true; });
  addOcc(at.x, y + 2, at.z, 3.6);
  s.stand = s.track.clone().addScaledVector(side, 3.6); s.stand.y = height(s.stand.x, s.stand.z);
}

// ───────── 산책자 (나): zoo3d.js 의 산책자 (키 1.65 m, 무릎 굽혀 걷기 · 모자 리본 · 치마 흔들림) ─────────
// 👤 내 모습 · 🪙 지갑 (이 기기에 기억): 성별 · 옷 · 모자, 사진으로 모은 코인, 산 물건
const LOOK_KEY = 'snapzoo-island-me';
const MY = (() => { const d = { g: 'f', body: START_BODY, look: myLook, hat: 0, cam: 'basic', coins: 30, today: { day: '', sec: 0 }, own: { looks: [myLook, (myLook + 1) % 8], hats: [0, 5], cams: ['basic'] } }; try { return { ...d, ...JSON.parse(localStorage.getItem(LOOK_KEY) || '{}') }; } catch { return d; } })();
const saveMy = () => { try { localStorage.setItem(LOOK_KEY, JSON.stringify(MY)); } catch {} };
if (MY.body === undefined) MY.body = START_BODY; MY.cam ||= 'basic'; MY.own.cams ||= ['basic']; MY.today ||= { day: '', sec: 0 };
const camOf = () => CAMERAS.find((c) => c.id === MY.cam) || CAMERAS[0];
// 머리색 · 액세서리: 예전 기록은 입던 옷의 머리색을 그대로 이어받아요
if (MY.hair === undefined) { const h = HAIRS.findIndex((x) => x.c === LOOKS[MY.look % LOOKS.length].hair); MY.hair = h < 0 ? 2 : h; }
MY.acc ||= 0; MY.own.hairs ||= [0, 1, 2, 3, 4]; if (!MY.own.hairs.includes(MY.hair)) MY.own.hairs.push(MY.hair); MY.own.accs ||= [0];
const myWear = () => ({ g: MY.g, hat: MY.hat, body: MY.body, cam: MY.cam, hair: MY.hair, acc: MY.acc });
const ME3 = makeWalker(MY.look, myWear());
const me = { g: ME3.root, st: ME3, pos: VIL.clone().add(V.set(0, 0, 8)), target: null, face: 0, riding: null, t: 0 };
me.pos.y = height(me.pos.x, me.pos.z);
scene.add(me.g);

// ───────── 동물 (구역마다) ─────────

// ───────── 🌅 시간대: 아침 · 낮 · 저녁 · 밤 (⚙ 설정: 실제 시각 따라 · 빠르게 흐르기(하루 24분) · 고정) ─────────
const TOD = [   // [시각, 하늘 위 · 가운데 · 지평선 · 해 둘레, 안개, 햇빛 색 · 세기, 하늘빛 · 땅빛 · 세기, 노출, 해(달) 방향, 구름 색]
  [0, '#0b1430', '#18244a', '#2c3a62', '#6a80c0', '#1c2642', '#9ab0e8', 0.55, '#5a6aa0', '#141820', 0.6, 0.95, [-0.35, 0.65, 0.5], '#4a5478'],
  [5, '#141e40', '#2a3460', '#4a4a72', '#8a90c0', '#2a3050', '#a8b4e0', 0.6, '#6a74a8', '#1a1a22', 0.65, 0.95, [-0.6, 0.4, 0.5], '#5a6080'],
  [6.6, '#5a7ac0', '#e2aab0', '#ffd2a8', '#ffe0c0', '#e8cfc4', '#ffd4b0', 2.0, '#f0d6e0', '#5a5040', 1.05, 1.0, [-0.85, 0.16, 0.35], '#ffd8d0'],
  [9.5, '#3a7ad0', '#8ec0ea', '#e0eef0', '#ffffff', '#d6e4e8', '#fff6e6', 2.6, '#e8f2ff', '#6a7a4a', 1.2, 1.0, [-0.3, 0.85, 0.2], '#ffffff'],
  [15.5, '#3e7cd0', '#92c2ea', '#e6eee6', '#fff8e8', '#dee6e2', '#fff2dc', 2.6, '#eef2ff', '#6a7a4a', 1.2, 1.0, [0.35, 0.8, -0.25], '#ffffff'],
  [18, LK.top, LK.mid, LK.hor, LK.glow, LK.fog, LK.sunC, LK.sunI, LK.hemi[0], LK.hemi[1], LK.hemi[2] * 1.4, LK.exp, [0.7, 0.42, -0.58], '#fff1dc'],
  [19.6, '#2a3060', '#8a6a8a', '#d88a6a', '#ffb880', '#7a6070', '#ffa070', 1.2, '#a88aa8', '#2a2430', 0.8, 1.0, [0.85, 0.08, -0.5], '#c89aa0'],
  [21, '#0b1430', '#18244a', '#2c3a62', '#6a80c0', '#1c2642', '#9ab0e8', 0.55, '#5a6aa0', '#141820', 0.6, 0.95, [-0.35, 0.65, 0.5], '#4a5478'],
  [24, '#0b1430', '#18244a', '#2c3a62', '#6a80c0', '#1c2642', '#9ab0e8', 0.55, '#5a6aa0', '#141820', 0.6, 0.95, [-0.35, 0.65, 0.5], '#4a5478'],
];
const TC = Array.from({ length: 6 }, () => new THREE.Color()), TCa = new THREE.Color(), TCb = new THREE.Color(), sunDir = SUN_DIR.clone();
const tod = { hour: 18, night: 0, fog: new THREE.Color(LK.fog), hemiI: LK.hemi[2] * 1.4, label: '' };
function hourNow(T) {
  const m = SET.time || 'auto';
  if (m === 'morning') return 7.2; if (m === 'day') return 12.5; if (m === 'evening') return 18.1; if (m === 'night') return 22.5;
  if (m === 'cycle') return (18 + T / 60) % 24;   // 1분 = 1시간 (하루 24분), 저녁부터 시작
  const d = new Date(); return d.getHours() + d.getMinutes() / 60;
}
function applyTime(T) {
  const h = hourNow(T); tod.hour = h;
  let i = 0; while (i < TOD.length - 2 && TOD[i + 1][0] <= h) i++;
  const A = TOD[i], Bk = TOD[i + 1], k = THREE.MathUtils.smoothstep(h, A[0], Bk[0]);
  const col = (n) => TCa.set(A[n]).lerp(TCb.set(Bk[n]), k);
  const u = sky.material.uniforms; u.uTop.value.copy(col(1)); u.uMid.value.copy(col(2)); u.uHor.value.copy(col(3)); u.uGlow.value.copy(col(4));
  tod.fog.copy(col(5)); sun.color.copy(col(6)); sun.intensity = A[7] + (Bk[7] - A[7]) * k;
  hemi.color.copy(col(8)); hemi.groundColor.copy(col(9)); tod.hemiI = A[10] + (Bk[10] - A[10]) * k;
  renderer.toneMappingExposure = A[11] + (Bk[11] - A[11]) * k;
  sunDir.set(...A[12]).lerp(V.set(...Bk[12]), k).normalize(); u.uSun.value.copy(sunDir);
  const cc = col(13); clouds.forEach((c) => c.material.color.copy(cc));
  tod.night = h >= 20.5 || h < 5.2 ? 1 : h >= 19 ? (h - 19) / 1.5 : h < 6.4 ? 1 - (h - 5.2) / 1.2 : 0;
  renderer.toneMappingExposure *= 1 + tod.night * 0.35; tod.hemiI *= 1 + tod.night * 0.7;   // 밤이 너무 깜깜하지 않게 조금 밝혀요
  stars.material.opacity = tod.night * 0.95; stars.visible = tod.night > 0.02; moon.visible = tod.night > 0.05; moon.material.opacity = tod.night;
  GLASS.emissiveIntensity = tod.night * 1.4; if (villageFire) villageFire.intensity = 4 + tod.night * 14;
  grassMat.uniforms.uSun.value.copy(sun.color);
  sun.intensity *= wx.sunK; tod.hemiI *= 0.75 + 0.25 * wx.sunK;
  tod.label = (h < 5.2 || h >= 20.5 ? '밤' : h < 9 ? '아침' : h < 16.5 ? '낮' : '저녁') + WX_LABEL[wx.kind];
}
// 별 · 달
const stars = (() => { const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, y = Math.abs(u) * 0.95 + 0.05, rr = Math.sqrt(1 - y * y); p.set([Math.cos(a) * rr * 1500, y * 1500, Math.sin(a) * rr * 1500], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fffbe8', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); scene.add(pts); return pts; })();
const moon = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,230,1)'); g.addColorStop(0.42, 'rgba(255,248,220,1)'); g.addColorStop(0.5, 'rgba(220,230,255,.35)'); g.addColorStop(1, 'rgba(200,210,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); sp.scale.setScalar(150); scene.add(sp); return sp; })();

// ───────── 🛶 뗏목 (강) · ⛵ 작은 배 (바다): 물에 들어가면 저절로 타요. 바다는 너무 멀리(깊이 15 m 넘게) 못 가요 ─────────
const raft = new THREE.Group(), boat = new THREE.Group(); scene.add(raft, boat); raft.visible = boat.visible = false;
{ const wood = toon('#9a7048'), rope = toon('#d8c494');
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.2, 12), wood); l.rotation.x = Math.PI / 2; l.position.set(-0.68 + i * 0.27, 0, 0); l.castShadow = true; raft.add(l); }
  for (const z of [-0.75, 0.75]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.14), rope); b.position.set(0, 0.13, z); raft.add(b); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), wood); pole.position.set(0.55, 0.9, 0.6); pole.rotation.z = -0.35; raft.add(pole);
  const hullS = new THREE.Shape(); hullS.moveTo(0, 1.5); hullS.quadraticCurveTo(0.75, 0.9, 0.7, -0.9); hullS.lineTo(-0.7, -0.9); hullS.quadraticCurveTo(-0.75, 0.9, 0, 1.5);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullS, { depth: 0.45, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), toon('#f2e6d2')); hull.rotation.x = Math.PI / 2; hull.position.y = 0.2; hull.castShadow = true; boat.add(hull);
  const band = new THREE.Mesh(new THREE.ExtrudeGeometry(hullS, { depth: 0.08, bevelEnabled: false }), toon('#c8553d')); band.rotation.x = Math.PI / 2; band.position.y = 0.12; band.scale.set(1.04, 1.04, 1); boat.add(band);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 1.9), toon('#9a7048')); deck.position.set(0, -0.12, -0.05); boat.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.6, 8), toon('#7a5638')); mast.position.set(0, 1.2, 0.35); boat.add(mast);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 2.1), new THREE.Vector2(-0.95, 0.05)])), toon('#fbf6ea', { side: THREE.DoubleSide })); sail.position.set(-0.02, 0.3, 0.35); sail.rotation.y = Math.PI / 2; boat.add(sail); boat.userData.sail = sail; }
// 지금 서 있는 곳의 물: 'river' · 'sea' · null, 그리고 물 높이
const waveAt = (x, z) => { const T = clock ? clock.elapsedTime : 0; return Math.sin(x * 0.04 + T * 0.9) * 0.35 + Math.cos(z * 0.05 + T * 0.7) * 0.3; };   // 바다 출렁과 같은 식
function waterAt(x, z) {
  const y = height(x, z);
  if (y < 0.05) return { kind: 'sea', y: waveAt(x, z) };
  const rv = riverNear(x, z);
  if (rv.i >= 0 && rv.d < riverW(rv.i) * 0.6) { const p = RS[rv.i], wy = Math.max(height(p.x, p.z) + 1.0, 0.25); if (y < wy - 0.05) return { kind: 'river', y: wy }; }
  return null;
}

// ───────── 동물: 구역마다 10종 (fauna.js 의 ROSTER). 사람을 해치는 동물은 없어요 ─────────
// 움직임: walk 구역 안을 거닐어요 · still 거의 가만히 · shore 바닷가 모래 · swim 물속 · jump 돌고래(아래에서 따로)
const SEA_Y = { k_porpoise: -0.5, k_loggerhead: -0.18, k_octopus: -0.05, k_pollock: -0.35, k_sandfish: -0.35, k_sandlance: -0.3, k_damsel: -0.35, k_amberjack: -0.45 };
const onBeach = (x, z, zone) => { const y = height(x, z); return y > 0.7 && y < 2.6 && riverNear(x, z).d > 6 && regionAt(x, z) === zone && !isNorth(x, z); };
const inSea = (x, z, zone) => { const y = height(x, z); return y < -1.2 && y > -7 && riverNear(x, z).d > 4 && regionAt(x, z) === zone; };
const inVillage = (x, z) => { const r = Math.hypot(x - VIL.x, z - VIL.z); return r < 27 && r > 3.5 && Math.abs(r - 15) > 4.2 && riverNear(x, z).d > 6; };
const RIVER_Y = { k_shiri: -0.22, k_beodeulchi: -0.2, k_eoreumchi: -0.26, k_kkeokji: -0.28, k_yeolmok: -0.3, k_sancheon: -0.24, k_otter: 0.02 };
const riverLevel = (x, z) => { const y = height(x, z), rv = riverNear(x, z); if (y < 0.3 || rv.i < 0 || rv.d >= riverW(rv.i) * 0.6) return null; const p = RS[rv.i], wy = Math.max(height(p.x, p.z) + 1.0, 0.25); return y < wy - 0.05 ? wy : null; };
const lowRiver = (i) => height(RS[i].x, RS[i].z) < 16;   // 산골짜기 강(화천 위쪽)은 빼요 (2026-11-28: 쉬리 · 수달이 산 모래 위에 보였어요)
const inRiver = (x, z) => { const rv = riverNear(x, z); if (rv.i < 30 || rv.i > RS.length - 25 || rv.d > riverW(rv.i) * 0.38 || !lowRiver(rv.i)) return false; return riverLevel(x, z) !== null && Math.hypot(x - VIL.x, z - VIL.z) > 26; };
const onBank = (x, z) => { const rv = riverNear(x, z), w = riverW(Math.max(0, rv.i)); return rv.i >= 30 && rv.i < RS.length - 25 && lowRiver(rv.i) && rv.d > w * 0.62 && rv.d < w * 0.62 + 3 && height(x, z) > 1 && riverLevel(x, z) === null && Math.hypot(x - VIL.x, z - VIL.z) > 26; };
const riverY = (a) => (riverLevel(a.pos.x, a.pos.z) ?? height(a.pos.x, a.pos.z)) + (RIVER_Y[a.id] ?? -0.2);
function okFor(a, x, z) {
  if (a.zone === 'river') return (a.move === 'swim' ? inRiver(x, z) : onBank(x, z)) && Math.hypot(x - a.home.x, z - a.home.z) < 26;
  if (a.zone === 'seoul') return inVillage(x, z);
  if (a.move === 'swim') return inSea(x, z, a.zone) && Math.hypot(x - a.home.x, z - a.home.z) < 34;
  if (a.move === 'shore') return onBeach(x, z, a.zone) && Math.hypot(x - a.home.x, z - a.home.z) < 30;
  const y = height(x, z), rv = riverNear(x, z);
  return y > 1.5 && zoneAt(x, z, y) === a.zone && !(rv.i >= 0 && rv.d < riverW(rv.i) * 0.9) && Math.hypot(x - VIL.x, z - VIL.z) > 30 && railNear(x, z) > 3;
}
function spotFor(zone, move, test) {
  for (let k = 0; k < 4000; k++) {
    let x, z;
    if (zone === 'seoul') { const a = rnd() * Math.PI * 2, r = 4 + rnd() * 23; x = VIL.x + Math.sin(a) * r; z = VIL.z + Math.cos(a) * r; if (!inVillage(x, z)) continue; }
    else if (zone === 'river') { const i = 30 + Math.floor(rnd() * (RS.length - 56)), p = RS[i], q = RS[i + 1], tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz) || 1, side = rnd() < 0.5 ? -1 : 1, w = riverW(i), off = move === 'swim' ? (rnd() - 0.5) * w * 0.6 : side * (w * 0.62 + 0.4 + rnd() * 2.2);
      x = p.x - tz / tl * off; z = p.z + tx / tl * off; if (move === 'swim' ? !inRiver(x, z) : !onBank(x, z)) continue; }
    else { const q = zsPick(zone + (move === 'swim' ? 'sea' : move === 'shore' ? 'shore' : '')); if (!q) return null; [x, z] = q; const y = height(x, z);
      if (move === 'swim') { if (!inSea(x, z, zone)) continue; }
      else if (move === 'shore') { if (!onBeach(x, z, zone)) continue; }
      else if (!(y > 2.8 && zoneAt(x, z, y) === zone && riverNear(x, z).d > 10 && clearAt(x, z))) continue; }
    if (test(x, z)) return new THREE.Vector3(x, height(x, z), z);
  }
  return null;
}
const animals = [], POOLS = new Map(), tagged = [];
// 구역마다 '모이는 곳'(물웅덩이 · 풀밭 같은) 너덧 군데. 종마다 무리를 여기 나눠 놓으니 한 곳에 여러 종이 섞여 지내요
function poolFor(zone, move) {
  const key = zone + (move === 'swim' || move === 'shore' || move === 'bank' ? move : ''); if (POOLS.has(key)) return POOLS.get(key);
  const n = zone === 'seoul' ? 6 : zone === 'river' ? 14 : move === 'swim' || move === 'shore' ? 16 : 26, pool = [];   // 모이는 곳: 마을 6 · 강 14 · 물 16 · 땅 26
  // 역에서 내리자마자 만나게: 그 구역 역 둘레에 먼저 한 곳
  if (move !== 'swim' && move !== 'shore' && zone !== 'seoul' && zone !== 'river') for (const s of STATIONS) { if (zoneAt(s.pos.x, s.pos.z) !== zone) continue; const p = spotFor(zone, move, (x, z) => Math.hypot(x - s.pos.x, z - s.pos.z) < 70 && Math.hypot(x - s.pos.x, z - s.pos.z) > 26); if (p) pool.push(p); }
  // 거의 다(4/5)는 기찻길 · 역에서 걸어갈 만한 곳(110 m 안)에: 역에서 조금만 걸어도 동물이 보이게 (섬은 기찻길이 없어 그대로)
  const nearRail = zone !== 'jeju' && zone !== 'farisle' && zone !== 'seoul' && zone !== 'river';
  for (let i = 0; i < n; i++) { const gap = zone === 'seoul' ? 9 : zone === 'river' ? 18 : 26, rl = nearRail && i % 5 !== 4;
    const p = spotFor(zone, move, (x, z) => (!rl || nearTrack(x, z)) && pool.every((o) => Math.hypot(o.x - x, o.z - z) > gap)) || spotFor(zone, move, (x, z) => pool.every((o) => Math.hypot(o.x - x, o.z - z) > gap * 0.5)); if (p) pool.push(p); }
  POOLS.set(key, pool); return pool;
}
// 구역마다 종 수 · 마릿수를 비슷하게: 낮 동물은 종마다 7마리(아주 큰 동물은 3마리), 밤 동물은 예전 그대로
const BIG = new Set(['k_vulture', 'k_porpoise', 'k_furseal', 'k_spottedseal']);
for (const [zone, id, name, herds0, per0, scale, move, speed, night] of ROSTER) {
  const per = per0 >= 3 ? 2 : 1, herds = night ? herds0 : Math.ceil((BIG.has(id) ? 3 : 7) / per);   // 작은 무리(1~2마리) 여럿을 구역 곳곳에: 걷다 보면 1~3종씩 만나요
  if (move === 'jump') continue;
  const pool = poolFor(zone, move), start = Math.floor(rnd() * pool.length);
  for (let h = 0; h < herds; h++) {
    const base = pool[(start + h) % pool.length]; if (!base) continue;
    const J = zone === 'seoul' ? 4 : 22, home = base.clone().add(V.set((rnd() - 0.5) * J, 0, (rnd() - 0.5) * J));
    for (let k = 0; k < per; k++) {
      const st = ZOO[id](); st.root.scale.setScalar(scale);
      const a = { g: st.root, st, id, name, zone, move, home, night: !!night, target: null, wait: rnd() * 4, face: rnd() * 6, t: rnd() * 9, speed: speed || 0 };
      if (move === 'fly') { a.flySp = speed; a.speed = 0; a.wait = 1e12; a.flyA = rnd() * 6.28; a.flyR = id === 'bat' ? 7 + rnd() * 7 : 1.5 + rnd() * 3; a.alt = id === 'bat' ? 5 + rnd() * 4 : 0; }
      // 듬성듬성: 다른 동물과 7 m(마을 3.5 m) 넘게 떨어진 자리부터 찾아요
      const gap = zone === 'seoul' ? 3.5 : 7, W2 = zone === 'seoul' ? 8 : 26; let p = null;
      for (let i = 0; i < 80 && !p; i++) { const q = home.clone().add(V.set((rnd() - 0.5) * W2, 0, (rnd() - 0.5) * W2)); if ((okFor(a, q.x, q.z) && (i > 60 || animals.every((o) => Math.hypot(o.pos.x - q.x, o.pos.z - q.z) > gap))) || i === 79) p = q; }
      if (!p) continue; p.y = zone === 'river' && move === 'swim' ? (riverLevel(p.x, p.z) ?? height(p.x, p.z)) + (RIVER_Y[id] ?? -0.2) : move === 'swim' ? SEA_Y[id] ?? -0.2 : height(p.x, p.z); a.pos = p; a.g.position.copy(p); scene.add(a.g);
      const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = name; document.body.append(tag); a.tag = tag;
      { const bs = new THREE.Box3().setFromObject(a.g).getSize(V); a.size = Math.min(2.2, Math.max(0.12, Math.max(bs.x, bs.z) * 0.32)); a.tagH = Math.max(0.35, bs.y + 0.3); } if (move === 'swim') a.tagH = Math.min(a.tagH, 1.2);
      animals.push(a);
    }
  }
}
// 돌고래: 강 하구 앞바다에서 뛰어올라요
const dolphins = [];
for (let k = 0; k < 7; k++) {   // 🐬 남방큰돌고래 두 무리: 제주 바다
  const st = ZOO.k_dolphin(), g = st.root; g.scale.setScalar(1.15); const pod = k < 4 ? 0 : 1;
  const sp = (POOLS.get('jejuswim') || [])[pod] || ((q) => (q ? V.set(q[0], 0, q[1]) : geo(126.3, 33.3)))(zsPick('jejusea')); scene.add(g); dolphins.push({ g, st, phase: k * 1.6, cx: sp.x + (k % 4) * 5, cz: sp.z + (k % 2) * 6 });
}


// ───────── 내 둘레 풀밭: 바람에 물결치는 풀잎 (초원 · 마을). 땅에 붙은 격자 자리라 다시 깔아도 같은 자리에 나요 ─────────
const GR = LOWQ ? 18 : 34, GSTEP = LOWQ ? 0.38 : 0.27, GMAX = Math.ceil((Math.PI * GR * GR) / (GSTEP * GSTEP));
const BLADE = (() => { const g = new THREE.BufferGeometry(), w = 0.05; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.7, 0.45, 0.02, w * 0.7, 0.45, 0.02, -w * 0.3, 0.8, 0.05, w * 0.3, 0.8, 0.05, 0, 1, 0.1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 0.45, 1, 0.45, 0, 0.8, 1, 0.8, 0.5, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); return g; })();
const grassMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 }, uRoot: { value: new THREE.Color('#7a7058') }, uTip: { value: new THREE.Color('#e6dcc4') }, uGust: { value: new THREE.Color('#ffffff') }, uFog: { value: FOG }, uFogN: { value: 120 }, uFogF: { value: 720 }, uSun: { value: new THREE.Color(LK.sunC) } },
  vertexShader: NOISE + `uniform float uTime; varying float vH,vGust,vDist; varying vec3 vCol;
    void main(){ vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.0); float h=uv.y; float g=noise(wp.xz*0.05+vec2(-uTime*0.35,uTime*0.12))*0.5+0.5; float gust=smoothstep(0.45,0.95,g);
      float sway=sin(uTime*1.7+wp.x*0.4+wp.z*0.23)*0.06; wp.x+=(sway+gust*0.4)*h*h; wp.z+=gust*0.16*h*h; wp.y-=gust*0.12*h*h;
      vH=h; vGust=gust; vCol=instanceColor; vec4 mv=viewMatrix*wp; vDist=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uRoot,uTip,uGust,uFog,uSun; uniform float uFogN,uFogF; varying float vH,vGust,vDist; varying vec3 vCol;
    void main(){ vec3 c=mix(uRoot,uTip*vCol,smoothstep(0.0,1.0,vH)); c=mix(c,uGust,vGust*vH*0.55); c*=0.8+0.4*vH; c+=uSun*pow(vH,3.0)*0.2;
      c=mix(c,uFog,smoothstep(uFogN,uFogF,vDist)); gl_FragColor=vec4(c,1.0);
      #include <colorspace_fragment>
    }` });
const grass = new THREE.InstancedMesh(BLADE, grassMat, GMAX); grass.frustumCulled = false; grass.setColorAt(0, new THREE.Color('#ffffff')); grass.count = 0; scene.add(grass);   // 색 칸을 처음부터 만들어 둬요 (풀 없는 곳에서 시작해도)
const grassAt = new THREE.Vector3(1e9, 0, 0), GQ = new THREE.Quaternion(), GE = new THREE.Euler(), GS = new THREE.Vector3(), GC = new THREE.Color(), GCOL = { field: new THREE.Color('#ffffff'), seoul: new THREE.Color('#eceee0'), cheorwon: new THREE.Color('#f6f6f2'), wetland: new THREE.Color('#f2e2b8'), jeju: new THREE.Color('#a8c890'), west: new THREE.Color('#e8dcc0'), south: new THREE.Color('#e8d8b0'), east: new THREE.Color('#e0e4d8') };
function layGrass(cx, cz) {
  grassAt.set(cx, 0, cz); let k = 0; const n = Math.ceil(GR / GSTEP), ix = Math.round(cx / GSTEP), iz = Math.round(cz / GSTEP);
  for (let i = -n; i <= n && k < GMAX; i++) for (let j = -n; j <= n && k < GMAX; j++) {
    const gx = ix + i, gz = iz + j, h1 = hash(gx * 1.31, gz * 0.77), h2 = hash(gx * 0.53 + 7, gz * 1.9 - 3);
    const x = (gx + h1 - 0.5) * GSTEP, z = (gz + h2 - 0.5) * GSTEP; if ((x - cx) ** 2 + (z - cz) ** 2 > GR * GR) continue;
    const y = height(x, z); if (y < 2.9) continue;
    const zn = Math.hypot(x - VIL.x, z - VIL.z) < 26 ? 'seoul' : zoneAt(x, z, y); if (!GCOL[zn] || isMud(x, z)) continue;
    const rv = riverNear(x, z); if (rv.i >= 0 && rv.d < riverW(rv.i) * 0.75) continue;
    if (railNear(x, z) < 2.4) continue;
    const s = 0.32 + h1 * 0.3; GQ.setFromEuler(GE.set(0, h2 * 6.28, (h1 - 0.5) * 0.3));
    const lawn = zn === 'seoul' ? 0.42 : 0.8; M4.compose(V.set(x, y - 0.03, z), GQ, GS.set(s, s * (0.55 + h2 * 0.7) * lawn, s));   // 마을은 잔디처럼 짧게 grass.setMatrixAt(k, M4);
    GC.copy(GCOL[zn]).multiplyScalar(0.9 + fbm(x * 0.08, z * 0.08) * 0.25); grass.setColorAt(k, GC); k++;
  }
  grass.count = k; grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
}

// 확인 · 공유용: 주소에 ?at=savanna (또는 jungle · desert · arctic) 를 붙이면 그 구역 동물 곁에서 바로 시작
{ const at = new URLSearchParams(location.search).get('at'); const a = at && at !== 'seoul' && animals.find((x) => x.zone === at);
  if (a) { me.pos.copy(herdOf(at)); me.pos.y = height(me.pos.x, me.pos.z); me.face = Math.atan2(a.home.x - me.pos.x, a.home.z - me.pos.z); } }

// ───────── 카메라 · 조작 ─────────
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 2.5; controls.maxDistance = 520; controls.maxPolarAngle = Math.PI * 0.47;
controls.target.copy(me.pos).add(V.set(0, 1.1, 0));
// 처음엔 섬 전체를 보다가 마을로 내려와요 (덮개 화면 없이)
camera.position.set(VIL.x + 160, 320, VIL.z + 420);   // 처음엔 하늘 높이에서 한반도를 보다가 한옥 마을로
let intro = { t: 0, from: camera.position.clone(), to: VIL.clone().add(new THREE.Vector3(1.0, 2.4, 3.6)) };   // 마을 광장 안쪽에서 나를 바라보게 (집에 가리지 않게)
if (new URLSearchParams(location.search).get('at')) { if (new URLSearchParams(location.search).get('at') !== 'seoul') intro.to = me.pos.clone().add(V.set(-Math.sin(me.face) * 7, 3.2, -Math.cos(me.face) * 7)); camera.position.copy(intro.to); controls.target.copy(me.pos).add(V.set(0, 1.1, 0)); intro = null; }   // 내 등 뒤에서 무리 쪽을 바라보게

const keys = new Set();
// 키는 글자(e.key)가 아니라 자리(e.code)로 읽어요: 한글 입력 상태에서도 W · A · S · D 가 그대로 돼요
const KEYMAP = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright' };
addEventListener('keydown', (e) => { const k = KEYMAP[e.code]; if (k && !e.metaKey && !e.ctrlKey && !(e.target instanceof HTMLInputElement)) { keys.add(k); me.target = null; e.preventDefault(); hideHint(); } });
addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys.delete(k); });
addEventListener('blur', () => keys.clear());   // 다른 창으로 가면 눌린 키를 놓아요
// 누르기와 끌기를 구분: 6px 안에서 떼면 '누르기' → 그곳으로 걸어가요
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
canvas.addEventListener('pointerdown', (e) => { closePanels(); down = [e.clientX, e.clientY]; if (intro) intro.t0 = -1e9; });   // 누르면 바로 내 곁으로
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || me.riding || mode === 'photo') return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (me.inHome) { const q = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -ROOM.y), q)) { if (moveId) { moveTo(q); return; } me.target = q; showMark(q); } return; }
  const hit = ray.intersectObject(ground)[0];
  if (hit) { me.target = hit.point.clone(); showMark(hit.point); hideHint(); }
});
// 누른 곳 표시: 다른 게임처럼 바닥에 점 + 퍼지는 고리 두 개, 도착하면 사라져요
const mark = new THREE.Group(); mark.visible = false; scene.add(mark);
{ const mm = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false });
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), mm('#fff6e6', 0.95)); dot.rotation.x = -Math.PI / 2; mark.add(dot);
  for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 40), mm('#fff6e6', 0.8)); r.rotation.x = -Math.PI / 2; r.userData.ph = i * 0.5; mark.add(r); }
  mark.renderOrder = 5; }
function showMark(p) { mark.position.set(p.x, (me.inHome ? ROOM.y : height(p.x, p.z)) + 0.05, p.z); mark.visible = true; mark.userData.t = 0; }
function updMark(dt) {
  if (!mark.visible) return; if (!me.target) { mark.visible = false; return; }
  const t = (mark.userData.t += dt);
  mark.children.forEach((c, i) => { if (!i) { c.scale.setScalar(1 + Math.sin(t * 6) * 0.12); return; } const k = (t * 0.9 + c.userData.ph) % 1; c.scale.setScalar(0.5 + k * 1.3); c.material.opacity = 0.85 * (1 - k); });
}
let hintT = setTimeout(hideHint, 10000);
function hideHint() { clearTimeout(hintT); $('#hint').style.opacity = 0; }

// 🚂 겨울기차: 역을 고르면 지금 가까운 역에서 그 역까지 기찻길을 따라 달려요 (8~22초)
const nearStation = (r = 12) => STATIONS.find((s) => s.stand && Math.hypot(s.stand.x - me.pos.x, s.stand.z - me.pos.z) < r);
const closestStation = () => STATIONS.reduce((b, s) => (Math.hypot(s.pos.x - me.pos.x, s.pos.z - me.pos.z) < Math.hypot(b.pos.x - me.pos.x, b.pos.z - me.pos.z) ? s : b), STATIONS[0]);
const pick = document.createElement('div'); pick.id = 'trainPick'; pick.setAttribute('role', 'dialog'); pick.setAttribute('aria-label', '겨울기차 역 고르기'); document.body.append(pick);
function openTrainPick() {
  if (me.riding) return; closePanels(); closeDrawer(); const here = closestStation();
  pick.innerHTML = `<b>겨울기차 · 어느 역으로 갈까요?</b><small>지금 가까운 역: ${here.name}</small><div>${STATIONS.map((s) => `<button type="button" data-st="${s.id}" ${s === here ? 'disabled' : ''}><b>${s.name}</b><small>${ZONES[s.zone][0]}</small></button>`).join('')}${FERRIES.map((f, i) => `<button type="button" class="ship" data-fy="${i}"><b>${f.to.label}</b><small>${f.from.name}에서 배</small></button>`).join('')}</div><button type="button" class="x" aria-label="닫기">닫기</button>`;
  pick.classList.add('on');
}
pick.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; pick.classList.remove('on'); if (b.classList.contains('x')) return;
  if (b.dataset.st) rideTo(STATIONS.find((s) => s.id === b.dataset.st));
  else if (b.dataset.fy) { const f = FERRIES[+b.dataset.fy]; if (Math.hypot(f.a.x - me.pos.x, f.a.z - me.pos.z) < 40) rideFerry(f, 1); else rideTo(f.from, f); }
});
addEventListener('pointerdown', (e) => { if (!e.target.closest('#trainPick, #cable, #ctx')) pick.classList.remove('on'); });
function rideTo(dest, thenFerry = null) {
  if (me.riding || me.inHome) return; exitPhoto(); standUp(); const from = closestStation();
  if (from === dest) { if (thenFerry) rideFerry(thenFerry, 1); return; }
  let du = ((dest.u - from.u) % 1 + 1) % 1, dir = 1; if (du > 0.5) { du = 1 - du; dir = -1; }
  me.riding = { train: true, t: 0, dur: clamp(du * RLEN / 38, 8, 22), u0: from.u, du: du * dir, dir, dest, then: thenFerry }; bump('cable'); me.target = null; $('#cable').disabled = true;
  $('#rideT').textContent = `${dest.name}으로 가는 겨울기차`; $('#rideBar').style.width = '0'; $('#ride').classList.add('on'); closeDrawer();
  landAt(from.stand || from.pos); rideTrain.visible = true; me.g.visible = false;
}
$('#cable').onclick = openTrainPick;
// 🏘 마을로 · 🦁 초원으로 · 🏜️ 사막으로: 로딩 화면처럼 노을 사진 위에 '○○로 가는 중' + 진행선이 차오른 뒤 도착
// ☰ 메뉴 서랍: 도감 · 앨범 · 꾸미기 · 설정 · 이동. 하나를 누르면 닫혀요
// 창은 하나만: 상점 · 캐릭터 · 도감 · 앨범 · 꾸미기 · 어디로 · 설정 · 메뉴
function closePanels() { closeCloset(); closeDex(); closeAlbum(); closeManual(); ['#deco', '#settings', '#servers'].forEach((q) => $(q).classList.remove('on')); closeActs(); }
function closeDrawer() { $('#drawer').classList.remove('on'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#drawerBtn').setAttribute('aria-expanded', 'false'); }
$('#drawerBtn').onclick = (e) => { e.stopPropagation(); const on = !$('#drawer').classList.contains('on'); if (!on) return closeDrawer(); closePanels(); $('#drawer').classList.add('on'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#drawerBtn').setAttribute('aria-expanded', 'true'); };
$('#drawer').addEventListener('click', (e) => { if (e.target.closest('button') && e.target.closest('button').id !== 'setBtn') closeDrawer(); });
// 📘 매뉴얼
function closeManual() { $('#manual').classList.remove('on'); $('#manual').setAttribute('aria-hidden', 'true'); }
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
$('#credits').innerHTML = [...ROSTER, ...ROSTER1].filter(([, id]) => DEX_PHOTOS[id]).map(([, id, name]) => { const c = DEX_PHOTOS[id]; return `<p>${name} — ${esc(c.by)} · ${esc(c.license)} · <a href="${esc(c.link)}" target="_blank" rel="noopener">원본</a></p>`; }).join('');
$('#helpBtn').onclick = () => { closePanels(); $('#manual').classList.add('on'); $('#manual').setAttribute('aria-hidden', 'false'); $('#manualX').focus(); };
$('#manualX').onclick = closeManual;
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeManual(); });
addEventListener('pointerdown', (e) => { if (!e.target.closest('#drawer, #drawerBtn, #settings')) closeDrawer(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
let limitT = 0;
// 받침이 있으면 '과', 없으면 '와' (을 · 를 · 이 · 가 고를 때도 씀)
const josa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '과' : '와'; };
// 알림 · 찍은 사진은 화면 어디든 누르면 바로 꺼져요
addEventListener('pointerdown', () => $('#toast').classList.remove('on'), true);
function toastMsg(b, sm) { const t = $('#toast'); t.querySelector('img').removeAttribute('src'); t.querySelector('span').innerHTML = `<b>${b}</b><small>${sm}</small>`; t.classList.add('on'); clearTimeout(toastMsg.tt); toastMsg.tt = setTimeout(() => t.classList.remove('on'), 2400); }
let travelling = false;
// 도착하면 그곳 동물 1~3마리가 내 앞쪽에 보이게 불러와요 (이미 곁에 있으면 그만큼 덜 불러요)
function bringAnimals() {
  if (me.inHome) return; const x = me.pos.x, z = me.pos.z, y = height(x, z);
  const zone = Math.hypot(x - VIL.x, z - VIL.z) < 30 ? 'seoul' : zoneAt(x, z, y);
  const L = animals.filter((a) => a.zone === zone && !a.night && !a.spot && a.move !== 'fly' && a.move !== 'swim').sort((p, q) => p.pos.distanceTo(me.pos) - q.pos.distanceTo(me.pos));
  const dx = x - camera.position.x, dz = z - camera.position.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
  const ahead = (a) => Math.hypot(a.pos.x - x, a.pos.z - z) < 13 && (a.pos.x - x) * ux + (a.pos.z - z) * uz > 2;   // 내 앞쪽에 보이는 동물만 세요
  let need = Math.max(0, 2 + (rnd() < 0.5 ? 1 : 0) - L.filter(ahead).length); if (!need) return; const used = L.filter(ahead).map((a) => a.pos);
  for (const a of L) { if (!need) break; if (ahead(a)) continue;
    for (let i = 0; i < 24; i++) { const r = 4 + (i % 6) * 0.9, sd = ((i * 7) % 11 - 5) * 0.8, px = x + ux * r - uz * sd, pz = z + uz * r + ux * sd, py = height(px, pz);
      if (used.some((u) => Math.hypot(u.x - px, u.z - pz) < 2.4)) continue;   // 두 마리가 한자리에 겹치지 않게
      if (py < 0.7 || (!COAST.has(zone) && py < 2) || !seenFrom(new THREE.Vector3(x, y + 1.4, z), new THREE.Vector3(px, py + 0.6, pz))) continue;
      a.pos.set(px, py, pz); a.home = a.pos.clone(); a.target = null; a.wait = 6; a.v = 0; a.face = Math.atan2(x - px, z - pz); a.g.position.copy(a.pos); used.push(a.pos); need--; break; } }
}
function travelTo(label, where) {
  if (me.riding || travelling) return; travelling = true; exitPhoto(); me.target = null;
  $('#travelT').textContent = label; $('#travelBar').style.width = '0'; $('#travel').classList.add('on');
  const t0 = performance.now(), dur = 1800; let moved = false;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur); $('#travelBar').style.width = `${Math.round((1 - Math.pow(1 - k, 2)) * 100)}%`;
    if (k > 0.55 && !moved) { moved = true; const old = me.pos.clone(); me.pos.copy(where()); me.pos.y = me.inHome ? ROOM.y : height(me.pos.x, me.pos.z); V.copy(me.pos).sub(old); camera.position.add(V); controls.target.copy(me.pos).add(V.set(0, 1.1, 0)); if (me.inHome) camera.position.set(ROOM.x + 1, ROOM.y + 7.2, ROOM.z + 6.4); layGrass(me.pos.x, me.pos.z); }   // 집 안은 문 쪽 위에서 방 전체가 보이게
    if (k < 1) requestAnimationFrame(step); else { bringAnimals(); setTimeout(bringAnimals, 900);   // 카메라가 자리 잡은 뒤 한 번 더: 화면 앞쪽에 보이게
      setTimeout(() => { $('#travel').classList.remove('on'); travelling = false; }, 250); }
  };
  requestAnimationFrame(step);
}
// 무리 곁 빈자리: 같은 구역 안에서 무리를 바라볼 수 있게 8~11 m 떨어진 곳
function herdOf(zone) {
  const a = animals.find((x) => x.zone === zone); if (!a) return VIL.clone();
  for (let i = 0; i < 24; i++) { const ang = i * 0.9, r = 8 + (i % 3) * 1.5, x = a.home.x + Math.sin(ang) * r, z = a.home.z + Math.cos(ang) * r; if (zoneAt(x, z) === zone && riverNear(x, z).d > 8) return new THREE.Vector3(x, 0, z); }
  return a.home.clone();
}
// 섬에 있으면 '육지로'(배로 그 섬 뱃길의 뭍 나루까지), 뭍에서는 '서울로'(겨울기차로 서울역까지) (2026-11-28 문쌤: 제주에서 '서울로'를 누르면 순천 쪽에 내려 헷갈림)
const islandHere = () => (me.inHome ? null : FERRIES.find((f) => Math.hypot(f.to.c.x - me.pos.x, f.to.c.z - me.pos.z) < 90 || Math.hypot(f.landB.x - me.pos.x, f.landB.z - me.pos.z) < 40));
$('#home').onclick = () => { const f = islandHere(); if (f) rideFerry(f, -1); else if (curZone !== 'seoul') rideTo(STATIONS[0]); };
$('#goHome').onclick = () => enterHome();
for (const q of ['#goSav', '#goDes', '#goJun']) $(q).hidden = true;
$('#home small').textContent = '서울역으로'; $('#cable small').textContent = '겨울기차'; $('#ferry small').textContent = '배 타기';
$('#ferry').onclick = () => { const f = nearPier(); if (f) rideFerry(f.f, f.dir); else openTrainPick(); };
function updMoves(z) { const isl = islandHere(); updMoves.isl = !!isl; $('#home small').textContent = isl ? '육지로' : '서울역으로'; $('#home').setAttribute('aria-label', isl ? `배 타고 육지로 (${isl.from.name} 나루)` : '겨울기차 타고 서울역으로'); $('#home').hidden = z === 'seoul' && !isl; for (const q of ['#goSav', '#goDes', '#goJun']) $(q).hidden = true; $('#ferry').hidden = !nearPier(); }


// 🪙 이모지는 기기마다 그림이 달라서(아이폰은 물개처럼 보여요) 화면에 나올 때 우리 금화 그림으로 바꿔요. 글에는 🪙 그대로 쓰면 돼요
{ const img = document.createElement('img'); img.src = 'world/coin.svg'; img.alt = '코인'; img.className = 'ci';
  const coinize = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) if (w.currentNode.nodeValue.includes('🪙')) L.push(w.currentNode);
    for (const n of L) { const f = document.createDocumentFragment(); n.nodeValue.split('🪙').forEach((t, i) => { if (i) f.append(img.cloneNode()); if (t) f.append(t); }); n.replaceWith(f); } };
  coinize(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') { if (m.target.parentNode) coinize(m.target.parentNode); } else for (const n of m.addedNodes) { if (n.nodeType === 1) coinize(n); else if (n.nodeType === 3 && n.parentNode) coinize(n.parentNode); } } }).observe(document.body, { subtree: true, childList: true, characterData: true }); }

// ───────── ⚙ 설정 (이 기기에 기억): 걷는 속도 · 배경음악 · 배경음 ─────────
const SET = (() => { try { return { speed: 1, music: 0.5, amb: 0.7, lowq: LOWQ, ...JSON.parse(localStorage.getItem('snapzoo-island-settings') || '{}') }; } catch { return { speed: 1, music: 0.5, amb: 0.7 }; } })();
const saveSet = () => { try { localStorage.setItem('snapzoo-island-settings', JSON.stringify(SET)); } catch {} };
const snd = new IslandSound(); snd.vol.music = SET.music; snd.vol.amb = SET.amb;
const startSound = () => snd.start();
addEventListener('pointerdown', startSound); addEventListener('keydown', startSound);
function showSet() {
  $('#sLow').checked = !!SET.lowq; $('#sTime').value = SET.time || 'auto';
  $('#sSpeed').value = SET.speed; $('#sSpeedV').textContent = `${SET.speed.toFixed(1)}배`;
  $('#sMusic').value = SET.music; $('#sMusicV').textContent = SET.music ? `${Math.round(SET.music * 100)}` : '끔';
  $('#sAmb').value = SET.amb; $('#sAmbV').textContent = SET.amb ? `${Math.round(SET.amb * 100)}` : '끔';
}
$('#setBtn').onclick = (e) => { e.stopPropagation(); closeDrawer(); const was = $('#settings').classList.contains('on'); closePanels(); if (was) $('#settings').classList.add('on'); $('#settings').classList.toggle('on'); showSet(); };
addEventListener('pointerdown', (e) => { if (!e.target.closest('#settings, #setBtn')) $('#settings').classList.remove('on'); });
$('#sLow').onchange = (e) => { SET.lowq = e.target.checked; saveSet(); location.reload(); };
$('#sTime').onchange = (e) => { SET.time = e.target.value; saveSet(); frame.tod = 0; };
$('#sSpeed').oninput = (e) => { SET.speed = +e.target.value; saveSet(); showSet(); };
$('#sMusic').oninput = (e) => { SET.music = +e.target.value; snd.setVolume('music', SET.music); saveSet(); showSet(); };
$('#sAmb').oninput = (e) => { SET.amb = +e.target.value; snd.setVolume('amb', SET.amb); saveSet(); showSet(); };

// ───────── 📷 사진 찍기 (아이용 동물 왕국처럼): 뷰파인더로 바꿔 움직이는 동물을 따라 조준 · 확대 · 찰칵 → 점수 · 별 · 도감 ─────────
//  점수 = 가운데 40 + 크기 30 + 특별한 순간 30 (♥ 반가워할 때 · 나를 바라볼 때 · 돌고래가 뛰어오를 때)
// 도감 · 사진 순서: 마을 → 마을 바닷가 → 초원 → 사막 → 정글 → 산꼭대기 → 섬 → 섬 바닷가
const ZORDER = ['hanriver', 'mount', 'eastsea', 'tidal', 'plain', 'jeju'];   // 도감 장소 여섯 (2026-11-28 문쌤: 장소는 줄이고 도감은 많이)
const DEX = ROSTER.map(([zone, id, name, , , , , , night]) => [id, name, PLACE[zone], night]).sort((a, b) => ZORDER.indexOf(a[2]) - ZORDER.indexOf(b[2]));
const ZLAB = { hanriver: '서울 · 한강', mount: '강원 겨울 산', eastsea: '동해 · 울릉도', tidal: '서남해 갯벌', plain: '들판 · 늪', jeju: '제주' };
const DEX1 = ROSTER1.map(([zone, id, name, , , , , , night]) => [id, name, 's1', night]);   // 시즌 1 섬 식구 (도감의 '시즌 1' 칸)
let dex = (() => { try { return JSON.parse(localStorage.getItem('snapzoo-island-dex') || '{}'); } catch { return {}; } })();
const saveDex = () => { try { localStorage.setItem('snapzoo-island-dex', JSON.stringify(dex)); } catch {} };
const starsOf = (sc) => (sc >= 85 ? 3 : sc >= 60 ? 2 : sc > 0 ? 1 : 0);
const starHTML = (n) => `<span class="st" aria-label="별 ${n}개"><i>${'★'.repeat(n)}</i><u>${'★'.repeat(3 - n)}</u></span>`;   // 빈 별은 흐린 색으로 (글꼴이 ☆ 를 ★ 처럼 그려서)
let withFriends = false, wantShot = false, shots = 0, mode = 'walk', zoom = 1, target = null, manualAim = 0, hintT2 = 0, raiseT = 0;
const aim = { yaw: 0, pitch: 0 }, fcam = new THREE.PerspectiveCamera(50, 1, 0.1, 2600), EYE = new THREE.Vector3();
function enterPhoto() {
  if (me.riding || mode === 'photo') return; standUp();
  mode = 'photo'; me.target = null; zoom = 1; target = null; manualAim = 0; raiseT = 0.55; me.st.aim = 1;
  camera.getWorldDirection(V); aim.yaw = Math.atan2(V.x, V.z); aim.pitch = 0;
  const tg = (EYE.copy(me.pos).y += [1.5, 1.32, 1.02][MY.body], pickTarget()); if (tg) aim.yaw = Math.atan2(tg.c.x - EYE.x, tg.c.z - EYE.z);
  me.face = aim.yaw; controls.enabled = false; document.body.classList.add('photo', 'raising'); $('#finder').setAttribute('aria-hidden', 'false');
  animals.forEach((a) => a.tag.classList.remove('on')); hideHint(); snd.start(); updZoom();
}
function exitPhoto() { if (mode !== 'photo') return; mode = 'walk'; $('#toast').classList.remove('on'); me.g.visible = true; me.st.aim = 0; controls.enabled = true; document.body.classList.remove('photo', 'raising'); $('#finder').setAttribute('aria-hidden', 'true'); }
$('#shot').onclick = enterPhoto;
// 📱 게임 화면이 확대되지 않게 (사파리는 viewport 설정을 안 따라요): 두 손가락 · 두 번 톡톡 막기
['gesturestart', 'gesturechange', 'gestureend', 'dblclick'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
{ let lastTap = 0; document.addEventListener('touchend', (e) => { const t = Date.now(); if (t - lastTap < 350 && !e.target.closest('button, a, input, select, textarea, label')) e.preventDefault(); lastTap = t; }, { passive: false }); }
$('#fExit').onclick = exitPhoto;
$('#fShot').onclick = () => { wantShot = true; };
const updZoom = () => { $('#zLab').textContent = `${zoom.toFixed(1)}×`; };
const setZoom = (z) => { zoom = clamp(Math.round(z * 10) / 10, 1, camOf().zoom); updZoom(); };   // 사진기마다 최대 배율
$('#zIn').onclick = () => setZoom(zoom + 0.5); $('#zOut').onclick = () => setZoom(zoom - 0.5);
addEventListener('keydown', (e) => {
  if (e.target !== document.body || $('#album').classList.contains('on') || $('#dex').classList.contains('on')) return;
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (mode === 'photo') wantShot = true; else enterPhoto(); }
  if (mode === 'photo' && e.code === 'Escape') exitPhoto();
  if (mode === 'photo' && (e.key === '+' || e.key === '=')) setZoom(zoom + 0.5);
  if (mode === 'photo' && e.key === '-') setZoom(zoom - 0.5);
});
canvas.addEventListener('wheel', (e) => { if (mode !== 'photo') return; e.preventDefault(); setZoom(zoom - Math.sign(e.deltaY) * 0.25); }, { passive: false });
// 뷰파인더에서 끌면 직접 조준 (2.5초 동안은 자동 조준을 쉬어요)
let fdrag = null;
canvas.addEventListener('pointerdown', (e) => { if (mode === 'photo') fdrag = [e.clientX, e.clientY]; });
addEventListener('pointermove', (e) => { if (mode !== 'photo' || !fdrag) return; const k = 0.0042 / zoom; aim.yaw -= (e.clientX - fdrag[0]) * k; aim.pitch = clamp(aim.pitch - (e.clientY - fdrag[1]) * k, -0.6, 0.7); fdrag = [e.clientX, e.clientY]; manualAim = 2.5; });
addEventListener('pointerup', () => { fdrag = null; });
// 찍을 수 있는 것들: 동물 + 돌고래
// 눈에서 그 점까지 땅(언덕)이 가리는지: 1 m 씩 따라가며 땅 높이와 견줘요
function seenFrom(eye, c) {
  const d = eye.distanceTo(c), n = Math.ceil(d);
  for (let i = 1; i < n; i++) { const k = i / n, x = eye.x + (c.x - eye.x) * k, z = eye.z + (c.z - eye.z) * k, y = eye.y + (c.y - eye.y) * k; if (height(x, z) > y + 0.15) return false; if (i > 1 && n - i > 1 && occAt(x, y, z)) return false; }
  return true;
}
function subjects() {
  const out = [], eye = (EYE.lengthSq() ? EYE : me.pos);
  for (const a of animals) {
    if (!a.g.visible) continue; const h = a.tagH - 0.35, c = a.pos.clone(); c.y += h * 0.55;
    if (c.distanceTo(eye) > Math.min(45, Math.max(9, h * 30)) || !seenFrom(eye, c)) continue;   // 멀거나 언덕 너머면 안 찍혀요 (작은 동물은 가까이서만)
    const toMe = Math.atan2(me.pos.x - a.pos.x, me.pos.z - a.pos.z), look = Math.abs(Math.atan2(Math.sin(toMe - a.g.rotation.y), Math.cos(toMe - a.g.rotation.y))) < 0.55 && a.pos.distanceTo(me.pos) < 20;
    out.push({ id: a.id, name: a.name, c, h, moment: a.heart > 0 || a.call > 0 ? '♥ 반가워해요' : look ? '나를 바라봐요' : '' });
  }
  for (const d of dolphins) { if (d.g.position.y < -0.6 || d.g.position.distanceTo(eye) > 45 || !seenFrom(eye, d.g.position)) continue; out.push({ id: 'k_dolphin', name: '남방큰돌고래', c: d.g.position.clone(), h: 1.1, moment: d.g.position.y > 1 ? '뛰어올랐어요' : '' }); }   // 물 위로 보일 때만
  return out;
}
function pickTarget() {
  let best = null, bs = Infinity;
  for (const o of subjects()) {
    const d = Math.hypot(o.c.x - EYE.x, o.c.z - EYE.z); if (d > 45 || d < 0.8) continue;
    let dy = Math.atan2(o.c.x - EYE.x, o.c.z - EYE.z) - aim.yaw; dy = Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy))); if (dy > 1.8) continue;
    const sc = d * (1 + dy * 0.8); if (sc < bs) { bs = sc; best = o; }
  }
  return best;
}
function updatePhoto(dt) {
  EYE.copy(me.pos); EYE.y += [1.5, 1.32, 1.02][MY.body];   // 눈높이 = 체형마다
  if (raiseT > 0) { raiseT -= Math.max(dt, 1 / 30); me.face = aim.yaw; if (raiseT <= 0) { me.g.visible = false; document.body.classList.remove('raising'); } }
  if (manualAim > 0) manualAim -= dt;
  const tg = manualAim <= 0 ? pickTarget() : null;
  if (tg) {   // 조금 늦게 따라가서, 움직이는 동물은 살짝 벗어나요 (타이밍 놀이)
    const yaw = Math.atan2(tg.c.x - EYE.x, tg.c.z - EYE.z), pitch = Math.atan2(tg.c.y - EYE.y, Math.hypot(tg.c.x - EYE.x, tg.c.z - EYE.z));
    aim.yaw += Math.atan2(Math.sin(yaw - aim.yaw), Math.cos(yaw - aim.yaw)) * Math.min(1, dt * 3.2); aim.pitch += (pitch - aim.pitch) * Math.min(1, dt * 3.2);
  }
  fcam.position.copy(EYE); fcam.lookAt(EYE.x + Math.sin(aim.yaw) * Math.cos(aim.pitch), EYE.y + Math.sin(aim.pitch), EYE.z + Math.cos(aim.yaw) * Math.cos(aim.pitch));
  const fov = 50 / zoom; if (Math.abs(fcam.fov - fov) > 0.01) { fcam.fov += (fov - fcam.fov) * Math.min(1, dt * 10); fcam.updateProjectionMatrix(); }
  if ((hintT2 += dt) > 0.15) { hintT2 = 0; showHint(evaluate()); }
}
function evaluate() {
  const fr = $('#frame').getBoundingClientRect(); if (!fr.width) return null;
  const fcx = fr.left + fr.width / 2, fcy = fr.top + fr.height / 2, f = new THREE.Vector3(); fcam.getWorldDirection(f);
  const tanH = Math.tan(THREE.MathUtils.degToRad(fcam.fov) / 2); let best = null; const all = [];
  for (const o of subjects()) {
    const depth = V.copy(o.c).sub(fcam.position).dot(f); if (depth < 0.5) continue;
    V.copy(o.c).project(fcam); const px = (V.x + 1) / 2 * innerWidth, py = (1 - V.y) / 2 * innerHeight, dx = px - fcx, dy = py - fcy;
    if (Math.abs(dx) > fr.width / 2 || Math.abs(dy) > fr.height / 2) continue;
    const nd = Math.hypot(dx / (fr.width / 2), dy / (fr.height / 2)) / Math.SQRT2;
    const center = Math.round(SCORE.center * Math.max(0, 1 - nd / 0.7));
    const ratio = (o.h / (2 * depth * tanH) * innerHeight) / fr.height;
    const size = ratio > 1.05 ? 0 : Math.round(SCORE.size * Math.max(0, 1 - Math.abs(ratio - 0.45) / 0.33));
    const moment = o.moment ? SCORE.moment : 0, total = center + size + moment;
    all.push({ o, total }); if (!best || total > best.total) best = { o, center, size, moment, total, ratio };
  }
  if (best) best.all = all;
  return best;
}
const SCORE = { center: 40, size: 30, moment: 30 };
function showHint(ev) {
  if (!ev) { $('#fhint').textContent = '동물을 네모 안에 담아 보세요 · 끌어서 조준'; return; }
  const tip = ev.ratio < 0.22 ? '조금 더 가까이' : ev.ratio > 0.85 ? '너무 가까워요' : ev.center < 26 ? '가운데로 맞춰요' : !ev.moment ? '인사하면 반겨 줘요' : ev.o.moment;
  $('#fhint').textContent = `${ev.o.name} · ${ev.total}점 · ${tip}`;
}
let lastShot = -1e9;   // 연타 금지: 0.4초에 한 번만 찍혀요
// 📸 밤 사진 플래시: 사진 찍기 화면에서는 사진기 쪽에서 은은하게 비추고, 찰칵 할 때 크게 번쩍 (그 순간의 그림으로 사진을 만들어요)
const camFlash = new THREE.PointLight('#fff6e8', 0, 45, 1.1); scene.add(camFlash);
const nightK = () => (me.inHome ? 0 : clamp((tod.night - 0.25) / 0.6, 0, 1));
function updCamFlash(dt) { camFlash.position.copy(camera.position); const want = mode === 'photo' ? 7 * nightK() : 0; camFlash.intensity += (want - camFlash.intensity) * Math.min(1, dt * 6); }
function shoot() {
  if (mode !== 'photo' || raiseT > 0) return;
  const nowT = performance.now(); if (nowT - lastShot < 400) return; lastShot = nowT;
  const ev0 = evaluate();
  if (!ev0) { const t = $('#toast'); t.querySelector('img').removeAttribute('src'); t.querySelector('span').innerHTML = '<b>동물이 네모 안에 없어요</b><small>동물을 가운데에 담고 찰칵!</small>'; t.classList.add('on'); clearTimeout(shoot.tt); shoot.tt = setTimeout(() => t.classList.remove('on'), 1800); return; }
  me.st.snapT = 0.18;
  const ev = ev0, fr = $('#frame').getBoundingClientRect(), k = renderer.getPixelRatio();
  const shot = document.createElement('canvas'); shot.width = 1000; shot.height = 750;
  const nk = nightK(); if (nk > 0) { camFlash.position.copy(camera.position); camFlash.intensity = 18 * nk; renderer.render(scene, camera); }   // 밤엔 플래시를 터뜨린 그림으로
  { const sg = shot.getContext('2d'); sg.filter = camOf().filter || 'none'; sg.drawImage(renderer.domElement, fr.left * k, fr.top * k, fr.width * k, fr.height * k, 0, 0, 1000, 750); }   // 사진기마다 색감
  const zone = ZONES[curZone || 'seoul'][0], at = new Date(), sp = ev?.o, score = ev?.total || 0, stars = starsOf(score);
  $('#flash').classList.add('on'); requestAnimationFrame(() => setTimeout(() => $('#flash').classList.remove('on'), 60)); snd.shutter();
  shots = (shots + 1) % 1000;   // 친구들 화면에 '📷' 이 잠깐 떠요
  let badge = '', isNew = false;
  let earn = 0, note = ''; const spot = spotHere(), friends2 = [];
  // 🪙 코인 규칙 (2026-11-07): 새 도감 20 + 점수/10 · 최고 점수 넘김 5 + 점수/10 · 같거나 낮으면 10 (같은 동물 1분에 한 번) · 두 마리 이상 +20 (1분에 한 번) · 포토 스팟 +30 (스팟마다 하루 한 번)
  if (sp) {
    const old = dex[sp.id], nowT2 = Date.now(), day = new Date().toDateString(); MY.payT ||= {};
    if (!old) { badge = '새 도감 등록!'; isNew = true; dex[sp.id] = { score, stars, shots: 1, at: nowT2 }; earn = 20 + Math.round(score / 10); }
    else if (score > old.score) { badge = '최고 사진 바꿈!'; Object.assign(old, { score, stars, shots: old.shots + 1, at: nowT2 }); earn = 5 + Math.round(score / 10); }
    else { old.shots++; if (nowT2 - (MY.payT[sp.id] || 0) >= 60000) { MY.payT[sp.id] = nowT2; earn = 10; badge = `최고 사진은 ${old.score}점이에요`; } else { badge = `최고 ${old.score}점을 넘거나 1분 뒤에 코인을 받아요`; } }
    // 네모 안의 다른 동물도 도감에 올려요 (두세 마리까지)
    const seenIds = new Set([sp.id]);
    for (const x of [...(ev.all || [])].sort((a, b) => b.total - a.total)) {
      if (seenIds.has(x.o.id) || seenIds.size >= 3) continue; seenIds.add(x.o.id); friends2.push(x.o);
      const d2 = dex[x.o.id], s2 = x.total;
      if (!d2) { dex[x.o.id] = { score: s2, stars: starsOf(s2), shots: 1, at: nowT2 }; earn += 20 + Math.round(s2 / 10); isNew = true; badge = '새 도감 등록!'; }
      else { d2.shots++; if (s2 > d2.score) Object.assign(d2, { score: s2, stars: starsOf(s2), at: nowT2 }); }
    }
    if ((ev.all || []).length >= 2 && nowT2 - (MY.payT.duo || 0) >= 60000) { MY.payT.duo = nowT2; earn += 20; note = ' · 두 마리 +20'; }
    if (spot) { MY.spotDay ||= {}; if (MY.spotDay[spot.name] !== day) { MY.spotDay[spot.name] = day; earn += 30; } }
    MY.coins += earn; saveMy(); updCoins(); saveDex(); if (isNew) checkTitles();
    if (stars >= 3) bump('star3');
  }
  bump('shot');
  // 글꼴을 오래 기다리지 않아요 (사파리에서 대답이 늦어도 결과는 떠야 해요)
  Promise.race([document.fonts.load('40px OngleipUnz').catch(() => {}), new Promise((r) => setTimeout(r, 200))]).then(() => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1010; const g = c.getContext('2d');
    g.fillStyle = camOf().frame; g.fillRect(0, 0, 1080, 1010);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(120,100,70,${Math.random() * 0.05})`; g.fillRect(Math.random() * 1080, Math.random() * 1010, 2, 2); }
    g.drawImage(shot, 40, 40); g.strokeStyle = 'rgba(60,40,20,.25)'; g.lineWidth = 2; g.strokeRect(40, 40, 1000, 750);
    g.fillStyle = '#3a2e24'; g.font = '58px OngleipUnz, sans-serif'; g.fillText(sp ? sp.name : zone, 52, 870);
    if (sp) { const x0 = 52 + g.measureText(sp.name).width + 26; g.font = '46px OngleipUnz, sans-serif'; for (let i = 0; i < 3; i++) { g.fillStyle = i < stars ? '#e0a030' : '#ddd3c2'; g.fillText('★', x0 + i * 50, 866); } }
    g.fillStyle = '#7a6a5a'; g.font = '38px OngleipUnz, sans-serif'; g.fillText(sp ? `${spot ? '' + spot.name : zone} · ${score}점${sp.moment ? ' · ' + sp.moment : ''}` : '조용한 한때', 54, 930);
    g.font = '24px OngleipUnz, sans-serif'; g.fillStyle = 'rgba(90,70,50,.55)'; g.textAlign = 'right'; g.fillText('Snapzoo · snapzoo.site', 1032, 985); g.textAlign = 'left';   // 공유할 때 보이는 작은 표시
    g.textAlign = 'right'; g.font = '32px OngleipUnz, sans-serif'; g.fillText(`${at.getFullYear()}. ${at.getMonth() + 1}. ${at.getDate()}`, 1032, 930);
    // 결과(폴라로이드 · 점수 · 도감)를 먼저 보여 주고, 앨범 저장은 그 뒤에 해요. 저장이 막혀도 결과는 떠요
    const done = async (blob, src) => {
      const t = $('#toast'); t.querySelector('img').src = src;
      const msg = sp ? `<b>${[sp.name, ...friends2.map((o) => o.name)].join(' · ')} ${starHTML(stars)} ${score}점</b><small>${badge}${earn ? ` · 🪙 +${earn}` : ''}${note}${spot ? ` · ${spot.name}` : ''}</small>` : '<b>찰칵!</b><small>동물은 안 찍혔어요</small>';
      t.querySelector('span').innerHTML = msg;
      t.classList.add('on'); clearTimeout(shoot.tt); clearTimeout(toastMsg.tt); shoot.tt = setTimeout(() => { t.classList.remove('on'); if (src.startsWith('blob:')) URL.revokeObjectURL(src); }, 2200);
      if (isNew) snd.chime();
      let ok = !!blob;
      if (blob) {
        ok = await addPhoto({ blob, zone, seen: sp ? [sp.name, ...friends2.map((o) => o.name)] : [], animal: sp?.id || '', also: friends2.map((o) => o.id), score });
        if (sp && (isNew || badge === '최고 사진 바꿈!')) await addPhoto({ id: `best-${sp.id}`, blob, zone, seen: [sp.name], animal: sp.id, score });
      }
      if (!ok) t.querySelector('span').innerHTML = `${msg}<small>앨범에 저장하지 못했어요 (사파리 개인 정보 보호 탭이면 일반 탭으로 열어 주세요)</small>`;
    };
    try { c.toBlob((blob) => { if (blob) done(blob, URL.createObjectURL(blob)); else done(null, c.toDataURL('image/jpeg', 0.9)); }, 'image/jpeg', 0.9); }
    catch { done(null, c.toDataURL('image/jpeg', 0.9)); }
  });
}
// 📖 도감: 열두 식구, 종마다 가장 잘 찍은 사진 한 장
// 도감은 처음부터 내가 찍은 사진으로 보여요. [실제 사진 보기] 에 체크하면 진짜 동물 사진으로 도감을 봐요 (2026-11-07)
let dexTab = 'dex';
let dexCat = 'all';
const DCATS = [['all', '전체'], ...ZORDER.map((z) => [z, ZLAB[z]]), ['s1', '시즌 1 섬'], ['bug', '곤충']];
let dexReal = false; try { dexReal = localStorage.getItem('snapzoo-dex-real') === '1'; } catch {}
let dexThumbs = [];
// 동물마다 사진 칸: 기본은 내가 찍은 사진(아직 못 찍었으면 빈 칸), 실제 사진 보기는 모든 동물의 진짜 사진 (못 만난 동물은 흐리게)
function dexChips(cat) {
  if (cat === 'bug') { const B = MY.bugs || {}; return BUG_KINDS.map(([n]) => `<div class="dchip ${B[n] ? 'got' : ''}">${n}</div>`).join(''); }
  return (cat === 's1' ? DEX1 : DEX.filter((d) => d[2] === cat)).map(([id, name]) => {
    const ph = DEX_PHOTOS[id];
    if (dexReal) return `<button type="button" class="dpic ${dex[id] ? '' : 'dim'}" data-id="${id}" data-real="1"><span class="ph">${ph ? `<img alt="" src="world/${ph.src || 'dex/' + id + '.jpg'}" loading="lazy">` : ''}</span><b>${name}</b></button>`;
    if (!dex[id]) return `<div class="dpic none"><span class="ph"></span><b>${name}</b></div>`;
    return `<button type="button" class="dpic" data-id="${id}"><span class="ph"><img data-pid="${id}" alt=""></span><b>${name}</b></button>`;
  }).join('');
}
async function fillDexPics() {
  dexThumbs.forEach((u) => URL.revokeObjectURL(u)); dexThumbs = []; if (dexReal) return;
  const all = await listPhotos();
  document.querySelectorAll('#dexGrid img[data-pid]').forEach((im) => { const id = im.dataset.pid, p = all.find((x) => x.id === `best-${id}`) || all.find((x) => x.animal === id); if (p?.blob) { const u = URL.createObjectURL(p.blob); dexThumbs.push(u); im.src = u; } });
}
function drawDex() {
  const B = MY.bugs || {}, isDex = dexTab === 'dex', bs = BADGES.filter((b) => (MY.badges || []).includes(b.id)).length;
  const inCat = (c) => (c === 'bug' ? BUG_KINDS.map(([n]) => !!B[n]) : c === 's1' ? DEX1.map(([id]) => !!dex[id]) : DEX.filter((d) => c === 'all' || d[2] === c).map(([id]) => !!dex[id]));
  const L = dexCat === 'all' ? [...inCat('all'), ...inCat('s1'), ...inCat('bug')] : inCat(dexCat);
  $('#dexN').textContent = isDex ? `${L.filter(Boolean).length} / ${L.length}` : `${bs} / ${BADGES.length}`;
  document.querySelectorAll('#dexTabs [data-t]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === dexTab)));
  $('#dexPicBox').hidden = !isDex; $('#dexPicOn').checked = dexReal;
  $('#dexGrid').className = isDex ? 'text pics' : 'badges';
  const bcard = (b) => `<div class="bdg ${(MY.badges || []).includes(b.id) ? 'got' : ''}"><i>${ICON[BADGE_ICON[b.id]] || ICON.medal}</i><b>${b.name}</b><small>${b.cap}</small></div>`;
  $('#dexGrid').innerHTML = isDex
    ? `<div class="dcats">${DCATS.map(([k, l]) => `<button type="button" data-cat="${k}" class="${dexCat === k ? 'on' : ''}">${l}</button>`).join('')}</div>` + (dexCat === 'all' ? DCATS.slice(1).map(([k, l]) => `<h4 class="dsec">${l}</h4>${dexChips(k)}`).join('') : dexChips(dexCat))
    : `<h4 class="dsec">탐험</h4>${BADGES.filter((b) => b.ex).map(bcard).join('')}<h4 class="dsec">사진 · 활동</h4>${BADGES.filter((b) => !b.ex && !b.id.startsWith('tt-')).map(bcard).join('')}<h4 class="dsec">칭호</h4>${BADGES.filter((b) => b.id.startsWith('tt-')).map(bcard).join('')}`;
  fillDexPics();
}
$('#dexPicOn').onchange = (e) => { dexReal = e.target.checked; try { localStorage.setItem('snapzoo-dex-real', dexReal ? '1' : '0'); } catch {} drawDex(); };
async function openDex() {
  closePanels(); closeDrawer(); checkBadges(); drawDex();
  $('#dex').classList.add('on'); $('#dex').setAttribute('aria-hidden', 'false'); $('#dexX').focus({ preventScroll: true });
}
$('#dexTabs').addEventListener('click', (e) => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) { dexTab = t; drawDex(); } });
// 📷 모은 동물 사진 크게 보기: 내가 찍은 가장 좋은 사진 + 실제 동물 사진, 옆으로 넘겨요
let dvList = [], dvI = 0;
function dvShow() {
  const x = dvList[dvI]; $('#dvImg').src = x.src; $('#dvImg').alt = x.cap;
  $('#dvCap').textContent = `${x.cap} (${dvI + 1} / ${dvList.length})`;
}
function dvFlip(n) { dvI = (dvI + n + dvList.length) % dvList.length; dvShow(); }
function dvClose() { $('#dexView').classList.remove('on'); dvList.forEach((x) => { if (x.src.startsWith('blob:')) URL.revokeObjectURL(x.src); }); dvList = []; }
$('#dexGrid').addEventListener('click', (e) => { const k = e.target.closest('[data-cat]'); if (k) { dexCat = k.dataset.cat; drawDex(); return; } const c = e.target.closest('[data-id]'); if (c) openPics(c.dataset.id, !!c.dataset.real); });
async function openPics(want, real) {
  const all = await listPhotos(), out = []; let at = -1;
  if (real) { for (const [id, name] of [...DEX, ...DEX1]) { const ph = DEX_PHOTOS[id]; if (!ph) continue; if (id === want) at = out.length; out.push({ src: `world/${ph.src || 'dex/' + id + '.jpg'}`, cap: `${name} · 실제 사진 (${ph.by})` }); } }
  else for (const [id, name] of [...DEX, ...DEX1]) {
    if (!dex[id]) continue; if (id === want) at = out.length;
    let mine = all.filter((p) => (p.animal === id || (p.also || []).includes(id)) && !String(p.id).startsWith('best-')); if (!mine.length) mine = all.filter((p) => p.id === `best-${id}`);
    mine.forEach((p, n) => out.push({ src: URL.createObjectURL(p.blob), cap: `${name} · 내 사진 ${n + 1}` }));
  }
  if (!out.length) { toastMsg('아직 볼 사진이 없어요', '동물을 찍으면 여기에 모여요'); return; }
  if (want && at >= out.length) at = 0;
  dvList = out; dvI = Math.max(0, at); dvShow(); $('#dexView').classList.add('on');
}
$('#dvPrev').onclick = () => dvFlip(-1); $('#dvNext').onclick = () => dvFlip(1); $('#dvX').onclick = dvClose;
{ let x0 = null; $('#dexView').addEventListener('pointerdown', (e) => { x0 = e.clientX; }); $('#dexView').addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) dvFlip(e.clientX < x0 ? 1 : -1); x0 = null; }); }
addEventListener('keydown', (e) => { if (!$('#dexView').classList.contains('on')) return; if (e.key === 'Escape') dvClose(); if (e.key === 'ArrowLeft') dvFlip(-1); if (e.key === 'ArrowRight') dvFlip(1); });
function closeDex() { $('#dex').classList.remove('on'); $('#dex').setAttribute('aria-hidden', 'true'); }
$('#dexBtn').onclick = () => ($('#dex').classList.contains('on') ? closeDex() : (closeAlbum(), openDex()));
$('#dexX').onclick = closeDex;
// 🖼 앨범
let urls = [], viewing = null, albumList = [], viewI = 0, albKind = 'pic';   // pic = 동물 사진(셀카 포함) · screen = 스크린샷
async function openAlbum() {
  closePanels();
  const list = (await listPhotos()).filter((p) => !String(p.id).startsWith('best-') && (p.kind === 'screen') === (albKind === 'screen')); urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
  document.querySelectorAll('#albTabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === albKind));
  $('#albumN').textContent = list.length ? `${list.length}장` : '';
  $('#grid').innerHTML = list.length ? '' : albKind === 'screen' ? '<p class="empty">아직 스크린샷이 없어요. 메뉴의 스크린샷 단추로 지금 화면을 담아 보세요</p>' : '<p class="empty">아직 사진이 없어요. 사진 찍기로 동물을 담아 보세요</p>';
  albumList = list;
  list.forEach((ph, i) => { const u = URL.createObjectURL(ph.blob); urls.push(u); const b = document.createElement('button'); b.setAttribute('aria-label', `${ph.zone} 사진 크게 보기`); b.innerHTML = `<img src="${u}" alt="" style="--tilt:${((i * 37) % 7) - 3}deg">`; b.onclick = () => { viewI = i; view(ph, u); }; $('#grid').append(b); });
  $('#album').classList.add('on'); $('#album').setAttribute('aria-hidden', 'false');
}
function closeAlbum() { $('#album').classList.remove('on'); $('#album').setAttribute('aria-hidden', 'true'); }
function view(ph, u) { viewing = ph; $('#viewer img').src = u; $('#vN').textContent = `${viewI + 1} / ${albumList.length}`; const d = new Date(ph.at); $('#vSave').href = u; $('#vSave').download = `스냅주-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${d.getHours()}${d.getMinutes()}.jpg`; $('#viewer').classList.add('on'); }
$('#albTabs').addEventListener('click', (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k && k !== albKind) { albKind = k; openAlbum(); } });
// 📸 스크린샷: 글자 · 단추 없이 지금 보이는 섬 그대로. 앨범의 '스크린샷' 칸에 따로 모여요
// 📸 스크린샷 고르기: 지금 화면 · 나랑 동물 · 나랑 친구 (가까이 있을 때만)
const nearFriend = () => { let b = null, bd = 12; for (const f of friends.values()) { const g = f.st.root; if (!g.visible) continue; const d = Math.hypot(g.position.x - me.pos.x, g.position.z - me.pos.z); if (d < bd) { bd = d; b = f; } } return b; };
const nearPal = () => { let b = null, bd = 12; for (const a of animals) { if (!a.g.visible || a.move === 'swim' || a.move === 'fly') continue; const d = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z); if (d < bd) { bd = d; b = a; } } return b; };
$('#snapBtn').onclick = () => {
  closeDrawer(); const a = !me.inHome && nearPal(), f = !me.inHome && nearFriend();
  $('#snapPick').innerHTML = `<b>스크린샷</b><button type="button" data-k="screen">지금 화면</button><button type="button" data-k="pal" ${a ? '' : 'disabled'}>나랑 ${a ? a.name : '동물'}</button><button type="button" data-k="friend" ${f ? '' : 'disabled'}>나랑 ${f ? f.name : '친구'}</button><small>${a || f ? '함께 찍으면 앞에서 둘을 같이 담아요' : '동물 · 친구 곁(12 m 안)에 가면 함께 찍을 수 있어요'}</small>`;
  $('#snapPick').classList.add('on'); $('#snapPick')._a = a; $('#snapPick')._f = f;
};
addEventListener('pointerdown', (e) => { if (!e.target.closest('#snapPick, #snapBtn')) $('#snapPick').classList.remove('on'); });
// ⛶ 크게 보기 (바탕화면, 2026-11-08): 단추를 모두 숨기고 카메라가 나를 천천히 돌아요 + 오른쪽 아래 시계 (소호랩 · 큰법당 · 캠핑장과 같은 코드)
//   메뉴 '크게 보기' 또는 5분 동안 손대지 않으면 켜지고, 화면을 누르거나 아무 키나 누르면 돌아와요 (그 첫 누름은 돌아오기만, 걸어가지 않아요)
let calm = false, calmClock = 0, calmSwallow = 0, lastInput = Date.now();
const CALM_IDLE = 5 * 60e3;
function tickCalmClock() {
  const d = new Date();
  $('#cc-time').textContent = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  $('#cc-sub').textContent = `${d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })} · ${$('#zoneName').textContent} · ${friends.size + 1}명`;
}
function startCalm(full = false) {
  if (calm || mode !== 'walk' || travelling || me.riding) return;
  closePanels(); closeDrawer(); calm = true; keys.clear(); me.target = null;
  document.body.classList.add('calm'); controls.autoRotate = true; controls.autoRotateSpeed = 0.4;
  tickCalmClock(); clearInterval(calmClock); calmClock = setInterval(tickCalmClock, 1000);
  if (full) document.documentElement.requestFullscreen?.().catch(() => {});
}
function stopCalm() {
  if (!calm) return; calm = false; lastInput = Date.now();
  document.body.classList.remove('calm'); controls.autoRotate = false; clearInterval(calmClock);
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}
const wakeCalm = (e) => { lastInput = Date.now(); if (!calm) return; e.stopPropagation(); e.preventDefault(); calmSwallow = Date.now() + 800; stopCalm(); };
const eatCalm = (e) => { if (Date.now() < calmSwallow) { e.stopPropagation(); e.preventDefault(); } };
addEventListener('pointerdown', wakeCalm, { capture: true }); addEventListener('keydown', wakeCalm, { capture: true });
addEventListener('pointerup', eatCalm, { capture: true }); addEventListener('click', eatCalm, { capture: true });
addEventListener('pointermove', () => { lastInput = Date.now(); }, { passive: true }); addEventListener('wheel', () => { lastInput = Date.now(); }, { passive: true });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) stopCalm(); });
setInterval(() => {
  const busy = mode !== 'walk' || travelling || me.riding || document.hidden || document.activeElement?.matches?.('input, textarea')
    || document.querySelector('#closet.on, #dex.on, #dexView.on, #album.on, #viewer.on, #deco.on, #settings.on, #servers.on, #snapPick.on, #actMenu.on, #drawer.on, #travel.on, #manual[aria-hidden="false"]');
  if (!calm && !busy && Date.now() - lastInput > CALM_IDLE) startCalm();
}, 5000);
$('#calmBtn').onclick = () => startCalm(true);
$('#snapPick').addEventListener('click', async (e) => {
  const k = e.target.closest('button')?.dataset.k; if (!k) return; const box = $('#snapPick'); box.classList.remove('on');
  if (k === 'screen') return snapScreen();
  const other = k === 'pal' ? box._a : box._f; if (!other) return;
  const op = k === 'pal' ? other.pos : other.st.root.position, oh = k === 'pal' ? other.tagH : 1.6;
  if (k === 'pal') { other.face = Math.atan2(me.pos.x - op.x, me.pos.z - op.z); other.target = null; other.wait = 6; other.heart = 4; }
  standUp(); exitPhoto();
  const mid = me.pos.clone().add(op).multiplyScalar(0.5), dx = op.x - me.pos.x, dz = op.z - me.pos.z, dl = Math.hypot(dx, dz) || 1, nx = -dz / dl, nz = dx / dl, back = Math.max(3.2, dl * 1.1 + 2);
  const oldP = camera.position.clone(), oldT = controls.target.clone(); let cp = null;
  for (const sgn of [1, -1]) { const p = new THREE.Vector3(mid.x + nx * back * sgn, Math.max(me.pos.y, op.y) + 1.5, mid.z + nz * back * sgn); if (!occAt(p.x, p.y, p.z) && height(p.x, p.z) < p.y - 0.5) { cp = p; break; } }
  cp ||= new THREE.Vector3(mid.x + nx * back, Math.max(me.pos.y, op.y) + 1.5, mid.z + nz * back);
  controls.enabled = false; camera.position.copy(cp); controls.target.set(mid.x, Math.max(me.pos.y, op.y) + Math.min(0.9, oh * 0.5), mid.z); camera.lookAt(controls.target);
  me.face = Math.atan2(cp.x - me.pos.x, cp.z - me.pos.z); me.st.waveT = 2.4;
  await new Promise((r) => setTimeout(r, 700));
  snapScreen(k === 'pal' ? `나랑 ${other.name}` : `나랑 ${other.name}`);
  setTimeout(() => { camera.position.copy(oldP); controls.target.copy(oldT); controls.enabled = true; }, 500);
});
function snapScreen(label = '') {
  renderer.render(scene, camera);
  const src = renderer.domElement, k = Math.min(1, 1600 / src.width), c = document.createElement('canvas'); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  $('#flash').classList.add('on'); setTimeout(() => $('#flash').classList.remove('on'), 80); snd.shutter(); bump('screen');
  c.toBlob(async (blob) => {
    if (!blob) return; const url = URL.createObjectURL(blob), t = $('#toast'); t.querySelector('img').src = url; t.querySelector('span').innerHTML = `<b>${label ? label + '!' : '스크린샷!'}</b><small>앨범 › 스크린샷에 넣었어요</small>`; t.classList.add('on');
    clearTimeout(shoot.tt); clearTimeout(toastMsg.tt); shoot.tt = setTimeout(() => { t.classList.remove('on'); URL.revokeObjectURL(url); }, 2200);
    if (!(await addPhoto({ blob, kind: 'screen', zone: ZONES[me.inHome ? 'home' : curZone || 'seoul'][0], seen: label ? [label] : [], animal: '', score: 0 }))) t.querySelector('span').innerHTML = '<b>스크린샷</b><small>앨범에 저장하지 못했어요</small>';
  }, 'image/jpeg', 0.9);
};
// 💬 문의하기: moontr.site/help.js (AI 가 먼저 답하고 관리자도 답해요). 닉네임을 같이 보내요
window.moontrHelpName = () => myName;
$('#helpChatBtn').onclick = () => { closeDrawer(); window.moontrHelp?.open(); };
$('#albumBtn').onclick = () => ($('#album').classList.contains('on') ? closeAlbum() : (closeDex(), openAlbum()));
$('#albumX').onclick = closeAlbum;
$('#vX').onclick = () => $('#viewer').classList.remove('on');
function flip(d) { if (!albumList.length) return; viewI = (viewI + d + albumList.length) % albumList.length; view(albumList[viewI], urls[viewI]); $('#vN').textContent = `${viewI + 1} / ${albumList.length}`; }
$('#vPrev').onclick = () => flip(-1); $('#vNext').onclick = () => flip(1);
addEventListener('keydown', (e) => { if (!$('#viewer').classList.contains('on')) return; if (e.code === 'ArrowLeft') { flip(-1); e.stopImmediatePropagation(); } if (e.code === 'ArrowRight') { flip(1); e.stopImmediatePropagation(); } }, true);
let swipeX = null; $('#viewer').addEventListener('pointerdown', (e) => { swipeX = e.clientX; }); $('#viewer').addEventListener('pointerup', (e) => { if (swipeX !== null && Math.abs(e.clientX - swipeX) > 50) flip(e.clientX < swipeX ? 1 : -1); swipeX = null; });
$('#vHang').onclick = () => { if (!viewing) return; const H = MY.home ||= { wall: 'cream', items: [], pics: [] }; if (H.pics.includes(viewing.id)) { toastMsg('이미 벽에 걸려 있어요', '집 안 액자 단추에서 내릴 수 있어요'); return; } if (H.pics.length >= PICS.length) { toastMsg('벽이 꽉 찼어요', '집 안 꾸미기에서 내린 뒤 걸어 주세요'); return; } H.pics.push(viewing.id); saveMy(); toastMsg('집 벽에 걸었어요', '우리 집에 들어가면 보여요'); };
$('#vDel').onclick = async () => { if (!viewing) return; await removePhoto(viewing.id); $('#viewer').classList.remove('on'); openAlbum(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('#viewer').classList.contains('on')) $('#viewer').classList.remove('on'); else { closeAlbum(); closeDex(); $('#settings').classList.remove('on'); } } });




// ───────── 👤 꾸미기 · 🛍 상점: 성별 · 옷 · 모자 · 액세서리 · 머리색. 안 가진 건 사진으로 모은 코인으로 사요 ─────────
const PRICE = { look: 800, hat: [0, 1000, 800, 1500, 2000, 0, 900, 3000, 2200, 1400, 1400, 1000, 1600, 1500, 1500, 1800, 2000, 1000] };   // 🪙 1초에 1개씩 모여요 (하루 최대 3600)
const SW = ['#6f7d4c', '#4f6a8a', '#a8604a', '#d8b062', '#7a5a8a', '#3f6a5a', '#c8907a', '#5a5a62'];
const LOOK_NAMES = ['풀빛 옷', '바다빛 옷', '벽돌빛 옷', '모래빛 옷', '포도빛 옷', '숲빛 옷', '살구빛 옷', '잿빛 옷'];
const lookName = (i) => LOOKS[i].name || LOOK_NAMES[i], lookPrice = (i) => LOOKS[i].price || PRICE.look, lookColor = (i) => SW[i] || LOOKS[i].shirt;
// 머무는 코인을 다 모아도 사진 · 먹이 코인은 계속 모여요 ('오늘 다 모았어요' 글은 쓰지 않아요)
function updCoins() { $('#coins').textContent = `🪙 ${MY.coins}`; $('#ccoins').textContent = `🪙 ${MY.coins} · 오늘 ${Math.floor((MY.today?.sec || 0) / 60)}분 / 60분`; }
function remakeMe() {
  const ns = makeWalker(MY.look, myWear()); ns.root.position.copy(me.g.position); ns.root.rotation.y = me.g.rotation.y; ns.root.visible = me.g.visible;
  scene.remove(me.g); scene.add(ns.root); me.g = ns.root; me.st = ns;
}
let pendingBuy = null;
// 소호랩처럼 묶음별 카드: 그림 · 이름 · 설명 · 가격. 캐릭터 창은 가진 것만, 상점은 전부
function card(attr, thumb, name, sub, own, on, price, ask) {
  return `<button type="button" ${attr} class="scard ${own ? 'owned' : 'lock'} ${on ? 'on' : ''} ${ask ? 'ask' : ''}"><span class="th">${thumb}</span><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}<em>${ask ? '한 번 더 누르면 사요' : on ? '쓰는 중' : own ? '가지고 있어요' : '🪙 ' + price}</em></button>`;
}
function drawCloset() {
  updCoins();
  const g = (v, t) => `<button type="button" data-g="${v}" class="${MY.g === v ? 'on' : ''}">${t}</button>`;
  $('#cGender').innerHTML = g('f', '여자') + g('m', '남자');
  $('#cBody').innerHTML = BODIES.map((b, i) => `<button type="button" data-body="${i}" class="${MY.body === i ? 'on' : ''}">${i + 1} · ${b.name}</button>`).join('');
  $('#cLooks').innerHTML = LOOKS.map((L, i) => card(`data-look="${i}"`, lookIcon(L, MY.g !== 'm'), lookName(i), '', MY.own.looks.includes(i), MY.look === i, lookPrice(i), pendingBuy === 'look' + i)).join('');
  $('#cHats').innerHTML = HATS.map((n, i) => card(`data-hat="${i}"`, ICON['hat' + i], n, '', MY.own.hats.includes(i), MY.hat === i, PRICE.hat[i], pendingBuy === 'hat' + i)).join('');
  $('#cAcc').innerHTML = ACCS.map((a, i) => card(`data-acc="${i}"`, ICON['acc' + i], a.name, '', MY.own.accs.includes(i), MY.acc === i, a.price, pendingBuy === 'acc' + i)).join('');
  $('#cHair').innerHTML = HAIRS.map((h, i) => card(`data-hair="${i}"`, hairIcon(h.c), h.name, '', MY.own.hairs.includes(i), MY.hair === i, h.price, pendingBuy === 'hair' + i)).join('');
  $('#cCams').innerHTML = CAMERAS.map((c) => card(`data-cam="${c.id}"`, ICON['cam_' + c.id], c.name, c.desc, MY.own.cams.includes(c.id), MY.cam === c.id, c.price, pendingBuy === 'cam' + c.id)).join('');
  MY.own.furn ||= []; MY.own.walls ||= ['cream']; const hm = MY.home ||= { wall: 'cream', items: [], pics: [] };
  $('#cFurn').innerHTML = FURN.map(([id, , n, pr]) => card(`data-furn="${id}"`, ICON[id], n, '사면 우리 집에 놓여요', MY.own.furn.includes(id), false, pr, pendingBuy === 'f' + id)).join('');
  $('#cWalls').innerHTML = WALLS.map(([id, n, c, pr]) => card(`data-wall="${id}"`, `<i class="swatch sq" style="background:${c}"></i>`, n, '', MY.own.walls.includes(id), hm.wall === id, pr, pendingBuy === 'w' + id)).join('');
}
function closetTap(kind, i) {
  const own = MY.own[{ look: 'looks', cam: 'cams', hat: 'hats', hair: 'hairs', acc: 'accs' }[kind]], price = kind === 'look' ? lookPrice(i) : kind === 'cam' ? CAMERAS.find((c) => c.id === i).price : kind === 'hair' ? HAIRS[i].price : kind === 'acc' ? ACCS[i].price : PRICE.hat[i], key = kind + i;
  if (!own.includes(i)) {
    if (MY.coins < price) { $('#cMsg').textContent = `코인이 ${price - MY.coins}개 모자라요. 섬에 머무는 1초마다 1개씩 모여요 (하루 최대 3600)`; return; }
    if (pendingBuy !== key) { pendingBuy = key; $('#cMsg').textContent = `🪙 ${price}코인으로 살까요? 한 번 더 누르면 사요`; drawCloset(); return; }
    MY.coins -= price; own.push(i); pendingBuy = null; bump('buy'); $('#cMsg').textContent = '샀어요! 바로 입어 볼게요'; snd.chime();
  } else { pendingBuy = null; $('#cMsg').textContent = ''; }
  if (kind === 'look') MY.look = i; else if (kind === 'cam') { MY.cam = i; setZoom(zoom); } else if (kind === 'hair') MY.hair = i; else if (kind === 'acc') MY.acc = i; else MY.hat = i;
  saveMy(); remakeMe(); drawCloset();
}
function homeBuy(key, price, have, give, msg = '샀어요!') {
  if (have) { give(); return; }
  if (MY.coins < price) { $('#cMsg').textContent = `코인이 ${price - MY.coins}개 모자라요`; return; }
  if (pendingBuy !== key) { pendingBuy = key; $('#cMsg').textContent = `🪙 ${price}코인으로 살까요? 한 번 더 누르면 사요`; drawCloset(); return; }
  MY.coins -= price; pendingBuy = null; give(); bump('buy'); $('#cMsg').textContent = msg; snd.chime();
}
$('#closet').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { pendingBuy = null; $('#cMsg').textContent = ''; drawCloset(); document.querySelectorAll('#cTabs button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('#closet .sec').forEach((x) => x.classList.toggle('cur', x.dataset.sec === b.dataset.tab)); $('#closet .cbody').scrollTop = 0; return; }
  if (b.dataset.furn) { const f = FURN.find((x) => x[0] === b.dataset.furn); homeBuy('f' + f[0], f[3], MY.own.furn.includes(f[0]), () => { if (!MY.own.furn.includes(f[0])) { MY.own.furn.push(f[0]); placeFurn(f[0]); } saveMy(); if (me.inHome) drawHomeItems(); }, '샀어요! 우리 집에 놓았어요. 집 안 꾸미기 단추로 자리를 옮겨요'); drawCloset(); return; }
  if (b.dataset.wall) { const w = WALLS.find((x) => x[0] === b.dataset.wall); homeBuy('w' + w[0], w[3], MY.own.walls.includes(w[0]), () => { if (!MY.own.walls.includes(w[0])) MY.own.walls.push(w[0]); MY.home.wall = w[0]; saveMy(); if (me.inHome) drawHomeItems(); }, '샀어요! 벽지를 바꿨어요'); drawCloset(); return; }
  if (b.dataset.g) { MY.g = b.dataset.g; saveMy(); remakeMe(); drawCloset(); }
  else if (b.dataset.body) { MY.body = +b.dataset.body; saveMy(); remakeMe(); drawCloset(); }
  else if (b.dataset.look) closetTap('look', +b.dataset.look);
  else if (b.dataset.hat) closetTap('hat', +b.dataset.hat);
  else if (b.dataset.hair) closetTap('hair', +b.dataset.hair);
  else if (b.dataset.acc) closetTap('acc', +b.dataset.acc);
  else if (b.dataset.cam) closetTap('cam', b.dataset.cam);
});
// 👤 캐릭터 = 닉네임 · 성별 · 체형 · 가진 것 입기, 🛍 상점 = 사기 (같은 창을 두 모양으로)
let closetKind = 'char';
function drawNick() {
  const [a, b] = myName.split(' '), opt = (L, v) => L.map((x) => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  $('#nA').innerHTML = opt(NAME_A, a); $('#nB').innerHTML = opt(NAME_B, b);
}
function changeNick(n) { setMyName(n); drawNick(); showPeople(); $('#cMsg').textContent = `이제 '${n}'(으)로 보여요`; }
$('#nA').onchange = $('#nB').onchange = () => changeNick(`${$('#nA').value} ${$('#nB').value}`);
$('#cToShop').onclick = () => openCloset('shop');
$('#nRand').onclick = () => changeNick(`${NAME_A[Math.floor(Math.random() * NAME_A.length)]} ${NAME_B[Math.floor(Math.random() * NAME_B.length)]}`);
function openCloset(kind = 'char') { closePanels(); closeDrawer(); closetKind = kind; const c = $('#closet'); c.classList.toggle('char', kind === 'char'); c.classList.toggle('shop', kind === 'shop'); $('#cTitle').innerHTML = kind === 'char' ? '캐릭터' : '상점'; c.setAttribute('aria-label', kind === 'char' ? '캐릭터' : '상점'); drawNick();
  closeAlbum(); closeDex(); pendingBuy = null; $('#cMsg').textContent = ''; drawCloset(); $('#closet').classList.add('on'); $('#closet').setAttribute('aria-hidden', 'false'); $('#closetX').focus({ preventScroll: true }); }
function closeCloset() { $('#closet').classList.remove('on'); $('#closet').setAttribute('aria-hidden', 'true'); }
const toggleCloset = (k) => ($('#closet').classList.contains('on') && closetKind === k ? closeCloset() : openCloset(k));
$('#charBtn').onclick = () => toggleCloset('char');
$('#shopBtn').onclick = () => toggleCloset('shop');
$('#closetX').onclick = closeCloset;
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCloset(); closeActs(); } });
updCoins();


// 🪙 섬에 머문 1초 = 코인 1개. 하루 최대 1시간(3600개)까지. 화면을 보고 있고, 이 기기에서 '맨 앞 탭' 하나일 때만 세요 (탭 여러 개로 더 모을 수 없게)
const TAB_ID = Math.random().toString(36).slice(2);
function coinLeader() {
  try { const now = Date.now(), L = JSON.parse(localStorage.getItem('snapzoo-island-coinlock') || 'null');
    if (!L || L.id === TAB_ID || now - L.t > 3000) { localStorage.setItem('snapzoo-island-coinlock', JSON.stringify({ id: TAB_ID, t: now })); return true; } return false; } catch { return true; }
}
setInterval(() => {
  if (document.hidden || !coinLeader()) return; const day = new Date().toDateString();
  try { const saved = JSON.parse(localStorage.getItem(LOOK_KEY) || '{}'); if (saved.coins !== undefined && saved.coins < MY.coins - 45) MY.coins = saved.coins; } catch {}   // 다른 탭에서 쓴 코인을 따라가요
  if (MY.today.day !== day) MY.today = { day, sec: 0 };
  if (MY.today.sec >= 3600) return;
  MY.today.sec++; MY.coins++; updCoins(); if (MY.today.sec % 30 === 0) saveMy();   /* 코인은 이 브라우저에서만 세고, 30초에 한 번 이 기기에 저장해요 (서버로 보내지 않아요) */
}, 1000);
addEventListener('pagehide', saveMy);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveMy(); });


// ───────── 🔥 모닥불 · 🪑 통나무 의자 (마을 · 산꼭대기): 앉아서 쉬어요 ─────────
const SEATS = [], FIRES = [];
// 🔥 모닥불: 둥근 돌 테 · 재 · 원뿔로 세운 장작(자른 면은 밝게) · 겹겹 불꽃 · 숯불 · 날아오르는 불티, 둘레에 통나무 벤치 넷
const emberTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,160,60,.75)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const flameGeo = (r, h) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.001, r * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.75) * (1 - t * 0.35)), t * h)); } return new THREE.LatheGeometry(pts, 18); };
function campfire(c) {
  const g = new THREE.Group(), y0 = height(c.x, c.z); g.position.set(c.x, y0, c.z); scene.add(g);
  const sr = (i) => (Math.sin(i * 12.9898 + c.x * 0.1) * 43758.5453) % 1, rr = (i) => Math.abs(sr(i));
  // 바닥: 흙 자리 · 재
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), toon('#7a6248')); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.012; g.add(pad);
  const ash = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), toon('#3a3430')); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.02; g.add(ash);
  // 돌 테: 크기 · 빛깔이 조금씩 다른 둥근 돌 열두 개
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + rr(i) * 0.2, sz = 0.16 + rr(i + 3) * 0.07, st = new THREE.Mesh(new THREE.IcosahedronGeometry(sz, 1), toon(['#6e6a64', '#5e5a54', '#7a756c', '#545049'][i % 4])); st.position.set(Math.sin(a) * 0.66, sz * 0.45, Math.cos(a) * 0.72); st.scale.set(1.15, 0.62, 0.95); st.rotation.set(rr(i + 5) * 2, a, rr(i + 7)); st.castShadow = true; g.add(st); }
  // 장작: 가운데로 기대어 원뿔처럼 (껍질은 진하게, 끝 자른 면은 밝게)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, w = new THREE.Group(); g.add(w); w.rotation.y = a;
    const L = 0.78, log = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.05, L, 9), toon(i % 2 ? '#5a3c26' : '#6a4a30')); log.position.set(0, L * 0.36, 0.26); log.rotation.x = -0.68; w.add(log);
    const cut = new THREE.Mesh(new THREE.CircleGeometry(0.049, 10), toon('#d8b07a')); cut.position.set(0, 0.04, 0.5); cut.rotation.x = -0.68 + Math.PI / 2; w.add(cut);
    const char = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff7a2a', fog: false })); char.position.set(0, 0.5, -0.02); char.scale.set(0.7, 0.5, 0.7); w.add(char); }
  // 숯불: 바닥에서 은은하게
  const embers = []; for (let i = 0; i < 9; i++) { const a = rr(i + 11) * 6.28, r = 0.12 + rr(i + 13) * 0.3, e = new THREE.Mesh(new THREE.SphereGeometry(0.035 + rr(i) * 0.02, 6, 5), new THREE.MeshBasicMaterial({ color: '#ff8a3a', fog: false })); e.position.set(Math.sin(a) * r, 0.04, Math.cos(a) * r); g.add(e); embers.push(e); }
  // 불꽃: 바깥 빨강 → 주황 → 안쪽 노랑, 물방울 모양 셋 + 작은 혀 둘
  const flames = [];
  [[0.3, 1.25, '#ff5a1f', 0.8], [0.22, 1.0, '#ff9a2a', 0.88], [0.13, 0.7, '#ffe680', 0.95]].forEach(([r, h, col, op], n) => { const f = new THREE.Mesh(flameGeo(r, h), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, fog: false })); f.position.y = 0.12; f.renderOrder = 2 + n; g.add(f); flames.push(f); });
  for (const s2 of [-1, 1]) { const f = new THREE.Mesh(flameGeo(0.1, 0.5), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.85, depthWrite: false, fog: false })); f.position.set(s2 * 0.13, 0.1, s2 * 0.05); f.rotation.z = -s2 * 0.25; g.add(f); flames.push(f); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: emberTex, color: '#ffb060', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(2.2); halo.position.y = 0.5; g.add(halo);
  // 불티: 위로 날아올라 사라져요
  const sparks = []; for (let i = 0; i < 12; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emberTex, color: '#ffc070', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.setScalar(0.07); g.add(sp); sparks.push({ sp, t: rr(i + 21) * 2, sp0: 0.5 + rr(i + 23) * 0.6, a: rr(i + 25) * 6.28 }); }
  const light = new THREE.PointLight('#ff9a4a', 6, 14, 1.6); light.position.y = 1.4; g.add(light);
  FIRES.push({ g, flames, light, embers, sparks, halo });
  SOLIDS.push({ x: c.x, z: c.z, rad: 0.95 });   // 불 속으로 걸어 들어가지 않게
  // 🪵 통나무 벤치 넷: 껍질 통나무 위에 평평하게 깎은 앉는 판, 양쪽 그루터기 받침
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4, x = c.x + Math.sin(a) * 1.95, z = c.z + Math.cos(a) * 1.95, y = height(x, z);
    const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = a; scene.add(b);   /* 통나무는 불을 둘러 가로로 놓여요 (걸터앉아 불을 바라보게) */
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 1.25, 14), toon('#7a5234')); trunk.rotation.z = Math.PI / 2; trunk.position.y = 0.2; b.add(trunk);
    for (const e of [-1, 1]) { const ring = new THREE.Mesh(new THREE.CircleGeometry(0.185, 14), toon('#d8b07a')); ring.position.set(e * 0.626, 0.2, 0); ring.rotation.y = e * Math.PI / 2; b.add(ring);
      const core = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.085, 14), toon('#b08850')); core.position.set(e * 0.628, 0.2, 0); core.rotation.y = e * Math.PI / 2; b.add(core);
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 10), toon('#5a3c26')); stump.position.set(e * 0.42, 0.04, 0); b.add(stump); }
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.05, 0.3, 2, 0.02), toon('#c8945a')); top.position.y = 0.36; b.add(top);
    b.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    SEATS.push({ pos: new THREE.Vector3(x, y, z), face: Math.atan2(c.x - x, c.z - z), fire: c }); }
}

// ───────── 📍 포토 스팟: 경치 좋은 곳 여덟. 둥근 빛 안에서 찍으면 보너스. 곳마다 그 구역 동물 네 종이 곁에 살아요 ─────────
const SPOTS = [];
// 기둥 곁에 동물이 없으면 찍을 수가 없어서, 그 구역의 낮 동물 네 종을 둘레 5~8.5 m 에 살게 해요 (멀리 가지 않아요)
function settleAt(sp, zone) {
  const eye = sp.pos.clone(); eye.y += 1.4; const kinds = new Set(), L = animals.filter((a) => a.zone === zone && !a.night && !a.spot && a.move !== 'fly' && a.move !== 'swim').sort((p, q) => p.pos.distanceTo(sp.pos) - q.pos.distanceTo(sp.pos));
  let n = 0;
  for (const a of L) { if (n >= 4) break; if (kinds.has(a.id)) continue;
    for (let i = 0; i < 60; i++) { const ang = n * 1.57 + i * 0.5, r = 5 + (i % 6) * 1.3 + (i >= 30 ? 4 : 0), x = sp.pos.x + Math.sin(ang) * r, z = sp.pos.z + Math.cos(ang) * r, y = height(x, z);
      if (!okFor(a, x, z) || Math.abs(y - sp.pos.y) > 3 || !seenFrom(eye, new THREE.Vector3(x, y + 0.6, z))) continue;
      a.pos.set(x, y, z); a.home = a.pos.clone(); a.leash = 7; a.spot = sp.name; a.target = null; a.wait = 2 + rnd() * 4; a.g.position.copy(a.pos); kinds.add(a.id); n++; break; } }
  sp.lives = n;
}
function addSpot(name, p, zone) {
  if (!p) return; const y = height(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, Math.max(y, 0.05) + 0.06, p.z); scene.add(g);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 48), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.55, depthWrite: false, fog: false })); ring.rotation.x = -Math.PI / 2; g.add(ring);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(18,14,12,.6)'; x.beginPath(); x.roundRect(8, 16, 496, 96, 40); x.fill(); x.fillStyle = '#fff3d6'; x.font = '54px OngleipUnz, sans-serif'; x.textAlign = 'center'; x.fillText('' + name, 256, 84);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); sign.scale.set(4, 1, 1); sign.position.y = 3.4; g.add(sign);
  // 멀리서도 보이는 금빛 기둥
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.5, 46, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = 23; g.add(beam);
  SPOTS.push({ name, pos: new THREE.Vector3(p.x, y, p.z), g, ring, sign, beam, tex: c }); settleAt(SPOTS.at(-1), zone);
}
document.fonts.load('40px OngleipUnz').catch(() => {}).then(() => {
  addSpot('한옥 마을 마당', YARD.seoul.spot, 'seoul');
  addSpot('철원 두루미 들판', (POOLS.get('cheorwon') || [])[0], 'cheorwon');
  addSpot('설악 눈꽃 능선', (POOLS.get('gangwon') || [])[0], 'gangwon');
  addSpot('강릉 겨울 바다', (POOLS.get('eastshore') || [])[0], 'east');
  addSpot('우포늪 아침', (POOLS.get('wetland') || [])[0], 'wetland');
  addSpot('순천만 갈대밭', (POOLS.get('southshore') || [])[0], 'south');
  addSpot('서천 갯벌 노을', (POOLS.get('westshore') || [])[0], 'west');
  addSpot('한라산 오름', YARD.jeju?.spot, 'jeju');
});
const spotHere = () => SPOTS.find((sp) => Math.hypot(sp.pos.x - me.pos.x, sp.pos.z - me.pos.z) < 3.2);

// ───────── 🌦 날씨: 맑음 · 비 · 안개 · 비 갠 뒤 무지개 (3~5분마다 바뀌어요). 북극은 비 대신 눈 ─────────
const wx = { kind: 'clear', until: 120, sunK: 1, fogK: 1, rain: 0, bow: 0 };
const rainG = new THREE.BufferGeometry(), RN = 1400, rainP = new Float32Array(RN * 6);
for (let i = 0; i < RN; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = (Math.random() - 0.5) * 60; rainP.set([x, y, z, x + 0.05, y - 0.7, z], i * 6); }
rainG.setAttribute('position', new THREE.BufferAttribute(rainP, 3));
const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: '#c8d8e8', transparent: true, opacity: 0, depthWrite: false })); rain.frustumCulled = false; scene.add(rain);
const bow = new THREE.Group(); scene.add(bow); bow.visible = false;
['#ff5a5a', '#ff9a3a', '#ffe24a', '#5ad25a', '#4a9aff', '#5a5ad8', '#a05ad8'].forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(420 - i * 9, 4.5, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false })); bow.add(t); });
const WX_LABEL = { clear: '', rain: ' · 눈', fog: ' · 안개', rainbow: '' };   // 겨울 땅: 비 대신 눈
function updWeather(T, dt, z0) {
  if (T > wx.until) { const r = Math.random(); wx.kind = wx.kind === 'rain' ? 'clear' : r < 0.5 ? 'clear' : r < 0.82 ? 'rain' : 'fog'; wx.until = T + (wx.kind === 'rainbow' ? 70 : 180 + Math.random() * 120); }
  const k = Math.min(1, dt * 0.4), wantRain = 0;
  wx.rain += (wantRain - wx.rain) * k; wx.sunK += ((wx.kind === 'rain' ? 0.62 : wx.kind === 'fog' ? 0.7 : 1) - wx.sunK) * k; wx.fogK += ((wx.kind === 'fog' ? 0.28 : wx.kind === 'rain' ? 0.55 : 1) - wx.fogK) * k;
  wx.bow += ((wx.kind === 'rainbow' && tod.night < 0.3 ? 1 : 0) - wx.bow) * k * 0.5;
  rain.visible = wx.rain > 0.02; rain.material.opacity = wx.rain * 0.55;
  if (rain.visible) { rain.position.set(camera.position.x, camera.position.y - 12, camera.position.z); for (let i = 0; i < RN; i++) { const o = i * 6; rainP[o + 1] -= dt * 22; rainP[o + 4] -= dt * 22; if (rainP[o + 4] < 0) { rainP[o + 1] += 30; rainP[o + 4] += 30; } } rainG.attributes.position.needsUpdate = true; }
  bow.visible = wx.bow > 0.02; if (bow.visible) { bow.position.copy(camera.position).addScaledVector(V.set(-sunDir.x, 0, -sunDir.z).normalize(), 900); bow.position.y = camera.position.y - 60; bow.lookAt(camera.position.x, bow.position.y, camera.position.z); bow.children.forEach((m) => (m.material.opacity = wx.bow * 0.32)); }
  snd.rain = wx.rain;
}

// ───────── 🥕 먹이 주기 · 🪑 앉기: 가까이 가면 한가운데 위에 단추가 떠요 ─────────
let sitting = null, ctxKind = '', ctxA = null;
function nearAnimal() { let best = null, bd = 8; for (const a of animals) { if (!a.g.visible || a.move === 'swim' || a.move === 'fly') continue; const d = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z); if (d < bd) { bd = d; best = a; } } return best; }
function nearSeat() { return SEATS.find((s) => Math.hypot(s.pos.x - me.pos.x, s.pos.z - me.pos.z) < 2.4); }
function updCtx() {
  if (!!islandHere() !== updMoves.isl) updMoves(curZone);   // 섬에 내리거나 떠나면 '육지로 · 서울로' 바꿔요
  if (mode === 'photo' || me.riding) { $('#ctx').hidden = true; return; }
  let kind = '', label = '';
  const st = !me.inHome && nearStation(9), hs = me.inHome && Object.keys(HS).find((k) => Math.hypot(ROOM.x + HS[k].x - me.pos.x, ROOM.z + HS[k].z - me.pos.z) < 1.7);
  if (sitting) { kind = 'stand'; label = '일어나기'; }
  else if (me.inHome && me.pos.z > ROOM.z + 2.3 && Math.abs(me.pos.x - ROOM.x) < 1.6) { kind = 'out'; label = '밖으로 나가기'; }
  else if (hs) { kind = hs; label = HS[hs].label; }
  else if (me.inHome) { kind = ''; }
  else if (Math.hypot(HOME.door.x - me.pos.x, HOME.door.z - me.pos.z) < 3) { kind = 'in'; label = '우리 집 들어가기'; }
  else if (nearPier()) { const np = nearPier(); kind = 'ferry'; label = np.dir > 0 ? `배 타고 ${np.f.to.label}` : `배 타고 ${np.f.from.name} 나루로`; }
  else if (st) { kind = 'cable'; label = `겨울기차 타기 · ${st.name}`; }
  else if (nearSeat()) { kind = 'sit'; label = '모닥불 곁에 앉기'; }
  else if (nearIce() && !iceRun) { kind = 'ice'; label = '얼음낚시 하기'; }
  else { ctxA = null; }   // 동물 곁 '먹이 주기' 단추는 뺐어요
  ctxKind = kind; $('#ctx').hidden = !kind; if ($('#ctx').textContent !== label) $('#ctx').textContent = label;
}
function sitDown(seat) { bump('sit'); sitting = seat; me.target = null; me.pos.copy(seat.pos); me.face = seat.face; me.st.sit = 1; me.st.seat = 0.37; toastMsg('모닥불 곁에 앉았어요', '움직이면 일어나요 · 타닥타닥 불소리를 들어 보세요'); snd.fire = 1; }
function standUp() { if (!sitting) return; sitting = null; me.st.sit = 0; me.lie = false; snd.fire = 0; }
// 동물 돌보기: pet = true 쓰다듬기, false 먹이 주기 (안 정하면 먹은 뒤엔 쓰다듬기)
function careAnimal(a, pet = a.fedT > 0) {
  bump(pet ? 'pet' : 'feed');
  a.face = Math.atan2(me.pos.x - a.pos.x, me.pos.z - a.pos.z); a.target = null; a.v = 0; a.visit = true; a.wait = 6; a.heart = 6; a.fedT = 30;
  // 8 m 안이면 동물이 곁으로 다가와요 (도망가지 않게)
  { const dx = a.pos.x - me.pos.x, dz = a.pos.z - me.pos.z, d = Math.hypot(dx, dz), stay = 1.6 + a.tagH * 0.6; if (a.speed && d > stay + 0.4) { a.target = me.pos.clone().add(V.set((dx / d) * stay, 0, (dz / d) * stay)); a.call = 8; a.wait = 0; } }
    me.face = Math.atan2(a.pos.x - me.pos.x, a.pos.z - me.pos.z); me.st.waveT = 1.0;
    if (!pet && !(a.coinT > 0)) { MY.coins += 2; a.coinT = 120; saveMy(); updCoins(); }
    toastMsg(pet ? `${a.name}${josa(a.name) === '과' ? '이' : '가'} 좋아해요` : `${a.name}${josa(a.name) === '과' ? '이' : '가'} 맛있게 먹어요`, '6초 동안 곁에 머물러요 · 지금 찍으면 ♥ 특별한 순간!'); snd.chime();
}
{ const c = document.createElement('canvas'); c.width = 320; c.height = 112; const tex = new THREE.CanvasTexture(c), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(2.6, 0.9, 1); sp.position.set(VIL.x + 12.2, height(VIL.x + 12.2, VIL.z) + 3, VIL.z); scene.add(sp);
  document.fonts.load('40px OngleipUnz').catch(() => {}).then(() => { const x = c.getContext('2d'); x.fillStyle = 'rgba(90,70,50,.92)'; x.beginPath(); x.roundRect(6, 8, 308, 96, 26); x.fill(); x.fillStyle = '#fff6e6'; x.font = '54px OngleipUnz, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('우리 집', 160, 58); tex.needsUpdate = true; }); }
// 🏕 시작하는 곳: 마을 · 초원 · 사막 · 밀림 · 산꼭대기 · 섬 모두 똑같은 모양 (둥근 마당 · 가운데 모닥불 · 통나무 의자 넷 · 등불 여섯 · 이름판)
//  도착하면 모닥불 앞(arrive)에 서요
const GATHER = [];
function plaza(c, label) {
  const PR = 6.5;
  const y = height(c.x, c.z), g = new THREE.Group(); g.position.set(c.x, y, c.z); scene.add(g);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR + 0.5, 0.5, 48), toon('#b8ac96')); disc.position.y = 0; disc.receiveShadow = true; g.add(disc);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.sin(a) * (PR - 0.9), z = Math.cos(a) * (PR - 0.9); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), toon('#5a4a3a')); post.position.set(x, 1.2, z); g.add(post); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe0a0' })); lamp.position.set(x, 2.35, z); g.add(lamp); }
  campfire(new THREE.Vector3(c.x, 0, c.z));
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const tex = new THREE.CanvasTexture(cv), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(4.4, 1, 1); sp.position.set(0, 4.2, 0); g.add(sp);
  document.fonts.load('40px OngleipUnz').catch(() => {}).then(() => { const x = cv.getContext('2d'); x.fillStyle = 'rgba(90,70,50,.92)'; x.beginPath(); x.roundRect(6, 8, 500, 96, 28); x.fill(); x.fillStyle = '#fff6e6'; x.font = '54px OngleipUnz, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 256, 58); tex.needsUpdate = true; });
  const y0 = { name: label, fire: new THREE.Vector3(c.x, 0, c.z), pos: new THREE.Vector3(c.x - 3, 0, c.z + 3), spot: new THREE.Vector3(c.x + PR * 0.62, 0, c.z - PR * 0.3) }; GATHER.push(y0); return y0;
}
// 도착 지점 마당: 나무 · 강을 피해 평평한 빈자리를 찾아요
function findYard(zone, base) {
  for (let r = 4; r < 90; r += 4) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + r, x = base.x + Math.sin(a) * r, z = base.z + Math.cos(a) * r, y = height(x, z);
    if (y < 2.8 || zoneAt(x, z, y) !== zone || riverNear(x, z).d < 14) continue; let ok = true;
    for (let k = 0; k < 8 && ok; k++) { const b = k / 8 * Math.PI * 2, px = x + Math.sin(b) * 7, pz = z + Math.cos(b) * 7, py = height(px, pz); if (Math.abs(py - y) > 1.2 || occAt(px, py + 1, pz) || occAt(x, y + 1, z) || zoneAt(px, pz, py) !== zone) ok = false; }
    if (ok) return new THREE.Vector3(x, 0, z); }
  return base.clone();
}
const YARD = {};
YARD.village = YARD.seoul = plaza(VIL.clone().add(V.set(6.5, 0, -5)), '한옥 마을 마당');
// 역마다 한옥 역사 · 마당 (내리면 모닥불 앞). 서울역은 한옥 마을 마당으로 이어져요
for (const s of STATIONS) {
  stationHouse(s);
  if (s.id === 'seoul') { s.yard = YARD.seoul; continue; }
  s.yard = plaza(s.yc, `${s.name} 마당`); YARD[s.id] = s.yard;
}
// 🚢 섬 가는 배: 목포 → 제주, 강화 → 백령도, 강릉 → 울릉도 (뭍 나루 a ↔ 섬 나루 b)
for (const f of FERRIES) { const { ux, uz } = f;
  for (const [p, w, t] of [[f.landA, f.a, `${f.to.label} 가는 배`], [f.landB, f.b, `${f.from.name} 가는 배`]]) {
    const dl = Math.hypot(w.x - p.x, w.z - p.z) || 1, dx = (w.x - p.x) / dl, dz = (w.z - p.z) / dl;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const tex = new THREE.CanvasTexture(cv), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(4.6, 1, 1); sp.position.set(p.x, p.y + 3.2, p.z); scene.add(sp);
    document.fonts.load('40px OngleipUnz').catch(() => {}).then(() => { const x = cv.getContext('2d'); x.fillStyle = 'rgba(63,115,160,.95)'; x.beginPath(); x.roundRect(6, 8, 500, 96, 28); x.fill(); x.fillStyle = '#fff6e6'; x.font = '54px OngleipUnz, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, 58); tex.needsUpdate = true; });
    const dock = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.3, 9, 2, 0.08), toon('#9a7048')); dock.position.set(p.x + dx * 4, Math.max(0.5, p.y), p.z + dz * 4); dock.rotation.y = Math.atan2(dx, dz); dock.castShadow = true; scene.add(dock);
  }
  YARD[f.to.key] = f.to.yard = plaza(f.to.yc, `${f.to.label} 마당`);
}
// 마을 광장: 우물 반대쪽(마을 바깥 쪽)에서 모닥불을 보고 서요. 카메라가 우물 · 모닥불에 가리지 않게
{ const f = YARD.seoul.fire, ux = f.x - VIL.x, uz = f.z - VIL.z, ul = Math.hypot(ux, uz) || 1; YARD.village.out = { x: ux / ul, z: uz / ul }; YARD.village.pos = new THREE.Vector3(f.x + ux / ul * 4.2, 0, f.z + uz / ul * 4.2); }
landAt(YARD.village.pos);   // 처음 들어올 때도 마을 광장 모닥불 앞에서 시작해요
if (Math.hypot(me.pos.x - YARD.village.pos.x, me.pos.z - YARD.village.pos.z) < 1) me.face = Math.atan2(-YARD.village.out.x, -YARD.village.out.z);
// 첫 화면 카메라: 예전엔 마을 한가운데(우물 지붕 안)에서 나를 봐서 뿌옇게 가렸어요. 이제 모닥불 건너편 비스듬히 위에서 나와 모닥불을 함께 봐요
if (intro && !new URLSearchParams(location.search).get('at')) { const o = YARD.village.out; intro.to = new THREE.Vector3(me.pos.x + o.x * 5.5 - o.z * 1.2, me.pos.y + 3.4, me.pos.z + o.z * 5.5 + o.x * 1.2); }   // 내 뒤 비스듬히 위에서 나 · 모닥불 · 마을을 함께 봐요
// 케이블카 · 배에서 내리면 그곳 시작 마당의 모닥불 앞으로 (카메라도 같이 옮겨요)
function landAt(p) { setTimeout(() => updMoves(curZone), 0); const old = me.pos.clone(); me.pos.set(p.x, height(p.x, p.z), p.z); V.copy(me.pos).sub(old); camera.position.add(V); controls.target.add(V); me.target = null; me.face = Math.atan2(3, -3); }   // 모닥불 쪽을 봐요
const nearPier = () => { for (const f of FERRIES) { if (Math.hypot(f.landA.x - me.pos.x, f.landA.z - me.pos.z) < 8) return { f, dir: 1 }; if (Math.hypot(f.landB.x - me.pos.x, f.landB.z - me.pos.z) < 8) return { f, dir: -1 }; } return null; };
function rideFerry(f, dir) {
  if (me.riding || me.inHome || !f) return; exitPhoto(); standUp();
  me.riding = { ferry: f, t: 0, dur: f.dur, dir }; bump('ferry'); me.target = null; $('#ferry').disabled = true;
  $('#rideT').textContent = dir > 0 ? `${f.to.label}으로 가는 배` : `${f.from.name} 나루로 가는 배`; $('#rideBar').style.width = '0'; $('#ride').classList.add('on'); closeDrawer();
}
// 🏠 우리 집: 마을 동쪽 집의 문. 안은 하늘 높이 따로 만든 방이에요 (벽은 안쪽 면만 그려서 밖에서 들여다보여요)
let doorM = null;   // 카메라가 문 바깥에 있으면 방이 가리지 않게 문을 숨겨요
const ROOM = new THREE.Vector3(0, 320, 0), room = new THREE.Group(), homeItems = new THREE.Group(), wallMat = new THREE.MeshStandardMaterial({ color: '#f6e8d2', side: THREE.BackSide, roughness: 0.9 });
const HOME = { door: new THREE.Vector3(VIL.x + 11.4, 0, VIL.z) }; HOME.door.y = height(HOME.door.x, HOME.door.z);
// 🏠 집 꾸미기: 가구 · 벽지는 상점에서 사고, 🎨 꾸미기에서 놓아요. 사진은 벽에 여섯 장까지 (이 기기에 저장)
const FURN = [['plant', '🪴', '화분', 300], ['lamp', '💡', '스탠드', 400], ['teddy', '🧸', '곰 인형', 500], ['round', '⭕', '동그란 깔개', 500], ['desk', '🖥', '책상', 700], ['fish', '🐠', '어항', 900], ['piano', '🎹', '피아노', 1500], ['fire', '🔥', '벽난로', 1800]];
const WALLS = [['cream', '크림', '#f6e8d2', 0], ['mint', '민트', '#cfe8dc', 300], ['sky', '하늘', '#cfe2f2', 300], ['pink', '분홍', '#f6d8dc', 300], ['wood', '나무', '#c8a47a', 600], ['night', '밤하늘', '#3f4e72', 800]];
// 가구를 사면 저절로 놓이는 자리 (x, z, 돌림). 집 안 꾸미기에서 옮길 수 있어요
const FSPOT = { plant: [-4.3, -0.4, 0], lamp: [-1.7, -3.5, 0], teddy: [1.5, -3.4, 0], round: [-2.4, 1.2, 0], desk: [1.9, 3.5, Math.PI], fish: [3.6, 3.55, Math.PI], piano: [-1.9, 3.5, Math.PI], fire: [-3.6, 3.6, Math.PI] };
const placeFurn = (id) => { const H = MY.home ||= { wall: 'cream', items: [], pics: [] }, [x, z, r] = FSPOT[id] || [0, 1, 0]; H.items = H.items.filter((i) => i.id !== id); H.items.push({ id, x, z, r }); };
const PICS = [[-4.1, 2.35], [-3, 2.35], [-1.9, 2.35], [1.8, 2.35], [2.9, 2.35], [4, 2.35]];
const HS = {
  bed: { x: -3.2, z: -1.9, face: 0, label: '침대에서 쉬기' }, sofa: { x: 3.2, z: -2.9, face: 0, label: '소파에 앉기' },
  book: { x: 0, z: -2.6, face: Math.PI, label: '책 읽기' }, tea: { x: 3.2, z: 0.6, face: Math.PI, label: '차 마시기' },
};
{ room.position.copy(ROOM); room.visible = false; scene.add(room); room.add(homeItems);
  const wall = wallMat, floor = new THREE.MeshStandardMaterial({ color: '#b98a5a', side: THREE.BackSide, roughness: 0.8 }), ceil = new THREE.MeshStandardMaterial({ color: '#fff6e6', side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(10, 3.4, 8), [wall, wall, ceil, floor, wall, wall]); shell.position.y = 1.7; room.add(shell);
  const B = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.05, h / 3)), toon(c)); m.position.set(x, y, z); room.add(m); return m; };
  B(2.1, 0.4, 3, '#8a5e3a', -3.7, 0.22, -2.3); B(1.95, 0.22, 2.85, '#fff6e6', -3.7, 0.5, -2.3); B(1.95, 0.1, 1.8, '#e88a7a', -3.7, 0.64, -1.8); B(1.3, 0.18, 0.6, '#ffffff', -3.7, 0.7, -3.3);   // 침대
  B(2.6, 0.5, 1, '#5a8a7a', 3.2, 0.3, -3.3); B(2.6, 0.9, 0.3, '#4f7a6a', 3.2, 0.75, -3.75); for (const k of [-1, 1]) B(0.3, 0.7, 1, '#4f7a6a', 3.2 + k * 1.3, 0.4, -3.3);   // 소파
  B(1.5, 0.1, 1, '#a8784a', 3.2, 0.72, -0.3); for (const [a, b] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) B(0.08, 0.7, 0.08, '#8a5e3a', 3.2 + a, 0.35, -0.3 + b); B(0.14, 0.1, 0.14, '#ffffff', 3.2, 0.82, -0.3);   // 탁자 · 찻잔
  B(0.6, 0.45, 0.6, '#a8784a', 3.2, 0.25, 0.75);   // 의자
  B(2.6, 2.4, 0.4, '#8a5e3a', 0, 1.2, -3.78); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) B(0.2, 0.5, 0.26, ['#c8553d', '#4f7aa8', '#d9a33a', '#6b8f4a', '#7a5a8a'][(i + r * 2) % 5], -1.0 + i * 0.25, 0.55 + r * 0.72, -3.55);   // 책장
  B(3.6, 0.03, 2.6, '#d8b062', 0, 0.03, 0.6);   // 깔개
  doorM = B(1.3, 2.2, 0.1, '#7a4e32', 0, 1.1, 3.96); const mat = B(1.8, 0.03, 1, '#6b8f4a', 0, 0.03, 3.3);   // 문 · 나가는 매트
  for (const x of [-3, 3]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), new THREE.MeshBasicMaterial({ color: '#a8d8f0' })); w.position.set(x, 1.9, 3.97); w.rotation.y = Math.PI; room.add(w); }
  B(0.06, 0.06, 3.2, '#7a5a40', -4.7, 2.3, 1.6);   // 옷걸이 봉
  for (const y of [1.2, 2]) B(0.34, 0.06, 3.6, '#8a5e3a', 4.8, y, 1.5);   // 진열 선반
  const lamp = new THREE.PointLight('#ffe6c0', 26, 18, 1.4); lamp.position.set(0, 3, 0); room.add(lamp); room.add(new THREE.AmbientLight('#fff2e0', 0.7)); }
const iconSprite = (name) => { const c = document.createElement('canvas'); c.width = c.height = 128; const tex = new THREE.CanvasTexture(c), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); sp.scale.setScalar(0.55);
  const im = new Image(); im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, 128, 128); tex.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ICON[name].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" ')); return sp; };
// 상점에서 산 것을 방에 놓아요: 옷은 옷걸이 봉에, 모자 · 사진기는 진열 선반에
// 🪑 가구: 겉모양을 자세히 (2026-11-07). 어항 물고기 · 벽난로 불꽃 · 스탠드 불빛은 FURN_ANIM 에서 움직여요
const FURN_ANIM = [];
function makeFurn(id) {
  const g = new THREE.Group(), B = (w, h, d, c, x, y, z, r = Math.min(0.05, h / 3, w / 3, d / 3)) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), toon(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; },
    Bl = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), toon(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; },
    Cy = (rt, rb, h, c, x, y, z, seg = 20, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat || toon(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; },
    glow = (c) => new THREE.MeshBasicMaterial({ color: c });
  if (id === 'plant') {   // 테라코타 화분 · 흙 · 몬스테라 잎 여럿
    Cy(0.24, 0.18, 0.42, '#c8704a', 0, 0.21, 0); Cy(0.27, 0.27, 0.07, '#b0603e', 0, 0.42, 0); Cy(0.22, 0.22, 0.02, '#4a3424', 0, 0.44, 0);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, h = 0.75 + (i % 3) * 0.22, st = Cy(0.012, 0.016, h * 0.7, '#3a6a32', Math.sin(a) * 0.08, 0.44 + h * 0.35, Math.cos(a) * 0.08, 6); st.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
      const lf = Bl(0.17, i % 2 ? '#4f9a48' : '#3f8a3e', Math.sin(a) * 0.3, 0.44 + h * 0.72, Math.cos(a) * 0.3, 1, 0.22, 1.35); lf.rotation.set(Math.cos(a) * 0.6, a, -Math.sin(a) * 0.6); }
  }
  else if (id === 'lamp') {   // 둥근 받침 · 가는 기둥 · 천 갓 · 켜진 전구
    Cy(0.2, 0.22, 0.04, '#3a3430', 0, 0.02, 0); Cy(0.02, 0.02, 1.35, '#b89a5a', 0, 0.7, 0, 10); Cy(0.05, 0.05, 0.05, '#b89a5a', 0, 0.75, 0, 10);
    const shade = Cy(0.12, 0.28, 0.32, '#f6ead0', 0, 1.48, 0, 24, new THREE.MeshStandardMaterial({ color: '#f6ead0', emissive: '#ffd890', emissiveIntensity: 0.55, side: THREE.DoubleSide, roughness: 0.9 })); shade.geometry = new THREE.CylinderGeometry(0.12, 0.28, 0.32, 24, 1, true);
    Bl(0.07, '#fff2c0', 0, 1.42, 0).material = glow('#fff2c0');
    const L = new THREE.PointLight('#ffd890', 3, 5, 1.6); L.position.set(0, 1.4, 0); g.add(L);
  }
  else if (id === 'teddy') {   // 곰 인형: 몸 · 배 · 팔다리 · 머리 · 귀 · 주둥이 · 눈 · 코 · 리본
    const C = '#b8804e', D = '#e8c8a0';
    Bl(0.24, C, 0, 0.27, 0, 1, 1.05, 0.9); Bl(0.15, D, 0, 0.26, 0.15, 1, 1.1, 0.5);
    for (const s of [-1, 1]) { Bl(0.09, C, s * 0.17, 0.08, 0.12, 1, 0.8, 1.3); Bl(0.05, D, s * 0.17, 0.08, 0.23, 1, 1, 0.4); Bl(0.08, C, s * 0.25, 0.33, 0.05, 1, 1.4, 1); }
    Bl(0.2, C, 0, 0.62, 0.02); for (const s of [-1, 1]) { Bl(0.075, C, s * 0.15, 0.78, 0); Bl(0.04, D, s * 0.15, 0.78, 0.04, 1, 1, 0.5); Bl(0.022, '#2a1e18', s * 0.07, 0.66, 0.18); }
    Bl(0.08, D, 0, 0.57, 0.17, 1, 0.8, 0.8); Bl(0.03, '#2a1e18', 0, 0.6, 0.24); for (const s of [-1, 1]) Bl(0.05, '#d8505a', s * 0.06, 0.45, 0.17, 1.3, 0.7, 0.6);
  }
  else if (id === 'round') {   // 동그란 깔개: 겹 무늬 · 술 장식
    const ring = (r, c, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 48), toon(c)); m.position.y = y; g.add(m); };
    ring(1.2, '#c87a8a', 0.012); ring(0.95, '#f2d2b8', 0.016); ring(0.7, '#c87a8a', 0.02); ring(0.4, '#f6e6c8', 0.024);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; B(0.03, 0.01, 0.12, '#f2d2b8', Math.sin(a) * 1.26, 0.01, Math.cos(a) * 1.26).rotation.y = a; }
  }
  else if (id === 'desk') {   // 책상: 상판 · 서랍 · 다리 · 노트북 · 머그 · 책
    B(1.5, 0.06, 0.7, '#b8844e', 0, 0.76, 0); B(0.5, 0.18, 0.62, '#a8784a', 0.46, 0.64, 0); B(0.4, 0.04, 0.02, '#e8c890', 0.46, 0.64, 0.32);
    for (const [a, b] of [[-0.68, -0.3], [0.68, -0.3], [-0.68, 0.3], [0.68, 0.3]]) B(0.06, 0.73, 0.06, '#8a5e3a', a, 0.37, b);
    const base = B(0.5, 0.025, 0.34, '#c8ccd4', -0.1, 0.805, 0.05), scr = B(0.5, 0.32, 0.02, '#c8ccd4', -0.1, 0.97, -0.12); scr.rotation.x = -0.2;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.27), glow('#6aa8e8')); sc.position.set(-0.1, 0.97, -0.105); sc.rotation.x = -0.2; g.add(sc);
    Cy(0.045, 0.04, 0.1, '#e8765a', 0.5, 0.84, 0.15, 14); Cy(0.038, 0.038, 0.005, '#5a3424', 0.5, 0.888, 0.15, 14);
    B(0.24, 0.04, 0.17, '#4f7aa8', 0.5, 0.81, -0.15); B(0.22, 0.035, 0.16, '#d9a33a', 0.5, 0.85, -0.15);
  }
  else if (id === 'fish') {   // 어항: 나무 받침장 · 유리 · 물 · 모래 · 돌 · 수초 · 거품 · 헤엄치는 물고기
    B(1.02, 0.5, 0.56, '#6a4a30', 0, 0.25, 0); B(0.46, 0.38, 0.02, '#7e5a3a', -0.24, 0.26, 0.285); B(0.46, 0.38, 0.02, '#7e5a3a', 0.24, 0.26, 0.285); for (const s of [-1, 1]) Bl(0.02, '#e8c890', s * 0.04, 0.3, 0.3);
    B(0.98, 0.04, 0.54, '#3a3430', 0, 0.52, 0); B(0.98, 0.04, 0.54, '#3a3430', 0, 1.13, 0);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.58, 0.5), new THREE.MeshStandardMaterial({ color: '#cfeaf6', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false })); glass.position.y = 0.83; g.add(glass);
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 0.46), new THREE.MeshStandardMaterial({ color: '#5ab0d8', transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false })); water.position.y = 0.79; g.add(water);
    B(0.9, 0.05, 0.46, '#e8d4a8', 0, 0.57, 0, 0.01); for (const [x, z, r, c] of [[-0.3, 0.08, 0.06, '#8a8478'], [-0.22, -0.1, 0.045, '#a8a296'], [0.32, -0.05, 0.07, '#7e786e']]) Bl(r, c, x, 0.6, z, 1.2, 0.7, 1);
    const weeds = []; for (const [x, z, h, c] of [[-0.36, -0.12, 0.34, '#3f9a4a'], [-0.3, -0.15, 0.26, '#5ab05a'], [0.25, -0.14, 0.38, '#3f9a4a'], [0.33, -0.1, 0.28, '#6ac06a'], [0.05, -0.17, 0.22, '#5ab05a']]) { const w = Cy(0.012, 0.03, h, c, x, 0.6 + h / 2, z, 6); weeds.push(w); }
    const fish = [], swim = new THREE.Group(); g.add(swim);
    [['#f2a23a', 0.07], ['#e85a8a', 0.06], ['#f2e24a', 0.055], ['#3ac8e8', 0.05], ['#ff7a3a', 0.065]].forEach(([c, s], n) => { const f = new THREE.Group(); swim.add(f);
      const bd = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), toon(c)); bd.scale.set(1.5, 1, 0.55); f.add(bd);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(s * 0.7, s * 0.9, 4), toon(c)); tail.rotation.z = Math.PI / 2; tail.position.x = -s * 1.75; tail.scale.z = 0.3; f.add(tail);
      for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(s * 0.16, 6, 5), glow('#1a1a1a')); e.position.set(s * 0.95, s * 0.25, k * s * 0.42); f.add(e); }
      fish.push({ f, tail, r: 0.18 + n * 0.035, y: 0.68 + (n % 3) * 0.1, sp: 0.5 + n * 0.12, ph: n * 1.3 }); });
    const bubbles = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012 + (i % 3) * 0.005, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })); b.position.set(0.3, 0.6, 0.05); g.add(b); bubbles.push({ b, t: i / 6 }); }
    const L = new THREE.PointLight('#8ad8ff', 0.8, 2.5, 1.6); L.position.set(0, 1.05, 0); g.add(L);
    FURN_ANIM.push({ g, tick: (T, dt) => {
      fish.forEach((o) => { const a = T * o.sp + o.ph, x = Math.cos(a) * o.r * 1.6, z = Math.sin(a) * o.r * 0.55; o.f.position.set(Math.max(-0.36, Math.min(0.36, x)), o.y + Math.sin(T * 1.7 + o.ph) * 0.03, Math.max(-0.15, Math.min(0.15, z))); o.f.rotation.y = -a - Math.PI / 2 + Math.PI; o.tail.rotation.y = Math.sin(T * 12 + o.ph) * 0.5; });
      weeds.forEach((w, i) => { w.rotation.z = Math.sin(T * 1.4 + i) * 0.12; });
      bubbles.forEach((o) => { o.t = (o.t + dt * 0.35) % 1; o.b.position.set(0.3 + Math.sin(o.t * 9) * 0.015, 0.6 + o.t * 0.44, 0.05); o.b.material.opacity = 0.7 * (1 - o.t); });
    } });
  }
  else if (id === 'piano') {   // 업라이트 피아노: 몸통 · 뚜껑 · 흰건반 · 검은건반 · 페달 · 의자 · 악보
    B(1.6, 1.1, 0.5, '#2a2628', 0, 0.6, -0.05); B(1.66, 0.06, 0.56, '#3a3438', 0, 1.18, -0.05); B(1.5, 0.1, 0.32, '#2a2628', 0, 0.74, 0.32);
    for (let i = 0; i < 26; i++) B(0.052, 0.025, 0.24, '#fbf8f0', -0.65 + i * 0.054, 0.8, 0.35, 0.005);
    for (let i = 0; i < 25; i++) if (![2, 6, 9, 13, 16, 20, 23].includes(i % 28)) B(0.03, 0.03, 0.14, '#141214', -0.625 + i * 0.054, 0.825, 0.3, 0.005);
    for (const x of [-0.08, 0, 0.08]) B(0.04, 0.015, 0.08, '#d8b858', x, 0.06, 0.24);
    const sh = B(0.5, 0.36, 0.02, '#fbf8f0', 0, 1.05, 0.2); sh.rotation.x = -0.25; for (let r = 0; r < 4; r++) B(0.4, 0.006, 0.004, '#3a3438', 0, 1.13 - r * 0.06, 0.215 - r * 0.015);
    B(0.8, 0.08, 0.36, '#3a3438', 0, 0.48, 0.85); for (const [a, b] of [[-0.35, 0.72], [0.35, 0.72], [-0.35, 0.98], [0.35, 0.98]]) B(0.05, 0.44, 0.05, '#2a2628', a, 0.22, b);
  }
  else if (id === 'fire') {   // 벽난로: 벽돌 · 선반 · 아치 · 장작 · 일렁이는 불
    B(1.7, 1.35, 0.5, '#b0604a', 0, 0.68, 0); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) B(0.24, 0.1, 0.02, ['#c8704a', '#a8584a', '#b86a50'][(r + c) % 3], -0.66 + c * 0.27 + (r % 2) * 0.13, 0.12 + r * 0.22, 0.255, 0.01);
    B(1.9, 0.08, 0.62, '#6a4a30', 0, 1.39, 0.03); B(0.95, 0.72, 0.12, '#1e1816', 0, 0.42, 0.22);
    for (const s of [-1, 1]) { const lg = Cy(0.05, 0.05, 0.6, '#6a4a30', 0, 0.16, 0.24, 8); lg.rotation.set(0, s * 0.4, Math.PI / 2); }
    const fl = []; [[0.16, 0.42, '#ff6a2a'], [0.11, 0.32, '#ffb03a'], [0.06, 0.2, '#ffe68a']].forEach(([r, h, c], n) => { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })); f.position.set(0, 0.2 + h / 2, 0.24); f.renderOrder = 3 + n; g.add(f); fl.push(f); });
    for (const s of [-1, 1]) { Cy(0.04, 0.04, 0.16, '#f2ece0', s * 0.6, 1.51, 0.05, 10); Bl(0.025, '#ffd860', s * 0.6, 1.62, 0.05).material = glow('#ffd860'); }
    const L = new THREE.PointLight('#ff9a4a', 3, 5, 1.6); L.position.set(0, 0.5, 0.5); g.add(L);
    FURN_ANIM.push({ g, tick: (T) => { fl.forEach((f, i) => { f.scale.set(1, 0.85 + Math.sin(T * (9 + i * 3) + i) * 0.15, 1); }); L.intensity = 2.6 + Math.sin(T * 13) * 0.4; } });
  }
  return g;
}
const texLoader = new THREE.TextureLoader();
let homeTk = 0;
async function drawHomeItems() {
  const tk = ++homeTk; homeItems.clear(); FURN_ANIM.length = 0; const H = MY.home ||= { wall: 'cream', items: [], pics: [] };
  wallMat.color.set((WALLS.find((w) => w[0] === H.wall) || WALLS[0])[2]);
  for (const it of H.items) { const g = makeFurn(it.id); g.position.set(it.x, 0, it.z); g.rotation.y = it.r || 0; homeItems.add(g); }
  for (const [i, id] of H.pics.entries()) {
    const ph = await getPhoto(id), slot = PICS[i]; if (tk !== homeTk) return; if (!ph?.blob || !slot) continue;
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1, 0.94, 0.04), toon('#7a5a40')); fr.position.set(slot[0], slot[1], -3.96); homeItems.add(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.84), new THREE.MeshBasicMaterial({ map: texLoader.load(URL.createObjectURL(ph.blob)) })); pic.position.set(slot[0], slot[1], -3.93); homeItems.add(pic);
  }
  MY.own.looks.slice(-8).forEach((i, n) => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.85, 0.42, 2, 0.04), toon(lookColor(i))); m.position.set(-4.7, 1.82, 0.2 + n * 0.4); homeItems.add(m); });
  MY.own.hats.filter((i) => HATS[i] && i !== 5).slice(-6).forEach((i, n) => { const sp = iconSprite('hat' + i); sp.position.set(4.75, 2.3, 0.1 + n * 0.6); homeItems.add(sp); });
  MY.own.cams.forEach((id, n) => { const sp = iconSprite('cam_' + id); sp.position.set(4.75, 1.5, 0.1 + n * 0.6); homeItems.add(sp); });
}
// 침대 · 소파 · 책장 · 찻상까지 걸어가서 해요 (순간이동하지 않아요). 가는 길에 움직이면 그만둬요
let homeGo = null;
function homeDo(k) {
  const p = HS[k]; standUp(); const t = new THREE.Vector3(ROOM.x + p.x, ROOM.y, ROOM.z + p.z);
  if (Math.hypot(t.x - me.pos.x, t.z - me.pos.z) > 0.7) { homeGo = k; me.target = t; showMark(t); return; }
  homeArrive(k);
}
function homeTick() { if (!homeGo) return; const p = HS[homeGo]; if (Math.hypot(ROOM.x + p.x - me.pos.x, ROOM.z + p.z - me.pos.z) < 0.7) { const k = homeGo; homeGo = null; me.target = null; homeArrive(k); } else if (!me.target || !me.inHome) homeGo = null; }
// 가구 · 벽에 가리지 않는 쪽에서 봐요 (나를 기준으로 x, 높이, z)
const HS_CAM = { bed: [1.6, 2.1, 3.4], sofa: [0.6, 2.0, 3.2], book: [1.9, 1.8, -0.5], tea: [-0.9, 1.6, -1.8] };   // 책 · 차는 얼굴과 손이 보이게 앞쪽 비스듬히
// ☕ 찻잔 · 📖 책: 손에 들어요
const steamTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const teaCup = new THREE.Group(), handBook = new THREE.Group();
{ const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.07, 16, 1, true), toon('#fbf6ea', { side: THREE.DoubleSide })); cup.position.y = -0.06; teaCup.add(cup);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 14), toon('#fbf6ea')); bot.rotation.x = -Math.PI / 2; bot.position.y = -0.094; teaCup.add(bot);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.041, 16), toon('#a8642a')); tea.rotation.x = -Math.PI / 2; tea.position.y = -0.035; teaCup.add(tea);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.004, 6, 18), toon('#c8553d')); band.rotation.x = Math.PI / 2; band.position.y = -0.04; teaCup.add(band);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12, Math.PI * 1.3), toon('#fbf6ea')); hd.position.set(0.05, -0.06, 0); hd.rotation.z = -Math.PI * 0.65; teaCup.add(hd);
  teaCup.userData.steam = []; for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false })); sp.scale.setScalar(0.05); teaCup.add(sp); teaCup.userData.steam.push(sp); }
  for (const s of [-1, 1]) { const pg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.012), toon('#fbf8f0')); pg.position.set(s * 0.065, 0, 0); pg.rotation.y = -s * 0.25; handBook.add(pg); }
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.008), toon('#4f7aa8')); cv.position.z = -0.012; handBook.add(cv);
  teaCup.visible = handBook.visible = false; }
let homeAct = '';
function updHomeAct(T) {
  const st = me.st, on = me.inHome && sitting && homeAct;
  st.sip = on && homeAct === 'tea' ? 1 : 0; st.read = on && homeAct === 'book' ? 1 : 0;
  if (!on) homeAct = '';
  if (st.sip) { if (teaCup.parent !== st.handR) st.handR.add(teaCup); teaCup.visible = true; teaCup.userData.steam.forEach((p, i) => { const k = (T * 0.5 + i / 3) % 1; p.position.set(Math.sin(T * 2 + i) * 0.01, -0.02 + k * 0.12, 0); p.material.opacity = 0.35 * (1 - k); }); } else teaCup.visible = false;
  if (st.read) { const a = st.handL.getWorldPosition(new THREE.Vector3()), b = st.handR.getWorldPosition(new THREE.Vector3()); if (handBook.parent !== scene) scene.add(handBook); handBook.position.copy(a).add(b).multiplyScalar(0.5).add(V.set(Math.sin(me.face) * 0.03, 0.06, Math.cos(me.face) * 0.03)); handBook.rotation.set(-0.55, me.face, 0, 'YXZ'); handBook.visible = true; } else handBook.visible = false;
}
function homeArrive(k) {
  const p = HS[k]; me.target = null; me.pos.x = ROOM.x + p.x; me.pos.z = ROOM.z + p.z; me.face = p.face; sitting = { pos: me.pos.clone(), face: p.face };
  const c = HS_CAM[k]; camera.position.set(me.pos.x + c[0], ROOM.y + c[1], me.pos.z + c[2]); controls.target.set(me.pos.x, ROOM.y + 0.9, me.pos.z);
  if (k === 'bed') { me.lie = true; bump('rest'); const day = new Date().toDateString(), gift = MY.restDay !== day; if (gift) { MY.restDay = day; MY.coins += 20; saveMy(); updCoins(); } toastMsg('푹 쉬어요', gift ? '오늘 처음 쉬었어요 · 🪙 +20' : '움직이면 일어나요'); return; }
  me.st.sit = 1; me.st.seat = k === 'sofa' ? 0.45 : 0.42; homeAct = k;
  toastMsg({ sofa: '소파에 앉았어요', book: '책을 읽어요', tea: '따뜻한 차를 마셔요' }[k], '움직이면 일어나요');
}
// 🎨 꾸미기 창: 가구 놓기 · 옮기기 · 치우기, 사진 벽
async function openDeco(kind = 'furn') {
  $('#deco').dataset.k = kind; $('#decoT').textContent = kind === 'furn' ? '가구 꾸미기' : '사진 액자';
  if (!$('#deco').classList.contains('on')) closePanels();
  const H = MY.home ||= { wall: 'cream', items: [], pics: [] }, own = MY.own.furn || [];
  $('#decoFurn').innerHTML = own.length ? own.map((id) => { const f = FURN.find((x) => x[0] === id), on = H.items.some((i) => i.id === id); return `<div class="dk"><span class="dki">${ICON[id]}${f[2]}</span>${on ? `<button type="button" data-move="${id}">자리 옮기기</button><button type="button" data-off="${id}">치우기</button>` : `<button type="button" data-put="${id}">다시 놓기</button>`}</div>`; }).join('') : '<p class="empty">아직 산 가구가 없어요. 상점에서 가구를 사면 집에 저절로 놓여요</p><button type="button" class="toShop" data-shop="furn">상점에서 가구 보기</button>';
  const list = (await listPhotos()).filter((p) => !String(p.id).startsWith('best-')).slice(0, 24); decoUrls.forEach((u) => URL.revokeObjectURL(u)); decoUrls = [];
  $('#decoPics').innerHTML = list.length ? list.map((p) => { const u = URL.createObjectURL(p.blob); decoUrls.push(u); return `<button type="button" data-pic="${p.id}" class="${H.pics.includes(p.id) ? 'on' : ''}" aria-label="사진 걸기"><img src="${u}" alt=""></button>`; }).join('') : '<p class="empty">사진을 찍으면 벽에 걸 수 있어요</p>';
  $('#decoN').textContent = `${H.pics.length} / ${PICS.length}장`; $('#deco').classList.add('on');
}
let decoUrls = [];
$('#decoX').onclick = () => $('#deco').classList.remove('on');
$('#deco').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const H = MY.home, d = b.dataset;
  if (d.shop) { $('#deco').classList.remove('on'); openCloset('shop'); document.querySelector(`#cTabs [data-tab="${d.shop}"]`)?.click(); return; }
  if (d.move) { startMove(d.move); return; }
  if (d.put) placeFurn(d.put);
  else if (d.off) H.items = H.items.filter((i) => i.id !== d.off);
  else if (d.pic) { if (H.pics.includes(d.pic)) H.pics = H.pics.filter((x) => x !== d.pic); else if (H.pics.length < PICS.length) H.pics.push(d.pic); else { toastMsg('벽이 꽉 찼어요', '걸린 사진을 눌러 내린 뒤 걸어 주세요'); return; } }
  else return; saveMy(); drawHomeItems(); openDeco($('#deco').dataset.k);
});
// 🪑 자리 옮기기: 창을 닫고 바닥을 누른 곳으로 가구를 옮겨요
let moveId = null;
function startMove(id) { moveId = id; $('#deco').classList.remove('on'); $('#moveT').textContent = `바닥을 누르면 ${FURN.find((f) => f[0] === id)[2]}이(가) 옮겨 가요`; document.body.classList.add('placing'); }
function endMove() { moveId = null; document.body.classList.remove('placing'); }
function moveTo(q) { const it = MY.home.items.find((i) => i.id === moveId); if (!it) return; it.x = clamp(q.x - ROOM.x, -4.4, 4.4); it.z = clamp(q.z - ROOM.z, -3.6, 3.6); saveMy(); drawHomeItems(); showMark(q); }
$('#mvTurn').onclick = () => { const it = MY.home.items.find((i) => i.id === moveId); if (it) { it.r = (it.r || 0) + Math.PI / 2; saveMy(); drawHomeItems(); } };
$('#mvDone').onclick = () => { endMove(); openDeco('furn'); };
$('#decoBtn').onclick = () => { endMove(); openDeco('furn'); };
$('#picBtn').onclick = () => { endMove(); openDeco('pics'); };
function enterHome() {
  travelTo('집으로 들어가는 중', () => { standUp(); me.inHome = true; room.visible = true; const H = MY.home ||= { wall: 'cream', items: [], pics: [] }; if (!H.auto) { H.auto = 1; (MY.own.furn || []).forEach((id) => { if (!H.items.some((i) => i.id === id)) placeFurn(id); }); saveMy(); } drawHomeItems(); document.body.classList.add('inhome'); controls.maxDistance = 9; me.face = Math.PI; return ROOM.clone().add(V.set(0, 0, 1.8)); });
}
function exitHome() {
  travelTo('마당으로 나가는 중', () => { standUp(); endMove(); me.inHome = false; room.visible = false; document.body.classList.remove('inhome'); controls.maxDistance = 320; me.face = -Math.PI / 2; return HOME.door.clone().add(V.set(-1.6, 0, 0)); });
}
// 🪁 연: 내 뒤 하늘에 떠서 따라와요 (내 화면에서만 보여요)
const kite = { t: 0, g: new THREE.Group() };
{ const sh = new THREE.Shape([new THREE.Vector2(0, 0.6), new THREE.Vector2(0.42, 0), new THREE.Vector2(0, -0.8), new THREE.Vector2(-0.42, 0)]);
  kite.g.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: '#e8553d', side: THREE.DoubleSide })));
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: i % 2 ? '#f2c83a' : '#3a9ae8', side: THREE.DoubleSide })); m.position.set(0, -0.95 - i * 0.22, 0); kite.g.add(m); }
  kite.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#fff6e6' })); kite.line.frustumCulled = false;
  kite.g.visible = kite.line.visible = false; scene.add(kite.g, kite.line); }
function updKite(T, dt) {
  const on = kite.t > 0; kite.g.visible = kite.line.visible = on; if (!on) return; kite.t -= dt;
  const x = me.pos.x - Math.sin(me.face) * 6 + Math.sin(T * 0.9) * 1.2, z = me.pos.z - Math.cos(me.face) * 6 + Math.cos(T * 0.7) * 1.2, y = me.pos.y + 7 + Math.sin(T * 1.3) * 0.7;
  kite.g.position.x = lerp(kite.g.position.x, x, 0.05); kite.g.position.z = lerp(kite.g.position.z, z, 0.05); kite.g.position.y = lerp(kite.g.position.y, y, 0.05); kite.g.rotation.z = Math.sin(T * 1.7) * 0.25; kite.g.lookAt(me.pos.x, kite.g.position.y, me.pos.z);
  const p = kite.line.geometry.attributes.position, hp = me.st.handR ? me.st.handR.getWorldPosition(new THREE.Vector3()) : me.pos.clone().add(V.set(0, 1, 0)); p.setXYZ(0, hp.x, hp.y, hp.z); /* 연줄은 높이 든 오른손에서 */ p.setXYZ(1, kite.g.position.x, kite.g.position.y, kite.g.position.z); p.needsUpdate = true;
}
// 🥅 곤충잡기: 누르면 다섯 번 저절로 휘둘러요. 잡았어요 / 놓쳤어요, 잡은 곤충은 도감의 곤충 탭에 모여요 (잠깐 보고 놓아줘요)
const BUG_KINDS = [['배추흰나비', 30, '흔해요'], ['메뚜기', 26, '흔해요'], ['무당벌레', 22, '흔해요'], ['밀잠자리', 20, '흔해요'], ['호랑나비', 12, '가끔'], ['고추잠자리', 12, '가끔'], ['매미', 10, '가끔'], ['사슴벌레', 5, '드물어요'], ['장수풍뎅이', 4, '드물어요'], ['반딧불이', 2, '아주 드물어요']];
let bugRun = null;
// 🦋 잠자리채: 막대 · 동그란 테 · 그물. 오른손에 쥐어요
const bugNet = new THREE.Group();
{ const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.95, 6), toon('#c8945a')); stick.position.y = -0.45; bugNet.add(stick);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 6, 20), toon('#3a7ad8')); hoop.position.y = -1.04; hoop.rotation.x = Math.PI / 2; bugNet.add(hoop);
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#fbf6ea', transparent: true, opacity: 0.6, side: THREE.DoubleSide, roughness: 0.9 })); mesh.position.y = -1.04; mesh.position.z = -0.13; mesh.rotation.x = -Math.PI / 2; bugNet.add(mesh);
  bugNet.visible = false; }
function bugTry() {
  const r = bugRun; r.n--;
  if (Math.random() < 0.6) {
    let w = Math.random() * BUG_KINDS.reduce((n, b) => n + b[1], 0), kind = BUG_KINDS[0]; for (const b of BUG_KINDS) { w -= b[1]; if (w <= 0) { kind = b; break; } }
    MY.bugs ||= {}; const fresh = !MY.bugs[kind[0]]; MY.bugs[kind[0]] = (MY.bugs[kind[0]] || 0) + 1; r.got++; MY.coins += fresh ? 5 : 1; saveMy(); updCoins(); bump('bug'); snd.chime();
    toastMsg(`${kind[0]}${josa(kind[0]) === '과' ? '을' : '를'} 잡았어요!`, fresh ? '곤충 도감에 새로 올랐어요 · 🪙 +5' : '잠깐 보고 놓아줬어요 · 🪙 +1');
  } else toastMsg('놓쳤어요', '다시 휘둘러요');
  if (r.n <= 0) { endBugRun(); setTimeout(() => toastMsg(`다섯 번 중 ${r.got}마리 잡았어요`, '도감 › 곤충에서 볼 수 있어요'), 1400); }
}
// 처음 선 자리 둘레 5 m 안을 돌아다니다가, 도착하면 잠자리채를 크게 휘둘러 잡아요 (다섯 번)
function bugNext() {
  const r = bugRun;
  for (let i = 0; i < 20; i++) { const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * 3.5, p = new THREE.Vector3(r.c.x + Math.sin(a) * d, 0, r.c.z + Math.cos(a) * d); pushOut(p);
    if (!waterAt(p.x, p.z) && Math.abs(height(p.x, p.z) - height(r.c.x, r.c.z)) < 2) { r.to = p; me.target = p; r.walk = true; return; } }
  r.to = null; r.walk = false; r.t = 0.6;
}
function endBugRun() { bugRun = null; bugNet.visible = false; me.st.net = 0; me.st.netBig = 0; }
function updBugRun(dt) {
  const r = bugRun; if (!r) return;
  if (keys.size || Math.hypot(joy.x, joy.y) > 0.15 || (me.target && me.target !== r.to) || me.inHome || mode === 'photo') { if (me.target === r.to) me.target = null; endBugRun(); return; }   // 내가 움직이면 그만해요
  const st = me.st; st.net = 1; if (bugNet.parent !== st.handR) st.handR.add(bugNet); bugNet.visible = true;
  if (r.walk) { if (!me.target) { r.walk = false; r.t = 0.9; st.netBig = 0.9; snd.shutter(); } return; }   // 도착: 휙휙!
  st.netBig = Math.max(0, st.netBig - dt); r.t -= dt;
  if (r.t <= 0) { if (r.swung) { r.swung = false; bugTry(); if (bugRun) bugNext(); } else { r.swung = true; r.t = 0.01; } }
}
// 🦋 날아다니는 곤충: 마을 둘레의 풍경이에요
const BUGS = [];
{ const KINDS = [['나비', '#f2a23a'], ['흰나비', '#f6f2e4'], ['잠자리', '#4a8ac8'], ['무당벌레', '#d8402e']];
  for (let i = 0; i < 14; i++) {
    const [name, c] = KINDS[i % 4], g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), wg = new THREE.PlaneGeometry(0.2, 0.16);
    const wings = [-1, 1].map((k) => { const pv = new THREE.Group(), w = new THREE.Mesh(wg, mat); w.rotation.x = -Math.PI / 2; w.position.x = k * 0.1; pv.add(w); g.add(pv); return pv; });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a2220' })));
    const a = i / 14 * Math.PI * 2, r = 8 + (i % 4) * 5; scene.add(g);
    BUGS.push({ g, wings, name, off: 0, hx: VIL.x + Math.sin(a) * r, hz: VIL.z + Math.cos(a) * r, ph: i * 1.7 });
  } }
function updBugs(T, dt) {
  updBugRun(dt);
  if (Math.hypot(me.pos.x - VIL.x, me.pos.z - VIL.z) > 70) return;
  for (const b of BUGS) {
    if (b.off > 0) { b.off -= dt; if (b.off <= 0) b.g.visible = true; continue; }
    const t = T * 0.6 + b.ph, x = b.hx + Math.sin(t) * 2.5, z = b.hz + Math.cos(t * 1.3) * 2.5;
    b.g.position.set(x, height(x, z) + 1.1 + Math.sin(t * 2.3) * 0.4, z); b.g.rotation.y = t; const f = Math.sin(T * 16 + b.ph) * 0.9; b.wings[0].rotation.z = f; b.wings[1].rotation.z = -f;
  }
}
// 🙌 동작 단추: 누르면 그 자리에서 할 수 있는 동작이 펼쳐져요
document.querySelectorAll('#actMenu button, #homeActs button').forEach((b) => { b.querySelector('span').innerHTML = ICON[b.dataset.a] || ''; });
// ✕ ➕ ➖ ‹ › 글자 단추를 직접 그린 기호로 바꿔요
document.querySelectorAll('button').forEach((b) => { const t = b.textContent.trim(); if (SYM[t] && b.children.length === 0) b.innerHTML = SYM[t]; });
// 집 안: 쉬기 · 소파 · 책 읽기 · 차 마시기 단추를 바로 눌러요 (걸어가서 해요)
$('#homeActs').addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.a; if (k && HS[k]) homeDo(k); });
function closeActs() { $('#actMenu').classList.remove('on'); $('#actBtn').setAttribute('aria-expanded', 'false'); }
// 모닥불 곁: 앉기 · 마시멜로 굽기 · 불꽃놀이 · 연날리기 / 그 밖(2026-11-07 쓰다듬기 · 먹이 · 셀카는 뺐어요): 마을은 앉기 · 연날리기 · 곤충잡기, 마을 밖은 앉기
const nearFire = () => FIRES.find((f) => Math.hypot(f.g.position.x - me.pos.x, f.g.position.z - me.pos.z) < 7);
function paintActs() {
  const w = new Set(); if (me.inHome) w.add('home'); else { if (nearFire()) w.add('fire'); if (curZone === 'seoul') w.add('village'); else if (!w.size) w.add('out'); /* 마을에서는 모닥불 곁이어도 곤충잡기가 보여요 */ }
  document.querySelectorAll('#actMenu [data-v]').forEach((b) => { b.hidden = !b.dataset.v.split(' ').some((v) => w.has(v)); });
}
// 🔥 마시멜로: 모닥불 의자에 앉아 막대 끝 마시멜로를 노릇노릇하게 구워요 (6초)
const marsh = { t: 0, g: new THREE.Group() };
{ const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.1, 6), toon('#8a5e3a')); stick.rotation.x = Math.PI / 2 - 0.35; stick.position.set(0, 0.19, 0.52); marsh.g.add(stick);
  marsh.m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.11, 14), new THREE.MeshStandardMaterial({ color: '#fbf6ec', roughness: 0.8 })); marsh.m.rotation.x = Math.PI / 2 - 0.35; marsh.m.position.set(0, 0.38, 1.04); marsh.g.add(marsh.m); marsh.g.visible = false; scene.add(marsh.g); }
const MSW = new THREE.Color('#fbf6ec'), MSB = new THREE.Color('#d08a3a');
function startMarsh() {
  const f = nearFire(); if (!f) return; if (!sitting) { const seat = SEATS.filter((s) => s.pos.distanceTo(f.g.position) < 3).sort((p, q) => p.pos.distanceTo(me.pos) - q.pos.distanceTo(me.pos))[0]; if (seat) sitDown(seat); }
  marsh.t = 6; marsh.g.visible = true; marsh.m.material.color.copy(MSW); toastMsg('마시멜로를 구워요', '노릇노릇해질 때까지 기다려요 · 움직이면 그만해요');
}
// 🎆 불꽃놀이: 내 앞 하늘에 여섯 번 터져요
const fireworks = [];
const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
// 🎆 불꽃놀이: 오른손을 들고 긴 불꽃 막대를 쥐면, 막대 끝에서 불꽃이 하나씩 솟아올라 팡팡 터져요 (여섯 발)
const wand = new THREE.Group();
{ const L = 0.85, st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, L, 8), toon('#c8553d')); st.position.y = -L / 2; wand.add(st);
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 8), toon(i % 2 ? '#f2c84a' : '#3a7ad8')); r.position.y = -0.18 - i * 0.16; wand.add(r); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff2a0' })); cap.position.y = -L; wand.add(cap); wand.userData.L = L; wand.userData.cap = cap; }
let fwShow = null;   // { t, shots, next }
function burst(c, color) {
  const n = 110, pos = new Float32Array(n * 3), vel = [];
  for (let k = 0; k < n; k++) { pos.set([c.x, c.y, c.z], k * 3); const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 4 + rnd() * 1.5; vel.push(new THREE.Vector3(r * Math.cos(a) * sp, u * sp, r * Math.sin(a) * sp)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 1.1, map: sparkTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; scene.add(pts); fireworks.push({ pts, vel, t: 0 }); snd.shutter();
}
const rockets = [];
function startFireworks() {
  if (fwShow) return; standUp(); me.target = null; bump('fwork'); toastMsg('불꽃놀이를 해요', '하늘을 보세요 · 팡! 팡!');
  // 카메라가 보는 쪽으로 몸을 돌려 막대를 하늘로 들어요
  me.face = Math.atan2(me.pos.x - camera.position.x, me.pos.z - camera.position.z);
  fwShow = { t: 0, shots: 6, next: 0.7 }; controls.target.y += 2.2;
}
function updFireworks(dt) {
  if (fwShow) {
    const st = me.st; st.hold = 1; if (wand.parent !== st.handR) st.handR.add(wand);
    wand.visible = true; fwShow.t += dt; fwShow.next -= dt;
    if (fwShow.next <= 0 && fwShow.shots > 0) {
      fwShow.shots--; fwShow.next = 0.6;
      const tip = wand.userData.cap.getWorldPosition(new THREE.Vector3()), dir = tip.clone().sub(st.handR.getWorldPosition(new THREE.Vector3())).normalize();
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: '#fff0b0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.scale.setScalar(0.5); m.position.copy(tip); scene.add(m);
      rockets.push({ m, v: dir.multiplyScalar(5.5).add(V.set((rnd() - 0.5) * 1.2, 3.2, (rnd() - 0.5) * 1.2)), t: 0, c: ['#ffd84a', '#ff6a8a', '#6ac0ff', '#8aff7a', '#ffffff', '#c89aff'][fwShow.shots] });
    }
    if (fwShow.shots <= 0 && fwShow.next < -1.2) { fwShow = null; me.st.hold = 0; wand.visible = false; controls.target.y -= 2.2; }
  } else me.st.hold = kite.t > 0 ? 1 : 0;   // 연을 날릴 땐 손을 들어 연줄을 쥐어요
  for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.t += dt; r.v.y -= 5 * dt; r.m.position.addScaledVector(r.v, dt);
    if (r.t > 0.85) { burst(r.m.position.clone(), r.c); scene.remove(r.m); r.m.material.dispose(); rockets.splice(i, 1); } }
}
// 🔦 밤엔 손전등 · ☔ 비 오면 우산: 내 캐릭터를 따라다녀요 (옷을 갈아입어도 그대로)
const gear = new THREE.Group(); scene.add(gear);
const torch = new THREE.Group();   // 손전등 몸통은 왼손에 쥐어요 (빛은 gear 에서 손 자리를 따라가요)
{ const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.2, 12), toon('#3a3e48')); body.rotation.x = Math.PI / 2; torch.add(body);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.06, 14), toon('#f2c84a')); head.rotation.x = Math.PI / 2; head.position.z = 0.12; torch.add(head);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); glass.position.z = 0.152; torch.add(glass); }
const beam = new THREE.SpotLight('#fff0c8', 0, 30, 0.55, 0.6, 1.1); gear.add(beam); gear.add(beam.target); torch.rotation.x = Math.PI / 2; torch.position.set(0, -0.05, 0.02);
const glow = new THREE.PointLight('#ffe6b0', 0, 8, 1.4); gear.add(glow);
const umb = new THREE.Group(); gear.add(umb);
{ const top = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.26, 8, 1, true), toon('#e8553d', { side: THREE.DoubleSide })); top.position.y = 0.13; umb.add(top);
  for (let i = 0; i < 8; i += 2) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.26, 8, 1, true, i * Math.PI / 4, Math.PI / 4), toon('#fbf6ea', { side: THREE.DoubleSide })); p.position.y = 0.131; umb.add(p); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), toon('#5a4a3a')); pole.position.y = -0.3; umb.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), toon('#5a4a3a')); knob.position.y = 0.27; umb.add(knob); }
let gearH = { g: null, h: 1.2 };
function updGear(dt) {
  if (gearH.g !== me.g) { const b = new THREE.Box3().setFromObject(me.g); gearH = { g: me.g, h: Math.max(0.6, (b.max.y - b.min.y) / Math.max(0.001, me.g.scale.y)) }; }
  const out = !me.inHome && me.g.visible, h = gearH.h, night = out && tod.night > 0.45 && !fwShow, rain = out && wx.rain > 0.35;
  gear.position.copy(me.g.position); gear.rotation.y = me.g.rotation.y;
  me.st.torch = night ? 1 : 0; const hand = me.st.handL;
  if (hand && torch.parent !== hand) hand.add(torch);
  torch.visible = night;
  if (hand) { const hp = gear.worldToLocal(hand.getWorldPosition(new THREE.Vector3())); beam.position.copy(hp); beam.target.position.set(hp.x, hp.y - 1.6, hp.z + 9); }
  beam.intensity += ((night ? 38 : 0) - beam.intensity) * Math.min(1, dt * 4); glow.intensity += ((out && tod.night > 0.45 ? 2.4 : 0) - glow.intensity) * Math.min(1, dt * 4); glow.position.set(0, h * 0.9, 0.6);
  umb.visible = rain; umb.position.set(0.12 * h, h * 1.12, 0.05); umb.scale.setScalar(Math.max(0.75, h / 1.25)); umb.rotation.z = -0.08;
}
function updFun(T, dt) {
  if (me.inHome) FURN_ANIM.forEach((f) => f.tick(T, dt));
  updHomeAct(T);   // 어항 물고기 · 벽난로 불
  updGear(dt); updCamFlash(dt); updFireworks(dt);
  if (marsh.t > 0) {
    if (!sitting) { marsh.t = 0; marsh.g.visible = false; }
    else { marsh.t -= dt; marsh.g.position.set(me.pos.x, me.pos.y + 0.42, me.pos.z); marsh.g.rotation.y = me.face; marsh.m.material.color.copy(MSW).lerp(MSB, Math.min(1, 1 - marsh.t / 6));
      if (marsh.t <= 0) { bump('marsh'); snd.chime(); toastMsg('마시멜로가 노릇노릇 구워졌어요', '냠냠! 달콤해요'); setTimeout(() => { if (!(marsh.t > 0)) marsh.g.visible = false; }, 1600); } }
  }
  for (let i = fireworks.length - 1; i >= 0; i--) { const f = fireworks[i]; f.t += dt; const p = f.pts.geometry.attributes.position;
    f.vel.forEach((v, k) => { v.y -= 3 * dt; v.multiplyScalar(1 - dt * 0.8); p.setXYZ(k, p.getX(k) + v.x * dt, p.getY(k) + v.y * dt, p.getZ(k) + v.z * dt); }); p.needsUpdate = true;
    f.pts.material.opacity = Math.max(0, 1 - f.t / 1.9); if (f.t > 1.9) { scene.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); fireworks.splice(i, 1); } }
}
// 🤳 셀카: 동물을 곁으로 부르고, 내 앞에서 나와 동물을 함께 찍어 앨범에 넣어요 (도감 점수와는 따로)
let selfieOn = false;
// 집 · 벽 · 나무가 사이에 있는지 양쪽에서 쏘아 봐요 (벽 안쪽에 카메라가 들어가지 않게)
const selRay = new THREE.Raycaster(); selRay.camera = camera;
function clearLine(p, q, a) {
  const d = p.distanceTo(q), skip = (o) => { for (let x = o; x; x = x.parent) if (x === me.g || x === a.g) return true; return o.type === 'Sprite' || o.type === 'Points' || o.isInstancedMesh; };
  for (const [s, e] of [[p, q], [q, p]]) { selRay.set(s, e.clone().sub(s).normalize()); selRay.far = d; if (selRay.intersectObjects(scene.children, true).some((h) => !skip(h.object))) return false; }
  return true;
}
async function selfie(a) {
  if (selfieOn) return; selfieOn = true; standUp(); exitPhoto();
  { const dx = a.pos.x - me.pos.x, dz = a.pos.z - me.pos.z, d = Math.hypot(dx, dz) || 1, stay = 1.2 + a.tagH * 0.4; a.face = Math.atan2(-dx, -dz); a.heart = 6; a.visit = true; a.wait = 7; if (a.speed && d > stay + 0.4) { a.target = me.pos.clone().add(V.set((dx / d) * stay, 0, (dz / d) * stay)); a.call = 8; } }
  toastMsg(`${a.name}${josa(a.name) === '과' ? '이' : '가'} 곁으로 와요`, '함께 셀카를 찍어요');
  await new Promise((r) => setTimeout(r, 1600));
  const oldP = camera.position.clone(), oldT = controls.target.clone(), mid = me.pos.clone().add(a.pos).multiplyScalar(0.5);
  const vx = me.pos.x - a.pos.x, vz = me.pos.z - a.pos.z, vl = Math.hypot(vx, vz) || 1, ux = vx / vl, uz = vz / vl;
  let cam = null; const head = me.pos.clone().add(V.set(0, 1, 0)), ah = a.pos.clone(); ah.y += a.tagH * 0.5;
  for (const r of [3, 2.3]) for (const off of [0.35, -0.35, 0.9, -0.9, 1.5, -1.5, 0]) { if (cam) break; const c2 = Math.cos(off), s2 = Math.sin(off), wx = ux * c2 - uz * s2, wz = uz * c2 + ux * s2, p = new THREE.Vector3(me.pos.x + wx * r, me.pos.y + 1.6, me.pos.z + wz * r);
    if (!occAt(p.x, p.y, p.z) && height(p.x, p.z) < p.y - 0.4 && seenFrom(p, head) && seenFrom(p, ah) && clearLine(p, head, a) && clearLine(p, ah, a)) cam = p; }
  cam ||= new THREE.Vector3(me.pos.x + ux * 2.3, me.pos.y + 1.6, me.pos.z + uz * 2.3);
  controls.enabled = false; camera.position.copy(cam); controls.target.set(mid.x, Math.max(me.pos.y, a.pos.y) + 0.8, mid.z); camera.lookAt(controls.target);
  me.face = Math.atan2(cam.x - me.pos.x, cam.z - me.pos.z); me.st.waveT = 2.4; a.face = Math.atan2(cam.x - a.pos.x, cam.z - a.pos.z);
  await new Promise((r) => setTimeout(r, 650));
  renderer.render(scene, camera);
  const src = renderer.domElement, W = src.width, H = src.height, cw = Math.min(W, H * 4 / 3), ch = cw * 0.75, shot = document.createElement('canvas'); shot.width = 1080; shot.height = 1010;
  const g = shot.getContext('2d'); g.fillStyle = camOf().frame; g.fillRect(0, 0, 1080, 1010); g.filter = camOf().filter || 'none'; g.drawImage(src, (W - cw) / 2, (H - ch) / 2, cw, ch, 40, 40, 1000, 750); g.filter = 'none';
  const at = new Date(); g.fillStyle = '#3a2e24'; g.font = '58px OngleipUnz, sans-serif'; g.fillText(`${a.name}${josa(a.name)} 셀카`, 52, 870); g.fillStyle = '#7a6a5a'; g.font = '38px OngleipUnz, sans-serif'; g.fillText(ZONES[curZone || 'seoul'][0], 54, 930);
  g.textAlign = 'right'; g.font = '32px OngleipUnz, sans-serif'; g.fillText(`${at.getFullYear()}. ${at.getMonth() + 1}. ${at.getDate()}`, 1032, 930); g.font = '24px OngleipUnz, sans-serif'; g.fillStyle = 'rgba(90,70,50,.55)'; g.fillText('Snapzoo · snapzoo.site', 1032, 985);
  $('#flash').classList.add('on'); setTimeout(() => $('#flash').classList.remove('on'), 80); snd.shutter(); bump('selfie');
  setTimeout(() => { camera.position.copy(oldP); controls.target.copy(oldT); controls.enabled = true; selfieOn = false; }, 900);
  shot.toBlob(async (blob) => {
    if (!blob) return; const url = URL.createObjectURL(blob), t = $('#toast'); t.querySelector('img').src = url; t.querySelector('span').innerHTML = `<b>${a.name}${josa(a.name)} 셀카!</b><small>앨범에 넣었어요</small>`; t.classList.add('on');
    clearTimeout(shoot.tt); clearTimeout(toastMsg.tt); shoot.tt = setTimeout(() => { t.classList.remove('on'); URL.revokeObjectURL(url); }, 2600);
    if (!(await addPhoto({ blob, zone: ZONES[curZone || 'seoul'][0], seen: [a.name], animal: '', selfie: 1, score: 0 }))) t.querySelector('span').innerHTML = '<b>셀카를 찍었어요</b><small>앨범에 저장하지 못했어요</small>';
  }, 'image/jpeg', 0.9);
}
$('#actBtn').onclick = (e) => { e.stopPropagation(); paintActs(); const on = $('#actMenu').classList.toggle('on'); $('#actBtn').setAttribute('aria-expanded', String(on)); };
addEventListener('pointerdown', (e) => { if (!e.target.closest('#actMenu, #actBtn')) closeActs(); });
$('#actMenu').addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.a; if (!k) return; closeActs(); if (me.riding) return;
  if (k === 'leave') { exitHome(); return; } if (k === 'deco') { openDeco('furn'); return; } if (k === 'frame') { openDeco('pics'); return; } if (HS[k]) { homeDo(k); return; }
  if (k === 'marsh') { startMarsh(); return; } if (k === 'fwork') { startFireworks(); return; }
  if (k === 'selfie') { const a = nearAnimal(); if (a) selfie(a); else toastMsg('동물 곁으로 가 보세요', '8 m 안에 있으면 함께 찍어요'); return; }
  if (k === 'sit') {
    if (sitting) { standUp(); return; }
    const seat = nearSeat(); if (seat) { sitDown(seat); return; }
    bump('sit'); sitting = { pos: me.pos.clone(), face: me.face }; me.target = null; me.st.sit = 1; me.st.seat = 0.04; toastMsg('땅에 앉았어요', '움직이면 일어나요');
  } else if (k === 'pet' || k === 'feed') {
    const a = nearAnimal(); if (!a) { toastMsg('동물 곁으로 가 보세요', '8 m 안에 있으면 다가와요'); return; }
    careAnimal(a, k === 'pet');
  } else if (k === 'kite') {
    if (kite.t > 0) { kite.t = 0; return; }
    bump('kite'); kite.t = 20; toastMsg('연을 날려요', sitting ? '앉은 채로 날려요 · 한 번 더 누르면 내려요' : '걸어 다녀도 따라와요 · 한 번 더 누르면 내려요');   /* 앉아 있으면 앉은 채로 */
  } else if (k === 'bug') {
    standUp(); me.target = null; bugRun = { n: 5, t: 0, got: 0, c: me.pos.clone(), swung: false }; bugNext(); toastMsg('곤충을 잡으러 가요', '잠자리채를 들고 돌아다니며 다섯 번 휘둘러요 · 움직이면 그만해요');
  } else { bump(k); standUp(); me.act = k; me.actT = k === 'jump' ? 0.7 : 4; }
});
$('#ctx').onclick = () => {
  if (ctxKind === 'in') enterHome(); else if (ctxKind === 'out') exitHome(); else if (ctxKind === 'cable') openTrainPick(); else if (ctxKind === 'ferry') { const np = nearPier(); if (np) rideFerry(np.f, np.dir); } else if (HS[ctxKind]) homeDo(ctxKind);
  else if (ctxKind === 'sit') sitDown(nearSeat());
  else if (ctxKind === 'ice') startIce();
  else if (ctxKind === 'stand') standUp();
  else if (ctxKind === 'feed' && ctxA) careAnimal(ctxA);
};

// ───────── 😊 감정 표현: 단추는 뺐어요 (2026-11-07). 예전 판 친구가 보낸 표현은 이름표에 그대로 떠요 ─────────
const EMOS = ['😊', '👍', '❤️', '😂', '🙏', '😮'];
let emoN = 0, emoI = 0;
function showEmo(el, ch) { el.textContent = ch; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('pop'), 2600); }

// ───────── 🏅 도감 칭호: 구역 식구를 다 찍으면 칭호 + 코인 ─────────
const TITLES = { hanriver: '🏯 한강 산책가', mount: '🏔 눈꽃 산 사진가', eastsea: '🌊 동해 바다 친구', tidal: '🪨 갯벌 탐험가', plain: '🦢 들판 · 늪지기', jeju: '🌋 제주 여행자', k_all: '🇰🇷 우리 땅 도감 박사' };
function checkTitles() {
  MY.titles ||= []; const got = [];
  for (const z of ZORDER) { if (MY.titles.includes(z)) continue; const ids = DEX.filter((d) => d[2] === z).map((d) => d[0]); if (ids.length && ids.every((id) => dex[id])) { MY.titles.push(z); got.push(z); } }
  if (!MY.titles.includes('k_all') && DEX.every(([id]) => dex[id])) { MY.titles.push('k_all'); got.push('k_all'); }
  if (got.length) { MY.coins += 500 * got.length; saveMy(); updCoins(); setTimeout(() => toastMsg(`칭호를 얻었어요: ${titleName(got[0])}`, `구역 식구를 모두 찍었어요 · 🪙 +${500 * got.length}`), 3400); snd.chime(); showPeople(); }
}
// 🏅 뱃지: 이 기기에 쌓인 기록으로 저절로 모여요 (소호랩과 같은 방식). 서버로 보내지 않아요
const BADGES = [
  { id: 'shot1', icon: '📸', name: '첫 찰칵', cap: '사진 1장 찍기', ok: (c) => c.shot >= 1 },
  { id: 'shot10', icon: '🎞', name: '사진 열 장', cap: '사진 10장 찍기', ok: (c) => c.shot >= 10 },
  { id: 'shot100', icon: '🏞', name: '사진가', cap: '사진 100장 찍기', ok: (c) => c.shot >= 100 },
  { id: 'star3', icon: '🌟', name: '별 셋', cap: '별 셋 사진 찍기', ok: (c) => c.star3 >= 1 },
  { id: 'star10', icon: '✨', name: '명사진가', cap: '별 셋 사진 10장', ok: (c) => c.star3 >= 10 },
  { id: 'dex3', icon: '📖', name: '도감 시작', cap: '동물 3종 모으기', ok: (c) => c.dex >= 3 },
  { id: 'dex10', icon: '📚', name: '도감 수집가', cap: '동물 10종 모으기', ok: (c) => c.dex >= 10 },
  { id: 'night', icon: '🌙', name: '밤 친구', cap: '밤에만 나오는 동물 찍기', ok: (c) => c.night >= 1 },
  { id: 'wave', icon: '👋', name: '인사왕', cap: '인사 20번 하기', ok: (c) => c.wave >= 20 },
  { id: 'sit', icon: '🪑', name: '쉬어 가기', cap: '앉아서 쉬기', ok: (c) => c.sit >= 1 },
  { id: 'marsh', icon: '🍡', name: '마시멜로 요리사', cap: '모닥불에서 마시멜로 5번 굽기', ok: (c) => c.marsh >= 5 },
  { id: 'fwork', icon: '🎆', name: '불꽃놀이 대장', cap: '모닥불 곁에서 불꽃놀이 3번', ok: (c) => c.fwork >= 3 },
  { id: 'k_exS', ex: 1, icon: '🏯', name: '서울 · 한강', cap: '한옥 마을 · 한강 가기', ok: (c) => c.seen.seoul || c.seen.river },
  { id: 'k_exG', ex: 1, icon: '🏔', name: '강원 겨울 산', cap: '철원 들판 · 백두대간 가기', ok: (c) => c.seen.cheorwon || c.seen.gangwon },
  { id: 'k_exE', ex: 1, icon: '🌊', name: '동해 · 울릉도', cap: '동해 항구 가기', ok: (c) => c.seen.east || c.seen.farisle },
  { id: 'k_exW', ex: 1, icon: '🪨', name: '서남해 갯벌', cap: '서해 · 남해 갯벌 가기', ok: (c) => c.seen.west || c.seen.south },
  { id: 'k_exU', ex: 1, icon: '🦢', name: '들판 · 늪', cap: '우포늪 · 겨울 들판 가기', ok: (c) => c.seen.wetland || c.seen.field },
  { id: 'k_exJ', ex: 1, icon: '🌋', name: '제주 상륙', cap: '배 타고 제주 가기', ok: (c) => c.seen.jeju },
  { id: 'k_exI', ex: 1, icon: '🏝', name: '울릉도', cap: '배 타고 울릉도 가기', ok: (c) => c.seen.farisle },
  { id: 'exH', ex: 1, icon: '🏠', name: '우리 집', cap: '집에 들어가기', ok: (c) => c.seen.home },
  { id: 'k_ice', icon: '🎣', name: '얼음낚시 꾼', cap: '화천에서 얼음낚시 3번', ok: (c) => c.icefish >= 3 },
  { id: 'k_exT', ex: 1, icon: '🚂', name: '겨울기차 승객', cap: '겨울기차 타기', ok: (c) => c.cable >= 1 },
  { id: 'k_exT5', ex: 1, icon: '🎫', name: '기차 여행가', cap: '겨울기차 다섯 번 타기', ok: (c) => c.cable >= 5 },
  { id: 'exF', ex: 1, icon: '🚢', name: '뱃길 여행', cap: '배로 섬 다녀오기', ok: (c) => c.ferry >= 2 },
  { id: 'exP1', ex: 1, icon: '📍', name: '첫 포토 스팟', cap: '포토 스팟 1곳 가기', ok: () => Object.keys(MY.spots || {}).length >= 1 },
  { id: 'k_exP8', ex: 1, icon: '🗺', name: '우리 땅 포토 스팟', cap: '시즌 2 포토 스팟 8곳 다 가기', ok: () => SPOTS.length >= 8 && SPOTS.every((sp) => (MY.spots || {})[sp.name]) },
  { id: 'k_exAll', ex: 1, icon: '🧭', name: '우리 땅 탐험가', cap: '시즌 2 여섯 장소 모두 가 보기', ok: (c) => [['seoul', 'river'], ['cheorwon', 'gangwon'], ['east', 'farisle'], ['west', 'south'], ['wetland', 'field'], ['jeju']].every((g) => g.some((z) => c.seen[z])) },
  { id: 'rest', icon: '🛌', name: '집이 최고', cap: '침대에서 쉬기', ok: (c) => c.rest >= 1 },
  { id: 'kite', icon: '🪁', name: '바람 친구', cap: '연 날리기', ok: (c) => c.kite >= 1 },
  { id: 'bug', icon: '🦋', name: '곤충 친구', cap: '곤충 10마리 잡기', ok: (c) => c.bug >= 10 },
  { id: 'bugAll', icon: '🪲', name: '곤충 박사', cap: '곤충 도감 다 모으기', ok: () => BUG_KINDS.every(([n]) => (MY.bugs || {})[n]) },
  { id: 'buy', icon: '🛍', name: '첫 쇼핑', cap: '상점에서 사기', ok: (c) => c.buy >= 1 },
  { id: 'rich', icon: '🪙', name: '코인 부자', cap: '코인 3000개 모으기', ok: (c) => c.coins >= 3000 },
];
// 구역 식구를 다 모으면 받는 칭호도 같은 뱃지 모양으로 (마을 산책가 ~ 섬 도감 박사)
for (const [z, t] of Object.entries(TITLES)) { const sp = t.indexOf(' '); BADGES.push({ id: `tt-${z}`, icon: t.slice(0, sp), name: t.slice(sp + 1), cap: z === 'k_all' ? '시즌 2 도감 다 모으기' : `${ZLAB[z]} 식구 다 모으기`, ok: () => (MY.titles || []).includes(z) }); }
function bump(k, n = 1) { MY.cnt ||= {}; MY.cnt[k] = (MY.cnt[k] || 0) + n; saveMy(); checkBadges(); }
function checkBadges() {
  const c = { ...(MY.cnt || {}), seen: MY.seen || {}, dex: DEX.filter(([id]) => dex[id]).length, night: DEX.filter(([id, , , n]) => n && dex[id]).length, coins: MY.coins, titles: (MY.titles || []).length };
  const got = BADGES.filter((b) => b.ok({ shot: 0, star3: 0, feed: 0, pet: 0, wave: 0, sit: 0, dance: 0, jump: 0, buy: 0, ...c })).map((b) => b.id), first = !MY.badges, had = MY.badges || [];
  const fresh = got.filter((id) => !had.includes(id)); if (!fresh.length && !first) return;
  MY.badges = [...new Set([...had, ...got])]; saveMy();   // 한 번 받은 뱃지는 그대로
  if (first) return;   // 처음엔 조용히 (이미 한 일들)
  const b = BADGES.find((x) => x.id === fresh[0]); setTimeout(() => toastMsg(`새 뱃지: ${b.name}`, '도감 창의 뱃지에서 볼 수 있어요'), 4800); snd.chime();
}
const TITLES1 = { village: '🏘 마을 산책가', river: '🐟 강 탐험가', sea: '🌊 바다 친구', savanna: '🦁 초원 사진가', desert: '🏜️ 사막 여행자', jungle: '🌴 밀림 탐험가', arctic: '🐧 눈꽃 사진가', isle: '🏝 섬 탐험가', islesea: '🐢 섬 바다 친구', all: '🌏 섬 도감 박사' };   // 시즌 1에서 받은 칭호도 이름표에
const titleName = (z) => { const t = TITLES[z] || TITLES1[z] || ' '; return t.slice(t.indexOf(' ') + 1); };
const myTitle = () => (MY.titles && MY.titles.length ? titleName(MY.titles[MY.titles.length - 1]) + ' ' : '');

// ───────── 💾 내 기록 내보내기 · 불러오기 (기기를 바꿔도 이어 하게) ─────────
const blobToData = (b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
$('#expBtn').onclick = async () => {
  const photos = await listPhotos(), out = { app: 'snapzoo-island', v: 1, at: Date.now(), me: MY, dex, settings: SET, photos: [] };
  for (const p of photos) out.photos.push({ id: p.id, zone: p.zone, seen: p.seen, animal: p.animal, score: p.score, at: p.at, data: await blobToData(p.blob) });
  const u = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })), a = document.createElement('a'), d = new Date();
  a.href = u; a.download = `스냅주-내기록-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toastMsg('내 기록을 파일로 저장했어요', `사진 ${photos.length}장 · 코인 · 도감 · 꾸미기`);
};
$('#impBtn').onclick = () => $('#impFile').click();
$('#impFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j.app !== 'snapzoo-island') throw new Error('not ours');
    localStorage.setItem(LOOK_KEY, JSON.stringify(j.me)); localStorage.setItem('snapzoo-island-dex', JSON.stringify(j.dex || {})); localStorage.setItem('snapzoo-island-settings', JSON.stringify(j.settings || {}));
    for (const p of j.photos || []) { const blob = await (await fetch(p.data)).blob(); await addPhoto({ id: p.id, zone: p.zone, seen: p.seen, animal: p.animal, score: p.score, blob }); }
    toastMsg('기록을 불러왔어요', '잠시 뒤 다시 시작해요'); setTimeout(() => location.reload(), 1200);
  } catch { toastMsg('불러오지 못했어요', '스냅주에서 내보낸 기록 파일(.json)을 골라 주세요'); }
};

// ───────── 📤 사진 공유 ─────────
$('#vShare').onclick = async () => {
  if (!viewing) return; const file = new File([viewing.blob], `snapzoo-${viewing.id}.jpg`, { type: 'image/jpeg' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Snapzoo', text: '노을 진 섬에서 찍었어요 snapzoo.site' }); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
  $('#vSave').click(); try { await navigator.clipboard.writeText('https://snapzoo.site'); } catch {}
  toastMsg('사진을 저장했어요', '사진과 함께 snapzoo.site 를 친구에게 보내 보세요 (주소를 복사했어요)');
};

// ───────── 🕹 조이스틱 (휴대폰 · 태블릿): 왼쪽 아래, 카메라가 보는 쪽 기준으로 걸어요 ─────────
const joy = { x: 0, y: 0, id: null };
{ const el = $('#joystick'), knob = el.querySelector('i');
  const move = (e) => { const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 14; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  el.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; el.setPointerCapture(e.pointerId); me.target = null; hideHint(); move(e); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) move(e); });
  const end = () => { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }

// ───────── 👋 인사: 손을 흔들면 가까운(18 m 안) 동물이 다가와 반겨요 (♥). 친구 화면에서도 손을 흔들어요 ─────────
let waves = 0;
function wave() {
  if (me.riding || me.st.waveT > 0.6) return;
  me.st.waveT = 2.4; waves = (waves + 1) % 1000; bump('wave');
  for (const a of animals) {
    const dx = a.pos.x - me.pos.x, dz = a.pos.z - me.pos.z, d = Math.hypot(dx, dz);
    if (d > 18 || d < 1 || !a.speed || a.move === 'swim') { if (d <= 18) a.heart = 3; continue; }
    const stay = 2.4 + a.tagH * 1.1;   // 큰 동물은 조금 떨어져서
    a.target = me.pos.clone().add(V.set((dx / d) * stay, 0, (dz / d) * stay)); a.call = 12; a.wait = 0;
  }
}
$('#wave').onclick = wave;
addEventListener('keydown', (e) => { if (e.code === 'KeyH' && e.target === document.body) wave(); });

// ───────── 섬 친구들 (메타버스): 같은 섬 방의 친구가 각자 옷으로 걸어 다녀요 ─────────
const friends = new Map();
const friendWear = (d) => ({ g: d.g ? 'm' : 'f', hat: d.h || 0, body: d.b ?? START_BODY, cam: CAMERAS[d.c || 0]?.id, hair: d.hc ?? -1, acc: d.a || 0 });
function friendOf(id, d) {
  let f = friends.get(id);
  if (!f) {
    const st = makeWalker(d.l || 0, friendWear(d)); scene.add(st.root);
    const tag = document.createElement('div'); tag.className = 'tag friend'; document.body.append(tag);
    f = { st, tag, to: new THREE.Vector3(d.x, d.y, d.z), r: d.r, d, p: d.p, snapT: 0, name: d.n };
    st.root.position.copy(f.to); friends.set(id, f);
  }
  return f;
}
function dropFriend(id) { const f = friends.get(id); if (!f) return; scene.remove(f.st.root); if (f.vessel) scene.remove(f.vessel); f.tag.remove(); friends.delete(id); }
const net = new IslandNet({
  onState(id, d) { let f = friendOf(id, d); if (d.n) f.name = d.n; if (d.ec !== undefined && d.ec !== f.ec) { if (f.ec !== undefined) { f.emoT = 2.6; f.emo = EMOS[d.e || 0]; } f.ec = d.ec; } f.st.sit = d.s ? 1 : 0; f.st.seat = 0.3;
    if (f.st.look !== (d.l || 0) || f.st.g !== (d.g ? 'm' : 'f') || f.st.hat !== (d.h || 0) || f.st.body !== (d.b ?? START_BODY) || f.st.cam !== (CAMERAS[d.c || 0]?.id) || f.st.hair !== (d.hc ?? -1) || f.st.acc !== (d.a || 0)) {   // 친구가 옷을 갈아입었어요
      const ns = makeWalker(d.l || 0, friendWear(d)); ns.root.position.copy(f.st.root.position); ns.root.rotation.y = f.st.root.rotation.y; scene.remove(f.st.root); scene.add(ns.root); f.st = ns; } if (d.p !== f.p) { f.p = d.p; f.snapT = 2.2; f.st.aim = 1; f.st.snapT = 0.2; clearTimeout(f.aimT); f.aimT = setTimeout(() => (f.st.aim = 0), 1600); } if (d.w !== f.w) { if (f.w !== undefined) { f.st.waveT = 2.4; f.waveT = 2.4; } f.w = d.w; } f.d = d; f.name = d.n; f.to.set(d.x, d.y, d.z); f.r = d.r; },
  onLeave: dropFriend,
  onReset() { [...friends.keys()].forEach(dropFriend); },
  onStatus() { showPeople(); },
  onFull() { toastMsg('지금 방이 모두 찼어요', '혼자서 섬을 계속 둘러볼 수 있어요'); },
});
// 이름 · 서버(섬 방 N번, 지금 인원 / 20명). 누르면 서버 고르기
function showPeople() { const n = friends.size; $('#people').textContent = `${myTitle()}${myName}${net.online ? ` · 서버 ${net.room} (${n + 1}/${NET_CAP}명)` : net.full ? ' · 서버가 모두 찼어요' : ' · 혼자 둘러보는 중'}`; }
async function openServers() {
  closePanels(); closeDrawer(); const box = $('#servers'); box.classList.add('on'); $('#srvList').innerHTML = '<p class="empty">서버 인원을 불러오는 중…</p>';
  $('#srvNow').textContent = `지금 내 자리: ${net.online ? `서버 ${net.room}` : '아직 서버에 안 들어감'} · ${me.inHome ? '내 집' : ZONES[curZone || 'seoul'][0]}. 서버를 바꿔도 지금 있는 곳 그대로 옮겨 가요`;
  const c = await net.counts(); if (!c) { $('#srvList').innerHTML = '<p class="empty">서버에 닿지 않아요. 잠시 뒤에 다시 열어 주세요</p>'; return; }
  $('#srvList').innerHTML = c.map((k, i) => { const n = i + 1, mine = net.online && net.room === n, full = k >= NET_CAP && !mine; return `<button type="button" data-srv="${n}" class="${mine ? 'on' : ''}" ${full ? 'disabled' : ''}><b>서버 ${n}</b><span><i style="width:${Math.min(100, k / NET_CAP * 100)}%"></i></span><small>${k} / ${NET_CAP}명${mine ? ' · 지금 여기' : full ? ' · 가득' : ''}</small></button>`; }).join('');
}
$('#people').addEventListener('click', openServers);
$('#srvBtn').onclick = openServers;
$('#srvX').onclick = () => $('#servers').classList.remove('on');
$('#srvList').addEventListener('click', async (e) => { const b = e.target.closest('[data-srv]'); if (!b || b.disabled) return; const n = +b.dataset.srv; if (net.online && net.room === n) { $('#servers').classList.remove('on'); return; }
  const ok = await net.moveTo(n); $('#servers').classList.remove('on'); toastMsg(ok ? `서버 ${n}(으)로 옮겨요` : `서버 ${n}이 꽉 찼어요`, ok ? '그 서버의 친구들이 보여요' : '다른 서버를 골라 주세요'); });
showPeople(); setTimeout(() => net.join(), 1500);   // 첫 그림이 나온 뒤에 붙어요
addEventListener('pagehide', () => net.close());
function updateFriends(dt) {
  const k = 1 - Math.exp(-dt * 7);
  for (const f of friends.values()) {
    const g = f.st.root; g.position.lerp(f.to, k);
    let dr = f.r - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * k;
    const d = Math.hypot(g.position.x - me.pos.x, g.position.z - me.pos.z);
    g.visible = !f.d.k && d < 220;
    f.st.walk = lerp(f.st.walk, f.d.m ? 1 : 0, 0.15); if (g.visible) f.st.update(clock.elapsedTime, dt);
    // 🛶 친구가 강 · 바다 위에 있으면 친구 화면처럼 뗏목 · 작은 배에 태워 보여요
    { const wa = g.visible && d < 160 ? waterAt(g.position.x, g.position.z) : null, kind = wa?.kind || '';
      if (kind !== f.vk) { if (f.vessel) { scene.remove(f.vessel); f.vessel = null; } f.vk = kind; if (kind) { f.vessel = (kind === 'river' ? raft : boat).clone(); f.vessel.visible = true; scene.add(f.vessel); } }
      if (f.vessel) { const deck = kind === 'sea' ? 0.34 : 0.28, T2 = clock.elapsedTime; f.vessel.position.set(g.position.x, g.position.y - deck, g.position.z); f.vessel.rotation.set(Math.sin(T2 * 1.3 + 1) * 0.03, g.rotation.y, Math.sin(T2 * 1.1 + 1) * 0.04); } }
    f.snapT = Math.max(0, f.snapT - dt); f.waveT = Math.max(0, (f.waveT || 0) - dt); f.emoT = Math.max(0, (f.emoT || 0) - dt);
    const on = g.visible && d < 60; f.tag.classList.toggle('on', on);
    if (on) { V.copy(g.position); V.y += 2.1; V.project(camera); if (V.z > 1) { f.tag.classList.remove('on'); continue; } f.tag.textContent = (f.emoT > 0 ? f.emo + ' ' : f.waveT > 0 ? '' : f.snapT > 0 ? '' : '') + f.name; f.tag.style.transform = `translate(${(V.x * 0.5 + 0.5) * innerWidth}px, ${(-V.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`; }
  }
  if (friends.size !== showPeople.n) { showPeople.n = friends.size; showPeople(); }
}

// ───────── ❄ 겨울 놀이 1 · 화천 얼음낚시: 꽁꽁 언 못 가에서 '얼음낚시 하기' → 5초 기다리면 산천어 · 빙어 · 열목어 (잡은 물고기는 보고 놓아줘요) ─────────
ICE.y = height(ICE.x, ICE.z);
const STOOLS = [];   // 얼음 구멍마다 접이식 낚시 의자
{ const g = new THREE.Group(); g.position.set(ICE.x, ICE.y + 0.03, ICE.z); scene.add(g);
  const ice = new THREE.Mesh(new THREE.CircleGeometry(6.4, 40), new THREE.MeshStandardMaterial({ color: '#cfe6f2', roughness: 0.15, metalness: 0.1 })); ice.rotation.x = -Math.PI / 2; ice.receiveShadow = true; g.add(ice);
  const canvasM = toon('#3f6fa8'), legM = toon('#8a8f96');
  for (let i = 0; i < 5; i++) { const a = i * 1.26, h = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), new THREE.MeshBasicMaterial({ color: '#1e3a4a' })); h.rotation.x = -Math.PI / 2; h.position.set(Math.sin(a) * 3.2, 0.02, Math.cos(a) * 3.2); g.add(h);
    // 구멍 바깥쪽 0.8 m 에 낚시 의자 (구멍을 바라봐요)
    const st = new THREE.Group(), sx = Math.sin(a) * 4.0, sz = Math.cos(a) * 4.0; st.position.set(sx, 0, sz); st.rotation.y = a + Math.PI; g.add(st);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.06, 0.4, 2, 0.02), canvasM); seat.position.y = 0.4; st.add(seat);
    for (const [lx, lz] of [[-0.19, -0.16], [0.19, -0.16], [-0.19, 0.16], [0.19, 0.16]]) { const l = new THREE.Mesh(cyl(0.015, 0.015, 0.42, 6), legM); l.position.set(lx, 0.2, lz); l.rotation.x = lz > 0 ? 0.25 : -0.25; st.add(l); }
    st.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    STOOLS.push({ pos: new THREE.Vector3(ICE.x + sx, ICE.y, ICE.z + sz), face: a + Math.PI }); }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const tex = new THREE.CanvasTexture(cv), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(4.4, 1, 1); sp.position.set(0, 3.4, 0); g.add(sp);
  document.fonts.load('40px OngleipUnz').catch(() => {}).then(() => { const x = cv.getContext('2d'); x.fillStyle = 'rgba(40,90,130,.95)'; x.beginPath(); x.roundRect(6, 8, 500, 96, 28); x.fill(); x.fillStyle = '#fff6e6'; x.font = '54px OngleipUnz, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('얼음낚시터', 256, 58); tex.needsUpdate = true; }); }
const FISH = [['산천어', 62], ['빙어', 30], ['열목어', 8]];
const nearIce = () => !me.inHome && Math.hypot(ICE.x - me.pos.x, ICE.z - me.pos.z) < 7;
let iceRun = null;
const rod = new THREE.Group(); { const r = new THREE.Mesh(cyl(0.015, 0.02, 0.9, 6), toon('#5a3a22')); r.rotation.x = -0.9; r.position.set(0, 0.2, 0.3); rod.add(r); const l = new THREE.Mesh(cyl(0.004, 0.004, 0.6, 4), toon('#f2f2f2')); l.position.set(0, -0.05, 0.62); rod.add(l); } rod.visible = false; scene.add(rod);
function startIce() {
  if (iceRun || me.riding) return; exitPhoto(); me.target = null;
  const st = STOOLS.reduce((b, x) => (x.pos.distanceTo(me.pos) < b.pos.distanceTo(me.pos) ? x : b), STOOLS[0]);   // 가장 가까운 낚시 의자에 앉아요
  me.pos.copy(st.pos); me.face = st.face; me.st.sit = 1; me.st.seat = 0.42; iceRun = { t: 0, st }; rod.visible = true;
  toastMsg('얼음낚시를 시작했어요', '찌가 흔들릴 때까지 5초만 기다려요');
}
function updIce(dt) {
  if (!iceRun) return; iceRun.t += dt; me.pos.copy(iceRun.st.pos); me.face = iceRun.st.face; rod.position.set(me.pos.x + Math.sin(me.face) * 0.32, me.pos.y + 0.7, me.pos.z + Math.cos(me.face) * 0.32); rod.rotation.y = me.face; rod.rotation.z = iceRun.t > 4.2 ? Math.sin(iceRun.t * 30) * 0.08 : 0;
  if (keys.size || me.target) { iceRun = null; rod.visible = false; me.st.sit = 0; return; }
  if (iceRun.t < 5) return;
  let r = Math.random() * 100, got = FISH[0][0]; for (const [n, w] of FISH) { if ((r -= w) < 0) { got = n; break; } }
  MY.fish ||= {}; const first = !MY.fish[got]; MY.fish[got] = (MY.fish[got] || 0) + 1; MY.coins += first ? 30 : 8; saveMy(); updCoins(); bump('icefish');
  toastMsg(`${got}${josa(got) === '과' ? '을' : '를'} 낚았어요!`, `${first ? '처음 낚은 물고기 · 🪙 +30' : '🪙 +8'} · 잠깐 보고 얼음 구멍으로 놓아줬어요`); snd.chime();
  iceRun = null; rod.visible = false; me.st.sit = 0;
}
// ───────── 🐦 겨울 놀이 2 · 해 질 녘 가창오리 군무: 서천 금강하구 하늘에서 수천 마리가 물결처럼 (오후 4시 반 ~ 7시 반) ─────────
const FLOCK_C = (() => { const s = STATIONS[9]; return s.track.clone().addScaledVector(s.side, -60); })();
const FN = MOBILE ? 1400 : 3000, flockP = new Float32Array(FN * 3), flockG = new THREE.BufferGeometry(); flockG.setAttribute('position', new THREE.BufferAttribute(flockP, 3));
const flock = new THREE.Points(flockG, new THREE.PointsMaterial({ color: '#2a2622', size: 0.55, transparent: true, opacity: 0, depthWrite: false })); flock.frustumCulled = false; scene.add(flock);
const FSEED = Float32Array.from({ length: FN * 3 }, () => Math.random());
function updFlock(T, dt) {
  const h = tod.hour, dusk = h > 16.5 && h < 19.6, near = Math.hypot(me.pos.x - FLOCK_C.x, me.pos.z - FLOCK_C.z) < 320;
  flock.material.opacity = lerp(flock.material.opacity, dusk && near && !me.inHome ? 0.85 : 0, Math.min(1, dt * 0.8)); flock.visible = flock.material.opacity > 0.02; if (!flock.visible) return;
  if (dusk && near && !frame.flockToast) { frame.flockToast = 1; toastMsg('가창오리 군무가 시작됐어요', '서천 하늘을 올려다보세요 · 해 질 녘에만 볼 수 있어요'); }
  const t = T * 0.12;
  for (let i = 0; i < FN; i++) { const u = FSEED[i * 3], v = FSEED[i * 3 + 1], w = FSEED[i * 3 + 2], a = u * Math.PI * 2 + t * (1 + v * 0.2), band = Math.sin(a * 2 + t * 1.7) * 28;
    flockP[i * 3] = FLOCK_C.x + Math.cos(a) * (60 + band) + Math.sin(t * 0.7 + v * 6) * 10; flockP[i * 3 + 2] = FLOCK_C.z + Math.sin(a) * (34 + band * 0.6) + Math.cos(t * 0.5 + w * 6) * 8;
    flockP[i * 3 + 1] = 26 + Math.sin(a * 3 + t * 2.3) * 10 + (w - 0.5) * 5 + Math.sin(u * 40 + t * 3) * 1.5; }
  flockG.attributes.position.needsUpdate = true;
}
// ───────── 작은 지도 (한 번 그려 두고 내 점만 움직여요) ─────────
const mini = $('#mini'), mg = mini.getContext('2d'), MW = mini.width, MAP_W = 1000, MAP_CX = 40, MAP_CZ = 30;   // 한반도 남쪽 · 제주 · 울릉도가 동그란 지도 안에
const miniBase = document.createElement('canvas'); miniBase.width = miniBase.height = MW;
{ const g = miniBase.getContext('2d'), img = g.createImageData(MW, MW), cz = { sea: [74, 140, 186], north: [205, 210, 214], gangwon: [244, 247, 250], cheorwon: [232, 232, 222], field: [214, 204, 178], wetland: [204, 190, 150], south: [206, 196, 160], west: [204, 192, 166], east: [214, 214, 200], jeju: [140, 160, 112], farisle: [170, 180, 150], mud: [170, 150, 116] };
  for (let j = 0; j < MW; j++) for (let i = 0; i < MW; i++) { const x = MAP_CX + (i / MW - 0.5) * MAP_W, z = MAP_CZ + (j / MW - 0.5) * MAP_W, y = height(x, z); const zn = zoneAt(x, z, y); const c = riverNear(x, z).d < 4 && y > 0 ? [90, 160, 210] : y < 0.6 && isMud(x, z) ? cz.mud : y < 0.6 ? cz.sea : cz[zn] || cz.field; const o = (j * MW + i) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; }
  g.putImageData(img, 0, 0);
  const tm = (p) => [((p.x - MAP_CX) / MAP_W + 0.5) * MW, ((p.z - MAP_CZ) / MAP_W + 0.5) * MW];
  g.strokeStyle = '#b8432f'; g.lineWidth = 2.5; g.beginPath(); RSP.forEach((p, i) => { const [a, b] = tm(p); if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); g.stroke();
  g.setLineDash([3, 4]); g.strokeStyle = 'rgba(40,60,80,.6)'; g.lineWidth = 1.5; for (const f of FERRIES) { const [a, b] = tm(f.a), [c, d] = tm(f.b); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.setLineDash([]);
  for (const s of STATIONS) { const [a, b] = tm(s.pos); g.fillStyle = '#fff'; g.strokeStyle = '#5c3e28'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 4, 0, Math.PI * 2); g.fill(); g.stroke(); } }
const toMini = (p) => [((p.x - MAP_CX) / MAP_W + 0.5) * MW, ((p.z - MAP_CZ) / MAP_W + 0.5) * MW];
function drawMini() {
  mg.save(); mg.clearRect(0, 0, MW, MW); mg.beginPath(); mg.arc(MW / 2, MW / 2, MW / 2, 0, Math.PI * 2); mg.clip();
  mg.drawImage(miniBase, 0, 0);
  const [vx, vz] = toMini(VIL); mg.fillStyle = '#5c3e28'; mg.fillRect(vx - 4, vz - 4, 8, 8);
  for (const f of friends.values()) { if (f.d.k) continue; const [fx, fz] = toMini(f.to); mg.fillStyle = '#f2c84a'; mg.beginPath(); mg.arc(fx, fz, 5, 0, Math.PI * 2); mg.fill(); }
  for (const sp of SPOTS) { const [sx, sz] = toMini(sp.pos), seen = (MY.spots || {})[sp.name]; mg.fillStyle = seen ? '#fff3d6' : '#ffb400'; mg.strokeStyle = '#6a3a10'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(sx, sz + 8); mg.arc(sx, sz - 3, 6, Math.PI * 0.85, Math.PI * 0.15); mg.closePath(); mg.fill(); mg.stroke(); }   // 📍 핀: 안 가 본 곳은 진한 금색
  const [px, pz] = toMini(me.inHome ? HOME.door : me.pos), pulse = 11 + Math.sin(performance.now() / 260) * 3; mg.strokeStyle = 'rgba(232,50,40,.7)'; mg.lineWidth = 3; mg.beginPath(); mg.arc(px, pz, pulse, 0, Math.PI * 2); mg.stroke(); mg.fillStyle = '#e83228'; mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.beginPath(); mg.arc(px, pz, 7, 0, Math.PI * 2); mg.fill(); mg.stroke();   // 나 = 빨간 점 + 맥박 고리
  mg.restore();
}

// ───────── 구역 이름 · 안개 ─────────
let curZone = '';
function setZone(z) {
  if (z === curZone) return; curZone = z; MY.seen ||= {}; if (!MY.seen[z]) { MY.seen[z] = 1; saveMy(); checkBadges(); }
  $('#zoneName').textContent = ZONES[z][0]; $('#zoneSub').textContent = ZONES[z][1];
}
// 북극 눈송이
const snowG = new THREE.BufferGeometry(), SN = MOBILE ? 400 : 900, snowP = new Float32Array(SN * 3);
for (let i = 0; i < SN; i++) { snowP[i * 3] = (rnd() - 0.5) * 70; snowP[i * 3 + 1] = rnd() * 30; snowP[i * 3 + 2] = (rnd() - 0.5) * 70; }
snowG.setAttribute('position', new THREE.BufferAttribute(snowP, 3));
const dotC = document.createElement('canvas'); dotC.width = dotC.height = 32;
{ const g = dotC.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
const snow = new THREE.Points(snowG, new THREE.PointsMaterial({ color: '#ffffff', size: 0.28, map: new THREE.CanvasTexture(dotC), transparent: true, opacity: 0, depthWrite: false }));
snow.visible = false;
scene.add(snow);
// 정글에서는 나뭇잎을 반쯤 비치게 해서 나무가 나를 가리지 않게


// ───────── 매 프레임 ─────────
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = fcam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fcam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), mv = new THREE.Vector3();
let miniT = 0; const V2C = new THREE.Color();
let perf = { n: 0, t: 0, done: false }, AUTO_LOW = false;
function frame() {
  const dt = Math.min(0.05, clock.getDelta()), T = clock.elapsedTime;
  // 걷기
  mv.set(0, 0, 0);
  if (!me.riding) {
    if (mode === 'photo') fwd.set(Math.sin(aim.yaw), 0, Math.cos(aim.yaw)); else { camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); }
    right.crossVectors(fwd, UP);
    if (keys.has('arrowup') || keys.has('w')) mv.add(fwd);
    if (keys.has('arrowdown') || keys.has('s')) mv.sub(fwd);
    if (keys.has('arrowleft') || keys.has('a')) mv.sub(right);
    if (keys.has('arrowright') || keys.has('d')) mv.add(right);
    if (Math.hypot(joy.x, joy.y) > 0.15) { mv.addScaledVector(fwd, -joy.y).addScaledVector(right, joy.x); }
    if (me.target) { mv.set(me.target.x - me.pos.x, 0, me.target.z - me.pos.z); if (mv.length() < 0.6) { me.target = null; mv.set(0, 0, 0); } }
  }
  if (sitting && mv.lengthSq() > 0) standUp();
  const moving = mv.lengthSq() > 0 && !sitting;
  if (moving) {
    mv.normalize();
    const inWater = !me.inHome && !!waterAt(me.pos.x, me.pos.z);
    const sp = (mode === 'photo' ? 1.4 : inWater ? 2.8 : 3.6) * SET.speed * dt;   // 뗏목 · 배는 조금 느리게   // ⚙ 걷는 속도
    const nx = me.pos.x + mv.x * sp, nz = me.pos.z + mv.z * sp, ny = height(nx, nz);
    if (me.inHome) { me.pos.x = clamp(nx, ROOM.x - 4.4, ROOM.x + 4.4); me.pos.z = clamp(nz, ROOM.z - 3.4, ROOM.z + 3.5); }
    else if (ny > -8 && nx > GX0 + 6 && nx < GX1 - 6 && nz > GZ0 + 6 && nz < GZ1 - 6 && !isNorth(nx, nz)) { me.pos.x = nx; me.pos.z = nz; pushOut(me.pos); } else { me.target = null; if (!limitT) { limitT = 2.5; toastMsg(isNorth(nx, nz) ? '여기서부터는 갈 수 없어요' : '바닷가 둘레까지만 갈 수 있어요', isNorth(nx, nz) ? '북쪽 땅은 지도에서만 볼 수 있어요' : '먼 섬은 나루에서 배를 타요'); } }   // 바닷가 둘레 · 남쪽 땅만
    if (mode !== 'photo') me.face = Math.atan2(mv.x, mv.z);
  }
  if (me.riding) {
    const r = me.riding; r.t += dt; const k = clamp(r.t / r.dur, 0, 1), e = k * k * (3 - 2 * k), u = r.dir > 0 ? e : 1 - e;
    if (r.ferry) {
      const f = r.ferry, p = f.curve.getPointAt(u), tn = f.curve.getTangentAt(u); me.pos.set(p.x, waveAt(p.x, p.z) + 0.34, p.z); me.face = Math.atan2(tn.x * r.dir, tn.z * r.dir); boat.visible = true; raft.visible = false; boat.position.set(p.x, me.pos.y - 0.22, p.z); boat.rotation.set(Math.sin(T * 1.3) * 0.03, me.g.rotation.y, Math.sin(T * 1.1) * 0.04);
      $('#rideBar').style.width = `${Math.round(k * 100)}%`; $('#rideS').textContent = k < 1 ? `${Math.ceil(r.dur * (1 - k))}초 남았어요 · ${r.dir > 0 ? f.to.label : f.from.name + ' 나루'}` : '도착!';
      if (k >= 1) { landAt((r.dir > 0 ? f.to.yard : f.from.yard).pos); me.riding = null; boat.visible = false; $('#ferry').disabled = false; setTimeout(() => { $('#ride').classList.remove('on'); bringAnimals(); }, 700); }
    } else if (r.train) {
      const uu = (((r.u0 + r.du * e) % 1) + 1) % 1; placeTrain(rideTrain, uu, r.dir); const p = RAIL.getPointAt(uu), tn = RAIL.getTangentAt(uu); me.pos.set(p.x, railY(uu) + 1.4, p.z); me.g.visible = false;
      // 기차 뒤 비스듬히 위에서 따라가며 봐요 (창밖 풍경 · 기차가 함께 보이게)
      V.set(me.pos.x - tn.x * r.dir * 16 + tn.z * r.dir * 7, me.pos.y + 8, me.pos.z - tn.z * r.dir * 16 - tn.x * r.dir * 7); camera.position.lerp(V, Math.min(1, dt * 2.5)); controls.target.lerp(V.copy(me.pos).add(new THREE.Vector3(0, 1.2, 0)), Math.min(1, dt * 4));
      $('#rideBar').style.width = `${Math.round(k * 100)}%`; $('#rideS').textContent = k < 1 ? `${Math.ceil(r.dur * (1 - k))}초 남았어요 · ${r.dest.name}` : '도착!';
      if (k >= 1) { const d = r.dest, then = r.then; landAt(d.yard.pos); me.riding = null; me.g.visible = true; rideTrain.visible = false; $('#cable').disabled = false; setTimeout(() => { $('#ride').classList.remove('on'); bringAnimals(); if (then) rideFerry(then, 1); }, 700); toastMsg(`${d.name}에 내렸어요`, ZONES[d.zone][1]); }
    }
  } else {
    const wa = me.inHome ? null : waterAt(me.pos.x, me.pos.z), deck = wa ? (wa.kind === 'sea' ? 0.22 : 0.28) : 0;
    me.pos.y = lerp(me.pos.y, wa ? wa.y + deck + (wa.kind === 'sea' ? 0.12 : 0) : me.inHome ? ROOM.y : height(me.pos.x, me.pos.z), 0.3);
    const onRaft = wa?.kind === 'river', onBoat = wa?.kind === 'sea', vessel = onRaft ? raft : onBoat ? boat : null;
    raft.visible = onRaft && mode !== 'photo'; boat.visible = onBoat && mode !== 'photo';   // 사진 찍을 땐 돛대 · 뱃머리가 앞을 가리지 않게 숨겨요
    if (vessel) { vessel.position.set(me.pos.x, me.pos.y - deck, me.pos.z); vessel.rotation.set(Math.sin(T * 1.3) * 0.03, me.g.rotation.y, Math.sin(T * 1.1) * 0.04); if (vessel === boat) boat.userData.sail.rotation.x = Math.sin(T * 0.9) * 0.08; }
    if (wa?.kind !== frame.lastWater) { frame.lastWater = wa?.kind; if (wa) toastMsg(wa.kind === 'river' ? '뗏목을 타고 강을 건너요' : '작은 배를 타고 바다로', wa.kind === 'river' ? '건너편 강둑에 닿으면 내려요' : '돌고래 · 바다거북 · 해달을 만나 보세요'); }
    if (limitT > 0) limitT -= dt;
    train.visible = !me.riding; if (train.visible) placeTrain(train, (T * 22 / RLEN) % 1, 1);   // 빈 겨울기차는 순환선을 천천히 돌아요
  }
  me.g.position.copy(me.pos);
  me.g.rotation.y = lerp(me.g.rotation.y, me.face, 0.2);
  updKite(T, dt); updBugs(T, dt); updFun(T, dt); homeTick(); updIce(dt); updFlock(T, dt);
  me.g.rotation.x = me.lie ? -1.5 : 0; if (me.lie) me.g.position.y += 0.62;   // 침대에 누워요
  if (me.actT > 0) {   // 🙌 춤추기 · 뛰기
    if (mv.lengthSq() > 0 && me.act === 'dance') me.actT = 0;
    me.actT -= dt;
    if (me.act === 'jump') me.g.position.y += Math.sin(Math.max(0, 1 - me.actT / 0.7) * Math.PI) * 0.9;
    else { me.g.position.y += Math.abs(Math.sin(T * 6)) * 0.14; me.g.rotation.y = me.face + Math.sin(T * 5) * 0.5; me.st.waveT = Math.max(me.st.waveT, 0.5); }
  }
  me.st.rate = SET.speed; me.st.walk = lerp(me.st.walk, moving ? 1 : 0, 0.2); me.st.update(T, dt);

  // 내 캐릭터가 화면에서 차지하는 네모: 그 뒤에 있는 동물의 이름표는 숨겨요 (이름표가 사람 몸 위로 뜨지 않게)
  const camD = camera.position.distanceTo(me.pos);
  V.copy(me.pos).project(camera); const fx = (V.x * 0.5 + 0.5) * innerWidth, fy0 = (-V.y * 0.5 + 0.5) * innerHeight;
  V.copy(me.pos); V.y += 2.0; V.project(camera); const fy1 = (-V.y * 0.5 + 0.5) * innerHeight, fw = Math.max(18, (fy0 - fy1) * 0.42);
  const behindMe = (px, py, d) => me.g.visible && d > camD && px > fx - fw && px < fx + fw && py > fy1 - 10 && py < fy0 + 6;
  if ((frame.rk = (frame.rk || 0) + dt) > 0.3) { frame.rk = 0; const near = animals.filter((a) => a.g.visible && Math.abs(a.pos.x - me.pos.x) < 14 && Math.abs(a.pos.z - me.pos.z) < 14).sort((p, q) => p.pos.distanceToSquared(me.pos) - q.pos.distanceToSquared(me.pos)); animals.forEach((a) => (a.tagRank = 99)); const seen = new Set(); let r = 0; for (const a of near) { if (seen.has(a.id) && r >= 1) continue; seen.add(a.id); a.tagRank = r++; } }
  // 동물: 집 둘레를 천천히 거닐다 멈춰 쉬어요. 가까이 가면 나를 바라보고 이름표
  for (const a of animals) {
    const dMe = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z);
    a.g.visible = dMe < (LOWQ || AUTO_LOW ? 60 : 120) && (!a.night || tod.night > 0.35);   // 🌙 밤 친구는 해가 지면 나와요
    if (dMe > 170 && a.move !== 'fly') continue;   // 아주 먼 동물은 쉬어요 (가까이 오면 다시 움직여요)
    if (a.move === 'fly') { a.flyA += dt * a.flySp / a.flyR; a.pos.x = a.home.x + Math.sin(a.flyA) * a.flyR; a.pos.z = a.home.z + Math.cos(a.flyA) * a.flyR; }
    // 걸음: 목표 쪽으로 먼저 몸을 돌리고, 천천히 출발 · 멈춤. 다리는 실제 빠르기에 맞춰요
    let want = 0;
    const called = a.call > 0; if (called) a.call -= dt;
    if (a.leave > 0) a.leave -= dt;
    if (a.visit && !called) {   // 인사받고 와서 5초 반기고(사진 찍을 틈) → 제 자리로 돌아가요
      a.face = Math.atan2(me.pos.x - a.pos.x, me.pos.z - a.pos.z); a.wait -= dt;
      if (a.wait <= 0) { a.visit = false; a.leave = 10; a.target = a.home.clone().add(V.set((rnd() - 0.5) * 16, 0, (rnd() - 0.5) * 16)); }
    }
    else if (dMe < 9 && !called && !(a.leave > 0) && !a.target) a.face = Math.atan2(me.pos.x - a.pos.x, me.pos.z - a.pos.z);
    else if (a.wait > 0 && !called) a.wait -= dt;
    else {
      if (!a.target) { const lw = a.leash || 22; a.target = a.speed ? a.home.clone().add(V.set((rnd() - 0.5) * lw, 0, (rnd() - 0.5) * lw)) : a.pos.clone(); }
      const dx = a.target.x - a.pos.x, dz = a.target.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.6) { a.target = null; a.wait = called ? 5 : 3 + rnd() * 6; if (called) { a.call = 0; a.heart = 5; a.visit = true; } }
      else { a.face = Math.atan2(dx, dz); want = a.speed * (called ? 1.4 : 1) * smooth(0, 2.5, d); }
    }
    let dr = a.face - a.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); a.g.rotation.y += dr * Math.min(1, dt * 2.6);
    if (Math.abs(dr) > 0.7) want *= 0.2;
    a.v = lerp(a.v || 0, want, Math.min(1, dt * 1.8));
    if (a.v > 0.02) {
      const nx = a.pos.x + Math.sin(a.g.rotation.y) * a.v * dt, nz = a.pos.z + Math.cos(a.g.rotation.y) * a.v * dt, ny = height(nx, nz), rv = riverNear(nx, nz);
      if (called && a.move === 'walk' ? ny > 0.4 && !(rv.i >= 0 && rv.d < riverW(rv.i) * 0.9) : okFor(a, nx, nz)) { a.pos.x = nx; a.pos.z = nz; }   // 제 구역 안에서만 (부르면 조금 벗어나도 돼요)
      else { a.target = null; a.wait = 1; a.v = 0; a.call = 0; }
    }
    // 동물끼리 겹치지 않게: 0.25초마다 가까운 동물을 찾아 두고, 몸 크기만큼 밀어내요
    if (a.g.visible) { if (!a.nb || (a.nbT = (a.nbT || 0) - dt) < 0) { a.nbT = 0.25 + Math.random() * 0.1; a.nb = animals.filter((o) => o !== a && Math.abs(o.pos.x - a.pos.x) < 4 && Math.abs(o.pos.z - a.pos.z) < 4); }
      for (const o of a.nb) { const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, dd = Math.hypot(dx, dz) || 0.01, need = (a.size || 0.5) + (o.size || 0.5); if (dd < need) { const k = (need - dd) * Math.min(1, dt * 3); a.pos.x += (dx / dd) * k * 0.5; a.pos.z += (dz / dd) * k * 0.5; } } }
    // 내 둘레 거리 두기: 큰 동물일수록 넉넉히 (카메라가 몸 안에 들어가지 않게)
    const room = mode === 'photo' ? 1.6 + a.tagH * 1.2 : Math.max(1.3, a.tagH * 0.75), dxm = a.pos.x - me.pos.x, dzm = a.pos.z - me.pos.z;
    if (dMe < room && dMe > 0.01) { const push = (room - dMe) * Math.min(1, dt * 4); a.pos.x += (dxm / dMe) * push; a.pos.z += (dzm / dMe) * push; }
    const walking = a.v > 0.05;
    a.pos.y = a.move === 'swim' ? (a.zone === 'river' ? riverY(a) : (SEA_Y[a.id] ?? -0.2)) + Math.sin(T * 0.9 + a.t) * 0.06 : height(a.pos.x, a.pos.z) + (a.alt ? a.alt + Math.sin(T * 1.3 + a.t) * 0.6 : 0);
    a.g.position.copy(a.pos); if (a.move === 'fly') a.g.rotation.y = a.flyA + Math.PI / 2;
    if (a.st) { a.st.walk = a.speed ? Math.min(1, a.v / a.speed) : 0; if (a.g.visible) a.st.update(T, dt); }
    if (a.heart > 0) a.heart -= dt;
    // 이름표
    const on = dMe < 14 && mode !== 'photo' && a.tagRank < 3;   // 가까운 셋만 (겹치지 않게)
    a.tag.classList.toggle('on', on);
    if (on) { const tx = (a.heart > 0 ? '♥ ' : '') + a.name; if (a.tag.textContent !== tx) a.tag.textContent = tx; V.copy(a.pos); V.y += a.tagH; V.project(camera); const tx2 = (V.x * 0.5 + 0.5) * innerWidth, ty2 = (-V.y * 0.5 + 0.5) * innerHeight; a.tx = tx2; a.ty = ty2; tagged.push(a); a.tag.style.transform = `translate(${tx2}px, ${ty2}px) translate(-50%, -100%)`; if (V.z > 1 || behindMe(tx2, ty2, camera.position.distanceTo(a.pos))) a.tag.classList.remove('on'); }
  }
  // 이름표가 서로 겹치면 가까운 동물 것만 남겨요
  { tagged.sort((p, q) => p.tagRank - q.tagRank); const keep = []; for (const a of tagged) { if (keep.some((b) => Math.abs(a.tx - b.tx) < 104 && Math.abs(a.ty - b.ty) < 32)) a.tag.classList.remove('on'); else keep.push(a); } tagged.length = 0; }
  for (const d of dolphins) {
    // 🐬 뛰는 길이 모두 깊은 바다인 방향을 처음 한 번 골라요 (모래사장에 박히지 않게)
    if (d.dir === undefined) { const deep = (x, z) => height(x, z) < -2.2, L = 22; let best = null;
      for (let r = 0; r < 60 && !best; r += 6) for (let i = 0; i < 16 && !best; i++) { const a = i / 16 * Math.PI * 2, b = (i * 2.4) % (Math.PI * 2), cx = d.cx + Math.sin(b) * r, cz = d.cz + Math.cos(b) * r, ux = Math.sin(a), uz = Math.cos(a);
        let ok = true; for (let t = -0.15; t <= 1.15 && ok; t += 0.1) { const x = cx + ux * L * t, z = cz + uz * L * t; if (!deep(x, z) || !deep(x + uz * 3, z - ux * 3) || !deep(x - uz * 3, z + ux * 3)) ok = false; }
        if (ok) best = { cx, cz, ux, uz }; }
      if (best) { d.cx = best.cx; d.cz = best.cz; d.ux = best.ux; d.uz = best.uz; d.dir = Math.atan2(best.ux, best.uz); } else { d.dir = null; d.g.visible = false; } }
    if (d.dir === null) continue;
    const k = ((T * 0.35 + d.phase) % 3) / 3, j = Math.sin(k * Math.PI); d.g.position.set(d.cx + d.ux * k * 22, k < 1 ? j * 4 - 1.2 : -3, d.cz + d.uz * k * 22); d.g.rotation.order = 'YXZ'; d.g.rotation.y = d.dir; d.g.rotation.x = -Math.cos(k * Math.PI) * 0.9; d.st.update(T);
  }

  // 풀밭: 12 m 넘게 벗어나면 내 둘레로 다시 깔기
  if (!me.riding && !me.inHome && Math.hypot(me.pos.x - grassAt.x, me.pos.z - grassAt.z) > 12) layGrass(me.pos.x, me.pos.z);
  grassMat.uniforms.uTime.value = T; grassMat.uniforms.uFogN.value = scene.fog.near; grassMat.uniforms.uFogF.value = scene.fog.far;

  // 바다 출렁 · 강물 흐름
  const sp2 = wg.attributes.position;
  for (let i = 0; i < sp2.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; sp2.array[i * 3 + 1] = Math.sin(x * 0.04 + T * 0.9) * 0.35 + Math.cos(z * 0.05 + T * 0.7) * 0.3; }
  sp2.needsUpdate = true;
  flowT.offset.y -= dt * 0.25;

  // 카메라: 처음 내려오기 → 그다음은 나를 따라
  if (intro) {
    intro.t0 ??= performance.now(); intro.t = (performance.now() - intro.t0) / 2400; const e = 1 - Math.pow(1 - clamp(intro.t, 0, 1), 3);   // 실제 시간 2.4초 (느린 기기에서도 오래 멀리 머물지 않게)
    camera.position.lerpVectors(intro.from, intro.to, e); V.copy(me.pos); V.y += 1.1; controls.target.lerp(V, Math.max(0.2, e));   // (예전엔 V 를 두 번 써서 섬 한가운데를 바라봤어요)
    if (intro.t >= 1) intro = null;
  } else {
    const want = V.copy(me.pos); want.y += 1.1;
    const delta = want.sub(controls.target).multiplyScalar(0.15);
    controls.target.add(delta); camera.position.add(delta);
  }
  controls.update();
  { const minY = Math.max(height(camera.position.x, camera.position.z), 0.6) + 0.8; if (camera.position.y < minY) camera.position.y = minY; }   // 카메라는 땅 · 물 아래로 들어가지 않아요
  // 해 · 그림자: 나를 따라와요
  if ((frame.tt = (frame.tt || 0) + dt) > 0.25 || !frame.tod) { frame.tt = 0; frame.tod = 1; applyTime(T); }
  sun.position.copy(me.pos).addScaledVector(sunDir, 160); sun.target.position.copy(me.pos); sky.position.copy(camera.position); stars.position.copy(camera.position); moon.position.copy(camera.position).addScaledVector(sunDir, 1300);

  // 구역 · 안개 · 눈
  const z0 = Math.hypot(me.pos.x - VIL.x, me.pos.z - VIL.z) < 26 ? 'seoul' : zoneAt(me.pos.x, me.pos.z);
  if (me.inHome) doorM.visible = camera.position.z < ROOM.z + 3.9;
  setZone(me.inHome ? 'home' : z0); if (z0 !== updMoves.z) { updMoves.z = z0; updMoves(z0); }
  const fogNear = z0 === 'gangwon' ? 60 : z0 === 'wetland' ? 50 : 120, fogFar = z0 === 'gangwon' ? 420 : z0 === 'wetland' ? 320 : 720;
  updWeather(T, dt, z0);
  scene.fog.near = lerp(scene.fog.near, fogNear * wx.fogK, 0.02); scene.fog.far = lerp(scene.fog.far, fogFar * wx.fogK, 0.02);
  FIRES.forEach((f, i) => { const k = 0.85 + Math.sin(T * 11 + i) * 0.08 + Math.sin(T * 23 + i * 2) * 0.06;
    f.flames.forEach((m, j) => { const w = 1 + Math.sin(T * (7 + j * 3) + j) * 0.06; m.scale.set(w, k * (1 + Math.sin(T * (9 + j * 2) + j * 1.7) * 0.08), w); m.rotation.y = T * (0.6 + j * 0.3); m.rotation.x = Math.sin(T * 2.3 + j) * 0.05; });
    f.light.intensity = (2.2 + tod.night * 7) * k;   // 낮엔 은은하게 (바닥이 하얗게 날아가지 않게)
    if (f.g.position.distanceToSquared(camera.position) < 3600) {   // 가까이 있을 때만 불티 · 숯불을 움직여요
      f.halo.material.opacity = 0.4 + 0.25 * k * (0.5 + tod.night * 0.5);
      f.embers.forEach((e, j) => { e.material.color.setHSL(0.06, 1, 0.45 + 0.15 * Math.sin(T * 3 + j * 1.3)); });
      f.sparks.forEach((p) => { p.t += dt * p.sp0; if (p.t > 1.6) { p.t = 0; p.a = Math.random() * 6.28; } const r = 0.08 + p.t * 0.12; p.sp.position.set(Math.sin(p.a + p.t * 2) * r, 0.5 + p.t * 1.1, Math.cos(p.a + p.t * 2) * r); p.sp.material.opacity = Math.max(0, 1 - p.t / 1.6); });
    } });
  SPOTS.forEach((sp, i) => { sp.ring.material.opacity = 0.35 + Math.sin(T * 2 + i) * 0.15; { const dc = Math.hypot(sp.pos.x - camera.position.x, sp.pos.z - camera.position.z); sp.beam.material.opacity = 0.2 * clamp((dc - 8) / 22, 0, 1); sp.beam.visible = dc > 8; }  /* 금빛 기둥: 가까이 오면 흐려져요 (카메라가 기둥 안에 들어가면 화면이 뿌옇게 덮였어요) */ sp.g.visible = !me.inHome && Math.hypot(sp.pos.x - me.pos.x, sp.pos.z - me.pos.z) < 300; });
  // 📍 포토 스팟 알림: 가까워지면 한 번, 안에 들어오면 한 번
  if (!me.inHome && !me.riding) for (const sp of SPOTS) {
    const d = Math.hypot(sp.pos.x - me.pos.x, sp.pos.z - me.pos.z);
    if (d < 3 && !sp.inIt) { sp.inIt = true; MY.spots ||= {}; if (!MY.spots[sp.name]) { MY.spots[sp.name] = 1; saveMy(); checkBadges(); } toastMsg(`포토 스팟 · ${sp.name}`, '여기서 동물을 찍으면 🪙 +30 이고 사진에 장소 이름이 들어가요'); }
    else if (d > 6) sp.inIt = false;
    if (d < 26 && !sp.near) { sp.near = true; if (d >= 3) toastMsg(`근처에 포토 스팟이 있어요`, `금빛 기둥을 찾아가 보세요 · ${sp.name}`); } else if (d > 40) sp.near = false;
  }
  if ((frame.cx = (frame.cx || 0) + dt) > 0.2) { frame.cx = 0; updCtx(); }
  const ZL = { gangwon: ['#dde5ee', 1.35], cheorwon: ['#e4eaf0', 1.3], wetland: ['#dfe4e0', 1.25], jeju: ['#d8e6e6', 1.2] }[z0] || ['#d8e0e8', LK.hemi[2] * 1.4];   // 겨울 땅: 차가운 푸른 안개
  V2C.copy(tod.fog).lerp(TCa.set(ZL[0]), 0.55 * (1 - tod.night)); scene.fog.color.lerp(V2C, 0.05); grassMat.uniforms.uFog.value.copy(scene.fog.color); hemi.intensity = lerp(hemi.intensity, tod.hemiI * (ZL[1] / (LK.hemi[2] * 1.4)), 0.05);
  if (z0 === 'gangwon' || clearView.on) { clearView.on = z0 === 'gangwon'; if ((clearView.t = (clearView.t || 0) + dt) > 0.12) { clearView.t = 0; clearView(); } }
  snow.material.opacity = lerp(snow.material.opacity, me.inHome ? 0 : z0 === 'gangwon' || z0 === 'north' || wx.kind === 'rain' ? 0.9 : z0 === 'cheorwon' ? 0.55 : 0.28, 0.05);   // 겨울 땅엔 늘 눈이 조금씩
  snow.visible = snow.material.opacity > 0.02;
  if (snow.visible) {
    snow.position.set(me.pos.x, me.pos.y, me.pos.z);
    for (let i = 0; i < SN; i++) { snowP[i * 3 + 1] -= dt * 3; snowP[i * 3] += Math.sin(T + i) * dt * 0.4; if (snowP[i * 3 + 1] < 0) snowP[i * 3 + 1] = 30; }
    snowG.attributes.position.needsUpdate = true;
  }
  if ((miniT += dt) > 0.2) { miniT = 0; drawMini(); }
  updateFriends(dt);
  if ($('#meEmo').classList.contains('pop')) { V.copy(me.pos); V.y += [2.0, 1.75, 1.45][MY.body]; V.project(camera); $('#meEmo').style.transform = `translate(${(V.x * 0.5 + 0.5) * innerWidth}px, ${(-V.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`; }
  const np = me.inHome ? HOME.door : me.pos;   // 집 안에 있으면 친구에게는 문 앞으로 보여요
  net.send({ n: myName, x: +np.x.toFixed(2), z: +np.z.toFixed(2), y: +np.y.toFixed(1), r: +me.g.rotation.y.toFixed(1), m: moving ? 1 : 0, k: me.riding ? 1 : 0, l: MY.look, g: MY.g === 'm' ? 1 : 0, h: MY.hat, hc: MY.hair, a: MY.acc, b: MY.body, c: Math.max(0, CAMERAS.findIndex((c) => c.id === MY.cam)), p: shots, w: waves, s: sitting ? 1 : 0, e: emoI, ec: emoN }, performance.now());
  // 소리: 구역 · 물가(강 · 바다) 가까움
  if ((frame.st = (frame.st || 0) + dt) > 0.5) { frame.st = 0; const rv = riverNear(me.pos.x, me.pos.z), w = Math.max(rv.i >= 0 ? 1 - rv.d / 30 : 0, me.pos.y < 6 ? 1 - me.pos.y / 6 : 0); snd.setPlace({ seoul: 'village', river: 'village', wetland: 'village', field: 'arctic', cheorwon: 'arctic', gangwon: 'arctic', north: 'arctic' }[z0] || 'sea', Math.max(0, w)); }
  if (mode === 'photo') updatePhoto(dt);
  snd.night = tod.night; if ($('#tod').textContent !== tod.label) $('#tod').textContent = tod.label;
  updMark(dt);
  const finder = mode === 'photo' && raiseT <= 0;
  if (finder && !withFriends) for (const f of friends.values()) f.st.root.visible = false;   // 사진엔 동물만 (👥 친구도 켜면 같이)
  renderer.render(scene, finder ? fcam : camera);
  if (wantShot && raiseT <= 0) { wantShot = false; shoot(); }   // 사진기를 드는 중에 누르면 다 든 뒤에 찍어요   // 그린 바로 다음에 찍어야 화면이 비지 않아요
  if (!perf.done) { perf.t += dt; perf.n++; if (perf.t > 8) { perf.done = true; const fps = perf.n / perf.t; if (fps < 25 && !LOWQ) { renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() * 0.6)); AUTO_LOW = true; toastMsg('화면을 조금 가볍게 했어요', '설정에서 바꿀 수 있어요'); } else if (fps < 20) { renderer.setPixelRatio(0.75); AUTO_LOW = true; } } }
  requestAnimationFrame(frame);
}
drawMini();
requestAnimationFrame(frame);
$('#loading').classList.add('out');
setTimeout(() => $('#loading').remove(), 900);
window.__world = { season: 2, seenFrom, wx, SPOTS, SEATS, sitDown, me, animals, height, zoneAt, regionAt, camera, controls, VIL, STATIONS, FERRIES, RAIL, net, friends, dex, SET, snd, enterPhoto, evaluate, rideTo, rideFerry, startIce, ICE, go: (k) => landAt(YARD[k].pos) };   // 화면 점검용   // 화면 점검용
