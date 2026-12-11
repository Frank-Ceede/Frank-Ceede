<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function post_text(string $key): string
{
    if (!isset($_POST[$key]) || !is_string($_POST[$key])) {
        return '';
    }

    return trim($_POST[$key]);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['success' => false, 'message' => 'Please submit the contact form.']);
}

// Quietly discard automated submissions caught by the honeypot field.
if (post_text('company_website') !== '') {
    respond(200, ['success' => true]);
}

$name = preg_replace('/[\r\n\t]+/', ' ', post_text('name')) ?? '';
$email = post_text('email');
$whatsapp = preg_replace('/\s+/', ' ', post_text('whatsapp_number')) ?? '';
$message = trim(post_text('message'));
$interest = post_text('interest');

$allowed_interests = [
    'Website design or development',
    'Interactive web experience',
    'Technical or engineering project',
    'Collaboration or opportunity',
    'Something else',
];

if (strlen($name) < 2 || strlen($name) > 120) {
    respond(422, ['success' => false, 'message' => 'Please enter your name (up to 120 characters).']);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid email address.']);
}

if (!preg_match('/^\+?[0-9][0-9\s().-]{6,27}$/', $whatsapp)) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid WhatsApp phone number.']);
}

if (strlen($message) < 5 || strlen($message) > 5000) {
    respond(422, ['success' => false, 'message' => 'Please describe your enquiry (up to 5,000 characters).']);
}

if (!in_array($interest, $allowed_interests, true)) {
    respond(422, ['success' => false, 'message' => 'Please select what you would like to discuss.']);
}

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$now = time();
$last_submission = isset($_SESSION['portfolio_contact_last_submission'])
    ? (int) $_SESSION['portfolio_contact_last_submission']
    : 0;

if ($now - $last_submission < 15) {
    respond(429, ['success' => false, 'message' => 'Please wait a few seconds before sending another enquiry.']);
}

$recipient = 'frankylinelunganyi@gmail.com';
$host = preg_replace('/[^A-Za-z0-9.-]/', '', (string) ($_SERVER['SERVER_NAME'] ?? 'localhost'));
$from_address = getenv('PORTFOLIO_FROM_EMAIL');

if (!$from_address) {
    $from_address = 'no-reply@' . ($host !== '' ? $host : 'localhost');
}

if (!filter_var($from_address, FILTER_VALIDATE_EMAIL)) {
    respond(503, ['success' => false, 'message' => 'The website email sender is not configured. Please contact Frank on WhatsApp.']);
}

$subject = 'New portfolio enquiry for Frank Ceede';
$body = implode("\r\n", [
    'New enquiry from the portfolio website',
    '',
    'Name: ' . $name,
    'Email: ' . $email,
    'WhatsApp: ' . $whatsapp,
    'Topic: ' . $interest,
    '',
    'Details:',
    $message,
]);

$headers = [
    'From' => 'Frank Ceede Portfolio <' . $from_address . '>',
    'Reply-To' => $email,
    'Content-Type' => 'text/plain; charset=UTF-8',
];

if (!function_exists('mail') || !mail($recipient, $subject, $body, $headers)) {
    respond(503, ['success' => false, 'message' => 'The server could not send your enquiry. Please try again later or contact Frank on WhatsApp.']);
}

$_SESSION['portfolio_contact_last_submission'] = $now;
respond(200, ['success' => true]);