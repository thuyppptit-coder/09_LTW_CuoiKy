import { Link } from "react-router-dom";

const RoomCard = ({ room, to }) => (
  <article className="rounded border border-gray-200 p-4 dark:border-gray-700">
    <h3 className="text-lg font-semibold">Phòng {room.name}</h3>
    <p className="font-medium text-blue-600">{Number(room.price).toLocaleString("vi-VN")} đ/tháng</p>
    <p className="text-sm">{room.area} m² · {room.buildingId?.name}</p>
    <p className="text-sm text-gray-500">{room.buildingId?.address}</p>
    <Link to={to || `/rooms/${room._id}`} className="mt-2 inline-block text-sm text-blue-600 underline">
      Xem chi tiết
    </Link>
  </article>
);

export default RoomCard;