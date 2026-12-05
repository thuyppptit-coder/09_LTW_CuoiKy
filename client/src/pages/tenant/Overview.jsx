import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar } from "lucide-react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import { RoomIcon, ContractIcon, WalletIcon, HomeIcon, InvoiceIcon } from "../../components/Icons";
import { formatMoney, formatDate, formatMonth } from "../../utils/format";
import { getCurrentRent, hasUpcomingRent } from "../../utils/rent";
import { imageUrl } from "../../utils/imageUrl";
import TenantEndContract from "../../components/TenantEndContract";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const NON_RENEWAL_STATUS_META = {
    pending: { label: "Chờ chủ trọ xác nhận", color: "yellow" },
    acknowledged: { label: "Chủ trọ đã xác nhận", color: "green" },
    withdrawn: { label: "Đã rút lại", color: "gray" },
};

const REASON_PRESETS = [
    "Chuyển chỗ làm / chuyển công tác",
    "Tốt nghiệp / về quê",
    "Chuyển sang nơi ở khác phù hợp hơn",
    "Thay đổi nhu cầu cá nhân",
    "Khác",
];

const PROGRESS_STEPS = [
    "Gửi yêu cầu",
    "Chủ trọ xác nhận",
    "Hết hạn",
    "Trả phòng",
];

const getVnDayIndex = (date) =>
    Math.floor((new Date(date).getTime() + VN_OFFSET_MS) / MS_PER_DAY);

const getRemainingDays = (endDate) => {
    if (!endDate) return null;
    return getVnDayIndex(endDate) - getVnDayIndex(new Date());
};

const addDays = (date, deltaDays) =>
    new Date(new Date(date).getTime() + deltaDays * MS_PER_DAY);

const toDateInputValue = (date) => {
    if (!date) return "";
    const shifted = new Date(new Date(date).getTime() + VN_OFFSET_MS);
    const yyyy = shifted.getUTCFullYear();
    const mm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(shifted.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
};

const isoToVnDisplay = (isoStr) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr || "");
    if (!match) return "";
    return `${match[3]}/${match[2]}/${match[1]}`;
};

const parseVnDateString = (raw) => {
    const s = (raw || "").trim();
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s);
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = match[3].length === 2 ? 2000 + Number(match[3]) : Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
        return null;
    }
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const getActiveProgressStep = (contractStatus, reqStatus) => {
    if (contractStatus === "expired") return 3;
    if (reqStatus === "acknowledged") return 2;
    if (reqStatus === "pending") return 1;
    return 0;
};

const Row = ({ label, children }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/10 py-3 last:border-b-0 dark:border-white/10">
        <dt className="text-sm opacity-70">{label}</dt>
        <dd className="text-right text-sm font-semibold tabular-nums">{children}</dd>
    </div>
);

