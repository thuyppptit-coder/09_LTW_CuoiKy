import Button from "./Button";
import Badge from "./Badge";
import { InvoiceIcon } from "./Icons";
import { formatDate } from "../utils/format";
import {
    STATUS_LABELS,
    STATUS_COLORS,
    NEXT_STATUS,
    NEXT_LABELS,
    formatMoney,
    isInvoiceOverdue,
    getEffectiveDueIso,
} from "../utils/invoiceStatus";

const InvoiceCard = ({ invoice, onDetail, onAction, onDelete }) => {
    const overdue = isInvoiceOverdue(invoice);

    return (
        <li className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
            <div className="flex items-start gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                    <InvoiceIcon className="h-5 w-5" />
                </span>
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold tracking-tight">
                            Phòng {invoice.roomId?.name ?? "—"} · Tháng {invoice.month}
                        </h3>
                        <Badge color={STATUS_COLORS[invoice.status]}>{STATUS_LABELS[invoice.status]}</Badge>
                        {overdue && <Badge color="red">Quá hạn</Badge>}
                    </div>
                    <p className="mt-1 text-xs opacity-70 tabular-nums">
                        Điện {invoice.electricOld} → {invoice.electricNew} · Nước {invoice.waterOld} → {invoice.waterNew}
                        {getEffectiveDueIso(invoice) ? ` · Hạn trả: ${formatDate(getEffectiveDueIso(invoice))}` : ""}
                    </p>
                    <p className="mt-1.5 text-xl font-bold tracking-tight tabular-nums">
                        {formatMoney(invoice.total)}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" onClick={() => onDetail(invoice)}>Chi tiết</Button>
                {onDelete && invoice.status === "draft" && (
                    <Button variant="danger" onClick={() => onDelete(invoice)}>Xóa</Button>
                )}
                {onAction && NEXT_STATUS[invoice.status] && (
                    <Button onClick={() => onAction(invoice)}>{NEXT_LABELS[invoice.status]}</Button>
                )}
            </div>
        </li>
    );
};

export default InvoiceCard;