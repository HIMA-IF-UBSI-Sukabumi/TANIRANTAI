import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Calendar,
    CheckCircle2,
    MapPin,
    ShieldCheck,
    Sprout,
    Truck,
} from 'lucide-react';
import PriceCalculator from '@/Components/PriceCalculator';
import { PageProps } from '@/types';

interface HarvestPreviewItem {
    id: string;
    commodity: string;
    hub: string;
    harvestDate: string;
    totalKg: number;
    remainingKg: number;
    b2bPricePerKg: number;
}

interface WelcomeProps extends PageProps {
    listings: HarvestPreviewItem[];
}

const WORKFLOW_STEPS = [
    {
        step: '01',
        title: 'Pre-Order Kuota H-30',
        description:
            'Pembeli B2B mengunci kuota dan harga panen langsung dari jadwal estimasi petani sebelum waktu panen tiba.',
        meta: 'Kalender terverifikasi',
        icon: Sprout,
    },
    {
        step: '02',
        title: 'Quality Control di Hub',
        description:
            'Mitra Hub Gapoktan menimbang, menyortir Grade A/B/Reject, serta mengunggah foto bukti QC dan POD ber-GPS.',
        meta: 'Bukti timbang & geo-tagging',
        icon: Truck,
    },
    {
        step: '03',
        title: 'Escrow Otomatis Xendit',
        description:
            'Dana ditahan aman di escrow Xendit dan cair otomatis ke Petani serta Hub setelah barang diterima (maks. 12 jam).',
        meta: 'Auto-release 12 jam',
        icon: ShieldCheck,
    },
];

const ECOSYSTEM_ROLES = [
    {
        role: 'Untuk Pembeli B2B',
        summary:
            'Kafe, restoran, hotel, dan katering mendapatkan pasokan terjadwal, harga terkunci sejak H-30, serta jaminan kualitas Grade A.',
    },
    {
        role: 'Untuk Petani',
        summary:
            'Kepastian pembeli sebelum panen dan penerimaan pembayaran bersih 100% sesuai kesepakatan tanpa potongan tengkulak berlapis.',
    },
    {
        role: 'Untuk Gapoktan Hub',
        summary:
            'Berperan sebagai pusat konsolidasi, inspeksi QC objektif, dan pengiriman armada dengan komisi 10% yang transparan.',
    },
];

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

