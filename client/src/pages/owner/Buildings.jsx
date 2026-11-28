import { useState } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import BuildingFormModal from "../../components/BuildingFormModal";

const Buildings = () => {
  const { data, loading, error, refetch } = useFetch("/buildings");
  const [editing, setEditing] = useState(undefined); // undefined: đóng, null: thêm mới, object: sửa
  const [actionError, setActionError] = useState("");
  const buildings = data?.data ?? [];

  const handleSave = async (values) => {
    if (editing) await api(`/buildings/${editing._id}`, { method: "PUT", body: values });
    else await api("/buildings", { method: "POST", body: values });
    setEditing(undefined);
    refetch();
  };

  const handleDelete = async (building) => {
    if (!window.confirm(`Xóa dãy trọ "${building.name}"?`)) return;
    setActionError("");
    try {
      await api(`/buildings/${building._id}`, { method: "DELETE" });
      refetch();
    } catch (err) {
      setActionError(err.message); // 409 nếu dãy còn phòng
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xl font-semibold">Dãy trọ</h3>
        <Button onClick={() => setEditing(null)}>Thêm dãy trọ</Button>
      </div>

      {(error || actionError) && <p className="mb-3 text-sm text-red-600">{error || actionError}</p>}

      {loading ? (
        <p>Đang tải...</p>
      ) : buildings.length === 0 ? (
        <p className="text-gray-500">Chưa có dãy trọ nào.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {buildings.map((b) => (
            <li key={b._id} className="rounded border border-gray-200 p-3 dark:border-gray-700">
              <h4 className="font-semibold">{b.name}</h4>
              <p className="text-sm text-gray-500">{b.address}</p>
              <p className="mt-1 text-sm">
                Điện {Number(b.electricPrice).toLocaleString("vi-VN")} đ · Nước {Number(b.waterPrice).toLocaleString("vi-VN")} đ · Dịch vụ {Number(b.serviceFee).toLocaleString("vi-VN")} đ
              </p>
              <div className="mt-2 flex gap-2">
                <Button variant="secondary" onClick={() => setEditing(b)}>Sửa</Button>
                <Button variant="danger" onClick={() => handleDelete(b)}>Xóa</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing !== undefined && (
        <BuildingFormModal
          key={editing?._id ?? "new"}
          building={editing}
          onClose={() => setEditing(undefined)}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
};

export default Buildings;