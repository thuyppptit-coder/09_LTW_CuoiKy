import { useState } from "react";
import api from "../services/api";
import Button from "./Button";
import Modal from "./Modal";

const TenantEndContract = ({ contract, onDone }) => {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    if (!contract.tenantEndAllowed) return null;

    const handleEnd = async () => {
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
            <p className="mb-3 text-xs">Chủ trọ đã cho phép bạn kết thúc hợp đồng này.</p>
            <Button
                variant="danger"
                onClick={() => {
                    setError("");
                    setOpen(true);
                }}
            >
                Kết thúc hợp đồng
            </Button>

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