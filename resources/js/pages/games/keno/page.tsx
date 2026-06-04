import { Head } from '@inertiajs/react';
import { useCallback, useRef, useState } from 'react';

type GameState = 'picking' | 'playing' | 'done';

const KENO_GRID = 40;
const DRAW_COUNT = 10;

/** Payout table: [picks][hits] = multiplier */
const PAYOUTS: Record<number, Record<number, number>> = {
    1: { 0: 0, 1: 3.6 },
    2: { 0: 0, 1: 1.5, 2: 5.2 },
    3: { 0: 0, 1: 0, 2: 2.8, 3: 14 },
    4: { 0: 0, 1: 0, 2: 1.5, 3: 5, 4: 30 },
    5: { 0: 0, 1: 0, 2: 1, 3: 3, 4: 12, 5: 70 },
    6: { 0: 0, 1: 0, 2: 0.5, 3: 2, 4: 7, 5: 30, 6: 100 },
    7: { 0: 0, 1: 0, 2: 0, 3: 1.5, 4: 4, 5: 15, 6: 60, 7: 200 },
    8: { 0: 0, 1: 0, 2: 0, 3: 1, 4: 3, 5: 8, 6: 30, 7: 100, 8: 500 },
    9: { 0: 0, 1: 0, 2: 0, 3: 0.5, 4: 2, 5: 5, 6: 15, 7: 50, 8: 200, 9: 1000 },
    10: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 1.5, 5: 3, 6: 10, 7: 30, 8: 100, 9: 500, 10: 2000 },
};

function drawNumbers(): Set<number> {
    const numbers = new Set<number>();
    while (numbers.size < DRAW_COUNT) {
        numbers.add(Math.floor(Math.random() * KENO_GRID) + 1);
    }
    return numbers;
}

