<?php
session_start();
header('Content-Type: application/json');

$UPLOAD_DIR = __DIR__ . "/users/";
$userId = $_SESSION['user_id'] ?? null;
$userId = $_POST["userId"] ?? null;
$reason = $_POST["reason"] ?? "unknown"; // ✅ Capture the reason (logout, browser_close, etc.)
$userDir = $UPLOAD_DIR . $userId . "/";
$processedDir = $userDir . "processed/";

if (!$userId) {
    die(json_encode(["error" => "User authentication failed."]));
}

// ✅ Find and kill the process
$pidFile = "{$processedDir}/process.pid";
if (file_exists($pidFile)) {
    $pid = file_get_contents($pidFile);
    exec("kill -9 $pid"); // Forcefully terminate process
    unlink($pidFile);
}

// ✅ Only create `stop.txt` if the user is logging out, not closing the tab or browser
if ($reason === "clear") {
    file_put_contents("{$processedDir}/stop.txt", "1");
    // ✅ Send response based on the reason
    $message = "User data cleared successfully.";
    echo json_encode(["message" => $message]);
}
?>