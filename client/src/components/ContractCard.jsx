import { useState } from "react";
import { useDispatch } from "react-redux";
import api from "../services/api";
import { fetchContracts } from "../features/contracts/contractSlice";
import Badge from "./Badge";
import Button from "./Button";
import { ContractIcon } from "./Icons";
import { formatDate, formatMoney, formatMonth } from "../utils/format";

const STATUS = {
    active: ["Đang hiệu lực", "green"],
    expired: ["Đã hết hạn", "yellow"],
    ended: ["Đã kết thúc", "gray"],
};

const getCurrentRent = (contract) => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    return contract.nextRent != null && contract.nextRentFrom && contract.nextRentFrom <= currentMonth
        ? contract.nextRent
        : contract.rent;
};

const isExpiringSoon = (date) => {
    if (!date) return false;
    const end = new Date(date);
    const today = new Date();
    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const daysLeft = Math.ceil((end.getTime() - todayUtc) / 86400000);
    return daysLeft >= 0 && daysLeft <= 30;
};

const ContractCard = ({ contract, onEnd, onEditRent }) => {
    const dispatch = useDispatch();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [statusLabel, statusColor] = STATUS[contract.status] || ["Không xác định", "gray"];
    const active = contract.status === "active";
    const currentRent = getCurrentRent(contract);

    const toggleTenantEnd = async () => {
        setSaving(true);
        setError("");
        try {
            await api(`/contracts/${contract._id}/allow-end`, {
                method: "PATCH",
                body: { allowed: !contract.tenantEndAllowed },
            });
            dispatch(fetchContracts());
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <li className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-cream-card p-5 dark:bg-slate-900">
            <div className="flex min-w-0 items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                    <ContractIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                    <p className="text-base font-bold tracking-tight">
                        Phòng {contract.roomId?.name} · {contract.tenantId?.name}
                    </p>
                    <p className="text-sm opacity-70 tabular-nums">
                        {formatDate(contract.startDate)} → {formatDate(contract.endDate)} · {formatMoney(currentRent)}/tháng
                    </p>
                    <p className="mt-1 text-sm opacity-75 tabular-nums">Tiền cọc: {formatMoney(contract.deposit)}</p>
                    {contract.nextRent != null && (
                        <p className="mt-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                            Giá hiện tại: {formatMoney(currentRent)} · Giá từ {formatMonth(contract.nextRentFrom)}: {formatMoney(contract.nextRent)}
                        </p>
                    )}
                    {active && isExpiringSoon(contract.endDate) && (
                        <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Hợp đồng sắp hết hạn trong 30 ngày
                        </p>
                    )}
                    {active && contract.tenantEndAllowed && (
                        <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            Người thuê đang được phép tự kết thúc
                        </p>
                    )}
                    {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Badge color={statusColor}>{statusLabel}</Badge>
                {active && onEditRent && (
                    <Button variant="secondary" onClick={() => onEditRent(contract)}>Sửa giá thuê</Button>
                )}
                {active && onEnd && (
                    <Button variant="secondary" disabled={saving} onClick={toggleTenantEnd}>
                        {contract.tenantEndAllowed ? "Thu hồi quyền kết thúc" : "Cho phép người thuê kết thúc"}
                    </Button>
                )}
                {active && onEnd && (
                    <Button variant="danger" onClick={() => onEnd(contract)}>Kết thúc hợp đồng</Button>
                )}
            </div>
        </li>
    );
};

export default ContractCard;