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
  lot VARCHAR(10) NOT NULL CHECK (lot IN ('29','21','both','autre')),
  statut VARCHAR(20) DEFAULT 'en_cours' CHECK (statut IN ('non_demarre','en_cours','termine','bloque')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ─── TÂCHES GROS OEUVRE + ÉTANCHÉITÉ ────────────────────────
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

-- ─── TÂCHES LOT SECONDAIRE ──────────────────────────────────
CREATE TABLE IF NOT EXISTS taches_secondaire (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  ordre INTEGER NOT NULL
);

-- ─── AVANCEMENT LOT SECONDAIRE ──────────────────────────────
CREATE TABLE IF NOT EXISTS avancement_secondaire (
  id SERIAL PRIMARY KEY,
  villa_id INTEGER REFERENCES villas(id) ON DELETE CASCADE,
  tache_id INTEGER REFERENCES taches_secondaire(id) ON DELETE CASCADE,
  pourcentage DECIMAL(5,2) DEFAULT 0 CHECK (pourcentage >= 0 AND pourcentage <= 100),
  observation TEXT,
  saisi_par INTEGER REFERENCES utilisateurs(id),
  date_saisie TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(villa_id, tache_id)
);

-- ─── TÂCHES EXTÉRIEURS ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS taches_exterieurs (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  ordre INTEGER NOT NULL
);

-- ─── AVANCEMENT EXTÉRIEURS ──────────────────────────────────
CREATE TABLE IF NOT EXISTS avancement_exterieurs (
  id SERIAL PRIMARY KEY,
  villa_id INTEGER REFERENCES villas(id) ON DELETE CASCADE,
  tache_id INTEGER REFERENCES taches_exterieurs(id) ON DELETE CASCADE,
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
  corps_etat VARCHAR(30) NOT NULL CHECK (corps_etat IN ('go','fluides','electricite','secondaire','exterieurs','architecture','autre')),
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

-- ─── TYPES DE TRAVAUX ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS types_travaux (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) UNIQUE NOT NULL,
  icone VARCHAR(20) DEFAULT '🔧',
  couleur VARCHAR(20) DEFAULT '#6b6b67',
  description TEXT,
  ordre INTEGER DEFAULT 100,
  actif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ─── PLANNING DES TRAVAUX ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS planning (
  id SERIAL PRIMARY KEY,
  titre VARCHAR(200) NOT NULL,
  description TEXT,
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  statut VARCHAR(20) DEFAULT 'a_faire' CHECK (statut IN ('a_faire','en_cours','termine','en_retard')),
  villa_id INTEGER REFERENCES villas(id) ON DELETE SET NULL,
  lot VARCHAR(10) CHECK (lot IN ('29','21')),
  categorie VARCHAR(100),
  type_travaux VARCHAR(100),
  avancement_pct INTEGER DEFAULT 0 CHECK (avancement_pct >= 0 AND avancement_pct <= 100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE planning ADD COLUMN IF NOT EXISTS categorie VARCHAR(100);
ALTER TABLE planning ADD COLUMN IF NOT EXISTS type_travaux VARCHAR(100);
ALTER TABLE planning ADD COLUMN IF NOT EXISTS avancement_pct INTEGER DEFAULT 0 CHECK (avancement_pct >= 0 AND avancement_pct <= 100);

CREATE TABLE IF NOT EXISTS planning_articles (
  id SERIAL PRIMARY KEY,
  planning_id INTEGER NOT NULL REFERENCES planning(id) ON DELETE CASCADE,
  designation VARCHAR(200) NOT NULL,
  unite VARCHAR(30),
  quantite DECIMAL(12,2),
  prix_unitaire DECIMAL(12,2),
  avancement_pct INTEGER DEFAULT 0 CHECK (avancement_pct >= 0 AND avancement_pct <= 100),
  notes TEXT,
  ordre INTEGER DEFAULT 100,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chantier_documents (
  id SERIAL PRIMARY KEY,
  planning_id INTEGER REFERENCES planning(id) ON DELETE CASCADE,
  titre VARCHAR(200) NOT NULL,
  nom_fichier VARCHAR(255) NOT NULL,
  fichier_stocke VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120),
  taille_octets INTEGER,
  type_document VARCHAR(30) DEFAULT 'document' CHECK (type_document IN ('image','document')),
  commentaire TEXT,
  ajoute_par INTEGER REFERENCES utilisateurs(id),
  created_at TIMESTAMP DEFAULT NOW()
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
CREATE INDEX IF NOT EXISTS idx_avancement_secondaire_villa ON avancement_secondaire(villa_id);
CREATE INDEX IF NOT EXISTS idx_avancement_exterieurs_villa ON avancement_exterieurs(villa_id);
CREATE INDEX IF NOT EXISTS idx_problemes_statut ON problemes(statut);
CREATE INDEX IF NOT EXISTS idx_planning_dates ON planning(date_debut, date_fin);
CREATE INDEX IF NOT EXISTS idx_planning_type_travaux ON planning(type_travaux);
CREATE INDEX IF NOT EXISTS idx_planning_articles_planning ON planning_articles(planning_id);
CREATE INDEX IF NOT EXISTS idx_chantier_documents_planning ON chantier_documents(planning_id);
CREATE INDEX IF NOT EXISTS idx_historique_villa ON historique(villa_id);
CREATE INDEX IF NOT EXISTS idx_historique_date ON historique(created_at);

-- ─── DONNÉES INITIALES : TÂCHES GROS OEUVRE + ÉTANCHÉITÉ ────
INSERT INTO taches_go (code, nom, ordre) VALUES
  ('DALLAGE',       'Dallage',                1),
  ('PT_RDC',        'Poteaux RDC',            2),
  ('PH_RDC',        'Plancher RDC',           3),
  ('PT_1ER',        'Poteaux 1er étage',      4),
  ('PH_1ER',        'Plancher 1er étage',     5),
  ('MAC_RDC',       'Maçonnerie RDC',         6),
  ('MAC_1ER',       'Maçonnerie 1er étage',   7),
  ('ACROTERE',      'Acrotère',               8),
  ('FAUX_CAD',      'Faux cadres ALU et Bois',9),
  ('FORME_PENTE',   'Forme de pente',         10),
  ('ECRAN_VAPEUR',  'Écran pare-vapeur',      11),
  ('MEMBRANE_2C',   'Membrane 2 couches Py 2.5+2.5', 12),
  ('ESSAIS_ETANCH', 'Essais étanchéité',      13),
  ('PROTEC_MECA',   'Protection mécanique',   14)
ON CONFLICT (code) DO UPDATE SET nom = EXCLUDED.nom, ordre = EXCLUDED.ordre;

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

-- ─── DONNÉES INITIALES : TÂCHES ÉLECTRICITÉ (détaillées) ────
INSERT INTO taches_elec (code, nom, ordre) VALUES
  ('TUBAGE',      'Tubage',                    1),
  ('TABLEAU',     'Pose tableau électrique',   2),
  ('FILERIE',     'Filerie',                   3),
  ('REMPL_TAB',   'Remplissage tableaux',      4),
  ('POSE_APP',    'Pose appareillage',         5),
  ('ESSAIS_ELEC', 'Essais électriques',        6)
ON CONFLICT (code) DO NOTHING;

-- ─── DONNÉES INITIALES : TÂCHES LOT SECONDAIRE ─────────────
INSERT INTO taches_secondaire (code, nom, ordre) VALUES
  ('ENDUIT_PROJ', 'Enduit projeté',         1),
  ('REV_SOL',     'Revêtement sol',         2),
  ('REV_MUR',     'Revêtement murale',      3),
  ('FAUX_PLAF',   'Faux plafond',           4),
  ('PEINTURE',    'Peinture',               5),
  ('MENU_ALU',    'Menuiserie Alu',         6),
  ('MENU_BOIS',   'Menuiserie Bois',        7)
ON CONFLICT (code) DO UPDATE SET nom = EXCLUDED.nom, ordre = EXCLUDED.ordre;

-- ─── DONNÉES INITIALES : TÂCHES EXTÉRIEURS ─────────────────
INSERT INTO taches_exterieurs (code, nom, ordre) VALUES
  ('PISCINE',    'Équipement piscine',      1),
  ('ESP_VERTS',  'Espaces verts',           2),
  ('MUR_CLOT',   'Mur clôture',            3)
ON CONFLICT (code) DO NOTHING;

-- ─── DONNÉES INITIALES : TYPES DE TRAVAUX ─────────────────────
INSERT INTO types_travaux (nom, icone, couleur, ordre) VALUES
  ('Gros Oeuvre',          '🏗️', '#7c3aed', 10),
  ('Étanchéité',           '🛡️', '#0e7490', 15),
  ('Second Oeuvre',        '🔧', '#0369a1', 20),
  ('Finitions',            '🎨', '#be185d', 30),
  ('Ameublement',          '🛋️', '#15803d', 40),
  ('Espaces extérieurs',   '🌿', '#b45309', 50),
  ('Charpente',            '🪵', '#92400e', 55),
  ('Isolation',            '🧊', '#0891b2', 60),
  ('Enduit projeté',       '🧱', '#78716c', 65)
ON CONFLICT (nom) DO NOTHING;

-- Désactiver le type "Commercial" s'il existe
UPDATE types_travaux SET actif = FALSE WHERE nom = 'Commercial';

-- ─── DONNÉES INITIALES : VILLAS ──────────────────────────────
-- Lot 29 : 29 villas (1-16, 21-23, 25-34)
INSERT INTO villas (numero, type_villa, lot) VALUES
  (1,13,'29'),(2,7,'29'),(3,7,'29'),(4,7,'29'),(5,7,'29'),
  (6,7,'29'),(7,7,'29'),(8,7,'29'),(9,14,'29'),(10,15,'29'),
  (11,12,'29'),(12,7,'29'),(13,7,'29'),(14,7,'29'),(15,7,'29'),
  (16,11,'29'),(21,7,'29'),(22,7,'29'),(23,7,'29'),(24,7,'29'),(25,7,'29'),
  (26,7,'29'),(27,7,'29'),(28,7,'29'),(29,7,'29'),(30,7,'29'),
  (31,7,'29'),(32,7,'29'),(33,7,'29'),(34,7,'29'),
  -- Lot 21 : villas existantes + villa 187 réintégrée comme villa normale
  (186,7,'21'),(187,7,'21'),(188,7,'21'),(189,7,'21'),(190,7,'21'),
  (191,7,'21'),(192,7,'21'),(193,7,'21'),(194,7,'21'),(195,7,'21'),
  (196,7,'21'),(197,7,'21'),(198,7,'21'),(199,7,'21'),(200,7,'21'),
  (201,7,'21'),(202,7,'21'),(203,7,'21'),(204,7,'21'),(205,7,'21'),(206,7,'21')
ON CONFLICT (numero) DO NOTHING;

-- ─── UTILISATEUR ADMIN PAR DÉFAUT ────────────────────────────
-- Mot de passe: Admin@2024 (à changer impérativement !)
INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES
  ('Admin','Système','admin@palmeraie.ma',
   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'admin')
ON CONFLICT (email) DO NOTHING;
