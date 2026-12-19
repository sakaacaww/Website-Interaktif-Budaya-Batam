
<?php

return [
    'secret' => env('JWT_SECRET'),
    'algorithm' => env('JWT_ALGO', 'HS256'),
    'ttl' => (int) env('JWT_TTL', 60),
];
