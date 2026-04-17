import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { dbGet } from "../db.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "kiosco-pos-dev-secret";

router.post("/login", async (req, res) => {
  try {
    const { usuario, contrasena } = req.body;

    if (!usuario || !contrasena) {
      return res.status(400).json({ error: "Usuario y contraseña requeridos" });
    }

    const usuarioDb = await dbGet(
      "SELECT id, usuario, contrasena_hash, rol FROM usuarios WHERE usuario = ? AND activo = 1",
      [usuario],
    );

    if (!usuarioDb) {
      return res
        .status(401)
        .json({ error: "Usuario o contraseña incorrectos" });
    }

    const esValido = await bcrypt.compare(
      contrasena,
      usuarioDb.contrasena_hash,
    );

    if (!esValido) {
      return res
        .status(401)
        .json({ error: "Usuario o contraseña incorrectos" });
    }

    const token = jwt.sign(
      { id: usuarioDb.id, usuario: usuarioDb.usuario, rol: usuarioDb.rol },
      JWT_SECRET,
      { expiresIn: "24h" },
    );

    res.json({
      token,
      usuario: {
        id: usuarioDb.id,
        usuario: usuarioDb.usuario,
        rol: usuarioDb.rol,
      },
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ error: "Error en servidor" });
  }
});

export default router;
