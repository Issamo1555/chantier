const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const router = express.Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '../../uploads/chantier');

function ensureUploadsDir() {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function sanitizeFileName(name) {
  return String(name || 'document')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 180);
}

// GET /api/planning
router.get('/', auth, async (req, res) => {
  try {
    const { lot, type_travaux } = req.query;
    let query = `
      SELECT 
        p.*, 
        v.numero as villa_numero,
        COALESCE(
          (SELECT json_agg(
            json_build_object(
              'id', a.id,
              'designation', a.designation,
              'unite', a.unite,
              'quantite', a.quantite,
              'prix_unitaire', a.prix_unitaire,
              'avancement_pct', a.avancement_pct,
              'notes', a.notes
            ) ORDER BY a.ordre ASC
          ) FROM planning_articles a WHERE a.planning_id = p.id),
          '[]'::json
        ) as articles
        ,
        COALESCE(
          (SELECT json_agg(
            json_build_object(
              'id', d.id,
              'titre', d.titre,
              'nom_fichier', d.nom_fichier,
              'mime_type', d.mime_type,
              'taille_octets', d.taille_octets,
              'type_document', d.type_document,
              'commentaire', d.commentaire,
              'created_at', d.created_at
            ) ORDER BY d.created_at DESC
          ) FROM chantier_documents d WHERE d.planning_id = p.id),
          '[]'::json
        ) as documents
      FROM planning p
      LEFT JOIN villas v ON p.villa_id = v.id
    `;
    const params = [];
    const conditions = [];
    if (lot) { conditions.push(`(p.lot = $${params.length+1} OR v.lot = $${params.length+1})`); params.push(lot); }
    if (type_travaux) { conditions.push(`p.type_travaux = $${params.length+1}`); params.push(type_travaux); }
    if (conditions.length) query += ` WHERE ${conditions.join(' AND ')}`;
    query += ` ORDER BY p.categorie ASC, p.date_debut ASC`;
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur récupération planning' });
  }
});

// POST /api/planning/:id/documents
router.post('/:id/documents', auth, async (req, res) => {
  try {
    const { nom_fichier, mime_type, data, commentaire } = req.body;
    const planningId = req.params.id;

    if (!nom_fichier || !data) {
      return res.status(400).json({ erreur: 'Fichier manquant' });
    }

    const planning = await db.query('SELECT id FROM planning WHERE id=$1', [planningId]);
    if (!planning.rows.length) return res.status(404).json({ erreur: 'Tâche non trouvée' });

    const base64 = String(data).includes(',') ? String(data).split(',').pop() : String(data);
    const buffer = Buffer.from(base64, 'base64');
    if (!buffer.length) return res.status(400).json({ erreur: 'Fichier vide' });
    if (buffer.length > 20 * 1024 * 1024) {
      return res.status(413).json({ erreur: 'Fichier trop volumineux (20 Mo max)' });
    }

    ensureUploadsDir();
    const safeName = sanitizeFileName(nom_fichier);
    const ext = path.extname(safeName);
    const storedName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, storedName), buffer);

    const isImage = String(mime_type || '').startsWith('image/');
    const result = await db.query(
      `INSERT INTO chantier_documents
       (planning_id, titre, nom_fichier, fichier_stocke, mime_type, taille_octets, type_document, commentaire, ajoute_par)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id, titre, nom_fichier, mime_type, taille_octets, type_document, commentaire, created_at`,
      [
        planningId,
        safeName,
        safeName,
        storedName,
        mime_type || null,
        buffer.length,
        isImage ? 'image' : 'document',
        commentaire || null,
        req.user.id || null,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur upload document' });
  }
});

// GET /api/planning/documents/:docId/download
router.get('/documents/:docId/download', auth, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM chantier_documents WHERE id=$1', [req.params.docId]);
    if (!result.rows.length) return res.status(404).json({ erreur: 'Document non trouvé' });

    const doc = result.rows[0];
    const filePath = path.join(uploadsDir, doc.fichier_stocke);
    if (!fs.existsSync(filePath)) return res.status(404).json({ erreur: 'Fichier introuvable' });

    res.setHeader('Content-Type', doc.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.nom_fichier)}"`);
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur téléchargement document' });
  }
});

// DELETE /api/planning/documents/:docId
router.delete('/documents/:docId', auth, async (req, res) => {
  try {
    const result = await db.query('DELETE FROM chantier_documents WHERE id=$1 RETURNING fichier_stocke', [req.params.docId]);
    if (!result.rows.length) return res.status(404).json({ erreur: 'Document non trouvé' });

    const filePath = path.join(uploadsDir, result.rows[0].fichier_stocke);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    res.json({ message: 'Document supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur suppression document' });
  }
});

// POST /api/planning
router.post('/', auth, async (req, res) => {
  try {
    const { titre, description, date_debut, date_fin, statut, villa_id, lot, categorie, type_travaux, avancement_pct } = req.body;
    if (!titre || !date_debut || !date_fin) return res.status(400).json({ erreur: 'Champs obligatoires manquants' });
    const result = await db.query(
      `INSERT INTO planning (titre, description, date_debut, date_fin, statut, villa_id, lot, categorie, type_travaux, avancement_pct) 
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [titre, description, date_debut, date_fin, statut||'a_faire', villa_id||null, lot||null, categorie||null, type_travaux||null, avancement_pct||0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur création tâche' });
  }
});

// PUT /api/planning/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const { titre, description, date_debut, date_fin, statut, villa_id, lot, categorie, type_travaux, avancement_pct } = req.body;
    const result = await db.query(
      `UPDATE planning 
       SET titre=$1, description=$2, date_debut=$3, date_fin=$4, statut=$5, villa_id=$6, lot=$7, categorie=$8, type_travaux=$9, avancement_pct=$10, updated_at=NOW()
       WHERE id=$11 RETURNING *`,
      [titre, description, date_debut, date_fin, statut, villa_id||null, lot||null, categorie||null, type_travaux||null, avancement_pct||0, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ erreur: 'Tâche non trouvée' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur modification' });
  }
});

// DELETE /api/planning/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await db.query(`DELETE FROM planning WHERE id=$1 RETURNING id`, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ erreur: 'Tâche non trouvée' });
    res.json({ message: 'Tâche supprimée' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreur: 'Erreur suppression' });
  }
});

// PUT /api/planning/:id/articles
router.put('/:id/articles', auth, async (req, res) => {
  try {
    const { articles } = req.body;
    const planning_id = req.params.id;
    
    await db.query('BEGIN');
    await db.query('DELETE FROM planning_articles WHERE planning_id=$1', [planning_id]);
    
    if (articles && articles.length > 0) {
      for (let i = 0; i < articles.length; i++) {
        const a = articles[i];
        await db.query(
          `INSERT INTO planning_articles (planning_id, designation, unite, quantite, prix_unitaire, avancement_pct, notes, ordre)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [planning_id, a.designation, a.unite, a.quantite||null, a.prix_unitaire||null, a.avancement_pct||0, a.notes||null, i*10]
        );
      }
    }
    
    await db.query('COMMIT');
    res.json({ message: 'Articles synchronisés' });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ erreur: 'Erreur synchronisation articles' });
  }
});

module.exports = router;
