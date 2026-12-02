<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FarmerProfile extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'user_id',
        'gapoktan_hub_id',
        'land_area_m2',
        'commodity_specialty',
        'bank_code',
        'bank_account_number',
        'bank_account_holder',
    ];

    protected function casts(): array
    {
        return [
            'land_area_m2' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function gapoktanHub(): BelongsTo
    {
        return $this->belongsTo(GapoktanHub::class);
    }

    public function harvestListings(): HasMany
    {
        return $this->hasMany(HarvestListing::class);
    }
}
