<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Firebase\JWT\JWT;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // LOGIN ADMIN MENGGUNAKAN JWT
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        // Cari akun berdasarkan email
        $user = User::where('email', $credentials['email'])->first();

        // Periksa akun dan password
        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password tidak sesuai.',
            ], 401);
        }

        // Pastikan pengguna adalah Admin
        if ($user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akses khusus administrator.',
            ], 403);
        }

        // Ambil konfigurasi JWT
        $secret = config('jwt.secret');
        $algorithm = config('jwt.algorithm');
        $ttl = config('jwt.ttl');

        if (empty($secret)) {
            return response()->json([
                'success' => false,
                'message' => 'Konfigurasi JWT belum tersedia.',
            ], 500);
        }

        // Waktu penerbitan dan kedaluwarsa token
        $issuedAt = time();
        $expiration = $issuedAt + ($ttl * 60);

        // Payload JWT
        $payload = [
            'iss' => config('app.url'),
            'iat' => $issuedAt,
            'nbf' => $issuedAt,
            'exp' => $expiration,
            'sub' => $user->id,
            'email' => $user->email,
            'name' => $user->name,
            'role' => $user->role,
        ];

        // Buat token JWT
        $token = JWT::encode(
            $payload,
            $secret,
            $algorithm
        );

        return response()->json([
            'success' => true,
            'message' => 'Login JWT berhasil.',
            'token_type' => 'Bearer',
            'access_token' => $token,
            'expires_in' => $ttl * 60,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 200);
    }

    // MENGAMBIL DATA ADMIN YANG SEDANG LOGIN
    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'success' => true,
            'message' => 'Data admin berhasil diambil.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 200);
    }
}
