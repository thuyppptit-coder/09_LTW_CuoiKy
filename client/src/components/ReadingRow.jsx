import Badge from "./Badge";
import { STATUS_LABELS, STATUS_COLORS } from "../utils/invoiceStatus";

const inputClass = (hasError) =>
    `min-h-10 w-24 rounded-xl border bg-white/80 px-3 py-1.5 text-sm text-ink tabular-nums transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-950/80 dark:text-slate-100 ${
        hasError
            ? "border-rose-500 focus:ring-rose-500/25"
            : "border-black/10 focus:ring-ink/20 dark:border-white/10 dark:focus:ring-white/20"
    }`;

const ReadingRow = ({ room, values, errors, serverError, onChange, registerInput }) => {
    const existing = room.existingInvoice;
    const electricNew = existing ? String(existing.electricNew) : (values?.electricNew ?? "");
    const waterNew = existing ? String(existing.waterNew) : (values?.waterNew ?? "");

    const editableOld = room.oldEditable && !existing;
    const electricOld = editableOld ? (values?.electricOld ?? "") : room.electricOld;
    const waterOld = editableOld ? (values?.waterOld ?? "") : room.waterOld;

    const electricUsed =
        electricNew !== "" && electricOld !== "" ? Number(electricNew) - Number(electricOld) : null;
    const waterUsed =
        waterNew !== "" && waterOld !== "" ? Number(waterNew) - Number(waterOld) : null;
    const hasRowError =
        !existing &&
        Boolean(errors.electricOld || errors.waterOld || errors.electricNew || errors.waterNew || serverError);

    // Chỉ số cũ: cố định (lấy từ hóa đơn tháng trước) hoặc cho nhập nếu là hóa đơn đầu tiên của phòng
    const renderOld = (field, label, value, error) => {
        if (!editableOld) {
            return <td className="whitespace-nowrap px-3 py-3 opacity-75 tabular-nums">{value}</td>;
        }
        return (
            <td className="px-3 py-3">
                <input
                    ref={(el) => registerInput?.(`${room._id}:${field}`, el)}
                    type="number"
                    min="0"
                    aria-label={`${label} cũ phòng ${room.name}`}
                    value={value}
                    onChange={(e) => onChange(room._id, field, e.target.value)}
                    className={inputClass(error)}
                />
                {error && (
                    <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">{error}</p>
                )}
            </td>
        );
    };

    const renderStatus = () => {
        if (existing) {
            return (
                <Badge color={STATUS_COLORS[existing.status]}>
                    Đã có HĐ · {STATUS_LABELS[existing.status]}
                </Badge>
            );
        }
        if (serverError) {
            return <span className="text-xs font-medium text-rose-700 dark:text-rose-300">{serverError}</span>;
        }
        if (errors.electricOld || errors.waterOld || errors.electricNew || errors.waterNew) {
            return <Badge color="red">Chưa hợp lệ</Badge>;
        }
        if (electricNew !== "" && waterNew !== "") {
            return <Badge color="green">Sẵn sàng</Badge>;
        }
        return <span className="text-xs opacity-50">Chờ nhập</span>;
    };

    return (
        <tr
            className={`align-top transition-colors ${
                hasRowError
                    ? "bg-rose-200/50 dark:bg-rose-500/15"
                    : existing
                      ? "bg-black/[0.03] dark:bg-white/[0.03]"
                      : "hover:bg-black/5 dark:hover:bg-white/5"
            }`}
        >
            <td className="whitespace-nowrap px-3 py-3 font-semibold">{room.name}</td>

            {renderOld("electricOld", "Điện", electricOld, errors.electricOld)}
            <td className="px-3 py-3">
                <input
                    ref={(el) => registerInput?.(`${room._id}:electricNew`, el)}
                    type="number"
                    min="0"
                    disabled={Boolean(existing)}
                    aria-label={`Điện mới phòng ${room.name}`}
                    value={electricNew}
                    onChange={(e) => onChange(room._id, "electricNew", e.target.value)}
                    className={inputClass(!existing && errors.electricNew)}
                />
                {!existing && errors.electricNew && (
                    <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">{errors.electricNew}</p>
                )}
            </td>
            <td className="whitespace-nowrap px-3 py-3 font-medium opacity-75 tabular-nums">
                {electricUsed !== null && electricUsed >= 0 ? electricUsed : "—"}
            </td>

            {renderOld("waterOld", "Nước", waterOld, errors.waterOld)}
            <td className="px-3 py-3">
                <input
                    ref={(el) => registerInput?.(`${room._id}:waterNew`, el)}
                    type="number"
                    min="0"
                    disabled={Boolean(existing)}
                    aria-label={`Nước mới phòng ${room.name}`}
                    value={waterNew}
                    onChange={(e) => onChange(room._id, "waterNew", e.target.value)}
                    className={inputClass(!existing && errors.waterNew)}
                />
                {!existing && errors.waterNew && (
                    <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">{errors.waterNew}</p>
                )}
            </td>
            <td className="whitespace-nowrap px-3 py-3 font-medium opacity-75 tabular-nums">
                {waterUsed !== null && waterUsed >= 0 ? waterUsed : "—"}
            </td>

            <td className="whitespace-nowrap px-3 py-3">{renderStatus()}</td>
        </tr>
    );
};

export default ReadingRow;