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
        Schema::create('bonuses', function (Blueprint $table) {
            $table->id();

            $table->string('code')->unique();
            $table->string('name');

            $table->tinyInteger('type')->nullable();
            // deposit_bonus, free_bet, cashback, referral

            $table->decimal('amount', 18, 8)->nullable();
            $table->decimal('percentage', 8, 4)->nullable();
            $table->decimal('max_amount', 18, 8)->nullable();

            $table->decimal('wagering_requirement', 8, 2)->default(0);

            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();

            $table->boolean('is_active')->default(true);

            $table->json('config')->nullable();

            $table->timestamps();
        });
        Schema::create('user_bonuses', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('bonus_id')->constrained()->cascadeOnDelete();

            $table->decimal('bonus_amount', 18, 8);
            $table->decimal('wagered_amount', 18, 8)->default(0);
            $table->decimal('required_wager_amount', 18, 8)->default(0);

            $table->tinyInteger('status')->nullable();
            // active, completed, expired, cancelled

            $table->timestamp('claimed_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('completed_at')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
