<?php $pageTitle = "The Graduation Collection"; include($_SERVER['DOCUMENT_ROOT']."/includes/header.php"); ?>

<header class="page-header">
    <p class="eyebrow"><a href="./">Gallery</a></p>
    <h1>The Graduation Collection</h1>
    <p>Click any piece to view it full size.</p>
</header>

<div class="gallery">
<?php for ($i = 1; $i <= 13; $i++): ?>
    <img src="/assets/images/graduation/<?php echo $i; ?>.png" alt="Graduation Collection, piece <?php echo $i; ?>" loading="lazy">
<?php endfor; ?>
</div>

<?php include($_SERVER['DOCUMENT_ROOT']."/includes/footer.php"); ?>
