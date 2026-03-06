// ============================================
// server.js - VERSION FINALE ULTIME
// ============================================

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ✅ fetch compatible Node <18
let fetchFn = global.fetch;
if (!fetchFn) {
  fetchFn = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
}

const app = express();

// ============================================
// CONFIG DB (MAMP)
// ============================================

const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'aventures_alpines',
  port: 8889,
  connectTimeout: 10000,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// ============================================
// JWT SECRET
// ============================================
const JWT_SECRET = process.env.JWT_SECRET || 'votre-secret-jwt-tres-long-et-securise-123456789';

// ============================================
// MIDDLEWARES
// ============================================

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());

// ============================================
// HELPERS DB
// ============================================

async function withConnection(fn) {
  let connection;
  try {
    connection = await pool.getConnection();
    return await fn(connection);
  } finally {
    if (connection) connection.release();
  }
}

// ============================================
// MIDDLEWARE D'AUTHENTIFICATION
// ============================================

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, error: 'Token manquant' });
    
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, error: 'Token invalide' });
  }
}

// ============================================
// reCAPTCHA
// ============================================

let cachedRecaptchaSecret = null;
let cachedAt = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;

async function getRecaptchaSecretFromDB() {
  const now = Date.now();
  if (cachedRecaptchaSecret && (now - cachedAt) < CACHE_TTL_MS) return cachedRecaptchaSecret;

  const secret = await withConnection(async (connection) => {
    const [rows] = await connection.execute('SELECT value FROM settings WHERE `key` = ? LIMIT 1', ['recaptcha_secret']);
    return rows[0]?.value || null;
  });

  cachedRecaptchaSecret = secret;
  cachedAt = now;
  return secret;
}

async function verifyRecaptchaToken(token) {
  const secret = await getRecaptchaSecretFromDB();
  if (!secret) throw new Error("Secret reCAPTCHA introuvable");

  const params = new URLSearchParams();
  params.append('secret', secret);
  params.append('response', token);

  const googleRes = await fetchFn('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params
  });

  return await googleRes.json();
}

app.get('/api/recaptcha/test', async (req, res) => {
  try {
    const secret = await getRecaptchaSecretFromDB();
    res.json({ ok: true, secretLoaded: !!secret });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ============================================
// ROUTES DE BASE
// ============================================

app.get('/api', (req, res) => {
  res.json({ message: 'API Aventures Alpines', status: 'online', timestamp: new Date().toISOString() });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', serverTime: new Date().toISOString() });
});

// ============================================
// ROUTE ACTIVITÉS
// ============================================

app.get('/api/activites', async (req, res) => {
  try {
    const activites = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT id, nom, description, type, date_debut, date_fin, lieu, capacite_max, created_at, image_url, duree, difficulte, saison
        FROM activites ORDER BY created_at DESC
      `);
      return rows;
    });
    res.json(activites);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES CONTACT
// ============================================

async function createContactTable() {
  try {
    await withConnection(async (connection) => {
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS contact_messages (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          email VARCHAR(100) NOT NULL,
          subject VARCHAR(200) NOT NULL,
          message TEXT NOT NULL,
          status ENUM('non_lu', 'lu', 'repondu') DEFAULT 'non_lu',
          user_id INT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        )
      `);
      console.log('✅ Table contact_messages vérifiée');
    });
  } catch (error) {
    console.error('❌ Erreur création table contact:', error.message);
  }
}
createContactTable();

app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) return res.status(400).json({ success: false, error: 'Tous les champs sont requis' });
    if (!EMAIL_REGEX.test(email)) return res.status(400).json({ success: false, error: 'Email invalide' });
    if (message.length < 10) return res.status(400).json({ success: false, error: 'Message trop court' });

    let userId = null;
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.id;
      } catch (e) {}
    }

    const result = await withConnection(async (connection) => {
      const [insertResult] = await connection.execute(
        `INSERT INTO contact_messages (name, email, subject, message, user_id, status) VALUES (?, ?, ?, ?, ?, 'non_lu')`,
        [name.trim(), email.trim().toLowerCase(), subject.trim(), message.trim(), userId]
      );
      return insertResult;
    });

    res.status(201).json({ success: true, message: 'Message envoyé', id: result.insertId });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

