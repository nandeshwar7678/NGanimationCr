
<?php

header("Content-Type: application/json; charset=utf-8");

$allowedOrigins = [
    "http://localhost:5173",
    "https://aicloudetools.com"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

function sendResponse($success, $message, $extra = [], $status = 200) {
    http_response_code($status);

    echo json_encode(
        array_merge([
            "success" => $success,
            "message" => $message
        ], $extra),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    sendResponse(false, "Method not allowed.", [], 405);
}

require_once __DIR__ . "/../config/database.php";

try {

    // Get course slug
    $slug = trim($_GET["slug"] ?? "");

    if ($slug === "") {
        sendResponse(false, "Course slug is required.", [], 400);
    }

    // Find published course
    $courseStmt = $pdo->prepare(
        "SELECT id, title, slug
         FROM courses
         WHERE slug = ? AND published = 1
         LIMIT 1"
    );

    $courseStmt->execute([$slug]);

    $course = $courseStmt->fetch(PDO::FETCH_ASSOC);

    if (!$course) {
        sendResponse(false, "Course not found.", [], 404);
    }

    $courseId = (int) $course["id"];

    // Fetch public lesson titles and descriptions
    $lessonStmt = $pdo->prepare(
        "SELECT id, title, description, position
         FROM lessons
         WHERE course_id = ?
         ORDER BY position ASC, id ASC"
    );

    $lessonStmt->execute([$courseId]);

    $lessons = $lessonStmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($lessons as &$lesson) {
        $lesson["id"] = (int) $lesson["id"];
        $lesson["position"] = (int) $lesson["position"];
    }

    unset($lesson);

    sendResponse(true, "Lessons loaded successfully.", [
        "course" => [
            "id" => $courseId,
            "title" => $course["title"],
            "slug" => $course["slug"]
        ],
        "lessons" => $lessons
    ]);

} catch (Throwable $e) {

    error_log("Public lessons API error: " . $e->getMessage());

    sendResponse(
        false,
        "Server error while loading lessons.",
        [],
        500
    );
}
