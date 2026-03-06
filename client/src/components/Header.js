import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const Header = ({ onLoginClick, isAuthenticated, user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSubMenuOpen, setIsSubMenuOpen] = useState(false);
  const [localAuthState, setLocalAuthState] = useState({
    isAuthenticated: false,
    user: null
  });

  // Auth sync
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');

      if (token && userData) {
        try {
          const parsedUser = JSON.parse(userData);
          setLocalAuthState({ isAuthenticated: true, user: parsedUser });
        } catch (error) {
          console.error('Erreur parsing user:', error);
          setLocalAuthState({ isAuthenticated: false, user: null });
        }
      } else {
        setLocalAuthState({ isAuthenticated: false, user: null });
      }
    };

    checkAuth();

    const handleAuthChange = () => checkAuth();
    window.addEventListener('userLoggedIn', handleAuthChange);
    window.addEventListener('userLoggedOut', handleAuthChange);

    return () => {
      window.removeEventListener('userLoggedIn', handleAuthChange);
      window.removeEventListener('userLoggedOut', handleAuthChange);
    };
  }, []);

  // Scroll effect
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsSubMenuOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when menu open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  // ✅ NAVIGATION ITEMS - CORRIGÉ AVEC ESCALADE
  const navItems = [
    { path: '/', label: 'Accueil' },
    { path: '/activities', label: 'Activités' },
    { 
      path: '/randonnee',
      label: 'Les Aventures',
      submenu: [
        { path: '/randonnee', label: 'Randonnée' },
        { path: '/escalade', label: 'Escalade' },    // ← ESCALADE BIEN AJOUTÉ
        { path: '/ski', label: 'Ski' },
        { path: '/itineraire', label: 'Itinéraire' }
      ]
    },
    { path: '/contact', label: 'Contact' }
  ];

  const isActive = useCallback((path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  }, [location.pathname]);

  const currentUser = user || localAuthState.user;
  const isUserAuthenticated = isAuthenticated !== undefined ? isAuthenticated : localAuthState.isAuthenticated;

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
    setIsSubMenuOpen(false);
  }, []);

  // ✅ Navigation vers l'accueil avec scroll
  const handleHomeClick = useCallback((e) => {
    e.preventDefault();
    closeMobileMenu();
    
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    }
  }, [location.pathname, navigate, closeMobileMenu]);

  // ✅ Navigation générique
  const handleNavClick = useCallback((path, e) => {
    closeMobileMenu();
    navigate(path);
  }, [navigate, closeMobileMenu]);

  // ✅ Gestion du sous-menu
  const handleSubMenuEnter = useCallback(() => {
    if (window.innerWidth > 768) {
      setIsSubMenuOpen(true);
    }
  }, []);

  const handleSubMenuLeave = useCallback(() => {
    if (window.innerWidth > 768) {
      setIsSubMenuOpen(false);
    }
  }, []);

  const handleSubMenuToggle = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.innerWidth <= 768) {
      setIsSubMenuOpen(prev => !prev);
    }
  }, []);

  // ✅ LOGIN
  const handleLoginClick = useCallback(() => {
    closeMobileMenu();
    navigate('/login');
  }, [navigate, closeMobileMenu]);

  // ✅ LOGOUT
  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setLocalAuthState({ isAuthenticated: false, user: null });
    window.dispatchEvent(new Event('userLoggedOut'));
    closeMobileMenu();
    navigate('/');
  }, [navigate, closeMobileMenu]);

  return (
    <header className={`header ${isScrolled ? 'scrolled' : ''}`}>
      <nav className="navbar">
        {/* Logo */}
        <div className="logo">
          <button
            onClick={handleHomeClick}
            className="logo-link"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <span className="logo-text">AVENTURES ALPINES</span>
          </button>
        </div>

        {/* Menu Mobile Toggle */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setIsMobileMenuOpen((v) => !v)}
          aria-label={isMobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={isMobileMenuOpen}
        >
          <span className={`menu-icon ${isMobileMenuOpen ? 'open' : ''}`}>
            <span className="bar"></span>
            <span className="bar"></span>
            <span className="bar"></span>
          </span>
        </button>

        {/* Navigation */}
        <div className={`nav-container ${isMobileMenuOpen ? 'active' : ''}`}>
          <ul className="nav-links">
            {navItems.map((item) => (
              <li 
                key={item.path} 
                className={`nav-item ${item.submenu ? 'has-submenu' : ''}`}
                onMouseEnter={item.submenu ? handleSubMenuEnter : undefined}
                onMouseLeave={item.submenu ? handleSubMenuLeave : undefined}
              >
                {item.submenu ? (
                  <div className="submenu-wrapper">
                    {/* Lien principal "Les Aventures" */}
                    <Link
                      to={item.path}
                      className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                      onClick={(e) => {
                        e.preventDefault(); // Pour le sous-menu, on ne veut pas naviguer
                        if (window.innerWidth <= 768) {
                          handleSubMenuToggle(e);
                        }
                      }}
                    >
                      <span className="nav-text">{item.label}</span>
                      <button 
                        className="submenu-toggle"
                        onClick={handleSubMenuToggle}
                        aria-expanded={isSubMenuOpen}
                      >
                        <span className="submenu-arrow">▼</span>
                      </button>
                      {isActive(item.path) && <span className="active-indicator"></span>}
                    </Link>
                    
                    {/* Sous-menu avec ESCALADE */}
                    <ul className={`submenu ${isSubMenuOpen ? 'open' : ''}`}>
                      {item.submenu.map((subItem) => (
                        <li key={subItem.path} className="submenu-item">
                          <Link
                            to={subItem.path}
                            className={`submenu-link ${isActive(subItem.path) ? 'active' : ''}`}
                            onClick={closeMobileMenu}
                          >
                            {subItem.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <Link
                    to={item.path}
                    className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                    onClick={closeMobileMenu}
                  >
                    <span className="nav-text">{item.label}</span>
                    {isActive(item.path) && <span className="active-indicator"></span>}
                  </Link>
                )}
              </li>
            ))}
          </ul>

          {/* Auth Buttons */}
          <div className="auth-buttons">
            {isUserAuthenticated ? (
              <div className="user-menu">
                <Link
                  to="/profile"
                  className="profile-link"
                  onClick={closeMobileMenu}
                >
                  <span className="user-name">
                    {currentUser?.firstName || 'Mon compte'}
                  </span>
                </Link>
                <button 
                  onClick={handleLogout} 
                  className="logout-btn"
                >
                  Déconnexion
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="login-btn"
                  onClick={closeMobileMenu}
                >
                  Connexion
                </Link>
                
                <Link
                  to="/register"
                  className="register-btn"
                  onClick={closeMobileMenu}
                >
                  Inscription
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div
            className="mobile-overlay"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
        )}
      </nav>
    </header>
  );
};

export default Header;  