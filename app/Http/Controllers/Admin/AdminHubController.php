<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EscrowAndPayoutLedger;
use App\Models\GapoktanHub;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminHubController extends Controller
{
    private const PAYOUT_STATUSES = ['HELD_IN_ESCROW', 'PROCESSING', 'COMPLETED', 'FAILED'];

    public function index(): Response
    {
        $hubs = GapoktanHub::query()
            ->with('user:id,name,email')
            ->withCount('farmerProfiles')
            ->orderBy('is_verified')
            ->orderBy('hub_name')
            ->get()
            ->map(fn (GapoktanHub $hub) => [
                'id' => $hub->id,
                'hub_name' => $hub->hub_name,
                'leader_name' => $hub->leader_name,
                'address_text' => $hub->address_text,
                'latitude' => $hub->latitude === null ? null : (string) $hub->latitude,
                'longitude' => $hub->longitude === null ? null : (string) $hub->longitude,
                'bank_code' => $hub->bank_code,
                'bank_account_number' => $hub->bank_account_number,
                'bank_account_holder' => $hub->bank_account_holder,
                'farmer_count' => $hub->farmer_profiles_count,
                'farmer_profiles_count' => $hub->farmer_profiles_count,
                'dispute_rate' => (float) $hub->dispute_rate,
                'is_verified' => (bool) $hub->is_verified,
                'verification_status' => $hub->verification_status,
                'verification_note' => $hub->verification_note,
                'owner' => [
                    'name' => $hub->user?->name,
                    'email' => $hub->user?->email,
                ],
                'created_at' => $hub->created_at?->toIso8601String(),
                'updated_at' => $hub->updated_at?->toIso8601String(),
            ])
            ->values();

        return Inertia::render('Admin/HubVerification', ['hubs' => $hubs]);
    }

    public function verify(Request $request, GapoktanHub $hub): RedirectResponse
    {
        $validated = $request->validate([
            'decision' => ['sometimes', 'required', Rule::in(['approve', 'reject'])],
            'is_verified' => ['sometimes', 'boolean'],
            'verification_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $decision = $validated['decision'] ?? null;
        $isApproved = $decision !== null
            ? $decision === 'approve'
            : ($request->has('is_verified')
            ? $request->boolean('is_verified')
            : ! $hub->is_verified);
        $verificationStatus = $decision === 'reject'
            ? 'rejected'
            : ($isApproved ? 'approved' : 'pending');

        $hub->update([
            'verification_status' => $verificationStatus,
            'is_verified' => $isApproved,
            'verification_note' => $verificationStatus === 'rejected'
                ? ($validated['verification_note'] ?? null)
                : null,
        ]);

        return back()->with(
            'success',
            match ($verificationStatus) {
                'approved' => "Hub {$hub->hub_name} berhasil diverifikasi.",
                'rejected' => "Pengajuan Hub {$hub->hub_name} ditolak.",
                default => "Status Hub {$hub->hub_name} dikembalikan ke menunggu verifikasi.",
            }
        );
    }

    public function ledger(Request $request): Response
    {
        $validated = $request->validate([
            'payout_status' => ['nullable', Rule::in(self::PAYOUT_STATUSES)],
        ]);

        $payoutStatus = $validated['payout_status'] ?? null;

        $ledgers = EscrowAndPayoutLedger::query()
            ->with(['preOrder', 'recipient.farmerProfile', 'recipient.gapoktanHub'])
            ->when($payoutStatus, fn ($query, $value) => $query->where('payout_status', $value))
            ->latest()
            ->limit(500)
            ->get()
            ->map(function (EscrowAndPayoutLedger $ledger) {
                $recipient = $ledger->recipient;

                $account = match ($ledger->recipient_type) {
                    'FARMER' => $recipient?->farmerProfile,
                    'GAPOKTAN' => $recipient?->gapoktanHub,
                    default => null,
                };

                return [
                    'id' => $ledger->id,
                    'order_code' => $ledger->preOrder?->order_code,
                    'recipient_type' => $ledger->recipient_type,
                    'recipient_name' => match ($ledger->recipient_type) {
                        'PLATFORM_FEE' => 'Platform TaniRantai',
                        'GAPOKTAN' => $recipient?->gapoktanHub?->hub_name ?? $recipient?->name,
                        default => $recipient?->name,
                    },
                    'bank_label' => $account
                        ? "{$account->bank_code} • {$account->bank_account_number}"
                        : 'Platform Fee',
                    'amount' => (float) $ledger->amount,
                    'xendit_disbursement_id' => $ledger->xendit_disbursement_id,
                    'payout_status' => $ledger->payout_status,
                    'disbursed_at' => $ledger->disbursed_at?->toIso8601String(),
                    'created_at' => $ledger->created_at?->toIso8601String(),
                ];
            })
            ->values();

        return Inertia::render('Admin/EscrowLedger', [
            'ledgers' => $ledgers,
            'filters' => ['payout_status' => $payoutStatus],
        ]);
    }
}
