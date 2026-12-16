<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Dispute;
use App\Models\EscrowAndPayoutLedger;
use App\Models\GapoktanHub;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AdminPortalController extends Controller
{
    public function disputes(): Response
    {
        $disputes = Dispute::query()
            ->with([
                'preOrder.harvestListing.farmerProfile.user',
                'preOrder.harvestListing.gapoktanHub',
                'preOrder.buyerProfile',
                'preOrder.hubQcReport',
            ])
            ->latest()
            ->get()
            ->map(function (Dispute $dispute): array {
                $order = $dispute->preOrder;

                return [
                    'id' => $dispute->id,
                    'order_code' => $order?->order_code ?? '-',
                    'commodity_name' => $order?->harvestListing?->commodity_name ?? '-',
                    'quantity_kg' => (float) ($order?->quantity_kg ?? 0),
                    'buyer_business_name' => $order?->buyerProfile?->business_name ?? '-',
                    'farmer_name' => $order?->harvestListing?->farmerProfile?->user?->name ?? '-',
                    'hub_name' => $order?->harvestListing?->gapoktanHub?->hub_name ?? '-',
                    'grand_total' => (float) ($order?->grand_total ?? 0),
                    'max_refundable_amount' => (float) ($order?->total_farmer_amount ?? 0) + (float) ($order?->total_hub_fee ?? 0),
                    'reason_category' => $dispute->reason_category,
                    'description' => $dispute->description,
                    'evidence_photo_url' => $dispute->evidence_photo_url,
                    'qc_photo_url' => $order?->hubQcReport?->qc_photo_url,
                    'qc_notes' => $order?->hubQcReport?->inspection_notes,
                    'qc_inspected_at' => $order?->hubQcReport?->inspected_at?->toIso8601String(),
                    'status' => $dispute->status,
                    'refund_amount_buyer' => (float) $dispute->refund_amount_buyer,
                    'admin_notes' => $dispute->admin_notes,
                    'created_at' => $dispute->created_at->toIso8601String(),
                ];
            })
            ->values();

        return Inertia::render('Admin/DisputeResolution', [
            'disputes' => $disputes,
        ]);
    }

    public function hubVerification(): Response
    {
        $hubs = GapoktanHub::query()
            ->withCount('farmerProfiles')
            ->orderBy('is_verified')
            ->orderBy('hub_name')
            ->get()
            ->map(fn (GapoktanHub $hub) => [
                'id' => $hub->id,
                'hub_name' => $hub->hub_name,
                'leader_name' => $hub->leader_name,
                'address_text' => $hub->address_text,
                'latitude' => (string) $hub->latitude,
                'longitude' => (string) $hub->longitude,
                'bank_code' => $hub->bank_code,
                'bank_account_number' => $hub->bank_account_number,
                'farmer_count' => $hub->farmer_profiles_count,
                'dispute_rate' => (float) $hub->dispute_rate,
                'is_verified' => (bool) $hub->is_verified,
            ])
            ->values();

        return Inertia::render('Admin/HubVerification', [
            'hubs' => $hubs,
        ]);
    }

    public function toggleHubVerification(GapoktanHub $hub): RedirectResponse
    {
        $hub->update([
            'is_verified' => ! $hub->is_verified,
        ]);

        $statusLabel = $hub->is_verified
            ? "{$hub->hub_name} berhasil diverifikasi & diaktifkan."
            : "{$hub->hub_name} dinonaktifkan sementara.";

        return back()->with('success', $statusLabel);
    }

    public function escrowLedger(): Response
    {
        $ledgers = EscrowAndPayoutLedger::query()
            ->with([
                'preOrder',
                'recipient.farmerProfile',
                'recipient.gapoktanHub',
            ])
            ->latest()
            ->get()
            ->map(function (EscrowAndPayoutLedger $ledger): array {
                $recipient = $ledger->recipient;
                $bankLabel = match ($ledger->recipient_type) {
                    'FARMER' => $recipient?->farmerProfile
                        ? $recipient->farmerProfile->bank_code.' • '.$recipient->farmerProfile->bank_account_number
                        : 'Rekening Petani',
                    'GAPOKTAN' => $recipient?->gapoktanHub
                        ? $recipient->gapoktanHub->bank_code.' • '.$recipient->gapoktanHub->bank_account_number
                        : 'Rekening Hub',
                    default => 'Escrow Fee 5%',
                };

                return [
                    'id' => $ledger->id,
                    'order_code' => $ledger->preOrder?->order_code ?? '-',
                    'recipient_type' => $ledger->recipient_type,
                    'recipient_name' => $recipient?->name ?? 'Platform TaniRantai',
                    'bank_label' => $bankLabel,
                    'amount' => (float) $ledger->amount,
                    'xendit_disbursement_id' => $ledger->xendit_disbursement_id,
                    'payout_status' => $ledger->payout_status,
                    'disbursed_at' => $ledger->disbursed_at?->toIso8601String(),
                    'created_at' => $ledger->created_at->toIso8601String(),
                ];
            })
            ->values();

        return Inertia::render('Admin/EscrowLedger', [
            'ledgers' => $ledgers,
        ]);
    }
}
