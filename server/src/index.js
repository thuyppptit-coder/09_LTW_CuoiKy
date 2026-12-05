import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import { ensureDefaultImages } from "./seed/defaultImages.js";
import authRoutes from "./routes/authRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import repairRoutes from "./routes/repairRoutes.js";
import tenantRoutes from "./routes/tenantRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import tenantInvoiceRoutes from "./routes/tenantInvoiceRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import buildingRoutes from "./routes/buildingRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import contractRoutes from "./routes/contractRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import userRoutes from "./routes/user.routes.js";
import nonRenewalRoutes from "./routes/nonRenewalRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { validateNonRenewalConfig } from "./controllers/nonRenewalController.js";
import {
    runNonRenewalDailyJob,
    startNonRenewalCronJob,
} from "./jobs/nonRenewalJob.js";

dotenv.config();

try {
    validateNonRenewalConfig();
} catch (error) {
    console.error("[ConfigError]", error.message);
    process.exit(1);
}

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});
app.use("/api/auth", authRoutes);
app.use("/api/repairs", repairRoutes);
app.use("/api/tenant", tenantRoutes);
app.use("/api/invoices", invoiceRoutes); // C (chủ trọ) đứng trước
app.use("/api/invoices", tenantInvoiceRoutes); // A (người thuê: /mine, /:id) đứng sau
app.use("/api/stats", statsRoutes);

app.use("/api/buildings", buildingRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/contracts", contractRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/users", userRoutes);
app.use("/api/non-renewal-requests", nonRenewalRoutes);
app.use("/api/notifications", notificationRoutes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
    await User.updateMany(
        { role: "owner", name: /^chủ trọ demo$/i },
        { $set: { name: "Chủ trọ" } }
    );
    await ensureDefaultImages();
    try {
        await runNonRenewalDailyJob();
    } catch (error) {
        // Chỉ ghi log: lỗi của tác vụ phụ không được làm sập cả server (cron sẽ chạy lại)
        console.error("Không thể chạy tác vụ hợp đồng không gia hạn:", error);
    }
    startNonRenewalCronJob();
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});