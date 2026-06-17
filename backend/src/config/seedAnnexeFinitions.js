const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'chantier_palmeraie',
  user: process.env.DB_USER || 'chantier_user',
  password: process.env.DB_PASSWORD,
});

const tasks = [
  {
    titre: 'Prix N°1 - Revêtements sols, murs, plinthes, parquet et marbre Villa T7 Bis',
    date_debut: '2026-06-17',
    date_fin: '2026-06-28',
    totalValeur: 9999.99,
    totalMontant: 135335.50,
    articles: [
      ['Revêtements des sols du salon-séjour-hall étage en carreaux céramiques 60x120 suivant témoin', 100, 2347.57, 31771.00],
      ['Préparation support - Chape en ciment', 20, 469.51, 6354.20],
      ['Fourniture carreaux', 25, 586.89, 7942.75],
      ['Pose carreaux', 35, 821.65, 11119.85],
      ['Pose plinthes', 10, 234.76, 3177.10],
      ['Finitions carreaux', 10, 234.76, 3177.10],
      ['Marbre Emperador light poli y/c plinthe pour escalier', 100, 2172.38, 29400.00],
      ['Préparation support - Chape', 10, 217.24, 2940.00],
      ['Fourniture dalles de marbre découpés', 20, 434.48, 5880.00],
      ['Pose dalles de marbre', 30, 651.71, 8820.00],
      ['Pose plinthes marbre', 20, 434.48, 5880.00],
      ['Finitions marbre', 20, 434.48, 5880.00],
      ['Revêtements des murs des salles de bain en carreaux céramiques 60x120 suivant témoin', 100, 1390.32, 18816.00],
      ['Préparation support - Dressage', 25, 347.58, 4704.00],
      ['Fourniture carreaux murs', 30, 417.10, 5644.80],
      ['Pose carreaux murs', 35, 486.61, 6585.60],
      ['Finitions carreaux murs', 10, 139.03, 1881.60],
      ['Revêtement de sol en parquet stratifié suivant témoin', 100, 1649.23, 22320.00],
      ['Préparation support - Chape parquet', 25, 412.31, 5580.00],
      ['Fourniture parquet', 20, 329.85, 4464.00],
      ['Pose parquet', 35, 577.23, 7812.00],
      ['Pose plinthe parquet', 10, 164.92, 2232.00],
      ['Finitions parquet', 10, 164.92, 2232.00],
      ['Revêtement de sol en carreaux de Gres cérame mat anti-dérapante 60x60 pour cuisine et annexe', 100, 376.84, 5100.00],
      ['Préparation support - Chape en ciment cuisine/annexe', 20, 75.37, 1020.00],
      ['Fourniture carreaux cuisine/annexe', 25, 94.21, 1275.00],
      ['Pose carreaux cuisine/annexe', 35, 131.89, 1785.00],
      ['Pose plinthes cuisine/annexe', 10, 37.68, 510.00],
      ['Finitions carreaux cuisine/annexe', 10, 37.68, 510.00],
      ['Revêtement de sol en carreaux de Gres cérame mat anti-dérapante 60x120 pour salles de bain étage', 100, 295.56, 4000.00],
      ['Préparation support - Chape en ciment salles de bain', 20, 59.11, 800.00],
      ['Fourniture carreaux salles de bain', 25, 73.89, 1000.00],
      ['Pose carreaux salles de bain', 35, 103.45, 1400.00],
      ['Pose plinthes salles de bain', 10, 29.56, 400.00],
      ['Finitions carreaux salles de bain', 10, 29.56, 400.00],
      ['Fourniture et pose de pierre de TAZA beige finition sablée 30x60 y compris plinthe', 100, 1768.09, 23928.50],
      ['Préparation support - Chape en ciment pierre Taza', 20, 353.62, 4785.70],
      ['Fourniture dalles de pierre', 25, 442.02, 5982.13],
      ['Pose des dalles de pierre', 35, 618.83, 8374.98],
      ['Pose plinthes pierre', 10, 176.81, 2392.85],
      ['Finitions carreaux pierre', 10, 176.81, 2392.85],
    ],
  },
  {
    titre: 'Prix N°2 - Faux plafonds et travaux en plâtre',
    date_debut: '2026-06-29',
    date_fin: '2026-07-05',
    totalValeur: 10000.00,
    totalMontant: 45295.00,
    articles: [
      ['Faux plafonds en staff lisse', 100, 8454.58, 38295.00],
      ['Pose des plaques de staff', 70, 5918.21, 26806.50],
      ['Réalisation des motifs décoratifs', 10, 845.46, 3829.50],
      ['Réalisation des trappes de visite', 5, 422.73, 1914.75],
      ['Finitions des faux plafonds', 15, 1268.19, 5744.25],
      ['Fourniture et pose B13 pour la réalisation des niches coté escalier', 100, 1545.42, 7000.00],
      ['Pose des niches', 70, 1081.79, 4900.00],
      ['Finitions des niches', 30, 463.63, 2100.00],
    ],
  },
  {
    titre: 'Prix N°3 - Peintures intérieures et extérieures',
    date_debut: '2026-07-06',
    date_fin: '2026-07-14',
    totalValeur: 10000.00,
    totalMontant: 35779.00,
    articles: [
      ['Peinture Vinylique sur mur intérieur', 100, 5687.69, 20350.00],
      ['Préparation des supports, rebouchages et reprises localisées', 15, 853.15, 3052.50],
      ['Enduits, ratissage, ponçage et dépoussiérage', 30, 1706.31, 6105.00],
      ["Couche d'impression", 15, 853.15, 3052.50],
      ['Couches de finition', 30, 1706.31, 6105.00],
      ['Retouches, raccords et nettoyage final', 10, 568.77, 2035.00],
      ['Peinture Vinylique en plafond intérieur', 100, 2037.23, 7289.00],
      ['Préparation supports plafond', 15, 305.58, 1093.35],
      ['Première couche de finition plafond', 30, 611.17, 2186.70],
      ['Deuxième couche de finition plafond', 30, 611.17, 2186.70],
      ['Finitions et Retouches plafond', 25, 509.31, 1822.25],
      ['Peinture extérieur', 100, 2275.08, 8140.00],
      ['Préparation supports extérieur', 15, 341.26, 1221.00],
      ["Couche d'impression extérieur", 25, 568.77, 2035.00],
      ['Première couche de finition extérieur', 25, 568.77, 2035.00],
      ['Deuxième couche de finition extérieur', 25, 568.77, 2035.00],
      ['Finitions et Retouches extérieur', 10, 227.51, 814.00],
    ],
  },
];

