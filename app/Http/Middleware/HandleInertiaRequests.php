<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $gapoktanHubVerification = null;

        if ($user?->role === 'gapoktan_admin') {
            $hub = $user->gapoktanHub;
            $verificationStatus = match (true) {
                $hub === null => 'missing',
                $hub->verification_status === 'rejected' => 'rejected',
                $hub->verification_status === 'approved' && $hub->is_verified => 'approved',
                default => 'pending',
            };

            $gapoktanHubVerification = [
                'verification_status' => $verificationStatus,
                'verification_note' => $hub?->verification_note,
                'is_verified' => (bool) $hub?->is_verified,
            ];
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'phone_number' => $user->phone_number,
                ] : null,
            ],
            'gapoktanHubVerification' => $gapoktanHubVerification,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'payment_url' => fn () => $request->session()->get('payment_url'),
            ],
        ];
    }
}
