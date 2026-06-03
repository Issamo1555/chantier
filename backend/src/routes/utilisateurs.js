const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { auth, roles } = require('../middleware/auth');

const router = express.Router();

// GET /api/utilisateurs
router.get('/', auth, roles('admin','conducteur'), async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, nom, prenom, email, role, actif, created_at FROM utilisateurs ORDER BY nom'
  );
  res.json(rows);
});

// POST /api/utilisateurs
router.post('/', auth, roles('admin'), async (req, res) => {
  const { nom, prenom, email, mot_de_passe, role } = req.body;
  if (!nom || !prenom || !email || !mot_de_passe || !role)
    return res.status(400).json({ erreur: 'Tous les champs sont requis' });
  try {
    const hash = await bcrypt.hash(mot_de_passe, 10);
    const { rows } = await pool.query(
      'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES ($1,$2,$3,$4,$5) RETURNING id,nom,prenom,email,role',
      [nom, prenom, email, hash, role]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ erreur: 'Email déjà utilisé' });
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// PUT /api/utilisateurs/:id
router.put('/:id', auth, roles('admin'), async (req, res) => {
  const { nom, prenom, role, actif } = req.body;
  try {
    const { rows } = await pool.query(
      'UPDATE utilisateurs SET nom=$1, prenom=$2, role=$3, actif=$4, updated_at=NOW() WHERE id=$5 RETURNING id,nom,prenom,email,role,actif',
      [nom, prenom, role, actif, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;
