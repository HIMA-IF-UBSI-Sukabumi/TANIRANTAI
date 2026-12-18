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

        if ($hub === null || ! $hub->is_verified || $hub->verification_status !== 'approved') {
            return redirect()->route('gapoktan.profile');
        }

        return $next($request);
    }
}
