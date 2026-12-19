
import { useState, useRef, useEffect } from "react";
import Navbar from "../components/Navbar";
import Map from "../components/Map";

import {
    MapPin,
    Search,
    House,
    Theater,
    Landmark,
    MapPinned,
    X,
    Maximize2,
    Minimize2,
    CloudSun,
    ChevronDown,
    ChevronUp,
    Cloud,
    CloudRain,
    CloudFog,
    CloudLightning,
    Sun,
} from "lucide-react";

function Peta() {
    // =====================================
    // STATE PETA
    // =====================================

    const [pencarian, setPencarian] = useState("");
    const [pencarianDikirim, setPencarianDikirim] = useState("");
    const [searchTrigger, setSearchTrigger] = useState(0);
    const [kategoriAktif, setKategoriAktif] = useState("Semua");

    // =====================================
    // D5 - STATE CUACA BATAM
    // =====================================

    const [cuaca, setCuaca] = useState(null);
    const [loadingCuaca, setLoadingCuaca] = useState(true);
    const [errorCuaca, setErrorCuaca] = useState("");
    const [detailCuacaTerbuka, setDetailCuacaTerbuka] = useState(false);
    const [refreshCuaca, setRefreshCuaca] = useState(0);

    // =====================================
    // FULLSCREEN PETA
    // =====================================

    const mapWrapperRef = useRef(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const toggleFullscreen = async () => {
        const mapElement = mapWrapperRef.current;

        if (!mapElement) return;

        try {
            if (!document.fullscreenElement) {
                await mapElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            console.error("Gagal mengaktifkan fullscreen:", error);
        }
    };

    // =====================================
    // DETEKSI PERUBAHAN FULLSCREEN
    // =====================================

    useEffect(() => {
        const handleFullscreenChange = () => {
            const fullscreenAktif =
                document.fullscreenElement === mapWrapperRef.current;

            setIsFullscreen(fullscreenAktif);

            requestAnimationFrame(() => {
                window.dispatchEvent(new Event("resize"));
            });
        };

        document.addEventListener(
            "fullscreenchange",
            handleFullscreenChange
        );

        return () => {
            document.removeEventListener(
                "fullscreenchange",
                handleFullscreenChange
            );
        };
    }, []);

    // =====================================
    // FILTER KATEGORI
    // =====================================

    const filterKategori = (kategori) => {
        setKategoriAktif((sebelumnya) =>
            sebelumnya === kategori ? "Semua" : kategori
        );
    };

    // =====================================
    // FITUR PENCARIAN
    // =====================================

    const handleSearch = (e) => {
        e.preventDefault();

        const keyword = pencarian.trim();

        setPencarianDikirim(keyword);
        setSearchTrigger((sebelumnya) => sebelumnya + 1);
    };

    // =====================================
    // RESET PENCARIAN
    // =====================================

    const hapusPencarian = () => {
        setPencarian("");
        setPencarianDikirim("");
        setSearchTrigger((sebelumnya) => sebelumnya + 1);
    };

    // =====================================
    // D5 - MENGAMBIL DATA CUACA BATAM
    // =====================================

    useEffect(() => {
        const controller = new AbortController();

        const ambilCuaca = async () => {
            try {
                setLoadingCuaca(true);
                setErrorCuaca("");

                // Tahap 1: Geocoding Kota Batam
                const geoResponse = await fetch(
                    "https://geocoding-api.open-meteo.com/v1/search?name=Batam&count=1&language=id&format=json",
                    { signal: controller.signal }
                );

                if (!geoResponse.ok) {
                    throw new Error("Gagal mencari lokasi Batam.");
                }

                const geoData = await geoResponse.json();

                if (!geoData.results || geoData.results.length === 0) {
                    throw new Error("Lokasi Batam tidak ditemukan.");
                }

                const { latitude, longitude } = geoData.results[0];

                // Tahap 2: Mengambil data cuaca
                const weatherResponse = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FJakarta&forecast_days=3`,
                    { signal: controller.signal }
                );

                if (!weatherResponse.ok) {
                    throw new Error("Gagal mengambil data cuaca.");
                }

                const weatherData = await weatherResponse.json();

                setCuaca(weatherData);

            } catch (error) {
                if (error.name === "AbortError") return;

                console.error("Gagal mengambil cuaca:", error);
                setErrorCuaca("Data cuaca belum dapat ditampilkan.");

            } finally {
                if (!controller.signal.aborted) {
                    setLoadingCuaca(false);
                }
            }
        };

        ambilCuaca();

        return () => controller.abort();
    }, [refreshCuaca]);

    // =====================================
    // D5 - KONVERSI KODE CUACA
    // =====================================

    const getKondisiCuaca = (kode) => {
        if (kode === 0) {
            return { nama: "Cerah", icon: Sun };
        }

        if ([1, 2].includes(kode)) {
            return { nama: "Cerah Berawan", icon: CloudSun };
        }

        if (kode === 3) {
            return { nama: "Berawan", icon: Cloud };
        }

        if ([45, 48].includes(kode)) {
            return { nama: "Berkabut", icon: CloudFog };
        }

        if ([51, 53, 55, 56, 57].includes(kode)) {
            return { nama: "Gerimis", icon: CloudRain };
        }

        if ([61, 63, 65, 66, 67, 80, 81, 82].includes(kode)) {
            return { nama: "Hujan", icon: CloudRain };
        }

        if ([71, 73, 75, 77, 85, 86].includes(kode)) {
            return { nama: "Hujan Salju", icon: Cloud };
        }

        if ([95, 96, 99].includes(kode)) {
            return { nama: "Badai Petir", icon: CloudLightning };
        }

        return { nama: "Tidak diketahui", icon: CloudSun };
    };

    // =====================================
    // FORMAT HARI PRAKIRAAN
    // =====================================

    const formatHari = (tanggal) => {
        return new Date(`${tanggal}T12:00:00`).toLocaleDateString(
            "id-ID",
            { weekday: "long" }
        );
    };

    // =====================================
    // TAMPILAN
    // =====================================

    return (
        <>
            <Navbar />

            <main className="peta-container">

                {/* HEADER */}
                <div className="peta-header">
                    <div className="peta-label">
                        <MapPin size={14} color="#0085A8" />
                        PETA SEBARAN BUDAYA
                    </div>

                    <h1>Peta Interaktif Kota Batam</h1>

                    <p>
                        Jelajahi lokasi seni, tradisi, sejarah,
                        dan budaya yang terdapat di Kota Batam.
                    </p>
                </div>

                {/* PENCARIAN TEMPAT */}
                <form
                    className="search-box"
                    onSubmit={handleSearch}
                >
                    <Search size={18} color="#0085A8" />

                    <input
                        type="text"
                        placeholder="Cari nama tempat, kategori, atau lokasi..."
                        value={pencarian}
                        onChange={(e) => setPencarian(e.target.value)}
                    />

                    {pencarian && (
                        <button
                            type="button"
                            onClick={hapusPencarian}
                            title="Hapus pencarian"
                            style={{
                                border: "none",
                                background: "transparent",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                            }}
                        >
                            <X size={18} color="#64748b" />
                        </button>
                    )}

                    <button type="submit" style={{ display: "none" }}>
                        Cari
                    </button>
                </form>

                {/* FILTER KATEGORI */}
                <div className="filter-list">

                    <button
                        type="button"
                        className={kategoriAktif === "Rumah Ibadah" ? "active" : ""}
                        onClick={() => filterKategori("Rumah Ibadah")}
                    >
                        <House size={15} />
                        Rumah Ibadah
                    </button>

                    <button
                        type="button"
                        className={kategoriAktif === "Seni & Pertunjukan" ? "active" : ""}
                        onClick={() => filterKategori("Seni & Pertunjukan")}
                    >
                        <Theater size={15} />
                        Seni & Pertunjukan
                    </button>

                    <button
                        type="button"
                        className={kategoriAktif === "Museum" ? "active" : ""}
                        onClick={() => filterKategori("Museum")}
                    >
                        <Landmark size={15} />
                        Museum
                    </button>

                    <button
                        type="button"
                        className={kategoriAktif === "Bangunan Bersejarah" ? "active" : ""}
                        onClick={() => filterKategori("Bangunan Bersejarah")}
                    >
                        <Landmark size={15} />
                        Bangunan Bersejarah
                    </button>

                    <button
                        type="button"
                        className={kategoriAktif === "Lainnya" ? "active" : ""}
                        onClick={() => filterKategori("Lainnya")}
                    >
                        <MapPinned size={15} />
                        Lainnya
                    </button>

                </div>

                {/* PETA INTERAKTIF */}
                <div
                    className="interactive-map"
                    ref={mapWrapperRef}
                    style={{
                        position: "relative",
                    }}
                >

                    {/* TOMBOL FULLSCREEN MINI */}
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        title={isFullscreen ? "Keluar fullscreen" : "Fullscreen"}
                        aria-label={isFullscreen ? "Keluar fullscreen" : "Fullscreen"}
                        style={{
                            position: "absolute",
                            bottom: "15px",
                            right: "15px",
                            top: "auto",
                            left: "auto",
                            zIndex: 1001,
                            width: "34px",
                            height: "34px",
                            minWidth: "34px",
                            minHeight: "34px",
                            maxWidth: "34px",
                            maxHeight: "34px",
                            padding: "0",
                            margin: "0",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "#ffffff",
                            color: "#334155",
                            border: "1px solid #cbd5e1",
                            borderRadius: "7px",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                            cursor: "pointer",
                            fontSize: "0",
                            lineHeight: "1",
                        }}
                    >
                        {isFullscreen ? (
                            <Minimize2 size={16} />
                        ) : (
                            <Maximize2 size={16} />
                        )}
                    </button>

                    {/* KOMPONEN MAP */}
                    <Map
                        searchTerm={pencarian}
                        focusSearchTerm={pencarianDikirim}
                        searchTrigger={searchTrigger}
                        selectedCategory={kategoriAktif}
                    />

                    {/* D5 - WIDGET CUACA */}
                    <div
                        style={{
                            position: "absolute",
                            top: "15px",
                            right: "15px",
                            zIndex: 1000,
                            width: "230px",
                            maxWidth: "calc(100% - 30px)",
                            background: "#ffffff",
                            padding: "14px",
                            borderRadius: "14px",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.18)",
                            border: "1px solid #e2e8f0",
                        }}
                    >

                        {/* HEADER CUACA */}
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "9px",
                                marginBottom: "12px",
                            }}
                        >
                            <CloudSun size={20} color="#0284c7" />

                            <div>
                                <strong
                                    style={{
                                        fontSize: "14px",
                                        color: "#1e293b",
                                    }}
                                >
                                    Cuaca Batam
                                </strong>

                                <div
                                    style={{
                                        fontSize: "11px",
                                        color: "#64748b",
                                    }}
                                >
                                    Cuaca terkini
                                </div>
                            </div>
                        </div>

                        {/* LOADING */}
                        {loadingCuaca && (
                            <p style={{ fontSize: "12px", color: "#64748b" }}>
                                Memuat cuaca...
                            </p>
                        )}

                        {/* ERROR */}
                        {!loadingCuaca && errorCuaca && (
                            <div>
                                <p style={{ fontSize: "12px", color: "#dc2626" }}>
                                    Cuaca tidak tersedia.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setRefreshCuaca((n) => n + 1)}
                                    style={{
                                        border: 0,
                                        background: "#0284c7",
                                        color: "white",
                                        padding: "6px 10px",
                                        borderRadius: "7px",
                                        cursor: "pointer",
                                    }}
                                >
                                    Coba lagi
                                </button>
                            </div>
                        )}

                        {/* DATA CUACA */}
                        {!loadingCuaca && !errorCuaca && cuaca && (
                            <>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                    }}
                                >
                                    {(() => {
                                        const kondisi = getKondisiCuaca(
                                            cuaca.current.weather_code
                                        );

                                        const IconCuaca = kondisi.icon;

                                        return (
                                            <>
                                                <div>
                                                    <IconCuaca size={35} color="#0284c7" />

                                                    <div
                                                        style={{
                                                            fontSize: "12px",
                                                            color: "#475569",
                                                        }}
                                                    >
                                                        {kondisi.nama}
                                                    </div>
                                                </div>

                                                <strong
                                                    style={{
                                                        fontSize: "27px",
                                                        color: "#0f172a",
                                                    }}
                                                >
                                                    {Math.round(cuaca.current.temperature_2m)}°C
                                                </strong>
                                            </>
                                        );
                                    })()}
                                </div>

                                {/* TOMBOL DETAIL */}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setDetailCuacaTerbuka((n) => !n)
                                    }
                                    style={{
                                        width: "100%",
                                        marginTop: "10px",
                                        padding: "8px",
                                        background: "#f0f9ff",
                                        color: "#0369a1",
                                        border: "1px solid #bae6fd",
                                        borderRadius: "8px",
                                        fontSize: "11px",
                                        fontWeight: "600",
                                        cursor: "pointer",
                                        display: "flex",
                                        justifyContent: "center",
                                        alignItems: "center",
                                        gap: "5px",
                                    }}
                                >
                                    {detailCuacaTerbuka ? "Tutup Detail" : "Detail Cuaca"}

                                    {detailCuacaTerbuka
                                        ? <ChevronUp size={14} />
                                        : <ChevronDown size={14} />
                                    }
                                </button>

                                {/* DETAIL CUACA */}
                                {detailCuacaTerbuka && (
                                    <div
                                        style={{
                                            marginTop: "10px",
                                            paddingTop: "10px",
                                            borderTop: "1px solid #e2e8f0",
                                            fontSize: "12px",
                                            color: "#475569",
                                            display: "grid",
                                            gap: "9px",
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <span>Terasa seperti</span>
                                            <strong>{cuaca.current.apparent_temperature}°C</strong>
                                        </div>

                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <span>Kelembapan</span>
                                            <strong>{cuaca.current.relative_humidity_2m}%</strong>
                                        </div>

                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <span>Kecepatan angin</span>
                                            <strong>{cuaca.current.wind_speed_10m} km/jam</strong>
                                        </div>

                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <span>Curah hujan</span>
                                            <strong>{cuaca.current.precipitation} mm</strong>
                                        </div>

                                        {/* PRAKIRAAN 3 HARI */}
                                        <strong
                                            style={{
                                                marginTop: "5px",
                                                color: "#1e293b",
                                            }}
                                        >
                                            Prakiraan 3 Hari
                                        </strong>

                                        {cuaca.daily.time.map((tanggal, index) => (
                                            <div
                                                key={tanggal}
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    gap: "5px",
                                                }}
                                            >
                                                <span>
                                                    {index === 0
                                                        ? "Hari Ini"
                                                        : formatHari(tanggal)}
                                                </span>

                                                <strong>
                                                    {Math.round(cuaca.daily.temperature_2m_max[index])}°
                                                    {" / "}
                                                    {Math.round(cuaca.daily.temperature_2m_min[index])}°C
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </main>
        </>
    );
}

export default Peta;
