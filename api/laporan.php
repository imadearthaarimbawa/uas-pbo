<?php
/** Endpoint compatibility wrapper: URL, HTTP methods and JSON contract unchanged. */
require_once __DIR__ . '/../app/Controllers/LaporanController.php';
(new LaporanController())->handle();
