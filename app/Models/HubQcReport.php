<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HubQcReport extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'pre_order_id',
        'inspector_user_id',
        'gross_weight_kg',
        'grade_a_weight_kg',
        'grade_b_weight_kg',
        'reject_weight_kg',
        'qc_photo_url',
        'inspection_notes',
        'inspected_at',
    ];

    protected function casts(): array
    {
        return [
            'gross_weight_kg' => 'decimal:2',
            'grade_a_weight_kg' => 'decimal:2',
            'grade_b_weight_kg' => 'decimal:2',
            'reject_weight_kg' => 'decimal:2',
            'inspected_at' => 'datetime',
        ];
    }

    public function preOrder(): BelongsTo
    {
        return $this->belongsTo(PreOrder::class);
    }

    public function inspector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'inspector_user_id');
    }
}
