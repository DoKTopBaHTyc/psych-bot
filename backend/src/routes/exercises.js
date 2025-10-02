const express = require('express');
const router = express.Router();
const Exercise = require('../models/Exercise');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');

router.get('/', auth, async (req, res) => {
  const exercises = await Exercise.findAll();
  res.json(exercises);
});

router.post('/', auth, role('admin'), async (req, res) => {
  const { text } = req.body;
  const ex = await Exercise.create({ text });
  res.json(ex);
});

router.put('/:id', auth, role('admin'), async (req, res) => {
  const ex = await Exercise.findByPk(req.params.id);
  if (!ex) return res.status(404).json({ error: 'not found' });
  ex.text = req.body.text || ex.text;
  await ex.save();
  res.json(ex);
});

router.delete('/:id', auth, role('admin'), async (req, res) => {
  await Exercise.destroy({ where: { id: req.params.id }});
  res.json({ ok: true });
});

module.exports = router;
