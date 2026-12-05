import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import { RoomIcon, ContractIcon, WalletIcon, HomeIcon, InvoiceIcon } from "../../components/Icons";
import { formatMoney, formatDate } from "../../utils/format";
import { imageUrl } from "../../utils/imageUrl";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const NON_RENEWAL_STATUS_META = {
    pending: { label: "Chờ chủ trọ duyệt", color: "yellow" },
    approved: { label: "Đã duyệt không gia hạn", color: "green" },
    rejected: { label: "Bị từ chối", color: "red" },
    withdrawn: { label: "Đã rút lại", color: "gray" },
};

const getRemainingDays = (endDate) => {
    if (!endDate) return null;
    const end = new Date(endDate);
    const now = new Date();
    const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.floor((endUtc - todayUtc) / MS_PER_DAY);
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
        refetch: refetchUnpaid,
    } = useFetch("/invoices/mine?month=all&status=issued&limit=50");
    const [cancelling, setCancelling] = useState(null);
    const [nonRenewing, setNonRenewing] = useState(null);
    const [nonRenewReason, setNonRenewReason] = useState("");
    const [withdrawing, setWithdrawing] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");
    const [actionNotice, setActionNotice] = useState("");

    const handleCancelContract = async () => {
        if (!cancelling) return;
        setSubmitting(true);
        setActionError("");
        setActionNotice("");
        try {
            await api(`/contracts/${cancelling._id}/end`, { method: "PATCH" });
            setCancelling(null);
            refetch();
            refetchUnpaid();
        } catch (err) {
            setActionError(err.message);
            setCancelling(null);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateNonRenewal = async () => {
        if (!nonRenewing) return;
        setSubmitting(true);
        setActionError("");
        setActionNotice("");
        try {
            const res = await api("/non-renewal-requests", {
                method: "POST",
                body: {
                    contractId: nonRenewing._id,
                    reason: nonRenewReason.trim(),
                },
            });
            setNonRenewing(null);
            setNonRenewReason("");
            setActionNotice(
                res.warning || "Đã gửi yêu cầu không gia hạn tới chủ trọ. Hợp đồng vẫn hiệu lực đến ngày kết thúc."
            );
            refetch();
        } catch (err) {
            setActionError(err.message);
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
            setActionNotice("Đã rút lại yêu cầu không gia hạn.");
            refetch();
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
    const policy = data?.nonRenewalPolicy ?? { minNoticeDays: 30, autoApproveDays: 7 };

    if (contracts.length === 0) {
        return (
            <EmptyState
                icon={<ContractIcon className="h-6 w-6" />}
                title="Bạn chưa có hợp đồng thuê phòng nào."
                description="Vào mục Trang chủ để xem các phòng đang trống và liên hệ chủ trọ để được tạo hợp đồng."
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

    const totalRent = contracts.reduce((sum, c) => sum + Number(c.rent || 0), 0);
    const totalDeposit = contracts.reduce((sum, c) => sum + Number(c.deposit || 0), 0);
    const totalUnpaidInvoices = (unpaidData?.invoices ?? []).length;
    const roomNames = contracts.map((c) => c.roomId?.name).filter(Boolean).join(", ");

    return (
        <div className="space-y-6">
            {actionError && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {actionError}
                </p>
            )}
            {actionNotice && (
                <p className="rounded-2xl bg-amber-100/80 px-4 py-3 text-sm text-amber-950 dark:bg-amber-500/20 dark:text-amber-200">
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
                    to="/tenant/invoices"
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
                        {totalUnpaidInvoices > 0 ? "Xem chi tiết hóa đơn →" : "Đã thanh toán đầy đủ →"}
                    </p>
                </Link>
            </div>

            <div className="space-y-5">
                {contracts.map((contract, index) => {
                    const room = contract.roomId;
                    const roomIdStr = String(room?._id ?? room ?? "");
                    const unpaidListForContract = (unpaidData?.invoices ?? []).filter(
                        (inv) =>
                            String(inv.contractId) === String(contract._id) ||
                            (roomIdStr && String(inv.roomId?._id ?? inv.roomId ?? "") === roomIdStr)
                    );
                    const unpaidFromList = unpaidListForContract.length;
                    const unpaidCount = Math.max(Number(contract.unpaidInvoicesCount || 0), unpaidFromList);
                    const unpaidTotal = Math.max(
                        Number(contract.unpaidInvoicesTotal || 0),
                        unpaidListForContract.reduce((sum, inv) => sum + Number(inv.total || 0), 0)
                    );
                    const cancelBlocked = unpaidLoading || unpaidCount > 0;

                    const nonRenewalReq = contract.nonRenewalRequest || null;
                    const reqStatus = nonRenewalReq?.status || null;
                    const reqMeta = reqStatus ? NON_RENEWAL_STATUS_META[reqStatus] : null;
                    const remainingDays = getRemainingDays(contract.endDate);
                    const canRequestNonRenewal =
                        contract.status === "active" &&
                        reqStatus !== "pending" &&
                        reqStatus !== "approved";
                    const withinNoticeWindow =
                        remainingDays !== null && remainingDays >= policy.minNoticeDays;

                    return (
                        <div key={contract._id} className="space-y-3">
                            {contracts.length > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                    <h2 className="text-base font-bold tracking-tight">
                                        Hợp đồng #{index + 1} {room?.name ? `· Phòng ${room.name}` : ""}
                                    </h2>
                                    <Badge color="green">Đang hiệu lực</Badge>
                                </div>
                            )}

                            <div className="grid gap-6 md:grid-cols-2">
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
                                            <Row label="Ngày kết thúc">
                                                {contract.endDate ? formatDate(contract.endDate) : "Không thời hạn"}
                                            </Row>
                                            <Row label="Tiền thuê">{formatMoney(contract.rent)} / tháng</Row>
                                            <Row label="Tiền cọc">{formatMoney(contract.deposit)}</Row>
                                        </dl>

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

                                            {nonRenewalReq && (
                                                <div className="mt-2 space-y-1 text-xs text-ink/75 dark:text-slate-300">
                                                    <p>Ngày gửi: {formatDate(nonRenewalReq.requestedAt || nonRenewalReq.createdAt)}</p>
                                                    {nonRenewalReq.reason && <p>Lý do: {nonRenewalReq.reason}</p>}
                                                    {reqStatus === "approved" && (
                                                        <p className="font-medium text-brand dark:text-emerald-300">
                                                            {nonRenewalReq.autoApproved
                                                                ? "Hệ thống đã tự động duyệt do quá hạn phản hồi. "
                                                                : ""}
                                                            Hợp đồng vẫn hiệu lực đến hết ngày {formatDate(contract.endDate)}.
                                                        </p>
                                                    )}
                                                    {reqStatus === "rejected" && nonRenewalReq.decisionNote && (
                                                        <p className="text-rose-700 dark:text-rose-300">
                                                            Phản hồi chủ trọ: {nonRenewalReq.decisionNote}
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                {reqStatus === "pending" && (
                                                    <>
                                                        <p className="text-xs text-ink/65 dark:text-slate-400">
                                                            Tự động duyệt nếu chủ trọ không phản hồi trước hạn {policy.autoApproveDays} ngày.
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
                                                )}

                                                {canRequestNonRenewal && (
                                                    <>
                                                        <p className="text-xs text-ink/65 dark:text-slate-400">
                                                            {withinNoticeWindow
                                                                ? `Cần báo trước ít nhất ${policy.minNoticeDays} ngày (còn ${remainingDays} ngày).`
                                                                : `Đã quá thời hạn gửi (cần trước ngày hết hạn ít nhất ${policy.minNoticeDays} ngày).`}
                                                        </p>
                                                        <Button
                                                            variant="secondary"
                                                            disabled={!withinNoticeWindow}
                                                            title={
                                                                withinNoticeWindow
                                                                    ? "Gửi yêu cầu không gia hạn hợp đồng"
                                                                    : `Phải gửi trước ngày hết hạn ít nhất ${policy.minNoticeDays} ngày`
                                                            }
                                                            onClick={() => {
                                                                setActionError("");
                                                                setNonRenewReason("");
                                                                setNonRenewing({
                                                                    ...contract,
                                                                    _unpaidCount: unpaidCount,
                                                                    _unpaidTotal: unpaidTotal,
                                                                });
                                                            }}
                                                        >
                                                            {reqStatus === "rejected" ? "Gửi lại yêu cầu" : "Không gia hạn"}
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
                                        {unpaidCount > 0 ? (
                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                                                    Còn {unpaidCount} hóa đơn chưa thanh toán — không thể hủy hợp đồng cho đến khi thanh toán đầy đủ.
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        to="/tenant/invoices"
                                                        className="inline-flex min-h-9 items-center rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                                    >
                                                        Xem hóa đơn
                                                    </Link>
                                                    <Button
                                                        variant="danger"
                                                        disabled
                                                        title="Vui lòng thanh toán đầy đủ hóa đơn trước khi hủy hợp đồng"
                                                    >
                                                        Hủy hợp đồng
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex justify-end">
                                                <Button
                                                    variant="danger"
                                                    disabled={cancelBlocked}
                                                    onClick={() => {
                                                        if (cancelBlocked) return;
                                                        setActionError("");
                                                        setCancelling(contract);
                                                    }}
                                                >
                                                    {unpaidLoading ? "Đang kiểm tra hóa đơn..." : "Hủy hợp đồng"}
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </section>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Modal
                open={!!nonRenewing}
                title="Yêu cầu không gia hạn hợp đồng"
                onClose={() => !submitting && setNonRenewing(null)}
            >
                <div className="space-y-4">
                    <p className="text-sm leading-relaxed">
                        Bạn đang gửi yêu cầu không gia hạn cho{" "}
                        <strong>
                            {nonRenewing?.roomId?.name ? `Phòng ${nonRenewing.roomId.name}` : "hợp đồng này"}
                        </strong>{" "}
                        (hết hạn ngày <strong>{formatDate(nonRenewing?.endDate)}</strong>). Khi được duyệt, hợp đồng
                        vẫn có hiệu lực đến hết ngày kết thúc.
                    </p>

                    {nonRenewing?._unpaidCount > 0 && (
                        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200">
                            <strong>Cảnh báo hóa đơn chưa thanh toán:</strong> Bạn đang còn{" "}
                            <strong>{nonRenewing._unpaidCount} hóa đơn</strong> chưa thanh toán (tổng{" "}
                            <strong>{formatMoney(nonRenewing._unpaidTotal)}</strong>). Bạn vẫn có thể gửi yêu cầu, nhưng
                            thông tin nợ sẽ được gửi kèm cho chủ trọ và hợp đồng sẽ được đánh dấu{" "}
                            <strong>còn nợ</strong> nếu chưa thanh toán khi hết hạn.
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="non-renewal-reason"
                            className="mb-1.5 block text-xs font-semibold text-ink/80 dark:text-slate-300"
                        >
                            Lý do không gia hạn (tùy chọn)
                        </label>
                        <textarea
                            id="non-renewal-reason"
                            rows={3}
                            maxLength={500}
                            value={nonRenewReason}
                            onChange={(e) => setNonRenewReason(e.target.value)}
                            placeholder="Ví dụ: Chuyển công tác, về quê sau khi kết thúc kỳ học..."
                            className="w-full rounded-2xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand dark:border-white/15 dark:bg-slate-800 dark:text-white"
                        />
                    </div>

                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            disabled={submitting}
                            onClick={() => setNonRenewing(null)}
                        >
                            Đóng
                        </Button>
                        <Button disabled={submitting} onClick={handleCreateNonRenewal}>
                            {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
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
                    <strong>{withdrawing?.roomName ? `Phòng ${withdrawing.roomName}` : "này"}</strong>? Chủ trọ sẽ
                    nhận được thông báo về việc rút lại.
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

            <Modal
                open={!!cancelling}
                title="Xác nhận hủy hợp đồng"
                onClose={() => !submitting && setCancelling(null)}
            >
                <p className="mb-5 text-sm leading-relaxed">
                    Bạn có chắc muốn hủy hợp đồng{" "}
                    <strong>
                        {cancelling?.roomId?.name ? `Phòng ${cancelling.roomId.name}` : "thuê phòng này"}
                    </strong>
                    ? Sau khi hủy, phòng sẽ chuyển về trạng thái trống, các yêu cầu sửa chữa thuộc hợp đồng này sẽ bị xóa và thao tác không thể hoàn tác.
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" disabled={submitting} onClick={() => setCancelling(null)}>
                        Đóng
                    </Button>
                    <Button variant="danger" disabled={submitting} onClick={handleCancelContract}>
                        {submitting ? "Đang hủy..." : "Xác nhận hủy"}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default Overview;
