const express = require('express');
const router = express.Router();
const { procesarRespuesta, enviarMensaje } = require('../services/whatsapp');
const db = require('../db/database');

/**
 * GET /api/webhook — verificación de Meta (WhatsApp Business API)
 * Meta llama este endpoint para verificar el webhook con un token
 */
router.get('/', (req, res) => {
  const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'mi_token_verificacion';

  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('[Webhook] Verificación exitosa');
    return res.status(200).send(challenge);
  }

  res.sendStatus(403);
});

/**
 * POST /api/webhook — mensajes entrantes de WhatsApp
 * Meta envía aquí cuando un cliente responde
 */
router.post('/', (req, res) => {
  const body = req.body;

  if (body.object === 'whatsapp_business_account') {
    body.entry?.forEach(entry => {
      entry.changes?.forEach(change => {
        const value = change.value;
        value.messages?.forEach(msg => {
          if (msg.type === 'text') {
            const telefono = msg.from;
            const texto = msg.text.body;
            console.log(`[Webhook] Mensaje de ${telefono}: ${texto}`);
            procesarRespuesta(telefono, texto);
          }
        });
      });
    });
    res.sendStatus(200);
  } else {
    res.sendStatus(404);
  }
});

/**
 * POST /api/webhook/simular-respuesta — simula que un cliente respondió STOP
 * (útil para demo/pruebas)
 */
router.post('/simular-respuesta', (req, res) => {
  const { telefono, mensaje } = req.body;
  if (!telefono || !mensaje) {
    return res.status(400).json({ ok: false, error: 'telefono y mensaje requeridos' });
  }

  const resultado = procesarRespuesta(telefono, mensaje);
  res.json({ ok: true, data: resultado });
});

/**
 * POST /api/webhook/enviar-individual — envía mensaje a un cliente específico
 */
router.post('/enviar-individual', async (req, res) => {
  const { cliente_id } = req.body;
  const cliente = db.getClienteById(cliente_id);

  if (!cliente) return res.status(404).json({ ok: false, error: 'Cliente no encontrado' });
  if (!cliente.activo) return res.status(400).json({ ok: false, error: 'Cliente inactivo (opt-out)' });

  try {
    const result = await enviarMensaje(cliente);
    res.json({ ok: true, data: result });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

module.exports = router;
