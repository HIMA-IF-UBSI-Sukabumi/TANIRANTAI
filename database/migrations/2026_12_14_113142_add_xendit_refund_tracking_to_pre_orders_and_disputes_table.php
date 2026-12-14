<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('pre_orders', function (Blueprint $table) {
            $table->string('xendit_payment_id')->nullable()->after('xendit_invoice_id');
        });

        Schema::table('disputes', function (Blueprint $table) {
            $table->string('xendit_refund_id')->nullable()->after('refund_amount_buyer');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('disputes', function (Blueprint $table) {
            $table->dropColumn('xendit_refund_id');
        });

        Schema::table('pre_orders', function (Blueprint $table) {
            $table->dropColumn('xendit_payment_id');
        });
    }
};
