
import React, { useEffect, useState } from "react";
import "../style.css";

// Mengambil informasi admin dari localStorage
function getAdminUser() {
    try {
        const data = localStorage.getItem("admin_user");
        return data ? JSON.parse(data) : null;
    } catch {
        return null;
    }
}

// Menghapus sesi dan mengarahkan ke login
function redirectLogin(pesan = "") {
    localStorage.removeItem("access_token");
    localStorage.removeItem("admin_user");
    localStorage.removeItem("token_expires_at");

    if (pesan) {
        alert(pesan);
    }

    window.location.replace("/admin/login");
}

export default function AdminDashboard() {
    const [dataTempat, setDataTempat] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [adminUser] = useState(getAdminUser);

    // ==========================================
    // CEK MASA BERLAKU TOKEN OTOMATIS
    // ==========================================

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        const expiresAt = Number(
            localStorage.getItem("token_expires_at")
        );

        if (!token || !expiresAt) {
            redirectLogin(
                "Sesi login tidak tersedia. Silakan login kembali."
            );
            return;
        }

        const cekKedaluwarsa = () => {
            const sisaWaktu = expiresAt - Date.now();

            if (sisaWaktu <= 0) {
                redirectLogin(
                    "Sesi login telah berakhir. Silakan login kembali."
                );
            }
        };

        // Cek langsung saat halaman dibuka
        cekKedaluwarsa();

        // Timer otomatis sampai token kedaluwarsa
        const timer = setTimeout(() => {
            redirectLogin(
                "Sesi login telah berakhir. Silakan login kembali."
            );
        }, Math.max(0, expiresAt - Date.now()));

        // Cek kembali saat pengguna membuka tab
        const handleVisibility = () => {
            if (!document.hidden) {
                cekKedaluwarsa();
            }
        };

        document.addEventListener(
            "visibilitychange",
            handleVisibility
        );

        return () => {
            clearTimeout(timer);
            document.removeEventListener(
                "visibilitychange",
                handleVisibility
            );
        };
    }, []);

    // ==========================================
    // MENGAMBIL DATA DENGAN TOKEN JWT
    // ==========================================

    useEffect(() => {
        const ambilData = async () => {
            try {
                const token = localStorage.getItem("access_token");

                if (!token) {
                    redirectLogin();
                    return;
                }

                const response = await fetch("/api/budayas", {
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (response.status === 401) {
                    redirectLogin(
                        "Sesi login telah berakhir. Silakan login kembali."
                    );
                    return;
                }

                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message ||
                        "Gagal mengambil data tempat budaya."
                    );
                }

                setDataTempat(hasil.data || []);

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        ambilData();
    }, []);

    // ==========================================
    // MENGHITUNG JUMLAH BERDASARKAN KATEGORI
    // ==========================================

    const statistik = [
        {
            nama: "Total Tempat",
            jumlah: dataTempat.length,
            icon: "📍",
        },
        {
            nama: "Rumah Ibadah",
            jumlah: dataTempat.filter(
                (item) => item.kategori === "Rumah Ibadah"
            ).length,
            icon: "🕌",
        },
        {
            nama: "Seni & Pertunjukan",
            jumlah: dataTempat.filter(
                (item) => item.kategori === "Seni & Pertunjukan"
            ).length,
            icon: "🎭",
        },
        {
            nama: "Museum",
            jumlah: dataTempat.filter(
                (item) => item.kategori === "Museum"
            ).length,
            icon: "🏛️",
        },
        {
            nama: "Bangunan Bersejarah",
            jumlah: dataTempat.filter(
                (item) => item.kategori === "Bangunan Bersejarah"
            ).length,
            icon: "🏠",
        },
    ];

    return (
        <div className="bc-admin-page">

            <h1 className="bc-admin-title">
                Dashboard Admin
            </h1>

            <div className="bc-admin-layout">

                {/* SIDEBAR */}
                <aside className="bc-admin-sidebar">

                    <div className="bc-admin-brand">
                        Batam
                        <br />
                        Culture
                    </div>

                    <nav className="bc-admin-nav">

                        <a href="/admin/dashboard" className="aktif">
                            <span className="bc-nav-icon">⌂</span>
                            <span>Dashboard</span>
                        </a>

                        <a href="/admin/tempat">
                            <span className="bc-nav-icon">◫</span>
                            <span>Data Tempat</span>
                        </a>

                        <a href="/admin/kategori">
                            <span className="bc-nav-icon">▤</span>
                            <span>Kategori</span>
                        </a>

                    </nav>

                    <form
                        className="bc-admin-logout-form"
                        action="/admin/logout"
                        method="POST"
                    >

                        <input
                            type="hidden"
                            name="_token"
                            value={
                                document.querySelector(
                                    'meta[name="csrf-token"]'
                                )?.content || ""
                            }
                        />

                        <button
                            type="submit"
                            className="bc-admin-logout"
                        >
                            Logout
                        </button>

                    </form>

                </aside>

                {/* ISI DASHBOARD */}
                <main className="bc-admin-content">

                    <h2 className="bc-content-heading">
                        Dashboard
                    </h2>

                    {/* INFORMASI ADMIN */}
                    <div style={{ marginBottom: "20px" }}>
                        <h3>
                            Selamat datang,{" "}
                            {adminUser?.name || "Admin"}!
                        </h3>
                    </div>

                    {/* STATISTIK */}
                    <section className="bc-statistik">

                        {statistik.map((item) => (
                            <div
                                className="bc-stat-card"
                                key={item.nama}
                            >

                                <div className="bc-stat-icon">
                                    {item.icon}
                                </div>

                                <div className="bc-stat-name">
                                    {item.nama}
                                </div>

                                <div className="bc-stat-number">
                                    {item.jumlah}
                                </div>

                            </div>
                        ))}

                    </section>

                    {/* TABEL DATA TERBARU */}
                    <section className="bc-data-section">

                        <h3>Data Terbaru</h3>

                        {loading && (
                            <p>Memuat data tempat budaya...</p>
                        )}

                        {error && (
                            <p style={{ color: "red" }}>
                                {error}
                            </p>
                        )}

                        {!loading && !error && (

                            <div className="bc-table-wrapper">

                                <table className="bc-data-table">

                                    <thead>
                                        <tr>
                                            <th>No</th>
                                            <th>Nama Tempat</th>
                                            <th>Kategori</th>
                                            <th>Lokasi</th>
                                            <th>Aksi</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {dataTempat.map((tempat, index) => (
                                            <tr key={tempat.id}>

                                                <td>{index + 1}</td>

                                                <td>
                                                    {tempat.nama_tempat}
                                                </td>

                                                <td>
                                                    {tempat.kategori}
                                                </td>

                                                <td>
                                                    {tempat.latitude}, {tempat.longitude}
                                                </td>

                                                <td>
                                                    <div className="bc-table-actions">

                                                        <button
                                                            type="button"
                                                            className="bc-edit-btn"
                                                            title="Edit tempat"
                                                            onClick={() =>
                                                                window.location.href =
                                                                    `/admin/tempat?edit=${tempat.id}`
                                                            }
                                                        >
                                                            ✎
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="bc-delete-btn"
                                                            title="Hapus tempat"
                                                            onClick={() =>
                                                                alert(
                                                                    "Fitur hapus akan dihubungkan setelah integrasi halaman Data Tempat."
                                                                )
                                                            }
                                                        >
                                                            ♜
                                                        </button>

                                                    </div>
                                                </td>

                                            </tr>
                                        ))}

                                        {dataTempat.length === 0 && (
                                            <tr>
                                                <td colSpan="5">
                                                    Belum ada data tempat budaya.
                                                </td>
                                            </tr>
                                        )}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>

                </main>

            </div>
        </div>
    );
}
