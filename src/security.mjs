// Bao mat dung chung (nhap 6/12, noi vao server.mjs 9/12/2026): header bao mat cho moi phan hoi, CSP cho trang HTML,
// gioi han tan suat API/form theo IP, chan form gui tu trang web khac.
// Tat CSP khan cap (khong can sua code, them vao web.config): PP_CSP=0; chi bao loi tren Console ma khong chan: PP_CSP=report.
// Doi gioi han form: PP_FORM_LIMIT (so lan gui / 10 phut / IP, mac dinh 20).
// So sanh: web WP dang chay (kiem 9/12) KHONG gui header bao mat nao, con lo "x-powered-by: PHP/8.3.x" + "ASP.NET".
import crypto from 'node:crypto';

const CSP_MODE = process.env.PP_CSP === '0' ? 'off' : process.env.PP_CSP === 'report' ? 'report' : 'on';

// Nguon ngoai trang thuc su dung (kiem 9/12): font Nhat (Google Fonts), video YouTube/Vimeo (bam moi nap + trong bai viet),
// anh tu app./admin.propertyplus + nen ban do Esri + anh chen trong bai blog (nhieu nguon) -> img-src mo cho moi nguon anh.
// Leaflet da tu phuc vu (public/vendor) nen khong con cdnjs. Moi fetch() cua JS deu goi /api cung trang -> connect-src 'self'.
const BASE = {
  'default-src': ["'self'"],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
  'img-src': ['*', 'data:', 'blob:'],
  'media-src': ["'self'", 'https:'],
  // Cloudflare Web Analytics: Cloudflare TU CHEN <script src=static.cloudflareinsights.com/beacon.min.js> vao HTML o bien (khong co trong
  // ma nguon), beacon gui so lieu ve cloudflareinsights.com. CSP chan -> loi Console, PageSpeed tru diem "Phuong phap hay nhat" (loikaka 10/12).
  'connect-src': ["'self'", 'https://cloudflareinsights.com'],
  // 'self': iframe an trang cam on form (do chuyen doi GTM, src/tracking.mjs) - cung site; tren http (local/test) 'https:' khong khop.
  'frame-src': ["'self'", 'https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://player.vimeo.com', 'https://www.google.com'],
  'worker-src': ["'self'", 'blob:'],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'self'"],
};

/** Hash sha256 cua cac <script> inline khong thuoc tinh trong trang (vd. doan doc kieu ban do o trang tim can). */
function inlineHashes(html) {
  const out = new Set();
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) out.add(`'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  return [...out];
}

/** CSP cho 1 trang HTML. Mac dinh chi cho script cua chinh site + cac doan inline da bam hash (script la, ke ca chen vao noi dung
 *  Admin, deu bi chan). Khi trang co GTM (sau nay noi GA4/Google Ads): GTM nap them the cua Google va the HTML tuy bien trong
 *  container -> tu mo script-src (https + inline + eval) de khong mat so lieu; cac chi thi con lai (object/base/form/frame-ancestors) giu nguyen. */
export function cspFor(html) {
  const d = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, [...v]]));
  if (/googletagmanager\.com\/gtm\.js/.test(html)) {
    d['script-src'] = ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https:'];
    d['connect-src'].push('https:');
    d['frame-src'].push('https:');
  } else {
    // nonce moi lan tai trang: Cloudflare doc nonce trong header CSP va gan vao doan script inline no tu chen o bien (JS Detections
    // "window.__CF$cv$params...", doi theo tung request nen khong bam hash truoc duoc). Ma nguon site khong dung nonce nay.
    d['script-src'] = ["'self'", `'nonce-${crypto.randomBytes(16).toString('base64')}'`, 'https://static.cloudflareinsights.com', ...inlineHashes(html)];
  }
  return Object.entries(d).map(([k, v]) => `${k} ${v.join(' ')}`).join('; ');
}

/** Ten + gia tri header CSP cho 1 trang HTML (null = dang tat). */
export function cspHeader(html) {
  if (CSP_MODE === 'off') return null;
  return [CSP_MODE === 'report' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', cspFor(String(html || ''))];
}

/** Khach vao bang https? Sau Cloudflare: CF-Visitor {"scheme":"https"}; sau IIS/proxy: X-Forwarded-Proto. */
export const isHttps = (req) => /"scheme"\s*:\s*"https"/.test(String(req.headers['cf-visitor'] || '')) || /^\s*https\b/i.test(String(req.headers['x-forwarded-proto'] || ''));

/** Header bao mat gan cho MOI phan hoi (trang, file tinh, chuyen huong, loi). */
export function baseSecurityHeaders(req) {
  const h = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  };
  // HSTS chi tren https (trinh duyet bo qua tren http; server test chua co https van chay binh thuong).
  // Khong includeSubDomains: tranh anh huong admin./app. va cac ten mien phu khac.
  if (isHttps(req)) h['Strict-Transport-Security'] = 'max-age=31536000';
  return h;
}

/** IP khach: sau Cloudflare (CF-Connecting-IP) hoac IIS (X-Forwarded-For, phan tu dau), cuoi cung la socket.
 *  Node chi nghe 127.0.0.1 sau IIS nen dia chi socket luon la may chu -> phai doc header. */
export const clientIp = (req) => String(req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket?.remoteAddress || '').trim().slice(0, 64);

/** Bo dem theo cua so co dinh: limiter(max, ms)(ip) -> true neu IP da vuot max lan trong cua so hien tai. */
export function limiter(max, windowMs) {
  const hits = new Map(); // ip -> [bat dau cua so, so lan]
  setInterval(() => { const now = Date.now(); for (const [ip, w] of hits) if (now - w[0] >= windowMs) hits.delete(ip); }, windowMs).unref();
  return (ip) => {
    const now = Date.now();
    let w = hits.get(ip);
    if (!w || now - w[0] >= windowMs) {
      if (hits.size > 100_000) hits.clear(); // bi tan cong bang rat nhieu IP: khong de bo nho phinh mai
      w = [now, 0]; hits.set(ip, w);
    }
    w[1]++;
    return w[1] > max;
  };
}

// Form gui lead (tu van, dang ky dich vu, dang ky cho thue nha): 20 lan / 10 phut / IP - nguoi that khong bao gio cham toi.
export const formLimited = limiter(Math.max(1, Number(process.env.PP_FORM_LIMIT) || 20), 10 * 60_000);
// Moi /api (tim can, ghim ban do...): 300 lan / phut / IP - chan cong cu hut du lieu / lam nghen API Admin qua server nay.
export const apiLimited = limiter(Math.max(10, Number(process.env.PP_API_LIMIT) || 300), 60_000);

/** Request do trang web KHAC gui toi (trinh duyet tu gan Sec-Fetch-Site). Khong co header (trinh duyet cu, cong cu) -> cho qua. */
export const crossSite = (req) => String(req.headers['sec-fetch-site'] || '') === 'cross-site';
