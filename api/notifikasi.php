<?php
/** Endpoint compatibility wrapper: URL, HTTP methods and JSON contract unchanged. */
require_once __DIR__ . '/../app/Controllers/NotifikasiController.php';
(new NotifikasiController())->handle();
