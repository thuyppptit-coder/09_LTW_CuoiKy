export const STATUS_LABELS = {
    draft: "Chờ phát hành",
    issued: "Chờ thu",
    paid: "Đã thu",
};

export const STATUS_COLORS = { draft: "blue", issued: "yellow", paid: "green" };

export const NEXT_STATUS = { draft: "issued", issued: "paid" };
export const NEXT_LABELS = { draft: "Phát hành", issued: "Đánh dấu đã thu" };

export const ACTION_PATH = { draft: "issue", issued: "pay" };

export const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;

export const getTodayIso = () => new Date().toLocaleDateString("en-CA");

// Cùng định nghĩa với server/src/utils/invoiceDue.js
const DAY_MS = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

// dueDate, nếu không có thì ngày phát hành + 7 ngày. Trả về "YYYY-MM-DD" hoặc ""
export const getEffectiveDueIso = (invoice) => {
    const due = invoice?.dueDate
        ? new Date(invoice.dueDate)
        : invoice?.issuedAt
          ? new Date(new Date(invoice.issuedAt).getTime() + 7 * DAY_MS)
          : null;
    return due ? due.toISOString().slice(0, 10) : "";
};

export const isInvoiceOverdue = (invoice) => {
    const due = getEffectiveDueIso(invoice);
    const todayVn = new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10);
    return invoice?.status === "issued" && due !== "" && due < todayVn;
};