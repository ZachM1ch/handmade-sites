<?php
require_once $_SERVER['DOCUMENT_ROOT'] . "/includes/asset.php";
$currentPage = basename(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
if ($currentPage === '' || $currentPage === 'wedding') $currentPage = 'index.php';

function weddingNavLink($file, $en, $es, $currentPage) {
    $href = ($file === 'index.php') ? '/wedding/' : '/wedding/' . $file;
    $current = ($file === $currentPage) ? ' aria-current="page"' : '';
    echo '<a href="' . $href . '"' . $current . ' data-en="' . $en . '" data-es="' . $es . '">' . $en . "</a>\n";
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo isset($pageTitle) ? $pageTitle . " | Zachary & Alina's Wedding" : "Zachary & Alina's Wedding"; ?></title>
    <link rel="stylesheet" href="<?php echo asset('/assets/css/jacks-barn-theme.css'); ?>">
    <script src="<?php echo asset('/assets/js/nav.js'); ?>" defer></script>
</head>
<body>

<header class="site-header">
    <div class="header-inner">
        <a class="brand" href="/wedding/" data-en="Zachary &amp; Alina" data-es="Zachary y Alina">Zachary &amp; Alina</a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="wedding-nav" aria-label="Menu">&#9776;</button>
        <nav class="navbar" id="wedding-nav">
            <?php
            weddingNavLink('index.php',          'Home',           'Inicio',       $currentPage);
            weddingNavLink('timeline.php',       'Timeline',       'Cronograma',   $currentPage);
            weddingNavLink('activities.php',     'Activities',     'Actividades',  $currentPage);
            weddingNavLink('accommodations.php', 'Accommodations', 'Alojamiento',  $currentPage);
            weddingNavLink('wedding-party.php',  'Wedding Party',  'Cortejo',      $currentPage);
            weddingNavLink('gallery.php',        'Gallery',        'Galería',      $currentPage);
            weddingNavLink('directions.php',     'Directions',     'Direcciones',  $currentPage);
            weddingNavLink('rsvp.php',           'RSVP',           'RSVP',         $currentPage);
            weddingNavLink('registry.php',       'Registry',       'Registro',     $currentPage);
            weddingNavLink('songs.php',          'Song Requests',  'Canciones',    $currentPage);
            ?>
            <button id="lang-toggle" class="lang-toggle" type="button" onclick="toggleLang()">ESPAÑOL</button>
        </nav>
    </div>
</header>

<main>
