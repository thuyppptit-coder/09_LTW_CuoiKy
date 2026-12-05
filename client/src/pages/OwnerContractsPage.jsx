import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import api from "../services/api";
import { fetchRooms } from "../features/rooms/roomSlice";
import {
  createContract,
  endContract,
  fetchContracts,
  updateContractRent,
} from "../features/contracts/contractSlice";
import { useDebounce } from "../hooks/useDebounce";
import ContractCard from "../components/ContractCard";
import ContractFilters from "../components/ContractFilters";
import Button from "../components/Button";
import DateInput from "../components/DateInput";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import { ContractIcon } from "../components/Icons";
import { formatMoney } from "../utils/format";
import { contractDatesOverlap, validateContractDates } from "../utils/contractValidation";

const fieldClass =
  "min-h-10 w-full rounded-lg border border-black/10 bg-white/80 px-3.5 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";
const errorFieldClass = "border-rose-500 focus:ring-rose-500/20 dark:border-rose-400";
const emptyForm = { roomId: "", tenantId: "", startDate: "", endDate: "" };

const getRoomId = (room) => String(room?._id ?? room ?? "");

const isExpiringWithin30Days = (contract) => {
  if (contract.status !== "active" || !contract.endDate) return false;
  const end = new Date(contract.endDate);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysLeft = Math.ceil((end.getTime() - todayUtc) / 86400000);
  return daysLeft >= 0 && daysLeft <= 30;
};

