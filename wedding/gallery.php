<?php
/*
 * Photo Gallery
 * ------------------------------------------------------------------
 * HOW TO ADD PHOTOS
 *   1. Drop image files (.jpg .jpeg .png .webp .gif) into
 *        /assets/images/wedding/gallery/
 *      They appear automatically, sorted by filename. Prefix names
 *      with numbers to control order, e.g. 01-first-date.jpg,
 *      02-engagement.jpg, 10-beach.jpg.
 *
 *   2. (Optional) Add a caption in
 *        /assets/images/wedding/gallery/captions.json
 *      keyed by filename, with English and Spanish text:
 *        {
 *            "01-first-date.jpg": { "en": "Our first date",  "es": "Nuestra primera cita" },
 *            "02-engagement.jpg": { "en": "She said yes!",   "es": "¡Dijo que sí!" }
 *        }
 *      Photos without an entry simply show no caption.
 * ------------------------------------------------------------------
 */
$pageTitle = "Gallery";

$galleryDir = $_SERVER['DOCUMENT_ROOT'] . "/assets/images/wedding/gallery";
$galleryUrl = "/assets/images/wedding/gallery";

$photos = [];
if (is_dir($galleryDir)) {
    foreach (scandir($galleryDir) as $file) {
        if (preg_match('/\.(jpe?g|png|webp|gif)$/i', $file)) {
            $photos[] = $file;
        }
    }
    natcasesort($photos);
}

$captions = [];
$captionsFile = $galleryDir . "/captions.json";
if (is_file($captionsFile)) {
    $captions = json_decode(file_get_contents($captionsFile), true) ?: [];
}

function e($s) { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }

include($_SERVER['DOCUMENT_ROOT'] . "/wedding/includes/header.php");
?>

<section class="card">
    <h1 data-en="Our Photos" data-es="Nuestras Fotos">Our Photos</h1>
    <p data-en="A few of our favorite moments together. Tap any photo to see it larger."
       data-es="Algunos de nuestros momentos favoritos juntos. Toque una foto para verla más grande.">
        A few of our favorite moments together. Tap any photo to see it larger.
    </p>

    <?php if (empty($photos)): ?>
        <p class="photo-empty" data-en="Photos coming soon!" data-es="¡Fotos próximamente!">Photos coming soon!</p>
    <?php else: ?>
        <div class="photo-gallery">
            <?php foreach ($photos as $file):
                $src = $galleryUrl . "/" . rawurlencode($file);
                $cap = $captions[$file] ?? null;
                $en  = is_array($cap) ? ($cap['en'] ?? '') : '';
                $es  = is_array($cap) ? ($cap['es'] ?? $en) : '';
                $alt = $en !== '' ? $en : "Zachary & Alina";
            ?>
                <figure class="photo">
                    <a class="photo-open" href="<?php echo $src; ?>" aria-label="View larger">
                        <img src="<?php echo $src; ?>" alt="<?php echo e($alt); ?>" loading="lazy">
                    </a>
                    <?php if ($en !== ''): ?>
                        <figcaption data-en="<?php echo e($en); ?>" data-es="<?php echo e($es); ?>"><?php echo e($en); ?></figcaption>
                    <?php endif; ?>
                </figure>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>
</section>

<dialog class="photo-lightbox" id="photoLightbox" aria-label="Photo viewer">
    <button type="button" class="lb-close" aria-label="Close">&times;</button>
    <button type="button" class="lb-prev" aria-label="Previous photo">&#8249;</button>
    <figure>
        <img alt="">
        <figcaption></figcaption>
    </figure>
    <button type="button" class="lb-next" aria-label="Next photo">&#8250;</button>
</dialog>

<script>
(function () {
    var photos = Array.prototype.slice.call(document.querySelectorAll('.photo'));
    var box = document.getElementById('photoLightbox');
    if (!photos.length || !box || typeof box.showModal !== 'function') return;

    var img = box.querySelector('img');
    var cap = box.querySelector('figcaption');
    var index = 0;

    function show(i) {
        index = (i + photos.length) % photos.length;
        var thumb = photos[index].querySelector('img');
        var caption = photos[index].querySelector('figcaption');
        img.src = thumb.src;
        img.alt = thumb.alt;
        cap.textContent = caption ? caption.textContent : '';  // follows the current language
        cap.hidden = !caption;
    }

    photos.forEach(function (p, i) {
        p.querySelector('.photo-open').addEventListener('click', function (e) {
            e.preventDefault();   // without JS the link simply opens the full image
            show(i);
            box.showModal();
        });
    });

    box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
    box.querySelector('.lb-prev').addEventListener('click', function () { show(index - 1); });
    box.querySelector('.lb-next').addEventListener('click', function () { show(index + 1); });

    // Clicking the dark backdrop closes the viewer
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });

    document.addEventListener('keydown', function (e) {
        if (!box.open) return;
        if (e.key === 'ArrowLeft')  show(index - 1);
        if (e.key === 'ArrowRight') show(index + 1);
    });

    // Swipe left/right on touch screens
    var startX = null;
    box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
        if (startX === null) return;
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
        startX = null;
    });
})();
</script>

<?php include($_SERVER['DOCUMENT_ROOT'] . "/wedding/includes/footer.php"); ?>
