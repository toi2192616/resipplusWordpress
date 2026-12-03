<?php
/**
 * Tu sua bang rewrite rules khi bi mat cac rule rieng cua theme (3/12/2026).
 *
 * SU CO 3/12/2026 tren propertyplus.com.vn: MOI URL rieng cua theme tra 404 - /cho-thue-can-ho/...
 * (ca trang goc /vi/cho-thue-can-ho, noi template_redirect luon ep 200 neu khop rule), /blog/{alias}-{id},
 * /buildings, /service/..., /owner/..., /easy-living/..., /sitemap.xml (ra trang chu). Chi trang chu va
 * cac Page WordPress (lien-he, ve-chung-toi, blogs) con chay. API Admin van tra du lieu day du, goi
 * thang query var (/?pplus_admin_sitemap=index) van ra sitemap -> code xu ly KHONG hong; chi la option
 * "rewrite_rules" trong DB da bi tao lai ma THIEU cac add_rewrite_rule() cua theme (1 request khong nap
 * functions.php cua theme roi luu lai bang rule, vd wp-admin/upgrade.php hay luc thu muc theme dang
 * duoc chep de). Cac cong "flush 1 lan" (pplus_rewrite_flushed_*, ...) da = '1' tu lau nen theme KHONG
 * BAO GIO tu flush lai -> loi nam im den khi co nguoi mo Cai dat > Duong dan tinh trong wp-admin.
 *
 * CACH SUA: moi request, sau wp_loaded (luc moi add_rewrite_rule() o hook init da chay xong), kiem tra
 * vai rule moc trong option da nap san (autoload - khong ton them query). Thieu -> flush MEM (khong
 * dung toi web.config cua IIS) ngay trong request do, nen chinh request do cung khop dung (parse_request
 * chay sau wp_loaded va doc lai option). Khoa 5 phut bang transient de khong flush lien tuc neu co gi do
 * cu xoa lai; ghi 20 lan gan nhat vao option pplus_rewrite_self_heal_log (gio UTC, URL, so rule truoc/
 * sau) de truy ra thu pham neu lap lai.
 */

if (!defined('ABSPATH')) {
    exit;
}

/** Rule moc: dang ky VO DIEU KIEN (inc/apartment-list-route.php, inc/blog-routes.php). */
const PPLUS_REWRITE_SENTINELS = ['^cho-thue-can-ho/?$', '^blog/([^/]+)/?$'];

/**
 * true khi bang rule da luu co du lieu nhung thieu rule moc cua theme.
 * Bang rong/khong phai mang: KHONG tinh - WP_Rewrite::wp_rewrite_rules() tu tao lai trong chinh request
 * nay (sau wp_loaded nen du rule cua theme).
 */
function pplus_rewrite_rules_missing(): bool {
    $rules = get_option('rewrite_rules');
    if (!is_array($rules) || !$rules) {
        return false;
    }
    foreach (PPLUS_REWRITE_SENTINELS as $regex) {
        if (!isset($rules[$regex])) {
            return true;
        }
    }
    return false;
}

function pplus_rewrite_self_heal(): void {
    if (wp_installing() || !get_option('permalink_structure') || !pplus_rewrite_rules_missing()) {
        return;
    }
    if (get_transient('pplus_rewrite_self_heal_lock')) {
        return;
    }
    set_transient('pplus_rewrite_self_heal_lock', time(), 5 * MINUTE_IN_SECONDS);

    $before = get_option('rewrite_rules');
    flush_rewrite_rules(false);
    $after = get_option('rewrite_rules');

    $log   = get_option('pplus_rewrite_self_heal_log', []);
    $log   = is_array($log) ? $log : [];
    $log[] = [
        'time'   => gmdate('Y-m-d H:i:s'),
        'uri'    => substr((string) ($GLOBALS['pplus_original_request_uri'] ?? ($_SERVER['REQUEST_URI'] ?? '')), 0, 200),
        'before' => is_array($before) ? count($before) : 0,
        'after'  => is_array($after) ? count($after) : 0,
        'healed' => !pplus_rewrite_rules_missing(),
    ];
    update_option('pplus_rewrite_self_heal_log', array_slice($log, -20), false);
}
add_action('wp_loaded', 'pplus_rewrite_self_heal', 100);
