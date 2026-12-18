<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureGapoktanVerified
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $hub = $request->user()?->gapoktanHub;

        if ($hub === null) {
            return redirect()
                ->route('gapoktan.profile')
                ->with('warning', 'Lengkapi profil Hub terlebih dahulu untuk mengajukan verifikasi Admin.');
        }

        if (! $hub->is_verified || $hub->verification_status !== 'approved') {
            $message = $hub->verification_status === 'rejected'
                ? 'Pengajuan ditolak. Perbaiki profil Hub dan simpan ulang untuk mengajukan kembali.'
                : 'Menunggu Verifikasi Admin — fitur operasional akan terbuka setelah disetujui.';

            return redirect()
                ->route('gapoktan.profile')
                ->with('warning', $message);
        }

        return $next($request);
    }
}
