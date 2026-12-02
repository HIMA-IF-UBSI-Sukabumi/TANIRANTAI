<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('disputes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('pre_order_id')->constrained('pre_orders')->cascadeOnDelete();
            $table->foreignUuid('buyer_user_id')->constrained('users')->restrictOnDelete();
            $table->enum('reason_category', [
                'QUALITY_MISMATCH',
                'QUANTITY_SHORTAGE',
                'DAMAGED_GOODS',
                'LATE_DELIVERY',
            ]);
            $table->text('description');
            $table->string('evidence_photo_url');
            $table->enum('status', ['PENDING_REVIEW', 'RESOLVED_REFUND', 'RESOLVED_REJECTED'])->default('PENDING_REVIEW');
            $table->decimal('refund_amount_buyer', 12, 2)->default(0.00);
            $table->text('admin_notes')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('disputes');
    }
};
