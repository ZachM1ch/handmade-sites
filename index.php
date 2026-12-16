<?php $pageTitle = "Home"; include($_SERVER['DOCUMENT_ROOT']."/includes/header.php"); ?>

<section class="hero">
    <h1>Welcome to My Website</h1>
    <p class="lead">This is my central hub for my portfolio, art galleries, and stories.</p>
</section>

<ul class="tile-grid">
    <li>
        <a class="tile" href="/portfolio/">
            <span class="tile-title">Portfolio</span>
            <span class="tile-desc">Games, web apps, and tools I've built.</span>
            <span class="tile-cta">View my coding projects &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/gallery/">
            <span class="tile-title">Gallery</span>
            <span class="tile-desc">Collections of my artwork.</span>
            <span class="tile-cta">Browse my art &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/stories/">
            <span class="tile-title">Stories</span>
            <span class="tile-desc">Short fiction, including the Suncrest County Chronicles.</span>
            <span class="tile-cta">Read my stories &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/wedding/">
            <span class="tile-title">Wedding</span>
            <span class="tile-desc">Details, directions, and RSVPs.</span>
            <span class="tile-cta">Wedding information &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/maus-tools/">
            <span class="tile-title">Mausritter Tools</span>
            <span class="tile-desc">Generators for mice, sites, and hexcrawls.</span>
            <span class="tile-cta">Mausritter generators &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/corkboard/">
            <span class="tile-title">Corkboard</span>
            <span class="tile-desc">A pin-and-string organizer.</span>
            <span class="tile-cta">Corkboard organizer &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/sheetsmith/">
            <span class="tile-title">Sheet Maker</span>
            <span class="tile-desc">Customizable character sheet designer.</span>
            <span class="tile-cta">Character sheet designer &rarr;</span>
        </a>
    </li>
    <li>
        <a class="tile" href="/character-creator/">
            <span class="tile-title">D&D Character Creator</span>
            <span class="tile-desc">Step by step D&D 5E character creator.</span>
            <span class="tile-cta">Character creator &rarr;</span>
        </a>
    </li>
</ul>

<?php include($_SERVER['DOCUMENT_ROOT']."/includes/footer.php"); ?>
