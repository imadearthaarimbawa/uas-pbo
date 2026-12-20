<?php
/** Endpoint kelola pengguna (khusus admin). */
require_once __DIR__ . '/../app/Controllers/AdminController.php';
(new AdminController())->handle();
