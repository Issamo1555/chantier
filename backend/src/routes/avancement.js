const express = require('express');
const pool = require('../config/db');
const { auth, roles } = require('../middleware/auth');

const router = express.Router();

const TABLES = {
  go: { table: 'avancement_go', taches: 'taches_go' },
  fluides: { table: 'avancement_fluides', taches: 'taches_fluides' },
  elec: { table: 'avancement_elec', taches: 'taches_elec' },
  secondaire: { table: 'avancement_secondaire', taches: 'taches_secondaire' },
  exterieurs: { table: 'avancement_exterieurs', taches: 'taches_exterieurs' },
};

// GET /api/avancement/:corps — tableau complet d'un corps d'état
router.get('/:corps', auth, async (req, res) => {
  const cfg = TABLES[req.params.corps];
  if (!cfg) return res.status(400).json({ erreur: 'Corps d\'état invalide' });

  try {
    const { rows } = await pool.query(`
      SELECT
        v.numero AS villa,
        v.type_villa,
        v.lot,
        t.code AS tache_code,
        t.nom  AS tache_nom,
        t.ordre,
        COALESCE(a.pourcentage, 0) AS pourcentage,
        a.observation,
        a.updated_at,
        u.prenom || ' ' || u.nom AS saisi_par
      FROM villas v
      CROSS JOIN ${cfg.taches} t
      LEFT JOIN ${cfg.table} a ON a.villa_id = v.id AND a.tache_id = t.id
      LEFT JOIN utilisateurs u ON u.id = a.saisi_par
      ORDER BY v.numero, t.ordre
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur', detail: err.message });
  }
});

// POST /api/avancement/:corps — saisie ou mise à jour d'un avancement
router.post('/:corps', auth, roles('admin','conducteur','chef_chantier'), async (req, res) => {
  const cfg = TABLES[req.params.corps];
  if (!cfg) return res.status(400).json({ erreur: 'Corps d\'état invalide' });

  const { villa_numero, tache_code, pourcentage, observation } = req.body;

  if (pourcentage === undefined || pourcentage < 0 || pourcentage > 100)
    return res.status(400).json({ erreur: 'Pourcentage invalide (0-100)' });

  try {
    // Résoudre IDs
    const villaRes = await pool.query('SELECT id FROM villas WHERE numero = $1', [villa_numero]);
    if (!villaRes.rows[0]) return res.status(404).json({ erreur: 'Villa non trouvée' });
    const tacheRes = await pool.query(`SELECT id FROM ${cfg.taches} WHERE code = $1`, [tache_code]);
    if (!tacheRes.rows[0]) return res.status(404).json({ erreur: 'Tâche non trouvée' });

    const villa_id = villaRes.rows[0].id;
    const tache_id = tacheRes.rows[0].id;

    // Sauvegarder ancienne valeur dans historique
    const ancien = await pool.query(
      `SELECT pourcentage, observation FROM ${cfg.table} WHERE villa_id = $1 AND tache_id = $2`,
      [villa_id, tache_id]
    );

    // Upsert
    const { rows } = await pool.query(`
      INSERT INTO ${cfg.table} (villa_id, tache_id, pourcentage, observation, saisi_par, date_saisie, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      ON CONFLICT (villa_id, tache_id)
      DO UPDATE SET pourcentage = $3, observation = $4, saisi_par = $5, updated_at = NOW()
      RETURNING *
    `, [villa_id, tache_id, pourcentage, observation || null, req.user.id]);

    // Historique
    await pool.query(`
      INSERT INTO historique (table_cible, enregistrement_id, villa_id, action, anciennes_valeurs, nouvelles_valeurs, utilisateur_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [
      cfg.table, rows[0].id, villa_id,
      ancien.rows[0] ? 'UPDATE' : 'INSERT',
      ancien.rows[0] ? JSON.stringify(ancien.rows[0]) : null,
      JSON.stringify({ pourcentage, observation }),
      req.user.id
    ]);

    res.json({ message: 'Avancement enregistré', data: rows[0] });
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur', detail: err.message });
  }
});

// POST /api/avancement/:corps/bulk — saisie en lot (plusieurs tâches d'une villa)
router.post('/:corps/bulk', auth, roles('admin','conducteur','chef_chantier'), async (req, res) => {
  const cfg = TABLES[req.params.corps];
  if (!cfg) return res.status(400).json({ erreur: 'Corps d\'état invalide' });

  const { villa_numero, taches } = req.body;
  // taches = [{ tache_code, pourcentage, observation }]

  try {
    const villaRes = await pool.query('SELECT id FROM villas WHERE numero = $1', [villa_numero]);
    if (!villaRes.rows[0]) return res.status(404).json({ erreur: 'Villa non trouvée' });
    const villa_id = villaRes.rows[0].id;

    const results = [];
    for (const t of taches) {
      const tacheRes = await pool.query(`SELECT id FROM ${cfg.taches} WHERE code = $1`, [t.tache_code]);
      if (!tacheRes.rows[0]) continue;
      const tache_id = tacheRes.rows[0].id;
      const { rows } = await pool.query(`
        INSERT INTO ${cfg.table} (villa_id, tache_id, pourcentage, observation, saisi_par, date_saisie, updated_at)
        VALUES ($1,$2,$3,$4,$5,NOW(),NOW())
        ON CONFLICT (villa_id, tache_id)
        DO UPDATE SET pourcentage=$3, observation=$4, saisi_par=$5, updated_at=NOW()
        RETURNING *
      `, [villa_id, tache_id, t.pourcentage, t.observation || null, req.user.id]);
      results.push(rows[0]);
    }
    res.json({ message: `${results.length} avancements enregistrés`, data: results });
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur', detail: err.message });
  }
});

module.exports = router;
