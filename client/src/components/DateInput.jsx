import { useRef, useState } from "react";
import { formatDate } from "../utils/format";

const toIso = (text) => {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
    if (!match) return null;
    const [, dayText, monthText, yearText] = match;
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
    return valid ? `${yearText}-${monthText}-${dayText}` : null;
};

const mask = (raw) => {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

export default function DateInput({ id, value, onChange, className = "", "aria-invalid": ariaInvalid }) {
    const [text, setText] = useState(formatDate(value));
    const nativeInputRef = useRef(null);

    const handleTextChange = (event) => {
        const next = mask(event.target.value);
        setText(next);
        const isoDate = toIso(next);
        onChange(isoDate || next);
    };

    const openCalendar = () => {
        const input = nativeInputRef.current;
        if (!input) return;
        if (typeof input.showPicker === "function") input.showPicker();
        else input.click();
    };

    return (
        <div className="relative flex gap-2">
            <input
                id={id}
                type="text"
                inputMode="numeric"
                placeholder="dd/mm/yyyy"
                maxLength={10}
                className={`min-w-0 flex-1 ${className}`}
                value={text}
                onChange={handleTextChange}
                aria-invalid={ariaInvalid}
            />
            <button
                type="button"
                onClick={openCalendar}
                aria-label="Mở lịch chọn ngày"
                className="min-h-10 shrink-0 rounded border border-gray-300 px-3 text-sm dark:border-gray-600 dark:bg-gray-800"
            >
                Lịch
            </button>
            <input
                ref={nativeInputRef}
                type="date"
                value={toIso(value) || ""}
                onChange={(event) => {
                    setText(formatDate(event.target.value));
                    onChange(event.target.value);
                }}
                aria-hidden="true"
                tabIndex={-1}
                className="pointer-events-none absolute bottom-0 right-0 h-px w-px opacity-0"
            />
        </div>
    );
}
