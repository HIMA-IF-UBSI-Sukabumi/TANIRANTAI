<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gapoktan_hubs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('hub_name');
            $table->string('leader_name');
            $table->text('address_text');
            $table->decimal('latitude', 10, 8);
            $table->decimal('longitude', 11, 8);
            $table->string('bank_code');
            $table->string('bank_account_number');
            $table->string('bank_account_holder');
            $table->boolean('is_verified')->default(false);
            $table->decimal('dispute_rate', 5, 2)->default(0.00);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gapoktan_hubs');
    }
};
