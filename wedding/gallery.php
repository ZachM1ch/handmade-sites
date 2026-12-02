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

// Width/height of a photo as it will be displayed (accounts for phone
// photos stored sideways with an EXIF rotation flag). Lets the layout
// reserve the right space before the image downloads.
function photoSize($path) {
    $info = @getimagesize($path);
    if (!$info) return null;
    [$w, $h] = $info;
    if (function_exists('exif_read_data') && preg_match('/\.jpe?g$/i', $path)) {
        $exif = @exif_read_data($path);
        if (!empty($exif['Orientation']) && $exif['Orientation'] >= 5) {
            [$w, $h] = [$h, $w];
        }
    }
    return [$w, $h];
}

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
                $size = photoSize($galleryDir . "/" . $file);
                $dims = $size ? ' width="' . $size[0] . '" height="' . $size[1] . '"' : '';
            ?>
                <figure class="photo">
                    <a class="photo-open" href="<?php echo $src; ?>" aria-label="View larger">
                        <img src="<?php echo $src; ?>" alt="<?php echo e($alt); ?>"<?php echo $dims; ?> loading="lazy">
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

<script>
/*
 * Masonry layout: builds N columns and drops each photo (in filename order)
 * into whichever column is currently shortest, so every column gets used
 * and photos read roughly left-to-right. Without JS, the CSS column
 * layout is used instead.
 */
(function () {
    var gallery = document.querySelector('.photo-gallery');
    if (!gallery) return;

    var items = Array.prototype.slice.call(gallery.querySelectorAll('.photo'));
    var MIN_COL = 220;           // keep in sync with column-width in the CSS
    var currentCols = 0;

    function gap() {
        return parseFloat(getComputedStyle(gallery).getPropertyValue('--photo-gap')) || 18;
    }

    function columnCount() {
        if (window.matchMedia('(max-width: 600px)').matches) return 2;
        var g = gap();
        return Math.max(2, Math.min(4, Math.floor((gallery.clientWidth + g) / (MIN_COL + g))));
    }

    function layout(force) {
        var n = columnCount();
        if (n === currentCols && !force) return;
        currentCols = n;

        gallery.classList.add('is-masonry');
        gallery.innerHTML = '';
        var cols = [];
        for (var i = 0; i < n; i++) {
            var col = document.createElement('div');
            col.className = 'photo-col';
            gallery.appendChild(col);
            cols.push(col);
        }
        items.forEach(function (item) {
            var shortest = cols[0];
            for (var j = 1; j < cols.length; j++) {
                if (cols[j].offsetHeight < shortest.offsetHeight) shortest = cols[j];
            }
            shortest.appendChild(item);
        });
    }

    layout(true);

    // Re-balance once if any photo lacked size info and changed height on load
    items.forEach(function (item) {
        var img = item.querySelector('img');
        if (img && !img.getAttribute('width') && !img.complete) {
            img.addEventListener('load', function () { layout(true); }, { once: true });
        }
    });

    var timer;
    window.addEventListener('resize', function () {
        clearTimeout(timer);
        timer = setTimeout(function () { layout(false); }, 150);
    });
})();
</script>

<?php include($_SERVER['DOCUMENT_ROOT'] . "/wedding/includes/footer.php"); ?>
