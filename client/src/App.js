import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Article from './components/Article';
import Video from './components/Video';
import HikingRoute from './components/HikingRoute';


// ✅ IMPORTS CORRIGÉS
import articles from './data/articles';
import videos from './data/videos';

import './App.css';

// ✅ Lazy loading des pages
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const Login = lazy(() => import('./pages/Login'));
const Profile = lazy(() => import('./pages/Profile'));
const Activities = lazy(() => import('./pages/Activities'));
const Contact = lazy(() => import('./pages/Contact'));
const Randonnee = lazy(() => import('./pages/Randonnee'));
const Escalade = lazy(() => import('./pages/Escalade'));
const Ski = lazy(() => import('./pages/Ski')); // ← AJOUT DE LA PAGE SKI
const Itineraire = lazy(() => import('./pages/Itineraire'))

// ✅ CONSTANTES
const INTEREST_OPTIONS = [
  'Randonnée', 'Escalade', 'VTT', 'Ski', 'Snowboard', 
  'Trail running', 'Alpinisme', 'Canyoning', 'Parapente'
];

const STYLES = {
  errorContainer: {
    textAlign: 'center',
    padding: '4rem 2rem',
    maxWidth: '500px',
    margin: '0 auto',
    backgroundColor: '#fff5f5',
    border: '2px solid #fed7d7',
    borderRadius: '10px',
    marginTop: '2rem'
  },
  errorIcon: { fontSize: '3rem', marginBottom: '1rem' },
  errorTitle: { color: '#e53e3e', marginBottom: '1rem' },
  errorMessage: { color: '#718096', marginBottom: '2rem' },
  retryButton: {
    backgroundColor: '#4299e1',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  spinner: {
    width: '50px',
    height: '50px',
    border: '5px solid #f3f3f3',
    borderTop: '5px solid #3498db',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  welcomeMessage: {
    marginTop: '1rem',
    color: '#ffffff',
    fontSize: '1.1rem',
    fontStyle: 'italic',
    opacity: 0.9
  }
};

// ✅ Loader component
const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
    <div style={STYLES.spinner}></div>
  </div>
);

// ✅ Composant HomePage séparé pour éviter les re-rendus
const HomePage = React.memo(({ 
  isAuthenticated, 
  user, 
  showLogin, 
  setShowLogin, 
  activeFilter, 
  setActiveFilter,
  onLoginClick 
}) => {
  const navigate = useNavigate();

  const handleLoginSubmit = useCallback((e) => {
    e.preventDefault();
    alert('Connexion réussie !');
    setShowLogin(false);
  }, [setShowLogin]);

  const handleNavigation = useCallback((path) => {
    navigate(path);
  }, [navigate]);

  return (
    <div className="App">
      <Header onLoginClick={onLoginClick} isAuthenticated={isAuthenticated} user={user} />
      
      {/* Modale de connexion */}
      {showLogin && (
        <div className="modal-overlay" onClick={() => setShowLogin(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLogin(false)}>
              &times;
            </button>
            
            <div className="login-form">
              <h2>Connexion</h2>
              <form onSubmit={handleLoginSubmit}>
                <div className="form-group">
                  <input type="email" placeholder="Email" required />
                </div>
                <div className="form-group">
                  <input type="password" placeholder="Mot de passe" required />
                </div>
                <button type="submit" className="submit-btn">Se connecter</button>
                <p className="form-switch">
                  Pas encore de compte ?{' '}
                  <button 
                    type="button" 
                    className="link-btn"
                    onClick={() => {
                      setShowLogin(false);
                      handleNavigation('/register');
                    }}
                  >
                    S'inscrire
                  </button>
                </p>
              </form>
            </div>
          </div>
        </div>
      )}
      
      <main className="main-content">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-content">
            <h1>Explorez les Sports de Montagne</h1>
            <p>Découvrez les dernières actualités, vidéos et itinéraires pour vos aventures en montagne</p>
            <div className="hero-buttons">
              <button 
                className={`cta-button ${isAuthenticated ? 'secondary' : 'secondary'}`}
                onClick={() => handleNavigation(isAuthenticated ? '/profile' : '/register')}
              >
                {isAuthenticated ? 'Mon Profil' : 'Rejoindre la communauté'}
              </button>
              
              <button 
                className="cta-button tertiary"
                onClick={() => handleNavigation('/activities')}
              >
                Voir les Activités
              </button>
            </div>
            
            {isAuthenticated && user && (
              <p style={STYLES.welcomeMessage}>
                Bienvenue, {user.firstName || user.email} !
              </p>
            )}
          </div>
        </section>
        
        {/* Articles Section */}
        <section className="articles-section">
          <div className="section-header">
            <h2>Derniers Articles</h2>
          </div>
          
          <div className="articles-grid">
            {articles && articles.length > 0 ? (
              articles.map(article => (
                <Article key={article.id} article={article} />
              ))
            ) : (
              <div className="no-results">
                <p>Chargement des articles...</p>
              </div>
            )}
          </div>
        </section>
        
        {/* Newsletter Section */}
        <section className="newsletter-section">
          <div className="newsletter-content">
            <h2>Restez informé</h2>
            <p>Inscrivez-vous à notre newsletter pour recevoir les dernières actualités montagne</p>
            <form className="newsletter-form" onSubmit={(e) => {
              e.preventDefault();
              alert('Merci pour votre inscription !');
            }}>
              <input 
                type="email" 
                placeholder="Votre email" 
                required 
                className="newsletter-input"
              />
              <button type="submit" className="newsletter-btn">S'inscrire</button>
            </form>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
});

// ✅ Composant principal
function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showLogin, setShowLogin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // ✅ Auth check
  useEffect(() => {
    const checkAuth = () => {
      try {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        
        if (token && userData) {
          const parsedUser = JSON.parse(userData);
          setIsAuthenticated(true);
          setUser(parsedUser);
        } else {
          setIsAuthenticated(false);
          setUser(null);
        }
      } catch (error) {
        console.error('Erreur auth:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        setUser(null);
      }
    };

    checkAuth();

    const handleAuthChange = () => checkAuth();
    window.addEventListener('userLoggedIn', handleAuthChange);
    window.addEventListener('userLoggedOut', handleAuthChange);

    const timer = setTimeout(() => setLoading(false), 1000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('userLoggedIn', handleAuthChange);
      window.removeEventListener('userLoggedOut', handleAuthChange);
    };
  }, []);

  const handleLoginClick = useCallback(() => {
    setShowLogin(true);
  }, []);

  if (error) {
    return (
      <div className="App">
        <Header onLoginClick={handleLoginClick} isAuthenticated={isAuthenticated} user={user} />
        <div style={STYLES.errorContainer}>
          <div style={STYLES.errorIcon}>⚠️</div>
          <h3 style={STYLES.errorTitle}>Une erreur est survenue</h3>
          <p style={STYLES.errorMessage}>{error}</p>
          <button onClick={() => window.location.reload()} style={STYLES.retryButton}>
            Réessayer
          </button>
        </div>
        <Footer />
      </div>
    );
  }
  
  if (loading) {
    return (
      <div className="App">
        <Header onLoginClick={handleLoginClick} isAuthenticated={isAuthenticated} user={user} />
        <div className="loading-container">
          <div style={STYLES.spinner}></div>
          <p>Chargement des aventures...</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route 
          path="/" 
          element={
            <HomePage 
              isAuthenticated={isAuthenticated}
              user={user}
              showLogin={showLogin}
              setShowLogin={setShowLogin}
              activeFilter={activeFilter}
              setActiveFilter={setActiveFilter}
              onLoginClick={handleLoginClick}
            />
          } 
        />
        
        {/* ✅ Routes avec lazy loading */}
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/activities" element={<Activities />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/randonnees" element={<Randonnee />} />
        <Route path="/randonnee" element={<Randonnee />} />
        <Route path="/escalade" element={<Escalade />} />
        <Route path="/ski" element={<Ski />} /> {/* ← ROUTE POUR LA PAGE SKI */}
        <Route path="/itineraire" element={<Itineraire />} />

        {/* ✅ 404 Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;