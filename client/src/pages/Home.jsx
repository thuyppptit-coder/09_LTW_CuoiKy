import { useAuth } from "../context/AuthContext";
import GuestLandingPage from "./GuestLandingPage";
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

    return <GuestLandingPage />;
};

export default Home;