function formatDateId(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

export default function Welcome({ listings }: WelcomeProps) {
    const { auth } = usePage<PageProps>().props;
    const harvestList = listings;

    return (
        <>
            <Head title="TaniRantai — Platform Pre-Order Agrikultur B2B & Escrow" />
            <div className="min-h-screen bg-[#F9FAFB] text-gray-900 flex flex-col scroll-smooth">
                {/* 1. Sticky Minimalist Navbar */}
                <header className="h-16 bg-white border-b border-[#E5E7EB] sticky top-0 z-50">
                    <div className="max-w-[1080px] h-full mx-auto px-4 md:px-8 flex items-center justify-between gap-4">
                        <a href="#beranda" className="flex items-center gap-2.5">
                            <img
                                src="/Logo-Tani-Rantai.jpeg"
                                alt="TANIRANTAI"
                                className="h-8 w-8 shrink-0 rounded-md object-contain"
                            />
                            <span className="font-semibold text-base tracking-tight text-gray-900">
                                TaniRantai
                            </span>
                        </a>

                        <nav className="hidden md:flex items-center gap-7">
                            <a
                                href="#beranda"
                                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Beranda
                            </a>
                            <a
                                href="#tentang"
                                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Tentang
                            </a>
                            <a
                                href="#kalender-panen"
                                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Kalender Panen
                            </a>
                            <a
                                href="#alur-kerja"
                                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Alur Kerja
                            </a>
                            <a
                                href="#escrow"
                                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Escrow
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            {auth.user ? (
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] transition-colors"
                                >
                                    Masuk ke Dashboard
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="rounded-md border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-[#F9FAFB] transition-colors"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="rounded-md bg-[#15803D] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[#166534] transition-colors"
                                    >
                                        Daftar
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="w-full max-w-[1080px] mx-auto px-4 md:px-8 flex-1">
                    {/* 2. Hero Section (#beranda) — Spacious & Focused */}
                    <section
                        id="beranda"
                        className="py-20 md:py-28 text-center flex flex-col items-center scroll-mt-16"
                    >
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5E7EB] mb-6">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                            <span className="text-[11px] font-semibold text-gray-600 tracking-wider uppercase">
                                Platform Pre-Order Agrikultur B2B
                            </span>
                        </div>

                        <h1 className="text-3xl md:text-[44px] leading-tight font-semibold text-gray-900 max-w-3xl tracking-tight">
                            Kunci Pasokan Panen Segar Langsung dari Mitra Hub Gapoktan.
                        </h1>

                        <p className="mt-5 text-base md:text-lg text-gray-600 max-w-[620px] leading-relaxed">
                            Perencanaan pengadaan bahan baku hortikultura terjadwal sejak
                            H-30 dengan standar sortir Grade A dan perlindungan
                            pembayaran Escrow Xendit.
                        </p>

                        <div className="mt-9 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                            <a
                                href="#kalender-panen"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#15803D] hover:bg-[#166534] px-6 py-2.5 text-sm font-medium text-white transition-colors"
                            >
                                Jelajahi Kalender Panen
                                <ArrowRight className="w-4 h-4" />
                            </a>
                            <Link
                                href="/register"
                                className="w-full sm:w-auto inline-flex items-center justify-center rounded-md bg-white border border-[#E5E7EB] hover:bg-gray-50 px-6 py-2.5 text-sm font-medium text-gray-900 transition-colors"
                            >
                                Daftar Sebagai Mitra
                            </Link>
                        </div>

                        <p className="mt-8 text-xs text-gray-500 tracking-wide">
                            Pre-Order H-30 &nbsp;•&nbsp; 100% Quality Control Hub
                            &nbsp;•&nbsp; Auto-Release Escrow 12 Jam
                        </p>
                    </section>

                    {/* 3. Section #tentang — Sinopsis Web */}
                    <section
                        id="tentang"
                        className="py-20 border-t border-[#E5E7EB] scroll-mt-16"
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                            <div className="lg:col-span-5">
                                <span className="text-xs font-semibold tracking-wider text-[#15803D] uppercase">
                                    Tentang TaniRantai
                                </span>
                                <h2 className="mt-2 text-2xl font-semibold text-gray-900 tracking-tight leading-snug">
                                    Menghubungkan Kebun ke Dapur Bisnis Tanpa Rantai
                                    Tengkulak Berlapis.
                                </h2>
                                <p className="mt-4 text-sm text-gray-600 leading-relaxed">
                                    TaniRantai adalah platform pengadaan hasil pertanian
                                    B2B yang menyatukan pencatatan jadwal panen petani,
                                    verifikasi kualitas di Gapoktan Hub lokal, dan sistem
                                    rekening bersama (escrow) otomatis agar setiap pihak
                                    mendapatkan kepastian harga, kualitas, dan pembayaran.
                                </p>
                            </div>

                            <div className="lg:col-span-7 divide-y divide-[#E5E7EB] bg-white border border-[#E5E7EB] rounded-lg">
                                {ECOSYSTEM_ROLES.map((item) => (
                                    <div key={item.role} className="p-5 sm:p-6">
                                        <h3 className="text-sm font-semibold text-gray-900">
                                            {item.role}
                                        </h3>
                                        <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">
                                            {item.summary}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* 4. Section #kalender-panen */}
                    <section
                        id="kalender-panen"
                        className="py-20 border-t border-[#E5E7EB] scroll-mt-16"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                            <div>
                                <span className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                                    Kalender Panen Aktif
                                </span>
                                <h2 className="text-2xl font-semibold text-gray-900 mt-1 tracking-tight">
                                    Jadwal Estimasi Panen Siap Pre-Order
                                </h2>
                            </div>
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:underline"
                            >
                                Lihat Semua di Portal B2B
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        {harvestList.length === 0 ? (
                            <div className="bg-white border border-[#E5E7EB] rounded-lg p-8 text-center text-sm text-gray-500">
                                Belum ada jadwal panen aktif saat ini.
                            </div>
                        ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {harvestList.map((item) => {
                                const bookedKg = item.totalKg - item.remainingKg;
                                const availablePercent =
                                    item.totalKg > 0
                                        ? Math.round(
                                              ((item.totalKg - bookedKg) /
                                                  item.totalKg) *
                                                  100
                                          )
                                        : 0;

                                return (
                                    <div
                                        key={item.id}
                                        className="bg-white border border-[#E5E7EB] hover:border-[#15803D] transition-colors rounded-lg p-6 flex flex-col justify-between"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                                                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                                                    Tersedia
                                                </span>
                                                <span className="inline-flex items-center gap-1 tabular-nums">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {formatDateId(
                                                        item.harvestDate
                                                    )}
                                                </span>
                                            </div>

                                            <h3 className="mt-4 text-base font-semibold text-gray-900">
                                                {item.commodity}
                                            </h3>

                                            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                                <span className="truncate">
                                                    {item.hub}
                                                </span>
                                            </p>

                                            <div className="mt-5">
                                                <div className="flex items-center justify-between text-xs mb-1.5">
                                                    <span className="text-gray-500">
                                                        Sisa Kuota
                                                    </span>
                                                    <span className="font-medium text-gray-900 tabular-nums">
                                                        {item.remainingKg} / {item.totalKg}{' '}
                                                        kg
                                                    </span>
                                                </div>
                                                <div className="h-1 w-full bg-[#E5E7EB] rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-[#15803D]"
                                                        style={{
                                                            width: `${availablePercent}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-6 pt-4 border-t border-[#F3F4F6] flex items-center justify-between">
                                            <div className="text-base font-semibold text-gray-900 tabular-nums">
                                                {formatRupiah(item.b2bPricePerKg)}
                                                <span className="text-xs font-normal text-gray-500">
                                                    {' '}
                                                    / kg
                                                </span>
                                            </div>

                                            <Link
                                                href="/login"
                                                className="rounded-md border border-[#E5E7EB] bg-white hover:border-[#15803D] hover:text-[#15803D] px-3 py-1.5 text-xs font-medium text-gray-800 transition-colors"
                                            >
                                                Pre-Order
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        )}
                    </section>

                    {/* 5. Section #alur-kerja — 3-Step Workflow */}
                    <section
                        id="alur-kerja"
                        className="py-20 border-t border-[#E5E7EB] scroll-mt-16"
                    >
                        <div className="mb-10">
                            <span className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                                Alur Kerja Sistem
                            </span>
                            <h2 className="text-2xl font-semibold text-gray-900 mt-1 tracking-tight">
                                Tiga Tahap Pengadaan Terintegrasi
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {WORKFLOW_STEPS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={item.step}
                                        className="bg-white border border-[#E5E7EB] rounded-lg p-6 flex flex-col justify-between"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-4">
                                                <span className="text-sm font-semibold text-[#15803D] tabular-nums">
                                                    {item.step}
                                                </span>
                                                <Icon className="w-4 h-4 text-[#15803D]" />
                                            </div>
                                            <h3 className="text-base font-semibold text-gray-900 mb-2">
                                                {item.title}
                                            </h3>
                                            <p className="text-sm text-gray-600 leading-relaxed">
                                                {item.description}
                                            </p>
                                        </div>

                                        <div className="mt-6 pt-4 border-t border-[#F3F4F6] text-xs text-gray-500 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                                            <span>{item.meta}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* 6. Section #escrow — Opsi A (2-Column Clean Layout + Live Calculator) */}
                    <section
                        id="escrow"
                        className="py-20 border-t border-[#E5E7EB] scroll-mt-16"
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                            <div className="lg:col-span-5">
                                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] uppercase tracking-wider">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                                    Transparansi Split-Pricing
                                </div>
                                <h2 className="mt-2 text-2xl font-semibold text-gray-900 tracking-tight leading-snug">
                                    Pembagian Margin Terbuka &amp; Escrow Otomatis Xendit.
                                </h2>
                                <p className="mt-4 text-sm text-gray-600 leading-relaxed">
                                    Tidak ada biaya tersembunyi. Setiap transaksi B2B
                                    memisahkan secara otomatis harga bersih petani, komisi
                                    sortir &amp; logistik Gapoktan Hub (10%), dan biaya
                                    platform escrow (5%).
                                </p>
                                <ul className="mt-6 space-y-2.5 text-sm text-gray-700">
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                                        <span>
                                            Dana ditahan aman hingga bukti serah terima
                                            (POD) terunggah
                                        </span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                                        <span>
                                            Auto-release ke rekening Petani &amp; Hub
                                            dalam 12 jam
                                        </span>
                                    </li>
                                </ul>
                            </div>

                            <div className="lg:col-span-7">
                                <PriceCalculator
                                    farmerPricePerKg={10000}
                                    quantityKg={150}
                                    editable={true}
                                    showEscrowNotice={true}
                                />
                            </div>
                        </div>
                    </section>

                    {/* 7. Bottom B2B CTA */}
                    <section className="py-16 border-t border-[#E5E7EB]">
                        <div className="bg-white border border-[#E5E7EB] rounded-lg p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">
                                    Siap Mengamankan Pasokan Hortikultura Bisnis Anda?
                                </h2>
                                <p className="mt-1 text-sm text-gray-600">
                                    Daftar sebagai Pembeli B2B, Petani, atau Hub Gapoktan
                                    dalam satu platform terpadu.
                                </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                                <Link
                                    href="/login"
                                    className="rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] px-4 py-2 text-sm font-medium text-gray-800 transition-colors"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/register"
                                    className="rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-sm font-medium text-white transition-colors"
                                >
                                    Daftar Sekarang
                                </Link>
                            </div>
                        </div>
                    </section>
                </main>

                {/* 8. Minimalist Footer */}
                <footer className="w-full border-t border-[#E5E7EB] bg-white py-6">
                    <div className="max-w-[1080px] mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
                        <div className="flex items-center gap-2">
                            <img
                                src="/Logo-Tani-Rantai.jpeg"
                                alt="TANIRANTAI"
                                className="h-6 w-6 shrink-0 rounded-md object-contain"
                            />
                            <span className="font-semibold text-gray-900">
                                TaniRantai
                            </span>
                            <span>•</span>
                            <span>Sistem Rantai Pasok Agrikultur B2B (SDG 8)</span>
                        </div>
                        <span>© 2026 PT Tani Rantai Indonesia. Hak Cipta Dilindungi.</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
