import { useEffect, useRef, useState } from "react";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import { formatMonth } from "../utils/format";

const MIN_YEAR = 2020;
const MONTHS = Array.from({ length: 12 }, (_, idx) => idx + 1);

const getTodayParts = () => {
    const now = new Date();
    return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    };
};

const toMonthValue = (year, month) => `${year}-${String(month).padStart(2, "0")}`;

const parseMonthValue = (value, fallback) => {
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
    if (!match) return fallback;
    return { year: Number(match[1]), month: Number(match[2]) };
};

const MonthPicker = ({ id = "month-picker", value, onChange }) => {
    const today = getTodayParts();
    const maxYear = Math.max(today.year, MIN_YEAR);
    const parsed = parseMonthValue(value, today);

    const [open, setOpen] = useState(false);
    const [yearInput, setYearInput] = useState(String(parsed.year));
    const [yearError, setYearError] = useState("");
    const containerRef = useRef(null);

    const numericYear = /^\d{4}$/.test(yearInput) ? Number(yearInput) : NaN;
    const isValidYear = Number.isInteger(numericYear) && numericYear >= MIN_YEAR && numericYear <= maxYear;

    useEffect(() => {
        if (!open) return undefined;
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const handleToggle = () => {
        if (!open) {
            setYearInput(String(parsed.year));
            setYearError("");
        }
        setOpen((prev) => !prev);
    };

    const updateYearValue = (nextYear) => {
        const clamped = Math.min(Math.max(nextYear, MIN_YEAR), maxYear);
        setYearInput(String(clamped));
        setYearError("");
    };

    const handleYearInputChange = (e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
        setYearInput(digits);
        if (digits.length < 4) {
            setYearError(`Nhập đủ 4 chữ số (${MIN_YEAR} – ${maxYear})`);
            return;
        }
        const y = Number(digits);
        if (y < MIN_YEAR || y > maxYear) {
            setYearError(`Chỉ chọn năm từ ${MIN_YEAR} đến ${maxYear}`);
            return;
        }
        setYearError("");
    };

    const isMonthDisabled = (m) => {
        if (!isValidYear) return true;
        if (numericYear === today.year && m > today.month) return true;
        return false;
    };

    const handleSelectMonth = (m) => {
        if (isMonthDisabled(m)) return;
        onChange(toMonthValue(numericYear, m));
        setOpen(false);
    };

    const handleSelectCurrentMonth = () => {
        onChange(toMonthValue(today.year, today.month));
        setYearInput(String(today.year));
        setYearError("");
        setOpen(false);
    };

    return (
        <div ref={containerRef} className="relative">
            <button
                id={id}
                type="button"
                onClick={handleToggle}
                aria-expanded={open}
                aria-haspopup="dialog"
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white/70 px-3.5 py-2 text-sm font-medium text-ink tabular-nums transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:hover:bg-slate-900 dark:focus:ring-white/20"
            >
                <CalendarIcon className="h-4 w-4 shrink-0 opacity-70" />
                <span>{formatMonth(value)}</span>
            </button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Chọn tháng và năm"
                    className="absolute left-0 z-40 mt-2 w-72 rounded-2xl border border-black/10 bg-white p-3.5 shadow-xl dark:border-white/10 dark:bg-slate-900"
                >
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => updateYearValue((isValidYear ? numericYear : parsed.year) - 1)}
                            disabled={isValidYear && numericYear <= MIN_YEAR}
                            aria-label="Năm trước"
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 text-ink transition-colors hover:bg-cream-card disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                            <ChevronLeftIcon className="h-4 w-4" />
                        </button>

                        <div className="flex flex-1 items-center justify-center gap-1.5">
                            <label htmlFor={`${id}-year`} className="text-xs font-medium opacity-70">
                                Năm
                            </label>
                            <input
                                id={`${id}-year`}
                                type="text"
                                inputMode="numeric"
                                maxLength={4}
                                value={yearInput}
                                onChange={handleYearInputChange}
                                placeholder={`${MIN_YEAR}–${maxYear}`}
                                aria-label="Nhập năm"
                                className={`h-9 w-20 rounded-xl border bg-cream/60 px-2.5 text-center text-sm font-bold text-ink tabular-nums focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 ${
                                    yearError
                                        ? "border-rose-500 focus:ring-rose-500/20"
                                        : "border-black/10 focus:ring-ink/20 dark:border-white/10 dark:focus:ring-white/20"
                                }`}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={() => updateYearValue((isValidYear ? numericYear : parsed.year) + 1)}
                            disabled={isValidYear && numericYear >= maxYear}
                            aria-label="Năm sau"
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 text-ink transition-colors hover:bg-cream-card disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                            <ChevronRightIcon className="h-4 w-4" />
                        </button>
                    </div>

                    {yearError && (
                        <p className="mb-2.5 text-center text-xs text-rose-600 dark:text-rose-400">
                            {yearError}
                        </p>
                    )}

                    <div className="grid grid-cols-3 gap-1.5">
                        {MONTHS.map((m) => {
                            const disabled = isMonthDisabled(m);
                            const selected = isValidYear && numericYear === parsed.year && m === parsed.month;
                            return (
                                <button
                                    key={m}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => handleSelectMonth(m)}
                                    className={`min-h-9 cursor-pointer rounded-xl px-2 py-1.5 text-xs font-medium tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                                        selected
                                            ? "bg-ink font-semibold text-white dark:bg-cream dark:text-ink"
                                            : "bg-cream/70 text-ink hover:bg-pastel-blue/50 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-700"
                                    }`}
                                >
                                    Tháng {m}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/10 pt-2.5 dark:border-white/10">
                        <button
                            type="button"
                            onClick={handleSelectCurrentMonth}
                            className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-ink/80 transition-colors hover:bg-cream-card hover:text-ink dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Tháng hiện tại
                        </button>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium opacity-70 transition-colors hover:bg-cream-card hover:opacity-100 dark:hover:bg-slate-800"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MonthPicker;
