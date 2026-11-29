import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import InputField from "../../components/InputField";

const STATUS = {
  available: ["Trống", "green"],
  occupied: ["Đang thuê", "yellow"],
  maintenance: ["Đang sửa", "red"],
};
const emptyForm = { buildingId: "", name: "", price: "", area: "", description: "", status: "available" };

const Rooms = () => {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null: đóng modal
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const path = useMemo(() => {
    const q = new URLSearchParams({ page, limit: 8 });
    if (status) q.set("status", status);
    return `/rooms?${q}`;
  }, [page, status]);

  const { data, loading, error, refetch } = useFetch(path);
  const { data: buildingData } = useFetch("/buildings");
  const rooms = data?.data ?? [];
  const buildings = buildingData?.data ?? [];

  const openCreate = () => { setEditingId(null); setForm({ ...emptyForm, buildingId: buildings[0]?._id ?? "" }); setFormError(""); };
  const openEdit = (r) => {
    setEditingId(r._id);
    setForm({ buildingId: r.buildingId?._id ?? "", name: r.name, price: r.price, area: r.area, description: r.description ?? "", status: r.status });
    setFormError("");
  };
  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.buildingId || Number(form.price) < 0 || Number(form.area) < 1) {
      setFormError("Nhập đủ dãy trọ, tên phòng, giá và diện tích (từ 1 m²)");
      return;
    }
    const body = { name: form.name, price: Number(form.price), area: Number(form.area), description: form.description };
    try {
      if (editingId) {
        // Trạng thái "Đang thuê" do hợp đồng quyết định nên không gửi
        if (form.status !== "occupied") body.status = form.status;
        await api(`/rooms/${editingId}`, { method: "PUT", body });
      } else {
        await api("/rooms", { method: "POST", body: { ...body, buildingId: form.buildingId } });
      }
      setForm(null);
      refetch();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDelete = async (room) => {
    if (!window.confirm(`Xóa phòng ${room.name}?`)) return;
    setActionError("");
    try {
      await api(`/rooms/${room._id}`, { method: "DELETE" });
      refetch();
    } catch (err) {
      setActionError(err.message); // 409 nếu phòng có hợp đồng hiệu lực
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor="statusFilter" className="text-sm font-medium">Trạng thái:</label>
          <select
            id="statusFilter"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800"
          >
            <option value="">Tất cả</option>
            {Object.entries(STATUS).map(([value, [label]]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <Button onClick={openCreate}>Thêm phòng</Button>
      </div>

      {(error || actionError) && <p className="mb-3 text-sm text-red-600">{error || actionError}</p>}

      {loading ? (
        <p>Đang tải...</p>
      ) : rooms.length === 0 ? (
        <p className="text-gray-500">Chưa có phòng nào.</p>
      ) : (
        <ul className="space-y-3">
          {rooms.map((r) => (
            <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded border border-gray-200 p-3 dark:border-gray-700">
              <div>
                <Link to={`/owner/rooms/${r._id}`} className="font-medium text-blue-600 underline">Phòng {r.name}</Link>
                <p className="text-sm text-gray-500">
                  {r.buildingId?.name} · {r.area} m² · {Number(r.price).toLocaleString("vi-VN")} đ
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge color={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge>
                <Button variant="secondary" onClick={() => openEdit(r)}>Sửa</Button>
                <Button variant="danger" onClick={() => handleDelete(r)}>Xóa</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={page} totalPages={data?.pagination?.totalPages ?? 1} onPageChange={setPage} />

      <Modal open={!!form} title={editingId ? "Sửa phòng" : "Thêm phòng"} onClose={() => setForm(null)}>
        {form && (
          <form onSubmit={handleSubmit} noValidate>
            {!editingId && (
              <div className="mb-4">
                <label htmlFor="buildingId" className="mb-1 block text-sm font-medium">Dãy trọ</label>
                <select
                  id="buildingId"
                  name="buildingId"
                  value={form.buildingId}
                  onChange={handleChange}
                  className="w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
                >
                  {buildings.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                </select>
              </div>
            )}
            <InputField label="Tên phòng" name="name" value={form.name} onChange={handleChange} />
            <InputField label="Giá thuê (đ/tháng)" name="price" type="number" min="0" value={form.price} onChange={handleChange} />
            <InputField label="Diện tích (m²)" name="area" type="number" min="1" value={form.area} onChange={handleChange} />
            <InputField label="Mô tả" name="description" value={form.description} onChange={handleChange} />
            {editingId && form.status !== "occupied" && (
              <div className="mb-4">
                <label htmlFor="roomStatus" className="mb-1 block text-sm font-medium">Trạng thái</label>
                <select
                  id="roomStatus"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
                >
                  <option value="available">Trống</option>
                  <option value="maintenance">Đang sửa</option>
                </select>
              </div>
            )}
            {formError && <p className="mb-3 text-sm text-red-600">{formError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setForm(null)}>Hủy</Button>
              <Button type="submit">Lưu</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Rooms;