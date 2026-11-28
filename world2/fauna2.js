// 스냅주 시즌 2 · 우리나라 겨울 식구 (2026-11-28)
// 아쿠아리움 · 민물고기 전시관 · 생태체험관에서 만나는 우리 동물을 시즌 1과 같은 틀(world/fauna.js)로 빚어요.
// 사람을 해치는 동물(반달가슴곰 · 멧돼지 · 독사 · 해파리 · 상어)은 넣지 않아요. 도감 id 는 모두 k_ 로 시작해 시즌 1과 섞이지 않아요.
import { SPECIES } from '../world/zoo3d.js?v=20261128e';
import { Q, critter, bird, turtle, frog, crab, starfish, octopus, swimBody, fishSchool, horns } from '../world/fauna.js?v=20261128e';

const crane = (c, neck, head, face, o = {}) => () => bird({ size: 0.52, legL: 0.78, c, wing: '#2a2a2c', tail: 'short', tailC: '#2a2a2c', neckL: 0.46, neckR: 0.08, sNeck: false, neckC: neck, headC: head, headR: 0.18, comb: face, beak: 'cone', beakC: '#7a8a6a', legC: '#3a3a3a', legR: 0.03, peck: true, ...o });
const duck = (c, wing, head, beakC = '#3a3a3a', size = 0.3) => () => bird({ size, legL: 0.05, c, wing, beak: 'duck', beakC, neckL: 0.12, neckR: 0.13, neckC: head, headC: head, waddle: true, tail: 'short', legR: 0.04, bl: 1.35, bh: 0.8, bw: 1.05, legC: '#e8a03a' });

