<?php $pageTitle = "MTG DeckTool"; include($_SERVER['DOCUMENT_ROOT']."/includes/header.php"); ?>

<header class="page-hero" style="--hero-img: url('/assets/images/projects/decktoolb.png')">
    <h1>Magic: the Gathering DeckTool</h1>
</header>

<article class="card prose">
    <p>Magic: The Gathering DeckTool was something I had come up with a long time ago and knew it would be valuable to have in my
    life, but only recently had I taken the initiative to make it real. There are many websites that have various features that DeckTool
    has, but DeckTool is designed to organize many of those features into one central desktop application. In its current state, DeckTool
    is a desktop application for decklist building that optimizes for price and allows for copying and pasting the list in the mass entry
    format of the storefront TCGPlayer.com. Over time I hope to make DeckTool something that will streamline the process to make
    and purchase new decks to play this game that I love.</p>

    <p class="tags-label">Languages and Tools Used</p>
    <ul class="tags">
        <li>Python</li>
        <li>Tkinter</li>
        <li>Scryfall REST API</li>
    </ul>

    <div class="btn-row">
        <a class="btn" href="/php/download.php?file=MTG-DeckTool-main.zip" target="_blank">Download the Project!</a>
        <a class="btn btn-outline" href="https://github.com/ZachM1ch/MTG-DeckTool" target="_blank" rel="noopener">View on GitHub</a>
    </div>
</article>

<?php include($_SERVER['DOCUMENT_ROOT']."/includes/footer.php"); ?>
