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
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();

            $table->string('code')->unique();
            $table->string('name');
            $table->tinyInteger('type')->nullable();
            // crypto, card, bank, manual, baridi, chargily

            $table->boolean('deposit_enabled')->default(true);
            $table->boolean('withdrawal_enabled')->default(true);

            $table->decimal('min_deposit', 18, 8)->default(0);
            $table->decimal('max_deposit', 18, 8)->nullable();
            $table->decimal('min_withdrawal', 18, 8)->default(0);
            $table->decimal('max_withdrawal', 18, 8)->nullable();

            $table->json('config')->nullable();
            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });

        Schema::create('deposits', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('wallet_id')->constrained()->cascadeOnDelete();
            $table->foreignId('payment_method_id')->nullable()->constrained()->nullOnDelete();

            $table->decimal('amount', 18, 8);
            $table->decimal('fee', 18, 8)->default(0);
            $table->string('currency', 20);

            $table->tinyInteger('status')->nullable();
            // pending, completed, failed, cancelled

            $table->string('external_reference')->nullable();
            $table->json('metadata')->nullable();

            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });

        Schema::create('withdrawals', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('wallet_id')->constrained()->cascadeOnDelete();
            $table->foreignId('payment_method_id')->nullable()->constrained()->nullOnDelete();

            $table->decimal('amount', 18, 8);
            $table->decimal('fee', 18, 8)->default(0);
            $table->string('currency', 20);

            $table->tinyInteger('status')->nullable();
            // pending, approved, rejected, paid, failed

            $table->text('destination')->nullable();
            $table->string('external_reference')->nullable();
            $table->json('metadata')->nullable();

            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('processed_at')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallets');
    }
};
