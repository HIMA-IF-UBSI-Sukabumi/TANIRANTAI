<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('gapoktan_hubs', function (Blueprint $table) {
            $table->string('verification_status')->default('pending')->after('is_verified');
            $table->text('verification_note')->nullable()->after('verification_status');
        });

        DB::table('gapoktan_hubs')
            ->where('is_verified', true)
            ->update(['verification_status' => 'approved']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('gapoktan_hubs', function (Blueprint $table) {
            $table->dropColumn(['verification_status', 'verification_note']);
        });
    }
};
