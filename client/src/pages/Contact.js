import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // Vérifier auth au chargement
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        setIsAuthenticated(true);
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        setFormData(prev => ({
          ...prev,
          name: `${parsedUser.firstName || ''} ${parsedUser.lastName || ''}`.trim() || prev.name,
          email: parsedUser.email || prev.email
        }));
      } catch (e) {
        console.error('Erreur parsing user:', e);
      }
    }
  }, []);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Le nom est requis';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'L\'email est requis';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email invalide';
    }
    
    if (!formData.subject.trim()) {
      newErrors.subject = 'Le sujet est requis';
    }
    
    if (!formData.message.trim()) {
      newErrors.message = 'Le message est requis';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Le message doit contenir au moins 10 caractères';
    }
    
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    setApiError('');

    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.post(
        'http://localhost:5000/api/contact',
        formData,
        { headers }
      );

      if (response.data.success) {
        setIsSubmitted(true);
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: ''
        });
        
        if (user) {
          setFormData(prev => ({
            ...prev,
            name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
            email: user.email || ''
          }));
        }

        setTimeout(() => {
          setIsSubmitted(false);
        }, 5000);
      }
    } catch (error) {
      console.error('❌ Erreur envoi message:', error);
      
      if (error.response) {
        setApiError(error.response.data.error || 'Erreur lors de l\'envoi du message');
      } else if (error.request) {
        setApiError('Impossible de contacter le serveur. Vérifiez qu\'il est démarré sur le port 5000.');
      } else {
        setApiError('Une erreur est survenue. Veuillez réessayer.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginClick = () => {
    window.location.href = '/login';
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      minHeight: '100vh',
      background: '#f8f9fa'
    }}>
      <Header isAuthenticated={isAuthenticated} user={user} onLoginClick={handleLoginClick} />
      
      <main style={{ flex: 1, padding: '4rem 0' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 20px' }}>
          
          {/* En-tête */}
          <div style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '3rem 2rem',
            marginBottom: '2rem',
            textAlign: 'center',
            border: '1px solid #e0e0e0',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
          }}>
            <h1 style={{ 
              fontSize: '2.8rem', 
              marginBottom: '1rem', 
              fontWeight: '700', 
              color: '#000000' 
            }}>
              Contact
            </h1>
            <p style={{ 
              color: '#666666', 
              fontSize: '1.2rem', 
              maxWidth: '600px', 
              margin: '0 auto',
              lineHeight: '1.6'
            }}>
              Une question ? Envoyez-nous un message
            </p>
          </div>

          {/* Message de succès */}
          {isSubmitted && (
            <div style={{
              background: '#d4edda',
              border: '1px solid #c3e6cb',
              borderRadius: '6px',
              padding: '1.5rem',
              marginBottom: '2rem',
              animation: 'fadeIn 0.3s ease'
            }}>
              <h3 style={{ color: '#155724', marginBottom: '0.25rem', fontSize: '1.1rem' }}>
                Message envoyé avec succès !
              </h3>
              <p style={{ color: '#155724', margin: 0 }}>
                Nous vous répondrons dans les plus brefs délais.
              </p>
            </div>
          )}

          {/* Message d'erreur */}
          {apiError && (
            <div style={{
              background: '#f8d7da',
              border: '1px solid #f5c6cb',
              borderRadius: '6px',
              padding: '1.5rem',
              marginBottom: '2rem',
              animation: 'fadeIn 0.3s ease'
            }}>
              <h3 style={{ color: '#721c24', marginBottom: '0.25rem', fontSize: '1.1rem' }}>
                Erreur
              </h3>
              <p style={{ color: '#721c24', margin: 0 }}>
                {apiError}
              </p>
            </div>
          )}

          {/* Formulaire UNIQUEMENT */}
          <div style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '3rem',
            border: '1px solid #e0e0e0',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
          }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333333',
                  fontWeight: '600',
                  fontSize: '0.95rem'
                }}>
                  Nom complet
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    border: `2px solid ${errors.name ? '#dc3545' : '#e0e0e0'}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    background: isLoading ? '#f8f9fa' : '#ffffff',
                    color: '#333333'
                  }}
                  placeholder="Votre nom"
                />
                {errors.name && (
                  <span style={{
                    display: 'block',
                    color: '#dc3545',
                    fontSize: '0.85rem',
                    marginTop: '0.375rem',
                    fontWeight: '500'
                  }}>
                    {errors.name}
                  </span>
                )}
              </div>

              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333333',
                  fontWeight: '600',
                  fontSize: '0.95rem'
                }}>
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    border: `2px solid ${errors.email ? '#dc3545' : '#e0e0e0'}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    background: isLoading ? '#f8f9fa' : '#ffffff',
                    color: '#333333'
                  }}
                  placeholder="votre@email.com"
                />
                {errors.email && (
                  <span style={{
                    display: 'block',
                    color: '#dc3545',
                    fontSize: '0.85rem',
                    marginTop: '0.375rem',
                    fontWeight: '500'
                  }}>
                    {errors.email}
                  </span>
                )}
              </div>

              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333333',
                  fontWeight: '600',
                  fontSize: '0.95rem'
                }}>
                  Sujet
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    border: `2px solid ${errors.subject ? '#dc3545' : '#e0e0e0'}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    background: isLoading ? '#f8f9fa' : '#ffffff',
                    color: '#333333'
                  }}
                  placeholder="Objet de votre message"
                />
                {errors.subject && (
                  <span style={{
                    display: 'block',
                    color: '#dc3545',
                    fontSize: '0.85rem',
                    marginTop: '0.375rem',
                    fontWeight: '500'
                  }}>
                    {errors.subject}
                  </span>
                )}
              </div>

              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333333',
                  fontWeight: '600',
                  fontSize: '0.95rem'
                }}>
                  Message
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  disabled={isLoading}
                  rows="6"
                  style={{
                    width: '100%',
                    padding: '1rem',
                    border: `2px solid ${errors.message ? '#dc3545' : '#e0e0e0'}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    background: isLoading ? '#f8f9fa' : '#ffffff',
                    color: '#333333',
                    resize: 'vertical',
                    fontFamily: 'inherit'
                  }}
                  placeholder="Votre message..."
                />
                {errors.message && (
                  <span style={{
                    display: 'block',
                    color: '#dc3545',
                    fontSize: '0.85rem',
                    marginTop: '0.375rem',
                    fontWeight: '500'
                  }}>
                    {errors.message}
                  </span>
                )}
              </div>

              <button 
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%',
                  background: '#000000',
                  color: 'white',
                  border: 'none',
                  padding: '1.2rem',
                  borderRadius: '8px',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  marginTop: '1rem',
                  opacity: isLoading ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                  if (!isLoading) {
                    e.target.style.background = '#333333';
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isLoading) {
                    e.target.style.background = '#000000';
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = 'none';
                  }
                }}
              >
                {isLoading ? 'Envoi en cours...' : 'Envoyer le message'}
              </button>
            </form>
          </div>
        </div>
      </main>
      
      <Footer />
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        input:focus, textarea:focus {
          outline: none;
          border-color: #000000 !important;
          box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.1);
        }
        
        @media (max-width: 768px) {
          main { padding: 2rem 0 !important; }
          h1 { font-size: 2rem !important; }
          div[style*="padding: 3rem"] { padding: 1.5rem !important; }
        }
      `}</style>
    </div>
  );
};

export default Contact;