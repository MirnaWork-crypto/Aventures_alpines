// src/pages/Activities.js - VERSION 100% SÉCURISÉE
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ActivityCard from '../components/ActivityCard';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Activities = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedType, setSelectedType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // ✅ Vérifier auth
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        setIsAuthenticated(true);
        setUser(JSON.parse(userData));
      } catch (e) {
        console.error('Erreur parsing user:', e);
      }
    }
  }, []);

  // ✅ Chargement des activités
  useEffect(() => {
    const fetchActivities = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const API_URL = 'http://localhost:5000/api/activites';
        console.log('Chargement des activités depuis:', API_URL);
        
        const response = await axios.get(API_URL);
        let data = response.data;
        
        console.log('✅ Activités reçues:', data);
        
        // ✅ VÉRIFICATION CRITIQUE - S'assurer que data est un tableau
        if (!Array.isArray(data)) {
          console.warn('⚠️ Données non-tableau, conversion en tableau vide');
          data = [];
        }
        
        // ✅ FILTRER les activités null/undefined
        data = data.filter(activity => activity != null);
        
        console.log(`✅ ${data.length} activités valides`);
        setActivities(data);
        setLoading(false);
      } catch (err) {
        console.error('❌ Erreur de chargement:', err);
        setError('Impossible de charger les activités. Vérifiez que le serveur est démarré (port 5000).');
        setLoading(false);
      }
    };

    fetchActivities();
  }, []);

  // ✅ Catégories basées sur 'type' - AVEC SÉCURISATION
  const getTypes = () => {
    const allTypes = [
      { id: 'all', nom: 'Toutes les activités' }
    ];
    
    // ✅ Éviter les types null/undefined
    const validActivities = activities.filter(a => a && a.type);
    const uniqueTypes = [...new Set(validActivities.map(activity => activity.type))];
    
    uniqueTypes.forEach(type => {
      if (type) {
        const displayName = {
          'ski': 'Ski & Snowboard',
          'randonnee': 'Randonnée',
          'escalade': 'Escalade',
          'vtt': 'VTT',
          'alpinisme': 'Alpinisme',
          'trail': 'Trail',
          'canyoning': 'Canyoning',
          'parapente': 'Parapente'
        }[type] || type.charAt(0).toUpperCase() + type.slice(1);
        
        allTypes.push({ id: type, nom: displayName });
      }
    });
    
    return allTypes;
  };

  // ✅ Grouper par type - AVEC SÉCURISATION
  const activitiesByType = activities.reduce((acc, activity) => {
    if (!activity) return acc; // IGNORER les null
    
    const type = activity.type || 'other';
    if (!acc[type]) {
      acc[type] = [];
    }
    acc[type].push(activity);
    return acc;
  }, {});

  // ✅ FILTRAGE - AVEC SÉCURISATION MAXIMALE
  const filteredByType = (() => {
    // D'abord filtrer les activités invalides
    const validActivities = activities.filter(a => a != null);
    
    if (selectedType === 'all') {
      return validActivities;
    }
    return validActivities.filter(activity => 
      activity && activity.type === selectedType
    );
  })();

  const finalActivities = (() => {
    if (searchTerm.trim() === '') {
      return filteredByType;
    }
    
    const searchLower = searchTerm.toLowerCase();
    return filteredByType.filter(activity => {
      if (!activity) return false;
      
      const searchableText = [
        activity.nom || '',
        activity.description || '',
        activity.lieu || '',
        activity.difficulte || '',
        activity.type || '',
        activity.saison || ''
      ].join(' ').toLowerCase();
      
      return searchableText.includes(searchLower);
    });
  })();

  const handleClearSearch = () => setSearchTerm('');
  const handleResetAll = () => {
    setSearchTerm('');
    setSelectedType('all');
  };
  const handleLoginClick = () => window.location.href = '/login';

  // ✅ LOADING
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header isAuthenticated={isAuthenticated} user={user} onLoginClick={handleLoginClick} />
        <main style={{ flex: 1, padding: '4rem 0' }}>
          <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
            <div style={{ textAlign: 'center', padding: '4rem' }}>
              <div style={{
                display: 'inline-block',
                width: '48px',
                height: '48px',
                border: '3px solid #e5e7eb',
                borderTopColor: '#000',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginBottom: '1rem'
              }}></div>
              <p style={{ color: '#666' }}>Chargement des activités...</p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ✅ ERROR
  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header isAuthenticated={isAuthenticated} user={user} onLoginClick={handleLoginClick} />
        <main style={{ flex: 1, padding: '4rem 0' }}>
          <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
            <div style={{ 
              padding: '3rem 1.5rem', 
              textAlign: 'center',
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '4px'
            }}>
              <h2 style={{ fontSize: '2rem', fontWeight: '300', marginBottom: '1rem', color: '#000' }}>
                Erreur de chargement
              </h2>
              <p style={{ color: '#666', marginBottom: '1.5rem' }}>{error}</p>
              <p style={{ color: '#666', fontSize: '0.875rem' }}>
                Commande: <code style={{ background: '#f4f4f4', padding: '4px 8px' }}>node server.js</code>
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const types = getTypes();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header isAuthenticated={isAuthenticated} user={user} onLoginClick={handleLoginClick} />
      
      <main style={{ flex: 1 }}>
        {/* Hero Section */}
        <section style={{
          padding: '6rem 0',
          backgroundColor: '#fff',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '3rem', fontWeight: 300, marginBottom: '1rem', color: '#000' }}>
                Nos activités de montagne
              </h1>
              <p style={{ color: '#666', maxWidth: '600px', margin: '0 auto 2rem auto', fontSize: '1.125rem', lineHeight: 1.6 }}>
                Découvrez toutes nos activités disponibles. Trouvez l'aventure qui vous correspond.
              </p>
              <div style={{
                fontSize: '0.875rem',
                color: '#666',
                backgroundColor: '#f9fafb',
                padding: '0.5rem 1rem',
                borderRadius: '4px',
                display: 'inline-block',
                marginBottom: '1rem'
              }}>
                {activities.length} activité{activities.length !== 1 ? 's' : ''} disponibles
              </div>
            </div>
          </div>
        </section>

        {/* Section principale */}
        <section style={{ padding: '4rem 0' }}>
          <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
            
            {/* Barre de recherche */}
            <div style={{ 
              padding: '1.5rem', 
              marginBottom: '2rem',
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '4px'
            }}>
              <div style={{ position: 'relative', marginBottom: '1rem' }}>
                <input
                  type="text"
                  placeholder="🔍 Rechercher par nom, lieu, difficulté..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                />
                {searchTerm && (
                  <div style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '0.875rem',
                    color: '#666'
                  }}>
                    {finalActivities.length} résultat{finalActivities.length !== 1 ? 's' : ''}
                  </div>
                )}
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button 
                  onClick={handleClearSearch}
                  disabled={!searchTerm}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: searchTerm ? '#555' : '#e5e7eb',
                    color: searchTerm ? 'white' : '#999',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: searchTerm ? 'pointer' : 'not-allowed',
                    fontSize: '0.875rem'
                  }}
                >
                  Effacer recherche
                </button>
                <button 
                  onClick={handleResetAll}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#000',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}
                >
                  Tout réinitialiser
                </button>
              </div>
            </div>

            {/* Types d'activités */}
            {types.length > 1 && (
              <div style={{ marginBottom: '2.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '400', marginBottom: '1rem', color: '#000' }}>
                  Types d'activités
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                  {types.map(type => {
                    const count = type.id === 'all' 
                      ? activities.length 
                      : (activitiesByType[type.id] || []).length;
                    
                    const isSelected = selectedType === type.id;
                    
                    return (
                      <button
                        key={type.id}
                        onClick={() => setSelectedType(type.id)}
                        style={{
                          padding: '0.75rem 1.5rem',
                          borderRadius: '4px',
                          border: `1px solid ${isSelected ? '#000' : '#d1d5db'}`,
                          backgroundColor: isSelected ? '#000' : 'white',
                          color: isSelected ? 'white' : '#333',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          fontWeight: '400'
                        }}
                      >
                        {type.nom} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Résultats */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                padding: '1rem',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '4px',
                marginBottom: '1.5rem'
              }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '400', marginBottom: '0.5rem', color: '#000' }}>
                  {selectedType === 'all' 
                    ? 'Toutes les activités' 
                    : types.find(t => t.id === selectedType)?.nom || 'Activités'}
                  {searchTerm && ` - Recherche: "${searchTerm}"`}
                </h3>
                <p style={{ color: '#666' }}>
                  {finalActivities.length} activité{finalActivities.length !== 1 ? 's' : ''} trouvée{finalActivities.length !== 1 ? 's' : ''}
                </p>
              </div>

              {finalActivities.length === 0 ? (
                <div style={{ 
                  padding: '3rem 1.5rem', 
                  textAlign: 'center',
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '4px'
                }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '400', marginBottom: '1rem', color: '#000' }}>
                    Aucune activité trouvée
                  </h3>
                  <p style={{ color: '#666', marginBottom: '2rem' }}>
                    Modifiez vos critères de recherche ou explorez d'autres types d'activités.
                  </p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '1.5rem'
                }}>
                  {finalActivities.map((activity, index) => (
                    // ✅ VÉRIFICATION SUPPLÉMENTAIRE avant d'afficher
                    activity && activity.id ? (
                      <ActivityCard 
                        key={activity.id || index} 
                        activity={activity}
                      />
                    ) : (
                      <div key={index} style={{ display: 'none' }}></div>
                    )
                  ))}
                </div>
              )}
            </div>

            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Activities;