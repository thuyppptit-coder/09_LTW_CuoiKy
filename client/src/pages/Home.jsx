import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GuestRoomsPage from "./GuestRoomsPage";

const Home = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-gray-500">
                Đang tải...
            </div>
        );
    }

    if (!user) {
        return <GuestRoomsPage />;
    }

    if (user.role === "owner") {
        return <Navigate to="/owner/buildings" replace />;
    }

    return <Navigate to="/tenant" replace />;
};

export default Home;