async function upsertTask(client, task) {
  const existing = await client.query('SELECT id FROM planning WHERE titre=$1', [task.titre]);
  const planning = existing.rows.length ? existing : await client.query(
    `INSERT INTO planning (titre, description, date_debut, date_fin, statut, categorie, type_travaux, avancement_pct)
     VALUES ($1, $2, $3, $4, 'a_faire', 'Finitions', 'Finitions', 0)
     RETURNING id`,
    [
      task.titre,
      `Annexe 1 - Tableau de decomposition au dix millieme. Total valeur: ${task.totalValeur.toLocaleString('fr-FR')} | Montant HT: ${task.totalMontant.toLocaleString('fr-FR')} MAD`,
      task.date_debut,
      task.date_fin,
    ]
  );

  let planningId = planning.rows[0]?.id;
  if (!planningId) throw new Error(`Impossible de créer ${task.titre}`);

  await client.query('DELETE FROM planning_articles WHERE planning_id=$1', [planningId]);

  for (let i = 0; i < task.articles.length; i++) {
    const [designation, partiaux, valeur, montant] = task.articles[i];
    await client.query(
      `INSERT INTO planning_articles (planning_id, designation, unite, quantite, prix_unitaire, avancement_pct, notes, ordre)
       VALUES ($1, $2, '%', $3, $4, $5, $6, $7)`,
      [
        planningId,
        designation,
        valeur,
        montant,
        partiaux,
        `% Partiaux: ${partiaux}% | Valeur 10.000e: ${valeur.toLocaleString('fr-FR')} | Montant HT: ${montant.toLocaleString('fr-FR')} MAD`,
        i * 10,
      ]
    );
  }
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const task of tasks) await upsertTask(client, task);
    await client.query('COMMIT');
    console.log(`${tasks.length} lots de finitions ajoutés au planning.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
