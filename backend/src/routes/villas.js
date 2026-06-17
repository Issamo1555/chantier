const express = require('express');
const pool = require('../config/db');
const { auth } = require('../middleware/auth');

const router = express.Router();

// GET /api/villas - liste toutes les villas avec avancement global
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        v.id, v.numero, v.type_villa, v.lot, v.statut, v.notes,
        ROUND(COALESCE(AVG(ag.pourcentage),0),1) AS avg_go,
        ROUND(COALESCE(AVG(af.pourcentage),0),1) AS avg_fluides,
        ROUND(COALESCE(AVG(ae.pourcentage),0),1) AS avg_elec,
        ROUND(COALESCE(AVG(asec.pourcentage),0),1) AS avg_secondaire,
        ROUND(COALESCE(AVG(aext.pourcentage),0),1) AS avg_exterieurs
      FROM villas v
      LEFT JOIN avancement_go ag ON ag.villa_id = v.id
      LEFT JOIN avancement_fluides af ON af.villa_id = v.id
      LEFT JOIN avancement_elec ae ON ae.villa_id = v.id
      LEFT JOIN avancement_secondaire asec ON asec.villa_id = v.id
      LEFT JOIN avancement_exterieurs aext ON aext.villa_id = v.id
      GROUP BY v.id
      ORDER BY v.numero
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur', detail: err.message });
  }
});

// GET /api/villas/:id/detail - détail complet d'une villa
router.get('/:id/detail', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const [villaRes, goRes, fluidesRes, elecRes, secondaireRes, exterieursRes, pbRes] = await Promise.all([
      pool.query('SELECT * FROM villas WHERE id = $1', [id]),
      pool.query(`
        SELECT t.code, t.nom, t.ordre, COALESCE(a.pourcentage,0) AS pourcentage, a.observation, a.updated_at,
               u.prenom || ' ' || u.nom AS saisi_par
        FROM taches_go t
        LEFT JOIN avancement_go a ON a.tache_id = t.id AND a.villa_id = $1
        LEFT JOIN utilisateurs u ON u.id = a.saisi_par
        ORDER BY t.ordre`, [id]),
      pool.query(`
        SELECT t.code, t.nom, t.lot, t.ordre, COALESCE(a.pourcentage,0) AS pourcentage, a.observation, a.updated_at
        FROM taches_fluides t
        LEFT JOIN avancement_fluides a ON a.tache_id = t.id AND a.villa_id = $1
        ORDER BY t.lot, t.ordre`, [id]),
      pool.query(`
        SELECT t.code, t.nom, t.ordre, COALESCE(a.pourcentage,0) AS pourcentage, a.observation, a.updated_at
        FROM taches_elec t
        LEFT JOIN avancement_elec a ON a.tache_id = t.id AND a.villa_id = $1
        ORDER BY t.ordre`, [id]),
      pool.query(`
        SELECT t.code, t.nom, t.ordre, COALESCE(a.pourcentage,0) AS pourcentage, a.observation, a.updated_at
        FROM taches_secondaire t
        LEFT JOIN avancement_secondaire a ON a.tache_id = t.id AND a.villa_id = $1
        ORDER BY t.ordre`, [id]),
      pool.query(`
        SELECT t.code, t.nom, t.ordre, COALESCE(a.pourcentage,0) AS pourcentage, a.observation, a.updated_at
        FROM taches_exterieurs t
        LEFT JOIN avancement_exterieurs a ON a.tache_id = t.id AND a.villa_id = $1
        ORDER BY t.ordre`, [id]),
      pool.query(`
        SELECT p.*, u.prenom || ' ' || u.nom AS signale_par_nom
        FROM problemes p
        LEFT JOIN utilisateurs u ON u.id = p.signale_par
        WHERE p.villa_id = $1
        ORDER BY p.created_at DESC`, [id])
    ]);
    if (!villaRes.rows[0]) return res.status(404).json({ erreur: 'Villa non trouvée' });
    res.json({
      villa: villaRes.rows[0],
      go: goRes.rows,
      fluides: fluidesRes.rows,
      elec: elecRes.rows,
      secondaire: secondaireRes.rows,
      exterieurs: exterieursRes.rows,
      problemes: pbRes.rows
    });
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur', detail: err.message });
  }
});

// PUT /api/villas/:id/notes
router.put('/:id/notes', auth, async (req, res) => {
  const { notes, statut } = req.body;
  try {
    const { rows } = await pool.query(
      'UPDATE villas SET notes = $1, statut = $2 WHERE id = $3 RETURNING *',
      [notes, statut, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;
