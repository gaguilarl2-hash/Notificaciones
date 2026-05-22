# NotifISP — Sistema de Recordatorios de Pago vía WhatsApp

Sistema para enviar recordatorios automáticos de pago a clientes de un ISP mediante WhatsApp Business API.

## 🚀 Instalación y ejecución

```bash
npm install
cp .env.example .env
npm run dev
```

Abrir http://localhost:3000

---

## 🏗️ Estructura

```
notificaciones/
├── src/
│   ├── app.js              # Servidor Express principal
│   ├── db/
│   │   └── database.js     # Capa de datos (JSON file, reemplazable por MySQL/CRM)
│   ├── routes/
│   │   ├── clientes.js     # CRUD clientes + importación CRM
│   │   ├── config.js       # Configuración + logs + envío manual
│   │   └── webhook.js      # Webhook WhatsApp (mensajes entrantes)
│   └── services/
│       ├── whatsapp.js     # Envío via WhatsApp API + modo demo
│       └── horario.js      # Scheduler con node-cron
├── public/
│   └── index.html          # Dashboard frontend (vanilla JS)
├── data/
│   └── db.json             # Base de datos (auto-generada)
├── .env.example
└── package.json
```

---

## 🔌 Integración con CRM

**Punto de integración:** `src/routes/clientes.js` → `POST /api/clientes/importar/crm`

Para conectar tu CRM real, reemplaza el bloque indicado con:

```javascript
// Opción 1: REST API del CRM
const { data } = await axios.get(process.env.CRM_URL + '/clientes', {
  headers: { 'Authorization': `Bearer ${process.env.CRM_API_KEY}` }
});
clientesCRM = data.map(c => ({
  nombre: c.full_name,
  telefono: c.phone,
  saldo: c.balance,
  fecha_factura: c.due_date
}));

// Opción 2: MySQL directo
const [rows] = await mysql.query('SELECT * FROM clientes WHERE saldo > 0');
clientesCRM = rows;
```

---

## 📱 WhatsApp Business API (Meta)

1. Crear app en https://developers.facebook.com/
2. Activar WhatsApp Business API
3. Obtener **Phone Number ID** y **Access Token**
4. Configurar webhook URL: `https://tu-dominio.com/api/webhook`
5. Verify Token: el mismo que en `.env` (`WHATSAPP_VERIFY_TOKEN`)
6. En el dashboard: **Configuración → desactivar Modo Demo**

### Respuestas del cliente
- `STOP` / `CANCELAR` / `NO` → opt-out automático
- `AYUDA` / `HELP` → respuesta de soporte

---

## 🛣️ API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /api/clientes | Listar clientes |
| POST | /api/clientes | Crear cliente |
| PUT | /api/clientes/:id | Editar cliente |
| DELETE | /api/clientes/:id | Eliminar cliente |
| POST | /api/clientes/importar/crm | Importar desde CRM |
| GET | /api/config | Obtener configuración |
| PUT | /api/config | Actualizar configuración |
| POST | /api/config/test-envio | Envío manual inmediato |
| GET | /api/config/logs | Historial de envíos |
| GET | /api/webhook | Verificación Meta |
| POST | /api/webhook | Mensajes entrantes |
| POST | /api/webhook/enviar-individual | Enviar a un cliente |
| POST | /api/webhook/simular-respuesta | Simular respuesta (demo) |

---

## ✅ Funcionalidades

- ✅ Dashboard con estadísticas en tiempo real
- ✅ CRUD completo de clientes
- ✅ Importación desde CRM (simulada, conectable)
- ✅ Mensaje personalizable con variables {nombre} {saldo} {fecha}
- ✅ Múltiples horarios de envío configurables
- ✅ Modo Demo (sin envíos reales) y Modo Producción
- ✅ Opt-out por respuesta STOP del cliente
- ✅ Historial de todos los envíos
- ✅ Envío individual y masivo manual
- ✅ WhatsApp Business API (Meta Cloud API)
