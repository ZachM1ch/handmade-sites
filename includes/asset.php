<?php
/*
 * Cache-busting helper.
 * asset('/assets/css/site.css') -> '/assets/css/site.css?v=1764721310'
 *
 * The host tells browsers to keep CSS/JS for 7 days. Adding the file's
 * last-modified time to the URL means a changed file gets a new URL, so
 * browsers download the update immediately instead of using an old copy.
 */
if (!function_exists('asset')) {
    function asset($path) {
        $file = $_SERVER['DOCUMENT_ROOT'] . $path;
        return is_file($file) ? $path . '?v=' . filemtime($file) : $path;
    }
}

/* One version stamp covering all colour themes (they're swapped by JS). */
if (!function_exists('themeVersion')) {
    function themeVersion() {
        $files = glob($_SERVER['DOCUMENT_ROOT'] . '/assets/css/*-theme*.css') ?: [];
        return $files ? max(array_map('filemtime', $files)) : 0;
    }
}
