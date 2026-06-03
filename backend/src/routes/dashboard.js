const express = require('express');
const pool = require('../config/db');
const { auth } = require('../middleware/auth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const router = express.Router();

// GET /api/dashboard/recommandations — Analyse IA
router.get('/recommandations', auth, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'votre_cle_api_gemini_ici') {
      return res.status(400).json({ erreur: 'Clé API Gemini non configurée dans le fichier .env' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    // 1. Récupérer les données globales
    const [goStats, pbStats] = await Promise.all([
      pool.query(`
        SELECT v.numero, ROUND(COALESCE(AVG(a.pourcentage),0),1) AS avg
        FROM villas v LEFT JOIN avancement_go a ON a.villa_id = v.id
        GROUP BY v.id ORDER BY v.numero
      `),
      pool.query(`
        SELECT p.titre, p.description, p.priorite, v.numero AS villa_numero
        FROM problemes p
        LEFT JOIN villas v ON p.villa_id = v.id
        WHERE p.statut = 'ouvert'
      `)
    ]);

    const goAvgs = goStats.rows.map(r => parseFloat(r.avg));
    const globalGO = goAvgs.length ? (goAvgs.reduce((a,b)=>a+b,0)/goAvgs.length).toFixed(1) : 0;
    
    // Villas en retard (celles qui ont moins de 50%)
    const enRetard = goStats.rows.filter(r => parseFloat(r.avg) < 50 && parseFloat(r.avg) > 0);
    const pbOuverts = pbStats.rows;

    // 2. Construire le prompt
    const prompt = `
En tant qu'expert en gestion de chantier de construction de villas, analyse ces données actuelles du projet :
- Avancement global Gros Œuvre : ${globalGO}%
- Villas en retard ou peu avancées (<50%) : ${enRetard.map(v => 'V' + v.numero + ' (' + v.avg + '%)').join(', ') || 'Aucune'}

Obstacles signalés sur le chantier :
${pbOuverts.length > 0 ? pbOuverts.map(p => `- [Priorité ${p.priorite.toUpperCase()}] ${p.villa_numero ? 'Villa ' + p.villa_numero : 'Général'} : ${p.titre} (${p.description || 'pas de description'})`).join('\n') : 'Aucun problème ouvert.'}

Génère un court rapport (3 à 4 points) avec des recommandations concrètes et des points d'amélioration pour le chef de chantier. 
Sois direct, professionnel et concis. Ne fais pas de longue introduction. Utilise le format Markdown avec des emojis appropriés.
    `;

    // 3. Appeler Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
    const result = await model.generateContent(prompt);
    
    res.json({ recommandations: result.response.text() });
  } catch (err) {
    console.error('Erreur IA:', err);
    res.status(500).json({ erreur: 'Erreur lors de la génération des recommandations', detail: err.message });
  }
});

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
