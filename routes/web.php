<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

// Games
Route::prefix('games')->name('games.')->group(function () {
    Route::inertia('dice', 'games/dice/page')->name('dice');
    Route::inertia('crash', 'games/crash/page')->name('crash');
    Route::inertia('mines', 'games/mines/page')->name('mines');
    Route::inertia('limbo', 'games/limbo/page')->name('limbo');
    Route::inertia('keno', 'games/keno/page')->name('keno');
    Route::inertia('plinko', 'games/plinko/page')->name('plinko');
    Route::inertia('roulette', 'games/roulette/page')->name('roulette');
});

require __DIR__.'/settings.php';
