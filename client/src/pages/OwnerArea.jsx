import { Outlet } from "react-router-dom";

const OwnerArea = () => (
    <section className="desktop-fit:flex desktop-fit:min-h-0 desktop-fit:flex-1 desktop-fit:flex-col">
        <Outlet />
    </section>
);

export default OwnerArea;
