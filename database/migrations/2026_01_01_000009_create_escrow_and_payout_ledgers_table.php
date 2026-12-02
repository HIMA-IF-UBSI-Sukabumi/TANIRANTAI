<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('escrow_and_payout_ledgers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('pre_order_id')->constrained('pre_orders')->cascadeOnDelete();
            $table->enum('recipient_type', ['FARMER', 'GAPOKTAN', 'PLATFORM_FEE']);
            $table->foreignUuid('recipient_user_id')->constrained('users')->restrictOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('xendit_disbursement_id')->nullable();
            $table->enum('payout_status', ['HELD_IN_ESCROW', 'PROCESSING', 'COMPLETED', 'FAILED'])->default('HELD_IN_ESCROW');
            $table->timestamp('disbursed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('escrow_and_payout_ledgers');
    }
};