export default function KenoPage() {
    const [balance, setBalance] = useState(10000);
    const [betAmount, setBetAmount] = useState(100);
    const [selectedNumbers, setSelectedNumbers] = useState<Set<number>>(new Set());
    const [drawnNumbers, setDrawnNumbers] = useState<Set<number>>(new Set());
    const [revealedNumbers, setRevealedNumbers] = useState<Set<number>>(new Set());
    const [gameState, setGameState] = useState<GameState>('picking');
    const [hits, setHits] = useState(0);
    const [lastPayout, setLastPayout] = useState<number | null>(null);
    const [history, setHistory] = useState<{ id: number; hits: number; picks: number; won: boolean; payout: number }[]>([]);
    const historyIdRef = useRef(0);

    const toggleNumber = useCallback(
        (num: number) => {
            if (gameState !== 'picking') return;
            setSelectedNumbers((prev) => {
                const next = new Set(prev);
                if (next.has(num)) {
                    next.delete(num);
                } else if (next.size < 10) {
                    next.add(num);
                }
                return next;
            });
        },
        [gameState],
    );

    const autoSelect = useCallback(
        (count: number) => {
            if (gameState !== 'picking') return;
            const nums = new Set<number>();
            while (nums.size < count) {
                nums.add(Math.floor(Math.random() * KENO_GRID) + 1);
            }
            setSelectedNumbers(nums);
        },
        [gameState],
    );

    const clearSelection = useCallback(() => {
        if (gameState !== 'picking') return;
        setSelectedNumbers(new Set());
    }, [gameState]);

    const startGame = useCallback(() => {
        if (selectedNumbers.size === 0 || betAmount <= 0 || betAmount > balance) return;

        setBalance((prev) => prev - betAmount);
        setGameState('playing');
        setLastPayout(null);

        const drawn = drawNumbers();
        setDrawnNumbers(drawn);
        setRevealedNumbers(new Set());
        setHits(0);

        // Reveal numbers one by one
        const drawnArray = Array.from(drawn);
        let hitCount = 0;

        drawnArray.forEach((num, index) => {
            setTimeout(() => {
                setRevealedNumbers((prev) => {
                    const next = new Set(prev);
                    next.add(num);
                    return next;
                });

                if (selectedNumbers.has(num)) {
                    hitCount++;
                    setHits(hitCount);
                }

                // Last number
                if (index === drawnArray.length - 1) {
                    setTimeout(() => {
                        const picks = selectedNumbers.size;
                        const payoutTable = PAYOUTS[picks];
                        const mult = payoutTable?.[hitCount] ?? 0;
                        const payout = Math.floor(betAmount * mult * 100) / 100;

                        if (payout > 0) {
                            setBalance((prev) => prev + payout);
                        }

                        setLastPayout(payout);
                        setGameState('done');

                        historyIdRef.current += 1;
                        setHistory((prev) => [
                            {
                                id: historyIdRef.current,
                                hits: hitCount,
                                picks,
                                won: payout > 0,
                                payout,
                            },
                            ...prev.slice(0, 19),
                        ]);
                    }, 300);
                }
            }, (index + 1) * 200);
        });
    }, [selectedNumbers, betAmount, balance]);

    const newGame = useCallback(() => {
        setGameState('picking');
        setDrawnNumbers(new Set());
        setRevealedNumbers(new Set());
        setHits(0);
    }, []);

    const picks = selectedNumbers.size;
    const payoutTable = picks > 0 ? PAYOUTS[picks] : null;

    return (
        <>
            <Head title="Keno" />
            <div className="flex min-h-screen flex-col bg-[#0f1923] text-white">
                <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 lg:flex-row lg:p-8">
                    {/* Left: Controls */}
                    <div className="order-2 w-full space-y-5 rounded-xl border border-white/5 bg-[#1a2c38] p-6 lg:order-1 lg:w-80">
                        {/* Balance */}
                        <div className="rounded-lg bg-[#0f1923] p-4 text-center">
                            <p className="mb-1 text-xs uppercase tracking-wider text-gray-400">Balance</p>
                            <p className="text-2xl font-bold text-emerald-400">
                                ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </p>
                        </div>

                        {/* Bet Amount */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Bet Amount</label>
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                                    <input
                                        id="keno-bet-amount"
                                        type="number"
                                        value={betAmount}
                                        onChange={(e) => setBetAmount(Math.max(0, Number(e.target.value)))}
                                        disabled={gameState === 'playing'}
                                        className="w-full rounded-lg border border-white/10 bg-[#0f1923] py-3 pl-7 pr-3 text-white outline-none transition-colors focus:border-emerald-500/50 disabled:opacity-50"
                                    />
                                </div>
                                <button
                                    onClick={() => setBetAmount(Math.max(1, Math.floor(betAmount / 2)))}
                                    disabled={gameState === 'playing'}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e] disabled:opacity-50"
                                >
                                    ½
                                </button>
                                <button
                                    onClick={() => setBetAmount(Math.min(balance, betAmount * 2))}
                                    disabled={gameState === 'playing'}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e] disabled:opacity-50"
                                >
                                    2×
                                </button>
                            </div>
                        </div>

                        {/* Quick Picks */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
                                Quick Pick ({picks}/10)
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {[1, 3, 5, 7, 10].map((n) => (
                                    <button
                                        key={n}
                                        onClick={() => autoSelect(n)}
                                        disabled={gameState !== 'picking'}
                                        className="rounded-lg bg-[#0f1923] px-3 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e] disabled:opacity-50"
                                    >
                                        {n}
                                    </button>
                                ))}
                                <button
                                    onClick={clearSelection}
                                    disabled={gameState !== 'picking'}
                                    className="rounded-lg bg-red-500/20 px-3 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/30 disabled:opacity-50"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        {/* Payout Table */}
                        {payoutTable && (
                            <div>
                                <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Payouts</label>
                                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg bg-[#0f1923] p-3">
                                    {Object.entries(payoutTable)
                                        .filter(([, mult]) => mult > 0)
                                        .map(([hitCount, mult]) => (
                                            <div
                                                key={hitCount}
                                                className={`flex items-center justify-between rounded px-2 py-1 text-sm ${
                                                    gameState !== 'picking' && hits === Number(hitCount)
                                                        ? 'bg-emerald-500/20 text-emerald-400'
                                                        : 'text-gray-400'
                                                }`}
                                            >
                                                <span>{hitCount} hits</span>
                                                <span className="font-bold">{mult}×</span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        )}

                        {/* Play Button */}
                        {gameState === 'done' ? (
                            <button
                                id="keno-new-game-btn"
                                onClick={newGame}
                                className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 py-4 text-lg font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-blue-500/40 active:scale-[0.98]"
                            >
                                New Game
                            </button>
                        ) : (
                            <button
                                id="keno-play-btn"
                                onClick={startGame}
                                disabled={picks === 0 || betAmount <= 0 || betAmount > balance || gameState === 'playing'}
                                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 py-4 text-lg font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:shadow-emerald-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {gameState === 'playing' ? 'Drawing...' : 'Play Keno'}
                            </button>
                        )}

                        {/* Result */}
                        {lastPayout !== null && gameState === 'done' && (
                            <div
                                className={`rounded-lg border p-3 text-center ${
                                    lastPayout > 0
                                        ? 'border-emerald-500/30 bg-emerald-500/10'
                                        : 'border-red-500/30 bg-red-500/10'
                                }`}
                            >
                                <p className="text-sm text-gray-400">
                                    {hits} / {picks} hits
                                </p>
                                <p className={`text-lg font-bold ${lastPayout > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {lastPayout > 0 ? `+$${(lastPayout - betAmount).toFixed(2)}` : `-$${betAmount.toFixed(2)}`}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right: Keno Grid */}
                    <div className="order-1 flex flex-1 flex-col gap-6 lg:order-2">
                        <div className="flex flex-1 items-center justify-center rounded-xl border border-white/5 bg-[#1a2c38] p-4 lg:p-8">
                            <div className="grid w-full max-w-lg grid-cols-8 gap-1.5 lg:gap-2">
                                {Array.from({ length: KENO_GRID }, (_, i) => i + 1).map((num) => {
                                    const isSelected = selectedNumbers.has(num);
                                    const isRevealed = revealedNumbers.has(num);
                                    const isHit = isSelected && isRevealed;
                                    const isMiss = !isSelected && isRevealed;

                                    return (
                                        <button
                                            key={num}
                                            id={`keno-number-${num}`}
                                            onClick={() => toggleNumber(num)}
                                            disabled={gameState === 'playing'}
                                            className={`relative aspect-square rounded-lg text-sm font-bold transition-all duration-300 lg:text-base ${
                                                isHit
                                                    ? 'scale-110 bg-emerald-500 text-white shadow-lg shadow-emerald-500/40'
                                                    : isMiss
                                                      ? 'scale-95 bg-red-500/30 text-red-300'
                                                      : isSelected
                                                        ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                                                        : 'border border-white/10 bg-[#2a4a5e] text-gray-300 hover:bg-[#345e75]'
                                            } disabled:cursor-default`}
                                        >
                                            {num}
                                            {isHit && (
                                                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[8px] text-white">
                                                    ✓
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* History */}
                        {history.length > 0 && (
                            <div className="rounded-xl border border-white/5 bg-[#1a2c38] p-4">
                                <h3 className="mb-3 text-sm font-medium text-gray-400">Game History</h3>
                                <div className="flex flex-wrap gap-2">
                                    {history.map((game) => (
                                        <div
                                            key={game.id}
                                            className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                                                game.won
                                                    ? 'bg-emerald-500/20 text-emerald-400'
                                                    : 'bg-red-500/20 text-red-400'
                                            }`}
                                        >
                                            {game.hits}/{game.picks}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
