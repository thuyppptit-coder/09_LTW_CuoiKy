import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Button from "./Button";
import Modal from "./Modal";

const TenantEndContract = ({ contract, unpaidCount = 0, onDone }) => {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    if (!contract.tenantEndAllowed) return null;

    const effectiveUnpaid = Math.max(Number(unpaidCount || 0), Number(contract.unpaidInvoicesCount || 0));
    const hasUnpaid = effectiveUnpaid > 0;

    const handleEnd = async () => {
        if (hasUnpaid) return;
        setSaving(true);
        setError("");
        try {
            await api(`/contracts/${contract._id}/end`, { method: "PATCH", body: {} });
            setOpen(false);
            onDone();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mt-4 rounded-2xl border border-rose-300/70 bg-rose-50/70 p-4 dark:border-rose-400/30 dark:bg-rose-500/10">
            <p className="mb-3 text-xs">
                {hasUnpaid
                    ? `Bạn còn ${effectiveUnpaid} hóa đơn chưa thanh toán — không thể kết thúc hợp đồng cho đến khi thanh toán đầy đủ.`
                    : "Chủ trọ đã cho phép bạn kết thúc hợp đồng này."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
                {hasUnpaid && (
                    <Link
                        to="/tenant/invoices?status=issued"
                        className="inline-flex min-h-9 items-center rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                    >
                        Xem hóa đơn chưa thanh toán
                    </Link>
                )}
                <Button
                    variant="danger"
                    disabled={hasUnpaid}
                    title={hasUnpaid ? "Vui lòng thanh toán đầy đủ hóa đơn trước khi kết thúc hợp đồng" : undefined}
                    onClick={() => {
                        if (hasUnpaid) return;
                        setError("");
                        setOpen(true);
                    }}
                >
                    Kết thúc hợp đồng
                </Button>
            </div>

            <Modal open={open} title="Xác nhận kết thúc hợp đồng" onClose={() => !saving && setOpen(false)}>
                <p className="mb-4 text-sm leading-relaxed">
                    Hợp đồng phòng <strong>{contract.roomId?.name}</strong> sẽ kết thúc ngay. Thao tác này không thể hoàn tác.
                </p>
                {error && (
                    <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" disabled={saving} onClick={() => setOpen(false)}>
                        Đóng
                    </Button>
                    <Button variant="danger" disabled={saving} onClick={handleEnd}>
                        {saving ? "Đang xử lý..." : "Xác nhận"}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default TenantEndContract;