import { Head } from '@inertiajs/react';
import { useCallback, useState } from 'react';

type CellState = 'hidden' | 'revealed' | 'mine' | 'gem';
type GameState = 'idle' | 'playing' | 'won' | 'lost';

const GRID_SIZE = 25;
const GRID_COLS = 5;

function generateMinePositions(mineCount: number): Set<number> {
    const positions = new Set<number>();
    while (positions.size < mineCount) {
        positions.add(Math.floor(Math.random() * GRID_SIZE));
    }
    return positions;
}

function calculateMultiplier(mineCount: number, gemsRevealed: number): number {
    if (gemsRevealed === 0) return 1;
    let mult = 1;
    for (let i = 0; i < gemsRevealed; i++) {
        mult *= (GRID_SIZE - i) / (GRID_SIZE - mineCount - i);
    }
    return Math.floor(mult * 100) / 100;
}

export default function MinesPage() {
    const [balance, setBalance] = useState(10000);
    const [betAmount, setBetAmount] = useState(100);
    const [mineCount, setMineCount] = useState(5);
    const [gameState, setGameState] = useState<GameState>('idle');
    const [cells, setCells] = useState<CellState[]>(Array(GRID_SIZE).fill('hidden'));
    const [minePositions, setMinePositions] = useState<Set<number>>(new Set());
    const [gemsRevealed, setGemsRevealed] = useState(0);
    const [currentMultiplier, setCurrentMultiplier] = useState(1);
    const [lastProfit, setLastProfit] = useState<number | null>(null);

    const startGame = useCallback(() => {
        if (betAmount <= 0 || betAmount > balance) return;

        const mines = generateMinePositions(mineCount);
        setMinePositions(mines);
        setCells(Array(GRID_SIZE).fill('hidden'));
        setGemsRevealed(0);
        setCurrentMultiplier(1);
        setLastProfit(null);
        setBalance((prev) => prev - betAmount);
        setGameState('playing');
    }, [betAmount, balance, mineCount]);

    const revealCell = useCallback(
        (index: number) => {
            if (gameState !== 'playing' || cells[index] !== 'hidden') return;

            if (minePositions.has(index)) {
                // Hit a mine!
                const newCells = [...cells];
                minePositions.forEach((pos) => {
                    newCells[pos] = 'mine';
                });
                newCells[index] = 'mine';
                // Reveal remaining gems
                for (let i = 0; i < GRID_SIZE; i++) {
                    if (newCells[i] === 'hidden') {
                        newCells[i] = 'gem';
                    }
                }
                setCells(newCells);
                setGameState('lost');
                setLastProfit(-betAmount);
            } else {
                // Safe!
                const newCells = [...cells];
                newCells[index] = 'revealed';
                setCells(newCells);

                const newGemsRevealed = gemsRevealed + 1;
                setGemsRevealed(newGemsRevealed);

                const newMult = calculateMultiplier(mineCount, newGemsRevealed);
                setCurrentMultiplier(newMult);

                // Check if all gems are revealed
                if (newGemsRevealed >= GRID_SIZE - mineCount) {
                    const payout = Math.floor(betAmount * newMult * 100) / 100;
                    setBalance((prev) => prev + payout);
                    setGameState('won');
                    setLastProfit(payout - betAmount);

                    // Reveal all mines
                    const finalCells = [...newCells];
                    minePositions.forEach((pos) => {
                        finalCells[pos] = 'mine';
                    });
                    setCells(finalCells);
                }
            }
        },
        [gameState, cells, minePositions, gemsRevealed, mineCount, betAmount],
    );

    const cashOut = useCallback(() => {
        if (gameState !== 'playing' || gemsRevealed === 0) return;

        const payout = Math.floor(betAmount * currentMultiplier * 100) / 100;
        setBalance((prev) => prev + payout);
        setLastProfit(payout - betAmount);

        // Reveal all
        const newCells = [...cells];
        for (let i = 0; i < GRID_SIZE; i++) {
            if (newCells[i] === 'hidden') {
                newCells[i] = minePositions.has(i) ? 'mine' : 'gem';
            }
        }
        setCells(newCells);
        setGameState('won');
    }, [gameState, gemsRevealed, betAmount, currentMultiplier, cells, minePositions]);

    const nextMultiplier = calculateMultiplier(mineCount, gemsRevealed + 1);

    return (
        <>
            <Head title="Mines" />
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
                                        id="mines-bet-amount"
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

                        {/* Mine Count */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
                                Mines ({mineCount})
                            </label>
                            <input
                                id="mines-count-slider"
                                type="range"
                                min={1}
                                max={24}
                                value={mineCount}
                                onChange={(e) => setMineCount(Number(e.target.value))}
                                disabled={gameState === 'playing'}
                                className="mines-slider w-full disabled:opacity-50"
                            />
                            <div className="mt-1 flex justify-between text-xs text-gray-500">
                                <span>1</span>
                                <span>24</span>
                            </div>
                        </div>

                        {/* Stats */}
                        {gameState === 'playing' && (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                    <p className="mb-1 text-xs text-gray-500">Current</p>
                                    <p className="text-xl font-bold text-white">{currentMultiplier.toFixed(2)}×</p>
                                </div>
                                <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                    <p className="mb-1 text-xs text-gray-500">Next</p>
                                    <p className="text-xl font-bold text-yellow-400">{nextMultiplier.toFixed(2)}×</p>
                                </div>
                            </div>
                        )}

                        {/* Action Button */}
                        {gameState === 'playing' ? (
                            <button
                                id="mines-cashout-btn"
                                onClick={cashOut}
                                disabled={gemsRevealed === 0}
                                className="w-full rounded-xl bg-gradient-to-r from-yellow-500 to-orange-500 py-4 text-lg font-bold text-white shadow-lg shadow-yellow-500/25 transition-all hover:shadow-yellow-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cash Out (${(betAmount * currentMultiplier).toFixed(2)})
                            </button>
                        ) : (
                            <button
                                id="mines-bet-btn"
                                onClick={startGame}
                                disabled={betAmount <= 0 || betAmount > balance}
                                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 py-4 text-lg font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:shadow-emerald-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Start Game
                            </button>
                        )}

                        {/* Result */}
                        {lastProfit !== null && gameState !== 'playing' && (
                            <div
                                className={`rounded-lg border p-3 text-center ${
                                    lastProfit >= 0
                                        ? 'border-emerald-500/30 bg-emerald-500/10'
                                        : 'border-red-500/30 bg-red-500/10'
                                }`}
                            >
                                <p className={`text-lg font-bold ${lastProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {lastProfit >= 0 ? `+$${lastProfit.toFixed(2)}` : `-$${Math.abs(lastProfit).toFixed(2)}`}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right: Game Grid */}
                    <div className="order-1 flex flex-1 items-center justify-center rounded-xl border border-white/5 bg-[#1a2c38] p-6 lg:order-2">
                        <div className="grid w-full max-w-md grid-cols-5 gap-2 lg:gap-3">
                            {cells.map((cell, index) => (
                                <button
                                    key={index}
                                    id={`mines-cell-${index}`}
                                    onClick={() => revealCell(index)}
                                    disabled={gameState !== 'playing' || cell !== 'hidden'}
                                    className={`group relative aspect-square rounded-xl text-2xl font-bold transition-all duration-300 lg:text-3xl ${
                                        cell === 'hidden'
                                            ? gameState === 'playing'
                                                ? 'cursor-pointer border-2 border-white/10 bg-[#2a4a5e] shadow-lg hover:scale-105 hover:border-emerald-500/50 hover:bg-[#345e75] active:scale-95'
                                                : 'border-2 border-white/5 bg-[#1e3a4e]'
                                            : cell === 'revealed'
                                              ? 'scale-95 border-2 border-emerald-500/30 bg-emerald-500/20'
                                              : cell === 'mine'
                                                ? 'scale-95 border-2 border-red-500/30 bg-red-500/20'
                                                : 'scale-95 border-2 border-white/5 bg-[#1e3a4e]/50'
                                    }`}
                                >
                                    {cell === 'revealed' && (
                                        <span className="animate-bounce-in inline-block">💎</span>
                                    )}
                                    {cell === 'mine' && (
                                        <span className="animate-bounce-in inline-block">💣</span>
                                    )}
                                    {cell === 'gem' && (
                                        <span className="inline-block opacity-40">💎</span>
                                    )}
                                    {cell === 'hidden' && gameState === 'playing' && (
                                        <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-30">
                                            ?
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .mines-slider {
                    -webkit-appearance: none;
                    appearance: none;
                    height: 8px;
                    border-radius: 4px;
                    background: linear-gradient(90deg, #10b981, #ef4444);
                    cursor: pointer;
                }
                .mines-slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: white;
                    box-shadow: 0 0 10px rgba(0,0,0,0.5);
                    cursor: pointer;
                }
                .mines-slider::-moz-range-thumb {
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: white;
                    box-shadow: 0 0 10px rgba(0,0,0,0.5);
                    cursor: pointer;
                    border: none;
                }
                @keyframes bounce-in {
                    0% { transform: scale(0); }
                    50% { transform: scale(1.3); }
                    100% { transform: scale(1); }
                }
                .animate-bounce-in {
                    animation: bounce-in 0.3s ease-out;
                }
            `}</style>
        </>
    );
}
