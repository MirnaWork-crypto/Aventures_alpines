import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Effacer l'erreur du champ quand l'utilisateur tape
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
    
    // Effacer l'erreur générale de connexion
    if (loginError) setLoginError('');
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email requis';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email invalide';
    }
    
    if (!formData.password) {
      newErrors.password = 'Mot de passe requis';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    setLoginError('');
    
    try {
      const loginData = {
        email: formData.email.trim(),
        password: formData.password
      };
      
      console.log('📤 Tentative de connexion:', loginData.email);
      
      // ✅ VRAI APPEL API VERS LE BACKEND
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData)
      });
      
      const data = await response.json();
      console.log('📥 Réponse du serveur:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Email ou mot de passe incorrect');
      }
      
      // ✅ Stocker les VRAIES données du serveur
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      console.log('✅ Connexion réussie - ID utilisateur:', data.user.id);
      console.log('✅ Type ID:', typeof data.user.id);
      
      // Déclencher l'événement pour mettre à jour le Header
      window.dispatchEvent(new Event('userLoggedIn'));
      
      // Petite pause pour que l'événement soit traité
      setTimeout(() => {
        // Rediriger vers la page des randonnées
        navigate('/randonnee');
      }, 100);
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      setLoginError(error.message || 'Email ou mot de passe incorrect');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Header />
      
      <main className="login-main">
        <div className="login-container">
          <div className="login-header">
            <h1 className="login-title">Connexion</h1>
            <p className="login-subtitle">
              Accédez à votre espace personnel
            </p>
          </div>
          
          <div className="login-content">
            {loginError && (
              <div className="error-message-container">
                <span className="error-icon">!</span>
                <span className="error-text">{loginError}</span>
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="login-form">
              <div className="form-group">
                <label className="form-label">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`form-input ${errors.email ? 'input-error' : ''}`}
                  placeholder="jean.dupont@email.com"
                  disabled={isLoading}
                />
                {errors.email && (
                  <span className="error-message">{errors.email}</span>
                )}
              </div>
              
              <div className="form-group">
                <div className="password-label-container">
                  <label className="form-label">
                    Mot de passe 
                  </label>
                </div>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`form-input ${errors.password ? 'input-error' : ''}`}
                  placeholder="••••••••"
                  disabled={isLoading}
                />
                {errors.password && (
                  <span className="error-message">{errors.password}</span>
                )}
              </div>
              
              <button 
                type="submit" 
                disabled={isLoading}
                className="login-submit-btn"
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    Connexion en cours...
                  </>
                ) : (
                  'Se connecter'
                )}
              </button>
              
              <div className="register-link-container">
                <p className="register-text">
                  Pas encore de compte ?
                </p>
                <Link 
                  to="/register" 
                  className="register-link"
                >
                  S'inscrire
                </Link>
              </div>
            </form>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Login;