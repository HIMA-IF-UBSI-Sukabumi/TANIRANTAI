import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import GuestLayout from '@/Layouts/GuestLayout';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone_number: '',
        role: 'buyer' as 'buyer' | 'farmer' | 'gapoktan_admin',
        password: '',
        password_confirmation: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <GuestLayout
            title="Daftar Akun TaniRantai"
            subtitle="Pilih peran Anda dalam ekosistem rantai pasok."
        >
            <Head title="Daftar" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="name"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Nama Lengkap / Nama Usaha
                    </label>
                    <input
                        id="name"
                        type="text"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                    {errors.name && (
                        <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="email"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                    {errors.email && (
                        <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="phone_number"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Nomor WhatsApp / Telepon
                    </label>
                    <input
                        id="phone_number"
                        type="text"
                        value={data.phone_number}
                        onChange={(e) => setData('phone_number', e.target.value)}
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                        placeholder="0812xxxxxxxx"
                    />
                    {errors.phone_number && (
                        <p className="mt-1 text-xs text-red-600">
                            {errors.phone_number}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="role"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Daftar Sebagai
                    </label>
                    <select
                        id="role"
                        value={data.role}
                        onChange={(e) =>
                            setData(
                                'role',
                                e.target.value as 'buyer' | 'farmer' | 'gapoktan_admin'
                            )
                        }
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                    >
                        <option value="buyer">Buyer B2B (Restoran / Kafe / Hotel)</option>
                        <option value="farmer">Petani</option>
                        <option value="gapoktan_admin">Gapoktan Hub</option>
                    </select>
                    {errors.role && (
                        <p className="mt-1 text-xs text-red-600">{errors.role}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="password"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Kata Sandi
                    </label>
                    <input
                        id="password"
                        type="password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        required
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="password_confirmation"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Konfirmasi Kata Sandi
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        value={data.password_confirmation}
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        required
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                >
                    {processing ? 'Mendaftarkan...' : 'Daftar'}
                </button>
            </form>

            <p className="mt-5 text-center text-sm text-gray-600">
                Sudah punya akun?{' '}
                <Link
                    href="/login"
                    className="font-medium text-[#15803D] hover:underline"
                >
                    Masuk
                </Link>
            </p>
        </GuestLayout>
    );
}