Object.assign(SPECIES, {
  // 🏯 서울 한옥 마을
  k_magpie: () => bird({ size: 0.24, legL: 0.06, c: '#1e2226', belly: '#f6f6f2', wing: '#2a3a5a', tail: 'long', tailC: '#1e2a3a', neckL: 0.04, beak: 'cone', beakC: '#1e1e1e', legC: '#2a2a2a', legR: 0.04, peck: true }),
  k_sparrow: () => SPECIES.sparrow(),
  k_mandarin: duck('#e8853a', '#5a4a6a', '#3a6a5a', '#d8382e', 0.27),
  k_mallard: duck('#a8a49a', '#6a6a62', '#1e6a4a', '#e8c83a'),
  k_jindo: Q('k_jindo', ['#f3ead8', '#fbf7ee', '#e2d2b8'], 0.8, 0.54, { bodyH: 0.3, neckA: 0.85, neckL: 0.14, mane: 0.03, headA: 0.3, headL: 0.18, headR: 0.095, earW: 0.055, earL: 0.1, earOut: 0.12, earIn: '#efc8b8', tailL: 0.3, tailR: 0.075, tailA: 3.1, legR: 0.03, hoof: 0.034, hoofC: '#f3ead8', graze: 0.2 }),   // 2026-11-28 다시: 쫑긋 귀 · 말린 꼬리
  // 🏞 한강 · 북한강 (민물)
  k_shiri: () => fishSchool({ cols: ['#e8c84a', '#8a5aa8'], n: 6, fin: '#f2e6a0', stripe: '#6a3a8a' }),
  k_eoreumchi: () => swimBody({ size: 0.34, c: '#b8b8a8', belly: '#ecebe2' }),
  k_kkeokji: () => swimBody({ size: 0.26, c: '#6a5a3a', belly: '#c8b88a' }),
  k_beodeulchi: () => fishSchool({ cols: ['#9a8a6a', '#b8a88a'], n: 8, fin: '#d8c8a8', stripe: '#5a4a3a' }),
  k_yeolmok: () => swimBody({ size: 0.42, c: '#8a6a5a', belly: '#e8c8b8' }),
  k_sancheon: () => swimBody({ size: 0.32, c: '#6a7a8a', belly: '#f0d8c8' }),
  k_otter: () => SPECIES.otter(),
  k_goosander: () => bird({ size: 0.3, legL: 0.05, c: '#f6f4ee', wing: '#2a2e32', beak: 'cone', beakC: '#d8382e', neckL: 0.1, neckR: 0.12, neckC: '#1e4a3a', headC: '#1e4a3a', waddle: true, tail: 'short', legC: '#e85a2a', bl: 1.4, bh: 0.8 }),
  k_heron: () => bird({ size: 0.36, legL: 0.42, c: '#9aa2aa', wing: '#7a828a', neckL: 0.26, neckR: 0.06, sNeck: true, neckC: '#e8eae8', headC: '#f2f2f0', crest: '#2a2a2a', beak: 'cone', beakC: '#e8c83a', legC: '#c8b07a', legR: 0.03, peck: true }),
  // ❄ 철원 두루미 들판
  k_crane: crane('#fbfaf6', '#262628', '#f6f6f2', '#d8382e'),
  k_whitenaped: crane('#7a828c', '#4a5058', '#f6f6f2', '#d84a3a', { neckR: 0.085, face: '#d84a3a', legC: '#e8a8a0' }),   // 2026-11-28: 목 앞 진회색 · 굵고 곧게
  k_vulture: () => bird({ size: 0.72, legL: 0.16, c: '#3a3230', wing: '#2a2422', tail: 'short', tailC: '#2a2422', neckL: 0.16, neckR: 0.08, neckC: '#8a7a70', headC: '#8a7a70', headR: 0.2, beak: 'hook', beakC: '#2a2422', legC: '#b8b0a0', legR: 0.05 }),
  k_whitefronted: () => bird({ size: 0.4, legL: 0.13, c: '#8a7a6a', belly: '#c8b8a4', wing: '#6a5e52', face: '#f6f2ea', neckL: 0.2, neckR: 0.09, beak: 'cone', beakC: '#e8a0a0', legC: '#e8a03a', peck: true, waddle: true }),
  k_beangoose: () => bird({ size: 0.46, legL: 0.15, c: '#6a5e52', belly: '#b8aa98', wing: '#4e443a', neckL: 0.24, neckR: 0.09, neckC: '#4e443a', headC: '#4e443a', beak: 'cone', beakC: '#2a2622', legC: '#e8a03a', peck: true, waddle: true }),
  k_waterdeer: Q('k_waterdeer', ['#a8865a', '#d8c4a0', '#3a2e28'], 0.95, 0.56, { neckA: 0.7, neckL: 0.24, headA: 0.55, headL: 0.24, headR: 0.08, earW: 0.06, earL: 0.1, earOut: 0.9, earIn: '#e8d0b0', tailL: 0.06, legR: 0.026, hoof: 0.04, graze: 0.9,
    horn: horns('#f6f0e0', (s, r, l) => [[s * r * 0.35, -r * 0.5, l * 0.55], [s * r * 0.4, -r * 1.3, l * 0.6]]) }),
  k_hare: () => critter({ L: 0.32, c: '#9a7a5a', belly: '#e8dccb', ears: 'long', tail: 'puff', earIn: '#e8c8b8' }),
  // 🏔 백두대간 눈 산골
  k_goral: Q('k_goral', ['#7a746a', '#cfc8bc', '#2a2624'], 0.95, 0.7, { bodyH: 0.46, neckA: 0.7, neckL: 0.22, mane: 0.05, headA: 0.6, headL: 0.24, headR: 0.08, earW: 0.04, earL: 0.08, earOut: 1.0, tailL: 0.1, legR: 0.035, hoof: 0.05, graze: 0.8,
    horn: horns('#2a2624', (s, r) => [[s * r * 0.3, r * 0.8, -r * 0.2], [s * r * 0.4, r * 1.9, -r * 1.2], [s * r * 0.42, r * 2.2, -r * 2.0]]) }),
  k_flyingsq: () => critter({ L: 0.17, c: '#b8b4ac', belly: '#f2efe8', ears: 'round', tail: 'bushy', bigEye: 1.7, feet: '#9a968e' }),
  k_marten: Q('k_marten', ['#5a3e2a', '#f2c84a', '#2a1e18'], 0.72, 0.26, { bodyH: 0.22, neckA: 1.0, neckL: 0.1, headA: 0.2, headL: 0.13, headR: 0.06, earW: 0.035, earL: 0.04, earOut: 0.4, earIn: '#e8c8a8', tailL: 0.42, tailR: 0.05, tailA: 1.8, legR: 0.02, hoofC: '#2a1e18', graze: 0 },
    `vec3 c=C0; if(reg<0.5 && T.z>0.25 && R.y<0.0) c=C1; if(reg>0.5&&reg<1.5&&R.y<0.0) c=C1; if(reg>2.5) c=C2; return c;`),
  k_leopardcat: Q('k_leopardcat', ['#b89a6a', '#efe4cf', '#4a3a2a'], 0.6, 0.32, { neckA: 1.05, neckL: 0.06, headA: 0.15, headL: 0.12, headR: 0.065, earW: 0.035, earL: 0.05, earOut: 0.25, earIn: '#f2d8c0', tailL: 0.3, tailA: 1.4, legR: 0.02, hoof: 0.02, hoofC: '#b89a6a', graze: 0 },
    `vec3 c=C0; if(reg<0.5 && fract(T.x*11.0+T.z*3.0)<0.22) c=C2; if((reg<0.5||(reg>1.5&&reg<2.5)) && T.z<-0.35) c=C1; return c;`),
  k_eagleowl: () => bird({ size: 0.44, legL: 0.04, c: '#8a6a4a', belly: '#d8b88a', wing: '#6a4e34', neckL: 0.02, headR: 0.3, beak: 'hook', beakC: '#3a3232', tufts: true, face: '#c8a87a', legC: '#c8a87a', legR: 0.06 }),
  k_woodpecker: () => bird({ size: 0.17, legL: 0.03, c: '#1e1e22', belly: '#f6f6f2', wing: '#f2f2ee', tail: 'long', tailC: '#1e1e22', neckL: 0.03, crest: '#d8382e', beak: 'cone', beakC: '#2a2a2a', legC: '#5a5a5a', legR: 0.04, peck: true }),
  // 🌊 동해 바닷가 · 항구
  k_blacktailgull: () => bird({ size: 0.27, legL: 0.08, c: '#f6f6f2', wing: '#5a626a', tail: 'short', tailC: '#1e1e1e', neckL: 0.04, beak: 'cone', beakC: '#e8c83a', legC: '#e8c83a', peck: true }),
  k_furseal: () => swimBody({ size: 0.95, c: '#4a3e36', belly: '#7a6a5a', lie: true, whiskers: '#9a8a7a' }),
  k_snowcrab: () => crab({ size: 0.3, c: '#c8603a' }),
  k_octopus: () => octopus({ size: 0.42, c: '#b85a4a' }),
  k_pollock: () => fishSchool({ cols: ['#8a8070', '#a89a88'], n: 8, fin: '#c8bcaa', stripe: '#6a6050' }),
  k_sandfish: () => fishSchool({ cols: ['#b8b0a0', '#d8cfbf'], n: 8, fin: '#e8e0d0', stripe: '#8a826e' }),
  k_sandlance: () => fishSchool({ cols: ['#c8d0d8', '#e0e6ea'], n: 11, fin: '#e8eef2', stripe: '#8a9aa8' }),
  // 🦢 우포 · 주남 늪
  k_whooper: () => bird({ size: 0.6, legL: 0.12, c: '#fbfaf6', wing: '#f2f0ea', neckL: 0.6, neckR: 0.07, sNeck: true, headR: 0.17, beak: 'duck', beakC: '#f2d23a', tail: 'short', legC: '#2a2a2a', waddle: true, bl: 1.3 }),
  k_ibis: () => bird({ size: 0.42, legL: 0.28, c: '#f6ece8', wing: '#f2b8a8', neckL: 0.18, neckR: 0.08, face: '#d8382e', crest: '#f2e2dc', beak: 'bend', beakC: '#2a2222', legC: '#d84a3a', legR: 0.03, peck: true }),
  k_stork: () => bird({ size: 0.6, legL: 0.72, c: '#fbfaf6', wing: '#1e1e1e', tail: 'short', tailC: '#fbfaf6', neckL: 0.32, neckR: 0.08, headR: 0.17, beak: 'cone', beakC: '#2a2222', legC: '#d8483a', legR: 0.035, peck: true }),
  k_namsaeng: () => turtle({ size: 0.3, shell: '#4a4a32', plate: '#6a6a42', skin: '#5a6a4a' }),
  k_goldfrog: () => frog({ size: 0.11, c: '#7aa84a', belly: '#f2e6a0', eyeC: '#c8a03a', foot: '#9ac85a' }),
  k_spoonbill: () => bird({ size: 0.46, legL: 0.38, c: '#fbfaf6', wing: '#f2f0ea', neckL: 0.2, neckR: 0.08, beak: 'duck', beakC: '#e8c83a', legC: '#2a2a2a', legR: 0.03, peck: true }),
  // 🌾 남해 · 순천만
  k_hooded: crane('#4a4e56', '#f6f6f2', '#f6f6f2', '#d8382e'),
  k_mudskipper: () => frog({ size: 0.14, c: '#6a7a6a', belly: '#d8d8c8', eyeC: '#2a2a2a', foot: '#7a8a7a' }),
  k_porpoise: () => swimBody({ size: 1.1, c: '#9aa2aa', belly: '#d8dcdc' }),
  k_loggerhead: () => turtle({ size: 0.8, shell: '#8a5a3a', plate: '#a8784a', skin: '#a88a6a', sea: true }),
  k_bluecrab: () => crab({ size: 0.22, c: '#4a5a8a' }),
  k_oystercatcher: () => bird({ size: 0.24, legL: 0.1, c: '#1e1e1e', belly: '#f6f6f2', wing: '#1e1e1e', neckL: 0.04, beak: 'cone', beakC: '#e85a2a', legC: '#e8b8a8', peck: true }),
  // 🪨 서해 갯벌
  k_bfspoonbill: () => bird({ size: 0.44, legL: 0.38, c: '#fbfaf6', wing: '#f2f0ea', neckL: 0.2, neckR: 0.08, face: '#2a2a2a', beak: 'duck', beakC: '#2a2222', legC: '#2a2a2a', legR: 0.03, peck: true }),
  k_baikal: duck('#8a6a4a', '#6a5a4a', '#2e6a4a', '#2a2a2a', 0.26),
  k_mudhopper: () => frog({ size: 0.1, c: '#8a8a7a', belly: '#d8d4c8', eyeC: '#2a2a2a', foot: '#9a9a8a' }),
  k_spottedseal: () => swimBody({ size: 1.0, c: '#a8a8a0', belly: '#d8d8d0', lie: true, whiskers: '#c8c8c0' }),
  k_mudcrab: () => crab({ size: 0.14, c: '#7a6a4a' }),
  k_curlew: () => bird({ size: 0.34, legL: 0.3, c: '#9a7a5a', belly: '#d8c8a8', wing: '#7a5e44', neckL: 0.14, beak: 'bend', beakC: '#3a2e24', legC: '#6a6a6a', legR: 0.03, peck: true }),
  // 🌋 제주
  k_roe: Q('k_roe', ['#8a6a4a', '#f2ece0', '#2a2422'], 1.05, 0.78, { neckA: 0.65, neckL: 0.3, headA: 0.6, headL: 0.26, headR: 0.085, earW: 0.07, earL: 0.12, earOut: 0.8, earIn: '#f2e2d0', tailL: 0.04, legR: 0.03, hoof: 0.045, graze: 0.9,
    horn: horns('#c8b48a', (s, r) => [[s * r * 0.3, r * 0.8, -r * 0.1], [s * r * 0.5, r * 2.6, -r * 0.4], [s * r * 0.45, r * 3.2, r * 0.3]]) },
    `vec3 c=C0; if(reg<0.5 && T.z<-0.6) c=C1; if(reg>2.5) c=C2; return c;`),
  k_damsel: () => fishSchool({ cols: ['#4a5a6a', '#6a7a8a'], n: 10, fin: '#8a9aa8', stripe: '#c8d4dc' }),
  k_amberjack: () => fishSchool({ cols: ['#c8d0d8', '#9aa8b4'], n: 6, fin: '#e8d84a', stripe: '#e8d84a' }),
  k_whiteeye: () => bird({ size: 0.11, legL: 0.03, c: '#8aa84a', belly: '#e8e6c8', wing: '#6a8a3a', neckL: 0.02, face: '#f6f6f2', beak: 'cone', beakC: '#3a3a3a', legC: '#6a6a6a', legR: 0.05 }),
  // 🏝 울릉도 · 독도
  k_blackpigeon: () => bird({ size: 0.3, legL: 0.05, c: '#2a2e2a', wing: '#1e2420', neckC: '#3a4a3a', neckL: 0.06, beak: 'cone', beakC: '#4a6a8a', legC: '#d8483a', legR: 0.04, peck: true, waddle: true }),
  k_shearwater: () => bird({ size: 0.28, legL: 0.05, c: '#6a5a4e', belly: '#f6f2ea', wing: '#4e4238', face: '#f6f2ea', neckL: 0.04, beak: 'hook', beakC: '#c8b8a8', legC: '#e8c8b8' }),
  k_dolphin: () => SPECIES.dolphin(),
});

