// Theo doi (port inc/tracking.php + inc/form-success-route.php cua theme WP Resi):
// 1) The xac minh Search Console cua propertyplus.com.vn - mat the nay co the mat quyen Search Console o lan kiem tra lai.
// 2) Google Tag Manager GTM-WRVHCF8Q (GA4 G-DX9EDKC16Y + 2 tai khoan Google Ads). Nap TRE (tuong tac dau tien hoac ~3,5 s sau khi tai),
//    nap NGAY khi khach den tu quang cao (gclid, utm_*...) va tren trang cam on form.
// 3) Chuyen doi form: sau khi gui form thanh cong, JS nap an trang /Apartment/IssueLeaseApartmentSuccses trong iframe -> 1 luot xem trang
//    that ma container GTM dang dung lam trigger chuyen doi (GA4 + Google Ads) - khong phai sua GTM.
// GTM CHI bat khi: NODE_ENV=production VA khong PP_NOINDEX (server test/local khong gui so lieu gia vao GA4/Ads).
// Ghi de: PP_GTM_ID=GTM-XXXX (hoac PP_GTM_ID= de tat), PP_GTM_DELAY=0 (nap ngay), PP_GSC_VERIFY= (tat the xac minh).
import { SITE_NOINDEX } from './seo.mjs';

export const GSC_VERIFY = process.env.PP_GSC_VERIFY ?? '_EwTjlz4bpbpsE8dEwY3bbIye3ejKDjCV1JlDZRfy1U';
const wanted = process.env.PP_GTM_ID ?? (process.env.NODE_ENV === 'production' ? 'GTM-WRVHCF8Q' : '');
export const GTM_ID = !SITE_NOINDEX && /^GTM-[A-Z0-9]+$/.test(wanted) ? wanted : '';
const DELAY = process.env.PP_GTM_DELAY !== '0';

/** Duong dan trang cam on (GIONG web chinh, khong tien to ngon ngu) - trigger GTM: Page Path chua "IssueLeaseApartmentSuccses". */
export const CONVERSION_PATH = '/Apartment/IssueLeaseApartmentSuccses';

/** Doan nap GTM trong <head> (ban rut gon doan chuan cua Google + che do tre). immediate = nap ngay (trang cam on). */
export function gtmHead(immediate = false) {
  if (!GTM_ID) return '';
  let js = "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});"
    + "function go(){if(go.d)return;go.d=1;var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}";
  if (!DELAY || immediate) js += 'go();';
  else {
    js += "if(/[?&](gclid|gbraid|wbraid|fbclid|msclkid|utm_[a-z_]+)=/i.test(location.search)){go();return;}"
      + "var ev=['pointerdown','keydown','scroll','touchstart','mousemove'];"
      + 'function once(){ev.forEach(function(e){w.removeEventListener(e,once)});go();}'
      + 'ev.forEach(function(e){w.addEventListener(e,once,{passive:true})});'
      + 'function later(){setTimeout(go,3500);}'
      + "d.readyState==='complete'?later():w.addEventListener('load',later);";
  }
  return `<script>${js}})(window,document,'script','dataLayer','${GTM_ID}');</script>`;
}

/** <noscript> ngay sau <body>. */
export const gtmBody = () => (GTM_ID ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : '');
