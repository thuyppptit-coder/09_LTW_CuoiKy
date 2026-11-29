import Badge from "./Badge";
import Button from "./Button";
import { ContractIcon } from "./Icons";

const date = (d) => (d ? new Date(d).toLocaleDateString("vi-VN") : "");

const ContractCard = ({ contract, onEnd }) => {
    const active = contract.status === "active";
    return (
        <li className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
            <div className="flex items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                    <ContractIcon className="h-5 w-5" />
                </span>
                <div>
                    <p className="text-base font-bold tracking-tight">
                        Phòng {contract.roomId?.name} · {contract.tenantId?.name}
                    </p>
                    <p className="text-sm opacity-70 tabular-nums">
                        {date(contract.startDate)} → {date(contract.endDate)} ·{" "}
                        <span className="font-semibold opacity-100">
                            {Number(contract.rent).toLocaleString("vi-VN")} đ/tháng
                        </span>
                    </p>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Badge color={active ? "green" : "gray"}>
                    {active ? "Đang hiệu lực" : "Đã kết thúc"}
                </Badge>
                {active && onEnd && (
                    <Button variant="danger" onClick={() => onEnd(contract._id)}>
                        Kết thúc hợp đồng
                    </Button>
                )}
            </div>
        </li>
    );
};

export default ContractCard;