export default function OwnerContractsPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { items: rooms, loading: roomsLoading } = useSelector((state) => state.rooms);
  const { items: contracts, loading, error } = useSelector((state) => state.contracts);
  const [tenants, setTenants] = useState([]);
  const [tenantLoaded, setTenantLoaded] = useState(false);
  const [tenantError, setTenantError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(
    Boolean(location.state?.contact || location.state?.roomId)
  );
  const [formDraft, setFormDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [dismissedHint, setDismissedHint] = useState(false);
  const [creating, setCreating] = useState(false);
  const [dateInputVersion, setDateInputVersion] = useState(0);
  const [todayIso] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [endingContract, setEndingContract] = useState(null);
  const [settlement, setSettlement] = useState(null);
  const [settlementLoading, setSettlementLoading] = useState(false);
  const [settlementError, setSettlementError] = useState("");
  const [depositDeduction, setDepositDeduction] = useState("0");
  const [depositNote, setDepositNote] = useState("");
  const [confirmOutstanding, setConfirmOutstanding] = useState(false);

  const [editingRentContract, setEditingRentContract] = useState(null);
  const [newRent, setNewRent] = useState("");
  const [confirmPriceDeviation, setConfirmPriceDeviation] = useState(false);
  const [rentError, setRentError] = useState("");
  const [rentSaving, setRentSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchRooms({ status: "available", limit: 100 }));
    dispatch(fetchContracts());

    const controller = new AbortController();
    api("/users?role=tenant", { signal: controller.signal })
      .then((response) => setTenants(response.data || []))
      .catch((err) => {
        if (err.name !== "AbortError") setTenantError(err.message || "Không thể tải danh sách người thuê");
      })
      .finally(() => {
        if (!controller.signal.aborted) setTenantLoaded(true);
      });
    return () => controller.abort();
  }, [dispatch]);

  const contractStats = useMemo(() => {
    const activeCount = contracts.filter((c) => c.status === "active").length;
    const expiringCount = contracts.filter(isExpiringWithin30Days).length;
    const closedCount = contracts.filter((c) => c.status !== "active").length;
    return { activeCount, expiringCount, closedCount };
  }, [contracts]);

  const visibleContracts = useMemo(() => {
    const normalizedSearch = debouncedSearch.trim().toLocaleLowerCase("vi-VN");
    return contracts.filter((contract) => {
      if (statusFilter && contract.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return [contract.roomId?.name, contract.tenantId?.name]
        .some((value) => value?.toLocaleLowerCase("vi-VN").includes(normalizedSearch));
    });
  }, [contracts, statusFilter, debouncedSearch]);

  const prefill = useMemo(() => {
    const contact = location.state?.contact;
    const stateRoomId = location.state?.roomId;
    if ((!contact?._id && !stateRoomId) || !tenantLoaded || roomsLoading) {
      return { roomId: "", tenantId: "", hint: "" };
    }
    if (stateRoomId) {
      const targetRoom = rooms.find((item) => item._id === stateRoomId);
      return {
        roomId: targetRoom?._id || "",
        tenantId: "",
        hint: targetRoom ? "" : "Phòng được chọn hiện không còn trống; hãy chọn phòng khác.",
      };
    }

    const tenant = tenants.find((item) =>
      (contact.email && item.email?.toLowerCase() === contact.email.toLowerCase()) ||
      item.phone === contact.phone
    );
    const contactRoomId = getRoomId(contact.roomId);
    const room = rooms.find((item) => item._id === contactRoomId);
    const hints = [];
    if (!tenant) {
      hints.push(`Khách "${contact.fullName}" chưa có tài khoản người thuê khớp SĐT/email — hãy chọn tài khoản bên dưới hoặc nhắc khách đăng ký trước.`);
    }
    if (contactRoomId && !room) {
      hints.push("Phòng khách hỏi hiện không còn trống; hãy chọn phòng trống khác.");
    }
    return {
      roomId: room?._id || "",
      tenantId: tenant?._id || "",
      hint: hints.join(" "),
    };
  }, [location.state, tenantLoaded, tenants, rooms, roomsLoading]);

  const form = useMemo(
    () => formDraft ?? { ...emptyForm, roomId: prefill.roomId, tenantId: prefill.tenantId },
    [formDraft, prefill.roomId, prefill.tenantId]
  );
  const contactHint = dismissedHint ? "" : prefill.hint;

  const selectedRoom = useMemo(
    () => rooms.find((item) => item._id === form.roomId) || null,
    [rooms, form.roomId]
  );

  const updateField = (name, value) => {
    setFormDraft((previous) => ({ ...(previous ?? form), [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setSubmitError("");
  };

  const handleRoomChange = (roomId) => {
    setFormDraft((previous) => ({ ...(previous ?? form), roomId }));
    setErrors((previous) => ({ ...previous, roomId: undefined }));
    setSubmitError("");
  };

  const validate = () => {
    const next = validateContractDates(form.startDate, form.endDate);
    if (!form.roomId) next.roomId = next.roomId || "Vui lòng chọn phòng";
    if (!form.tenantId) next.tenantId = next.tenantId || "Vui lòng chọn người thuê";

    if (form.roomId && form.startDate && form.endDate) {
      const overlap = contracts.find((contract) =>
        contract.status === "active" &&
        getRoomId(contract.roomId) === form.roomId &&
        contract.startDate &&
        contract.endDate &&
        contractDatesOverlap(form.startDate, form.endDate, contract.startDate.slice(0, 10), contract.endDate.slice(0, 10))
      );
      if (overlap) next.roomId = `Khoảng ngày bị chồng với hợp đồng phòng ${overlap.roomId?.name || ""}`;
    }

    setErrors(next);
    return Object.values(next).every((value) => !value);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (creating || !validate()) return;

    setCreating(true);
    setSubmitError("");
    const result = await dispatch(createContract(form));
    setCreating(false);

    if (createContract.fulfilled.match(result)) {
      dispatch(fetchRooms({ status: "available", limit: 100 }));
      dispatch(fetchContracts());
      setFormDraft(emptyForm);
      setDateInputVersion((version) => version + 1);
      setErrors({});
      setDismissedHint(true);
      setShowCreateForm(false);
    } else {
      setSubmitError(result.payload || "Không thể tạo hợp đồng");
    }
  };

  const openEndContract = async (contract) => {
    setEndingContract(contract);
    setSettlement(null);
    setSettlementError("");
    setSettlementLoading(true);
    setDepositDeduction("0");
    setDepositNote("");
    setConfirmOutstanding(false);
    try {
      const response = await api(`/contracts/${contract._id}/settlement`);
      setSettlement(response.data);
    } catch (err) {
      setSettlementError(err.message);
    } finally {
      setSettlementLoading(false);
    }
  };

  const handleEndContract = async (event) => {
    event.preventDefault();
    if (!endingContract || !settlement) return;
    const deduction = Number(depositDeduction);
    if (!Number.isFinite(deduction) || deduction < 0 || deduction > settlement.deposit) {
      setSettlementError("Khoản khấu trừ phải từ 0 đến bằng tiền cọc");
      return;
    }
    if (settlement.invoices.length > 0 && !confirmOutstanding) {
      setSettlementError("Cần xác nhận rõ việc kết thúc khi còn hóa đơn nháp hoặc chưa thu");
      return;
    }
    const result = await dispatch(endContract({
      contractId: endingContract._id,
      depositDeduction: deduction,
      depositNote,
      confirmOutstanding,
    }));
    if (endContract.fulfilled.match(result)) {
      setEndingContract(null);
      dispatch(fetchRooms({ status: "available", limit: 100 }));
      dispatch(fetchContracts());
    } else {
      setSettlementError(result.payload || "Không thể kết thúc hợp đồng");
    }
  };

  const openRentModal = (contract) => {
    setEditingRentContract(contract);
    setNewRent(String(contract.nextRent ?? contract.rent));
    setConfirmPriceDeviation(false);
    setRentError("");
  };

  const handleRentSubmit = async (event) => {
    event.preventDefault();
    const rent = Number(newRent);
    if (!Number.isFinite(rent) || rent <= 0) {
      setRentError("Giá thuê mới phải lớn hơn 0");
      return;
    }
    const roomPrice = Number(editingRentContract?.roomId?.price ?? 0);
    const deviation = roomPrice > 0 ? Math.abs(rent - roomPrice) / roomPrice : 1;
    if (deviation > 0.2 && !confirmPriceDeviation) {
      setRentError("Giá thuê lệch quá 20% so với giá phòng. Hãy xác nhận trước khi lưu.");
      return;
    }
    setRentSaving(true);
    const result = await dispatch(updateContractRent({
      contractId: editingRentContract._id,
      rent,
      confirmPriceDeviation,
    }));
    setRentSaving(false);
    if (updateContractRent.fulfilled.match(result)) {
      setEditingRentContract(null);
      dispatch(fetchContracts());
    } else {
      setRentError(result.payload || "Không thể cập nhật giá thuê");
    }
  };

  const rentDiffersByMoreThanTwentyPercent = (() => {
    if (!editingRentContract || !Number(newRent)) return false;
    const roomPrice = Number(editingRentContract.roomId?.price ?? 0);
    return roomPrice > 0
      ? Math.abs(Number(newRent) - roomPrice) / roomPrice > 0.2
      : Number(newRent) > 0;
  })();

  const cls = (name) => `${fieldClass} ${errors[name] ? errorFieldClass : ""}`;
  const fieldError = (name) =>
    errors[name] && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors[name]}</p>;
  const refund = Math.max(0, Number(settlement?.deposit || 0) - Number(depositDeduction || 0));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream-card px-5 py-4 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
          <span className="rounded-md bg-emerald-100/90 px-3 py-1.5 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
            Đang hiệu lực: {contractStats.activeCount}
          </span>
          {contractStats.expiringCount > 0 && (
            <span className="rounded-md bg-amber-100/90 px-3 py-1.5 text-amber-950 dark:bg-amber-400/20 dark:text-amber-200">
              Sắp hết hạn (≤30 ngày): {contractStats.expiringCount}
            </span>
          )}
          <span className="rounded-md bg-black/5 px-3 py-1.5 text-ink/75 dark:bg-white/10 dark:text-slate-300">
            Đã kết thúc / hết hạn: {contractStats.closedCount}
          </span>
        </div>

        <Button onClick={() => setShowCreateForm((prev) => !prev)}>
          {showCreateForm ? "Đóng form tạo" : "Tạo hợp đồng mới"}
        </Button>
      </div>

      {showCreateForm && (
        <section className="rounded-xl bg-cream-card p-6 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="text-lg font-bold tracking-tight">Tạo hợp đồng mới</h2>
            <p className="text-xs opacity-70">Chọn phòng trống, người thuê và thời hạn hợp đồng (tối thiểu 1 tháng).</p>
          </div>

          {contactHint && (
            <p className="mb-4 rounded-xl bg-amber-100/80 px-4 py-3 text-sm text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
              {contactHint}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="roomId" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Phòng trống
              </label>
              <select id="roomId" className={cls("roomId")} value={form.roomId} onChange={(event) => handleRoomChange(event.target.value)}>
                <option value="">-- Chọn phòng trống --</option>
                {rooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    Phòng {room.name} - {formatMoney(room.price)}
                  </option>
                ))}
              </select>
              {fieldError("roomId")}
            </div>

            <div>
              <label htmlFor="tenantId" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Người thuê
              </label>
              <select id="tenantId" className={cls("tenantId")} value={form.tenantId} onChange={(event) => updateField("tenantId", event.target.value)}>
                <option value="">-- Chọn người thuê --</option>
                {tenants.map((tenant) => (
                  <option key={tenant._id} value={tenant._id}>{tenant.name} ({tenant.email})</option>
                ))}
              </select>
              {fieldError("tenantId")}
            </div>

            <div>
              <label htmlFor="startDate" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Ngày bắt đầu
              </label>
              <DateInput
                key={`start-${dateInputVersion}`}
                id="startDate"
                min={todayIso}
                className={cls("startDate")}
                value={form.startDate}
                onChange={(value) => updateField("startDate", value)}
                aria-invalid={Boolean(errors.startDate)}
              />
              {fieldError("startDate")}
            </div>

            <div>
              <label htmlFor="endDate" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Ngày hết hạn
              </label>
              <DateInput
                key={`end-${dateInputVersion}`}
                id="endDate"
                min={/^\d{4}-\d{2}-\d{2}$/.test(form.startDate) && form.startDate > todayIso ? form.startDate : todayIso}
                className={cls("endDate")}
                value={form.endDate}
                onChange={(value) => updateField("endDate", value)}
                aria-invalid={Boolean(errors.endDate)}
              />
              {fieldError("endDate")}
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Tiền thuê hàng tháng
              </span>
              <div className="flex min-h-11 items-center rounded-lg border border-black/10 bg-white/80 px-3.5 py-2 text-base font-bold text-brand tabular-nums dark:border-white/10 dark:bg-slate-950/70 dark:text-emerald-400">
                {selectedRoom ? `${formatMoney(selectedRoom.price)}/tháng` : "\u00A0"}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Tiền đặt cọc
              </span>
              <div className="flex min-h-11 items-center rounded-lg border border-black/10 bg-white/80 px-3.5 py-2 text-base font-bold text-ink tabular-nums dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100">
                {selectedRoom ? formatMoney(selectedRoom.deposit ?? 0) : "\u00A0"}
              </div>
            </div>

            {submitError && (
              <p className="sm:col-span-2 rounded-xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {submitError}
              </p>
            )}

            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowCreateForm(false)} disabled={creating}>
                Hủy
              </Button>
              <Button type="submit" disabled={creating}>{creating ? "Đang tạo..." : "Tạo hợp đồng"}</Button>
            </div>
          </form>
        </section>
      )}

      {(error || tenantError) && (
        <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
          {error || tenantError}
        </p>
      )}

      <ContractFilters
        status={statusFilter}
        search={search}
        onStatusChange={setStatusFilter}
        onSearchChange={setSearch}
      />

      {loading ? (
        <Spinner />
      ) : visibleContracts.length === 0 ? (
        <EmptyState
          icon={<ContractIcon className="h-6 w-6" />}
          title="Chưa có hợp đồng phù hợp."
        />
      ) : (
        <ul className="space-y-3">
          {visibleContracts.map((contract) => (
            <ContractCard
              key={contract._id}
              contract={contract}
              onEnd={openEndContract}
              onEditRent={openRentModal}
            />
          ))}
        </ul>
      )}

      <Modal open={Boolean(endingContract)} title="Kết thúc hợp đồng và quyết toán cọc" onClose={() => setEndingContract(null)}>
        {settlementLoading ? (
          <Spinner />
        ) : settlement && (
          <form onSubmit={handleEndContract} noValidate className="space-y-4">
            <p className="text-sm">
              Phòng {settlement.contract.roomId?.name} · Tiền cọc: <strong>{formatMoney(settlement.deposit)}</strong>
            </p>
            <div>
              <p className="mb-2 text-sm font-semibold">Hóa đơn nháp/chưa thu</p>
              {settlement.invoices.length === 0 ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-300">Không còn hóa đơn nháp hoặc chưa thu.</p>
              ) : (
                <ul className="space-y-1 rounded-2xl bg-cream/80 p-3 text-sm dark:bg-slate-950/60">
                  {settlement.invoices.map((invoice) => (
                    <li key={invoice._id}>
                      {invoice.month} · {invoice.status === "draft" ? "Chờ phát hành" : "Chờ thu"} · {formatMoney(invoice.total)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {settlement.finalMonthBilled === false && (
              <p className="rounded-2xl bg-amber-100/80 px-4 py-2.5 text-sm text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
                Lưu ý: Phòng chưa lập hóa đơn chốt điện nước tháng {settlement.finalMonth}. Bạn vẫn có thể kết thúc hợp đồng và lập hóa đơn chốt sau.
              </p>
            )}
            {settlement.invoices.length > 0 && (
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={confirmOutstanding}
                  onChange={(event) => setConfirmOutstanding(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand"
                />
                <span>Tôi xác nhận kết thúc hợp đồng dù vẫn còn hóa đơn nháp/chưa thu.</span>
              </label>
            )}
            <div>
              <label htmlFor="depositDeduction" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Khoản khấu trừ tiền cọc (đ)
              </label>
              <input
                id="depositDeduction"
                type="number"
                min="0"
                max={settlement.deposit}
                value={depositDeduction}
                onChange={(event) => setDepositDeduction(event.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="depositNote" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Ghi chú quyết toán
              </label>
              <textarea
                id="depositNote"
                rows="2"
                value={depositNote}
                onChange={(event) => setDepositNote(event.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white/80 px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100"
              />
            </div>
            <p className="rounded-2xl bg-cream/80 px-4 py-2.5 text-sm font-semibold tabular-nums dark:bg-slate-800">
              Tiền cọc hoàn lại: {formatMoney(refund)}
            </p>
            {settlementError && (
              <p className="rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {settlementError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEndingContract(null)}>Hủy</Button>
              <Button type="submit" disabled={settlement.invoices.length > 0 && !confirmOutstanding}>Xác nhận kết thúc</Button>
            </div>
          </form>
        )}
        {settlementError && !settlement && (
          <p className="rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
            {settlementError}
          </p>
        )}
      </Modal>

      <Modal open={Boolean(editingRentContract)} title="Sửa giá thuê" onClose={() => setEditingRentContract(null)}>
        {editingRentContract && (
          <form onSubmit={handleRentSubmit} noValidate className="space-y-4">
            <p className="text-sm opacity-80">Giá phòng hiện tại: <strong className="tabular-nums">{formatMoney(editingRentContract.roomId?.price)}</strong></p>
            <div>
              <label htmlFor="newRent" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                Giá thuê mới (đ/tháng)
              </label>
              <input id="newRent" type="number" min="1" value={newRent} onChange={(event) => setNewRent(event.target.value)} className={fieldClass} />
            </div>
            {rentDiffersByMoreThanTwentyPercent && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={confirmPriceDeviation}
                  onChange={(event) => setConfirmPriceDeviation(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand"
                />
                <span>Giá mới lệch quá 20% so với giá phòng. Tôi xác nhận muốn lưu giá này.</span>
              </label>
            )}
            {editingRentContract.nextRentFrom && (
              <p className="text-sm opacity-75">
                Giá đã lên lịch: {formatMoney(editingRentContract.nextRent)} từ tháng {editingRentContract.nextRentFrom}
              </p>
            )}
            {rentError && (
              <p className="rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {rentError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditingRentContract(null)} disabled={rentSaving}>Hủy</Button>
              <Button type="submit" disabled={rentSaving}>{rentSaving ? "Đang lưu..." : "Lưu giá từ tháng sau"}</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}