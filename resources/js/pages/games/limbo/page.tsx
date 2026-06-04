import { Head } from '@inertiajs/react';
import { useCallback, useRef, useState } from 'react';

type BetResult = {
    id: number;
    result: number;
    target: number;
    bet: number;
    payout: number;
    won: boolean;
};

function generateLimboResult(): number {
    const raw = 1 / (1 - Math.random());
    return Math.max(1.0, Math.floor(raw * 100) / 100);
}

export default function LimboPage() {
    const [balance, setBalance] = useState(10000);
    const [betAmount, setBetAmount] = useState(100);
    const [targetMultiplier, setTargetMultiplier] = useState(2.0);
    const [playing, setPlaying] = useState(false);
    const [currentResult, setCurrentResult] = useState<number | null>(null);
    const [lastWon, setLastWon] = useState<boolean | null>(null);
    const [history, setHistory] = useState<BetResult[]>([]);
    const [animatingValue, setAnimatingValue] = useState(1.0);
    const historyIdRef = useRef(0);
    const animFrameRef = useRef<number>(0);

    const winChance = Math.min(99, Math.floor((1 / targetMultiplier) * 10000) / 100);
    const multiplier = targetMultiplier;

    const play = useCallback(() => {
        if (playing || betAmount <= 0 || betAmount > balance) return;

        setPlaying(true);
        setLastWon(null);
        setCurrentResult(null);
        setBalance((prev) => prev - betAmount);

        const finalResult = generateLimboResult();
        const startTime = Date.now();
        const duration = 600;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            if (progress < 0.8) {
                // Fast random numbers
                setAnimatingValue(1 + Math.random() * Math.min(finalResult * 2, 100));
            } else {
                const eased = 1 - Math.pow(1 - ((progress - 0.8) / 0.2), 3);
                const randomRange = Math.min(finalResult * 2, 100);
                const current = 1 + randomRange * (1 - eased) * Math.random() + finalResult * eased;
                setAnimatingValue(Math.max(1, current));
            }

            if (progress < 1) {
                animFrameRef.current = requestAnimationFrame(animate);
            } else {
                setAnimatingValue(finalResult);
                setCurrentResult(finalResult);

                const won = finalResult >= targetMultiplier;
                const payout = won ? Math.floor(betAmount * multiplier * 100) / 100 : 0;

                if (won) {
                    setBalance((prev) => prev + payout);
                }

                setLastWon(won);
                historyIdRef.current += 1;

                setHistory((prev) => [
                    {
                        id: historyIdRef.current,
                        result: finalResult,
                        target: targetMultiplier,
                        bet: betAmount,
                        payout,
                        won,
                    },
                    ...prev.slice(0, 29),
                ]);

                setPlaying(false);
            }
        };

        animFrameRef.current = requestAnimationFrame(animate);
    }, [playing, betAmount, balance, targetMultiplier, multiplier]);

    const presetMultipliers = [1.5, 2, 3, 5, 10, 50, 100];

    return (
        <>
            <Head title="Limbo" />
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
                                        id="limbo-bet-amount"
                                        type="number"
                                        value={betAmount}
                                        onChange={(e) => setBetAmount(Math.max(0, Number(e.target.value)))}
                                        className="w-full rounded-lg border border-white/10 bg-[#0f1923] py-3 pl-7 pr-3 text-white outline-none transition-colors focus:border-emerald-500/50"
                                    />
                                </div>
                                <button
                                    onClick={() => setBetAmount(Math.max(1, Math.floor(betAmount / 2)))}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e]"
                                >
                                    ½
                                </button>
                                <button
                                    onClick={() => setBetAmount(Math.min(balance, betAmount * 2))}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e]"
                                >
                                    2×
                                </button>
                            </div>
                        </div>

                        {/* Target Multiplier */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Target Multiplier</label>
                            <div className="relative">
                                <input
                                    id="limbo-target"
                                    type="number"
                                    step="0.01"
                                    min="1.01"
                                    value={targetMultiplier}
                                    onChange={(e) => setTargetMultiplier(Math.max(1.01, Number(e.target.value)))}
                                    className="w-full rounded-lg border border-white/10 bg-[#0f1923] py-3 pl-4 pr-8 text-white outline-none transition-colors focus:border-emerald-500/50"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">×</span>
                            </div>

                            {/* Preset Buttons */}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {presetMultipliers.map((mult) => (
                                    <button
                                        key={mult}
                                        onClick={() => setTargetMultiplier(mult)}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                                            targetMultiplier === mult
                                                ? 'bg-emerald-500 text-white'
                                                : 'bg-[#0f1923] text-gray-400 hover:bg-[#253d4e] hover:text-white'
                                        }`}
                                    >
                                        {mult}×
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                <p className="mb-1 text-xs text-gray-500">Win Chance</p>
                                <p className="text-lg font-bold text-yellow-400">{winChance.toFixed(2)}%</p>
                            </div>
                            <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                                <p className="mb-1 text-xs text-gray-500">Profit on Win</p>
                                <p className="text-lg font-bold text-emerald-400">
                                    ${(betAmount * multiplier - betAmount).toFixed(2)}
                                </p>
                            </div>
                        </div>

                        {/* Play Button */}
                        <button
                            id="limbo-play-btn"
                            onClick={play}
                            disabled={playing || betAmount <= 0 || betAmount > balance}
                            className={`w-full rounded-xl py-4 text-lg font-bold transition-all ${
                                playing
                                    ? 'cursor-not-allowed bg-gray-600 text-gray-400'
                                    : 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 active:scale-[0.98]'
                            }`}
                        >
                            {playing ? 'Playing...' : 'Play Limbo'}
                        </button>
                    </div>

                    {/* Right: Game Area */}
                    <div className="order-1 flex flex-1 flex-col gap-6 lg:order-2">
                        {/* Result Display */}
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-white/5 bg-[#1a2c38] p-8">
                            {/* Target line */}
                            <div className="mb-4 text-sm text-gray-400">
                                Target: <span className="font-bold text-white">{targetMultiplier.toFixed(2)}×</span>
                            </div>

                            {/* Big Number */}
                            <div
                                className={`mb-4 text-7xl font-black tabular-nums transition-all duration-200 lg:text-9xl ${
                                    playing
                                        ? 'scale-110 text-white blur-[1px]'
                                        : lastWon === null
                                          ? 'text-white/30'
                                          : lastWon
                                            ? 'text-emerald-400'
                                            : 'text-red-400'
                                } ${!playing && lastWon !== null ? 'scale-100' : ''}`}
                            >
                                {playing ? animatingValue.toFixed(2) : currentResult !== null ? currentResult.toFixed(2) : '?.??'}×
                            </div>

                            {/* Result badge */}
                            {!playing && lastWon !== null && (
                                <div
                                    className={`rounded-full px-6 py-2 text-lg font-bold ${
                                        lastWon ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                                    }`}
                                >
                                    {lastWon
                                        ? `+$${(betAmount * multiplier - betAmount).toFixed(2)}`
                                        : `-$${betAmount.toFixed(2)}`}
                                </div>
                            )}

                            {/* Visual bar */}
                            <div className="mt-8 w-full max-w-lg">
                                <div className="relative h-4 overflow-hidden rounded-full bg-[#0f1923]">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                            lastWon === null
                                                ? 'bg-gray-600'
                                                : lastWon
                                                  ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                                                  : 'bg-gradient-to-r from-red-500 to-red-400'
                                        }`}
                                        style={{
                                            width: `${Math.min(100, currentResult ? (currentResult / targetMultiplier) * 100 : 0)}%`,
                                        }}
                                    />
                                    {/* Target marker */}
                                    <div className="absolute inset-y-0 flex items-center" style={{ left: '100%', transform: 'translateX(-2px)' }}>
                                        <div className="h-6 w-0.5 rounded bg-yellow-400" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* History */}
                        {history.length > 0 && (
                            <div className="rounded-xl border border-white/5 bg-[#1a2c38] p-4">
                                <h3 className="mb-3 text-sm font-medium text-gray-400">Recent Results</h3>
                                <div className="flex flex-wrap gap-2">
                                    {history.map((result) => (
                                        <div
                                            key={result.id}
                                            className={`rounded-lg px-3 py-1.5 text-sm font-bold tabular-nums ${
                                                result.won
                                                    ? 'bg-emerald-500/20 text-emerald-400'
                                                    : 'bg-red-500/20 text-red-400'
                                            }`}
                                        >
                                            {result.result.toFixed(2)}×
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
