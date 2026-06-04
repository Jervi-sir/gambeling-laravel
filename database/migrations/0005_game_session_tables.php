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
        Schema::create('bets', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('wallet_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_id')->constrained()->cascadeOnDelete();

            $table->foreignId('game_round_id')
                ->nullable()
                ->constrained('game_rounds')
                ->nullOnDelete();

            $table->decimal('bet_amount', 18, 8);
            $table->decimal('payout_amount', 18, 8)->default(0);
            $table->decimal('profit_amount', 18, 8)->default(0);
            $table->decimal('multiplier', 18, 8)->nullable();

            $table->tinyInteger('status')->nullable();
            // pending, won, lost, cashed_out, refunded, cancelled

            $table->json('bet_data')->nullable();
            $table->json('result_data')->nullable();

            $table->timestamp('placed_at')->nullable();
            $table->timestamp('settled_at')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['game_id', 'created_at']);
            $table->index(['game_round_id']);
        });

        Schema::create('fairness_seeds', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();

            $table->string('server_seed');
            $table->string('server_seed_hash');
            $table->string('client_seed')->nullable();

            $table->unsignedBigInteger('nonce')->default(0);

            $table->timestamp('revealed_at')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'revealed_at']);
        });


        Schema::create('responsible_gambling_limits', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();

            $table->decimal('daily_deposit_limit', 18, 8)->nullable();
            $table->decimal('weekly_deposit_limit', 18, 8)->nullable();
            $table->decimal('monthly_deposit_limit', 18, 8)->nullable();

            $table->decimal('daily_loss_limit', 18, 8)->nullable();
            $table->decimal('weekly_loss_limit', 18, 8)->nullable();
            $table->decimal('monthly_loss_limit', 18, 8)->nullable();

            $table->integer('session_limit_minutes')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payment_methods');
    }
};
