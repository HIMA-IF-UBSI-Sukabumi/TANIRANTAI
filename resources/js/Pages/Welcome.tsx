import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ShieldCheck, Sprout, Truck } from 'lucide-react';
import { PageProps } from '@/types';

export default function Welcome() {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="TaniRantai - B2B Agricultural Pre-Order & Escrow" />
            <div className="min-h-screen bg-[#F9FAFB] text-gray-900 flex flex-col">
                <header className="h-16 bg-white border-b border-[#E5E7EB]">
                    <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#15803D] text-white font-bold text-sm">
                                TR
                            </span>
                            <span className="text-lg font-semibold tracking-tight">
                                TaniRantai
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            {auth.user ? (
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534]"
                                >
                                    Masuk ke Dashboard
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534]"
                                    >
                                        Daftar
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-16">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center rounded-md bg-[#F0FDF4] border border-[#DCFCE7] px-3 py-1 text-xs font-medium text-[#15803D]">
                            Platform Pre-Order Pertanian B2B &amp; Escrow Otomatis
                        </span>
                        <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
                            Rantai Pasok Hortikultura Transparan dari Petani ke Bisnis Anda.
                        </h1>
                        <p className="mt-4 text-base text-gray-600 leading-relaxed">
                            TaniRantai menghubungkan Petani, Gapoktan Hub sebagai pusat Quality Control, dan Buyer B2B (Kafe, Restoran, Hotel, Katering) dengan sistem pembayaran escrow terverifikasi.
                        </p>

                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-2 rounded-md bg-[#15803D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#166534]"
                            >
                                Mulai Sekarang
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Buat Akun B2B / Petani
                            </Link>
                        </div>
                    </div>

                    <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                            <Sprout className="w-5 h-5 text-[#15803D]" />
                            <h2 className="mt-3 text-base font-semibold text-gray-900">
                                Pre-Order Panen Terjadwal
                            </h2>
                            <p className="mt-1.5 text-sm text-gray-600">
                                Kunci harga dan kuantitas komoditas langsung dari petani sebelum masa panen tiba.
                            </p>
                        </div>

                        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                            <Truck className="w-5 h-5 text-[#15803D]" />
                            <h2 className="mt-3 text-base font-semibold text-gray-900">
                                Gapoktan Hub QC
                            </h2>
                            <p className="mt-1.5 text-sm text-gray-600">
                                Setiap pengiriman diverifikasi bobot dan grade (A, B, Reject) di hub lokal sebelum dikirim.
                            </p>
                        </div>

                        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                            <ShieldCheck className="w-5 h-5 text-[#15803D]" />
                            <h2 className="mt-3 text-base font-semibold text-gray-900">
                                Escrow &amp; Auto-Release 12 Jam
                            </h2>
                            <p className="mt-1.5 text-sm text-gray-600">
                                Dana ditahan aman di escrow dan dicairkan otomatis ke petani serta gapoktan setelah konfirmasi.
                            </p>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
