<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('harvest_listings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('farmer_profile_id')->constrained('farmer_profiles')->cascadeOnDelete();
            $table->foreignUuid('gapoktan_hub_id')->constrained('gapoktan_hubs')->restrictOnDelete();
            $table->string('commodity_name');
            $table->date('estimated_harvest_date');
            $table->decimal('total_quantity_kg', 10, 2);
            $table->decimal('remaining_stock_kg', 10, 2);
            $table->decimal('farmer_price_per_kg', 12, 2);
            $table->decimal('hub_fee_per_kg', 12, 2);
            $table->decimal('platform_fee_per_kg', 12, 2);
            $table->decimal('b2b_price_per_kg', 12, 2);
            $table->enum('status', ['ACTIVE', 'FULLY_BOOKED', 'COMPLETED', 'CANCELLED'])->default('ACTIVE');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('harvest_listings');
    }
};
