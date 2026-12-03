import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { fetchRooms } from '../features/rooms/roomSlice';
import { createContract, endContract, fetchContracts } from '../features/contracts/contractSlice';
import ContractCard from "../components/ContractCard";
<<<<<<< Updated upstream
=======
import Button from "../components/Button";
import DateInput from "../components/DateInput";

const fieldClass = "w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800";
const errorFieldClass = "border-red-500 dark:border-red-500";
>>>>>>> Stashed changes

const emptyForm = { roomId: '', tenantId: '', startDate: '', endDate: '', deposit: '', rent: '' };

const formatMoney = (n) => `${Number(n || 0).toLocaleString('vi-VN')} đ`;

export default function OwnerContractsPage() {
  const dispatch = useDispatch();
  const { items: rooms } = useSelector((state) => state.rooms);
  const { items: contracts, loading, error } = useSelector((state) => state.contracts);
  const [tenants, setTenants] = useState([]);
  const [tenantError, setTenantError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    dispatch(fetchRooms({ status: 'available', limit: 100 }));
    dispatch(fetchContracts());

    api('/users?role=tenant')
      .then((res) => setTenants(res.data || []))
      .catch((err) => setTenantError(err.message || 'Không thể tải danh sách người thuê'));
  }, [dispatch]);

  // Cập nhật 1 trường và xóa lỗi của trường đó
  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  // Chọn phòng thì tự điền tiền thuê/tháng và tiền cọc (vẫn sửa tay được)
  const handleRoomChange = (roomId) => {
    const room = rooms.find((r) => r._id === roomId);
    setForm((prev) => ({
      ...prev,
      roomId,
      rent: room ? String(room.price ?? '') : '',
      deposit: room && room.deposit != null ? String(room.deposit) : '',
    }));
    setErrors((prev) => ({ ...prev, roomId: undefined, rent: undefined, deposit: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.roomId) next.roomId = 'Vui lòng chọn phòng';
    if (!form.tenantId) next.tenantId = 'Vui lòng chọn người thuê';
    if (!form.startDate) next.startDate = 'Nhập ngày bắt đầu hợp lệ (dd/mm/yyyy)';
    if (!form.endDate) next.endDate = 'Nhập ngày hết hạn hợp lệ (dd/mm/yyyy)';
    // yyyy-mm-dd so sánh bằng chuỗi vẫn đúng thứ tự thời gian
    if (form.startDate && form.endDate && form.endDate <= form.startDate) {
      next.endDate = 'Ngày hết hạn phải sau ngày bắt đầu';
    }
    if (form.deposit !== '' && Number(form.deposit) < 0) next.deposit = 'Tiền cọc không được âm';
    if (form.rent !== '' && Number(form.rent) <= 0) next.rent = 'Tiền thuê phải lớn hơn 0';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return; // sai thì không gửi, không tải lại danh sách phòng

    const result = await dispatch(
      createContract({
        ...form,
        deposit: Number(form.deposit || 0),
        rent: form.rent ? Number(form.rent) : undefined,
      })
    );
    if (createContract.fulfilled.match(result)) {
      dispatch(fetchRooms({ status: 'available', limit: 100 }));
      dispatch(fetchContracts());
      setForm(emptyForm);
      setErrors({});
    }
  };

  const handleEnd = async (contractId) => {
    const result = await dispatch(endContract(contractId));
    if (endContract.fulfilled.match(result)) {
      dispatch(fetchRooms({ status: 'available', limit: 100 }));
      dispatch(fetchContracts());
    }
  };

  const cls = (name) => `${fieldClass} ${errors[name] ? errorFieldClass : ''}`;
  const fieldError = (name) =>
    errors[name] && <p className="mt-1 text-sm text-red-600">{errors[name]}</p>;

  return (
    <div>
      <h2>Quản lý hợp đồng</h2>
      {error && <p className="text-red-600">{error}</p>}
      {tenantError && <p className="text-red-600">{tenantError}</p>}

<<<<<<< Updated upstream
      <form onSubmit={handleSubmit}>
        <label htmlFor="roomId">Phòng</label>
        <select id="roomId" value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })} required>
          <option value="">-- Chọn phòng trống --</option>
          {rooms.map((r) => (
            <option key={r._id} value={r._id}>
              Phòng {r.name} - {r.price.toLocaleString()} đ
            </option>
          ))}
        </select>

        <label htmlFor="tenantId">Người thuê</label>
        <select id="tenantId" value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required>
          <option value="">-- Chọn người thuê --</option>
          {tenants.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name} ({t.email})
            </option>
          ))}
        </select>

        <label htmlFor="startDate">Ngày bắt đầu</label>
        <input
          id="startDate"
          type="date"
          value={form.startDate}
          onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          required
        />
        <label htmlFor="endDate">Ngày kết thúc</label>
        <input
          id="endDate"
          type="date"
          value={form.endDate}
          onChange={(e) => setForm({ ...form, endDate: e.target.value })}
          required
        />
        <label htmlFor="deposit">Tiền cọc</label>
        <input
          id="deposit"
          type="number"
          placeholder="Tiền cọc"
          value={form.deposit}
          onChange={(e) => setForm({ ...form, deposit: e.target.value })}
        />
        <label htmlFor="rent">Tiền thuê/tháng</label>
        <input
          id="rent"
          type="number"
          placeholder="Mặc định theo giá phòng"
          value={form.rent}
          onChange={(e) => setForm({ ...form, rent: e.target.value })}
        />
        <button type="submit">Tạo hợp đồng</button>
