-- ============================================================
-- SCHÉMA BASE DE DONNÉES - CHANTIER PALMERAIE
-- ============================================================

-- Extension pour UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── UTILISATEURS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS utilisateurs (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('admin','conducteur','chef_chantier','sous_traitant','direction')),
  actif BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ─── VILLAS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS villas (
  id SERIAL PRIMARY KEY,
  numero INTEGER UNIQUE NOT NULL,
  type_villa INTEGER NOT NULL,
  lot VARCHAR(10) NOT NULL CHECK (lot IN ('29','21','both')),
  statut VARCHAR(20) DEFAULT 'en_cours' CHECK (statut IN ('non_demarre','en_cours','termine','bloque')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ─── TÂCHES GROS OEUVRE ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS taches_go (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  ordre INTEGER NOT NULL
);

-- ─── AVANCEMENT GROS OEUVRE ──────────────────────────────────
CREATE TABLE IF NOT EXISTS avancement_go (
  id SERIAL PRIMARY KEY,
  villa_id INTEGER REFERENCES villas(id) ON DELETE CASCADE,
  tache_id INTEGER REFERENCES taches_go(id) ON DELETE CASCADE,
  pourcentage DECIMAL(5,2) DEFAULT 0 CHECK (pourcentage >= 0 AND pourcentage <= 100),
  observation TEXT,
  saisi_par INTEGER REFERENCES utilisateurs(id),
  date_saisie TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(villa_id, tache_id)
);

-- ─── TÂCHES FLUIDES ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS taches_fluides (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  lot VARCHAR(10) NOT NULL CHECK (lot IN ('29','21')),
  ordre INTEGER NOT NULL
);

-- ─── AVANCEMENT FLUIDES ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS avancement_fluides (
  id SERIAL PRIMARY KEY,
  villa_id INTEGER REFERENCES villas(id) ON DELETE CASCADE,
  tache_id INTEGER REFERENCES taches_fluides(id) ON DELETE CASCADE,
  pourcentage DECIMAL(5,2) DEFAULT 0 CHECK (pourcentage >= 0 AND pourcentage <= 100),
  observation TEXT,
  saisi_par INTEGER REFERENCES utilisateurs(id),
  date_saisie TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(villa_id, tache_id)
);

-- ─── TÂCHES ÉLECTRICITÉ ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS taches_elec (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  ordre INTEGER NOT NULL
);

-- ─── AVANCEMENT ÉLECTRICITÉ ──────────────────────────────────
CREATE TABLE IF NOT EXISTS avancement_elec (
  id SERIAL PRIMARY KEY,
  villa_id INTEGER REFERENCES villas(id) ON DELETE CASCADE,
  tache_id INTEGER REFERENCES taches_elec(id) ON DELETE CASCADE,
  pourcentage DECIMAL(5,2) DEFAULT 0 CHECK (pourcentage >= 0 AND pourcentage <= 100),
  observation TEXT,
  saisi_par INTEGER REFERENCES utilisateurs(id),
  date_saisie TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(villa_id, tache_id)
);

-- ─── PROBLÈMES / OBSTACLES ───────────────────────────────────
CREATE TABLE IF NOT EXISTS problemes (
  id SERIAL PRIMARY KEY,
  villa_id INTEGER REFERENCES villas(id) ON DELETE SET NULL,
  corps_etat VARCHAR(30) NOT NULL CHECK (corps_etat IN ('go','fluides','electricite','architecture','autre')),
  titre VARCHAR(200) NOT NULL,
  description TEXT,
  solution TEXT,
  decision TEXT,
  statut VARCHAR(20) DEFAULT 'ouvert' CHECK (statut IN ('ouvert','en_cours','resolu','annule')),
  priorite VARCHAR(10) DEFAULT 'normale' CHECK (priorite IN ('faible','normale','haute','critique')),
  signale_par INTEGER REFERENCES utilisateurs(id),
  resolu_par INTEGER REFERENCES utilisateurs(id),
  date_resolution TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ─── HISTORIQUE DES MODIFICATIONS ────────────────────────────
CREATE TABLE IF NOT EXISTS historique (
  id SERIAL PRIMARY KEY,
  table_cible VARCHAR(50) NOT NULL,
  enregistrement_id INTEGER NOT NULL,
  villa_id INTEGER,
  action VARCHAR(20) NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
  anciennes_valeurs JSONB,
  nouvelles_valeurs JSONB,
  utilisateur_id INTEGER REFERENCES utilisateurs(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- ─── INDEX ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_avancement_go_villa ON avancement_go(villa_id);
CREATE INDEX IF NOT EXISTS idx_avancement_fluides_villa ON avancement_fluides(villa_id);
CREATE INDEX IF NOT EXISTS idx_avancement_elec_villa ON avancement_elec(villa_id);
CREATE INDEX IF NOT EXISTS idx_problemes_statut ON problemes(statut);
CREATE INDEX IF NOT EXISTS idx_historique_villa ON historique(villa_id);
CREATE INDEX IF NOT EXISTS idx_historique_date ON historique(created_at);

-- ─── DONNÉES INITIALES : TÂCHES ──────────────────────────────
INSERT INTO taches_go (code, nom, ordre) VALUES
  ('DALLAGE',   'Dallage',              1),
  ('PT_RDC',    'Poteaux RDC',          2),
  ('PH_RDC',    'Plancher RDC',         3),
  ('PT_1ER',    'Poteaux 1er étage',    4),
  ('PH_1ER',    'Plancher 1er étage',   5),
  ('ACROTERE',  'Acrotère',             6),
  ('MAC_RDC',   'Maçonnerie RDC',       7),
  ('MAC_1ER',   'Maçonnerie 1er étage', 8),
  ('FAUX_CAD',  'Faux cadres ALU',      9)
ON CONFLICT (code) DO NOTHING;

INSERT INTO taches_fluides (code, nom, lot, ordre) VALUES
  ('F29_EVAC',   'Évacuation PVC',       '29', 1),
  ('F29_ALIM',   'Alimentation PPR',     '29', 2),
  ('F29_FLEX',   'Distribution flexibles','29', 3),
  ('F29_VMC',    'Ventilation VMC',      '29', 4),
  ('F29_APP',    'Pose appareils',       '29', 5),
  ('F21_EVAC',   'Évacuation PVC',       '21', 1),
  ('F21_ALIM',   'Alimentation PPR',     '21', 2),
  ('F21_FLEX',   'Distribution flexibles','21', 3),
  ('F21_VMC',    'Ventilation VMC',      '21', 4),
  ('F21_APP',    'Pose appareils',       '21', 5)
ON CONFLICT (code) DO NOTHING;

INSERT INTO taches_elec (code, nom, ordre) VALUES
  ('TUBAGE',     'Tubage',                1),
  ('TABLEAU',    'Pose tableau électrique',2)
ON CONFLICT (code) DO NOTHING;

-- ─── DONNÉES INITIALES : VILLAS ──────────────────────────────
INSERT INTO villas (numero, type_villa, lot) VALUES
  (1,13,'29'),(2,7,'29'),(3,7,'29'),(4,7,'29'),(5,7,'29'),
  (6,7,'29'),(7,7,'29'),(8,7,'29'),(9,14,'29'),(10,15,'29'),
  (11,12,'29'),(12,7,'29'),(13,7,'29'),(14,7,'29'),(15,7,'29'),
  (16,11,'29'),(21,7,'29'),(22,7,'29'),(23,7,'29'),(25,7,'29'),
  (26,7,'29'),(27,7,'29'),(28,7,'29'),(29,7,'29'),(30,7,'29'),
  (31,7,'29'),(32,7,'29'),
  (186,7,'21'),(188,7,'21'),(189,7,'21'),(190,7,'21'),(191,7,'21'),
  (192,7,'21'),(193,7,'21'),(194,7,'21'),(195,7,'21'),(196,7,'21'),
  (197,7,'21'),(198,7,'21'),(199,7,'21'),(200,7,'21'),(202,7,'21'),
  (203,7,'21'),(204,7,'21'),(205,7,'21'),(206,7,'21')
ON CONFLICT (numero) DO NOTHING;

-- ─── UTILISATEUR ADMIN PAR DÉFAUT ────────────────────────────
-- Mot de passe: Admin@2024 (à changer impérativement !)
INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES
  ('Admin','Système','admin@palmeraie.ma',
   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'admin')
ON CONFLICT (email) DO NOTHING;
