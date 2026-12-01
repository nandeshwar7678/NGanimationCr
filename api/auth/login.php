
<?php

header("X-Login-File: my-login-php");
header("Content-Type: application/json; charset=utf-8");

$allowedOrigins = [
    "http://localhost:5173",
    "https://aicloudetools.com",
    "https://www.aicloudetools.com"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

function sendResponse($status, $data) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    sendResponse(405, [
        "success" => false,
        "message" => "Method not allowed."
    ]);
}

// HTTPS session cookie settings
session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => true,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

require_once __DIR__ . "/../config/database.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    sendResponse(400, [
        "success" => false,
        "message" => "Invalid request data."
    ]);
}

// Accept email or mobile number
$identifier = trim(
    $data["identifier"] ??
    $data["email"] ??
    ""
);

$password = $data["password"] ?? "";

if (
    $identifier === "" ||
    !is_string($password) ||
    $password === ""
) {
    sendResponse(422, [
        "success" => false,
        "message" => "Email/mobile number and password required."
    ]);
}

try {

    // Determine whether identifier is an email or mobile number
    if (filter_var($identifier, FILTER_VALIDATE_EMAIL)) {

        $stmt = $pdo->prepare(
            "SELECT id, name, email, password_hash, role, account_status
             FROM users
             WHERE email = ?
             LIMIT 1"
        );

        $stmt->execute([
            strtolower($identifier)
        ]);

    } elseif (preg_match("/^[0-9]{10}$/", $identifier)) {

        $stmt = $pdo->prepare(
            "SELECT id, name, email, password_hash, role, account_status
             FROM users
             WHERE phone = ?
             LIMIT 1"
        );

        $stmt->execute([
            $identifier
        ]);

    } else {

        sendResponse(422, [
            "success" => false,
            "message" => "Enter a valid email address or 10-digit mobile number."
        ]);
    }

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Verify password
    if (
        !$user ||
        !password_verify($password, $user["password_hash"])
    ) {
        sendResponse(401, [
            "success" => false,
            "message" => "Invalid email/mobile number or password."
        ]);
    }

    // Block inactive student accounts
    if (
        $user["role"] === "student" &&
        $user["account_status"] !== "active"
    ) {
        sendResponse(403, [
            "success" => false,
            "message" => "Your account is inactive. Please contact the administrator."
        ]);
    }

    // Secure session
    session_regenerate_id(true);

    $_SESSION["user_id"] = (int) $user["id"];
    $_SESSION["user_role"] = $user["role"];

    sendResponse(200, [
        "success" => true,
        "message" => "Login successful.",
        "user" => [
            "id" => (int) $user["id"],
            "name" => $user["name"],
            "email" => $user["email"],
            "role" => $user["role"]
        ]
    ]);

} catch (Throwable $e) {

    error_log("Login error: " . $e->getMessage());

    sendResponse(500, [
        "success" => false,
        "message" => "Login failed. Please try again."
    ]);
}
