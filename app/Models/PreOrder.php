<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PreOrder extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'order_code',
        'harvest_listing_id',
        'buyer_profile_id',
        'quantity_kg',
        'total_farmer_amount',
        'total_hub_fee',
        'total_platform_fee',
        'grand_total',
        'status',
        'xendit_invoice_id',
        'xendit_payment_id',
        'xendit_payment_url',
        'delivered_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'quantity_kg' => 'decimal:2',
            'total_farmer_amount' => 'decimal:2',
            'total_hub_fee' => 'decimal:2',
            'total_platform_fee' => 'decimal:2',
            'grand_total' => 'decimal:2',
            'delivered_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function harvestListing(): BelongsTo
    {
        return $this->belongsTo(HarvestListing::class);
    }

    public function buyerProfile(): BelongsTo
    {
        return $this->belongsTo(BuyerProfile::class);
    }

    public function hubQcReport(): HasOne
    {
        return $this->hasOne(HubQcReport::class);
    }

    public function deliveryProof(): HasOne
    {
        return $this->hasOne(DeliveryProof::class);
    }

    public function dispute(): HasOne
    {
        return $this->hasOne(Dispute::class);
    }

    public function escrowAndPayoutLedgers(): HasMany
    {
        return $this->hasMany(EscrowAndPayoutLedger::class);
    }
}
