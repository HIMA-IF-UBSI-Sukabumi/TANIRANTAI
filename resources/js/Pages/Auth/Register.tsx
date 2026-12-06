import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import GuestLayout from '@/Layouts/GuestLayout';

type RegisterRole = 'buyer' | 'farmer' | 'gapoktan_admin';

interface RoleOption {
    value: RegisterRole;
    label: string;
    nameLabel: string;
    namePlaceholder: string;
    hint: string;
}

const ROLE_OPTIONS: RoleOption[] = [
    {
        value: 'buyer',
        label: 'Pembeli B2B',
        nameLabel: 'Nama Lengkap / PIC Usaha',
        namePlaceholder: 'Contoh: Kopi Nusantara / Rina Wijaya',
        hint: 'Akses kalender panen terjadwal, kunci harga B2B, dan perlindungan escrow Xendit.',
    },
    {
        value: 'farmer',
        label: 'Petani',
        nameLabel: 'Nama Lengkap Petani',
        namePlaceholder: 'Contoh: Budi Santoso',
        hint: 'Publikasikan jadwal estimasi panen dan terima pencairan dana otomatis setelah QC.',
    },
    {
        value: 'gapoktan_admin',
        label: 'Hub Gapoktan',
        nameLabel: 'Nama Pengurus / Hub Gapoktan',
        namePlaceholder: 'Contoh: Gapoktan Tani Makmur',
        hint: 'Kelola inspeksi Quality Control (Grade A/B/Reject), pengiriman armada, dan komisi hub.',
    },
];

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone_number: '',
        role: 'buyer' as RegisterRole,
        password: '',
        password_confirmation: '',
    });

    const activeRole =
        ROLE_OPTIONS.find((option) => option.value === data.role) ??
        ROLE_OPTIONS[0];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <GuestLayout
            title="Daftar Mitra TaniRantai"
            subtitle="Pilih peran Anda untuk mulai mengelola pengadaan atau pasokan panen."
            badge="Registrasi Multi-Peran"
            maxWidth="md"
        >
            <Head title="Daftar" />

            <div
                className="p-1 bg-[#F9FAFB] rounded-lg flex gap-1 mb-4 border border-[#E5E7EB]"
                role="tablist"
                aria-label="Pilih peran pendaftaran"
            >
                {ROLE_OPTIONS.map((option) => {
                    const selected = data.role === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setData('role', option.value)}
                            className={`flex-1 py-2 px-2 text-center rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                                selected
                                    ? 'bg-[#F0FDF4] border-[#15803D] text-[#15803D]'
                                    : 'bg-transparent border-transparent text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>

            <div className="flex items-start gap-2.5 px-3 py-2.5 mb-5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] text-xs text-gray-600">
                <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                <span>{activeRole.hint}</span>
            </div>

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="name"
                        className="block text-xs font-medium text-gray-700"
                    >
                        {activeRole.nameLabel}
                    </label>
                    <input
                        id="name"
                        type="text"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        placeholder={activeRole.namePlaceholder}
                        className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#15803D] focus:outline-none"
                    />
                    {errors.name && (
                        <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="email"
                        className="block text-xs font-medium text-gray-700"
                    >
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        placeholder="nama@domain.com"
                        className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#15803D] focus:outline-none"
                    />
                    {errors.email && (
                        <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="phone_number"
                        className="block text-xs font-medium text-gray-700"
                    >
                        Nomor WhatsApp / Telepon
                    </label>
                    <input
                        id="phone_number"
                        type="text"
                        value={data.phone_number}
                        onChange={(e) => setData('phone_number', e.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#15803D] focus:outline-none tabular-nums"
                        placeholder="0812xxxxxxxx"
                    />
                    {errors.phone_number && (
                        <p className="mt-1 text-xs text-red-600">
                            {errors.phone_number}
                        </p>
                    )}
                </div>

                {errors.role && (
                    <p className="text-xs text-red-600">{errors.role}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label
                            htmlFor="password"
                            className="block text-xs font-medium text-gray-700"
                        >
                            Kata Sandi
                        </label>
                        <div className="relative mt-1.5">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                required
                                placeholder="Min. 8 karakter"
                                className="block w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 pr-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#15803D] focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword
                                        ? 'Sembunyikan kata sandi'
                                        : 'Tampilkan kata sandi'
                                }
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="mt-1 text-xs text-red-600">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="password_confirmation"
                            className="block text-xs font-medium text-gray-700"
                        >
                            Konfirmasi Sandi
                        </label>
                        <input
                            id="password_confirmation"
                            type={showPassword ? 'text' : 'password'}
                            value={data.password_confirmation}
                            onChange={(e) =>
                                setData('password_confirmation', e.target.value)
                            }
                            required
                            placeholder="Ulangi sandi"
                            className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                <p className="text-[11px] text-gray-500 leading-relaxed pt-1">
                    Dengan mendaftar, Anda menyetujui ketentuan layanan TaniRantai
                    serta skema perlindungan rekening bersama (escrow) Xendit.
                </p>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                    <span>
                        {processing ? 'Mendaftarkan...' : 'Buat Akun Mitra'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
                <p className="text-sm text-gray-600">
                    Sudah terdaftar?{' '}
                    <Link
                        href="/login"
                        className="font-medium text-[#15803D] hover:underline"
                    >
                        Masuk di sini
                    </Link>
                </p>
            </div>
        </GuestLayout>
    );
}
