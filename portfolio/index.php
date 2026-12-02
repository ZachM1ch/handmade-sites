<?php $pageTitle = "Portfolio"; include($_SERVER['DOCUMENT_ROOT']."/includes/header.php"); ?>

<header class="page-header">
    <h1>Portfolio</h1>
    <p>Here are some of my coding projects:</p>
</header>

<ul class="tile-grid">
    <li>
        <a class="tile tile-image" href="bread_boy.php" style="--tile-img: url('/assets/images/projects/bb_back.png')">
            <span class="tile-title">Bread Boy</span>
            <span class="tile-desc">Unity &middot; C#</span>
        </a>
    </li>
    <li>
        <a class="tile tile-image" href="cooler_birds.php" style="--tile-img: url('/assets/images/projects/birdbg.png')">
            <span class="tile-title">CoolerBirds.com</span>
            <span class="tile-desc">HTML &middot; CSS &middot; PHP &middot; SQL</span>
        </a>
    </li>
    <li>
        <a class="tile tile-image" href="deck_tool.php" style="--tile-img: url('/assets/images/projects/decktoolb.png')">
            <span class="tile-title">MTG DeckTool</span>
            <span class="tile-desc">Python &middot; Tkinter &middot; Scryfall API</span>
        </a>
    </li>
    <li>
        <a class="tile tile-image" href="cone_quest_one.php" style="--tile-img: url('/assets/images/projects/cq1.png')">
            <span class="tile-title">The Cone Quest</span>
            <span class="tile-desc">Game jam &middot; Unity &middot; C#</span>
        </a>
    </li>
    <li>
        <a class="tile tile-image" href="cone_quest_two.php" style="--tile-img: url('/assets/images/projects/cq1-2.png')">
            <span class="tile-title">The Cone Quest 2</span>
            <span class="tile-desc">Game jam &middot; Unity &middot; C#</span>
        </a>
    </li>
</ul>

<?php include($_SERVER['DOCUMENT_ROOT']."/includes/footer.php"); ?>
