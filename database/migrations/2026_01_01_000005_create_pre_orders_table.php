<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pre_orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('order_code')->unique();
            $table->foreignUuid('harvest_listing_id')->constrained('harvest_listings')->restrictOnDelete();
            $table->foreignUuid('buyer_profile_id')->constrained('buyer_profiles')->restrictOnDelete();
            $table->decimal('quantity_kg', 10, 2);
            $table->decimal('total_farmer_amount', 12, 2);
            $table->decimal('total_hub_fee', 12, 2);
            $table->decimal('total_platform_fee', 12, 2);
            $table->decimal('grand_total', 12, 2);
            $table->enum('status', [
                'PENDING_PAYMENT',
                'PRE_ORDERED',
                'HARVESTED',
                'QC_VERIFIED',
                'IN_TRANSIT',
                'DELIVERED',
                'DISPUTED',
                'COMPLETED',
                'CANCELLED',
            ])->default('PENDING_PAYMENT');
            $table->string('xendit_invoice_id')->nullable();
            $table->string('xendit_payment_url')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pre_orders');
    }
};
