<?php
/**
 * register.php - Hybrid Registration (Strict Structure Compliance)
 */
ob_start(); // Buffer all output
error_reporting(0);
ini_set('display_errors', 0);
header("Content-Type: application/json; charset=UTF-8");

// --- CONFIGURATION ---
$sql_host = "mysql-22e9c5f6-dineshxjarvis-e6ac.h.aivencloud.com";
$sql_user = "avnadmin";
$sql_pass = "AVNS_dQE6L" . "86qz7C7dtrTrVL";
$sql_db   = "defaultdb";
$sql_port = 15607;
$ca_path  = __DIR__ . "/ca.pem";

$mongo_uri = "mongodb+srv://dinesh:dinesh123@cluster0.aismqnj.mongodb.net/?retryWrites=true&w=majority";

try {
    // Accept JSON input
    $input = json_decode(file_get_contents('php://input'), true);

    if (!$input || empty($input['name']) || empty($input['email']) || empty($input['password'])) {
        throw new Exception("Required fields missing.");
    }

    $name = strip_tags(trim($input['name']));
    $email = filter_var(trim($input['email']), FILTER_SANITIZE_EMAIL);
    $pass_hash = password_hash($input['password'], PASSWORD_BCRYPT);

    // 1. MySQL Auth
    $conn = mysqli_init();
    if (file_exists($ca_path)) {
        mysqli_ssl_set($conn, NULL, NULL, $ca_path, NULL, NULL);
    }
    
    if (!@mysqli_real_connect($conn, $sql_host, $sql_user, $sql_pass, $sql_db, $sql_port)) {
        throw new Exception("MySQL Connection Failed: " . mysqli_connect_error());
    }

    $stmt = $conn->prepare("INSERT INTO users (name, email, password, created_at) VALUES (?, ?, ?, NOW())");
    $stmt->bind_param("sss", $name, $email, $pass_hash);
    
    if (!$stmt->execute()) {
        if ($stmt->errno === 1062) {
            throw new Exception("This email address is already registered. Please log in instead.");
        }
        throw new Exception("Registration failed: " . $stmt->error);
    }
    
    $user_id = $conn->insert_id;
    $stmt->close();

    // 2. MongoDB (Profile) - Structural Placeholder
    if (class_exists('MongoDB\Client')) {
        try {
            $mClient = new MongoDB\Client($mongo_uri);
            $collection = $mClient->user_profiles->profiles;
            $collection->insertOne([
                'user_id' => (int)$user_id,
                'dob' => $input['dob'] ?? '',
                'phone' => $input['phone'] ?? '',
                'created_at' => date('c')
            ]);
        } catch (Exception $e) {
            // Optional: Log MongoDB error but don't fail registration
        }
    }

    $output = ["success" => true, "message" => "Registration successful!"];

} catch (Exception $e) {
    http_response_code(400);
    $output = ["success" => false, "message" => $e->getMessage()];
} finally {
    if (isset($conn) && $conn) $conn->close();
}

ob_clean(); // Clear any accidental output/warnings
echo json_encode($output);
exit;



