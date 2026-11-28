# 시즌 2 겨울 땅 높이 지도 만들기 (2026-11-28)
# Natural Earth 1:10m 나라 경계(world-atlas@2.0.2 countries-10m.json)의 남한 · 북한 해안선으로 땅을 만들고,
# 백두대간(태백 · 소백) 능선 · 한라산 · 울릉도 · 독도 · 서해 갯벌을 더해 world2/korea.bin 으로 저장해요.
# 사용: python3 tools/build_korea.py <countries-10m.json>
import json, math, sys, struct
SRC = sys.argv[1]
OUT = __file__.replace('tools/build_korea.py', 'world2/korea.bin')
S, CX, CZ = 1.6, 290, 330                      # 투영 단위(경도 1° ≈ 81, 위도 1° = 100) → 게임 m
C36 = math.cos(math.radians(36))
def W(lon, lat): return (((lon - 124.3) * C36 * 100) - CX) * S, (((39.3 - lat) * 100) - CZ) * S
X0, X1, Z0, Z1, ST = -460, 560, -460, 480, 2.5
NX, NZ = int((X1 - X0) / ST) + 1, int((Z1 - Z0) / ST) + 1
t = json.load(open(SRC)); sc, tr = t['transform']['scale'], t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0; p = []
    for dx, dy in a: x += dx; y += dy; p.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
    arcs.append(p)
arc = lambda i: arcs[i] if i >= 0 else arcs[~i][::-1]
def rings(g):
    out = []
    for poly in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]):
        for ring in poly:
            pts = []
            for i in ring: pts += arc(i)
            out.append([W(*q) for q in pts])
    return out
geo = {g.get('id'): g for g in t['objects']['countries']['geometries'] if g.get('id')}
def raster(rs):
    m = bytearray(NX * NZ)
    edges = [(r[i], r[(i + 1) % len(r)]) for r in rs for i in range(len(r))]
    rows = [[] for _ in range(NZ)]
    for (ax, az), (bx, bz) in edges:
        if az == bz: continue
        lo, hi = (az, bz) if az < bz else (bz, az)
        j0, j1 = max(0, math.ceil((lo - Z0) / ST)), min(NZ - 1, math.floor((hi - Z0) / ST))
        for j in range(j0, j1 + 1):
            z = Z0 + j * ST
            if (az <= z < bz) or (bz <= z < az): rows[j].append(ax + (z - az) * (bx - ax) / (bz - az))
    for j, xs in enumerate(rows):
        xs.sort()
        for k in range(0, len(xs) - 1, 2):
            i0, i1 = max(0, math.ceil((xs[k] - X0) / ST)), min(NX - 1, math.floor((xs[k + 1] - X0) / ST))
            for i in range(i0, i1 + 1): m[j * NX + i] = 1
    return m
south, north = raster(rings(geo['410'])), raster(rings(geo['408']))
# 독도 (1:10m 에 없어서 작은 바위섬 둘을 더해요)
for lon, lat, r in [(131.869, 37.241, 4.5), (131.864, 37.243, 3.5)]:
    x, z = W(lon, lat)
    for j in range(NZ):
        for i in range(NX):
            if math.hypot(X0 + i * ST - x, Z0 + j * ST - z) < r: south[j * NX + i] = 1
land = bytearray(a | b for a, b in zip(south, north))
# 해안까지 거리 (모따기 거리 3-4): 땅은 바다까지, 바다는 땅까지
def dist(src, inside):
    INF = 1 << 28; d = [0 if src[k] != inside else INF for k in range(NX * NZ)]
    for j in range(NZ):
        for i in range(NX):
            k = j * NX + i
            if d[k] == 0: continue
            v = d[k]
            if i > 0: v = min(v, d[k - 1] + 3)
            if j > 0:
                v = min(v, d[k - NX] + 3)
                if i > 0: v = min(v, d[k - NX - 1] + 4)
                if i < NX - 1: v = min(v, d[k - NX + 1] + 4)
            d[k] = v
    for j in range(NZ - 1, -1, -1):
        for i in range(NX - 1, -1, -1):
            k = j * NX + i
            v = d[k]
            if i < NX - 1: v = min(v, d[k + 1] + 3)
            if j < NZ - 1:
                v = min(v, d[k + NX] + 3)
                if i < NX - 1: v = min(v, d[k + NX + 1] + 4)
                if i > 0: v = min(v, d[k + NX - 1] + 4)
            d[k] = v
    return [x / 3 * ST for x in d]
dl, ds = dist(land, 1), dist(land, 0)
# 값 노이즈
def hsh(x, z): s = math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - math.floor(s)
def noise(x, z):
    xi, zi = math.floor(x), math.floor(z); xf, zf = x - xi, z - zi
    u, v = xf * xf * (3 - 2 * xf), zf * zf * (3 - 2 * zf)
    a = hsh(xi, zi) + (hsh(xi + 1, zi) - hsh(xi, zi)) * u; b = hsh(xi, zi + 1) + (hsh(xi + 1, zi + 1) - hsh(xi, zi + 1)) * u
    return (a + (b - a) * v) * 2 - 1
