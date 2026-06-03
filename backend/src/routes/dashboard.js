const express = require('express');
const pool = require('../config/db');
const { auth } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard — statistiques globales
router.get('/', auth, async (req, res) => {
  try {
    const [goStats, fluidesStats, elecStats, pbStats, recentActivity] = await Promise.all([
      // Avancement moyen GO par villa
      pool.query(`
        SELECT v.numero, v.lot,
               ROUND(COALESCE(AVG(a.pourcentage),0),1) AS avg
        FROM villas v
        LEFT JOIN avancement_go a ON a.villa_id = v.id
        GROUP BY v.id ORDER BY v.numero
      `),
      // Avancement moyen fluides
      pool.query(`
        SELECT v.numero,
               ROUND(COALESCE(AVG(a.pourcentage),0),1) AS avg
        FROM villas v
        LEFT JOIN avancement_fluides a ON a.villa_id = v.id
        GROUP BY v.id ORDER BY v.numero
      `),
      // Avancement moyen électricité
      pool.query(`
        SELECT v.numero,
               ROUND(COALESCE(AVG(a.pourcentage),0),1) AS avg
        FROM villas v
        JOIN avancement_elec a ON a.villa_id = v.id
        GROUP BY v.id ORDER BY v.numero
      `),
      // Problèmes ouverts
      pool.query(`
        SELECT statut, priorite, COUNT(*) AS nb
        FROM problemes GROUP BY statut, priorite
      `),
      // Activité récente (10 dernières saisies)
      pool.query(`
        SELECT h.created_at, h.table_cible, h.nouvelles_valeurs,
               v.numero AS villa_numero,
               u.prenom || ' ' || u.nom AS utilisateur
        FROM historique h
        LEFT JOIN villas v ON v.id = h.villa_id
        LEFT JOIN utilisateurs u ON u.id = h.utilisateur_id
        ORDER BY h.created_at DESC LIMIT 10
      `)
    ]);

    // Calculs synthèse
    const goAvgs = goStats.rows.map(r => parseFloat(r.avg));
    const globalGO = goAvgs.length ? (goAvgs.reduce((a,b)=>a+b,0)/goAvgs.length).toFixed(1) : 0;

    res.json({
      go: {
        global: parseFloat(globalGO),
        villas: goStats.rows,
        terminees: goAvgs.filter(a => a >= 90).length,
        en_cours: goAvgs.filter(a => a >= 50 && a < 90).length,
        demarrees: goAvgs.filter(a => a > 0 && a < 50).length,
        non_demarrees: goAvgs.filter(a => a === 0).length,
      },
      fluides: { villas: fluidesStats.rows },
      elec: { villas: elecStats.rows },
      problemes: pbStats.rows,
      activite_recente: recentActivity.rows,
    });
  } catch (err) {
    res.status(500).json({ erreur: 'Erreur serveur', detail: err.message });
  }
});

module.exports = router;
