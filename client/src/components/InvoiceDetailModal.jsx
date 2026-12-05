import Modal from "./Modal";
import Button from "./Button";
import Badge from "./Badge";
import { formatDate } from "../utils/format";
import { formatMoney, isInvoiceOverdue, getEffectiveDueIso } from "../utils/invoiceStatus";

const InvoiceDetailModal = ({ invoice, onClose }) => {
    const overdue = isInvoiceOverdue(invoice);
    const handlePrint = () => {
        const oldTitle = document.title;
        document.title = `hoa-don-${invoice.month}-${invoice.roomId?.name ?? "phong"}`;
        window.addEventListener(
            "afterprint",
            () => {
                document.title = oldTitle;
            },
            { once: true }
        );
        window.print();
    };

    return (
        <Modal open={!!invoice} title={`Hóa đơn tháng ${invoice?.month ?? ""}`} onClose={onClose}>
            {invoice && (
                <>
                    <div className="print-area">
                        <h2 className="mb-4 hidden text-center text-xl font-bold print:block">
                            HÓA ĐƠN TIỀN PHÒNG THÁNG {invoice.month}
                        </h2>
                        <ul className="divide-y divide-black/10 text-sm dark:divide-white/10">
                            <li className="flex justify-between gap-4 py-2.5">
                                <span className="opacity-70">Phòng</span>
                                <span className="font-semibold">{invoice.roomId?.name ?? "—"}</span>
                            </li>
                            {invoice.tenantId?.name && (
                                <li className="flex justify-between gap-4 py-2.5">
                                    <span className="opacity-70">Người thuê</span>
                                    <span className="font-semibold">{invoice.tenantId.name}</span>
                                </li>
                            )}
                            <li className="flex justify-between gap-4 py-2.5">
                                <span className="opacity-70">Tiền phòng</span>
                                <span className="font-medium tabular-nums">{formatMoney(invoice.roomFee)}</span>
                            </li>
                            <li className="flex justify-between gap-4 py-2.5">
                                <span className="opacity-70 tabular-nums">
                                    Điện ({invoice.electricOld} → {invoice.electricNew}) × {formatMoney(invoice.electricPrice)}
                                </span>
                                <span className="shrink-0 font-medium tabular-nums">{formatMoney(invoice.electricFee)}</span>
                            </li>
                            <li className="flex justify-between gap-4 py-2.5">
                                <span className="opacity-70 tabular-nums">
                                    Nước ({invoice.waterOld} → {invoice.waterNew}) × {formatMoney(invoice.waterPrice)}
                                </span>
                                <span className="shrink-0 font-medium tabular-nums">{formatMoney(invoice.waterFee)}</span>
                            </li>
                            <li className="flex justify-between gap-4 py-2.5">
                                <span className="opacity-70">Phí dịch vụ</span>
                                <span className="font-medium tabular-nums">{formatMoney(invoice.serviceFee)}</span>
                            </li>
                            <li className="flex justify-between gap-4 border-t-2 border-dashed border-black/15 pt-3 text-base font-bold dark:border-white/15">
                                <span>Tổng cộng</span>
                                <span className="tabular-nums">{formatMoney(invoice.total)}</span>
                            </li>
                            {invoice.issuedAt && (
                                <li className="flex justify-between gap-4 py-2.5">
                                    <span className="opacity-70">Ngày phát hành</span>
                                    <span className="font-medium tabular-nums">
                                        {new Date(invoice.issuedAt).toLocaleDateString("vi-VN")}
                                    </span>
                                </li>
                            )}
                            {(invoice.dueDate || invoice.status === "issued") && (
                                <li className="flex items-center justify-between gap-4 py-2.5">
                                    <span className="opacity-70">Hạn thanh toán</span>
                                    <span className="flex items-center gap-2 font-medium tabular-nums">
                                        <span>{formatDate(getEffectiveDueIso(invoice)) || "Chưa cập nhật"}</span>
                                        {overdue && <Badge color="red">Quá hạn</Badge>}
                                    </span>
                                </li>
                            )}
                            {invoice.paidAt && (
                                <li className="border-t-0 pt-3">
                                    <span className="inline-flex rounded-full bg-pastel-green/25 px-3 py-1 text-xs font-medium text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-200">
                                        Đã thu lúc {new Date(invoice.paidAt).toLocaleString("vi-VN")}
                                    </span>
                                </li>
                            )}
                        </ul>
                    </div>

                    <div className="mt-5 flex justify-end print:hidden">
                        <Button type="button" onClick={handlePrint}>
                            In / Lưu PDF
                        </Button>
                    </div>
                </>
            )}
        </Modal>
    );
};

export default InvoiceDetailModal;
