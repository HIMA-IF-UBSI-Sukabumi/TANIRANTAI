import { Head, useForm } from '@inertiajs/react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { FormEvent } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface HubProfileData {
    hub_name: string;
    leader_name: string;
    address_text: string;
    bank_code: string;
    bank_account_number: string;
    bank_account_holder: string;
    is_verified: boolean;
}

interface HubProfileProps {
    hub: HubProfileData | null;
}

const BANK_OPTIONS = ['BCA', 'BRI', 'BNI', 'MANDIRI', 'BSI', 'CIMB'];

export default function HubProfile({ hub }: HubProfileProps) {
    const { data, setData, put, processing, errors } = useForm({
        address_text: hub?.address_text ?? '',
        bank_code: hub?.bank_code ?? 'BCA',
        bank_account_number: hub?.bank_account_number ?? '',
        bank_account_holder: hub?.bank_account_holder ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        put('/gapoktan/profile', { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout title="Profil Hub Gapoktan">
            <Head title="Profil Hub" />

            <div className="mx-auto max-w-[760px] space-y-5">
                {!hub ? (
                    <section className="rounded-lg border border-amber-200 bg-amber-50 p-5">
                        <div className="flex items-start gap-3">
                            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                            <div>
                                <h2 className="text-sm font-semibold text-amber-950">
                                    Profil Hub belum tersedia
                                </h2>
                                <p className="mt-1 text-sm leading-relaxed text-amber-900">
                                    Aktivasi operasional Hub memerlukan pendaftaran profil dan verifikasi Admin. Silakan hubungi Admin untuk mendaftarkan Hub Anda; halaman ini akan menampilkan detail profil setelah Hub dibuat.
                                </p>
                            </div>
                        </div>
                    </section>
                ) : (
                    <>
                        <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white p-5">
                            <div>
                                <h2 className="text-base font-semibold text-gray-900">
                                    {hub.hub_name}
                                </h2>
                                <p className="mt-1 text-sm text-gray-600">
                                    Pengurus: {hub.leader_name}
                                </p>
                            </div>
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                    hub.is_verified
                                        ? 'border-[#DCFCE7] bg-[#F0FDF4] text-[#15803D]'
                                        : 'border-amber-200 bg-amber-50 text-amber-800'
                                }`}
                            >
                                {hub.is_verified ? (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : (
                                    <ShieldAlert className="h-3.5 w-3.5" />
                                )}
                                {hub.is_verified
                                    ? 'Terverifikasi'
                                    : 'Menunggu verifikasi Admin'}
                            </span>
                        </section>

                        {!hub.is_verified && (
                            <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                Aktivasi Hub memerlukan verifikasi Admin. Lengkapi alamat dan rekening di bawah, lalu hubungi Admin untuk proses verifikasi.
                            </p>
                        )}

                        <form
                            onSubmit={submit}
                            className="space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-5"
                        >
                            <div>
                                <label
                                    htmlFor="address_text"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Alamat Hub
                                </label>
                                <textarea
                                    id="address_text"
                                    value={data.address_text}
                                    onChange={(event) =>
                                        setData('address_text', event.target.value)
                                    }
                                    required
                                    rows={3}
                                    className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.address_text && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.address_text}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="bank_code"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Nama Bank
                                    </label>
                                    <select
                                        id="bank_code"
                                        value={data.bank_code}
                                        onChange={(event) =>
                                            setData('bank_code', event.target.value)
                                        }
                                        className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none"
                                    >
                                        {BANK_OPTIONS.map((bank) => (
                                            <option key={bank} value={bank}>
                                                {bank}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label
                                        htmlFor="bank_account_number"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Nomor Rekening
                                    </label>
                                    <input
                                        id="bank_account_number"
                                        value={data.bank_account_number}
                                        onChange={(event) =>
                                            setData(
                                                'bank_account_number',
                                                event.target.value
                                            )
                                        }
                                        required
                                        className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                                    />
                                    {errors.bank_account_number && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.bank_account_number}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="bank_account_holder"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Nama Pemilik Rekening
                                </label>
                                <input
                                    id="bank_account_holder"
                                    value={data.bank_account_holder}
                                    onChange={(event) =>
                                        setData(
                                            'bank_account_holder',
                                            event.target.value
                                        )
                                    }
                                    required
                                    className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.bank_account_holder && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.bank_account_holder}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end border-t border-[#E5E7EB] pt-4">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Profil Hub'}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
