import { Head } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type BetResult = {
    id: number;
    roll: number;
    target: number;
    isOver: boolean;
    won: boolean;
    bet: number;
    payout: number;
};

function generateRoll(): number {
    return Math.round(Math.random() * 10000) / 100;
}

export default function DicePage() {
    const [balance, setBalance] = useState(10000);
    const [betAmount, setBetAmount] = useState(100);
    const [target, setTarget] = useState(50);
    const [isOver, setIsOver] = useState(true);
    const [rolling, setRolling] = useState(false);
    const [currentRoll, setCurrentRoll] = useState<number | null>(null);
    const [lastWon, setLastWon] = useState<boolean | null>(null);
    const [history, setHistory] = useState<BetResult[]>([]);
    const [animatingRoll, setAnimatingRoll] = useState<number>(50);
    const rollIdRef = useRef(0);
    const animFrameRef = useRef<number>(0);

    const winChance = isOver ? 100 - target : target;
    const multiplier = winChance > 0 ? Math.floor((99 / winChance) * 100) / 100 : 0;
    const potentialProfit = Math.floor(betAmount * multiplier * 100) / 100 - betAmount;

    const rollDice = useCallback(() => {
        if (rolling || betAmount <= 0 || betAmount > balance) return;

        setRolling(true);
        setLastWon(null);
        setBalance((prev) => prev - betAmount);

        const finalRoll = generateRoll();
        const startTime = Date.now();
        const duration = 800;
        const startValue = animatingRoll;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);

            if (progress < 0.7) {
                setAnimatingRoll(Math.random() * 100);
            } else {
                setAnimatingRoll(startValue + (finalRoll - startValue) * eased);
            }

            if (progress < 1) {
                animFrameRef.current = requestAnimationFrame(animate);
            } else {
                setAnimatingRoll(finalRoll);
                setCurrentRoll(finalRoll);

                const won = isOver ? finalRoll > target : finalRoll < target;
                const payout = won ? Math.floor(betAmount * multiplier * 100) / 100 : 0;

                if (won) {
                    setBalance((prev) => prev + payout);
                }

                setLastWon(won);
                rollIdRef.current += 1;

                setHistory((prev) => [
                    {
                        id: rollIdRef.current,
                        roll: finalRoll,
                        target,
                        isOver,
                        won,
                        bet: betAmount,
                        payout,
                    },
                    ...prev.slice(0, 19),
                ]);

                setRolling(false);
            }
        };

        animFrameRef.current = requestAnimationFrame(animate);
    }, [rolling, betAmount, balance, target, isOver, multiplier, animatingRoll]);

    useEffect(() => {
        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, []);

    const handleHalf = () => setBetAmount(Math.max(1, Math.floor(betAmount / 2)));
    const handleDouble = () => setBetAmount(Math.min(balance, betAmount * 2));

    return (
        <>
            <Head title="Dice" />
            <div className="flex min-h-screen flex-col bg-[#0f1923] text-white">
                <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 lg:flex-row lg:p-8">
                    {/* Left: Bet Controls */}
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
                                        id="dice-bet-amount"
                                        type="number"
                                        value={betAmount}
                                        onChange={(e) => setBetAmount(Math.max(0, Number(e.target.value)))}
                                        className="w-full rounded-lg border border-white/10 bg-[#0f1923] py-3 pl-7 pr-3 text-white outline-none transition-colors focus:border-emerald-500/50"
                                    />
                                </div>
                                <button
                                    id="dice-half-btn"
                                    onClick={handleHalf}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e]"
                                >
                                    ½
                                </button>
                                <button
                                    id="dice-double-btn"
                                    onClick={handleDouble}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e]"
                                >
                                    2×
                                </button>
                            </div>
                        </div>

                        {/* Over/Under Toggle */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Roll</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    id="dice-over-btn"
                                    onClick={() => setIsOver(true)}
                                    className={`rounded-lg py-3 text-sm font-bold transition-all ${
                                        isOver
                                            ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                                            : 'border border-white/10 bg-[#0f1923] text-gray-400 hover:bg-[#253d4e]'
                                    }`}
                                >
                                    Roll Over
                                </button>
                                <button
                                    id="dice-under-btn"
                                    onClick={() => setIsOver(false)}
                                    className={`rounded-lg py-3 text-sm font-bold transition-all ${
                                        !isOver
                                            ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                                            : 'border border-white/10 bg-[#0f1923] text-gray-400 hover:bg-[#253d4e]'
                                    }`}
                                >
                                    Roll Under
                                </button>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-3">
                            <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                <p className="mb-1 text-xs text-gray-500">Multiplier</p>
                                <p className="text-lg font-bold text-white">{multiplier}×</p>
                            </div>
                            <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                <p className="mb-1 text-xs text-gray-500">Win Chance</p>
                                <p className="text-lg font-bold text-yellow-400">{winChance.toFixed(2)}%</p>
                            </div>
                            <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                <p className="mb-1 text-xs text-gray-500">Profit</p>
                                <p className="text-lg font-bold text-emerald-400">
                                    ${potentialProfit.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        {/* Roll Button */}
                        <button
                            id="dice-roll-btn"
                            onClick={rollDice}
                            disabled={rolling || betAmount <= 0 || betAmount > balance}
                            className={`w-full rounded-xl py-4 text-lg font-bold transition-all ${
                                rolling
                                    ? 'cursor-not-allowed bg-gray-600 text-gray-400'
                                    : 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 active:scale-[0.98]'
                            }`}
                        >
                            {rolling ? 'Rolling...' : 'Roll Dice'}
                        </button>
                    </div>

                    {/* Right: Game Area */}
                    <div className="order-1 flex flex-1 flex-col gap-6 lg:order-2">
                        {/* Roll Display */}
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-white/5 bg-[#1a2c38] p-8">
                            {/* Roll Result */}
                            <div className="mb-8 text-center">
                                <div
                                    className={`mb-2 text-7xl font-black tabular-nums transition-all duration-300 lg:text-8xl ${
                                        lastWon === null
                                            ? 'text-white'
                                            : lastWon
                                              ? 'text-emerald-400'
                                              : 'text-red-400'
                                    } ${rolling ? 'scale-110 blur-[2px]' : 'scale-100 blur-0'}`}
                                >
                                    {animatingRoll.toFixed(2)}
                                </div>
                                {lastWon !== null && !rolling && (
                                    <p
                                        className={`text-xl font-bold ${lastWon ? 'text-emerald-400' : 'text-red-400'}`}
                                    >
                                        {lastWon ? `+$${(betAmount * multiplier - betAmount).toFixed(2)}` : `-$${betAmount.toFixed(2)}`}
                                    </p>
                                )}
                            </div>

                            {/* Slider */}
                            <div className="w-full max-w-xl">
                                <div className="relative mb-2 h-3 overflow-hidden rounded-full bg-[#0f1923]">
                                    {/* Colored fill */}
                                    <div
                                        className="absolute inset-y-0 left-0 transition-all duration-200"
                                        style={{
                                            width: `${target}%`,
                                            background: isOver
                                                ? 'linear-gradient(90deg, #ef4444, #f87171)'
                                                : 'linear-gradient(90deg, #10b981, #34d399)',
                                        }}
                                    />
                                    <div
                                        className="absolute inset-y-0 right-0 transition-all duration-200"
                                        style={{
                                            width: `${100 - target}%`,
                                            background: isOver
                                                ? 'linear-gradient(90deg, #10b981, #34d399)'
                                                : 'linear-gradient(90deg, #ef4444, #f87171)',
                                        }}
                                    />
                                    {/* Roll position indicator */}
                                    <div
                                        className={`absolute top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-white shadow-lg transition-all ${rolling ? 'duration-75' : 'duration-300'}`}
                                        style={{ left: `${animatingRoll}%` }}
                                    />
                                </div>

                                <input
                                    id="dice-target-slider"
                                    type="range"
                                    min={2}
                                    max={98}
                                    value={target}
                                    onChange={(e) => setTarget(Number(e.target.value))}
                                    className="dice-slider w-full"
                                    style={{
                                        background: 'transparent',
                                    }}
                                />

                                <div className="mt-1 flex items-center justify-between text-sm text-gray-400">
                                    <span>0</span>
                                    <span className="rounded bg-[#0f1923] px-2 py-0.5 text-lg font-bold text-white">
                                        {isOver ? '>' : '<'} {target.toFixed(2)}
                                    </span>
                                    <span>100</span>
                                </div>
                            </div>
                        </div>

                        {/* History */}
                        {history.length > 0 && (
                            <div className="rounded-xl border border-white/5 bg-[#1a2c38] p-4">
                                <h3 className="mb-3 text-sm font-medium text-gray-400">Recent Rolls</h3>
                                <div className="flex flex-wrap gap-2">
                                    {history.map((result) => (
                                        <div
                                            key={result.id}
                                            className={`rounded-lg px-3 py-1.5 text-sm font-bold tabular-nums ${
                                                result.won
                                                    ? 'bg-emerald-500/20 text-emerald-400'
                                                    : 'bg-red-500/20 text-red-400'
                                            }`}
                                            title={`${result.isOver ? 'Over' : 'Under'} ${result.target} → ${result.roll}`}
                                        >
                                            {result.roll.toFixed(2)}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .dice-slider {
                    -webkit-appearance: none;
                    appearance: none;
                    height: 8px;
                    cursor: pointer;
                    margin-top: -8px;
                    position: relative;
                    z-index: 10;
                }
                .dice-slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: white;
                    box-shadow: 0 0 10px rgba(0,0,0,0.5);
                    cursor: pointer;
                }
                .dice-slider::-moz-range-thumb {
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: white;
                    box-shadow: 0 0 10px rgba(0,0,0,0.5);
                    cursor: pointer;
                    border: none;
                }
                .dice-slider::-webkit-slider-runnable-track {
                    background: transparent;
                }
                .dice-slider::-moz-range-track {
                    background: transparent;
                }
            `}</style>
        </>
    );
}
