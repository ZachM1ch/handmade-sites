<?php $pageTitle = "Gallery"; include($_SERVER['DOCUMENT_ROOT']."/includes/header.php"); ?>

<header class="page-header">
    <h1>Art Gallery</h1>
    <p>Collections of my artwork. Pick a collection to view it.</p>
</header>

<ul class="tile-grid">
    <li>
        <a class="tile tile-image" href="01-graduation.php" style="--tile-img: url('/assets/images/graduation/1.png')">
            <span class="tile-title">The Graduation Collection</span>
            <span class="tile-desc">13 pieces</span>
        </a>
    </li>
</ul>

<?php include($_SERVER['DOCUMENT_ROOT']."/includes/footer.php"); ?>
