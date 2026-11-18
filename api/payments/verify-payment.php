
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

// Secure session
session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => true,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

if (empty($_SESSION["user_id"])) {
    sendResponse(401, [
        "success" => false,
        "message" => "Your session has expired. Please login again."
    ]);
}

$userId = (int) $_SESSION["user_id"];

// Read request
$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    sendResponse(400, [
        "success" => false,
        "message" => "Invalid request data."
    ]);
}

$orderId = trim($input["razorpay_order_id"] ?? "");
$paymentId = trim($input["razorpay_payment_id"] ?? "");
$signature = trim($input["razorpay_signature"] ?? "");

if (
    $orderId === "" ||
    $paymentId === "" ||
    $signature === ""
) {
    sendResponse(400, [
        "success" => false,
        "message" => "Payment verification details are missing."
    ]);
}

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../config/secrets.php";

// Check Razorpay configuration
if (
    !defined("RAZORPAY_KEY_SECRET") ||
    !RAZORPAY_KEY_SECRET ||
    !defined("RAZORPAY_KEY_ID") ||
    !RAZORPAY_KEY_ID
) {
    sendResponse(500, [
        "success" => false,
        "message" => "Payment configuration is incomplete."
    ]);
}

try {

    /*
    |--------------------------------------------------------------------------
    | 1. VERIFY RAZORPAY SIGNATURE
    |--------------------------------------------------------------------------
    */

    $expectedSignature = hash_hmac(
        "sha256",
        $orderId . "|" . $paymentId,
        RAZORPAY_KEY_SECRET
    );

    if (!hash_equals($expectedSignature, $signature)) {
        sendResponse(400, [
            "success" => false,
            "message" => "Invalid payment signature."
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 2. FIND ORDER BELONGING TO LOGGED-IN USER
    |--------------------------------------------------------------------------
    */

    $stmt = $pdo->prepare(
        "SELECT id, user_id, course_id, razorpay_order_id,
                razorpay_payment_id, amount_paise, status,
                coupon_id, coupon_code, discount_paise
         FROM orders
         WHERE razorpay_order_id = ?
           AND user_id = ?
         LIMIT 1"
    );

    $stmt->execute([
        $orderId,
        $userId
    ]);

    $order = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$order) {
        sendResponse(404, [
            "success" => false,
            "message" => "Payment order not found."
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 3. FETCH PAYMENT DIRECTLY FROM RAZORPAY
    |--------------------------------------------------------------------------
    */

    $ch = curl_init(
        "https://api.razorpay.com/v1/payments/" .
        rawurlencode($paymentId)
    );

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPGET => true,
        CURLOPT_USERPWD => RAZORPAY_KEY_ID . ":" . RAZORPAY_KEY_SECRET,
        CURLOPT_HTTPAUTH => CURLAUTH_BASIC,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json"
        ],
        CURLOPT_TIMEOUT => 30
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);

    curl_close($ch);

    if ($response === false || $httpCode !== 200) {

        error_log("Razorpay payment fetch error: " . $curlError);

        sendResponse(502, [
            "success" => false,
            "message" => "Unable to verify payment with Razorpay."
        ]);
    }

    $payment = json_decode($response, true);

    /*
    |--------------------------------------------------------------------------
    | 4. VERIFY PAYMENT DETAILS
    |--------------------------------------------------------------------------
    */

    if (
        !is_array($payment) ||
        ($payment["id"] ?? "") !== $paymentId ||
        ($payment["order_id"] ?? "") !== $orderId ||
        (int) ($payment["amount"] ?? 0) !== (int) $order["amount_paise"] ||
        ($payment["currency"] ?? "") !== "INR"
    ) {
        sendResponse(400, [
            "success" => false,
            "message" => "Payment details do not match the order."
        ]);
    }

    if (($payment["status"] ?? "") !== "captured") {
        sendResponse(409, [
            "success" => false,
            "message" => "Payment is not captured yet. Course access is not activated."
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 5. RECORD PAYMENT, COUPON USAGE AND ENROLLMENT ATOMICALLY
    |--------------------------------------------------------------------------
    */

    $pdo->beginTransaction();

    // Lock order to prevent simultaneous duplicate processing
    $lockStmt = $pdo->prepare(
        "SELECT id, user_id, course_id, razorpay_payment_id,
                amount_paise, status, coupon_id, coupon_code,
                discount_paise
         FROM orders
         WHERE id = ? AND user_id = ?
         FOR UPDATE"
    );

    $lockStmt->execute([
        (int) $order["id"],
        $userId
    ]);

    $lockedOrder = $lockStmt->fetch(PDO::FETCH_ASSOC);

    if (!$lockedOrder) {
        throw new Exception("Order could not be locked.");
    }

    // Do not process a failed order
    if ($lockedOrder["status"] === "failed") {

        $pdo->rollBack();

        sendResponse(409, [
            "success" => false,
            "message" => "This payment order has failed. Please create a new order."
        ]);
    }

    // Ensure payment ID is not attached to another order
    $duplicatePaymentStmt = $pdo->prepare(
        "SELECT id
         FROM orders
         WHERE razorpay_payment_id = ?
           AND id != ?
         LIMIT 1"
    );

    $duplicatePaymentStmt->execute([
        $paymentId,
        (int) $lockedOrder["id"]
    ]);

    if ($duplicatePaymentStmt->fetch()) {
        throw new Exception(
            "This payment is already linked to another order."
        );
    }

    // Check if this order is already paid
    $alreadyPaid = ($lockedOrder["status"] === "paid");

    if ($alreadyPaid) {

        $existingPaymentId = $lockedOrder["razorpay_payment_id"];

        if (
            !$existingPaymentId ||
            !hash_equals((string) $existingPaymentId, $paymentId)
        ) {
            throw new Exception(
                "A different payment is already recorded for this order."
            );
        }

    } else {

        if ($lockedOrder["status"] !== "pending") {
            throw new Exception("Invalid payment order status.");
        }

        // Update pending order to paid
        $updateStmt = $pdo->prepare(
            "UPDATE orders
             SET status = 'paid',
                 razorpay_payment_id = ?
             WHERE id = ?
               AND user_id = ?
               AND status = 'pending'"
        );

        $updateStmt->execute([
            $paymentId,
            (int) $lockedOrder["id"],
            $userId
        ]);

        if ($updateStmt->rowCount() !== 1) {
            throw new Exception("Unable to update payment order.");
        }

        /*
        |--------------------------------------------------------------------------
        | 6. INCREMENT COUPON USAGE ONLY ON FIRST SUCCESSFUL PAYMENT
        |--------------------------------------------------------------------------
        */

        if (!empty($lockedOrder["coupon_id"])) {

            // Lock coupon row during usage update
            $couponLockStmt = $pdo->prepare(
                "SELECT id, used_count
                 FROM coupons
                 WHERE id = ?
                 FOR UPDATE"
            );

            $couponLockStmt->execute([
                (int) $lockedOrder["coupon_id"]
            ]);

            $coupon = $couponLockStmt->fetch(PDO::FETCH_ASSOC);

            if (!$coupon) {
                throw new Exception(
                    "Applied coupon record was not found."
                );
            }

            // Increment exactly once because this block runs
            // only when order status changes from pending to paid.
            $couponUpdateStmt = $pdo->prepare(
                "UPDATE coupons
                 SET used_count = used_count + 1
                 WHERE id = ?"
            );

            $couponUpdateStmt->execute([
                (int) $lockedOrder["coupon_id"]
            ]);

            if ($couponUpdateStmt->rowCount() !== 1) {
                throw new Exception(
                    "Unable to update coupon usage."
                );
            }
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 7. CREATE ENROLLMENT ONLY AFTER PAYMENT CAPTURE
    |--------------------------------------------------------------------------
    */

    $checkEnrollment = $pdo->prepare(
        "SELECT id
         FROM enrollments
         WHERE user_id = ?
           AND course_id = ?
         LIMIT 1"
    );

    $checkEnrollment->execute([
        $userId,
        (int) $lockedOrder["course_id"]
    ]);

    if (!$checkEnrollment->fetch()) {

        $insertEnrollment = $pdo->prepare(
            "INSERT INTO enrollments
             (user_id, course_id, order_id)
             VALUES (?, ?, ?)"
        );

        $insertEnrollment->execute([
            $userId,
            (int) $lockedOrder["course_id"],
            (int) $lockedOrder["id"]
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 8. COMMIT EVERYTHING
    |--------------------------------------------------------------------------
    */

    $pdo->commit();

    sendResponse(200, [
        "success" => true,
        "message" => "Payment verified and enrollment activated successfully.",
        "course_id" => (int) $lockedOrder["course_id"],
        "coupon_applied" => !empty($lockedOrder["coupon_id"]),
        "coupon_code" => $lockedOrder["coupon_code"] ?? null
    ]);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Payment verification error: " . $e->getMessage()
    );

    sendResponse(500, [
        "success" => false,
        "message" => "Payment verification failed. If money was deducted, please contact support."
    ]);
}
