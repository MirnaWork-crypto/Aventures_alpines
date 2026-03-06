import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha';
import Header from '../components/Header';
import Footer from '../components/Footer';

const RegisterPage = () => {
  const navigate = useNavigate();
  const recaptchaRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [captchaToken, setCaptchaToken] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [apiError, setApiError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // Effacer les erreurs quand l'utilisateur tape
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
    if (successMessage) setSuccessMessage('');
  };

  const handleCaptchaChange = (token) => {
    setCaptchaToken(token);
    if (errors.captcha) setErrors((prev) => ({ ...prev, captcha: '' }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) newErrors.firstName = 'Prénom requis';
    if (!formData.lastName.trim()) newErrors.lastName = 'Nom requis';

    if (!formData.email.trim()) {
      newErrors.email = 'Email requis';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email invalide';
    }

    if (!formData.password) {
      newErrors.password = 'Mot de passe requis';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Minimum 6 caractères';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirmation requise';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Mots de passe différents';
    }

    if (!captchaToken) {
      newErrors.captcha = 'Veuillez valider le captcha';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setApiError('');
    setSuccessMessage('');

    try {
      // ✅ Format exact attendu par le serveur
      const registrationData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(), // 👈 Forcer minuscules
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        captchaToken: captchaToken || '' // 👈 Ne pas envoyer null
      };

      console.log('📤 Envoi inscription:', registrationData);

      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationData) // 👈 PAS de credentials: 'include'
      });

      const data = await res.json();
      console.log('📥 Réponse serveur:', data);

      if (!res.ok) {
        // Si le serveur renvoie des erreurs de validation structurées
        if (data.errors) {
          setErrors(data.errors);
        } else {
          setApiError(data.error || 'Erreur lors de l\'inscription');
        }

        // Reset captcha après erreur
        setCaptchaToken(null);
        recaptchaRef.current?.reset();
        return;
      }

      // ✅ Succès
      setSuccessMessage(data.message || '✅ Inscription réussie !');

      // Stocker les données de connexion
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      // Reset form
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: ''
      });
      setErrors({});

      // Reset captcha
      setCaptchaToken(null);
      recaptchaRef.current?.reset();

      // Rediriger vers la page des randonnées
      setTimeout(() => {
        navigate('/randonnee');
      }, 1500);

    } catch (err) {
      console.error('❌ Erreur réseau:', err);
      setApiError('Erreur de connexion au serveur');

      setCaptchaToken(null);
      recaptchaRef.current?.reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="register-page-simple">
      <Header />

      <main className="register-main-simple">
        <div className="register-container-simple">
          <div className="register-header-simple">
            <h1>Créer votre compte</h1>
            <p className="register-subtitle-simple">Rejoignez notre communauté</p>
          </div>

          <div className="register-content-simple">
            {apiError && (
              <div className="api-error-message">
                <span className="error-icon">❌</span>
                <span>{apiError}</span>
              </div>
            )}

            {successMessage && (
              <div className="success-message">
                <span className="success-icon">✅</span>
                <span>{successMessage}</span>
                <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
                  Redirection vers les randonnées...
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="register-form-simple">
              <h2>Informations personnelles</h2>

              <div className="form-row">
                <div className="form-group">
                  <label>Prénom *</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={errors.firstName ? 'error' : ''}
                    placeholder="Jean"
                    disabled={isSubmitting}
                  />
                  {errors.firstName && <span className="error-message">{errors.firstName}</span>}
                </div>

                <div className="form-group">
                  <label>Nom *</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={errors.lastName ? 'error' : ''}
                    placeholder="Dupont"
                    disabled={isSubmitting}
                  />
                  {errors.lastName && <span className="error-message">{errors.lastName}</span>}
                </div>
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={errors.email ? 'error' : ''}
                  placeholder="jean.dupont@email.com"
                  disabled={isSubmitting}
                />
                {errors.email && <span className="error-message">{errors.email}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Mot de passe *</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={errors.password ? 'error' : ''}
                    placeholder="••••••••"
                    disabled={isSubmitting}
                  />
                  {errors.password && <span className="error-message">{errors.password}</span>}
                  <small className="password-hint">Minimum 6 caractères</small>
                </div>

                <div className="form-group">
                  <label>Confirmer *</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className={errors.confirmPassword ? 'error' : ''}
                    placeholder="••••••••"
                    disabled={isSubmitting}
                  />
                  {errors.confirmPassword && (
                    <span className="error-message">{errors.confirmPassword}</span>
                  )}
                </div>
              </div>

              {/* reCAPTCHA */}
              <div className="form-group" style={{ marginTop: '18px' }}>
                <ReCAPTCHA
                  ref={recaptchaRef}
                  sitekey="6Leb52gsAAAAANLV9dngih4fVpF6VSG7tIfRj8Xi"
                  onChange={handleCaptchaChange}
                />
                {errors.captcha && <span className="error-message">{errors.captcha}</span>}
              </div>

              <div className="form-actions">
                <button 
                  type="submit" 
                  disabled={isSubmitting || successMessage} 
                  className="submit-btn"
                >
                  {isSubmitting ? (
                    <>
                      <span className="spinner"></span>
                      Inscription en cours...
                    </>
                  ) : (
                    "S'inscrire"
                  )}
                </button>

                <div className="login-link-section">
                  <p>Déjà membre ?</p>
                  <Link to="/login" className="login-link">
                    Se connecter
                  </Link>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RegisterPage;