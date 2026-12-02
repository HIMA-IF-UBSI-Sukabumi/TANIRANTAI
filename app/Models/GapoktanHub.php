<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GapoktanHub extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'user_id',
        'hub_name',
        'leader_name',
        'address_text',
        'latitude',
        'longitude',
        'bank_code',
        'bank_account_number',
        'bank_account_holder',
        'is_verified',
        'dispute_rate',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
            'is_verified' => 'boolean',
            'dispute_rate' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function farmerProfiles(): HasMany
    {
        return $this->hasMany(FarmerProfile::class);
    }

    public function harvestListings(): HasMany
    {
        return $this->hasMany(HarvestListing::class);
    }
}
