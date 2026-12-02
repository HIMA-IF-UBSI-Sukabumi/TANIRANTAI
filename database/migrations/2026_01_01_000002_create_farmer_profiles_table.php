<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('farmer_profiles', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('gapoktan_hub_id')->constrained('gapoktan_hubs')->restrictOnDelete();
            $table->integer('land_area_m2');
            $table->string('commodity_specialty');
            $table->string('bank_code');
            $table->string('bank_account_number');
            $table->string('bank_account_holder');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('farmer_profiles');
    }
};
