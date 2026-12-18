<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    private const BANK_CODES = ['BCA', 'BRI', 'BNI', 'MANDIRI', 'BSI', 'CIMB'];

    private const BUSINESS_TYPES = ['CAFE', 'RESTAURANT', 'CATERING', 'HOTEL', 'RETAIL'];

    public function showBuyer(Request $request): Response
    {
        $profile = $request->user()->buyerProfile;

        return Inertia::render('Buyer/BusinessProfile', [
            'profile' => $profile ? [
                'id' => $profile->id,
                'business_name' => $profile->business_name,
                'business_type' => $profile->business_type,
                'outlet_address' => $profile->outlet_address,
                'latitude' => $profile->latitude,
                'longitude' => $profile->longitude,
                'pic_name' => $profile->pic_name,
                'pic_phone' => $profile->pic_phone,
            ] : null,
        ]);
    }

    public function updateBuyer(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:255'],
            'business_type' => ['required', Rule::in(self::BUSINESS_TYPES)],
            'outlet_address' => ['required', 'string', 'max:1000'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'pic_name' => ['required', 'string', 'max:255'],
            'pic_phone' => ['required', 'string', 'min:8', 'max:20'],
        ]);

        $user = $request->user();
        $profile = $user->buyerProfile;

        if ($profile) {
            $profile->update($validated);
        } else {
            $user->buyerProfile()->create($validated);
        }

        return back()->with('success', 'Profil bisnis berhasil disimpan.');
    }

    public function updateGapoktan(Request $request): RedirectResponse
    {
        $user = $request->user();
        $hub = $user->gapoktanHub;
        $validated = $request->validate([
            'hub_name' => [$hub ? 'sometimes' : 'required', 'string', 'max:255'],
            'leader_name' => [$hub ? 'sometimes' : 'required', 'string', 'max:255'],
            'address_text' => ['required', 'string', 'max:1000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'bank_code' => ['required', Rule::in(self::BANK_CODES)],
            'bank_account_number' => ['required', 'string', 'max:30'],
            'bank_account_holder' => ['required', 'string', 'max:100'],
        ]);

        $wasRejected = $hub?->verification_status === 'rejected';

        if ($hub === null || $wasRejected) {
            $validated['verification_status'] = 'pending';
            $validated['is_verified'] = false;
            $validated['verification_note'] = null;
        }

        $user->gapoktanHub()->updateOrCreate([], $validated);

        return back()->with(
            'success',
            $hub === null || $wasRejected
                ? 'Profil Hub berhasil diajukan untuk verifikasi Admin.'
                : 'Profil Hub berhasil disimpan.'
        );
    }

    public function showGapoktan(Request $request): Response
    {
        $hub = $request->user()->gapoktanHub;

        return Inertia::render('Gapoktan/HubProfile', [
            'hub' => $hub ? [
                'hub_name' => $hub->hub_name,
                'leader_name' => $hub->leader_name,
                'address_text' => $hub->address_text,
                'latitude' => $hub->latitude,
                'longitude' => $hub->longitude,
                'bank_code' => $hub->bank_code,
                'bank_account_number' => $hub->bank_account_number,
                'bank_account_holder' => $hub->bank_account_holder,
                'is_verified' => (bool) $hub->is_verified,
                'verification_status' => $hub->verification_status,
                'verification_note' => $hub->verification_note,
            ] : null,
        ]);
    }
}
