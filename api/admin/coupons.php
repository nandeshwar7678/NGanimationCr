
<?php

header("Content-Type: application/json; charset=UTF-8");

$allowedOrigins = [
    "http://localhost:5173",
    "https://aicloudetools.com"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => true,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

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

function readJsonInput() {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        sendResponse(false, "Invalid JSON data.", [], 400);
    }

    return $data;
}

function normalizeCouponCode($code) {
    return strtoupper(trim((string)$code));
}

function validateExpiry($value) {
    if ($value === null || trim((string)$value) === "") {
        return null;
    }

    $value = trim((string)$value);
    $date = DateTime::createFromFormat("Y-m-d H:i:s", $value);

    if (!$date || $date->format("Y-m-d H:i:s") !== $value) {
        return false;
    }

    return $value;
}

function validateCouponFields($data, $existing = null) {
    global $pdo;

    $code = normalizeCouponCode(
        $data["code"] ?? ($existing["code"] ?? "")
    );

    $discount = array_key_exists("discount_percent", $data)
        ? filter_var($data["discount_percent"], FILTER_VALIDATE_INT)
        : (int)($existing["discount_percent"] ?? 0);

    $courseValue = array_key_exists("course_id", $data)
        ? $data["course_id"]
        : ($existing["course_id"] ?? null);

    $courseId = (
        $courseValue === null ||
        $courseValue === "" ||
        (int)$courseValue === 0
    ) ? null : filter_var($courseValue, FILTER_VALIDATE_INT);

    $active = array_key_exists("is_active", $data)
        ? filter_var($data["is_active"], FILTER_VALIDATE_INT)
        : (int)($existing["is_active"] ?? 1);

    $expiryInput = array_key_exists("expires_at", $data)
        ? $data["expires_at"]
        : ($existing["expires_at"] ?? null);

    $expiry = validateExpiry($expiryInput);

    $maxUsesInput = array_key_exists("max_uses", $data)
        ? $data["max_uses"]
        : ($existing["max_uses"] ?? null);

    $maxUses = (
        $maxUsesInput === null ||
        $maxUsesInput === "" ||
        (int)$maxUsesInput === 0
    ) ? null : filter_var($maxUsesInput, FILTER_VALIDATE_INT);

    if (
        $code === "" ||
        strlen($code) < 3 ||
        strlen($code) > 50 ||
        !preg_match("/^[A-Z0-9_-]+$/", $code)
    ) {
        sendResponse(
            false,
            "Coupon code must be 3-50 characters and contain only letters, numbers, hyphens or underscores.",
            [],
            400
        );
    }

    if ($discount === false || $discount < 1 || $discount > 100) {
        sendResponse(
            false,
            "Discount percentage must be between 1 and 100.",
            [],
            400
        );
    }

    if ($courseId === false || ($courseId !== null && $courseId < 1)) {
        sendResponse(false, "Invalid course selected.", [], 400);
    }

    if (!in_array($active, [0, 1], true)) {
        sendResponse(false, "Invalid coupon status.", [], 400);
    }

    if ($expiry === false) {
        sendResponse(
            false,
            "Invalid expiry date. Please select a valid date and time.",
            [],
            400
        );
    }

    if ($maxUses === false || ($maxUses !== null && $maxUses < 1)) {
        sendResponse(
            false,
            "Maximum uses must be a positive number or left empty.",
            [],
            400
        );
    }

    if ($courseId !== null) {
        $courseCheck = $pdo->prepare(
            "SELECT id FROM courses WHERE id = ? LIMIT 1"
        );
        $courseCheck->execute([$courseId]);

        if (!$courseCheck->fetchColumn()) {
            sendResponse(false, "Selected course does not exist.", [], 404);
        }
    }

    return [
        "code" => $code,
        "discount_percent" => (int)$discount,
        "course_id" => $courseId,
        "is_active" => (int)$active,
        "expires_at" => $expiry,
        "max_uses" => $maxUses
    ];
}

// Login required
if (!isset($_SESSION["user_id"])) {
    sendResponse(false, "Please login first.", [], 401);
}

require_once __DIR__ . "/../config/database.php";