fbm = lambda x, z: noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3) * 0.17
# 백두대간: 태백 · 소백 능선 (경도, 위도, 높이)
RIDGES = [
  [(127.9, 38.75, 60), (128.3, 38.4, 74), (128.47, 38.12, 82), (128.6, 37.8, 76), (128.85, 37.45, 70), (128.95, 37.12, 72), (129.1, 36.7, 58), (129.05, 36.2, 46), (129.15, 35.7, 38)],
  [(128.95, 37.12, 40), (128.5, 36.95, 30), (128.1, 36.75, 22), (127.85, 36.55, 18), (127.75, 36.0, 22), (127.73, 35.33, 30), (127.9, 35.2, 16)],   # 소백: 낮게 (2026-11-28 문쌤: 백두대간 능선만 높게)
  [(127.62, 38.22, 28), (127.75, 38.0, 44), (128.0, 37.7, 52), (128.4, 37.45, 50)],
  [(126.9, 35.15, 8), (126.9, 34.9, 7)],
  [(126.53, 33.36, 20)],                                   # 한라산 (2026-11-28 문쌤: 제주는 완만하게)
  [(130.87, 37.5, 7)],                                     # 울릉도 성인봉 (낮고 완만하게)
]
segs = []
for r in RIDGES:
    pts = [(*W(lo, la), h) for lo, la, h in r]
    if len(pts) == 1: segs.append((pts[0], pts[0]))
    for a, b in zip(pts, pts[1:]): segs.append((a, b))
SIG = 36.0
JX = W(126.53, 33.36)[0]   # 한라산은 넓고 낮게 (방패 모양 화산)
SX, SZ = W(128.45, 38.1)   # 설악역 둘레는 능선을 낮춰 평평한 골짜기로
def ridge(x, z):
    best = 0.0
    for (ax, az, ah), (bx, bz, bh) in segs:
        dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz
        u = 0 if L2 == 0 else max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L2))
        px, pz = ax + dx * u, az + dz * u; d = math.hypot(x - px, z - pz)
        sig = SIG * (0.55 if L2 == 0 and ah < 30 and abs(ax - JX) > 1 else 0.85 if L2 == 0 else 1)
        if d < sig * 3: best = max(best, (ah + (bh - ah) * u) * math.exp(-(d / sig) ** 2))
    k = math.hypot(x - SX, z - SZ); f = 0.12 if k < 45 else 0.12 + 0.88 * min(1, (k - 45) / 70)
    return best * f
WEST = lambda lon, lat: lon < 126.95 or (lat < 35.1 and lon < 127.9)   # 서해 · 남서해: 넓은 갯벌, 얕은 바다
hb = bytearray(NX * NZ); fl = bytearray(NX * NZ)
for j in range(NZ):
    z = Z0 + j * ST
    for i in range(NX):
        x = X0 + i * ST; k = j * NX + i
        lat = 39.3 - (z / S + CZ) / 100; lon = 124.3 + (x / S + CX) / 100 / C36
        n = fbm(x * 0.018, z * 0.018)
        if land[k]:
            jeju = lat < 33.7
            d = dl[k]; h = 1.6 + min(d, 10) * (0.12 if jeju else 0.2) + (0.8 if jeju else 0.9) * n * min(1, d / 18) + ridge(x, z) * (0.82 + 0.25 * fbm(x * 0.03 + 5, z * 0.03))
            if north[k] and not south[k]: h += 2 + 2 * n
            f = 1 if south[k] else 2
        else:
            d = ds[k]
            if WEST(lon, lat) and d < 9: h = 0.95 + 0.25 * n - d * 0.015; f = 4
            elif WEST(lon, lat): h = max(-9.0, 0.8 - (d - 9) * 0.22)
            else: h = max(-14.0, -0.6 - d * 0.55)
            f = 4 if (WEST(lon, lat) and d < 9) else 0
        h = max(-16.0, min(111.0, h))
        hb[k] = int(round((h + 16) * 2)); fl[k] = f
open(OUT, 'wb').write(struct.pack('<4sHHffff', b'KR01', NX, NZ, X0, Z0, ST, S) + bytes(hb) + bytes(fl))
pts = {n: [round(v, 1) for v in W(lo, la)] for n, lo, la in [('서울', 126.98, 37.57), ('철원', 127.31, 38.15), ('화천', 127.71, 38.11), ('설악', 128.47, 38.12), ('강릉', 128.9, 37.75), ('영덕', 129.37, 36.42), ('우포', 128.42, 35.55), ('순천만', 127.5, 34.88), ('목포', 126.39, 34.81), ('서천', 126.7, 36.02), ('천수만', 126.4, 36.6), ('강화', 126.45, 37.7), ('제주', 126.53, 33.45), ('백령도', 124.69, 37.96), ('울릉도', 130.87, 37.5), ('독도', 131.87, 37.24)]}
print(NX, NZ, sum(south), sum(north), len(open(OUT, 'rb').read())); print(json.dumps(pts, ensure_ascii=False))
