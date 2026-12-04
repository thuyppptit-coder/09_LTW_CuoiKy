import { useEffect, useMemo, useRef, useState } from "react";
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
import Modal from "../components/Modal";
import { formatMoney } from "../utils/format";
import { contractDatesOverlap, validateContractDates } from "../utils/contractValidation";

const fieldClass = "w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800";
const errorFieldClass = "border-red-500 dark:border-red-500";
const emptyForm = { roomId: "", tenantId: "", startDate: "", endDate: "", deposit: "", rent: "" };

const getRoomId = (room) => String(room?._id ?? room ?? "");

export default function OwnerContractsPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { items: rooms, loading: roomsLoading } = useSelector((state) => state.rooms);
  const { items: contracts, loading, error } = useSelector((state) => state.contracts);
  const [tenants, setTenants] = useState([]);
  const [tenantLoaded, setTenantLoaded] = useState(false);
  const [tenantError, setTenantError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [dateInputVersion, setDateInputVersion] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const processedContact = useRef("");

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

  const visibleContracts = useMemo(() => {
    const normalizedSearch = debouncedSearch.trim().toLocaleLowerCase("vi-VN");
    return contracts.filter((contract) => {
      if (statusFilter && contract.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return [contract.roomId?.name, contract.tenantId?.name]
        .some((value) => value?.toLocaleLowerCase("vi-VN").includes(normalizedSearch));
    });
  }, [contracts, statusFilter, debouncedSearch]);

  useEffect(() => {
    const contact = location.state?.contact;
    if (!contact?._id || !tenantLoaded || roomsLoading || processedContact.current === contact._id) return;
    processedContact.current = contact._id;

    const tenant = tenants.find((item) =>
      (contact.email && item.email?.toLowerCase() === contact.email.toLowerCase()) ||
      item.phone === contact.phone
    );
    const contactRoomId = getRoomId(contact.roomId);
    const room = rooms.find((item) => item._id === contactRoomId);
    setForm((previous) => ({
      ...previous,
      roomId: room?._id || "",
      tenantId: tenant?._id || "",
      rent: room ? String(room.price) : "",
      deposit: room ? String(room.deposit ?? 0) : "",
    }));
    setErrors({
      ...(!tenant ? { tenantId: "Chọn tài khoản người thuê phù hợp với liên hệ" } : {}),
      ...(contactRoomId && !room ? { roomId: "Phòng trong liên hệ không còn trống; hãy chọn phòng khác" } : {}),
    });
  }, [location.state, tenantLoaded, tenants, rooms, roomsLoading]);

  const updateField = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleRoomChange = (roomId) => {
    const room = rooms.find((item) => item._id === roomId);
    setForm((previous) => ({
      ...previous,
      roomId,
      rent: room ? String(room.price ?? "") : "",
      deposit: room ? String(room.deposit ?? 0) : "",
    }));
    setErrors((previous) => ({ ...previous, roomId: undefined, rent: undefined, deposit: undefined }));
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

    if (form.rent === "" || !Number.isFinite(Number(form.rent)) || Number(form.rent) <= 0) {
      next.rent = "Giá thuê phòng không hợp lệ";
    }
    if (form.deposit === "" || !Number.isFinite(Number(form.deposit)) || Number(form.deposit) < 0) {
      next.deposit = "Tiền cọc phòng không hợp lệ";
    }
    setErrors(next);
    return Object.values(next).every((value) => !value);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    const result = await dispatch(createContract({
      ...form,
      deposit: Number(form.deposit),
      rent: Number(form.rent),
    }));
    if (createContract.fulfilled.match(result)) {
      dispatch(fetchRooms({ status: "available", limit: 100 }));
      dispatch(fetchContracts());
      setForm(emptyForm);
      setDateInputVersion((version) => version + 1);
      setErrors({});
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
    errors[name] && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors[name]}</p>;
  const refund = Math.max(0, Number(settlement?.deposit || 0) - Number(depositDeduction || 0));

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold">Quản lý hợp đồng</h2>
      {(error || tenantError) && <p className="mb-3 text-red-600 dark:text-red-400">{error || tenantError}</p>}

      <form onSubmit={handleSubmit} noValidate className="grid gap-3 rounded border border-gray-200 p-4 sm:grid-cols-2 dark:border-gray-700">
        <div>
          <label htmlFor="roomId" className="mb-1 block text-sm font-medium">Phòng</label>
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
          <label htmlFor="tenantId" className="mb-1 block text-sm font-medium">Người thuê</label>
          <select id="tenantId" className={cls("tenantId")} value={form.tenantId} onChange={(event) => updateField("tenantId", event.target.value)}>
            <option value="">-- Chọn người thuê --</option>
            {tenants.map((tenant) => (
              <option key={tenant._id} value={tenant._id}>{tenant.name} ({tenant.email})</option>
            ))}
          </select>
          {fieldError("tenantId")}
        </div>

        <div>
          <label htmlFor="startDate" className="mb-1 block text-sm font-medium">Ngày bắt đầu</label>
          <DateInput
            key={`start-${dateInputVersion}`}
            id="startDate"
            className={cls("startDate")}
            value={form.startDate}
            onChange={(value) => updateField("startDate", value)}
            aria-invalid={Boolean(errors.startDate)}
          />
          {fieldError("startDate")}
        </div>

        <div>
          <label htmlFor="endDate" className="mb-1 block text-sm font-medium">Ngày hết hạn</label>
          <DateInput
            key={`end-${dateInputVersion}`}
            id="endDate"
            className={cls("endDate")}
            value={form.endDate}
            onChange={(value) => updateField("endDate", value)}
            aria-invalid={Boolean(errors.endDate)}
          />
          {fieldError("endDate")}
        </div>

        <div>
          <label htmlFor="deposit" className="mb-1 block text-sm font-medium">Tiền cọc (đ)</label>
          <input id="deposit" type="number" min="0" readOnly className={`${cls("deposit")} cursor-not-allowed opacity-75`} value={form.deposit} placeholder="Tự điền theo phòng đã chọn" />
          {fieldError("deposit")}
        </div>

        <div>
          <label htmlFor="rent" className="mb-1 block text-sm font-medium">Tiền thuê/tháng (đ)</label>
          <input id="rent" type="number" min="1" readOnly className={`${cls("rent")} cursor-not-allowed opacity-75`} value={form.rent} placeholder="Tự điền theo phòng đã chọn" />
          {fieldError("rent")}
        </div>

        <div className="sm:col-span-2">
          <Button type="submit">Tạo hợp đồng</Button>
        </div>
      </form>

      <ContractFilters
        status={statusFilter}
        search={search}
        onStatusChange={setStatusFilter}
        onSearchChange={setSearch}
      />
      {loading && <p>Đang tải danh sách hợp đồng...</p>}
      <ul className="mt-4 space-y-3">
        {visibleContracts.map((contract) => (
          <ContractCard
            key={contract._id}
            contract={contract}
            onEnd={openEndContract}
            onEditRent={openRentModal}
          />
        ))}
      </ul>

      <Modal open={Boolean(endingContract)} title="Kết thúc hợp đồng và quyết toán cọc" onClose={() => setEndingContract(null)}>
        {settlementLoading ? (
          <p>Đang tải hóa đơn liên quan...</p>
        ) : settlement && (
          <form onSubmit={handleEndContract} noValidate className="space-y-4">
            <p className="text-sm">Phòng {settlement.contract.roomId?.name} · Tiền cọc: <strong>{formatMoney(settlement.deposit)}</strong></p>
            <div>
              <p className="mb-2 text-sm font-semibold">Hóa đơn nháp/chưa thu</p>
              {settlement.invoices.length === 0 ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-300">Không còn hóa đơn nháp hoặc chưa thu.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {settlement.invoices.map((invoice) => (
                    <li key={invoice._id}>{invoice.month} · {invoice.status === "draft" ? "Nháp" : "Đã phát hành, chưa thu"} · {formatMoney(invoice.total)}</li>
                  ))}
                </ul>
              )}
            </div>
            {settlement.invoices.length > 0 && (
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={confirmOutstanding} onChange={(event) => setConfirmOutstanding(event.target.checked)} />
                <span>Tôi xác nhận kết thúc hợp đồng dù vẫn còn hóa đơn nháp/chưa thu.</span>
              </label>
            )}
            <div>
              <label htmlFor="depositDeduction" className="mb-1 block text-sm font-medium">Khoản khấu trừ tiền cọc (đ)</label>
              <input id="depositDeduction" type="number" min="0" max={settlement.deposit} value={depositDeduction} onChange={(event) => setDepositDeduction(event.target.value)} className={fieldClass} />
            </div>
            <div>
              <label htmlFor="depositNote" className="mb-1 block text-sm font-medium">Ghi chú quyết toán</label>
              <textarea id="depositNote" rows="2" value={depositNote} onChange={(event) => setDepositNote(event.target.value)} className={fieldClass} />
            </div>
            <p className="text-sm font-semibold">Tiền cọc hoàn lại: {formatMoney(refund)}</p>
            {settlementError && <p className="text-sm text-red-600 dark:text-red-400">{settlementError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEndingContract(null)}>Hủy</Button>
              <Button type="submit" disabled={settlement.invoices.length > 0 && !confirmOutstanding}>Xác nhận kết thúc</Button>
            </div>
          </form>
        )}
        {settlementError && !settlement && <p className="text-sm text-red-600 dark:text-red-400">{settlementError}</p>}
      </Modal>

      <Modal open={Boolean(editingRentContract)} title="Sửa giá thuê" onClose={() => setEditingRentContract(null)}>
        {editingRentContract && (
          <form onSubmit={handleRentSubmit} noValidate className="space-y-4">
            <p className="text-sm">Giá phòng hiện tại: {formatMoney(editingRentContract.roomId?.price)}</p>
            <label htmlFor="newRent" className="block text-sm font-medium">Giá thuê mới (đ/tháng)</label>
            <input id="newRent" type="number" min="1" value={newRent} onChange={(event) => setNewRent(event.target.value)} className={fieldClass} />
            {rentDiffersByMoreThanTwentyPercent && (
                <label className="flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
                  <input type="checkbox" checked={confirmPriceDeviation} onChange={(event) => setConfirmPriceDeviation(event.target.checked)} />
                  <span>Giá mới lệch quá 20% so với giá phòng. Tôi xác nhận muốn lưu giá này.</span>
                </label>
              )}
            {editingRentContract.nextRentFrom && (
              <p className="text-sm opacity-75">Giá đã lên lịch: {formatMoney(editingRentContract.nextRent)} từ tháng {editingRentContract.nextRentFrom}</p>
            )}
            {rentError && <p className="text-sm text-red-600 dark:text-red-400">{rentError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditingRentContract(null)}>Hủy</Button>
              <Button type="submit" disabled={rentSaving}>{rentSaving ? "Đang lưu..." : "Lưu giá từ tháng sau"}</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
