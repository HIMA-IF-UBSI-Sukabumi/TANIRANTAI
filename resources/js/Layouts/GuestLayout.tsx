import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';

interface GuestLayoutProps {
    title?: string;
    subtitle?: string;
}

export default function GuestLayout({
    children,
    title,
    subtitle,
}: PropsWithChildren<GuestLayoutProps>) {
    return (
        <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center items-center px-4 py-10">
            <div className="w-full max-w-md">
                <div className="mb-6 text-center">
                    <Link href="/" className="inline-flex items-center gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#15803D] text-white font-bold text-sm">
                            TR
                        </span>
                        <span className="text-xl font-semibold tracking-tight text-gray-900">
                            TaniRantai
                        </span>
                    </Link>
                    {title && (
                        <h1 className="mt-4 text-xl font-semibold text-gray-900">
                            {title}
                        </h1>
                    )}
                    {subtitle && (
                        <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
                    )}
                </div>

                <div className="bg-white border border-[#E5E7EB] rounded-lg p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}