=======
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-3 rounded border border-gray-200 p-4 sm:grid-cols-2 dark:border-gray-700"
      >
        <div>
          <label htmlFor="roomId" className="mb-1 block text-sm font-medium">Phòng</label>
          <select
            id="roomId"
            className={cls('roomId')}
            value={form.roomId}
            onChange={(e) => handleRoomChange(e.target.value)}
          >
            <option value="">-- Chọn phòng trống --</option>
            {rooms.map((r) => (
              <option key={r._id} value={r._id}>
                Phòng {r.name} - {formatMoney(r.price)}
              </option>
            ))}
          </select>
          {fieldError('roomId')}
        </div>

        <div>
          <label htmlFor="tenantId" className="mb-1 block text-sm font-medium">Người thuê</label>
          <select
            id="tenantId"
            className={cls('tenantId')}
            value={form.tenantId}
            onChange={(e) => updateField('tenantId', e.target.value)}
          >
            <option value="">-- Chọn người thuê --</option>
            {tenants.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} ({t.email})
              </option>
            ))}
          </select>
          {fieldError('tenantId')}
        </div>

        <div>
          <label htmlFor="startDate" className="mb-1 block text-sm font-medium">Ngày bắt đầu</label>
          <DateInput
            id="startDate"
            className={cls('startDate')}
            value={form.startDate}
            onChange={(v) => updateField('startDate', v)}
          />
          {fieldError('startDate')}
        </div>

        <div>
          <label htmlFor="endDate" className="mb-1 block text-sm font-medium">Ngày hết hạn</label>
          <DateInput
            id="endDate"
            className={cls('endDate')}
            value={form.endDate}
            onChange={(v) => updateField('endDate', v)}
          />
          {fieldError('endDate')}
        </div>

        <div>
          <label htmlFor="deposit" className="mb-1 block text-sm font-medium">Tiền cọc (đ)</label>
          <input
            id="deposit"
            type="number"
            min="0"
            className={cls('deposit')}
            placeholder="Mặc định theo tiền cọc của phòng"
            value={form.deposit}
            onChange={(e) => updateField('deposit', e.target.value)}
          />
          {fieldError('deposit')}
        </div>

        <div>
          <label htmlFor="rent" className="mb-1 block text-sm font-medium">Tiền thuê/tháng (đ)</label>
          <input
            id="rent"
            type="number"
            min="1"
            className={cls('rent')}
            placeholder="Mặc định theo giá phòng"
            value={form.rent}
            onChange={(e) => updateField('rent', e.target.value)}
          />
          {fieldError('rent')}
        </div>

        <div className="sm:col-span-2">
          <Button type="submit">Tạo hợp đồng</Button>
        </div>
>>>>>>> Stashed changes
      </form>

      {loading && <p>Đang tải danh sách hợp đồng...</p>}
    <ul className="mt-4 space-y-3">
  {contracts.map((c) => (
    <ContractCard key={c._id} contract={c} onEnd={handleEnd} />
  ))}
</ul>
    </div>
  );
}