
<?php

header("Content-Type: application/json; charset=utf-8");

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

header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

function sendResponse($status, $data)
{
    http_response_code($status);

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );

    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    sendResponse(405, [
        "success" => false,
        "message" => "Method not allowed."
    ]);
}

/*
|--------------------------------------------------------------------------
| SESSION
|--------------------------------------------------------------------------
*/

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => true,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

/*
|--------------------------------------------------------------------------
| REQUEST DATA
|--------------------------------------------------------------------------
*/

$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    sendResponse(400, [
        "success" => false,
        "message" => "Invalid request data."
    ]);
}

/*
|--------------------------------------------------------------------------
| COURSE ID
|--------------------------------------------------------------------------
*/

$courseId = filter_var(
    $input["course_id"] ?? null,
    FILTER_VALIDATE_INT
);

if (!$courseId || $courseId < 1) {
    sendResponse(400, [
        "success" => false,
        "message" => "Valid course ID is required."
    ]);
}

/*
|--------------------------------------------------------------------------
| COUPON CODE
|--------------------------------------------------------------------------
*/

$couponCode = strtoupper(trim(
    (string) ($input["coupon_code"] ?? "")
));

if (
    strlen($couponCode) > 50 ||
    (
        $couponCode !== "" &&
        !preg_match('/^[A-Z0-9_-]+$/', $couponCode)
    )
) {
    sendResponse(400, [
        "success" => false,
        "message" => "Invalid coupon code."
    ]);
}

/*
|--------------------------------------------------------------------------
| DATABASE AND PAYMENT CONFIGURATION
|--------------------------------------------------------------------------
*/

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../config/secrets.php";

if (
    !defined("RAZORPAY_KEY_ID") ||
    !defined("RAZORPAY_KEY_SECRET") ||
    !RAZORPAY_KEY_ID ||
    !RAZORPAY_KEY_SECRET
) {
    sendResponse(500, [
        "success" => false,
        "message" => "Payment configuration is incomplete."
    ]);
}

