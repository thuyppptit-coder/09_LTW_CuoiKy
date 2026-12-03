import { useAuth } from "../context/AuthContext";
import GuestRoomsPage from "./GuestRoomsPage";
import Spinner from "../components/Spinner";

const Home = () => {
    const { loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Spinner />
            </div>
        );
    }

    return <GuestRoomsPage />;
};

export default Home;
