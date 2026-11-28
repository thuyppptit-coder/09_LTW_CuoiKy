import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { fetchRooms } from '../features/rooms/roomSlice';
import { createContract, endContract, fetchContracts } from '../features/contracts/contractSlice';

const emptyForm = { roomId: '', tenantId: '', startDate: '', endDate: '', deposit: '', rent: '' };

export default function OwnerContractsPage() {
  const dispatch = useDispatch();
  const { items: rooms } = useSelector((state) => state.rooms);
  const { items: contracts, loading, error } = useSelector((state) => state.contracts);
  const [tenants, setTenants] = useState([]);
  const [tenantError, setTenantError] = useState('');
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    dispatch(fetchRooms({ status: 'available', limit: 100 }));
    dispatch(fetchContracts());

    api('/users?role=tenant')
      .then((res) => setTenants(res.data || []))
      .catch((err) => setTenantError(err.message || 'Không thể tải danh sách người thuê'));
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    }
  };

  const handleEnd = async (contractId) => {
    const result = await dispatch(endContract(contractId));
    if (endContract.fulfilled.match(result)) {
      dispatch(fetchRooms({ status: 'available', limit: 100 }));
      dispatch(fetchContracts());
    }
  };

  return (
    <div>
      <h2>Quản lý hợp đồng</h2>
      {error && <p className="text-red-600">{error}</p>}
      {tenantError && <p className="text-red-600">{tenantError}</p>}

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
      </form>

      {loading && <p>Đang tải danh sách hợp đồng...</p>}
      <ul>
        {contracts.map((c) => (
          <li key={c._id}>
            Phòng {c.roomId?.name} | Người thuê: {c.tenantId?.name} | Trạng thái:{' '}
            {c.status === 'active' ? 'Đang hiệu lực' : 'Đã kết thúc'}
            {c.status === 'active' && (
              <button type="button" onClick={() => handleEnd(c._id)}>
                Kết thúc hợp đồng
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}