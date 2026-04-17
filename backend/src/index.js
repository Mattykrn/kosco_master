import "dotenv/config";
import express from "express";
import cors from "cors";
import { initDB } from "./db.js";
import authRoutes from "./routes/auth.js";
import productosRoutes from "./routes/productos.js";
import ventasRoutes from "./routes/ventas.js";
import stockRoutes from "./routes/stock.js";

const app = express();
const PORT = process.env.PORT || 3001;

process.env.JWT_SECRET ||= "kiosco-pos-dev-secret";

// Middleware
app.use(cors());
app.use(express.json());

// Inicializar BD
await initDB();

// Rutas
app.use("/", authRoutes);
app.use("/productos", productosRoutes);
app.use("/ventas", ventasRoutes);
app.use("/stock", stockRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`✓ Servidor iniciado en http://localhost:${PORT}`);
});
