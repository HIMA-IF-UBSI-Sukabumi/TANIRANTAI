import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';

interface GuestLayoutProps {
    title?: string;
    subtitle?: string;
    badge?: string;
    maxWidth?: 'sm' | 'md';
}

export default function GuestLayout({
    children,
    title,
    subtitle,
    badge,
    maxWidth = 'sm',
}: PropsWithChildren<GuestLayoutProps>) {
    const containerWidth = maxWidth === 'md' ? 'max-w-[460px]' : 'max-w-[400px]';

    return (
        <div className="min-h-screen bg-[#F9FAFB] text-gray-900 flex flex-col justify-between">
            <header className="h-16 bg-white border-b border-[#E5E7EB] sticky top-0 z-50">
                <div className="max-w-[1080px] h-full mx-auto px-4 md:px-8 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5">
                        <img
                            src="/Logo-Tani-Rantai.jpeg"
                            alt="TANIRANTAI"
                            className="h-8 w-8 shrink-0 rounded-md object-contain"
                        />
                        <span className="font-semibold text-base tracking-tight text-gray-900">
                            TaniRantai
                        </span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-7">
                        <Link
                            href="/#beranda"
                            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Beranda
                        </Link>
                        <Link
                            href="/#tentang"
                            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Tentang
                        </Link>
                        <Link
                            href="/#kalender-panen"
                            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Kalender Panen
                        </Link>
                        <Link
                            href="/#alur-kerja"
                            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Alur Kerja
                        </Link>
                        <Link
                            href="/#escrow"
                            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Escrow
                        </Link>
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/login"
                            className="text-sm font-medium text-gray-700 hover:text-gray-900 px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] transition-colors"
                        >
                            Masuk
                        </Link>
                        <Link
                            href="/register"
                            className="text-sm font-medium text-white bg-[#15803D] hover:bg-[#166534] px-3.5 py-1.5 rounded-md transition-colors"
                        >
                            Daftar
                        </Link>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center px-4 py-10 md:py-14">
                <div className={`w-full ${containerWidth}`}>
                    <div className="bg-white border border-[#D1D5DB] rounded-xl p-6 sm:p-8 shadow-xs">
                        <div className="flex items-center justify-between gap-2 mb-5">
                            <Link href="/" className="inline-flex items-center gap-2">
                                <img
                                    src="/Logo-Tani-Rantai.jpeg"
                                    alt="TANIRANTAI"
                                    className="h-6 w-6 shrink-0 rounded-md object-contain"
                                />
                                <span className="text-sm font-semibold tracking-tight text-gray-900">
                                    TaniRantai
                                </span>
                            </Link>
                            {badge && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D] text-[11px] font-semibold uppercase tracking-wider">
                                    {badge}
                                </span>
                            )}
                        </div>

                        {(title || subtitle) && (
                            <div className="mb-6">
                                {title && (
                                    <h1 className="text-xl font-semibold tracking-tight text-gray-900">
                                        {title}
                                    </h1>
                                )}
                                {subtitle && (
                                    <p className="mt-1 text-sm text-gray-500 leading-relaxed">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                        )}

                        {children}
                    </div>

                    <p className="mt-5 text-center text-xs text-gray-500">
                        TaniRantai • Sistem Rantai Pasok Agrikultur B2B
                    </p>
                </div>
            </main>

            <footer className="w-full border-t border-[#E5E7EB] bg-white py-5">
                <div className="max-w-[1080px] mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                        <img
                            src="/Logo-Tani-Rantai.jpeg"
                            alt="TANIRANTAI"
                            className="h-6 w-6 shrink-0 rounded-md object-contain"
                        />
                        <span className="font-semibold text-gray-900">TaniRantai</span>
                        <span>•</span>
                        <span>Platform Pre-Order Pertanian B2B</span>
                    </div>
                    <span>© 2026 TaniRantai Indonesia. Hak Cipta Dilindungi.</span>
                </div>
            </footer>
        </div>
    );
}
