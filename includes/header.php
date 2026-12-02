<?php
require_once $_SERVER['DOCUMENT_ROOT'] . "/includes/asset.php";
$siteName = $siteName ?? "My Website";

// Highlight the nav link for the current top-level section
$currentSection = explode('/', trim(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/'))[0];
if ($currentSection === '' || $currentSection === 'index.php') $currentSection = 'home';

function navLink($href, $label, $section, $currentSection) {
    $current = ($section === $currentSection) ? ' aria-current="page"' : '';
    echo '<a href="' . $href . '"' . $current . '>' . $label . '</a>';
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo isset($pageTitle) ? htmlspecialchars($pageTitle) . " | " . $siteName : $siteName; ?></title>
    <link rel="stylesheet" href="<?php echo asset('/assets/css/site-base.css'); ?>">
    <link rel="stylesheet" id="themeStylesheet" data-ver="<?php echo themeVersion(); ?>" href="/assets/css/coastal-dawn-theme.css?v=<?php echo themeVersion(); ?>">
    <script>
        // Apply the saved theme before first paint to avoid a flash of the default theme
        try {
            var savedTheme = localStorage.getItem('siteTheme');
            if (savedTheme && /^[a-z0-9-]+\.css$/.test(savedTheme)) {
                var earlyThemeLink = document.getElementById('themeStylesheet');
                earlyThemeLink.href = '/assets/css/' + savedTheme + '?v=' + earlyThemeLink.getAttribute('data-ver');
            }
        } catch (e) {}
    </script>
    <script src="<?php echo asset('/assets/js/theme-toggle.js'); ?>" defer></script>
    <script src="<?php echo asset('/assets/js/nav.js'); ?>" defer></script>
</head>
<body>
<header class="site-header">
    <div class="header-inner">
        <a class="brand" href="/"><?php echo $siteName; ?></a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Toggle menu">&#9776;</button>
        <nav class="navbar" id="site-nav">
            <?php
            navLink('/', 'Home', 'home', $currentSection);
            navLink('/portfolio/', 'Portfolio', 'portfolio', $currentSection);
            navLink('/gallery/', 'Gallery', 'gallery', $currentSection);
            navLink('/stories/', 'Stories', 'stories', $currentSection);
            navLink('/wedding/', 'Wedding', 'wedding', $currentSection);
            ?>
            <button id="themeToggleBtn" class="theme-btn" type="button" title="Switch theme">Switch Theme</button>
        </nav>
    </div>
</header>
<main>
