const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { recargarScheduler, ejecutarEnvios } = require('../services/horario');

// GET /api/config
router.get('/', (req, res) => {
  res.json({ ok: true, data: db.getConfig() });
});

// PUT /api/config
router.put('/', (req, res) => {
  const campos = ['mensaje_plantilla', 'horarios', 'whatsapp_token', 'whatsapp_phone_id', 'modo_demo'];
  const update = {};
  campos.forEach(c => { if (req.body[c] !== undefined) update[c] = req.body[c]; });

  const config = db.updateConfig(update);

  // Si cambiaron los horarios, recargar el scheduler
  if (update.horarios) recargarScheduler();

  res.json({ ok: true, data: config });
});

// POST /api/config/test-envio — dispara envío manual inmediato
router.post('/test-envio', async (req, res) => {
  try {
    const enviados = await ejecutarEnvios();
    res.json({ ok: true, message: `Envío completado: ${enviados} mensajes` });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// GET /api/config/logs
router.get('/logs', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  res.json({ ok: true, data: db.getLogs(limit) });
});

module.exports = router;
