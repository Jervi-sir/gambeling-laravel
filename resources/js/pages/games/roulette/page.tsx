import { Head } from '@inertiajs/react';
import { useCallback, useRef, useState } from 'react';

type BetType =
    | 'red'
    | 'black'
    | 'green'
    | 'odd'
    | 'even'
    | '1-18'
    | '19-36'
    | '1st12'
    | '2nd12'
    | '3rd12'
    | 'number';

type Bet = {
    type: BetType;
    value?: number;
    amount: number;
};

type SpinResult = {
    id: number;
    number: number;
    color: 'red' | 'black' | 'green';
    totalBet: number;
    totalPayout: number;
    won: boolean;
};

const WHEEL_NUMBERS = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20,
    14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const BLACK_NUMBERS = new Set([2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35]);

function getColor(num: number): 'red' | 'black' | 'green' {
    if (num === 0) return 'green';
    if (RED_NUMBERS.has(num)) return 'red';
    return 'black';
}

function getColorHex(color: 'red' | 'black' | 'green'): string {
    if (color === 'red') return '#ef4444';
    if (color === 'green') return '#10b981';
    return '#1e293b';
}

function checkWin(bet: Bet, number: number): number {
    const color = getColor(number);
    switch (bet.type) {
        case 'red':
            return color === 'red' ? bet.amount * 2 : 0;
        case 'black':
            return color === 'black' ? bet.amount * 2 : 0;
        case 'green':
            return number === 0 ? bet.amount * 36 : 0;
        case 'odd':
            return number > 0 && number % 2 === 1 ? bet.amount * 2 : 0;
        case 'even':
            return number > 0 && number % 2 === 0 ? bet.amount * 2 : 0;
        case '1-18':
            return number >= 1 && number <= 18 ? bet.amount * 2 : 0;
        case '19-36':
            return number >= 19 && number <= 36 ? bet.amount * 2 : 0;
        case '1st12':
            return number >= 1 && number <= 12 ? bet.amount * 3 : 0;
        case '2nd12':
            return number >= 13 && number <= 24 ? bet.amount * 3 : 0;
        case '3rd12':
            return number >= 25 && number <= 36 ? bet.amount * 3 : 0;
        case 'number':
            return number === bet.value ? bet.amount * 36 : 0;
        default:
            return 0;
    }
}