// 도감 · 배치 목록: [구역, id, 이름, 무리 수, 무리당 마리, 크기, 움직임(walk · swim · still · shore · bank · jump), 빠르기]
export const ROSTER = [
  ['seoul', 'k_magpie', '까치', 2, 2, 1, 'walk', 1.2], ['seoul', 'k_sparrow', '참새', 2, 4, 1, 'walk', 1.2], ['seoul', 'k_mandarin', '원앙', 2, 2, 1, 'walk', 0.6],
  ['seoul', 'k_mallard', '청둥오리', 2, 3, 1, 'walk', 0.7], ['seoul', 'k_jindo', '진돗개', 2, 1, 1, 'walk', 1.5],
  ['river', 'k_shiri', '쉬리', 2, 1, 1, 'swim', 0.8], ['river', 'k_eoreumchi', '어름치', 2, 2, 1, 'swim', 0.6], ['river', 'k_kkeokji', '꺽지', 2, 2, 1, 'swim', 0.5],
  ['river', 'k_beodeulchi', '버들치 떼', 2, 1, 1, 'swim', 0.9], ['river', 'k_yeolmok', '열목어', 2, 2, 1, 'swim', 0.6], ['river', 'k_sancheon', '산천어', 2, 2, 1, 'swim', 0.7],
  ['river', 'k_otter', '수달', 2, 2, 1, 'swim', 0.8], ['river', 'k_goosander', '비오리', 2, 2, 1, 'bank', 0.5], ['river', 'k_heron', '왜가리', 2, 1, 1, 'bank', 0.4],
  ['cheorwon', 'k_crane', '두루미', 3, 2, 1.1, 'walk', 0.6], ['cheorwon', 'k_whitenaped', '재두루미', 3, 2, 1.1, 'walk', 0.6], ['cheorwon', 'k_vulture', '독수리', 2, 2, 1, 'still', 0],
  ['cheorwon', 'k_whitefronted', '쇠기러기', 2, 4, 1, 'walk', 0.7], ['cheorwon', 'k_beangoose', '큰기러기', 2, 3, 1, 'walk', 0.7], ['cheorwon', 'k_waterdeer', '고라니', 2, 2, 1, 'walk', 1.6],
  ['cheorwon', 'k_hare', '멧토끼', 2, 2, 1, 'walk', 1.5],
  ['gangwon', 'k_goral', '산양', 3, 2, 1, 'walk', 1.0], ['gangwon', 'k_flyingsq', '하늘다람쥐', 2, 2, 1.4, 'walk', 1.4], ['gangwon', 'k_marten', '담비', 2, 2, 1, 'walk', 1.6],
  ['gangwon', 'k_leopardcat', '삵', 2, 1, 1, 'walk', 1.1], ['gangwon', 'k_eagleowl', '수리부엉이', 2, 1, 1, 'still', 0], ['gangwon', 'k_woodpecker', '오색딱다구리', 2, 2, 1.3, 'walk', 0.8],
  ['east', 'k_blacktailgull', '괭이갈매기', 2, 3, 1, 'shore', 1.0], ['east', 'k_furseal', '물개', 2, 2, 1, 'shore', 0.2], ['east', 'k_snowcrab', '대게', 2, 2, 1.2, 'shore', 0.5],
  ['east', 'k_octopus', '문어', 2, 1, 1, 'swim', 0.3], ['east', 'k_pollock', '명태 떼', 2, 1, 1.3, 'swim', 0.8], ['east', 'k_sandfish', '도루묵 떼', 2, 1, 1.2, 'swim', 0.8],
  ['east', 'k_sandlance', '양미리 떼', 2, 1, 1.2, 'swim', 1.0],
  ['wetland', 'k_whooper', '큰고니', 3, 2, 1.1, 'walk', 0.5], ['wetland', 'k_ibis', '따오기', 2, 2, 1, 'walk', 0.6], ['wetland', 'k_stork', '황새', 2, 2, 1.1, 'walk', 0.6],
  ['wetland', 'k_namsaeng', '남생이', 2, 2, 1, 'walk', 0.2], ['wetland', 'k_goldfrog', '금개구리', 2, 3, 1.3, 'walk', 0.6], ['wetland', 'k_spoonbill', '노랑부리저어새', 2, 2, 1, 'walk', 0.5],
  ['south', 'k_hooded', '흑두루미', 3, 2, 1.1, 'walk', 0.6], ['south', 'k_mudskipper', '짱뚱어', 2, 3, 1.3, 'shore', 0.8], ['south', 'k_porpoise', '상괭이', 2, 2, 1, 'swim', 1.0],
  ['south', 'k_loggerhead', '붉은바다거북', 2, 1, 1, 'swim', 0.6], ['south', 'k_bluecrab', '꽃게', 2, 3, 1.2, 'shore', 0.8], ['south', 'k_oystercatcher', '검은머리물떼새', 2, 2, 1, 'shore', 0.9],
  ['west', 'k_bfspoonbill', '저어새', 3, 2, 1, 'shore', 0.5], ['west', 'k_baikal', '가창오리', 3, 4, 1, 'shore', 0.6], ['west', 'k_mudhopper', '말뚝망둥어', 2, 3, 1.3, 'shore', 0.8],
  ['west', 'k_spottedseal', '점박이물범', 2, 2, 1, 'shore', 0.2], ['west', 'k_mudcrab', '칠게', 2, 3, 1.3, 'shore', 0.9], ['west', 'k_curlew', '마도요', 2, 2, 1, 'shore', 0.7],
  ['jeju', 'k_roe', '노루', 3, 2, 1, 'walk', 1.4], ['jeju', 'k_dolphin', '남방큰돌고래', 2, 3, 1.15, 'jump', 0], ['jeju', 'k_damsel', '자리돔 떼', 2, 1, 1.2, 'swim', 0.9],
  ['jeju', 'k_amberjack', '방어 떼', 2, 1, 1.8, 'swim', 1.1], ['jeju', 'k_whiteeye', '동박새', 2, 2, 1.3, 'walk', 0.9],
  ['farisle', 'k_blackpigeon', '흑비둘기', 2, 2, 1, 'walk', 0.8], ['farisle', 'k_shearwater', '슴새', 2, 2, 1, 'shore', 0.8],
];

