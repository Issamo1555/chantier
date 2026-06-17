const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');

// GET /api/types-travaux
router.get('/', auth, async (req, res) => {
  try {
    const result = await db.query(`SELECT * FROM types_travaux WHERE actif=TRUE ORDER BY ordre ASC, nom ASC`);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur récupération types' });
  }
});

// POST /api/types-travaux
router.post('/', auth, async (req, res) => {
  try {
    const { nom, icone, couleur, description } = req.body;
    if (!nom) return res.status(400).json({ erreur: 'Nom obligatoire' });
    const result = await db.query(
      `INSERT INTO types_travaux (nom, icone, couleur, description) VALUES ($1,$2,$3,$4) RETURNING *`,
      [nom, icone || '🔧', couleur || '#6b6b67', description || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ erreur: 'Ce type existe déjà' });
    res.status(500).json({ erreur: 'Erreur création type' });
  }
});

// DELETE /api/types-travaux/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query(`UPDATE types_travaux SET actif=FALSE WHERE id=$1`, [req.params.id]);
    res.json({ message: 'Type archivé' });
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur suppression' });
  }
});

module.exports = router;
