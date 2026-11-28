import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { fetchRooms } from '../features/rooms/roomSlice';
import { createContract, endContract, fetchContracts } from '../features/contracts/contractSlice';
import ContractCard from "../components/ContractCard";
import Button from "../components/Button";

const fieldClass = "w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800";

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
      <h2 className="mb-3 text-xl font-semibold">Quản lý hợp đồng</h2>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {tenantError && <p className="mb-3 text-sm text-red-600">{tenantError}</p>}

      <form onSubmit={handleSubmit} className="grid gap-3 rounded border border-gray-200 p-4 sm:grid-cols-2 dark:border-gray-700">
        <div>
          <label htmlFor="roomId" className="mb-1 block text-sm font-medium">Phòng</label>
          <select id="roomId" className={fieldClass} value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })} required>
            <option value="">-- Chọn phòng trống --</option>
            {rooms.map((r) => (
              <option key={r._id} value={r._id}>
                Phòng {r.name} - {r.price.toLocaleString()} đ
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tenantId" className="mb-1 block text-sm font-medium">Người thuê</label>
          <select id="tenantId" className={fieldClass} value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required>
            <option value="">-- Chọn người thuê --</option>
            {tenants.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} ({t.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="startDate" className="mb-1 block text-sm font-medium">Ngày bắt đầu</label>
          <input
            id="startDate"
            type="date"
            className={fieldClass}
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            required
          />
        </div>

        <div>
          <label htmlFor="endDate" className="mb-1 block text-sm font-medium">Ngày kết thúc</label>
          <input
            id="endDate"
            type="date"
            className={fieldClass}
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            required
          />
        </div>

        <div>
          <label htmlFor="deposit" className="mb-1 block text-sm font-medium">Tiền cọc</label>
          <input
            id="deposit"
            type="number"
            className={fieldClass}
            placeholder="Tiền cọc"
            value={form.deposit}
            onChange={(e) => setForm({ ...form, deposit: e.target.value })}
          />
        </div>

        <div>
          <label htmlFor="rent" className="mb-1 block text-sm font-medium">Tiền thuê/tháng</label>
          <input
            id="rent"
            type="number"
            className={fieldClass}
            placeholder="Mặc định theo giá phòng"
            value={form.rent}
            onChange={(e) => setForm({ ...form, rent: e.target.value })}
          />
        </div>

        <div className="sm:col-span-2">
          <Button type="submit">Tạo hợp đồng</Button>
        </div>
      </form>

      {loading && <p className="mt-3">Đang tải danh sách hợp đồng...</p>}
      <ul className="mt-4 space-y-3">
        {contracts.map((c) => (
          <ContractCard key={c._id} contract={c} onEnd={handleEnd} />
        ))}
      </ul>
    </div>
  );
}