# 시즌 2 도감 실제 사진 받기 (2026-11-28)
# 위키미디어 공용에서 학명으로 찾아 퍼블릭 도메인 · CC0 · CC BY 사진만 (BY-SA · NC 는 빼요). 가로 480px 로 world2/dex/<id>.jpg,
# 찍은 사람 · 라이선스 · 원본 주소는 world2/dexphotos2.js 에. 사용: python3 tools/fetch_dex2.py
import json, os, re, subprocess, sys, time, urllib.parse, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'world2', 'dex'); os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'SnapzooDexFetcher/1.0 (educational animal photo game)'}
Q = {
 'k_magpie': ['Pica serica', 'Pica pica'], 'k_sparrow': ['Passer montanus'], 'k_mandarin': ['Aix galericulata male'], 'k_mallard': ['Anas platyrhynchos male'], 'k_jindo': ['Korean Jindo dog'],
 'k_tit': ['Parus minor'], 'k_bulbul': ['Hypsipetes amaurotis'], 'k_cat': ['Felis catus street cat'],
 'k_shiri': ['Coreoleuciscus splendidus'], 'k_eoreumchi': ['Hemibarbus mylodon'], 'k_kkeokji': ['Coreoperca herzi'], 'k_beodeulchi': ['Rhynchocypris oxycephalus'], 'k_yeolmok': ['Brachymystax lenok'],
 'k_sancheon': ['Oncorhynchus masou'], 'k_otter': ['Lutra lutra'], 'k_goosander': ['Mergus merganser'], 'k_heron': ['Ardea cinerea'], 'k_spotbill': ['Anas zonorhyncha'], 'k_mandarinfish': ['Siniperca scherzeri', 'Siniperca'], 'k_carp': ['Cyprinus carpio'],
 'k_crane': ['Grus japonensis'], 'k_whitenaped': ['Grus vipio'], 'k_vulture': ['Aegypius monachus'], 'k_whitefronted': ['Anser albifrons'], 'k_beangoose': ['Anser fabalis'], 'k_waterdeer': ['Hydropotes inermis'],
 'k_hare': ['Lepus coreanus', 'Lepus mandshuricus', 'Lepus timidus'], 'k_wteagle': ['Haliaeetus albicilla'], 'k_pheasant': ['Phasianus colchicus male'],
 'k_goral': ['Naemorhedus caudatus', 'Naemorhedus'], 'k_flyingsq': ['Pteromys volans'], 'k_marten': ['Martes flavigula'], 'k_leopardcat': ['Prionailurus bengalensis'], 'k_eagleowl': ['Bubo bubo'], 'k_woodpecker': ['Dendrocopos major'],
 'k_badger': ['Meles leucurus', 'Meles meles'], 'k_redsquirrel': ['Sciurus vulgaris'], 'k_musk': ['Moschus moschiferus'], 'k_crow': ['Corvus macrorhynchos'],
 'k_blacktailgull': ['Larus crassirostris'], 'k_furseal': ['Callorhinus ursinus'], 'k_snowcrab': ['Chionoecetes opilio'], 'k_octopus': ['Enteroctopus dofleini', 'Octopus vulgaris'], 'k_pollock': ['Gadus chalcogrammus'],
 'k_sandfish': ['Arctoscopus japonicus'], 'k_sandlance': ['Hypoptychus dybowskii', 'Ammodytes personatus'], 'k_mackerel': ['Scomber japonicus'], 'k_cod': ['Gadus macrocephalus'], 'k_saury': ['Cololabis saira'],
 'k_flounder': ['Pseudopleuronectes herzensteini', 'Pleuronectes platessa'], 'k_urchin': ['Strongylocentrotus intermedius', 'Strongylocentrotus'], 'k_seacucumber': ['Apostichopus japonicus'],
 'k_harlequin': ['Histrionicus histrionicus'], 'k_ancientmurrelet': ['Synthliboramphus antiquus'], 'k_squid': ['Todarodes pacificus'], 'k_blackpigeon': ['Columba janthina'], 'k_shearwater': ['Calonectris leucomelas'],
 'k_whooper': ['Cygnus cygnus'], 'k_ibis': ['Nipponia nippon'], 'k_stork': ['Ciconia boyciana'], 'k_namsaeng': ['Mauremys reevesii'], 'k_goldfrog': ['Pelophylax chosenicus', 'Pelophylax plancyi'], 'k_spoonbill': ['Platalea leucorodia'],
 'k_egret2': ['Ardea alba'], 'k_turtledove': ['Streptopelia orientalis'], 'k_raccoondog': ['Nyctereutes procyonoides'], 'k_weasel': ['Mustela sibirica'], 'k_mole': ['Mogera robusta', 'Mogera'], 'k_hawk': ['Accipiter gentilis'], 'k_vole': ['Apodemus agrarius'],
 'k_hooded': ['Grus monacha'], 'k_mudskipper': ['Boleophthalmus pectinirostris'], 'k_porpoise': ['Neophocaena asiaeorientalis', 'Neophocaena'], 'k_loggerhead': ['Caretta caretta'], 'k_bluecrab': ['Portunus trituberculatus'],
 'k_oystercatcher': ['Haematopus ostralegus'], 'k_sentinelcrab': ['Tubuca arcuata', 'Uca arcuata'], 'k_rockfish': ['Sebastes schlegelii'], 'k_seahorse': ['Hippocampus haema', 'Hippocampus coronatus', 'Hippocampus kuda'], 'k_shelduck': ['Tadorna tadorna'],
 'k_bfspoonbill': ['Platalea minor'], 'k_baikal': ['Sibirionetta formosa', 'Anas formosa'], 'k_mudhopper': ['Periophthalmus modestus'], 'k_spottedseal': ['Phoca largha'], 'k_mudcrab': ['Macrophthalmus japonicus'], 'k_curlew': ['Numenius arquata'],
 'k_fiddler': ['Austruca lactea', 'Uca lactea'], 'k_mullet': ['Mugil cephalus'], 'k_saundersgull': ['Chroicocephalus saundersi', 'Saundersilarus saundersi'], 'k_dunlin': ['Calidris alpina'], 'k_clam': ['Meretrix lusoria', 'Meretrix'],
 'k_roe': ['Capreolus pygargus'], 'k_dolphin': ['Tursiops aduncus'], 'k_damsel': ['Chromis notata'], 'k_amberjack': ['Seriola quinqueradiata'], 'k_whiteeye': ['Zosterops japonicus'],
 'k_pony': ['Jeju horse'], 'k_blackpig': ['Jeju black pig'], 'k_parrotbeak': ['Oplegnathus fasciatus'], 'k_hairtail': ['Trichiurus lepturus'], 'k_kentish': ['Charadrius alexandrinus'], 'k_hermit': ['Pagurus hermit crab'],
 'k_flatfish': ['Paralichthys olivaceus'], 'k_webfoot': ['Amphioctopus fangsiao', 'Octopus ocellatus'], 'k_croaker': ['Larimichthys polyactis'], 'k_gizzard': ['Konosirus punctatus'], 'k_spanish': ['Scomberomorus niphonius'], 'k_cuttle': ['Sepia esculenta', 'Sepia officinalis'],
}
Q.update({'k_cat': ['cat Felis catus', 'tabby cat'], 'k_eoreumchi': ['Hemibarbus mylodon', 'Hemibarbus'], 'k_kkeokji': ['Coreoperca herzi', 'Coreoperca'], 'k_heron': ['Grey heron Ardea cinerea', 'Ardea cinerea standing'],
 'k_vulture': ['Cinereous vulture', 'Aegypius monachus flying'], 'k_wteagle': ['White-tailed eagle', 'Haliaeetus albicilla adult'], 'k_crow': ['Large-billed crow', 'Corvus macrorhynchos japonensis'],
 'k_whooper': ['Whooper swan', 'Cygnus cygnus swimming'], 'k_goldfrog': ['Pelophylax chosenicus', 'Pelophylax nigromaculatus', 'Pelophylax'], 'k_turtledove': ['Oriental turtle dove', 'Streptopelia orientalis orii'],
 'k_rockfish': ['Sebastes schlegelii', 'Sebastes'], 'k_flatfish': ['Bastard halibut Paralichthys olivaceus aquarium', 'Paralichthys olivaceus swimming', 'Paralichthys lethostigma'], 'k_croaker': ['Larimichthys polyactis museum', 'Larimichthys crocea', 'Pseudosciaena'], 'k_goldfrog': ['Pelophylax nigromaculatus', 'Pelophylax plancyi'], 'k_mudcrab': ['Macrophthalmus japonicus', 'Macrophthalmus'], 'k_whiteeye': ['Warbling white-eye', 'Zosterops simplex', 'Zosterops japonicus japonicus']})
