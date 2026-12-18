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
        'verification_status',
        'verification_note',
        'dispute_rate',
    ];

    protected static function booted(): void
    {
        static::saving(function (GapoktanHub $hub): void {
            if ($hub->isDirty('verification_status')) {
                $hub->is_verified = $hub->verification_status === 'approved';

                return;
            }

            if ($hub->isDirty('is_verified')) {
                $hub->verification_status = $hub->is_verified ? 'approved' : 'pending';
            }
        });
    }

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
