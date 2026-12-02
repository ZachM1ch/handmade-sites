<?php
$pageTitle = "RSVP";

$success = false;
$error = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST')
{
    require($_SERVER['DOCUMENT_ROOT'] . "/wedding/db.php");

    $name = trim($_POST['name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $attending = $_POST['attending'] ?? '';
    $entree = ($attending == 'yes' && $_POST['entree']) ? $_POST['entree'] : '';
    $dietary_notes = ($attending == 'yes' && trim($_POST['dietary_notes']) ? $_POST['dietary_notes'] : '');
    $message = trim($_POST['message'] ?? '');

    if ($name && in_array($attending, ['yes', 'no']))
    {
        try
        {
            $stmt = $pdo->prepare("INSERT INTO rsvps (name, email, attending, entree, dietary_notes, message) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$name, $email, $attending, $entree, $dietary_notes, $message]);
            $success = true;
        }
        catch (PDOException $e)
        {
            $error = true;
        }
    }
    else
    {
        $error = true;
    }
}

include($_SERVER['DOCUMENT_ROOT'] . "/wedding/includes/header.php");
?>

<section class="card">
    <h1 data-en="RSVP" data-es="Confirmación de Asistencia">RSVP</h1>

    <?php if ($success): ?>
        <p class="notice success" data-en="Thank you! Your RSVP has been received." data-es="¡Gracias! Su confirmación ha sido recibida.">
            Thank you! Your RSVP has been received.
        </p>
    <?php elseif ($error): ?>
        <p class="notice error" data-en="Something went wrong. Please try again or contact us directly."
           data-es="Algo salió mal. Por favor inténtelo de nuevo o contáctenos directamente.">
            Something went wrong. Please try again or contact us directly.
        </p>
    <?php endif; ?>

    <?php if (!$success): ?>
        <form method="POST" action="/wedding/rsvp.php">

            <div class="form-field">
                <label for="rsvp-name" data-en="Your Name <span class='req'>*</span>" data-es="Su Nombre <span class='req'>*</span>">Your Name <span class='req'>*</span></label>
                <input type="text" id="rsvp-name" name="name" required autocomplete="name">
            </div>

            <div class="form-field">
                <label for="rsvp-email" data-en="Email Address" data-es="Correo Electrónico">Email Address</label>
                <input type="email" id="rsvp-email" name="email" autocomplete="email">
            </div>

            <div class="form-field">
                <label for="attendingDropdown" data-en="Will you be attending? <span class='req'>*</span>" data-es="¿Asistirá? <span class='req'>*</span>">Will you be attending? <span class='req'>*</span></label>
                <select id="attendingDropdown" name="attending" required>
                    <option value="" data-en="-- Select --" data-es="-- Seleccionar --">-- Select --</option>
                    <option value="yes" data-en="Yes, I will attend" data-es="Sí, asistiré">Yes, I will attend</option>
                    <option value="no" data-en="No, I cannot attend" data-es="No, no podré asistir">No, I cannot attend</option>
                </select>
            </div>

            <div id="foodFields">
                <dl class="menu-list">
                    <div>
                        <dt>Beef</dt>
                        <dd data-en="Slow cooked boneless black angus short rib" data-es="Slow cooked boneless black angus short rib">Slow cooked boneless black angus short rib</dd>
                    </div>
                    <div>
                        <dt>Chicken</dt>
                        <dd data-en="Chicken breast, citrus brined all natural" data-es="Chicken breast, citrus brined all natural">Chicken breast, citrus brined all natural</dd>
                    </div>
                    <div>
                        <dt>Fish</dt>
                        <dd data-en="Salmon herb and citrus marinated. Orange, honey and dill sour crème sauce" data-es="Salmon herb and citrus marinated. Orange, honey and dill sour crème sauce">Salmon herb and citrus marinated. Orange, honey and dill sour crème sauce</dd>
                    </div>
                    <div>
                        <dt>Vegetable</dt>
                        <dd data-en="Vegetable Napoleon" data-es="Vegetable Napoleon">Vegetable Napoleon</dd>
                    </div>
                </dl>

                <div class="form-field">
                    <label for="rsvp-entree" data-en="Food: <span class='req'>*</span>" data-es="Comida: <span class='req'>*</span>">Food: <span class='req'>*</span></label>
                    <select id="rsvp-entree" name="entree">
                        <option value="" data-en="-- Select --" data-es="-- Seleccionar --">-- Select --</option>
                        <option value="beef" data-en="Beef" data-es="Beef">Beef</option>
                        <option value="chix" data-en="Chicken" data-es="Chicken">Chicken</option>
                        <option value="fish" data-en="Fish" data-es="Fish">Fish</option>
                        <option value="veg" data-en="Vegetable" data-es="Vegetable">Vegetable</option>
                    </select>
                </div>

                <div class="form-field">
                    <label for="rsvp-dietary" data-en="Dietary Restrictions or Allergies" data-es="Restricciones Dietéticas o Alergias">Dietary Restrictions or Allergies</label>
                    <textarea id="rsvp-dietary" name="dietary_notes" rows="3"></textarea>
                </div>
            </div>

            <script>
                const attendingDropdown = document.getElementById('attendingDropdown');
                const foodFields = document.getElementById('foodFields');
                foodFields.style.display = 'none';

                // Listen for selection changes
                attendingDropdown.addEventListener('change', function ()
                {
                    // If the user selected 'yes', show the fields. Otherwise, hide them.
                    if (this.value === 'yes')
                    {
                        foodFields.style.display = 'block';
                    }
                    else
                    {
                        foodFields.style.display = 'none';
                    }
                });
            </script>

            <div class="form-field">
                <label for="rsvp-message" data-en="Message for the Couple (optional)" data-es="Mensaje para la Pareja (opcional)">Message for the Couple (optional)</label>
                <textarea id="rsvp-message" name="message" rows="4"></textarea>
            </div>

            <button type="submit" class="btn" data-en="Submit RSVP" data-es="Enviar Confirmación">Submit RSVP</button>

        </form>
    <?php endif; ?>
</section>

<?php include($_SERVER['DOCUMENT_ROOT'] . "/wedding/includes/footer.php"); ?>