export default function RoulettePage() {
    const [balance, setBalance] = useState(10000);
    const [chipValue, setChipValue] = useState(10);
    const [bets, setBets] = useState<Bet[]>([]);
    const [spinning, setSpinning] = useState(false);
    const [result, setResult] = useState<number | null>(null);
    const [lastPayout, setLastPayout] = useState<number | null>(null);
    const [history, setHistory] = useState<SpinResult[]>([]);
    const [wheelRotation, setWheelRotation] = useState(0);
    const historyIdRef = useRef(0);
    const animRef = useRef<number>(0);

    const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);

    const addBet = useCallback(
        (type: BetType, value?: number) => {
            if (spinning || chipValue > balance - totalBet) return;

            setBets((prev) => {
                const existing = prev.find(
                    (b) => b.type === type && b.value === value,
                );
                if (existing) {
                    return prev.map((b) =>
                        b.type === type && b.value === value
                            ? { ...b, amount: b.amount + chipValue }
                            : b,
                    );
                }
                return [...prev, { type, value, amount: chipValue }];
            });
        },
        [spinning, chipValue, balance, totalBet],
    );

    const clearBets = useCallback(() => {
        if (spinning) return;
        setBets([]);
    }, [spinning]);

    const spin = useCallback(() => {
        if (spinning || bets.length === 0) return;

        setSpinning(true);
        setResult(null);
        setLastPayout(null);
        setBalance((prev) => prev - totalBet);

        const winningNumber = WHEEL_NUMBERS[Math.floor(Math.random() * WHEEL_NUMBERS.length)];
        const winningIndex = WHEEL_NUMBERS.indexOf(winningNumber);
        const segmentAngle = 360 / WHEEL_NUMBERS.length;
        const targetAngle = 360 * 5 + (360 - winningIndex * segmentAngle);

        const startTime = Date.now();
        const startRotation = wheelRotation;
        const duration = 4000;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const currentRotation = startRotation + targetAngle * eased;

            setWheelRotation(currentRotation);

            if (progress < 1) {
                animRef.current = requestAnimationFrame(animate);
            } else {
                // Calculate payouts
                let totalPayout = 0;
                for (const bet of bets) {
                    totalPayout += checkWin(bet, winningNumber);
                }

                if (totalPayout > 0) {
                    setBalance((prev) => prev + totalPayout);
                }

                setResult(winningNumber);
                setLastPayout(totalPayout);

                historyIdRef.current += 1;
                setHistory((prev) => [
                    {
                        id: historyIdRef.current,
                        number: winningNumber,
                        color: getColor(winningNumber),
                        totalBet,
                        totalPayout,
                        won: totalPayout > 0,
                    },
                    ...prev.slice(0, 19),
                ]);

                setSpinning(false);
                setBets([]);
            }
        };

        animRef.current = requestAnimationFrame(animate);
    }, [spinning, bets, totalBet, wheelRotation]);

    const getBetAmount = (type: BetType, value?: number): number => {
        return bets.filter((b) => b.type === type && b.value === value).reduce((sum, b) => sum + b.amount, 0);
    };

    const chipValues = [1, 5, 10, 25, 100, 500];

    return (
        <>
            <Head title="Roulette" />
            <div className="flex min-h-screen flex-col bg-[#0f1923] text-white">
                <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 lg:flex-row lg:p-8">
                    {/* Left: Controls */}
                    <div className="order-2 w-full space-y-5 rounded-xl border border-white/5 bg-[#1a2c38] p-6 lg:order-1 lg:w-72">
                        {/* Balance */}
                        <div className="rounded-lg bg-[#0f1923] p-4 text-center">
                            <p className="mb-1 text-xs uppercase tracking-wider text-gray-400">Balance</p>
                            <p className="text-2xl font-bold text-emerald-400">
                                ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </p>
                        </div>

                        {/* Chip Selection */}
                        <div>
                            <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">Chip Value</label>
                            <div className="grid grid-cols-3 gap-2">
                                {chipValues.map((val) => (
                                    <button
                                        key={val}
                                        onClick={() => setChipValue(val)}
                                        className={`rounded-full py-2 text-sm font-bold transition-all ${
                                            chipValue === val
                                                ? 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/30'
                                                : 'border border-white/10 bg-[#0f1923] text-gray-400 hover:bg-[#253d4e]'
                                        }`}
                                    >
                                        ${val}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Total Bet */}
                        <div className="rounded-lg bg-[#0f1923] p-3 text-center">
                            <p className="text-xs text-gray-500">Total Bet</p>
                            <p className="text-xl font-bold text-white">${totalBet}</p>
                        </div>

                        {/* Buttons */}
                        <div className="flex gap-2">
                            <button
                                onClick={clearBets}
                                disabled={spinning || bets.length === 0}
                                className="flex-1 rounded-lg border border-white/10 bg-[#0f1923] py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-[#253d4e] disabled:opacity-50"
                            >
                                Clear
                            </button>
                            <button
                                id="roulette-spin-btn"
                                onClick={spin}
                                disabled={spinning || bets.length === 0}
                                className="flex-1 rounded-lg bg-gradient-to-r from-emerald-500 to-green-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:shadow-emerald-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {spinning ? 'Spinning...' : 'Spin!'}
                            </button>
                        </div>

                        {/* Result */}
                        {result !== null && !spinning && (
                            <div
                                className={`rounded-lg border p-4 text-center ${
                                    lastPayout !== null && lastPayout > 0
                                        ? 'border-emerald-500/30 bg-emerald-500/10'
                                        : 'border-red-500/30 bg-red-500/10'
                                }`}
                            >
                                <div
                                    className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full text-xl font-black"
                                    style={{ backgroundColor: getColorHex(getColor(result)) }}
                                >
                                    {result}
                                </div>
                                <p className={`text-lg font-bold ${lastPayout && lastPayout > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {lastPayout && lastPayout > 0
                                        ? `+$${(lastPayout - totalBet).toFixed(2)}`
                                        : `-$${totalBet.toFixed(2)}`}
                                </p>
                            </div>
                        )}

                        {/* History */}
                        {history.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs uppercase tracking-wider text-gray-400">History</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {history.map((spin) => (
                                        <div
                                            key={spin.id}
                                            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                                            style={{ backgroundColor: getColorHex(spin.color) }}
                                        >
                                            {spin.number}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right: Game Area */}
                    <div className="order-1 flex flex-1 flex-col gap-6 lg:order-2">
                        {/* Wheel */}
                        <div className="flex items-center justify-center rounded-xl border border-white/5 bg-[#1a2c38] p-8">
                            <div className="relative">
                                {/* Pointer */}
                                <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-2">
                                    <div className="h-0 w-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-yellow-400" />
                                </div>

                                {/* Wheel */}
                                <div
                                    className="relative h-56 w-56 rounded-full border-4 border-yellow-600/30 shadow-[0_0_40px_rgba(234,179,8,0.15)] transition-none lg:h-72 lg:w-72"
                                    style={{ transform: `rotate(${wheelRotation}deg)` }}
                                >
                                    {WHEEL_NUMBERS.map((num, index) => {
                                        const angle = (index / WHEEL_NUMBERS.length) * 360;
                                        const color = getColor(num);
                                        return (
                                            <div
                                                key={num}
                                                className="absolute left-1/2 top-0 h-1/2 origin-bottom -translate-x-1/2"
                                                style={{ transform: `rotate(${angle}deg)` }}
                                            >
                                                <div
                                                    className="flex h-8 w-6 items-center justify-center text-[9px] font-bold text-white lg:text-[10px]"
                                                    style={{
                                                        transform: `rotate(${-angle}deg)`,
                                                    }}
                                                >
                                                    <span
                                                        className="rounded px-1 py-0.5"
                                                        style={{ backgroundColor: getColorHex(color) }}
                                                    >
                                                        {num}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {/* Center circle */}
                                    <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-yellow-600/30 bg-[#1a2c38] lg:h-20 lg:w-20" />
                                </div>
                            </div>
                        </div>

                        {/* Betting Table */}
                        <div className="rounded-xl border border-white/5 bg-[#1a2c38] p-4 lg:p-6">
                            {/* Number Grid */}
                            <div className="mb-4 grid grid-cols-12 gap-1">
                                {/* Zero */}
                                <button
                                    id="roulette-bet-0"
                                    onClick={() => addBet('green')}
                                    disabled={spinning}
                                    className="col-span-12 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-all hover:bg-emerald-500 active:scale-95 disabled:opacity-50"
                                >
                                    0 {getBetAmount('green') > 0 && `($${getBetAmount('green')})`}
                                </button>

                                {/* Numbers 1-36 */}
                                {Array.from({ length: 36 }, (_, i) => i + 1).map((num) => {
                                    const color = getColor(num);
                                    const betOnThis = getBetAmount('number', num);
                                    return (
                                        <button
                                            key={num}
                                            id={`roulette-bet-${num}`}
                                            onClick={() => addBet('number', num)}
                                            disabled={spinning}
                                            className={`relative rounded-md py-2 text-xs font-bold text-white transition-all hover:brightness-125 active:scale-90 disabled:opacity-50 lg:text-sm ${
                                                color === 'red' ? 'bg-red-600' : 'bg-gray-700'
                                            }`}
                                        >
                                            {num}
                                            {betOnThis > 0 && (
                                                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-yellow-400 text-[7px] font-bold text-black">
                                                    $
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Dozen Bets */}
                            <div className="mb-2 grid grid-cols-3 gap-1">
                                {[
                                    { type: '1st12' as BetType, label: '1st 12' },
                                    { type: '2nd12' as BetType, label: '2nd 12' },
                                    { type: '3rd12' as BetType, label: '3rd 12' },
                                ].map(({ type, label }) => (
                                    <button
                                        key={type}
                                        onClick={() => addBet(type)}
                                        disabled={spinning}
                                        className={`rounded-lg border py-2 text-sm font-bold transition-all hover:bg-[#253d4e] active:scale-95 disabled:opacity-50 ${
                                            getBetAmount(type) > 0
                                                ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400'
                                                : 'border-white/10 bg-[#0f1923] text-gray-300'
                                        }`}
                                    >
                                        {label} {getBetAmount(type) > 0 && `($${getBetAmount(type)})`}
                                    </button>
                                ))}
                            </div>

                            {/* Outside Bets */}
                            <div className="grid grid-cols-6 gap-1">
                                {[
                                    { type: '1-18' as BetType, label: '1-18' },
                                    { type: 'even' as BetType, label: 'Even' },
                                    { type: 'red' as BetType, label: '🔴 Red' },
                                    { type: 'black' as BetType, label: '⚫ Black' },
                                    { type: 'odd' as BetType, label: 'Odd' },
                                    { type: '19-36' as BetType, label: '19-36' },
                                ].map(({ type, label }) => (
                                    <button
                                        key={type}
                                        onClick={() => addBet(type)}
                                        disabled={spinning}
                                        className={`rounded-lg border py-2.5 text-xs font-bold transition-all hover:bg-[#253d4e] active:scale-95 disabled:opacity-50 lg:text-sm ${
                                            getBetAmount(type) > 0
                                                ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400'
                                                : 'border-white/10 bg-[#0f1923] text-gray-300'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
