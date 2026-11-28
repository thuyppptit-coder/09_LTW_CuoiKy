import Badge from "./Badge";
import Button from "./Button";

const date = (d) => (d ? new Date(d).toLocaleDateString("vi-VN") : "");

const ContractCard = ({ contract, onEnd }) => {
  const active = contract.status === "active";
  return (
    <li className="rounded border border-gray-200 p-3 dark:border-gray-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">Phòng {contract.roomId?.name} · {contract.tenantId?.name}</p>
          <p className="text-sm text-gray-500">
            {date(contract.startDate)} → {date(contract.endDate)} · {Number(contract.rent).toLocaleString("vi-VN")} đ/tháng
          </p>
        </div>
        <Badge color={active ? "green" : "gray"}>{active ? "Đang hiệu lực" : "Đã kết thúc"}</Badge>
      </div>
      {active && onEnd && (
        <Button variant="danger" className="mt-2" onClick={() => onEnd(contract._id)}>Kết thúc hợp đồng</Button>
      )}
    </li>
  );
};

export default ContractCard;