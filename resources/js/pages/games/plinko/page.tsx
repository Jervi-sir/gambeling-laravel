import { Head } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Risk = 'low' | 'medium' | 'high';
type BallState = {
    id: number;
    x: number;
    y: number;
    row: number;
    targetBucket: number;
    path: number[];
    done: boolean;
};

const ROWS = 16;
const BUCKETS = ROWS + 1;

const MULTIPLIERS: Record<Risk, number[]> = {
    low: [5.6, 2.1, 1.1, 1, 0.5, 1, 0.3, 0.5, 0.3, 0.5, 0.3, 1, 0.5, 1, 1.1, 2.1, 5.6],
    medium: [13, 3, 1.3, 0.7, 0.4, 0.7, 0.2, 0.2, 0.2, 0.2, 0.2, 0.7, 0.4, 0.7, 1.3, 3, 13],
    high: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110],
};

function generatePath(): number[] {
    const path: number[] = [];
    for (let i = 0; i < ROWS; i++) {
        path.push(Math.random() < 0.5 ? 0 : 1); // 0 = left, 1 = right
    }
    return path;
}

function pathToBucket(path: number[]): number {
    return path.reduce((a, b) => a + b, 0);
}

export default function PlinkoPage() {
    const [balance, setBalance] = useState(10000);
    const [betAmount, setBetAmount] = useState(100);
    const [risk, setRisk] = useState<Risk>('medium');
    const [balls, setBalls] = useState<BallState[]>([]);
    const [history, setHistory] = useState<{ id: number; bucket: number; multiplier: number; won: boolean; payout: number }[]>([]);
    const [lastResult, setLastResult] = useState<{ multiplier: number; payout: number } | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const ballIdRef = useRef(0);
    const animFrameRef = useRef<number>(0);
    const activeBallsRef = useRef<BallState[]>([]);

    const multipliers = MULTIPLIERS[risk];

    const getPegPositions = useCallback(
        (width: number, height: number) => {
            const pegs: { x: number; y: number; row: number }[] = [];
            const rowHeight = height / (ROWS + 2);

            for (let row = 0; row < ROWS; row++) {
                const pegsInRow = row + 3;
                const rowWidth = (pegsInRow - 1) * 28;
                const startX = (width - rowWidth) / 2;

                for (let col = 0; col < pegsInRow; col++) {
                    pegs.push({
                        x: startX + col * 28,
                        y: rowHeight * (row + 1),
                        row,
                    });
                }
            }
            return pegs;
        },
        [],
    );

    const drawBoard = useCallback(() => {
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

        // Draw pegs
        const pegs = getPegPositions(w, h);
        for (const peg of pegs) {
            ctx.beginPath();
            ctx.arc(peg.x, peg.y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fill();
        }

        // Draw bucket labels at bottom
        const bucketWidth = w / BUCKETS;
        for (let i = 0; i < BUCKETS; i++) {
            const mult = multipliers[i];
            const bx = bucketWidth * i + bucketWidth / 2;
            const by = h - 12;

            // Color based on multiplier
            let color = '#ef4444';
            if (mult >= 5) color = '#f59e0b';
            else if (mult >= 1) color = '#10b981';
            else if (mult >= 0.5) color = '#3b82f6';

            // Background bar
            const barHeight = Math.min(30, Math.max(12, mult * 3));
            ctx.fillStyle = color + '33';
            ctx.fillRect(bx - bucketWidth / 2 + 1, h - barHeight - 2, bucketWidth - 2, barHeight);

            ctx.font = `bold ${mult >= 10 ? 8 : 9}px system-ui`;
            ctx.fillStyle = color;
            ctx.textAlign = 'center';
            ctx.fillText(`${mult}×`, bx, by);
        }

        // Draw active balls
        for (const ball of activeBallsRef.current) {
            if (ball.done) continue;

            ctx.beginPath();
            ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(ball.x - 1, ball.y - 1, 0, ball.x, ball.y, 6);
            gradient.addColorStop(0, '#fbbf24');
            gradient.addColorStop(1, '#f59e0b');
            ctx.fillStyle = gradient;
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    }, [multipliers, getPegPositions]);

    const dropBall = useCallback(() => {
        if (betAmount <= 0 || betAmount > balance) return;

        setBalance((prev) => prev - betAmount);

        const path = generatePath();
        const bucket = pathToBucket(path);
        const mult = multipliers[bucket];
        const payout = Math.floor(betAmount * mult * 100) / 100;

        ballIdRef.current += 1;
        const ballId = ballIdRef.current;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        const rowHeight = h / (ROWS + 2);

        const newBall: BallState = {
            id: ballId,
            x: w / 2,
            y: 0,
            row: -1,
            targetBucket: bucket,
            path,
            done: false,
        };

        activeBallsRef.current = [...activeBallsRef.current, newBall];

        // Animate the ball through pegs
        let currentRow = -1;
        let currentX = w / 2;

        const animateBall = () => {
            currentRow++;

            if (currentRow >= ROWS) {
                // Ball reached bottom
                const ballIndex = activeBallsRef.current.findIndex((b) => b.id === ballId);
                if (ballIndex !== -1) {
                    activeBallsRef.current[ballIndex].done = true;
                    activeBallsRef.current[ballIndex].y = h - 35;
                }

                // Clean up done balls after a delay
                setTimeout(() => {
                    activeBallsRef.current = activeBallsRef.current.filter((b) => b.id !== ballId);
                }, 500);

                if (payout > 0) {
                    setBalance((prev) => prev + payout);
                }

                setLastResult({ multiplier: mult, payout });

                setHistory((prev) => [
                    {
                        id: ballId,
                        bucket,
                        multiplier: mult,
                        won: payout > betAmount,
                        payout,
                    },
                    ...prev.slice(0, 19),
                ]);

                return;
            }

            // Calculate next position
            const direction = path[currentRow]; // 0=left, 1=right
            currentX += direction === 1 ? 14 : -14;

            const ballIndex = activeBallsRef.current.findIndex((b) => b.id === ballId);
            if (ballIndex !== -1) {
                activeBallsRef.current[ballIndex].x = currentX;
                activeBallsRef.current[ballIndex].y = rowHeight * (currentRow + 1);
                activeBallsRef.current[ballIndex].row = currentRow;
            }

            setTimeout(animateBall, 60);
        };

        setTimeout(animateBall, 60);
    }, [betAmount, balance, multipliers]);

    // Animation loop
    useEffect(() => {
        let running = true;
        const animate = () => {
            if (!running) return;
            drawBoard();
            animFrameRef.current = requestAnimationFrame(animate);
        };
        animate();
        return () => {
            running = false;
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, [drawBoard]);

    return (
        <>
            <Head title="Plinko" />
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
                                        id="plinko-bet-amount"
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

                        {/* Risk Level */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Risk</label>
                            <div className="grid grid-cols-3 gap-2">
                                {(['low', 'medium', 'high'] as Risk[]).map((r) => (
                                    <button
                                        key={r}
                                        onClick={() => setRisk(r)}
                                        className={`rounded-lg py-2.5 text-sm font-bold capitalize transition-all ${
                                            risk === r
                                                ? r === 'low'
                                                    ? 'bg-emerald-500 text-white'
                                                    : r === 'medium'
                                                      ? 'bg-yellow-500 text-white'
                                                      : 'bg-red-500 text-white'
                                                : 'border border-white/10 bg-[#0f1923] text-gray-400 hover:bg-[#253d4e]'
                                        }`}
                                    >
                                        {r}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Last Result */}
                        {lastResult && (
                            <div
                                className={`rounded-lg border p-3 text-center ${
                                    lastResult.payout > betAmount
                                        ? 'border-emerald-500/30 bg-emerald-500/10'
                                        : 'border-red-500/30 bg-red-500/10'
                                }`}
                            >
                                <p className="text-lg font-bold text-white">{lastResult.multiplier}×</p>
                                <p className={`text-sm ${lastResult.payout > betAmount ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {lastResult.payout > betAmount
                                        ? `+$${(lastResult.payout - betAmount).toFixed(2)}`
                                        : `-$${(betAmount - lastResult.payout).toFixed(2)}`}
                                </p>
                            </div>
                        )}

                        {/* Drop Button */}
                        <button
                            id="plinko-drop-btn"
                            onClick={dropBall}
                            disabled={betAmount <= 0 || betAmount > balance}
                            className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-4 text-lg font-bold text-white shadow-lg shadow-amber-500/25 transition-all hover:shadow-amber-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Drop Ball
                        </button>
                    </div>

                    {/* Right: Plinko Board */}
                    <div className="order-1 flex flex-1 flex-col gap-6 lg:order-2">
                        <div className="flex flex-1 items-center justify-center rounded-xl border border-white/5 bg-[#1a2c38] p-4">
                            <canvas
                                ref={canvasRef}
                                className="h-full w-full"
                                style={{ minHeight: '500px' }}
                            />
                        </div>

                        {/* History */}
                        {history.length > 0 && (
                            <div className="rounded-xl border border-white/5 bg-[#1a2c38] p-4">
                                <h3 className="mb-3 text-sm font-medium text-gray-400">Recent Drops</h3>
                                <div className="flex flex-wrap gap-2">
                                    {history.map((drop) => (
                                        <div
                                            key={drop.id}
                                            className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                                                drop.won
                                                    ? 'bg-emerald-500/20 text-emerald-400'
                                                    : 'bg-red-500/20 text-red-400'
                                            }`}
                                        >
                                            {drop.multiplier}×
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
