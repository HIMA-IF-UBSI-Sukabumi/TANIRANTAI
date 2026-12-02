import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import GuestLayout from '@/Layouts/GuestLayout';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <GuestLayout
            title="Masuk ke TaniRantai"
            subtitle="Gunakan akun yang sudah terdaftar untuk melanjutkan."
        >
            <Head title="Masuk" />

            <form onSubmit={submit} className="space-y-4">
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
                        autoFocus
                        className="mt-1 block w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                        placeholder="nama@tanirantai.id"
                    />
                    {errors.email && (
                        <p className="mt-1 text-xs text-red-600">{errors.email}</p>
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
                        placeholder="••••••••"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                    )}
                </div>

                <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="rounded border-[#E5E7EB] text-[#15803D] focus:ring-[#15803D]"
                        />
                        Ingat saya
                    </label>
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                >
                    {processing ? 'Memproses...' : 'Masuk'}
                </button>
            </form>

            <p className="mt-5 text-center text-sm text-gray-600">
                Belum punya akun?{' '}
                <Link
                    href="/register"
                    className="font-medium text-[#15803D] hover:underline"
                >
                    Daftar sekarang
                </Link>
            </p>
        </GuestLayout>
    );
}
