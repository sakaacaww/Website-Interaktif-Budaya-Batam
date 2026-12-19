<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class JwtMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = config('jwt.secret');
        $algorithm = config('jwt.algorithm', 'HS256');

        if (empty($secret)) {
            return response()->json([
                'success' => false,
                'message' => 'Konfigurasi JWT belum tersedia.',
            ], 500);
        }

        $token = $request->bearerToken();

        if (!$token) {
            return response()->json([
                'success' => false,
                'message' => 'Token tidak ditemukan.',
            ], 401);
        }

        try {
            $payload = JWT::decode($token, new Key($secret, $algorithm));

            $user = User::find($payload->sub ?? null);

            if (!$user || $user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Akses hanya untuk administrator.',
                ], 403);
            }

            $request->setUserResolver(fn () => $user);

        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Token tidak valid atau sudah kedaluwarsa.',
            ], 401);
        }

        return $next($request);
    }
}
