import { useParams, Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import Badge from "../components/Badge";
import ContactForm from "../components/ContactForm";

const STATUS = {
  available: ["Trống", "green"],
  occupied: ["Đang thuê", "yellow"],
  maintenance: ["Đang sửa", "red"],
};

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4 border-b border-gray-200 py-2 dark:border-gray-700">
    <dt className="text-gray-500">{label}</dt>
    <dd className="font-medium">{children}</dd>
  </div>
);

const RoomDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error } = useFetch(`/rooms/${id}`);

  if (loading) return <p>Đang tải...</p>;
  if (error) {
    return (
      <div>
        <p className="mb-3 text-red-600">{error}</p>
        <Link to="/" className="text-blue-600 underline">Về trang chủ</Link>
      </div>
    );
  }

  const room = data.data; // API của B trả { data: room }
  const [label, color] = STATUS[room.status] || ["", "gray"];

  return (
    <div className="max-w-2xl">
      <Link to={user?.role === "owner" ? "/owner/rooms" : "/"} className="mb-3 inline-block text-sm text-blue-600 underline">
        ← Quay lại
      </Link>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">Phòng {room.name}</h2>
        <Badge color={color}>{label}</Badge>
      </div>

      <dl className="mb-4">
        <Row label="Giá thuê">{Number(room.price).toLocaleString("vi-VN")} đ/tháng</Row>
        <Row label="Diện tích">{room.area} m²</Row>
        <Row label="Dãy trọ">{room.buildingId?.name}</Row>
        <Row label="Địa chỉ">{room.buildingId?.address}</Row>
        <Row label="Giá điện">{Number(room.buildingId?.electricPrice).toLocaleString("vi-VN")} đ/số</Row>
        <Row label="Giá nước">{Number(room.buildingId?.waterPrice).toLocaleString("vi-VN")} đ/số</Row>
        <Row label="Phí dịch vụ">{Number(room.buildingId?.serviceFee).toLocaleString("vi-VN")} đ/tháng</Row>
      </dl>
      {room.description && <p className="mb-6">{room.description}</p>}

      {/* Chỉ khách và người thuê mới thấy form liên hệ */}
      {user?.role !== "owner" && (
        <section className="border-t border-gray-200 pt-6 dark:border-gray-700">
          <h3 className="mb-3 text-lg font-semibold">Quan tâm phòng này? Để lại liên hệ</h3>
          <ContactForm roomId={room._id} />
        </section>
      )}
    </div>
  );
};

export default RoomDetail;