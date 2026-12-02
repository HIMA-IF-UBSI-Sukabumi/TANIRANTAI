<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class HarvestListing extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'farmer_profile_id',
        'gapoktan_hub_id',
        'commodity_name',
        'estimated_harvest_date',
        'total_quantity_kg',
        'remaining_stock_kg',
        'farmer_price_per_kg',
        'hub_fee_per_kg',
        'platform_fee_per_kg',
        'b2b_price_per_kg',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'estimated_harvest_date' => 'date',
            'total_quantity_kg' => 'decimal:2',
            'remaining_stock_kg' => 'decimal:2',
            'farmer_price_per_kg' => 'decimal:2',
            'hub_fee_per_kg' => 'decimal:2',
            'platform_fee_per_kg' => 'decimal:2',
            'b2b_price_per_kg' => 'decimal:2',
        ];
    }

    public function farmerProfile(): BelongsTo
    {
        return $this->belongsTo(FarmerProfile::class);
    }

    public function gapoktanHub(): BelongsTo
    {
        return $this->belongsTo(GapoktanHub::class);
    }

    public function preOrders(): HasMany
    {
        return $this->hasMany(PreOrder::class);
    }
}
