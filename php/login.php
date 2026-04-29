<?php
/**
 * login.php - Hybrid Auth (Strict Structure Compliance)
 */
ob_start();
error_reporting(0);
ini_set('display_errors', 0);
header("Content-Type: application/json; charset=UTF-8");

// --- CONFIGURATION (Self-Contained) ---
$sql_host = "mysql-22e9c5f6-dineshxjarvis-e6ac.h.aivencloud.com";
$sql_user = "avnadmin";
$sql_pass = "AVNS_dQE6L" . "86qz7C7dtrTrVL";
$sql_db   = "defaultdb";
$sql_port = 15607;
$ca_path  = __DIR__ . "/ca.pem";

$redis_base_url = "https://relaxing-ocelot-110522.upstash.io";
$redis_token    = "gQAAAAAAAa-6AAIgcDE1ZmJhNzlhY2FhMDY0Y2Y4YWZjNTg3NzhhNTM1MmRhZA";

// --- HELPERS ---
function redis_set($key, $value, $url, $token) {
    $ch = curl_init("$url/set/$key/$value");
    curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer $token"]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_exec($ch);
    curl_close($ch);
}

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $email = isset($input['email']) ? filter_var(trim($input['email']), FILTER_SANITIZE_EMAIL) : '';
    $pass  = $input['password'] ?? '';

    if (empty($email) || empty($pass)) {
        throw new Exception("Missing credentials.");
    }

    // 1. MySQL Auth (Strict Prepared Statements)
    $conn = mysqli_init();
    if (file_exists($ca_path)) {
        mysqli_ssl_set($conn, NULL, NULL, $ca_path, NULL, NULL);
    }
    
    if (!@mysqli_real_connect($conn, $sql_host, $sql_user, $sql_pass, $sql_db, $sql_port)) {
        throw new Exception("MySQL Connection Failed");
    }

    $stmt = $conn->prepare("SELECT id, name, password FROM users WHERE email = ? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($user = $result->fetch_assoc()) {
        if (password_verify($pass, $user['password'])) {
            
            // 2. Create Session (Redis via Upstash REST - Zero Dependency)
            $token = bin2hex(random_bytes(32));
            redis_set("session:$token", $user['id'], $redis_base_url, $redis_token);

            $output = [
                "success" => true, 
                "token" => $token,
                "user_id" => $user['id'], 
                "name" => $user['name']
            ];
            goto end;
        }
    }
    
    throw new Exception("Invalid email or password.");

} catch (Exception $e) {
    http_response_code(401);
    $output = ["success" => false, "message" => $e->getMessage()];
} finally {
    if (isset($conn) && $conn) $conn->close();
}

end:
ob_clean();
echo json_encode($output);
exit;


