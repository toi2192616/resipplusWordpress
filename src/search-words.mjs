// Tu khach hay go ma khong phai ten toa / dia chi (viec 55, 27/12/2026): loai nha, so phong ngu, tien ich -> trang co san; ten khu viet kieu khac -> quan / khu.
// Truoc do go サービスアパート, condo, "1 bedroom"... thi o tim bao khong co can nao. Them tu moi: them vao w (viet thuong, co dau hay khong deu duoc).
// id = ma trang trong Admin, giong nhau o ba ngon ngu; URL lay tu menu / data/area-pages.json (area-links.mjs kindPlace), khong ghi o day.
export const KINDS = [
  { id: 1347, w: ['serviced apartment', 'service apartment', 'serviced apt', 'service apt', 'căn hộ dịch vụ', 'chung cư dịch vụ', 'サービスアパートメント', 'サービスアパート', 'サービス付き'] },
  { id: 1200, w: ['condominium', 'condo', 'chung cư', 'コンドミニアム', 'コンド', 'マンション'] },
  { id: 1350, w: ['luxury', 'penthouse', 'high end', 'cao cấp', 'sang trọng', '高級', 'ペントハウス'], label: ['Căn hộ cao cấp ở Hà Nội', 'Luxury apartments in Hanoi', 'ハノイの高級アパート'] },
  { id: 1199, w: ['cheap', 'affordable', 'budget', 'giá rẻ', '格安', '安い'], label: ['Căn hộ giá rẻ ở Hà Nội', 'Cheap apartments in Hanoi', 'ハノイの格安アパート'] },
  { id: 1186, w: ['studio', 'スタジオ', 'ワンルーム', '1k', '1r'] },
  ...[[1275, 1, 'one', 'một', 'ワン'], [1276, 2, 'two', 'hai', 'ツー'], [1277, 3, 'three', 'ba', 'スリー'], [1278, 4, 'four', 'bốn', 'フォー']].map(([id, n, en, vi, ja]) => ({ id,
    w: [`${n} bedroom`, `${n} bed`, `${n} br`, `${n} bhk`, `${en} bedroom`, `${en} bed`, `${n} phòng ngủ`, `0${n} phòng ngủ`, `${vi} phòng ngủ`, `${n} pn`, `${n} ベッドルーム`, `${ja}ベッドルーム`, `${n} 寝室`, `${n}ldk`, `${n}dk`] })),
  { id: 1310, w: ['swimming pool', 'pool', 'gym', 'fitness', 'bể bơi', 'hồ bơi', 'phòng gym', 'phòng tập', 'プール', 'ジム'], label: ['Căn hộ có bể bơi và phòng gym', 'Apartments with a pool and gym', 'プール・ジム付きのアパート'] },
  { id: 1298, w: ['west lake view', 'lake view', 'view hồ tây', 'view hồ', 'nhìn ra hồ', 'レイクビュー', '湖が見える', '湖ビュー', '湖'], label: ['Căn hộ view hồ ở Hà Nội', 'Lake view apartments in Hanoi', 'ハノイのレイクビュー物件'] },
];
/** Cach goi khac cua quan (theo dslug) va khu (theo ma trang): khop tu dau ten, viet lien hay cach deu duoc. */
export const AREA_ALIASES = {
  'ba-dinh-district': ['バディン'], 'tay-ho-district': ['タイホ'], 'dong-da-district': ['ドンダ'], 'hai-ba-trung-district': ['ハイバチュン'],
  'hoan-kiem-district': ['旧市街', 'Old Quarter'], 'bac-tu-liem-district': ['バクトゥーリエム'],
  'nam-tu-liem-district': ['ナムトゥーリエム', 'ミーディン', 'Mỹ Đình', 'Korean town', 'Korea town', '韓国人街', 'コリアンタウン'], // khu My Dinh
  1198: ['キムマー'], 1202: ['チプトラ', 'シプトラ'],
};
// Tu dem quanh tu khoa: "サービスアパート ハノイ 賃貸", "2 bedroom in tay ho" -> con lai rong / "tay ho".
const FILL_JA = /ハノイ|賃貸|物件|付き|アパートメント|アパート|お部屋|部屋/g, EDGE_JA = /(?<=^|\s)[のでに、]+|[のでに、]+(?=\s|$)/g;
const FILL = /(?<![a-z0-9])(can ho|toa nha|nha|cho thue|thue|apartments?|apt|flats?|buildings?|for rent|rent|rental|ha noi|hanoi|in|at|a|the|and|for|with|near|tai|o|va|gan)(?![a-z0-9])/g;

/** fold = src/search.mjs fold (bo dau, chu thuong, chu rong -> chu hep). Tra ve find(text) va starts(text), text = cac tu da fold, cach nhau 1 khoang trang. */
export function kindFinder(fold) {
  const list = KINDS.flatMap((k) => k.w.map((w) => ({ id: k.id, p: fold(w) }))).sort((a, b) => b.p.length - a.p.length).map(({ id, p }) => {
    const latin = /^[a-z0-9]/.test(p), kana = /^[ァ-ヴー]{1,4}$/.test(p); // tu katakana ngan: khong nam giua mot tu dai hon ("リバプール")
    const left = latin ? '(?<![a-z0-9])(?:(?:co|with a|with) )?' : p === '湖' ? '(?<![\\p{L}\\p{N}])' : kana ? '(?<![ァ-ヴー])' : '';
    const right = /[a-z0-9]$/.test(p) ? 's?(?![a-z0-9])' : p === '湖' ? '(?![\\p{L}\\p{N}])' : kana ? '(?![ァ-ヴー])' : '';
    return { id, flat: p.replace(/ /g, ''), re: new RegExp(left + p.replace(/ /g, ' ?') + right, 'u') };
  });
  return {
    /** { ids: theo thu tu khach go, rest: phan con lai sau khi bo tu khoa va tu dem } */
    find(text) {
      let s = text; const at = new Map();
      for (const x of list) for (let m; (m = x.re.exec(s));) { if (!at.has(x.id)) at.set(x.id, m.index); s = s.slice(0, m.index) + '|'.repeat(m[0].length) + s.slice(m.index + m[0].length); }
      const rest = s.replace(/\|+/g, ' ').replace(FILL_JA, ' ').replace(EDGE_JA, ' ').replace(FILL, ' ').replace(/\s+/g, ' ').trim();
      return { ids: [...at].sort((a, b) => a[1] - b[1]).map((x) => x[0]), rest };
    },
    /** Dang go do ("1 bed", "cond", "サービスア"): khong bao "khong thay" giua chung. */
    starts(text) {
      const f = text.replace(/ /g, '');
      return f.length < (/[\u3041-\u30ff\u4e00-\u9fff]/.test(f) ? 2 : 3) ? [] : [...new Set(list.filter((x) => x.flat.startsWith(f)).map((x) => x.id))];
    },
  };
}