OKLIC = re.compile(r'^(public domain|pd.*|cc0.*|cc by \d(\.\d)?.*)$', re.I)
def api(**p):
    p.update(format='json'); u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(p)
    for k in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30))
        except Exception: time.sleep(2 + k * 3)
    return {}
def clean(html): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html or '')).strip()[:80] or 'unknown'
def find(q):
    r = api(action='query', generator='search', gsrsearch=f'{q} filetype:bitmap', gsrnamespace=6, gsrlimit=40, prop='imageinfo', iiprop='url|extmetadata|size|mime', iiurlwidth=480)
    pages = sorted((r.get('query', {}).get('pages', {}) or {}).values(), key=lambda p: p.get('index', 99))
    for p in pages:
        ii = (p.get('imageinfo') or [{}])[0]; md = ii.get('extmetadata', {})
        lic = (md.get('LicenseShortName', {}) or {}).get('value', '')
        if not OKLIC.match(lic.strip()) or 'SA' in lic.upper() or 'NC' in lic.upper(): continue
        if ii.get('mime') not in ('image/jpeg', 'image/png') or ii.get('width', 0) < 500: continue
        return {'thumb': ii.get('thumburl'), 'by': clean((md.get('Artist') or {}).get('value')), 'license': lic.strip(), 'link': ii.get('descriptionurl')}
    return None
