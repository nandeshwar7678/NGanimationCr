
<?php

header("Content-Type: application/json; charset=UTF-8");

// Allowed website origins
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

// Handle preflight request
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

// Only POST requests allowed
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);
    exit;
}

require_once __DIR__ . "/../config/database.php";

// Read JSON input
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request data."
    ]);
    exit;
}

// Get form data
$name = trim($data["name"] ?? "");
$email = strtolower(trim($data["email"] ?? ""));
$phone = trim($data["phone"] ?? "");
$password = $data["password"] ?? "";

// Validate required fields
if (
    $name === "" ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    !preg_match("/^[0-9]{10}$/", $phone) ||
    !is_string($password) ||
    strlen($password) < 8
) {
    http_response_code(422);

    echo json_encode([
        "success" => false,
        "message" => "Enter a valid name, email, 10-digit mobile number and password of at least 8 characters."
    ]);
    exit;
}

try {

    // Check duplicate email
    $checkEmail = $pdo->prepare(
        "SELECT id FROM users WHERE email = ? LIMIT 1"
    );

    $checkEmail->execute([$email]);

    if ($checkEmail->fetch()) {
        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "Email already registered."
        ]);
        exit;
    }

    // Check duplicate mobile number
    $checkPhone = $pdo->prepare(
        "SELECT id FROM users WHERE phone = ? LIMIT 1"
    );

    $checkPhone->execute([$phone]);

    if ($checkPhone->fetch()) {
        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "Mobile number already registered."
        ]);
        exit;
    }

    // Secure password hashing
    $hash = password_hash($password, PASSWORD_DEFAULT);

    // Insert new student
    $stmt = $pdo->prepare(
        "INSERT INTO users
        (name, email, phone, password_hash, role)
        VALUES (?, ?, ?, ?, 'student')"
    );

    $stmt->execute([
        $name,
        $email,
        $phone,
        $hash
    ]);

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Registration successful. You can now log in."
    ]);

} catch (PDOException $e) {

    error_log("Registration error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Registration failed. Please try again."
    ]);
}
