<?php
/**
 * profile.php - Hybrid Profile (Strict Structure Compliance)
 */
ob_start();
error_reporting(0);
ini_set('display_errors', 0);
header("Content-Type: application/json; charset=UTF-8");

// --- CONFIGURATION ---
$redis_base_url = "https://relaxing-ocelot-110522.upstash.io";
$redis_token    = "gQAAAAAAAa-6AAIgcDE1ZmJhNzlhY2FhMDY0Y2Y4YWZjNTg3NzhhNTM1MmRhZA";
$mongo_uri      = "mongodb+srv://dinesh:dinesh123@cluster0.aismqnj.mongodb.net/?retryWrites=true&w=majority";

// --- HELPERS ---
function redis_get($key, $url, $token) {
    $ch = curl_init("$url/get/$key");
    curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer $token"]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $res = json_decode(curl_exec($ch), true);
    curl_close($ch);
    return $res['result'] ?? null;
}

try {
    // 1. Authenticate (Authorization Header + Redis REST API)
    $token = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (empty($token)) {
        $headers = array_change_key_case(getallheaders(), CASE_LOWER);
        $token = $headers['authorization'] ?? '';
    }

    $user_id = redis_get("session:" . $token, $redis_base_url, $redis_token);

    if (!$user_id) {
        http_response_code(401);
        throw new Exception("Unauthorized session.");
    }

    $method = $_SERVER['REQUEST_METHOD'];
    $output = ["status" => "error", "message" => "Method not supported"];

    // Placeholder for MongoDB operations (Native Extension Assumed)
    if (class_exists('MongoDB\Client')) {
        try {
            $mClient = new MongoDB\Client($mongo_uri);
            $collection = $mClient->user_profiles->profiles;

            if ($method === 'GET') {
                $profile = $collection->findOne(['user_id' => (int)$user_id]);
                $output = [
                    "status" => "success",
                    "data" => [
                        "user_id" => (int)$user_id,
                        "age" => $profile['age'] ?? "",
                        "dob" => $profile['dob'] ?? "",
                        "contact" => $profile['contact'] ?? ""
                    ]
                ];

            } elseif ($method === 'POST') {
                $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
                $update_data = [
                    'age' => htmlspecialchars($input['age'] ?? ''),
                    'dob' => htmlspecialchars($input['dob'] ?? ''),
                    'contact' => htmlspecialchars($input['contact'] ?? ''),
                    'updated_at' => date('c')
                ];

                $collection->updateOne(
                    ['user_id' => (int)$user_id],
                    ['$set' => $update_data],
                    ['upsert' => true]
                );

                $output = ["status" => "success", "message" => "Profile updated!", "user_id" => $user_id];
            }
        } catch (Exception $e) {
            $output = ["status" => "error", "message" => "Database Error: " . $e->getMessage()];
        }
    } else {
        $output = ["status" => "success", "message" => "Auth verified. MongoDB extension required for profile data."];
    }

} catch (Exception $e) {
    http_response_code(401);
    $output = ["status" => "error", "message" => $e->getMessage()];
}

ob_clean();
echo json_encode($output);
exit;



