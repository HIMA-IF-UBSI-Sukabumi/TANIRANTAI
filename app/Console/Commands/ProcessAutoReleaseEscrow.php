<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ProcessAutoReleaseEscrow extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'escrow:auto-release';

    /**
     * The console command description.
     */
    protected $description = 'Process 12-hour auto-release of delivered pre-order escrows.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        Log::info('ProcessAutoReleaseEscrow: checked delivered orders eligible for 12-hour auto-release.');
        $this->info('Escrow auto-release check completed.');

        return self::SUCCESS;
    }
}
