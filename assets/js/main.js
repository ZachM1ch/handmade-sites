// Gallery lightbox: click any image inside .gallery to view it full size.
(function () {
    var images = document.querySelectorAll('.gallery img');
    if (!images.length || typeof HTMLDialogElement === 'undefined') return;

    var dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.innerHTML = '<button class="lightbox-close" type="button" aria-label="Close">&times;</button><img alt="">';
    document.body.appendChild(dialog);

    var full = dialog.querySelector('img');

    images.forEach(function (img) {
        img.addEventListener('click', function () {
            full.src = img.currentSrc || img.src;
            full.alt = img.alt;
            dialog.showModal();
        });
    });

    // Close on button, or on any click (backdrop or image)
    dialog.addEventListener('click', function () { dialog.close(); });
})();