try {
    // Admin authorization
    $auth = $pdo->prepare(
        "SELECT role FROM users WHERE id = ? LIMIT 1"
    );
    $auth->execute([$_SESSION["user_id"]]);
    $user = $auth->fetch(PDO::FETCH_ASSOC);

    if (!$user || $user["role"] !== "admin") {
        sendResponse(false, "Admin access denied.", [], 403);
    }

    $method = $_SERVER["REQUEST_METHOD"];

    // GET: list coupons
    if ($method === "GET") {
        $stmt = $pdo->query(
            "SELECT
                cp.id,
                cp.code,
                cp.discount_percent,
                cp.course_id,
                cp.is_active,
                cp.expires_at,
                cp.max_uses,
                cp.used_count,
                cp.created_at,
                c.title AS course_title
             FROM coupons cp
             LEFT JOIN courses c ON c.id = cp.course_id
             ORDER BY cp.id DESC"
        );

        $coupons = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($coupons as &$coupon) {
            $coupon["id"] = (int)$coupon["id"];
            $coupon["discount_percent"] = (int)$coupon["discount_percent"];
            $coupon["course_id"] = $coupon["course_id"] !== null
                ? (int)$coupon["course_id"]
                : null;
            $coupon["is_active"] = (int)$coupon["is_active"];
            $coupon["max_uses"] = $coupon["max_uses"] !== null
                ? (int)$coupon["max_uses"]
                : null;
            $coupon["used_count"] = (int)$coupon["used_count"];
        }
        unset($coupon);

        sendResponse(true, "Coupons loaded successfully.", [
            "coupons" => $coupons
        ]);
    }

    // POST: create coupon
    if ($method === "POST") {
        $data = readJsonInput();
        $coupon = validateCouponFields($data);

        $check = $pdo->prepare(
            "SELECT id FROM coupons WHERE code = ? LIMIT 1"
        );
        $check->execute([$coupon["code"]]);

        if ($check->fetch()) {
            sendResponse(false, "This coupon code already exists.", [], 409);
        }

        $stmt = $pdo->prepare(
            "INSERT INTO coupons
                (code, discount_percent, course_id, is_active,
                 expires_at, max_uses)
             VALUES (?, ?, ?, ?, ?, ?)"
        );

        $stmt->execute([
            $coupon["code"],
            $coupon["discount_percent"],
            $coupon["course_id"],
            $coupon["is_active"],
            $coupon["expires_at"],
            $coupon["max_uses"]
        ]);

        sendResponse(true, "Coupon created successfully.", [
            "coupon_id" => (int)$pdo->lastInsertId()
        ], 201);
    }

    // PUT: update coupon
    if ($method === "PUT") {
        $data = readJsonInput();
        $id = (int)($data["id"] ?? 0);

        if ($id < 1) {
            sendResponse(false, "Valid coupon ID is required.", [], 400);
        }

        $find = $pdo->prepare(
            "SELECT * FROM coupons WHERE id = ? LIMIT 1"
        );
        $find->execute([$id]);
        $existing = $find->fetch(PDO::FETCH_ASSOC);

        if (!$existing) {
            sendResponse(false, "Coupon not found.", [], 404);
        }

        $coupon = validateCouponFields($data, $existing);

        if (
            $coupon["max_uses"] !== null &&
            $coupon["max_uses"] < (int)$existing["used_count"]
        ) {
            sendResponse(
                false,
                "Maximum uses cannot be less than coupons already redeemed.",
                [],
                400
            );
        }

        $duplicate = $pdo->prepare(
            "SELECT id FROM coupons WHERE code = ? AND id <> ? LIMIT 1"
        );
        $duplicate->execute([$coupon["code"], $id]);

        if ($duplicate->fetch()) {
            sendResponse(false, "This coupon code already exists.", [], 409);
        }

        $stmt = $pdo->prepare(
            "UPDATE coupons
             SET code = ?,
                 discount_percent = ?,
                 course_id = ?,
                 is_active = ?,
                 expires_at = ?,
                 max_uses = ?
             WHERE id = ?"
        );

        $stmt->execute([
            $coupon["code"],
            $coupon["discount_percent"],
            $coupon["course_id"],
            $coupon["is_active"],
            $coupon["expires_at"],
            $coupon["max_uses"],
            $id
        ]);

        sendResponse(true, "Coupon updated successfully.", [
            "coupon_id" => $id
        ]);
    }

    // DELETE: delete unused coupon, deactivate used coupon
    if ($method === "DELETE") {
        $data = readJsonInput();
        $id = (int)($data["id"] ?? 0);

        if ($id < 1) {
            sendResponse(false, "Valid coupon ID is required.", [], 400);
        }

        $find = $pdo->prepare(
            "SELECT id FROM coupons WHERE id = ? LIMIT 1"
        );
        $find->execute([$id]);

        if (!$find->fetch()) {
            sendResponse(false, "Coupon not found.", [], 404);
        }

        $usage = $pdo->prepare(
            "SELECT COUNT(*) FROM orders WHERE coupon_id = ?"
        );
        $usage->execute([$id]);
        $orderCount = (int)$usage->fetchColumn();

        if ($orderCount > 0) {
            $deactivate = $pdo->prepare(
                "UPDATE coupons SET is_active = 0 WHERE id = ?"
            );
            $deactivate->execute([$id]);

            sendResponse(
                true,
                "Coupon has order history, so it was deactivated instead of deleted.",
                ["deactivated" => true]
            );
        }

        $delete = $pdo->prepare(
            "DELETE FROM coupons WHERE id = ?"
        );
        $delete->execute([$id]);

        sendResponse(true, "Coupon deleted successfully.", [
            "deactivated" => false
        ]);
    }

    sendResponse(false, "Method not allowed.", [], 405);

} catch (Throwable $e) {
    error_log("Admin coupons API error: " . $e->getMessage());

    sendResponse(
        false,
        "Server error while managing coupons.",
        [],
        500
    );
}
