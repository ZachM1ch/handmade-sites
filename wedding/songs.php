<?php
$pageTitle = "Song Requests";

$success = false;
$error   = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    require($_SERVER['DOCUMENT_ROOT']."/wedding/db.php");

    $name       = trim($_POST['name'] ?? '');
    $song_title = trim($_POST['song_title'] ?? '');
    $artist     = trim($_POST['artist'] ?? '');

    if ($song_title) {
        try {
            $stmt = $pdo->prepare("INSERT INTO song_requests (name, song_title, artist) VALUES (?, ?, ?)");
            $stmt->execute([$name, $song_title, $artist]);
            $success = true;
        } catch (PDOException $e) {
            $error = true;
        }
    } else {
        $error = true;
    }
}

include($_SERVER['DOCUMENT_ROOT']."/wedding/includes/header.php");
?>

<section class="card">
    <h1 data-en="Song Requests" data-es="Petición de Canciones">Song Requests</h1>
    <p data-en="Help us build the perfect playlist! Submit a song you'd love to hear at the reception."
       data-es="¡Ayúdenos a crear la lista de reproducción perfecta! Envíe una canción que le gustaría escuchar en la recepción.">
        Help us build the perfect playlist! Submit a song you'd love to hear at the reception.
    </p>

    <?php if ($success): ?>
        <p class="notice success" data-en="Thank you for your request!" data-es="¡Gracias por su petición!">
            Thank you for your request!
        </p>
    <?php elseif ($error): ?>
        <p class="notice error" data-en="Something went wrong. Please try again."
           data-es="Algo salió mal. Por favor inténtelo de nuevo.">
            Something went wrong. Please try again.
        </p>
    <?php endif; ?>

    <?php if (!$success): ?>
    <form method="POST" action="/wedding/songs.php">

        <div class="form-field">
            <label for="song-name" data-en="Your Name (optional)" data-es="Su Nombre (opcional)">Your Name (optional)</label>
            <input type="text" id="song-name" name="name" autocomplete="name">
        </div>

        <div class="form-field">
            <label for="song-title" data-en="Song Title <span class='req'>*</span>" data-es="Título de la Canción <span class='req'>*</span>">Song Title <span class='req'>*</span></label>
            <input type="text" id="song-title" name="song_title" required>
        </div>

        <div class="form-field">
            <label for="song-artist" data-en="Artist" data-es="Artista">Artist</label>
            <input type="text" id="song-artist" name="artist">
        </div>

        <button type="submit" class="btn" data-en="Submit Request" data-es="Enviar Petición">Submit Request</button>

    </form>
    <?php endif; ?>
</section>

<?php include($_SERVER['DOCUMENT_ROOT']."/wedding/includes/footer.php"); ?>