try {

    /*
    |--------------------------------------------------------------------------
    | 1. CHECK LOGIN SESSION
    |--------------------------------------------------------------------------
    */

    $userId = (int) ($_SESSION["user_id"] ?? 0);

    $isLoggedIn = $userId > 0;

    $customerName = "";
    $customerEmail = "";
    $mobile = "";

    /*
    |--------------------------------------------------------------------------
    | 2. LOGGED-IN USER
    |--------------------------------------------------------------------------
    */

    if ($isLoggedIn) {

        // Get user details from database using session ID.
        // No password or customer form data is required.

        $userStmt = $pdo->prepare(
            "SELECT
                id,
                name,
                email,
                mobile,
                role,
                account_status
             FROM users
             WHERE id = ?
             LIMIT 1"
        );

        $userStmt->execute([$userId]);

        $user = $userStmt->fetch(PDO::FETCH_ASSOC);

        if (!$user) {

            session_unset();
            session_destroy();

            sendResponse(401, [
                "success" => false,
                "message" => "Your session has expired. Please login again."
            ]);
        }

        if (
            $user["role"] === "student" &&
            isset($user["account_status"]) &&
            $user["account_status"] !== "active"
        ) {
            sendResponse(403, [
                "success" => false,
                "message" => "Your account is inactive. Payment is not allowed."
            ]);
        }

        $userId = (int) $user["id"];

        $customerName = trim(
            (string) $user["name"]
        );

        $customerEmail = strtolower(
            trim((string) $user["email"])
        );

        $mobile = preg_replace(
            '/\D+/',
            '',
            (string) ($user["mobile"] ?? "")
        );

        if (
            mb_strlen($customerName) < 2 ||
            !filter_var($customerEmail, FILTER_VALIDATE_EMAIL)
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "Your account profile is incomplete. Please update your profile."
            ]);
        }

        // Mobile is optional for an existing logged-in user.
        // Do not force the user to enter it again.

    } else {

        /*
        |--------------------------------------------------------------------------
        | 3. GUEST USER REGISTRATION
        |--------------------------------------------------------------------------
        */

        $customer = $input["customer"] ?? [];

        if (!is_array($customer)) {
            $customer = [];
        }

        $name = trim(
            (string) ($customer["name"] ?? "")
        );

        $email = strtolower(
            trim((string) ($customer["email"] ?? ""))
        );

        $mobile = preg_replace(
            '/\D+/',
            '',
            (string) ($customer["mobile"] ?? "")
        );

        $password = $customer["password"] ?? "";

        // Validate name
        if (
            mb_strlen($name) < 2 ||
            mb_strlen($name) > 100
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "Please enter a valid full name."
            ]);
        }

        // Validate email
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendResponse(400, [
                "success" => false,
                "message" => "Please enter a valid email address."
            ]);
        }

        // Validate mobile
        if (!preg_match('/^[6-9][0-9]{9}$/', $mobile)) {
            sendResponse(400, [
                "success" => false,
                "message" => "Please enter a valid 10-digit Indian mobile number."
            ]);
        }

        // Validate password
        if (
            !is_string($password) ||
            strlen($password) < 8 ||
            strlen($password) > 200
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "Password must be at least 8 characters."
            ]);
        }

        /*
        |--------------------------------------------------------------------------
        | CHECK EXISTING EMAIL
        |--------------------------------------------------------------------------
        */

        $existingStmt = $pdo->prepare(
            "SELECT
                id,
                name,
                email,
                mobile,
                password_hash,
                role,
                account_status
             FROM users
             WHERE email = ?
             LIMIT 1"
        );

        $existingStmt->execute([$email]);

        $existingUser = $existingStmt->fetch(PDO::FETCH_ASSOC);

        if ($existingUser) {

            // Existing account: verify password.
            if (
                !password_verify(
                    $password,
                    $existingUser["password_hash"]
                )
            ) {
                sendResponse(409, [
                    "success" => false,
                    "message" => "This email is already registered. Please login with your account first."
                ]);
            }

            if (
                $existingUser["role"] === "student" &&
                isset($existingUser["account_status"]) &&
                $existingUser["account_status"] !== "active"
            ) {
                sendResponse(403, [
                    "success" => false,
                    "message" => "Your account is inactive. Please contact support."
                ]);
            }

            $userId = (int) $existingUser["id"];

            $updateMobile = $pdo->prepare(
                "UPDATE users
                 SET mobile = ?
                 WHERE id = ?"
            );

            $updateMobile->execute([
                $mobile,
                $userId
            ]);

            $customerName = $existingUser["name"];
            $customerEmail = $existingUser["email"];

        } else {

            // New account registration.
            $passwordHash = password_hash(
                $password,
                PASSWORD_DEFAULT
            );

            try {

                $insertUser = $pdo->prepare(
                    "INSERT INTO users
                    (
                        name,
                        email,
                        mobile,
                        password_hash,
                        role
                    )
                    VALUES (?, ?, ?, ?, 'student')"
                );

                $insertUser->execute([
                    $name,
                    $email,
                    $mobile,
                    $passwordHash
                ]);

                $userId = (int) $pdo->lastInsertId();

                $customerName = $name;
                $customerEmail = $email;

            } catch (PDOException $e) {

                if ($e->getCode() === "23000") {
                    sendResponse(409, [
                        "success" => false,
                        "message" => "This email is already registered. Please login first."
                    ]);
                }

                throw $e;
            }
        }

        /*
        |--------------------------------------------------------------------------
        | LOGIN AFTER GUEST REGISTRATION/AUTHENTICATION
        |--------------------------------------------------------------------------
        */

        session_regenerate_id(true);

        $_SESSION["user_id"] = $userId;

        $_SESSION["user_role"] =
            $existingUser["role"] ?? "student";
    }

    /*
    |--------------------------------------------------------------------------
    | 4. FETCH COURSE
    |--------------------------------------------------------------------------
    */

    $courseStmt = $pdo->prepare(
        "SELECT
            id,
            title,
            price_paise,
            original_price_paise
         FROM courses
         WHERE id = ?
         AND published = 1
         LIMIT 1"
    );

    $courseStmt->execute([$courseId]);

    $course = $courseStmt->fetch(PDO::FETCH_ASSOC);

    if (!$course) {
        sendResponse(404, [
            "success" => false,
            "message" => "Course not found."
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 5. COURSE PRICING
    |--------------------------------------------------------------------------
    */

    $baseAmount = (int) $course["price_paise"];

    $originalAmount = (int) (
        $course["original_price_paise"] ?? $baseAmount
    );

    if ($baseAmount < 100) {
        sendResponse(400, [
            "success" => false,
            "message" => "Invalid course amount."
        ]);
    }

    if ($originalAmount < $baseAmount) {
        $originalAmount = $baseAmount;
    }

    $courseDiscountPaise = max(
        0,
        $originalAmount - $baseAmount
    );

    $courseDiscountPercent = $originalAmount > 0
        ? (int) round(
            ($courseDiscountPaise / $originalAmount) * 100
        )
        : 0;

    /*
    |--------------------------------------------------------------------------
    | 6. CHECK EXISTING ENROLLMENT
    |--------------------------------------------------------------------------
    */

    $enrollStmt = $pdo->prepare(
        "SELECT id
         FROM enrollments
         WHERE user_id = ?
         AND course_id = ?
         LIMIT 1"
    );

    $enrollStmt->execute([
        $userId,
        $courseId
    ]);

    if ($enrollStmt->fetch()) {
        sendResponse(409, [
            "success" => false,
            "already_enrolled" => true,
            "message" => "You are already enrolled in this course."
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 7. COUPON VALIDATION
    |--------------------------------------------------------------------------
    */

    $couponId = null;

    $couponDiscountPaise = 0;
    $couponDiscountPercent = 0;

    if ($couponCode !== "") {

        $couponStmt = $pdo->prepare(
            "SELECT
                id,
                code,
                discount_percent,
                course_id,
                is_active,
                expires_at,
                max_uses,
                used_count
             FROM coupons
             WHERE code = ?
             LIMIT 1"
        );

        $couponStmt->execute([$couponCode]);

        $coupon = $couponStmt->fetch(PDO::FETCH_ASSOC);

        if (!$coupon) {
            sendResponse(400, [
                "success" => false,
                "message" => "Invalid coupon code."
            ]);
        }

        // Active status
        if ((int) $coupon["is_active"] !== 1) {
            sendResponse(400, [
                "success" => false,
                "message" => "This coupon is currently inactive."
            ]);
        }

        // Expiry
        if (
            !empty($coupon["expires_at"]) &&
            strtotime($coupon["expires_at"]) <= time()
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "This coupon has expired."
            ]);
        }

        // Course-specific coupon
        if (
            $coupon["course_id"] !== null &&
            (int) $coupon["course_id"] !== $courseId
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "This coupon is not valid for this course."
            ]);
        }

        // Maximum usage
        if (
            $coupon["max_uses"] !== null &&
            (int) $coupon["used_count"] >=
            (int) $coupon["max_uses"]
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "This coupon has reached its maximum usage limit."
            ]);
        }

        $couponDiscountPercent = (int) $coupon["discount_percent"];

        if (
            $couponDiscountPercent < 1 ||
            $couponDiscountPercent > 99
        ) {
            sendResponse(400, [
                "success" => false,
                "message" => "This coupon has an invalid discount percentage."
            ]);
        }

        // Coupon applies to current selling price.
        $couponDiscountPaise = (int) floor(
            ($baseAmount * $couponDiscountPercent) / 100
        );

        $couponDiscountPaise = min(
            $couponDiscountPaise,
            $baseAmount
        );

        $couponId = (int) $coupon["id"];
    }

    /*
    |--------------------------------------------------------------------------
    | 8. FINAL PAYMENT AMOUNT
    |--------------------------------------------------------------------------
    */

    $finalAmount = $baseAmount - $couponDiscountPaise;

    if ($finalAmount < 100) {
        sendResponse(400, [
            "success" => false,
            "message" => "The final payable amount must be at least ₹1. Please contact support."
        ]);
    }

    $totalSavingsPaise = $originalAmount - $finalAmount;

    $totalDiscountPercent = $originalAmount > 0
        ? (int) round(
            ($totalSavingsPaise / $originalAmount) * 100
        )
        : 0;

    /*
    |--------------------------------------------------------------------------
    | 9. CREATE RAZORPAY ORDER
    |--------------------------------------------------------------------------
    */

    $receipt = "course_" .
        $courseId .
        "_user_" .
        $userId .
        "_" .
        bin2hex(random_bytes(6));

    $payload = [
        "amount" => $finalAmount,
        "currency" => "INR",
        "receipt" => $receipt,

        "notes" => [
            "user_id" => (string) $userId,
            "course_id" => (string) $courseId,
            "base_amount_paise" => (string) $baseAmount,
            "original_price_paise" => (string) $originalAmount,
            "coupon_code" => $couponCode,
            "coupon_discount_paise" => (string) $couponDiscountPaise
        ]
    ];

    $ch = curl_init(
        "https://api.razorpay.com/v1/orders"
    );

    if ($ch === false) {
        sendResponse(500, [
            "success" => false,
            "message" => "Unable to initialize payment gateway."
        ]);
    }

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_USERPWD =>
            RAZORPAY_KEY_ID . ":" . RAZORPAY_KEY_SECRET,
        CURLOPT_HTTPAUTH => CURLAUTH_BASIC,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json"
        ],
        CURLOPT_TIMEOUT => 30
    ]);

    $response = curl_exec($ch);

    $curlError = curl_error($ch);

    $httpCode = curl_getinfo(
        $ch,
        CURLINFO_HTTP_CODE
    );

    curl_close($ch);

    if ($response === false) {
        error_log(
            "Razorpay connection error: " . $curlError
        );

        sendResponse(502, [
            "success" => false,
            "message" => "Unable to connect to payment gateway."
        ]);
    }

    $razorpayOrder = json_decode($response, true);

    if (
        !in_array($httpCode, [200, 201], true) ||
        empty($razorpayOrder["id"])
    ) {
        error_log(
            "Razorpay order error: " . $response
        );

        sendResponse(502, [
            "success" => false,
            "message" => "Unable to create payment order."
        ]);
    }

    // Verify exact amount and currency returned by Razorpay.
    if (
        (int) ($razorpayOrder["amount"] ?? 0) !== $finalAmount ||
        strtoupper($razorpayOrder["currency"] ?? "") !== "INR"
    ) {
        error_log(
            "Razorpay amount/currency mismatch: " .
            $razorpayOrder["id"]
        );

        sendResponse(502, [
            "success" => false,
            "message" => "Payment amount verification failed."
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 10. SAVE PENDING ORDER
    |--------------------------------------------------------------------------
    */

    $insertOrder = $pdo->prepare(
        "INSERT INTO orders (
            user_id,
            course_id,
            razorpay_order_id,
            amount_paise,
            status,
            base_amount_paise,
            discount_paise,
            coupon_id,
            coupon_code
        )
        VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?)"
    );

    $insertOrder->execute([
        $userId,
        $courseId,
        $razorpayOrder["id"],
        $finalAmount,
        $baseAmount,
        $couponDiscountPaise,
        $couponId,
        $couponCode !== "" ? $couponCode : null
    ]);

    /*
    |--------------------------------------------------------------------------
    | 11. SEND RESPONSE
    |--------------------------------------------------------------------------
    */

    sendResponse(200, [
        "success" => true,

        "message" => "Payment order created successfully.",

        "key_id" => RAZORPAY_KEY_ID,

        "order_id" => $razorpayOrder["id"],

        // Razorpay amount in paise
        "amount" => $finalAmount,

        "currency" => "INR",

        "course_title" => $course["title"],

        "pricing" => [
            "original_price_paise" => $originalAmount,

            "selling_price_paise" => $baseAmount,

            "course_discount_paise" => $courseDiscountPaise,

            "course_discount_percent" => $courseDiscountPercent,

            "coupon_code" =>
                $couponCode !== "" ? $couponCode : null,

            "coupon_discount_paise" => $couponDiscountPaise,

            "coupon_discount_percent" => $couponDiscountPercent,

            "total_discount_paise" => $totalSavingsPaise,

            "total_discount_percent" => $totalDiscountPercent,

            "final_amount_paise" => $finalAmount
        ],

        "customer" => [
            "name" => $customerName,
            "email" => $customerEmail,
            "mobile" => $mobile
        ]
    ]);

} catch (Throwable $e) {

    error_log(
        "Create order error: " . $e->getMessage()
    );

    sendResponse(500, [
        "success" => false,
        "message" => "Unable to create payment order."
    ]);
}
