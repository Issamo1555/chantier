const express = require('express');
const pool = require('../config/db');
const { auth, roles } = require('../middleware/auth');

const router = express.Router();

// GET /api/problemes
router.get('/', auth, async (req, res) => {
  const { statut, corps_etat } = req.query;
  let where = [];
  let params = [];
  if (statut) { params.push(statut); where.push(`p.statut = $${params.length}`); }
  if (corps_etat) { params.push(corps_etat); where.push(`p.corps_etat = $${params.length}`); }
  const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

  try {
    const { rows } = await pool.query(`
      SELECT p.*, v.numero AS villa_numero,
             u.prenom || ' ' || u.nom AS signale_par_nom
      FROM problemes p
      LEFT JOIN villas v ON v.id = p.villa_id
      LEFT JOIN utilisateurs u ON u.id = p.signale_par
      ${whereClause}
      ORDER BY CASE p.priorite WHEN 'critique' THEN 1 WHEN 'haute' THEN 2 WHEN 'normale' THEN 3 ELSE 4 END,
               p.created_at DESC
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// POST /api/problemes
router.post('/', auth, async (req, res) => {
  const { villa_numero, corps_etat, titre, description, solution, priorite } = req.body;
  if (!titre || !corps_etat) return res.status(400).json({ erreur: 'Titre et corps d\'état requis' });
  try {
    let villa_id = null;
    if (villa_numero) {
      const v = await pool.query('SELECT id FROM villas WHERE numero = $1', [villa_numero]);
      villa_id = v.rows[0]?.id || null;
    }
    const { rows } = await pool.query(`
      INSERT INTO problemes (villa_id, corps_etat, titre, description, solution, priorite, statut, signale_par)
      VALUES ($1,$2,$3,$4,$5,$6,'ouvert',$7) RETURNING *
    `, [villa_id, corps_etat, titre, description, solution, priorite || 'normale', req.user.id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// PUT /api/problemes/:id
router.put('/:id', auth, roles('admin','conducteur'), async (req, res) => {
  const { titre, description, solution, decision, statut, priorite } = req.body;
  try {
    const extra = statut === 'resolu'
      ? ', resolu_par = $7, date_resolution = NOW()'
      : '';
    const params = [titre, description, solution, decision, statut, priorite, req.user.id, req.params.id];
    const { rows } = await pool.query(`
      UPDATE problemes
      SET titre=$1, description=$2, solution=$3, decision=$4, statut=$5, priorite=$6, updated_at=NOW()${extra}
      WHERE id=$8 RETURNING *
    `, params);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;
