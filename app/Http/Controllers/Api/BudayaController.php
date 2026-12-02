<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Budaya;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class BudayaController extends Controller
{
    // MENAMPILKAN SEMUA DATA BUDAYA
    public function index()
    {
        $budayas = Budaya::with('category')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data budaya berhasil diambil',
            'data' => $budayas
        ]);
    }

    // MENYIMPAN DATA BUDAYA BARU
    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_tempat' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',

            'koordinat' => [
                'required',
                'string',
                'regex:/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/'
            ],

            'deskripsi' => 'required|string|min:1',
            'foto' => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
            'video' => 'required|url|max:255',
        ], [
            'nama_tempat.required' => 'Nama tempat wajib diisi.',
            'category_id.required' => 'Kategori wajib dipilih.',
            'category_id.exists' => 'Kategori tidak ditemukan.',
            'koordinat.required' => 'Koordinat wajib diisi.',
            'koordinat.regex' => 'Format koordinat harus latitude, longitude.',
            'deskripsi.required' => 'Deskripsi wajib diisi.',
            'deskripsi.min' => 'Deskripsi tidak boleh kosong.',
            'foto.required' => 'Foto tempat wajib diunggah.',
            'foto.image' => 'File foto harus berupa gambar.',
            'foto.mimes' => 'Foto harus JPG, JPEG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
            'video.required' => 'Link video wajib diisi.',
            'video.url' => 'Link video harus berupa URL yang valid.',
        ]);

        // Memisahkan latitude dan longitude
        $koordinat = explode(',', $validated['koordinat']);

        $latitude = (float) trim($koordinat[0]);
        $longitude = (float) trim($koordinat[1]);

        // Validasi batas koordinat
        if (
            $latitude < -90 || $latitude > 90 ||
            $longitude < -180 || $longitude > 180
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Koordinat tidak valid.'
            ], 422);
        }

        // Upload foto
        $foto = $request->file('foto')
            ->store('budaya/foto', 'public');

        // Menyimpan data budaya
        $budaya = Budaya::create([
            'nama_tempat' => trim($validated['nama_tempat']),
            'category_id' => $validated['category_id'],
            'latitude' => $latitude,
            'longitude' => $longitude,
            'deskripsi' => trim($validated['deskripsi']),
            'foto' => $foto,
            'video' => trim($validated['video']),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Data budaya berhasil disimpan',
            'data' => $budaya->load('category')
        ], 201);
    }

    // MENAMPILKAN DETAIL DATA BUDAYA
    public function show(string $id)
    {
        $budaya = Budaya::with('category')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'message' => 'Detail data budaya berhasil diambil',
            'data' => $budaya
        ]);
    }

    // MENGEDIT DATA BUDAYA
    public function update(Request $request, string $id)
    {
        $budaya = Budaya::findOrFail($id);

        $validated = $request->validate([
            'nama_tempat' => 'sometimes|required|string|max:255',
            'category_id' => 'sometimes|required|exists:categories,id',

            'koordinat' => [
                'sometimes',
                'required',
                'string',
                'regex:/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/'
            ],

            'deskripsi' => 'sometimes|required|string|min:1',

            // Foto boleh tidak diganti saat edit
            'foto' => 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:5120',

            // Video boleh tidak dikirim saat edit
            'video' => 'sometimes|required|url|max:255',
        ], [
            'nama_tempat.required' => 'Nama tempat wajib diisi.',
            'category_id.required' => 'Kategori wajib dipilih.',
            'category_id.exists' => 'Kategori tidak ditemukan.',
            'koordinat.required' => 'Koordinat wajib diisi.',
            'koordinat.regex' => 'Format koordinat harus latitude, longitude.',
            'deskripsi.required' => 'Deskripsi wajib diisi.',
            'deskripsi.min' => 'Deskripsi tidak boleh kosong.',
            'foto.image' => 'File foto harus berupa gambar.',
            'foto.mimes' => 'Foto harus JPG, JPEG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
            'video.required' => 'Link video tidak boleh kosong.',
            'video.url' => 'Link video harus berupa URL yang valid.',
        ]);

        // Menyiapkan data yang akan diperbarui
        $data = collect($validated)
            ->except(['koordinat', 'foto'])
            ->toArray();

        // Memproses koordinat
        if (isset($validated['koordinat'])) {
            $koordinat = explode(',', $validated['koordinat']);

            $latitude = (float) trim($koordinat[0]);
            $longitude = (float) trim($koordinat[1]);

            if (
                $latitude < -90 || $latitude > 90 ||
                $longitude < -180 || $longitude > 180
            ) {
                return response()->json([
                    'success' => false,
                    'message' => 'Koordinat tidak valid.'
                ], 422);
            }

            $data['latitude'] = $latitude;
            $data['longitude'] = $longitude;
        }

        // Memperbarui foto jika ada foto baru
        if ($request->hasFile('foto')) {
            if ($budaya->foto) {
                Storage::disk('public')->delete($budaya->foto);
            }

            $data['foto'] = $request->file('foto')
                ->store('budaya/foto', 'public');
        }

        // Memperbarui data budaya
        $budaya->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Data budaya berhasil diperbarui',
            'data' => $budaya->fresh()->load('category')
        ]);
    }

    // MENGHAPUS DATA BUDAYA
    public function destroy(string $id)
    {
        $budaya = Budaya::findOrFail($id);

        // Menghapus foto dari storage
        if ($budaya->foto) {
            Storage::disk('public')->delete($budaya->foto);
        }

        // Menghapus data budaya
        $budaya->delete();

        return response()->json([
            'success' => true,
            'message' => 'Data budaya berhasil dihapus'
        ]);
    }
}