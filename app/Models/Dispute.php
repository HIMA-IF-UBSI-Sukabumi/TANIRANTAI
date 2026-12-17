<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Dispute extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'pre_order_id',
        'buyer_user_id',
        'reason_category',
        'description',
        'evidence_photo_url',
        'status',
        'refund_amount_buyer',
        'xendit_refund_id',
        'xendit_refund_status',
        'admin_notes',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'refund_amount_buyer' => 'decimal:2',
            'resolved_at' => 'datetime',
        ];
    }

    public function preOrder(): BelongsTo
    {
        return $this->belongsTo(PreOrder::class);
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_user_id');
    }
}
