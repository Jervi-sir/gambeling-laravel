import { Head } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type GamePhase = 'waiting' | 'running' | 'crashed';

type BetResult = {
    id: number;
    crashPoint: number;
    cashoutAt: number | null;
    bet: number;
    payout: number;
    won: boolean;
};

function generateCrashPoint(): number {
    const e = 2 ** 32;
    const h = Math.floor(Math.random() * e);
    if (h % 33 === 0) return 1.0;
    return Math.max(1, Math.floor((100 * e - h) / (e - h)) / 100);
}

export default function CrashPage() {
    const [balance, setBalance] = useState(10000);
    const [betAmount, setBetAmount] = useState(100);
    const [autoCashout, setAutoCashout] = useState(2.0);
    const [phase, setPhase] = useState<GamePhase>('waiting');
    const [currentMultiplier, setCurrentMultiplier] = useState(1.0);
    const [crashPoint, setCrashPoint] = useState<number | null>(null);
    const [hasBet, setHasBet] = useState(false);
    const [cashedOut, setCashedOut] = useState(false);
    const [cashoutMultiplier, setCashoutMultiplier] = useState<number | null>(null);
    const [history, setHistory] = useState<BetResult[]>([]);
    const [countdown, setCountdown] = useState(0);

    const animFrameRef = useRef<number>(0);
    const startTimeRef = useRef<number>(0);
    const crashPointRef = useRef<number>(1);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const historyIdRef = useRef(0);

    const drawGraph = useCallback(
        (multiplier: number, hasCrashed: boolean) => {
            const canvas = canvasRef.current;
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            canvas.width = rect.width * dpr;
            canvas.height = rect.height * dpr;
            ctx.scale(dpr, dpr);

            const w = rect.width;
            const h = rect.height;

            ctx.clearRect(0, 0, w, h);

            // Grid lines
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 5; i++) {
                const y = (h / 5) * i;
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }

            if (multiplier <= 1) return;

            const points: [number, number][] = [];
            const steps = 200;
            const maxTime = Math.log(multiplier) * 15;

            for (let i = 0; i <= steps; i++) {
                const t = (i / steps) * maxTime;
                const m = Math.exp(t / 15);
                const x = (i / steps) * w;
                const normalizedY = (m - 1) / (multiplier - 1 + 0.5);
                const y = h - normalizedY * h * 0.85;
                points.push([x, y]);
            }

            // Draw gradient fill
            const gradient = ctx.createLinearGradient(0, h, 0, 0);
            if (hasCrashed) {
                gradient.addColorStop(0, 'rgba(239, 68, 68, 0)');
                gradient.addColorStop(1, 'rgba(239, 68, 68, 0.15)');
            } else {
                gradient.addColorStop(0, 'rgba(16, 185, 129, 0)');
                gradient.addColorStop(1, 'rgba(16, 185, 129, 0.15)');
            }

            ctx.beginPath();
            ctx.moveTo(points[0][0], h);
            for (const [x, y] of points) {
                ctx.lineTo(x, y);
            }
            ctx.lineTo(points[points.length - 1][0], h);
            ctx.closePath();
            ctx.fillStyle = gradient;
            ctx.fill();

            // Draw line
            ctx.beginPath();
            ctx.moveTo(points[0][0], points[0][1]);
            for (const [x, y] of points) {
                ctx.lineTo(x, y);
            }
            ctx.strokeStyle = hasCrashed ? '#ef4444' : '#10b981';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();

            // Draw dot at end
            const lastPoint = points[points.length - 1];
            if (!hasCrashed) {
                ctx.beginPath();
                ctx.arc(lastPoint[0], lastPoint[1], 6, 0, Math.PI * 2);
                ctx.fillStyle = '#10b981';
                ctx.fill();
                ctx.beginPath();
                ctx.arc(lastPoint[0], lastPoint[1], 10, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        },
        [],
    );

    const startGame = useCallback(() => {
        const cp = generateCrashPoint();
        crashPointRef.current = cp;
        setCrashPoint(null);
        setCashedOut(false);
        setCashoutMultiplier(null);
        setCurrentMultiplier(1.0);

        // Countdown
        setCountdown(3);
        let count = 3;
        const countdownInterval = setInterval(() => {
            count--;
            setCountdown(count);
            if (count <= 0) {
                clearInterval(countdownInterval);
                setPhase('running');
                startTimeRef.current = Date.now();
                runGame();
            }
        }, 700);
    }, []);

    const runGame = useCallback(() => {
        const tick = () => {
            const elapsed = Date.now() - startTimeRef.current;
            const mult = Math.max(1, Math.exp((elapsed / 1000) * 0.15) * 1);
            const rounded = Math.floor(mult * 100) / 100;

            if (rounded >= crashPointRef.current) {
                // Crashed!
                setCurrentMultiplier(crashPointRef.current);
                setCrashPoint(crashPointRef.current);
                setPhase('crashed');
                drawGraph(crashPointRef.current, true);

                // Auto restart after delay
                setTimeout(() => {
                    setPhase('waiting');
                    setHasBet(false);
                }, 2500);
                return;
            }

            setCurrentMultiplier(rounded);
            drawGraph(rounded, false);

            animFrameRef.current = requestAnimationFrame(tick);
        };

        animFrameRef.current = requestAnimationFrame(tick);
    }, [drawGraph]);

    const placeBet = useCallback(() => {
        if (phase !== 'waiting' || hasBet || betAmount > balance || betAmount <= 0) return;

        setBalance((prev) => prev - betAmount);
        setHasBet(true);
        setCashedOut(false);
        startGame();
    }, [phase, hasBet, betAmount, balance, startGame]);

    const cashOut = useCallback(() => {
        if (phase !== 'running' || !hasBet || cashedOut) return;

        const payout = Math.floor(betAmount * currentMultiplier * 100) / 100;
        setBalance((prev) => prev + payout);
        setCashedOut(true);
        setCashoutMultiplier(currentMultiplier);

        historyIdRef.current += 1;
        setHistory((prev) => [
            {
                id: historyIdRef.current,
                crashPoint: crashPointRef.current,
                cashoutAt: currentMultiplier,
                bet: betAmount,
                payout,
                won: true,
            },
            ...prev.slice(0, 19),
        ]);
    }, [phase, hasBet, cashedOut, betAmount, currentMultiplier]);

    // Auto-cashout
    useEffect(() => {
        if (phase === 'running' && hasBet && !cashedOut && autoCashout > 1 && currentMultiplier >= autoCashout) {
            cashOut();
        }
    }, [currentMultiplier, phase, hasBet, cashedOut, autoCashout, cashOut]);

    // Record loss on crash
    useEffect(() => {
        if (phase === 'crashed' && hasBet && !cashedOut && crashPoint) {
            historyIdRef.current += 1;
            setHistory((prev) => [
                {
                    id: historyIdRef.current,
                    crashPoint,
                    cashoutAt: null,
                    bet: betAmount,
                    payout: 0,
                    won: false,
                },
                ...prev.slice(0, 19),
            ]);
        }
    }, [phase, crashPoint]);

    useEffect(() => {
        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, []);

    return (
        <>
            <Head title="Crash" />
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
                                        id="crash-bet-amount"
                                        type="number"
                                        value={betAmount}
                                        onChange={(e) => setBetAmount(Math.max(0, Number(e.target.value)))}
                                        disabled={phase !== 'waiting'}
                                        className="w-full rounded-lg border border-white/10 bg-[#0f1923] py-3 pl-7 pr-3 text-white outline-none transition-colors focus:border-emerald-500/50 disabled:opacity-50"
                                    />
                                </div>
                                <button
                                    onClick={() => setBetAmount(Math.max(1, Math.floor(betAmount / 2)))}
                                    disabled={phase !== 'waiting'}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e] disabled:opacity-50"
                                >
                                    ½
                                </button>
                                <button
                                    onClick={() => setBetAmount(Math.min(balance, betAmount * 2))}
                                    disabled={phase !== 'waiting'}
                                    className="rounded-lg border border-white/10 bg-[#0f1923] px-3 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e] disabled:opacity-50"
                                >
                                    2×
                                </button>
                            </div>
                        </div>

                        {/* Auto Cashout */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Auto Cashout</label>
                            <div className="relative">
                                <input
                                    id="crash-auto-cashout"
                                    type="number"
                                    step="0.1"
                                    min="1.01"
                                    value={autoCashout}
                                    onChange={(e) => setAutoCashout(Math.max(1.01, Number(e.target.value)))}
                                    disabled={phase !== 'waiting'}
                                    className="w-full rounded-lg border border-white/10 bg-[#0f1923] py-3 pl-4 pr-8 text-white outline-none transition-colors focus:border-emerald-500/50 disabled:opacity-50"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">×</span>
                            </div>
                        </div>

                        {/* Bet/Cashout Button */}
                        {phase === 'waiting' && !hasBet ? (
                            <button
                                id="crash-bet-btn"
                                onClick={placeBet}
                                disabled={betAmount <= 0 || betAmount > balance}
                                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 py-4 text-lg font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:shadow-emerald-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Place Bet
                            </button>
                        ) : phase === 'running' && hasBet && !cashedOut ? (
                            <button
                                id="crash-cashout-btn"
                                onClick={cashOut}
                                className="w-full animate-pulse rounded-xl bg-gradient-to-r from-yellow-500 to-orange-500 py-4 text-lg font-bold text-white shadow-lg shadow-yellow-500/25 transition-all hover:shadow-yellow-500/40 active:scale-[0.98]"
                            >
                                Cash Out @ {currentMultiplier.toFixed(2)}×
                            </button>
                        ) : (
                            <button
                                disabled
                                className="w-full cursor-not-allowed rounded-xl bg-gray-700 py-4 text-lg font-bold text-gray-400"
                            >
                                {phase === 'crashed' ? 'Crashed!' : countdown > 0 ? `Starting in ${countdown}...` : 'Waiting...'}
                            </button>
                        )}

                        {/* Result Display */}
                        {cashedOut && cashoutMultiplier && (
                            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-center">
                                <p className="text-sm text-emerald-400">Cashed out at {cashoutMultiplier.toFixed(2)}×</p>
                                <p className="text-lg font-bold text-emerald-400">
                                    +${(betAmount * cashoutMultiplier - betAmount).toFixed(2)}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right: Game Area */}
                    <div className="order-1 flex flex-1 flex-col gap-6 lg:order-2">
                        {/* Crash Graph */}
                        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border border-white/5 bg-[#1a2c38]">
                            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

                            {/* Multiplier Display */}
                            <div className="relative z-10 text-center">
                                {phase === 'waiting' && countdown > 0 ? (
                                    <div className="text-6xl font-black text-white/50 lg:text-8xl">{countdown}</div>
                                ) : (
                                    <div
                                        className={`text-6xl font-black tabular-nums transition-colors lg:text-8xl ${
                                            phase === 'crashed'
                                                ? 'text-red-500'
                                                : cashedOut
                                                  ? 'text-yellow-400'
                                                  : 'text-emerald-400'
                                        }`}
                                    >
                                        {currentMultiplier.toFixed(2)}×
                                    </div>
                                )}
                                {phase === 'crashed' && (
                                    <p className="mt-2 text-xl font-bold text-red-400">CRASHED</p>
                                )}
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
                                            {game.crashPoint.toFixed(2)}×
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
