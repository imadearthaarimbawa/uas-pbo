<?php
// Optional API entry point; endpoint-specific URLs remain supported.
http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['error' => 'Endpoint tidak ditemukan.'], JSON_UNESCAPED_UNICODE);
