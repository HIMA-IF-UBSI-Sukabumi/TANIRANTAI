<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hub_qc_reports', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('pre_order_id')->constrained('pre_orders')->cascadeOnDelete();
            $table->foreignUuid('inspector_user_id')->constrained('users')->restrictOnDelete();
            $table->decimal('gross_weight_kg', 10, 2);
            $table->decimal('grade_a_weight_kg', 10, 2);
            $table->decimal('grade_b_weight_kg', 10, 2);
            $table->decimal('reject_weight_kg', 10, 2);
            $table->string('qc_photo_url');
            $table->text('inspection_notes')->nullable();
            $table->timestamp('inspected_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hub_qc_reports');
    }
};
