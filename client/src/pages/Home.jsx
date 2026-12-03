import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GuestRoomsPage from "./GuestRoomsPage";
import Spinner from "../components/Spinner";

const Home = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Spinner />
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
