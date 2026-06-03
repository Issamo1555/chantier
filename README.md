# 🏗️ Gestion Chantier — Les Jardins de la Palmeraie
## Guide d'installation complet

---

## 📋 Prérequis

| Logiciel | Version | Installation |
|----------|---------|-------------|
| Node.js  | ≥ 18    | https://nodejs.org |
| PostgreSQL| ≥ 14   | https://postgresql.org |
| Git      | Toute   | https://git-scm.com |

---

## ⚙️ ÉTAPE 1 — Préparer PostgreSQL

```bash
# Se connecter à PostgreSQL
psql -U postgres

# Créer la base de données et l'utilisateur
CREATE DATABASE chantier_palmeraie;
CREATE USER chantier_user WITH PASSWORD 'VotreMotDePasseSecurise123!';
GRANT ALL PRIVILEGES ON DATABASE chantier_palmeraie TO chantier_user;
\q
```

---

## ⚙️ ÉTAPE 2 — Configurer le Backend

```bash
cd backend

# Copier et configurer les variables d'environnement
cp .env.example .env
nano .env   # ou notepad .env sur Windows

# Modifier ces valeurs dans .env :
# DB_PASSWORD=VotreMotDePasseSecurise123!
# JWT_SECRET=UneLongueChaineSuperSecrete2024Palmeraie!
# FRONTEND_URL=http://votre-ip-serveur:3000

# Installer les dépendances
npm install

# Initialiser la base de données (tables + données de base)
npm run db:init

# Démarrer le serveur (développement)
npm run dev

# OU démarrer en production
npm start
```

✅ L'API est disponible sur : http://localhost:3001/api

---

## ⚙️ ÉTAPE 3 — Configurer le Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer en développement (se connecte automatiquement au backend via proxy)
npm start
```

✅ L'application est disponible sur : http://localhost:3000

---

## 🚀 ÉTAPE 4 — Déploiement Production (Serveur Linux)

### 4a. Installer PM2 (gestionnaire de processus)
```bash
npm install -g pm2
```

### 4b. Construire le frontend
```bash
cd frontend
npm run build
```

### 4c. Servir le frontend avec le backend (ou Nginx)
```bash
# Option simple : servir le build React depuis Node
# Ajouter dans backend/src/index.js :
# app.use(express.static(path.join(__dirname, '../../frontend/build')));

# Démarrer avec PM2
cd backend
pm2 start src/index.js --name "chantier-palmeraie"
pm2 startup   # démarrage automatique au boot
pm2 save
```

### 4d. Configurer Nginx (recommandé)
```nginx
server {
    listen 80;
    server_name votre-domaine.ma;

    # Frontend React
    location / {
        root /chemin/vers/frontend/build;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API Backend
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}
```

---

## 👤 Compte administrateur par défaut

| Champ | Valeur |
|-------|--------|
| Email | admin@palmeraie.ma |
| Mot de passe | Admin@2024 |

⚠️ **IMPORTANT** : Changez ce mot de passe immédiatement après la première connexion !

---

## 🔑 Rôles utilisateurs

| Rôle | Accès |
|------|-------|
| `admin` | Tout : saisie, tableaux, utilisateurs |
| `conducteur` | Saisie + tous les tableaux + gestion problèmes |
| `chef_chantier` | Saisie avancement + consultation |
| `sous_traitant` | Consultation uniquement |
| `direction` | Consultation tableau de bord uniquement |

---

## 📡 API Endpoints

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | /api/auth/login | Connexion |
| GET | /api/dashboard | Statistiques globales |
| GET | /api/villas | Liste des villas |
| GET | /api/villas/:id/detail | Détail d'une villa |
| GET | /api/avancement/go | Tableau gros œuvre |
| GET | /api/avancement/fluides | Tableau fluides |
| GET | /api/avancement/elec | Tableau électricité |
| POST | /api/avancement/:corps/bulk | Saisie en lot |
| GET | /api/problemes | Liste des problèmes |
| POST | /api/problemes | Signaler un problème |
| GET | /api/utilisateurs | Liste utilisateurs (admin) |
| POST | /api/utilisateurs | Créer un utilisateur (admin) |

---

## 🗂️ Structure du projet

```
chantier/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js          # Connexion PostgreSQL
│   │   │   ├── schema.sql     # Schéma base de données
│   │   │   └── initDB.js      # Script initialisation
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT + contrôle des rôles
│   │   ├── routes/
│   │   │   ├── auth.js        # Login / profil
│   │   │   ├── dashboard.js   # Statistiques globales
│   │   │   ├── villas.js      # CRUD villas
│   │   │   ├── avancement.js  # Saisie avancement
│   │   │   ├── problemes.js   # Gestion obstacles
│   │   │   └── utilisateurs.js# Gestion équipe
│   │   └── index.js           # Serveur Express
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Dashboard/     # Tableau de bord + graphiques
    │   │   ├── Problemes/     # Gestion obstacles
    │   │   └── Shared/        # Layout, Saisie, Tableaux, Users
    │   ├── context/
    │   │   └── AuthContext.jsx # Authentification React
    │   ├── pages/
    │   │   └── Login.jsx
    │   ├── utils/
    │   │   └── api.js         # Couche API axios
    │   └── App.jsx
    └── package.json
```

---

## 🔧 Dépannage

**Erreur de connexion PostgreSQL** → Vérifiez DB_PASSWORD dans .env

**Port 3001 déjà utilisé** → Changez PORT=3002 dans .env

**Erreur CORS** → Vérifiez FRONTEND_URL dans .env du backend

**Token expiré** → Les tokens durent 8h, reconnectez-vous