const Overview = () => {
    const { data, loading, error, refetch } = useFetch("/tenant/overview");
    const {
        data: unpaidData,
        loading: unpaidLoading,
    } = useFetch("/invoices/mine?month=all&status=issued&scope=active&limit=50");

    const [nonRenewing, setNonRenewing] = useState(null);
    const [reasonPreset, setReasonPreset] = useState("");
    const [customReason, setCustomReason] = useState("");
    const [expectedMoveOutDate, setExpectedMoveOutDate] = useState("");
    const [moveOutError, setMoveOutError] = useState("");
    const [modalError, setModalError] = useState("");
    const [withdrawing, setWithdrawing] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");
    const [actionNotice, setActionNotice] = useState("");
    const [noticeTone, setNoticeTone] = useState("success");
    const moveOutInputRef = useRef(null);

    const validateMoveOutDate = (rawText, endDate) => {
        const trimmed = (rawText || "").trim();
        if (!trimmed) return { error: "", iso: null };

        const iso = parseVnDateString(trimmed);
        if (!iso) {
            return {
                error: "Ngày dự kiến chuyển đi không hợp lệ. Vui lòng nhập đúng định dạng dd/mm/yyyy (ví dụ 25/12/2026).",
                iso: null,
            };
        }

        const todayStr = toDateInputValue(new Date());
        const maxStr = toDateInputValue(endDate);
        if (iso < todayStr) {
            return {
                error: `Ngày dự kiến chuyển đi không được trước hôm nay (${formatDate(new Date())}).`,
                iso: null,
            };
        }
        if (maxStr && iso > maxStr) {
            return {
                error: `Ngày dự kiến chuyển đi không được sau ngày kết thúc hợp đồng (${formatDate(endDate)}).`,
                iso: null,
            };
        }
        return { error: "", iso };
    };

    const handleCreateNonRenewal = async () => {
        if (!nonRenewing) return;
        const { error: dateErr, iso: moveOutIso } = validateMoveOutDate(
            expectedMoveOutDate,
            nonRenewing.endDate
        );
        if (dateErr) {
            setMoveOutError(dateErr);
            setModalError(dateErr);
            return;
        }
        const resolvedReason =
            reasonPreset === "Khác" ? customReason.trim() : reasonPreset.trim();
        setSubmitting(true);
        setActionError("");
        setModalError("");
        setMoveOutError("");
        setActionNotice("");
        try {
            const res = await api("/non-renewal-requests", {
                method: "POST",
                body: {
                    contractId: nonRenewing._id,
                    reason: resolvedReason,
                    expectedMoveOutDate: moveOutIso,
                },
            });
            setNonRenewing(null);
            setReasonPreset("");
            setCustomReason("");
            setExpectedMoveOutDate("");
            setNoticeTone(res.warning ? "warning" : "success");
            setActionNotice(
                res.warning ||
                    `Đã gửi yêu cầu không gia hạn tới chủ trọ thành công. Hợp đồng vẫn hiệu lực đến hết ngày ${formatDate(nonRenewing.endDate)}.`
            );
            refetch();
            window.dispatchEvent(new Event("tenant-notifications-refresh"));
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            setModalError(err.message || "Không thể gửi yêu cầu. Vui lòng thử lại.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleWithdrawNonRenewal = async () => {
        if (!withdrawing) return;
        setSubmitting(true);
        setActionError("");
        setActionNotice("");
        try {
            await api(`/non-renewal-requests/${withdrawing._id}/withdraw`, {
                method: "PATCH",
            });
            setWithdrawing(null);
            setNoticeTone("success");
            setActionNotice("Đã rút lại yêu cầu không gia hạn. Hợp đồng sẽ tự gia hạn khi đến hạn nếu bạn không gửi lại yêu cầu.");
            refetch();
            window.dispatchEvent(new Event("tenant-notifications-refresh"));
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            setActionError(err.message);
            setWithdrawing(null);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <Spinner />;
    if (error) {
        return (
            <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {error}
            </p>
        );
    }

    const contracts = data?.contracts ?? (data?.contract ? [data.contract] : []);
    const policy = data?.nonRenewalPolicy ?? {
        noticeDaysMin: 30,
        noticeDaysMax: 60,
        autoAckDays: 7,
        renewalPeriodMonths: 3,
    };

    if (contracts.length === 0) {
        return (
            <EmptyState
                icon={<ContractIcon className="h-6 w-6" />}
                title="Bạn chưa có hợp đồng thuê phòng nào."
                description="Vào mục Về trang chủ website để xem các phòng đang trống và liên hệ chủ trọ để được tạo hợp đồng."
                action={
                    <Link
                        to="/"
                        className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                    >
                        <HomeIcon className="h-4 w-4" />
                        <span>Xem phòng tại Trang chủ</span>
                    </Link>
                }
            />
        );
    }

    const totalRent = contracts.reduce((sum, c) => sum + Number(getCurrentRent(c) || 0), 0);
    const totalDeposit = contracts.reduce((sum, c) => sum + Number(c.deposit || 0), 0);
    const totalUnpaidInvoices = unpaidData?.summary?.unpaidCount ?? 0;
    const roomNames = contracts.map((c) => c.roomId?.name).filter(Boolean).join(", ");

    return (
        <div className="space-y-6">
            {actionError && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {actionError}
                </p>
            )}
            {actionNotice && (
                <p
                    className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                        noticeTone === "warning"
                            ? "bg-amber-100/80 text-amber-950 dark:bg-amber-500/20 dark:text-amber-200"
                            : "bg-emerald-100/85 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200"
                    }`}
                >
                    {actionNotice}
                </p>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 dark:text-slate-400">
                            {contracts.length > 1 ? "Tổng tiền thuê / tháng" : "Tiền thuê hàng tháng"}
                        </p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                            <WalletIcon className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand tabular-nums sm:text-3xl dark:text-emerald-400">
                        {formatMoney(totalRent)}
                    </p>
                    <p className="mt-1 text-xs text-ink/65 dark:text-slate-400">
                        {contracts.length} phòng đang thuê{roomNames ? ` (${roomNames})` : ""}
                    </p>
                </div>

                <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 dark:text-slate-400">
                            {contracts.length > 1 ? "Tổng tiền cọc" : "Tiền cọc"}
                        </p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            <ContractIcon className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold tracking-tight text-ink tabular-nums sm:text-3xl dark:text-white">
                        {formatMoney(totalDeposit)}
                    </p>
                    <p className="mt-1 text-xs text-ink/65 dark:text-slate-400">
                        {contracts.length} hợp đồng đang hiệu lực
                    </p>
                </div>

                <Link
                    to={totalUnpaidInvoices > 0 ? "/tenant/invoices?status=issued" : "/tenant/invoices"}
                    className="group rounded-3xl border border-black/10 bg-white p-5 shadow-xs transition-all hover:border-brand/35 hover:shadow-md dark:border-white/10 dark:bg-slate-900 dark:hover:border-emerald-400/35"
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 dark:text-slate-400">
                            Hóa đơn cần thanh toán
                        </p>
                        <span
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl ${
                                totalUnpaidInvoices > 0
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                    : "bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300"
                            }`}
                        >
                            <InvoiceIcon className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold tracking-tight text-ink tabular-nums sm:text-3xl dark:text-white">
                        {unpaidLoading ? "—" : `${totalUnpaidInvoices} hóa đơn`}
                    </p>
                    <p className="mt-1 text-xs font-medium text-brand group-hover:underline dark:text-emerald-400">
                        {totalUnpaidInvoices > 0 ? "Xem hóa đơn chưa thanh toán →" : "Đã thanh toán đầy đủ →"}
                    </p>
                </Link>
            </div>

            <div className="space-y-5">
                {contracts.map((contract, index) => {
                    const room = contract.roomId;
                    const unpaidListForContract = (unpaidData?.invoices ?? []).filter(
                        (inv) => String(inv.contractId?._id ?? inv.contractId ?? "") === String(contract._id)
                    );
                    const unpaidCount = Math.max(
                        Number(contract.unpaidInvoicesCount || 0),
                        unpaidListForContract.length
                    );
                    const unpaidTotal = Math.max(
                        Number(contract.unpaidInvoicesTotal || 0),
                        unpaidListForContract.reduce((sum, inv) => sum + Number(inv.total || 0), 0)
                    );

                    const depositAmount = Number(contract.deposit || 0);
                    const netDeposit = depositAmount - unpaidTotal;

                    const nonRenewalReq = contract.nonRenewalRequest || null;
                    const reqStatus = nonRenewalReq?.status || null;
                    const reqMeta = reqStatus ? NON_RENEWAL_STATUS_META[reqStatus] : null;
                    const hasActiveRequest = reqStatus === "pending" || reqStatus === "acknowledged";

                    const remainingDays = getRemainingDays(contract.endDate);
                    const windowStart = contract.endDate ? addDays(contract.endDate, -policy.noticeDaysMax) : null;
                    const windowEnd = contract.endDate ? addDays(contract.endDate, -policy.noticeDaysMin) : null;
                    const autoAckDate = contract.endDate ? addDays(contract.endDate, -policy.autoAckDays) : null;

                    const withinNoticeWindow =
                        remainingDays !== null &&
                        remainingDays >= policy.noticeDaysMin &&
                        remainingDays <= policy.noticeDaysMax;

                    const canWithdraw =
                        hasActiveRequest &&
                        contract.status === "active" &&
                        remainingDays !== null &&
                        remainingDays >= 0;

                    const activeStep = getActiveProgressStep(contract.status, reqStatus);

                    return (
                        <div key={contract._id} className="space-y-4">
                            {contracts.length > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                    <h2 className="text-base font-bold tracking-tight">
                                        Hợp đồng #{index + 1} {room?.name ? `· Phòng ${room.name}` : ""}
                                    </h2>
                                    <Badge color="green">Đang hiệu lực</Badge>
                                </div>
                            )}

                            <div className="grid gap-6 md:grid-cols-2 md:items-start">
                                <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900">
                                    <div className="mb-4 flex items-center gap-3">
                                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                                            <RoomIcon className="h-5 w-5" />
                                        </span>
                                        <h3 className="text-lg font-bold tracking-tight">Phòng đang thuê</h3>
                                    </div>
                                    {room?.images?.[0] && (
                                        <img
                                            src={imageUrl(room.images[0], 600)}
                                            alt={`Phòng ${room.name}`}
                                            loading="lazy"
                                            decoding="async"
                                            className="mb-4 h-40 w-full rounded-2xl object-cover"
                                        />
                                    )}
                                    {room ? (
                                        <dl>
                                            <Row label="Phòng">{room.name}</Row>
                                            <Row label="Dãy trọ">{room.buildingId?.name || "—"}</Row>
                                            <Row label="Địa chỉ">{room.buildingId?.address || "—"}</Row>
                                            <Row label="Diện tích">{room.area} m²</Row>
                                        </dl>
                                    ) : (
                                        <p className="text-sm opacity-70">Không tìm thấy thông tin phòng.</p>
                                    )}

                                    <div className="mt-5 rounded-2xl border border-black/10 bg-cream/70 p-4 dark:border-white/10 dark:bg-slate-800/60">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/70 dark:text-slate-300">
                                            Ước tính hoàn cọc khi trả phòng
                                        </p>
                                        <div className="mt-2.5 space-y-1.5 text-xs">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-ink/70 dark:text-slate-400">Tiền cọc hợp đồng</span>
                                                <span className="font-semibold tabular-nums">{formatMoney(depositAmount)}</span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-ink/70 dark:text-slate-400">
                                                    Hóa đơn chưa thanh toán ({unpaidCount})
                                                </span>
                                                <span className="font-semibold text-amber-800 tabular-nums dark:text-amber-300">
                                                    - {formatMoney(unpaidTotal)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2 border-t border-black/10 pt-2 text-sm font-bold dark:border-white/10">
                                                {netDeposit >= 0 ? (
                                                    <>
                                                        <span className="text-brand dark:text-emerald-300">Dự kiến hoàn cọc</span>
                                                        <span className="text-brand tabular-nums dark:text-emerald-300">
                                                            {formatMoney(netDeposit)}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="text-rose-700 dark:text-rose-300">Số tiền còn phải đóng</span>
                                                        <span className="text-rose-700 tabular-nums dark:text-rose-300">
                                                            {formatMoney(Math.abs(netDeposit))}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                <section className="flex flex-col justify-between rounded-3xl border border-black/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900">
                                    <div>
                                        <div className="mb-4 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                                                    <ContractIcon className="h-5 w-5" />
                                                </span>
                                                <h3 className="text-lg font-bold tracking-tight">Hợp đồng</h3>
                                            </div>
                                            {contracts.length === 1 && <Badge color="green">Đang hiệu lực</Badge>}
                                        </div>

                                        <dl>
                                            <Row label="Ngày bắt đầu">{formatDate(contract.startDate)}</Row>
                                            <div className="border-b border-black/10 py-3 dark:border-white/10">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <dt className="text-sm opacity-70">Ngày kết thúc</dt>
                                                    <dd className="flex flex-wrap items-center justify-end gap-2 text-right text-sm font-semibold tabular-nums">
                                                        <span>
                                                            {contract.endDate ? formatDate(contract.endDate) : "Không thời hạn"}
                                                        </span>
                                                        {remainingDays !== null && (
                                                            <Badge color={remainingDays <= policy.noticeDaysMax ? "yellow" : "blue"}>
                                                                {remainingDays >= 0 ? `Còn ${remainingDays} ngày` : "Đã quá hạn"}
                                                            </Badge>
                                                        )}
                                                    </dd>
                                                </div>
                                                {!hasActiveRequest && contract.endDate && (
                                                    <p className="mt-1 text-right text-[11px] text-ink/60 dark:text-slate-400">
                                                        Hợp đồng sẽ tự gia hạn thêm {policy.renewalPeriodMonths} tháng nếu bạn không gửi yêu cầu
                                                    </p>
                                                )}
                                            </div>
                                            <Row label="Tiền thuê">{formatMoney(getCurrentRent(contract))} / tháng</Row>
                                            {hasUpcomingRent(contract) && (
                                                <Row label={`Giá từ ${formatMonth(contract.nextRentFrom)}`}>
                                                    {formatMoney(contract.nextRent)} / tháng
                                                </Row>
                                            )}
                                            <Row label="Tiền cọc">{formatMoney(depositAmount)}</Row>
                                            {Number(contract.renewalCount || 0) > 0 && (
                                                <Row label="Số lần tự gia hạn">{contract.renewalCount} lần</Row>
                                            )}
                                        </dl>
                                            <TenantEndContract
                                                contract={contract}
                                                unpaidCount={unpaidCount}
                                                onDone={refetch}
                                            />
                                        {unpaidCount > 0 && (
                                            <div className="mt-4 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                                                <p>
                                                    Bạn còn <strong>{unpaidCount} hóa đơn chưa thanh toán</strong> (tổng{" "}
                                                    <strong>{formatMoney(unpaidTotal)}</strong>). Bạn vẫn có thể gửi yêu cầu
                                                    nhưng cần thanh toán trước ngày hết hạn.
                                                </p>
                                                <Link
                                                    to="/tenant/invoices?status=issued"
                                                    className="mt-1.5 inline-flex font-semibold text-brand underline underline-offset-2 hover:opacity-80 dark:text-emerald-300"
                                                >
                                                    Xem hóa đơn chưa thanh toán →
                                                </Link>
                                            </div>
                                        )}

                                        <div className="mt-4 rounded-2xl border border-black/10 bg-cream/60 p-4 dark:border-white/10 dark:bg-slate-800/60">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="text-xs font-semibold uppercase tracking-wide text-ink/70 dark:text-slate-300">
                                                    Yêu cầu không gia hạn
                                                </span>
                                                {reqMeta ? (
                                                    <Badge color={reqMeta.color}>{reqMeta.label}</Badge>
                                                ) : (
                                                    <span className="text-xs text-ink/60 dark:text-slate-400">
                                                        Chưa gửi yêu cầu
                                                    </span>
                                                )}
                                            </div>

                                            {/* Thanh tiến trình 4 bước */}
                                            <ol className="mt-3 grid grid-cols-4 gap-1.5">
                                                {PROGRESS_STEPS.map((stepLabel, stepIdx) => {
                                                    const isCurrent = stepIdx === activeStep;
                                                    const isCompleted = stepIdx < activeStep;
                                                    return (
                                                        <li
                                                            key={stepLabel}
                                                            className={`rounded-xl border px-2 py-1.5 text-center text-[11px] leading-tight transition-colors ${
                                                                isCurrent
                                                                    ? "border-brand bg-brand font-semibold text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-500 dark:text-ink"
                                                                    : isCompleted
                                                                      ? "border-brand/30 bg-brand-soft font-medium text-brand dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-300"
                                                                      : "border-black/10 bg-white/70 text-ink/55 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-400"
                                                            }`}
                                                        >
                                                            <span className="block text-[10px] opacity-80">Bước {stepIdx + 1}</span>
                                                            <span>{stepLabel}</span>
                                                        </li>
                                                    );
                                                })}
                                            </ol>

                                            {nonRenewalReq && (
                                                <div className="mt-3 space-y-1 text-xs text-ink/80 dark:text-slate-300">
                                                    <p>Ngày gửi: {formatDate(nonRenewalReq.requestedAt || nonRenewalReq.createdAt)}</p>
                                                    {nonRenewalReq.reason && <p>Lý do: {nonRenewalReq.reason}</p>}
                                                    {nonRenewalReq.expectedMoveOutDate && (
                                                        <p>Ngày dự kiến chuyển đi: {formatDate(nonRenewalReq.expectedMoveOutDate)}</p>
                                                    )}
                                                    {reqStatus === "pending" && autoAckDate && (
                                                        <p className="font-medium text-amber-800 dark:text-amber-300">
                                                            Tự động xác nhận vào {formatDate(autoAckDate)} nếu chủ trọ chưa phản hồi.
                                                        </p>
                                                    )}
                                                    {reqStatus === "acknowledged" && (
                                                        <p className="font-medium text-brand dark:text-emerald-300">
                                                            {nonRenewalReq.autoAcknowledged
                                                                ? `Hệ thống đã tự động xác nhận ngày ${formatDate(nonRenewalReq.acknowledgedAt)}. `
                                                                : `Chủ trọ đã xác nhận ngày ${formatDate(nonRenewalReq.acknowledgedAt)}. `}
                                                            Hợp đồng vẫn hiệu lực đến hết ngày {formatDate(contract.endDate)}.
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 dark:border-white/10">
                                                {canWithdraw ? (
                                                    <>
                                                        <p className="text-xs text-ink/65 dark:text-slate-400">
                                                            Bạn có thể rút lại yêu cầu trước ngày hết hạn ({formatDate(contract.endDate)}).
                                                        </p>
                                                        <Button
                                                            variant="secondary"
                                                            onClick={() => {
                                                                setActionError("");
                                                                setWithdrawing({
                                                                    ...nonRenewalReq,
                                                                    roomName: room?.name,
                                                                });
                                                            }}
                                                        >
                                                            Rút lại yêu cầu
                                                        </Button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <p className="text-xs text-ink/65 dark:text-slate-400">
                                                            {windowStart && windowEnd
                                                                ? withinNoticeWindow
                                                                    ? `Đang trong thời gian gửi (${formatDate(windowStart)} đến ${formatDate(windowEnd)}).`
                                                                    : `Bạn có thể gửi từ ${formatDate(windowStart)} đến ${formatDate(windowEnd)}.`
                                                                : "Hợp đồng không có ngày kết thúc."}
                                                        </p>
                                                        <Button
                                                            disabled={!withinNoticeWindow}
                                                            title={
                                                                withinNoticeWindow
                                                                    ? "Gửi yêu cầu không gia hạn hợp đồng"
                                                                    : windowStart && windowEnd
                                                                      ? `Bạn có thể gửi từ ${formatDate(windowStart)} đến ${formatDate(windowEnd)}`
                                                                      : "Không đủ điều kiện gửi"
                                                            }
                                                            onClick={() => {
                                                                setActionError("");
                                                                setModalError("");
                                                                setMoveOutError("");
                                                                setReasonPreset("");
                                                                setCustomReason("");
                                                                setExpectedMoveOutDate("");
                                                                setNonRenewing({
                                                                    ...contract,
                                                                    _unpaidCount: unpaidCount,
                                                                    _unpaidTotal: unpaidTotal,
                                                                    _autoAckDate: autoAckDate,
                                                                });
                                                            }}
                                                        >
                                                            Yêu cầu không gia hạn
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Modal
                open={!!nonRenewing}
                title="Xác nhận yêu cầu không gia hạn"
                onClose={() => !submitting && setNonRenewing(null)}
            >
                <div className="space-y-4">
                    <div className="rounded-2xl border border-brand/20 bg-brand-soft/60 p-3.5 text-sm leading-relaxed text-ink dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-slate-200">
                        <p>
                            Hợp đồng{" "}
                            <strong>
                                {nonRenewing?.roomId?.name ? `Phòng ${nonRenewing.roomId.name}` : "của bạn"}
                            </strong>{" "}
                            sẽ <strong>kết thúc vào hết ngày {formatDate(nonRenewing?.endDate)}</strong> và phòng sẽ
                            được trả sau ngày hết hạn.
                        </p>
                        {nonRenewing?._autoAckDate && (
                            <p className="mt-1 text-xs opacity-80">
                                Chủ trọ sẽ nhận thông báo xác nhận (tự động xác nhận vào{" "}
                                <strong>{formatDate(nonRenewing._autoAckDate)}</strong> nếu chủ trọ chưa phản hồi).
                            </p>
                        )}
                    </div>

                    {nonRenewing?._unpaidCount > 0 && (
                        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200">
                            Bạn còn <strong>{nonRenewing._unpaidCount} hóa đơn chưa thanh toán</strong> (tổng{" "}
                            <strong>{formatMoney(nonRenewing._unpaidTotal)}</strong>). Bạn vẫn có thể gửi yêu cầu nhưng
                            cần thanh toán trước ngày hết hạn.{" "}
                            <Link
                                to="/tenant/invoices?status=issued"
                                onClick={() => setNonRenewing(null)}
                                className="font-semibold text-brand underline dark:text-emerald-300"
                            >
                                Xem hóa đơn →
                            </Link>
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="non-renewal-reason-preset"
                            className="mb-1.5 block text-xs font-semibold text-ink/80 dark:text-slate-300"
                        >
                            Lý do không gia hạn (tùy chọn)
                        </label>
                        <select
                            id="non-renewal-reason-preset"
                            value={reasonPreset}
                            onChange={(e) => setReasonPreset(e.target.value)}
                            className="min-h-10 w-full rounded-2xl border border-black/15 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand dark:border-white/15 dark:bg-slate-800 dark:text-white"
                        >
                            <option value="">-- Chọn lý do (không bắt buộc) --</option>
                            {REASON_PRESETS.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                        {reasonPreset === "Khác" && (
                            <textarea
                                rows={2}
                                maxLength={500}
                                value={customReason}
                                onChange={(e) => setCustomReason(e.target.value)}
                                placeholder="Nhập lý do của bạn..."
                                className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand dark:border-white/15 dark:bg-slate-800 dark:text-white"
                            />
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="expected-move-out-date"
                            className="mb-1.5 block text-xs font-semibold text-ink/80 dark:text-slate-300"
                        >
                            Ngày dự kiến chuyển đi — dd/mm/yyyy (tùy chọn)
                        </label>
                        <div className="relative flex items-center">
                            <input
                                id="expected-move-out-date"
                                type="text"
                                inputMode="numeric"
                                placeholder="dd/mm/yyyy"
                                maxLength={10}
                                value={expectedMoveOutDate}
                                onChange={(e) => {
                                    const nextVal = e.target.value;
                                    setExpectedMoveOutDate(nextVal);
                                    if (!nextVal.trim()) {
                                        setMoveOutError("");
                                        setModalError("");
                                    } else {
                                        const { error: err } = validateMoveOutDate(nextVal, nonRenewing?.endDate);
                                        setMoveOutError(err);
                                        if (!err) setModalError("");
                                    }
                                }}
                                className={`min-h-10 w-full rounded-2xl border bg-white py-2 pl-3.5 pr-11 text-sm tabular-nums outline-none dark:bg-slate-800 dark:text-white ${
                                    moveOutError
                                        ? "border-rose-500 focus:border-rose-600 dark:border-rose-400"
                                        : "border-black/15 focus:border-brand dark:border-white/15"
                                }`}
                            />
                            <input
                                ref={moveOutInputRef}
                                type="date"
                                tabIndex={-1}
                                aria-hidden="true"
                                min={toDateInputValue(new Date())}
                                max={toDateInputValue(nonRenewing?.endDate)}
                                value={parseVnDateString(expectedMoveOutDate) || ""}
                                onChange={(e) => {
                                    const vnText = isoToVnDisplay(e.target.value);
                                    setExpectedMoveOutDate(vnText);
                                    const { error: err } = validateMoveOutDate(vnText, nonRenewing?.endDate);
                                    setMoveOutError(err);
                                    if (!err) setModalError("");
                                }}
                                className="pointer-events-none absolute right-2 h-0 w-0 opacity-0"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (moveOutInputRef.current?.showPicker) {
                                        moveOutInputRef.current.showPicker();
                                    } else {
                                        moveOutInputRef.current?.focus();
                                    }
                                }}
                                aria-label="Chọn ngày từ lịch"
                                title="Chọn nhanh từ lịch"
                                className="absolute right-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-ink/60 transition-colors hover:bg-cream-card hover:text-ink dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                <Calendar className="h-4 w-4" />
                            </button>
                        </div>
                        {moveOutError ? (
                            <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                                {moveOutError}
                            </p>
                        ) : (
                            <p className="mt-1 text-[11px] text-ink/55 dark:text-slate-400">
                                Nhập dd/mm/yyyy hoặc bấm lịch, từ hôm nay đến hết {formatDate(nonRenewing?.endDate)} (có thể bỏ trống).
                            </p>
                        )}
                    </div>

                    {modalError && (
                        <p className="rounded-2xl bg-rose-200/75 px-3.5 py-2.5 text-xs font-medium text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                            {modalError}
                        </p>
                    )}

                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            disabled={submitting}
                            onClick={() => setNonRenewing(null)}
                        >
                            Đóng
                        </Button>
                        <Button disabled={submitting} onClick={handleCreateNonRenewal}>
                            {submitting ? "Đang gửi..." : "Xác nhận gửi yêu cầu"}
                        </Button>
                    </div>
                </div>
            </Modal>

            <Modal
                open={!!withdrawing}
                title="Rút lại yêu cầu không gia hạn"
                onClose={() => !submitting && setWithdrawing(null)}
            >
                <p className="mb-5 text-sm leading-relaxed">
                    Bạn có chắc muốn rút lại yêu cầu không gia hạn{" "}
                    <strong>{withdrawing?.roomName ? `Phòng ${withdrawing.roomName}` : "này"}</strong>? Sau khi rút
                    lại, hợp đồng sẽ tiếp tục tự gia hạn khi đến hạn nếu bạn không gửi lại yêu cầu mới.
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" disabled={submitting} onClick={() => setWithdrawing(null)}>
                        Đóng
                    </Button>
                    <Button disabled={submitting} onClick={handleWithdrawNonRenewal}>
                        {submitting ? "Đang xử lý..." : "Xác nhận rút lại"}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default Overview;