// ───── 2026-11-28 더하기: 장소마다 더 다양하게 ─────
Object.assign(SPECIES, {
  // 서울 · 한강
  k_tit: () => bird({ size: 0.12, legL: 0.03, c: '#6a7a6a', belly: '#f2f2ea', wing: '#4a5a66', neckL: 0.02, headC: '#1e1e1e', face: '#f6f6f2', beak: 'cone', beakC: '#2a2a2a', legC: '#5a5a6a', legR: 0.05, peck: true }),
  k_bulbul: () => bird({ size: 0.2, legL: 0.04, c: '#7a7e86', belly: '#9aa0a8', wing: '#5a5e66', tail: 'long', tailC: '#5a5e66', neckL: 0.03, face: '#a8705a', beak: 'cone', beakC: '#2a2a2a', legC: '#4a4a4a', legR: 0.04 }),
  k_spotbill: duck('#7a6a5a', '#5a4e42', '#c8b8a0', '#e8c83a'),
  k_cat: () => SPECIES.cat(),
  k_mandarinfish: () => swimBody({ size: 0.38, c: '#e8b83a', belly: '#f6e6a0' }),
  k_carp: () => swimBody({ size: 0.42, c: '#8a7a4a', belly: '#d8c88a' }),
  // 강원 겨울 산
  k_raccoondog: Q('k_raccoondog', ['#8a7a64', '#d8ccb8', '#2a2420'], 0.62, 0.34, { neckA: 1.0, neckL: 0.08, headA: 0.25, headL: 0.16, headR: 0.08, earW: 0.035, earL: 0.04, earOut: 0.5, earIn: '#e8dcc8', tailL: 0.24, tailR: 0.06, tailA: 2.0, legR: 0.024, hoofC: '#2a2420', graze: 0.2 },
    `vec3 c=C0; if(reg>0.5&&reg<1.5&&R.z>0.0&&abs(R.x)>0.02) c=C2; if(reg>2.5) c=C2; if(reg<0.5&&T.z<-0.3) c=C1; return c;`),
  k_badger: Q('k_badger', ['#8a8680', '#f2efe8', '#2a2624'], 0.7, 0.3, { bodyH: 0.3, neckA: 1.1, neckL: 0.06, headA: 0.35, headL: 0.18, headR: 0.08, earW: 0.03, earL: 0.03, earOut: 0.4, tailL: 0.1, legR: 0.03, hoofC: '#2a2624', graze: 0.4 },
    `vec3 c=C0; if(reg>0.5&&reg<1.5&&abs(R.x)<0.025) c=C1; if(reg>2.5) c=C2; return c;`),
  k_weasel: Q('k_weasel', ['#c88a4a', '#f2e2c8', '#5a3a22'], 0.4, 0.16, { bodyH: 0.14, neckA: 1.0, neckL: 0.08, headA: 0.2, headL: 0.1, headR: 0.045, earW: 0.025, earL: 0.03, earOut: 0.4, tailL: 0.2, tailR: 0.03, tailA: 1.6, legR: 0.014, hoofC: '#5a3a22', graze: 0 }),
  k_redsquirrel: () => critter({ L: 0.24, c: '#5a4a44', belly: '#e8e2d8', ears: 'pointy', tail: 'bushy', feet: '#4a3a34' }),
  k_pheasant: () => bird({ size: 0.36, legL: 0.12, c: '#a8603a', belly: '#c8783a', wing: '#8a6a3a', tail: 'long', tailC: '#8a6a3a', neckL: 0.1, neckC: '#2e5a4a', headC: '#2e5a4a', face: '#d8382e', beak: 'cone', beakC: '#c8b88a', legC: '#8a8a7a', peck: true }),
  k_crow: () => bird({ size: 0.3, legL: 0.07, c: '#1a1a1e', wing: '#14141a', neckL: 0.05, beak: 'cone', beakC: '#1a1a1e', legC: '#1a1a1e', peck: true }),
  k_wteagle: () => bird({ size: 0.66, legL: 0.14, c: '#6a5440', wing: '#4e3e30', tail: 'short', tailC: '#f6f6f2', neckL: 0.12, neckC: '#a89070', headC: '#c8b090', headR: 0.2, beak: 'hook', beakC: '#f2c83a', legC: '#f2c83a', legR: 0.05 }),
  k_musk: Q('k_musk', ['#6a5440', '#a8906a', '#2a2018'], 0.8, 0.55, { neckA: 0.75, neckL: 0.2, headA: 0.5, headL: 0.2, headR: 0.075, earW: 0.06, earL: 0.1, earOut: 0.9, tailL: 0.04, legR: 0.026, hoof: 0.04, graze: 0.8,
    horn: horns('#f6f0e0', (s, r, l) => [[s * r * 0.3, -r * 0.5, l * 0.55], [s * r * 0.35, -r * 1.6, l * 0.62]]) }),
  // 동해 · 울릉도
  k_mackerel: () => fishSchool({ cols: ['#3a6a8a', '#5a8aa8'], n: 10, fin: '#c8d8e0', stripe: '#1e3a4a' }),
  k_cod: () => swimBody({ size: 0.6, c: '#8a7a5a', belly: '#e8e0cc' }),
  k_saury: () => fishSchool({ cols: ['#4a6a8a', '#c8d4dc'], n: 11, fin: '#e8eef2', stripe: '#2a4a6a' }),
  k_flounder: () => swimBody({ size: 0.4, c: '#8a7a62', belly: '#f2eee4' }),
  k_urchin: () => starfish({ size: 0.12, c: '#3a2a3a' }),
  k_seacucumber: () => swimBody({ size: 0.26, c: '#5a4a3a', belly: '#7a6a4a' }),
  k_harlequin: duck('#3a4a6a', '#2a3a5a', '#3a4a6a', '#2a2a2a', 0.26),
  k_ancientmurrelet: () => bird({ size: 0.18, legL: 0.03, c: '#2a2e34', belly: '#f6f6f2', wing: '#2a2e34', face: '#f6f6f2', neckL: 0.02, beak: 'cone', beakC: '#e8e0cc', legC: '#8a8a9a', waddle: true }),
  k_squid: () => octopus({ size: 0.3, c: '#e8c8b8' }),
  // 서남해 갯벌
  k_fiddler: () => crab({ size: 0.12, c: '#e8e2d8' }),
  k_sentinelcrab: () => crab({ size: 0.13, c: '#8a6a4a' }),
  k_mullet: () => fishSchool({ cols: ['#8a98a4', '#b8c4cc'], n: 9, fin: '#d8e0e4', stripe: '#5a6a78' }),
  k_rockfish: () => swimBody({ size: 0.36, c: '#4a4440', belly: '#8a827a' }),
  k_seahorse: () => swimBody({ size: 0.16, c: '#d8a04a', belly: '#e8c87a' }),
  k_saundersgull: () => bird({ size: 0.24, legL: 0.07, c: '#f6f6f2', wing: '#b8bec4', neckL: 0.04, headC: '#1e1e1e', beak: 'cone', beakC: '#1e1e1e', legC: '#c8383a', peck: true }),
  k_dunlin: () => bird({ size: 0.13, legL: 0.05, c: '#8a7a6a', belly: '#f2f0ea', wing: '#6a5e52', neckL: 0.03, beak: 'bend', beakC: '#2a2a2a', legC: '#2a2a2a', legR: 0.05, peck: true }),
  k_shelduck: duck('#f6f4ee', '#c86a3a', '#1e4a3a', '#d8382e', 0.32),
  k_clam: () => turtle({ size: 0.12, shell: '#c8b8a0', plate: '#a89880', skin: '#c8b8a0' }),
  // 들판 · 늪
  k_turtledove: () => bird({ size: 0.24, legL: 0.04, c: '#a8907a', belly: '#c8b4a0', wing: '#8a6a4e', neckL: 0.05, beak: 'cone', beakC: '#5a4a4a', legC: '#c8786a', peck: true, waddle: true }),
  k_mole: () => critter({ L: 0.15, c: '#3a3434', belly: '#4a4444', ears: 'none', tail: 'thin', gait: 'scurry', snout: true, bigEye: 0.4 }),
  k_hawk: () => bird({ size: 0.4, legL: 0.1, c: '#6a6e74', belly: '#e8e2d4', wing: '#5a5e64', tail: 'short', tailC: '#5a5e64', neckL: 0.04, headR: 0.22, beak: 'hook', beakC: '#2a2a2a', legC: '#f2c83a' }),
  k_egret2: () => SPECIES.egret(),
  k_vole: () => critter({ L: 0.12, c: '#8a6a4a', belly: '#d8c8a8', ears: 'round', tail: 'thin', gait: 'scurry' }),
  // 제주
  k_pony: Q('k_pony', ['#8a5a3a', '#a8785a', '#2a1e18'], 1.4, 1.1, { bodyH: 0.62, neckA: 0.8, neckL: 0.42, mane: 0.1, headA: 0.7, headL: 0.4, headR: 0.12, earW: 0.05, earL: 0.1, earOut: 1.0, tailL: 0.5, tuft: 0.12, legR: 0.05, hoof: 0.07, graze: 1.0 }),
  k_blackpig: Q('k_blackpig', ['#2a2628', '#3a3436', '#1a1618'], 0.9, 0.48, { bodyH: 0.5, neckA: 1.2, neckL: 0.08, headA: 0.6, headL: 0.28, headR: 0.12, earW: 0.06, earL: 0.08, earOut: 1.2, tailL: 0.1, legR: 0.04, hoof: 0.04, graze: 0.6 }),
  k_parrotbeak: () => swimBody({ size: 0.34, c: '#4a5050', belly: '#d8d8c8' }),
  k_hairtail: () => fishSchool({ cols: ['#d8e0e8', '#f2f6f8'], n: 8, fin: '#ffffff', stripe: '#a8b4c0' }),
  k_kentish: () => bird({ size: 0.13, legL: 0.06, c: '#b8a488', belly: '#fbfaf6', wing: '#9a866a', neckL: 0.03, face: '#fbfaf6', beak: 'cone', beakC: '#1e1e1e', legC: '#2a2a2a', legR: 0.05, peck: true }),
  k_hermit: () => crab({ size: 0.12, c: '#d87a4a' }),
});
ROSTER.push(
  ['seoul', 'k_tit', '박새', 2, 3, 1.3, 'walk', 1.0], ['seoul', 'k_bulbul', '직박구리', 2, 2, 1.2, 'walk', 1.0], ['seoul', 'k_cat', '길고양이', 2, 1, 1, 'walk', 0.9],
  ['river', 'k_spotbill', '흰뺨검둥오리', 2, 3, 1, 'bank', 0.6], ['river', 'k_mandarinfish', '황쏘가리', 2, 1, 1, 'swim', 0.6], ['river', 'k_carp', '잉어', 2, 2, 1, 'swim', 0.5],
  ['gangwon', 'k_badger', '오소리', 2, 1, 1, 'walk', 0.9], ['gangwon', 'k_redsquirrel', '청설모', 2, 2, 1.3, 'walk', 1.6], ['gangwon', 'k_musk', '사향노루', 2, 1, 1, 'walk', 1.2],
  ['gangwon', 'k_crow', '큰부리까마귀', 2, 2, 1, 'walk', 0.9], ['cheorwon', 'k_wteagle', '흰꼬리수리', 2, 1, 1, 'still', 0], ['cheorwon', 'k_pheasant', '꿩', 2, 2, 1, 'walk', 1.2],
  ['east', 'k_mackerel', '고등어 떼', 2, 1, 1.2, 'swim', 1.1], ['east', 'k_cod', '대구', 2, 1, 1, 'swim', 0.6], ['east', 'k_saury', '꽁치 떼', 2, 1, 1.2, 'swim', 1.1],
  ['east', 'k_flounder', '가자미', 2, 2, 1, 'swim', 0.4], ['east', 'k_urchin', '성게', 2, 3, 1.4, 'shore', 0], ['east', 'k_seacucumber', '해삼', 2, 2, 1, 'shore', 0.05],
  ['farisle', 'k_harlequin', '흰줄박이오리', 2, 3, 1, 'shore', 0.6], ['farisle', 'k_ancientmurrelet', '바다쇠오리', 2, 3, 1.2, 'shore', 0.6], ['farisle', 'k_squid', '오징어', 2, 2, 1, 'swim', 0.6],
  ['west', 'k_fiddler', '흰발농게', 2, 4, 1.4, 'shore', 0.8], ['south', 'k_sentinelcrab', '농게', 2, 4, 1.4, 'shore', 0.8], ['west', 'k_mullet', '숭어 떼', 2, 1, 1.2, 'swim', 1.0],
  ['south', 'k_rockfish', '조피볼락', 2, 2, 1, 'swim', 0.4], ['south', 'k_seahorse', '해마', 2, 2, 1.5, 'swim', 0.2], ['west', 'k_saundersgull', '검은머리갈매기', 2, 3, 1, 'shore', 0.9],
  ['west', 'k_dunlin', '민물도요', 2, 4, 1.3, 'shore', 1.1], ['south', 'k_shelduck', '혹부리오리', 2, 3, 1, 'shore', 0.6], ['west', 'k_clam', '백합', 2, 3, 1.4, 'shore', 0],
  ['field', 'k_turtledove', '멧비둘기', 3, 2, 1, 'walk', 0.9], ['field', 'k_raccoondog', '너구리', 3, 2, 1, 'walk', 1.0], ['field', 'k_weasel', '족제비', 2, 1, 1.3, 'walk', 1.8],
  ['field', 'k_mole', '두더지', 2, 1, 1.3, 'walk', 0.6], ['field', 'k_hawk', '참매', 2, 1, 1, 'still', 0], ['field', 'k_vole', '등줄쥐', 2, 2, 1.4, 'walk', 1.3],
  ['wetland', 'k_egret2', '중대백로', 2, 2, 1.2, 'walk', 0.5],
  ['jeju', 'k_pony', '제주마', 3, 2, 1, 'walk', 1.2], ['jeju', 'k_blackpig', '제주 흑돼지', 2, 2, 1, 'walk', 0.7], ['jeju', 'k_parrotbeak', '돌돔', 2, 2, 1, 'swim', 0.5],
  ['jeju', 'k_hairtail', '갈치 떼', 2, 1, 1.3, 'swim', 0.9], ['jeju', 'k_kentish', '흰물떼새', 2, 3, 1.3, 'shore', 1.0], ['jeju', 'k_hermit', '소라게', 2, 3, 1.4, 'shore', 0.4],
);
// 서해 바다 (배 타고 만나요, 2026-11-28 문쌤)
Object.assign(SPECIES, {
  k_flatfish: () => swimBody({ size: 0.46, c: '#7a6a52', belly: '#f2eee4' }),
  k_webfoot: () => octopus({ size: 0.26, c: '#a8785a' }),
  k_croaker: () => fishSchool({ cols: ['#e8c84a', '#d8b03a'], n: 10, fin: '#f2d86a', stripe: '#c89a2a' }),
  k_gizzard: () => fishSchool({ cols: ['#8aa0b0', '#b8c8d4'], n: 12, fin: '#d8e2ea', stripe: '#4a6070' }),
  k_spanish: () => fishSchool({ cols: ['#4a6a8a', '#9ab0c4'], n: 6, fin: '#c8d4e0', stripe: '#2a4a6a' }),
  k_cuttle: () => octopus({ size: 0.3, c: '#c8a88a' }),
});
ROSTER.push(['west', 'k_flatfish', '넙치', 2, 2, 1, 'swim', 0.4], ['west', 'k_webfoot', '주꾸미', 2, 2, 1.3, 'swim', 0.3], ['west', 'k_croaker', '참조기 떼', 3, 1, 1.3, 'swim', 1.0],
  ['west', 'k_gizzard', '전어 떼', 3, 1, 1.3, 'swim', 1.1], ['west', 'k_spanish', '삼치 떼', 2, 1, 1.6, 'swim', 1.3], ['west', 'k_cuttle', '갑오징어', 2, 2, 1.2, 'swim', 0.4]);
// 도감 장소 여섯: 구역(자리) → 장소(도감 칸)
export const PLACE = { seoul: 'hanriver', river: 'hanriver', cheorwon: 'mount', gangwon: 'mount', east: 'eastsea', farisle: 'eastsea', west: 'tidal', south: 'tidal', wetland: 'plain', field: 'plain', jeju: 'jeju' };
