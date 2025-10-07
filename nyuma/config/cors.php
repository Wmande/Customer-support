<?php
return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => ['*'], // React/Next.js dev server
    'allowed_headers' => ['*'],
    'supports_credentials' => true,
];
    