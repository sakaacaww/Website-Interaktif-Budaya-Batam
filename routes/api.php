
<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\BudayaController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\AuthController;

// =========================
// LOGIN JWT
// =========================

Route::post('/login', [AuthController::class, 'login']);

// =========================
// API PUBLIK
// Bisa diakses pengunjung tanpa token
// =========================

// Data budaya untuk peta dan halaman publik
Route::apiResource('budayas', BudayaController::class)
    ->only(['index', 'show']);

// Data kategori untuk halaman publik
Route::apiResource('categories', CategoryController::class)
    ->only(['index', 'show']);

// =========================
// API ADMIN - WAJIB JWT
// =========================

Route::middleware('jwt')->group(function () {

    Route::get('/me', [AuthController::class, 'me']);

    // Tambah, edit, hapus data budaya
    Route::apiResource('budayas', BudayaController::class)
        ->except(['index', 'show']);

    // Tambah, edit, hapus kategori
    Route::apiResource('categories', CategoryController::class)
        ->except(['index', 'show']);

});
