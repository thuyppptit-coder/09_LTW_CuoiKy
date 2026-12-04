import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import RoomDetailView from "../components/RoomDetailView";

const RoomDetail = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const { data, loading, error } = useFetch(`/rooms/${id}`);

    if (loading) return <Spinner />;
    if (error || !data?.data) {
        return (
            <div className="rounded-2xl bg-cream-card p-6 dark:bg-slate-900">
                <p className="mb-4 text-sm text-rose-700 dark:text-rose-300">
                    {error || "Không tìm thấy phòng."}
                </p>
                <Link
                    to="/"
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                >
                    <ArrowLeft className="h-4 w-4" /> Về trang chủ
                </Link>
            </div>
        );
    }

    const room = data.data;
    const backTo =
        user?.role === "owner"
            ? "/owner/buildings"
            : room.buildingId?._id
                ? `/buildings/${room.buildingId._id}`
                : "/rooms";

    return (
        <div className="space-y-5">
            <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-emerald-400"
            >
                <ArrowLeft className="h-4 w-4" />
                <span>
                    {user?.role === "owner"
                        ? "Quay lại quản lý dãy trọ"
                        : room.buildingId?.name
                            ? `Quay lại ${room.buildingId.name}`
                            : "Quay lại danh sách phòng"}
                </span>
            </Link>

            <RoomDetailView room={room} showActions={user?.role !== "owner"} />
        </div>
    );
};

export default RoomDetail;
