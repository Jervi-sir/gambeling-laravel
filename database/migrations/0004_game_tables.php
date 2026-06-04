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
        Schema::create('games', function (Blueprint $table) {
            $table->id();

            $table->string('code')->unique();
            // dice, crash, mines, plinko, limbo, roulette

            $table->string('name');
            $table->string('category')->default('original');
            // original, slot, table, live, sportsbook

            $table->tinyInteger('status')->nullable();
            // active, disabled, maintenance

            $table->decimal('min_bet', 18, 8)->default(1);
            $table->decimal('max_bet', 18, 8)->default(1000);
            $table->decimal('house_edge', 8, 6)->default(0.020000);

            $table->json('config')->nullable();

            $table->timestamps();
        });
        Schema::create('game_rounds', function (Blueprint $table) {
            $table->id();

            $table->foreignId('game_id')->constrained()->cascadeOnDelete();

            $table->string('round_code')->unique();
            $table->tinyInteger('status')->nullable();
            // pending, running, finished, cancelled

            $table->string('server_seed')->nullable();
            $table->string('server_seed_hash')->nullable();
            $table->string('client_seed')->nullable();
            $table->unsignedBigInteger('nonce')->default(0);

            $table->json('result')->nullable();

            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();

            $table->timestamps();

            $table->index(['game_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallet_transactions');
    }
};
