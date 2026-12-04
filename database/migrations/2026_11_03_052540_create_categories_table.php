
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Hapus kolom kategori lama jika masih tersedia
        if (Schema::hasColumn('budayas', 'kategori')) {
            Schema::table('budayas', function (Blueprint $table) {
                $table->dropColumn('kategori');
            });
        }

        // Tambahkan relasi kategori jika belum tersedia
        if (!Schema::hasColumn('budayas', 'category_id')) {
            Schema::table('budayas', function (Blueprint $table) {
                $table->foreignId('category_id')
                    ->nullable()
                    ->constrained('categories')
                    ->cascadeOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('budayas', 'category_id')) {
            Schema::table('budayas', function (Blueprint $table) {
                $table->dropForeign(['category_id']);
                $table->dropColumn('category_id');
            });
        }

        if (!Schema::hasColumn('budayas', 'kategori')) {
            Schema::table('budayas', function (Blueprint $table) {
                $table->string('kategori')->nullable();
            });
        }
    }
};