done = {}
old = os.path.join(ROOT, 'world2', 'dexphotos2.js')
if os.path.exists(old):
    done = json.loads(open(old).read().split('=', 1)[1].rstrip().rstrip(';'))
for id_, qs in Q.items():
    if id_ in done and os.path.exists(os.path.join(OUT, id_ + '.jpg')): continue
    got = None
    for q in qs:
        got = find(q)
        if got: break
        time.sleep(0.5)
    if not got: print('없음', id_, qs); continue
    raw = os.path.join(OUT, id_ + '.raw')
    try:
        open(raw, 'wb').write(urllib.request.urlopen(urllib.request.Request(got['thumb'], headers=UA), timeout=60).read())
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '480', raw, '--out', os.path.join(OUT, id_ + '.jpg')], check=True, capture_output=True)
    finally:
        if os.path.exists(raw): os.remove(raw)
    done[id_] = {'src': f'../world2/dex/{id_}.jpg', 'by': got['by'], 'license': got['license'], 'link': got['link']}
    print('받음', id_, got['license'], got['link'][-60:]); time.sleep(0.6)
open(old, 'w').write('// 시즌 2 도감의 진짜 동물 사진: 위키미디어 공용의 퍼블릭 도메인 · CC0 · CC BY 사진만 (tools/fetch_dex2.py)\nexport const DEX_PHOTOS2 = ' + json.dumps(done, ensure_ascii=False, indent=1) + ';\n')
print(len(done), '/', len(Q))
