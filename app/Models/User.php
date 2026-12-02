<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuids, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'phone_number',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function dashboardRouteName(): string
    {
        return match ($this->role) {
            'admin' => 'admin.disputes',
            'gapoktan_admin' => 'gapoktan.stock-incoming',
            'farmer' => 'farmer.dashboard',
            default => 'buyer.catalog',
        };
    }

    public function gapoktanHub(): HasOne
    {
        return $this->hasOne(GapoktanHub::class);
    }

    public function farmerProfile(): HasOne
    {
        return $this->hasOne(FarmerProfile::class);
    }

    public function buyerProfile(): HasOne
    {
        return $this->hasOne(BuyerProfile::class);
    }

    public function inspectedQcReports(): HasMany
    {
        return $this->hasMany(HubQcReport::class, 'inspector_user_id');
    }

    public function disputes(): HasMany
    {
        return $this->hasMany(Dispute::class, 'buyer_user_id');
    }

    public function escrowAndPayoutLedgers(): HasMany
    {
        return $this->hasMany(EscrowAndPayoutLedger::class, 'recipient_user_id');
    }
}
