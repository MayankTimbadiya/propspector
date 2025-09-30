<?php
// ✅ Set timezone (modify based on your server location)
date_default_timezone_set("UTC");

// ✅ Define the user directories path
$UPLOAD_DIR = __DIR__ . "/users/";

// ✅ Log file for tracking
$logDir = __DIR__ . "/log"; // ✅ Define log folder
$logFile = $logDir . "/delete_log.txt"; // ✅ Log file path

// ✅ Ensure the `log` directory exists before writing logs
if (!is_dir($logDir)) {
    mkdir($logDir, 0777, true); // ✅ Create the `log/` directory if it doesn't exist
}
// ✅ Function to delete user directories
function deleteUserDirectories($userId, $UPLOAD_DIR)
{
    $userDir = $UPLOAD_DIR . $userId;
    $uploadDir = $userDir . "/uploads";
    $processedDir = $userDir . "/processed";

    if (is_dir($uploadDir)) {
        deleteFolder($uploadDir);
    }
    if (is_dir($processedDir)) {
        deleteFolder($processedDir);
    }
    if (is_dir($userDir)) {
        deleteFolder($userDir);
    }
}

// ✅ Function to recursively delete a folder
function deleteFolder($folderPath)
{
    if (!is_dir($folderPath)) {
        return;
    }

    $files = array_diff(scandir($folderPath), ['.', '..']);

    foreach ($files as $file) {
        $filePath = $folderPath . DIRECTORY_SEPARATOR . $file;
        is_dir($filePath) ? deleteFolder($filePath) : unlink($filePath);
    }
    rmdir($folderPath);
}

// ✅ Get all user directories & delete them
$users = array_diff(scandir($UPLOAD_DIR), ['.', '..']);
foreach ($users as $userId) {
    if (is_dir($UPLOAD_DIR . $userId)) {
        deleteUserDirectories($userId, $UPLOAD_DIR);
        file_put_contents($logFile, "[" . date("Y-m-d H:i:s") . "] ✅ Deleted user: $userId\n", FILE_APPEND);
    }
}

// ✅ Log completion
file_put_contents($logFile, "[" . date("Y-m-d H:i:s") . "] 🕛 Cleanup completed.\n", FILE_APPEND);

?>