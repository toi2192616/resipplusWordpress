// Giao dien (12/12/2026): sales + marketing thay nen toi "dang so" -> chu chon phuong an "sang + diem nhan toi" (anh so sanh
// cot 3): than trang, the, o tim va ban do nen sang (Esri Light Gray) theo bang mau web Office; thanh menu, chan trang, hop gia
// trang toa nha va dai "Toa nha tieu bieu" giu xanh dem. Lop CSS: public/css/light.css (nap sau cung, chi de bien mau + vai khoi).
// Tro lai giao dien toi cu: dat bien moi truong PP_THEME=dark (web.config / lenh chay) roi khoi dong lai - khong can sua code.
export const LIGHT = String(process.env.PP_THEME || '').toLowerCase() !== 'dark';
