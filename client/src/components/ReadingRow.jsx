const inputClass = (hasError) =>
    `min-h-10 w-24 rounded-xl border bg-white/80 px-3 py-1.5 text-sm text-ink tabular-nums transition-colors focus:outline-none focus:ring-2 dark:bg-slate-950/80 dark:text-slate-100 ${
        hasError
            ? "border-rose-500 focus:ring-rose-500/25"
            : "border-black/10 focus:ring-ink/20 dark:border-white/10 dark:focus:ring-white/20"
    }`;

const ReadingRow = ({ room, values, errors, serverError, onChange, registerInput }) => {
    const electricNew = values?.electricNew ?? "";
    const waterNew = values?.waterNew ?? "";

    const electricUsed = electricNew !== "" ? Number(electricNew) - room.electricOld : null;
    const waterUsed = waterNew !== "" ? Number(waterNew) - room.waterOld : null;
    const hasRowError = Boolean(errors.electricNew || errors.waterNew || serverError);

    return (
        <tr
            className={`align-top transition-colors ${
                hasRowError
                    ? "bg-rose-200/50 dark:bg-rose-500/15"
                    : "hover:bg-black/5 dark:hover:bg-white/5"
            }`}
        >
            <td className="whitespace-nowrap px-3 py-3 font-semibold">{room.name}</td>

            <td className="whitespace-nowrap px-3 py-3 opacity-75 tabular-nums">{room.electricOld}</td>
            <td className="px-3 py-3">
                <input
                    ref={(el) => registerInput?.(`${room._id}:electricNew`, el)}
                    type="number"
                    min="0"
                    aria-label={`Điện mới phòng ${room.name}`}
                    value={electricNew}
                    onChange={(e) => onChange(room._id, "electricNew", e.target.value)}
                    className={inputClass(errors.electricNew)}
                />
                {errors.electricNew && (
                    <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">{errors.electricNew}</p>
                )}
            </td>
            <td className="whitespace-nowrap px-3 py-3 font-medium opacity-75 tabular-nums">
                {electricUsed !== null && electricUsed >= 0 ? electricUsed : "—"}
            </td>

            <td className="whitespace-nowrap px-3 py-3 opacity-75 tabular-nums">{room.waterOld}</td>
            <td className="px-3 py-3">
                <input
                    ref={(el) => registerInput?.(`${room._id}:waterNew`, el)}
                    type="number"
                    min="0"
                    aria-label={`Nước mới phòng ${room.name}`}
                    value={waterNew}
                    onChange={(e) => onChange(room._id, "waterNew", e.target.value)}
                    className={inputClass(errors.waterNew)}
                />
                {errors.waterNew && (
                    <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">{errors.waterNew}</p>
                )}
            </td>
            <td className="whitespace-nowrap px-3 py-3 font-medium opacity-75 tabular-nums">
                {waterUsed !== null && waterUsed >= 0 ? waterUsed : "—"}
            </td>

            <td className="px-3 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">{serverError}</td>
        </tr>
    );
};

export default ReadingRow;
