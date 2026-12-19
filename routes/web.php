
<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use App\Models\User;
use Firebase\JWT\JWT;

// =========================
// HALAMAN PUBLIK - REACT
// =========================

Route::get('/', fn () => view('welcome'));
Route::get('/peta', fn () => view('welcome'));
Route::get('/tentang', fn () => view('welcome'));

// =========================
// LOGIN ADMIN - REACT
// =========================

// Tidak redirect otomatis ke dashboard.
// Mencegah redirect loop ketika JWT kedaluwarsa.
Route::get('/admin/login', function () {
    return view('welcome');
})->name('admin.login');

// Route tujuan middleware auth
Route::get('/login', function () {
    return redirect('/admin/login');
})->name('login');

// =========================
// PROSES LOGIN ADMIN
// SESSION + JWT
// =========================

Route::post('/admin/login', function (Request $request) {
    $credentials = $request->validate([
        'email' => ['required', 'email'],
        'password' => ['required', 'string'],
    ]);

    $user = User::where('email', $credentials['email'])->first();

    if (!$user) {
        return response()->json([
            'success' => false,
            'message' => 'Akun dengan email tersebut tidak ditemukan.',
        ], 422);
    }

    if ($user->role !== 'admin') {
        return response()->json([
            'success' => false,
            'message' => 'Akun ini bukan akun administrator.',
        ], 403);
    }

    if (!Auth::attempt($credentials)) {
        return response()->json([
            'success' => false,
            'message' => 'Password tidak sesuai.',
        ], 422);
    }

    // Membuat Session Laravel baru
    $request->session()->regenerate();

    // Mengambil konfigurasi JWT
    $secret = config('jwt.secret');
    $algorithm = config('jwt.algorithm', 'HS256');
    $ttl = (int) config('jwt.ttl', 60);

    if (empty($secret)) {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'success' => false,
            'message' => 'Konfigurasi JWT belum tersedia.',
        ], 500);
    }

    // Membuat payload JWT
    $issuedAt = time();

    $payload = [
        'iss' => config('app.url'),
        'iat' => $issuedAt,
        'nbf' => $issuedAt,
        'exp' => $issuedAt + ($ttl * 60),
        'sub' => $user->id,
        'email' => $user->email,
        'name' => $user->name,
        'role' => $user->role,
    ];

    // Membuat token
    $token = JWT::encode($payload, $secret, $algorithm);

    return response()->json([
        'success' => true,
        'message' => 'Login berhasil.',
        'redirect' => '/admin/dashboard',
        'access_token' => $token,
        'token_type' => 'Bearer',
        'expires_in' => $ttl * 60,
        'user' => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ],
    ]);
})->name('admin.login.process');

// =========================
// HALAMAN ADMIN
// =========================

Route::middleware('auth')->group(function () {

    // DASHBOARD
    Route::get('/admin/dashboard', function () {
        abort_unless(
            Auth::user()->role === 'admin',
            403,
            'Akses khusus administrator.'
        );

        return view('welcome');
    })->name('admin.dashboard');

    // KELOLA DATA TEMPAT
    Route::get('/admin/tempat', function () {
        abort_unless(
            Auth::user()->role === 'admin',
            403,
            'Akses khusus administrator.'
        );

        return view('welcome');
    })->name('admin.tempat');

    // KELOLA KATEGORI
    Route::get('/admin/kategori', function () {
        abort_unless(
            Auth::user()->role === 'admin',
            403,
            'Akses khusus administrator.'
        );

        return view('welcome');
    })->name('admin.kategori');

    // LOGOUT ADMIN
    Route::post('/admin/logout', function (Request $request) {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/admin/login');
    })->name('admin.logout');

});