app.get('/api/contact/messages', authenticateToken, async (req, res) => {
  if (req.user.id !== 3) return res.status(403).json({ success: false, error: 'Accès non autorisé' });

  try {
    const messages = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT cm.*, u.username FROM contact_messages cm LEFT JOIN users u ON cm.user_id = u.id ORDER BY cm.created_at DESC
      `);
      return rows;
    });
    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES AUTH
// ============================================

app.post('/api/auth/register', async (req, res) => {
  const { firstName, lastName, email, password, confirmPassword, captchaToken } = req.body;

  if (!captchaToken) return res.status(400).json({ success: false, errors: { captcha: 'Captcha requis' } });

  try {
    const captchaResult = await verifyRecaptchaToken(captchaToken);
    if (!captchaResult.success) return res.status(403).json({ success: false, errors: { captcha: 'Captcha invalide' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Erreur captcha' });
  }

  const errors = {};
  if (!firstName?.trim() || firstName.length < 2) errors.firstName = 'Prénom requis (min. 2)';
  if (!lastName?.trim() || lastName.length < 2) errors.lastName = 'Nom requis (min. 2)';
  if (!email || !EMAIL_REGEX.test(email)) errors.email = 'Email invalide';
  if (!password || password.length < 6) errors.password = 'Mot de passe trop court (min. 6)';
  if (password !== confirmPassword) errors.confirmPassword = 'Mots de passe différents';

  if (Object.keys(errors).length > 0) return res.status(400).json({ success: false, errors });

  try {
    const cleanedEmail = email.trim().toLowerCase();
    const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`.replace(/\s+/g, '.');

    const result = await withConnection(async (connection) => {
      const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [cleanedEmail]);
      if (existing.length > 0) return { conflict: true };

      const hashedPassword = await bcrypt.hash(password, 10);
      const [insert] = await connection.execute('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', [username, cleanedEmail, hashedPassword]);
      const [newUser] = await connection.execute('SELECT id, username, email, created_at FROM users WHERE id = ?', [insert.insertId]);

      return { conflict: false, user: newUser[0] };
    });

    if (result.conflict) return res.status(409).json({ success: false, error: 'Email déjà utilisé' });

    const token = jwt.sign({ id: result.user.id, email: result.user.email, username: result.user.username }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ success: true, message: 'Inscription réussie', token, user: result.user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, error: 'Email et mot de passe requis' });

  try {
    const cleanedEmail = email.trim().toLowerCase();

    const result = await withConnection(async (connection) => {
      const [users] = await connection.execute('SELECT id, username, email, password_hash, created_at FROM users WHERE email = ?', [cleanedEmail]);
      if (users.length === 0) return { ok: false };

      const user = users[0];
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) return { ok: false };

      const { password_hash, ...userWithoutPassword } = user;
      // ✅ created_at inclus dans le token pour l'affichage du profil
      const token = jwt.sign({ id: user.id, email: user.email, username: user.username, created_at: user.created_at }, JWT_SECRET, { expiresIn: '7d' });

      return { ok: true, user: userWithoutPassword, token };
    });

    if (!result.ok) return res.status(401).json({ success: false, error: 'Email ou mot de passe incorrect' });

    res.json({ success: true, message: 'Connexion réussie', token: result.token, user: result.user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

app.get('/api/protected/profile', authenticateToken, async (req, res) => {
  try {
    const user = await withConnection(async (connection) => {
      const [users] = await connection.execute('SELECT id, username, email, created_at FROM users WHERE id = ?', [req.user.id]);
      return users[0];
    });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES RANDONNÉES
// ============================================

app.get('/api/randonnees', async (req, res) => {
  try {
    const randonnees = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT id, nom, region, lieu_depart as lieuDepart, lieu_arrivee as lieuArrivee,
               distance_km as distance, duree_jours as duree, denivele, difficulte,
               description, points_fort, image_principale as imagePrincipale,
               image_secondaire as imageSecondaire, praticable_ete as praticableEte,
               praticable_hiver as praticableHiver, guide_necessaire as guideNecessaire,
               type_client as typeClient, sport, created_at
        FROM randonnees ORDER BY nom ASC
      `);

      return rows.map(row => {
        let pointsFort = [];
        try {
          if (typeof row.points_fort === 'string') {
            if (row.points_fort.startsWith('[')) pointsFort = JSON.parse(row.points_fort);
            else if (row.points_fort.includes(',')) pointsFort = row.points_fort.split(',').map(item => item.trim());
          }
        } catch (e) {}

        return {
          ...row,
          distance: parseFloat(row.distance),
          praticableEte: row.praticableEte === 1,
          praticableHiver: row.praticableHiver === 1,
          guideNecessaire: row.guideNecessaire === 1,
          pointsFort
        };
      });
    });

    res.json(randonnees);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES ARTICLES
// ============================================

app.get('/api/articles', async (req, res) => {
  console.log('📰 Route /api/articles appelée');
  
  try {
    const [tables] = await withConnection(async (connection) => {
      return await connection.execute("SHOW TABLES LIKE 'articles'");
    });

    if (tables.length > 0) {
      const articles = await withConnection(async (connection) => {
        const [rows] = await connection.execute(`
          SELECT id, titre, contenu, extrait, image_url, date_publication as date, auteur, categorie, created_at
          FROM articles ORDER BY date_publication DESC
        `);
        return rows;
      });
      console.log(`✅ ${articles.length} articles chargés depuis la BDD`);
      return res.json(articles);
    }

    const articlesSimules = [
      {
        id: 1,
        titre: "Comment préparer son premier GR20",
        contenu: "Tous les conseils pour réussir la traversée du célèbre GR20 en Corse, de la préparation physique à l'équipement nécessaire.",
        extrait: "Tous les conseils pour réussir la traversée du célèbre GR20...",
        image_url: "https://hellolaroux.com/wp-content/uploads/2024/04/aletsch-en-suisse-1.jpg",
        date: "2024-03-15",
        auteur: "Jean Dubois",
        categorie: "Conseils"
      },
      {
        id: 2,
        titre: "Les 10 plus beaux lacs de montagne",
        contenu: "Découvrez notre sélection des plus beaux lacs d'altitude des Alpes, des Pyrénées et du Massif Central.",
        extrait: "Découvrez notre sélection des plus beaux lacs d'altitude...",
        image_url: "https://images.unsplash.com/photo-1519046905184-023b8ed6e016",
        date: "2024-04-02",
        auteur: "Marie Martin",
        categorie: "Inspiration"
      },
      {
        id: 3,
        titre: "Guide des refuges de montagne",
        contenu: "Tout ce qu'il faut savoir sur les refuges : comment réserver, quel équipement, les règles de vie en refuge.",
        extrait: "Tout ce qu'il faut savoir sur les refuges...",
        image_url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4",
        date: "2024-04-20",
        auteur: "Pierre Bernard",
        categorie: "Pratique"
      }
    ];
    
    console.log(`✅ ${articlesSimules.length} articles simulés chargés`);
    res.json(articlesSimules);
    
  } catch (error) {
    console.error('❌ Erreur articles:', error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES VIDÉOS
// ============================================

app.get('/api/videos', async (req, res) => {
  console.log('🎥 Route /api/videos appelée');
  
  try {
    const [tables] = await withConnection(async (connection) => {
      return await connection.execute("SHOW TABLES LIKE 'videos'");
    });

    if (tables.length > 0) {
      const videos = await withConnection(async (connection) => {
        const [rows] = await connection.execute(`
          SELECT id, titre, duree, description, image_url, created_at
          FROM videos ORDER BY created_at DESC
        `);
        return rows;
      });
      console.log(`✅ ${videos.length} vidéos chargées depuis la BDD`);
      return res.json(videos);
    }

    const videosSimules = [
      {
        id: 1,
        titre: "Traversée du GR20 en 10 jours",
        duree: "15:24",
        description: "Immersion complète dans la traversée du GR20, de Calenzana à Conca.",
        image_url: "https://images.unsplash.com/photo-1596040033229-a9821ebd316d"
      },
      {
        id: 2,
        titre: "Les plus belles randonnées des Alpes",
        duree: "22:10",
        description: "Sélection des plus beaux itinéraires des Alpes françaises.",
        image_url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4"
      },
      {
        id: 3,
        titre: "Conseils pour randonner en famille",
        duree: "18:35",
        description: "Comment réussir ses randos en famille avec des enfants.",
        image_url: "https://images.unsplash.com/photo-1508166466924-7c6c56df18f3"
      }
    ];
    
    console.log(`✅ ${videosSimules.length} vidéos simulées chargées`);
    res.json(videosSimules);
    
  } catch (error) {
    console.error('❌ Erreur vidéos:', error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES OFFRES RANDONNÉE
// ============================================

app.get('/api/offres-randonnee', async (req, res) => {
  try {
    const offres = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT o.id, o.randonnee_id as randonneeId, o.type, o.titre, o.description,
               o.prix, o.duree_jours as dureeJours, o.niveau_difficulte as niveauDifficulte,
               o.date_depart as dateDepart, o.statut, o.image_url,
               r.nom as randonnee_nom, r.region, r.difficulte,
               r.image_principale as randonnee_image, r.sport
        FROM offres_randonnee o
        LEFT JOIN randonnees r ON o.randonnee_id = r.id
        WHERE o.statut = 'actif'
        ORDER BY o.date_depart ASC
      `);

      return rows.map(offre => ({
        id: offre.id,
        randonneeId: offre.randonneeId,
        type: offre.type || 'randonnee',
        titre: offre.titre,
        description: offre.description,
        prix: offre.prix,
        dureeJours: offre.dureeJours,
        niveauDifficulte: offre.niveau_difficulte,
        dateDepart: offre.dateDepart,
        statut: offre.statut,
        image: offre.image_url || offre.randonnee_image,
        randonnee_nom: offre.randonnee_nom,
        region: offre.region,
        difficulte: offre.difficulte,
        sport: offre.sport
      }));
    });

    res.json(offres);
  } catch (error) {
    res.json([]);
  }
});

// ============================================
// ROUTES ESCALADE
// ============================================

app.get('/api/offres-escalade', async (req, res) => {
  try {
    const sites = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT id, nom_site, region, difficulte, niveau, temps_ascension, hauteur,
               description, image_url, spots, meilleure_saison, created_at
        FROM offres_escalade ORDER BY region, nom_site ASC
      `);
      return rows;
    });

    res.json(sites);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES ITINÉRAIRES
// ============================================

app.get('/api/itineraires', async (req, res) => {
  console.log('🥾 Route /api/itineraires appelée');
  try {
    const itineraires = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT 
          id,
          nom,
          description,
          difficulte,
          duree,
          distance,
          denivele,
          meilleure_saison,
          points_interet,
          region,
          image_url
        FROM itineraires
        ORDER BY nom ASC
      `);
      return rows;
    });
    console.log(`✅ ${itineraires.length} itinéraires chargés`);
    res.json(itineraires);
  } catch (error) {
    console.error('❌ Erreur itinéraires:', error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES SKI
// ============================================

app.get('/api/stations-ski', async (req, res) => {
  console.log('⛷️ Route /api/stations-ski appelée');
  
  try {
    const stations = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT 
          id,
          nom,
          description,
          altitude_min,
          altitude_max,
          nb_pistes,
          km_pistes,
          photo_url
        FROM stations_ski
        ORDER BY nom ASC
      `);
      return rows;
    });

    console.log(`✅ ${stations.length} stations de ski chargées`);
    res.json(stations);
    
  } catch (error) {
    console.error('❌ Erreur stations ski:', error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ✅ FIX : image_url ajouté dans la requête offres-ski
app.get('/api/offres-ski', async (req, res) => {
  console.log('🎿 Route /api/offres-ski appelée');
  
  try {
    const offres = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT 
          id,
          titre,
          station_id,
          type_offre,
          description,
          prix,
          reduction,
          date_debut,
          date_fin,
          lien_resa,
          actif,
          image_url,
          created_at,
          updated_at
        FROM offres_ski
        WHERE actif = 1
        ORDER BY date_debut ASC
      `);
      return rows;
    });

    console.log(`✅ ${offres.length} offres ski chargées`);
    res.json(offres);
    
  } catch (error) {
    console.error('❌ Erreur offres ski:', error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================
// ROUTES FORUM
// ============================================

async function createForumTable() {
  try {
    await withConnection(async (connection) => {
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS forum_messages (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          titre VARCHAR(200) NOT NULL,
          message TEXT NOT NULL,
          categorie VARCHAR(50) DEFAULT 'general',
          statut ENUM('actif', 'resolu', 'ferme') DEFAULT 'actif',
          vues INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          INDEX idx_user (user_id),
          INDEX idx_categorie (categorie),
          INDEX idx_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      console.log('✅ Table forum_messages vérifiée');
    });
  } catch (error) {
    console.error('❌ Erreur création table forum:', error.message);
  }
}
createForumTable();

app.get('/api/forum/messages', async (req, res) => {
  console.log('💬 Route /api/forum/messages GET appelée');
  
  try {
    const messages = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT 
          fm.id,
          fm.titre,
          fm.message,
          fm.categorie,
          fm.statut,
          fm.vues,
          fm.created_at as date,
          u.id as user_id,
          u.username,
          u.email
        FROM forum_messages fm
        LEFT JOIN users u ON fm.user_id = u.id
        ORDER BY fm.created_at DESC
      `);
      return rows;
    });

    console.log(`✅ ${messages.length} messages forum chargés`);
    res.json(messages);
    
  } catch (error) {
    console.error('❌ Erreur forum:', error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/forum/messages', authenticateToken, async (req, res) => {
  console.log('📝 Route /api/forum/messages POST appelée');
  
  try {
    const userId = req.user.id;
    const { titre, message, categorie } = req.body;
    
    if (!titre || !message) {
      return res.status(400).json({ success: false, error: 'Titre et message requis' });
    }
    
    const result = await withConnection(async (connection) => {
      const [insert] = await connection.execute(`
        INSERT INTO forum_messages (user_id, titre, message, categorie)
        VALUES (?, ?, ?, ?)
      `, [userId, titre, message, categorie || 'general']);
      return { id: insert.insertId };
    });
    
    console.log(`✅ Message forum créé ID: ${result.id}`);
    res.status(201).json({ success: true, message: 'Message publié avec succès', messageId: result.id });
    
  } catch (error) {
    console.error('❌ Erreur création message:', error.message);
    res.status(500).json({ success: false, error: error.message || 'Erreur serveur' });
  }
});

// ✅ Mes messages (utilisateur connecté uniquement)
app.get('/api/forum/mes-messages', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const messages = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT id, titre, message, categorie, statut, vues, created_at
        FROM forum_messages
        WHERE user_id = ?
        ORDER BY created_at DESC
      `, [userId]);
      return rows;
    });
    console.log(`✅ ${messages.length} messages forum chargés pour user ${userId}`);
    res.json({ success: true, data: messages });
  } catch (error) {
    console.error('❌ Erreur mes-messages:', error.message);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

// ✅ Supprimer un message — vérifie que user_id = utilisateur connecté
app.delete('/api/forum/messages/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const messageId = parseInt(req.params.id);

    await withConnection(async (connection) => {
      // Vérifie que le message appartient bien à cet utilisateur
      const [rows] = await connection.execute(
        'SELECT id, user_id FROM forum_messages WHERE id = ?',
        [messageId]
      );

      if (rows.length === 0) {
        throw new Error('Message non trouvé');
      }

      if (parseInt(rows[0].user_id) !== parseInt(userId)) {
        throw new Error('Non autorisé : ce message ne vous appartient pas');
      }

      await connection.execute('DELETE FROM forum_messages WHERE id = ?', [messageId]);
    });

    console.log(`✅ Message forum ${messageId} supprimé par user ${userId}`);
    res.json({ success: true, message: 'Message supprimé' });

  } catch (error) {
    console.error('❌ Erreur suppression message forum:', error.message);
    const status = error.message.includes('Non autorisé') ? 403
                 : error.message.includes('non trouvé') ? 404
                 : 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

// ============================================
// ROUTES RÉSERVATIONS
// ============================================

app.post('/api/reservations', authenticateToken, async (req, res) => {
  console.log('📅 Route /api/reservations appelée');
  
  try {
    const userId = req.user.id;
    const { membre_id, activite_id, type, date_reservation, heure_debut, heure_fin, nombre_personnes, prix_total } = req.body;
    
    if (!membre_id || !activite_id || !type) {
      return res.status(400).json({ success: false, error: 'membre_id, activite_id et type requis' });
    }
    
    if (parseInt(membre_id) !== parseInt(userId)) {
      return res.status(403).json({ success: false, error: 'Vous ne pouvez pas réserver pour un autre utilisateur' });
    }
    
    // Vérifier que l'activité existe selon le type
    let table = type === 'randonnee' ? 'offres_randonnee' : type === 'escalade' ? 'offres_escalade' : type === 'ski' ? 'offres_ski' : null;
    
    if (!table) {
      return res.status(400).json({ success: false, error: 'Type de réservation invalide' });
    }

    const offreExists = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`SELECT id FROM ${table} WHERE id = ?`, [activite_id]);
      return rows.length > 0;
    });
    
    if (!offreExists) {
      return res.status(404).json({ success: false, error: 'Offre non trouvée' });
    }
    
    const userExists = await withConnection(async (connection) => {
      const [users] = await connection.execute('SELECT id FROM users WHERE id = ?', [membre_id]);
      return users.length > 0;
    });
    
    if (!userExists) {
      return res.status(404).json({ success: false, error: 'Utilisateur non trouvé' });
    }
    
    const result = await withConnection(async (connection) => {
      const [insert] = await connection.execute(`
        INSERT INTO reservations 
        (membre_id, activite_id, type, date_reservation, heure_debut, heure_fin, nombre_personnes, prix_total) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [membre_id, activite_id, type, date_reservation, heure_debut || '09:00:00', heure_fin || '17:00:00', nombre_personnes || 1, prix_total || 0]);
      return { id: insert.insertId };
    });
    
    console.log(`✅ Réservation ${type} créée ID: ${result.id}`);
    res.status(201).json({ success: true, message: 'Réservation créée avec succès', reservationId: result.id });
    
  } catch (error) {
    console.error('❌ Erreur création réservation:', error.message);
    res.status(500).json({ success: false, error: error.message || 'Erreur lors de la création de la réservation' });
  }
});

app.get('/api/reservations/mes-reservations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const reservations = await withConnection(async (connection) => {
      const [rows] = await connection.execute(`
        SELECT 
          id,
          membre_id as membreId,
          activite_id as activiteId,
          type,
          date_reservation as dateReservation,
          heure_debut as heureDebut,
          heure_fin as heureFin,
          nombre_personnes,
          prix_total
        FROM reservations
        WHERE membre_id = ?
        ORDER BY date_reservation DESC
      `, [userId]);

      const reservationsWithDetails = await Promise.all(rows.map(async (r) => {
        let titre = 'Réservation';
        let region = 'Montagne';
        let image = null;
        let lieu = null;

        if (r.type === 'randonnee') {
          const [offre] = await connection.execute(
            'SELECT o.titre, rn.region, rn.image_principale, rn.nom FROM offres_randonnee o LEFT JOIN randonnees rn ON o.randonnee_id = rn.id WHERE o.id = ?',
            [r.activiteId]
          );
          if (offre.length > 0) {
            titre = offre[0].titre || 'Randonnée';
            region = offre[0].region || 'Alpes';
            image = offre[0].image_principale;
            lieu = offre[0].nom;
          }
        } else if (r.type === 'escalade') {
          const [site] = await connection.execute(
            'SELECT nom_site, region, image_url FROM offres_escalade WHERE id = ?',
            [r.activiteId]
          );
          if (site.length > 0) {
            titre = site[0].nom_site || 'Escalade';
            region = site[0].region || 'France';
            image = site[0].image_url;
            lieu = site[0].nom_site;
          }
        } else if (r.type === 'ski') {
          // ✅ FIX : récupère aussi image_url de offres_ski en priorité
          const [offre] = await connection.execute(
            `SELECT sk.titre, sk.image_url, st.nom, st.photo_url 
             FROM offres_ski sk 
             LEFT JOIN stations_ski st ON sk.station_id = st.id 
             WHERE sk.id = ?`,
            [r.activiteId]
          );
          if (offre.length > 0) {
            titre = offre[0].titre || 'Ski';
            region = 'Station de ski';
            image = offre[0].image_url || offre[0].photo_url;  // priorité image_url offre
            lieu = offre[0].nom;
          }
        }

        return { ...r, titre, region, image, lieu };
      }));

      return reservationsWithDetails;
    });

    console.log(`✅ ${reservations.length} réservations chargées`);
    res.json({ success: true, data: reservations });
  } catch (error) {
    console.error('❌ Erreur récupération réservations:', error.message);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

app.delete('/api/reservations/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    await withConnection(async (connection) => {
      const [rows] = await connection.execute('SELECT id FROM reservations WHERE id = ? AND membre_id = ?', [id, userId]);
      if (rows.length === 0) throw new Error('Réservation non trouvée');
      await connection.execute('DELETE FROM reservations WHERE id = ?', [id]);
    });

    res.json({ success: true, message: 'Réservation annulée' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// DÉMARRAGE
// ============================================

const PORT = 5000;

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log(`🚀 SERVEUR DÉMARRÉ SUR http://localhost:${PORT}`);
  console.log('='.repeat(60));
  console.log('\n📋 ROUTES DISPONIBLES:');
  console.log('   🏔️  GET   /api/activites');
  console.log('   📝  POST  /api/auth/register');
  console.log('   🔐  POST  /api/auth/login');
  console.log('   📧  POST  /api/contact');
  console.log('   📋  GET   /api/contact/messages (admin)');
  console.log('   🔒  GET   /api/protected/profile');
  console.log('   🥾  GET   /api/randonnees');
  console.log('   💰  GET   /api/offres-randonnee');
  console.log('   🧗  GET   /api/offres-escalade');
  console.log('   ⛷️  GET   /api/stations-ski');
  console.log('   🎿  GET   /api/offres-ski');
  console.log('   📰  GET   /api/articles');
  console.log('   🎥  GET   /api/videos');
  console.log('   💬  GET   /api/forum/messages');
  console.log('   💬  POST  /api/forum/messages (auth)');
  console.log('   📅  POST  /api/reservations (auth)');
  console.log('   📅  GET   /api/reservations/mes-reservations (auth)');
  console.log('   📅  DELETE /api/reservations/:id (auth)');
  console.log('='.repeat(60));
});