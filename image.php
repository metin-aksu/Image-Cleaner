<?php
// image.php - Handle Image Inpainting via Gemini API

// Configuration
// IMPORTANT: Replace this with your actual Gemini API Key
define('GEMINI_API_KEY', 'SAMPLE_API_KEY');

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['image']) || !isset($input['mask'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Resim veya maske verisi eksik.']);
    exit;
}

$imageBase64 = $input['image'];
$maskBase64 = $input['mask'];

// Gemini API URL
// Gemini API URL
$apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=' . GEMINI_API_KEY;

// Prepare data for Gemini
$payload = [
    'contents' => [
        [
            'parts' => [
                [
                    'text' => 'Replace the masked area (where the mask is white) with background that matches the surrounding area seamlessly. Maintain the original resolution and quality. Return only the edited image.'
                ],
                [
                    'inlineData' => [
                        'mimeType' => 'image/png',
                        'data' => $imageBase64
                    ]
                ],
                [
                    'inlineData' => [
                        'mimeType' => 'image/png',
                        'data' => $maskBase64
                    ]
                ]
            ]
        ]
    ]
];

// Initialize cURL
$ch = curl_init($apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json'
]);

// Execute request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    http_response_code(500);
    echo json_encode(['error' => 'Curl Hatası: ' . curl_error($ch)]);
    curl_close($ch);
    exit;
}

curl_close($ch);

if ($httpCode !== 200) {
    http_response_code(500);
    // Parse the error response to check for cleaner message
    $errData = json_decode($response, true);
    $errMsg = 'API Hatası (' . $httpCode . ')';
    if (isset($errData['error']['message'])) {
        $errMsg .= ': ' . $errData['error']['message'];
    } else {
        $errMsg .= ': ' . $response;
    }
    echo json_encode(['error' => $errMsg]);
    exit;
}

// Parse response
$responseData = json_decode($response, true);

if (isset($responseData['candidates'][0]['content']['parts'])) {
    foreach ($responseData['candidates'][0]['content']['parts'] as $part) {
        if (isset($part['inlineData']['mimeType']) && strpos($part['inlineData']['mimeType'], 'image/') === 0) {
            echo json_encode(['resultImage' => $part['inlineData']['data']]);
            exit;
        }
    }
}

http_response_code(500);
echo json_encode(['error' => 'API geçerli bir resim döndürmedi.']);
