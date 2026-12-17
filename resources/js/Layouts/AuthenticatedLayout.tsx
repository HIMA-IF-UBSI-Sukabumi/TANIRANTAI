import { Link, usePage } from '@inertiajs/react';
import { LogOut, Menu, X } from 'lucide-react';
import { PropsWithChildren, useState } from 'react';
import { PageProps, UserRole } from '@/types';

interface NavItem {
    label: string;
    href: string;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
    admin: [
        { label: 'Resolusi Sengketa', href: '/admin/disputes' },
        { label: 'Verifikasi Hub', href: '/admin/hub-verification' },
        { label: 'Buku Besar Escrow', href: '/admin/escrow-ledger' },
    ],
    buyer: [
        { label: 'Katalog Panen', href: '/buyer/catalog' },
        { label: 'Pesanan Saya', href: '/buyer/orders' },
        { label: 'Riwayat Pesanan', href: '/buyer/history' },
        { label: 'Profil Bisnis', href: '/buyer/profile' },
    ],
    farmer: [
        { label: 'Ringkasan Kebun', href: '/farmer/dashboard' },
        { label: 'Riwayat Payout', href: '/farmer/payouts' },
        { label: 'Buat Listing Panen', href: '/farmer/listings/create' },
        { label: 'Pesanan Masuk', href: '/farmer/orders' },
        { label: 'Rekening Pencairan', href: '/farmer/payout-account' },
    ],
    gapoktan_admin: [
        { label: 'Stok Masuk', href: '/gapoktan/stock-incoming' },
        { label: 'Inspeksi QC', href: '/gapoktan/qc-inspection' },
        { label: 'Manajemen Pengiriman', href: '/gapoktan/deliveries' },
        { label: 'Laporan Komisi', href: '/gapoktan/commission-report' },
        { label: 'Profil Hub', href: '/gapoktan/profile' },
    ],
};

const ROLE_LABELS: Record<UserRole, string> = {
    admin: 'Admin Platform',
    buyer: 'Buyer B2B',
    farmer: 'Petani',
    gapoktan_admin: 'Gapoktan Hub',
};

interface AuthenticatedLayoutProps {
    title?: string;
}

interface ValidationErrors {
    [field: string]: string | undefined;
}

export default function AuthenticatedLayout({
    title,
    children,
}: PropsWithChildren<AuthenticatedLayoutProps>) {
    const page = usePage<PageProps>();
    const { auth, flash } = page.props;
    const errors = page.props.errors as ValidationErrors | undefined;
    const currentUrl = page.url;
    const [mobileOpen, setMobileOpen] = useState(false);

    const validationErrorMessages = Object.values(errors ?? {}).filter(
        (message): message is string =>
            typeof message === 'string' && message.length > 0
    );
    const user = auth.user;
    const navItems = user ? NAV_BY_ROLE[user.role] ?? [] : [];

    const isActive = (href: string) => {
        return currentUrl === href || currentUrl.startsWith(`${href}/`);
    };

    const sidebarContent = (
        <div className="flex h-full flex-col bg-white border-r border-[#E5E7EB]">
            <div className="h-16 flex items-center px-5 border-b border-[#E5E7EB]">
                <Link href="/" className="flex items-center gap-2.5">
                    <img
                        src="/Logo-Tani-Rantai.jpeg"
                        alt="TANIRANTAI"
                        className="h-8 w-8 shrink-0 rounded-md object-contain"
                    />
                    <span className="text-base font-semibold tracking-tight text-gray-900">
                        TaniRantai
                    </span>
                </Link>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {user && (
                    <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        {ROLE_LABELS[user.role]}
                    </div>
                )}

                {navItems.map((item) => {
                    const active = isActive(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors border ${
                                active
                                    ? 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]'
                                    : 'text-gray-600 border-transparent hover:bg-gray-50 hover:text-gray-900'
                            }`}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {user && (
                <div className="p-4 border-t border-[#E5E7EB]">
                    <div className="text-xs font-medium text-gray-900 truncate">
                        {user.name}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                        {user.email}
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F9FAFB] flex">
            {/* Desktop Fixed 220px Sidebar */}
            <aside className="hidden md:block w-[220px] shrink-0 fixed inset-y-0 left-0 z-30">
                {sidebarContent}
            </aside>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 md:hidden flex">
                    <div
                        className="fixed inset-0 bg-black/30"
                        onClick={() => setMobileOpen(false)}
                    />
                    <div className="relative w-[220px] max-w-xs h-full z-50">
                        {sidebarContent}
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 md:pl-[220px] flex flex-col min-w-0">
                <header className="h-16 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="md:hidden p-1.5 rounded-md border border-[#E5E7EB] text-gray-600 hover:bg-gray-50"
                            aria-label="Toggle Menu"
                        >
                            {mobileOpen ? (
                                <X className="w-5 h-5" />
                            ) : (
                                <Menu className="w-5 h-5" />
                            )}
                        </button>
                        <img
                            src="/Logo-Tani-Rantai.jpeg"
                            alt="TANIRANTAI"
                            className="h-7 w-7 shrink-0 rounded-md object-contain md:hidden"
                        />
                        <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-gray-900">
                            {title || 'Dashboard'}
                        </h1>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                        {user && (
                            <span className="hidden sm:inline-flex items-center rounded-md bg-[#F0FDF4] border border-[#DCFCE7] px-2.5 py-1 text-xs font-medium text-[#15803D]">
                                {ROLE_LABELS[user.role]}
                            </span>
                        )}
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            aria-label="Keluar"
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Keluar</span>
                        </Link>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6">
                    {flash?.success && (
                        <div className="mb-4 rounded-md border border-[#DCFCE7] bg-[#F0FDF4] px-4 py-3 text-sm text-[#15803D]">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {flash.error}
                        </div>
                    )}
                    {flash?.warning && (
                        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            {flash.warning}
                        </div>
                    )}
                    {validationErrorMessages.length > 0 && (
                        <div
                            role="alert"
                            className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            <p className="font-medium">
                                Periksa kembali data yang dikirim:
                            </p>
                            <ul className="mt-1 list-inside list-disc space-y-0.5">
                                {validationErrorMessages.map(
                                    (message, index) => (
                                        <li key={`${index}-${message}`}>
                                            {message}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
