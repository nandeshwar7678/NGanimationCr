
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
    header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);

    exit;
}

require_once __DIR__ . "/../config/database.php";

try {
    $sql = "
        SELECT
            id,
            title,
            slug,
            description,
            price_paise,
            original_price_paise,
            thumbnail_url,
            level,
            duration
        FROM courses
        WHERE published = 1
        ORDER BY id DESC
    ";

    $stmt = $pdo->query($sql);
    $courses = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($courses as &$course) {

        $course["id"] = (int) $course["id"];

        // Selling price
        $course["price_paise"] = (int) $course["price_paise"];
        $course["price"] = $course["price_paise"] / 100;

        // Original price
        $course["original_price_paise"] =
            (int) ($course["original_price_paise"] ?? 0);

        $course["original_price"] =
            $course["original_price_paise"] / 100;

        // Discount calculation
        if (
            $course["original_price_paise"] > 0 &&
            $course["original_price_paise"] > $course["price_paise"]
        ) {
            $discount = (
                ($course["original_price_paise"] - $course["price_paise"])
                / $course["original_price_paise"]
            ) * 100;

            $course["discount_percent"] = (int) round($discount);

            $course["savings_paise"] =
                $course["original_price_paise"] - $course["price_paise"];

            $course["savings"] = $course["savings_paise"] / 100;

        } else {
            $course["discount_percent"] = 0;
            $course["savings_paise"] = 0;
            $course["savings"] = 0;
        }
    }

    unset($course);

    echo json_encode([
        "success" => true,
        "courses" => $courses
    ]);

} catch (PDOException $e) {

    error_log("Courses API error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to fetch courses."
    ]);
}
