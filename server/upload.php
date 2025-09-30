<?php
/**
 * Multi-file upload endpoint
 * - Target folders: /server/users/<userId>/uploads and processed
 * - Accepts FormData with: method=upload-files, userId, files[]  (or single "file")
 * - Responds JSON: { message, userId, saved: [], errors: [] }
 */
declare(strict_types=1);
session_start();

// ---------- CORS / Headers ----------
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

ini_set('max_execution_time', (string)(3 * 60 * 60)); // 3 hours for large uploads

$UPLOAD_ROOT = __DIR__ . "/users/";  // base: /server/users/

// ---------- Helpers ----------
function json_out(array $data, int $code = 200): void {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

/**
 * Ensure this directory structure exists:
 * /server/users
 * /server/users/<userId>
 * /server/users/<userId>/uploads
 * /server/users/<userId>/processed
 */
function ensureDirectories(string $root, string $userId): array {
  if (!is_dir($root) && !mkdir($root, 0777, true) && !is_dir($root)) {
    json_out(["error" => "Cannot create users root directory"], 500);
  }
  $userDir = rtrim($root, "/") . "/" . $userId;
  $uploads = $userDir . "/uploads";
  $processed = $userDir . "/processed";

  foreach ([$userDir, $uploads, $processed] as $dir) {
    if (!is_dir($dir) && !mkdir($dir, 0777, true) && !is_dir($dir)) {
      json_out(["error" => "Cannot create directory: $dir"], 500);
    }
  }
  return [$userDir, $uploads, $processed];
}

function safe_filename(string $name): string {
  // keep letters, numbers, dots, dashes, underscores; replace others
  $name = preg_replace('/[^\p{L}\p{N}\.\-_ ]/u', '_', $name);
  $name = preg_replace('/\s+/', '_', $name);
  return trim((string)$name, "._");
}

// ---------- Request validation ----------
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
  json_out(["error" => "Invalid request method"], 405);
}

$method = $_POST["method"] ?? null;
$userId = $_POST["userId"] ?? null;

if (!$method || !$userId) {
  json_out(["error" => "Missing method or userId"], 400);
}

if (!preg_match('/^[a-zA-Z0-9_.@\-]+$/', $userId)) {
  json_out(["error" => "Invalid userId"], 400);
}

// ---------- Router ----------
try {
  switch ($method) {
    case "upload-files": // Preferred
    case "upload-file":  // Backward compatible
      [$userDir, $uploadsDir] = ensureDirectories($UPLOAD_ROOT, $userId);

      // Accept "files[]" (multiple) or "file" (single)
      $field = isset($_FILES['files']) ? 'files' : (isset($_FILES['file']) ? 'file' : null);
      if (!$field) json_out(["error" => "No files received. Use files[] or file."], 400);

      // Normalize to arrays
      $names = (array)($_FILES[$field]['name'] ?? []);
      $tmps  = (array)($_FILES[$field]['tmp_name'] ?? []);
      $errs  = (array)($_FILES[$field]['error'] ?? []);
      $sizes = (array)($_FILES[$field]['size'] ?? []);

      $maxBytes = 500 * 1024 * 1024; // 500 MB per file
      $finfo = new finfo(FILEINFO_MIME_TYPE);
      $allowed = [
        // Images
        'image/jpeg','image/png','image/gif','image/webp','image/svg+xml',
        // Docs
        'application/pdf','text/plain','text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        // Archives
        'application/zip','application/x-zip-compressed',
        // XML
        'application/xml','text/xml'
      ];

      $saved = [];
      $errors = [];

      for ($i = 0; $i < count($names); $i++) {
        $orig = (string)$names[$i];
        $tmp  = (string)$tmps[$i];
        $err  = (int)$errs[$i];
        $size = (int)$sizes[$i];

        if ($err !== UPLOAD_ERR_OK) {
          $errors[] = ["original" => $orig, "message" => "Upload error code $err"];
          continue;
        }
        if (!is_uploaded_file($tmp)) {
          $errors[] = ["original" => $orig, "message" => "Temporary upload missing"];
          continue;
        }
        if ($size > $maxBytes) {
          $errors[] = ["original" => $orig, "message" => "File exceeds 500 MB"];
          continue;
        }

        $mime = $finfo->file($tmp) ?: 'application/octet-stream';
        if (!in_array($mime, $allowed, true)) {
          $errors[] = ["original" => $orig, "message" => "MIME not allowed: $mime"];
          continue;
        }

        $base = safe_filename(pathinfo($orig, PATHINFO_FILENAME));
        $ext  = strtolower((string)pathinfo($orig, PATHINFO_EXTENSION));
        $unique = $base . '_' . date('Ymd_His') . '_' . uniqid();
        $dest = $uploadsDir . '/' . $unique . ($ext ? ".$ext" : '');

        if (!move_uploaded_file($tmp, $dest)) {
          $errors[] = ["original" => $orig, "message" => "Failed to save file"];
          continue;
        }
        @chmod($dest, 0644);

        $saved[] = [
          "original" => $orig,
          "saved_as" => basename($dest),
          "path"     => "users/$userId/uploads/" . basename($dest),
          "size"     => $size,
          "mime"     => $mime,
        ];
      }

      json_out([
        "message" => "Upload complete",
        "userId"  => $userId,
        "saved"   => $saved,
        "errors"  => $errors
      ]);
      break;

    default:
      json_out(["error" => "Invalid method"], 400);
  }
} catch (Throwable $e) {
  json_out(["error" => $e->getMessage()], 500);
}
