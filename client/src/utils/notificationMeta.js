import { ReceiptText, Wrench, FileText, Megaphone } from "lucide-react";

export const CATEGORY_OPTIONS = [
    { key: "", label: "Tất cả" },
    { key: "invoice", label: "Hóa đơn" },
    { key: "repair", label: "Sửa chữa" },
    { key: "contract", label: "Hợp đồng" },
    { key: "system", label: "Hệ thống" },
];

export const CATEGORY_META = {
    invoice: {
        label: "Hóa đơn",
        Icon: ReceiptText,
        iconBox: "bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300",
    },
    repair: {
        label: "Sửa chữa",
        Icon: Wrench,
        iconBox: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
    },
    contract: {
        label: "Hợp đồng",
        Icon: FileText,
        iconBox: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    },
    system: {
        label: "Hệ thống",
        Icon: Megaphone,
        iconBox: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    },
};

export const SEVERITY_STYLES = {
    urgent: {
        row: "border-l-4 border-l-rose-500 bg-rose-50/70 dark:border-l-rose-400 dark:bg-rose-500/10",
        badge: "bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200",
        label: "Khẩn cấp",
    },
    important: {
        row: "border-l-4 border-l-amber-500 bg-amber-50/45 dark:border-l-amber-400 dark:bg-amber-500/10",
        badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200",
        label: "Quan trọng",
    },
    normal: {
        row: "border-l-4 border-l-transparent",
        badge: "",
        label: "",
    },
};

export const formatBadgeCount = (count) => {
    const n = Number(count || 0);
    if (n <= 0) return "";
    return n > 9 ? "9+" : String(n);
};

export const formatRelativeTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return "Vừa xong";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 30) return `${diffDay} ngày trước`;
    return date.toLocaleDateString("vi-VN");
};
