# 🏪 COMO USAR - GUÍA SIMPLE

## PRIMER USO (solo una vez)

### Windows
1. Haz doble click en `INSTALAR.bat`
2. Espera que termine (instala todo)
3. Lee las instrucciones al final

### Mac/Linux
1. Abre terminal
2. `cd` a la carpeta kiosco
3. `chmod +x INSTALAR.sh`
4. `./INSTALAR.sh`
5. Lee las instrucciones al final

---

## CADA VEZ QUE QUIERAS USAR EL SISTEMA

### Windows
Simplemente busca el archivo **`INICIAR_KIOSCO.bat`** (ubicado en esta misma carpeta principal) y dale doble clic.
- Esto encenderá los motores automáticamente por detrás y abrirá tu navegador predeterminado (como Chrome).

### Mac/Linux
1. Abre tu terminal.
2. Ingresa a la carpeta del kiosco.
3. Ejecuta `./INICIAR_KIOSCO.sh`
- Mantén la consola abierta y el navegador se lanzará automáticamente.

---

## USUARIOS DE PRUEBA

```
👤 Cajero
Usuario: cajero1
Contraseña: 1234

👤 Supervisor
Usuario: supervisor
Contraseña: 4321

👤 Administrador
Usuario: admin
Contraseña: admin123
```

---

## VENTAS (Cajero)

1. **Escanea código de barras** pispando con tu pistola en la barra de búsqueda principal.
2. **Confirma la Cantidad**: Una ventana saldrá de inmediato de forma automatizada pidiendo la cantidad a cobrar. Tan solo oprime el número (ej: 2) en tu teclado y presiona la tecla `Enter`. (Si solo llevas una unidad, un doble click a la pistola hará el ingreso del 1 automáticamente).
3. **El producto se agregará a tu tabla (carrito)**.
3. **Botón COBRAR**
4. **Elige método de pago**
   - Efectivo
   - Tarjeta
   - Mixto
5. ✅ **Venta registrada**
   - Se muestra ticket en pantalla

---

## REPONER STOCK (Supervisor/Admin)

1. **Escanea el producto a reponer**: En el recuadro de buscar, apunta tu pistola al embalaje y lee el código.
2. **El sistema autoseleccionará** toda la información del producto de forma mágica y el cursor saltará a tu caja inferior de número para que no tengas que usar el mouse ni una sola vez.
3. **Ingresa la cantidad que ingresa** al stock local (cajas entrantes, etc).
4. **Presiona Enter** (o pulsa "Actualizar Stock").
5. ✅ **Stock actualizado**

---

## PROBLEMAS COMUNES

| Problema | Solución |
|---|---|
| "No puedo conectar" | ¿Backend está running? Ver terminal 1 |
| "Producto no funciona" | Código mal. Verifica en cargar productos |
| "Se reinicia todo" | Normal. Solo guardado si presionaste COBRAR |
| "La página está en blanco" | Abre F12 → mira errores → toma screenshot |

---

## NOTAS IMPORTANTES

✅ Todos los datos **se guardan en SQLite automáticamente**

✅ Puedes cerrar y abrir sin perder información

✅ Los usuarios, productos, ventas **quedan registrados**

✅ La BD está en: `backend/db/kiosco.db`

---

## CONTACTO

¿Algo que no funciona?
- Mira la terminal (errores en backend)
- Abre F12 en navegador → Console (errores en frontend)
- Revisa `MANUAL_TECNICO.md` para help más detallado

---

**¡Listo! El kiosco está operativo.**
