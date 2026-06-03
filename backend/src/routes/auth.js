const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { auth } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, mot_de_passe } = req.body;
  if (!email || !mot_de_passe)
    return res.status(400).json({ erreur: 'Email et mot de passe requis' });

  try {
    const { rows } = await pool.query(
      'SELECT * FROM utilisateurs WHERE email = $1 AND actif = true', [email]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(mot_de_passe, user.mot_de_passe)))
      return res.status(401).json({ erreur: 'Identifiants incorrects' });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, nom: user.nom, prenom: user.prenom },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({ token, user: { id: user.id, nom: user.nom, prenom: user.prenom, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, nom, prenom, email, role FROM utilisateurs WHERE id = $1', [req.user.id]
    );
    res.json(rows[0]);
  } catch {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// POST /api/auth/changer-mdp
router.post('/changer-mdp', auth, async (req, res) => {
  const { ancien, nouveau } = req.body;
  try {
    const { rows } = await pool.query('SELECT mot_de_passe FROM utilisateurs WHERE id = $1', [req.user.id]);
    if (!(await bcrypt.compare(ancien, rows[0].mot_de_passe)))
      return res.status(400).json({ erreur: 'Ancien mot de passe incorrect' });
    const hash = await bcrypt.hash(nouveau, 10);
    await pool.query('UPDATE utilisateurs SET mot_de_passe = $1, updated_at = NOW() WHERE id = $2', [hash, req.user.id]);
    res.json({ message: 'Mot de passe mis à jour' });
  } catch {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;
