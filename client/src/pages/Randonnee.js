import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Randonnee = () => {
  const navigate = useNavigate();
  const [selectedRegion, setSelectedRegion] = useState('toutes');
  const [selectedDifficulty, setSelectedDifficulty] = useState('tous');
  const [selectedType, setSelectedType] = useState('tous');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  
  // États pour la réservation
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedOffre, setSelectedOffre] = useState(null);
  const [nombrePersonnes, setNombrePersonnes] = useState(1);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [reservationMessage, setReservationMessage] = useState('');
  
  // États pour les données API
  const [randonnees, setRandonnees] = useState([]);
  const [offres, setOffres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Vérifier l'authentification au chargement
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    console.log('🔍 Vérification auth - Token présent:', !!token);
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        console.log('✅ Utilisateur connecté - ID:', parsedUser.id);
        setIsAuthenticated(true);
        setUser(parsedUser);
      } catch (error) {
        console.error('❌ Erreur parsing user:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  // Charger les données depuis la BDD
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Charger les randonnées
        console.log('📡 Chargement des randonnées depuis la BDD...');
        const randonneesRes = await fetch('http://localhost:5000/api/randonnees');
        
        if (!randonneesRes.ok) {
          throw new Error(`Erreur HTTP ${randonneesRes.status}`);
        }
        
        const randonneesData = await randonneesRes.json();
        console.log('✅ Randonnées chargées:', randonneesData.length);
        setRandonnees(randonneesData);
        
        // Charger les offres
        console.log('📡 Chargement des offres depuis la BDD...');
        const offresRes = await fetch('http://localhost:5000/api/offres-randonnee');
        
        if (!offresRes.ok) {
          throw new Error(`Erreur HTTP ${offresRes.status}`);
        }
        
        const offresData = await offresRes.json();
        console.log('✅ Offres chargées:', offresData.length);
        console.log('📊 Exemple offre:', offresData[0]);
        setOffres(offresData);
        
      } catch (err) {
        console.error('❌ Erreur chargement données:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  // Filtrer les offres
  const filteredOffres = offres.filter(offre => {
    const randonnee = randonnees.find(r => r.id === offre.randonneeId);
    if (!randonnee) return false;
    
    const matchesRegion = selectedRegion === 'toutes' || randonnee.region === selectedRegion;
    const matchesDifficulty = selectedDifficulty === 'tous' || offre.niveauDifficulte === selectedDifficulty;
    const matchesType = selectedType === 'tous' || (offre.type || randonnee.sport) === selectedType;
    const matchesSearch = searchTerm === '' || 
      randonnee.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      offre.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      offre.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesRegion && matchesDifficulty && matchesType && matchesSearch;
  });

  console.log('📊 Offres filtrées:', filteredOffres.length);

  // Obtenir les valeurs uniques pour les filtres
  const regions = ['toutes', ...new Set(randonnees.map(r => r.region).filter(Boolean))];
  const difficultes = ['tous', ...new Set(offres.map(o => o.niveauDifficulte).filter(Boolean))];
  const types = ['tous', ...new Set(offres.map(o => o.type).filter(Boolean))];

  // Formatage de la difficulté en badge
  const getDifficultyBadge = (difficulte) => {
    const colors = {
      'Facile': '#4caf50',
      'Intermédiaire': '#ff9800',
      'Difficile': '#f44336',
      'Expert': '#d32f2f',
      'Très difficile': '#b71c1c'
    };
    return { backgroundColor: colors[difficulte] || '#999' };
  };

  // Icônes pour les types d'activité
  const getTypeIcon = (type) => {
    const icons = {
      'randonnee': '🥾',
      'escalade': '🧗',
      'vtt': '🚵',
      'ski': '⛷️',
      'alpinisme': '⛰️',
      'canyoning': '💧',
      'parapente': '🪂'
    };
    return icons[type] || '🥾';
  };

  // Libellés pour les types
  const getTypeLabel = (type) => {
    const labels = {
      'randonnee': 'Randonnée',
      'escalade': 'Escalade',
      'vtt': 'VTT',
      'ski': 'Ski',
      'alpinisme': 'Alpinisme',
      'canyoning': 'Canyoning',
      'parapente': 'Parapente'
    };
    return labels[type] || 'Randonnée';
  };

  // Gestionnaire pour le bouton de connexion
  const handleLoginClick = () => {
    navigate('/login');
  };

  // Ouvrir le modal de réservation
  const openReservationModal = (offre, e) => {
    e.stopPropagation();
    setSelectedOffre(offre);
    setNombrePersonnes(1);
    setReservationMessage('');
    setShowReservationModal(true);
  };

  // Fermer le modal
  const closeReservationModal = () => {
    setShowReservationModal(false);
    setSelectedOffre(null);
    setReservationMessage('');
  };

  // Soumettre la réservation
  const handleReservationSubmit = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: '/randonnee' } });
      return;
    }
    
    if (!selectedOffre) {
      setReservationMessage('❌ Erreur: offre non sélectionnée');
      return;
    }
    
    setReservationLoading(true);
    setReservationMessage('');
    
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token non trouvé');
      }
      
      console.log('🔑 Token envoyé - ID utilisateur:', user.id);
      
      const reservationData = {
        membre_id: user.id,
        activite_id: selectedOffre.id,
        date_reservation: new Date().toISOString().split('T')[0],
        heure_debut: '09:00:00',
        heure_fin: '17:00:00'
      };
      
      console.log('📤 Envoi réservation:', reservationData);
      
      const response = await fetch('http://localhost:5000/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(reservationData)
      });
      
      const data = await response.json();
      console.log('📥 Réponse:', data);
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setIsAuthenticated(false);
          setUser(null);
          throw new Error('Session expirée. Veuillez vous reconnecter.');
        }
        throw new Error(data.error || `Erreur ${response.status}`);
      }
      
      setReservationMessage('✅ Réservation effectuée avec succès !');
      
      setTimeout(() => {
        closeReservationModal();
      }, 2000);
      
    } catch (error) {
      console.error('❌ Erreur réservation:', error);
      setReservationMessage(`❌ ${error.message}`);
    } finally {
      setReservationLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date non disponible';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  };

  // Image par défaut
  const defaultImage = 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800';

  if (loading) {
    return (
      <div className="randonnee-page">
        <Header onLoginClick={handleLoginClick} isAuthenticated={isAuthenticated} user={user} />
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <div className="spinner"></div>
          <p>Chargement des offres...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="randonnee-page">
        <Header onLoginClick={handleLoginClick} isAuthenticated={isAuthenticated} user={user} />
        <div style={{ textAlign: 'center', padding: '50px', color: 'red' }}>
          <h3>❌ Erreur</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Réessayer</button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="randonnee-page">
      <Header 
        onLoginClick={handleLoginClick} 
        isAuthenticated={isAuthenticated} 
        user={user} 
      />
      
      <section style={{ background: '#f5f5f5', padding: '40px 20px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>Offres de Randonnée</h1>
        <p style={{ fontSize: '1.1rem', color: '#666' }}>
          Découvrez toutes nos offres disponibles
        </p>
        <p style={{ fontSize: '0.9rem', color: '#999', marginTop: '10px' }}>
          {offres.length} offres disponibles • {filteredOffres.length} après filtrage
        </p>
      </section>

      <section style={{ padding: '20px', background: 'white', borderBottom: '1px solid #eee' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <input
            type="text"
            placeholder="Rechercher une offre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              marginBottom: '15px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <select 
              value={selectedType} 
              onChange={(e) => setSelectedType(e.target.value)}
              style={{ flex: 1, padding: '10px', minWidth: '150px', border: '1px solid #ddd', borderRadius: '4px' }}
            >
              {types.map(type => (
                <option key={type} value={type}>
                  {type === 'tous' ? 'Tous les types' : `${getTypeIcon(type)} ${getTypeLabel(type)}`}
                </option>
              ))}
            </select>

            <select 
              value={selectedRegion} 
              onChange={(e) => setSelectedRegion(e.target.value)}
              style={{ flex: 1, padding: '10px', minWidth: '150px', border: '1px solid #ddd', borderRadius: '4px' }}
            >
              {regions.map(region => (
                <option key={region} value={region}>
                  {region === 'toutes' ? 'Toutes les régions' : region}
                </option>
              ))}
            </select>

            <select 
              value={selectedDifficulty} 
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              style={{ flex: 1, padding: '10px', minWidth: '150px', border: '1px solid #ddd', borderRadius: '4px' }}
            >
              {difficultes.map(diff => (
                <option key={diff} value={diff}>
                  {diff === 'tous' ? 'Tous niveaux' : diff}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
        {filteredOffres.length > 0 ? (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', 
            gap: '30px' 
          }}>
            {filteredOffres.map(offre => {
              const randonnee = randonnees.find(r => r.id === offre.randonneeId);
              if (!randonnee) return null;
              
              return (
                <div key={offre.id} style={{
                  border: '1px solid #eee',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  background: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  transition: 'transform 0.2s, boxShadow 0.2s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                >
                  <div style={{ position: 'relative', height: '180px' }}>
                    {/* Badge de type */}
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      left: '10px',
                      padding: '4px 12px',
                      background: 'rgba(0,0,0,0.7)',
                      color: 'white',
                      borderRadius: '20px',
                      fontSize: '0.85rem',
                      zIndex: 1
                    }}>
                      {getTypeIcon(offre.type || randonnee.sport)} {getTypeLabel(offre.type || randonnee.sport)}
                    </div>
                    
                    {/* Badge de difficulté */}
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      padding: '4px 12px',
                      ...getDifficultyBadge(offre.niveau_difficulte || randonnee.difficulte),
                      color: 'white',
                      borderRadius: '20px',
                      fontSize: '0.85rem',
                      zIndex: 1
                    }}>
                      {offre.niveau_difficulte || randonnee.difficulte}
                    </div>
                    
                    {/* Image - PRIORITÉ À L'IMAGE DE L'OFFRE */}
                    <img 
                      src={offre.image || randonnee.imagePrincipale || defaultImage} 
                      alt={offre.titre}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.target.src = defaultImage;
                      }}
                    />
                  </div>
                  
                  <div style={{ padding: '20px' }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem', color: '#333' }}>{offre.titre}</h3>
                    <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '15px' }}>
                      {randonnee.region}
                    </p>
                    
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      marginBottom: '15px' 
                    }}>
                      <span style={{
                        background: '#000',
                        color: 'white',
                        padding: '6px 16px',
                        borderRadius: '20px',
                        fontWeight: 'bold',
                        fontSize: '1.1rem'
                      }}>
                        {formatPrice(offre.prix)}
                      </span>
                      <span style={{
                        background: '#f0f0f0',
                        padding: '6px 16px',
                        borderRadius: '20px',
                        fontSize: '0.95rem',
                        fontWeight: '500'
                      }}>
                        {formatDate(offre.dateDepart)}
                      </span>
                    </div>
                    
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: '1px solid #f0f0f0'
                    }}>
                      <span style={{ color: '#666' }}>Départ:</span>
                      <span style={{ fontWeight: '500' }}>{randonnee.lieuDepart}</span>
                    </div>
                    
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: '1px solid #f0f0f0'
                    }}>
                      <span style={{ color: '#666' }}>Durée:</span>
                      <span style={{ fontWeight: '500' }}>{offre.dureeJours} jours</span>
                    </div>
                    
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: '1px solid #f0f0f0',
                      marginBottom: '15px'
                    }}>
                      <span style={{ color: '#666' }}>Distance:</span>
                      <span style={{ fontWeight: '500' }}>{randonnee.distance} km</span>
                    </div>
                    
                    <p style={{ color: '#555', fontSize: '0.95rem', marginBottom: '20px', lineHeight: '1.5' }}>
                      {offre.description?.substring(0, 100)}...
                    </p>
                    
                    <button 
                      onClick={(e) => openReservationModal(offre, e)}
                      style={{
                        width: '100%',
                        padding: '12px',
                        background: '#000',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        fontWeight: '500',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.target.style.background = '#333'}
                      onMouseLeave={(e) => e.target.style.background = '#000'}
                    >
                      {isAuthenticated ? 'Réserver maintenant' : 'Se connecter pour réserver'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px', background: '#fafafa', borderRadius: '12px' }}>
            <h3 style={{ fontSize: '1.5rem', color: '#333', marginBottom: '10px' }}>
              Aucune offre trouvée
            </h3>
            <p style={{ fontSize: '1.1rem', color: '#666', marginBottom: '20px' }}>
              Aucune offre ne correspond à vos critères de recherche.
            </p>
            <button 
              onClick={() => {
                setSelectedRegion('toutes');
                setSelectedDifficulty('tous');
                setSelectedType('tous');
                setSearchTerm('');
              }}
              style={{
                padding: '12px 30px',
                background: '#000',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontSize: '1rem',
                cursor: 'pointer'
              }}
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </section>

      {showReservationModal && selectedOffre && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }} onClick={closeReservationModal}>
          <div style={{
            background: 'white',
            padding: '30px',
            borderRadius: '12px',
            maxWidth: '450px',
            width: '90%',
            position: 'relative',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
          }} onClick={e => e.stopPropagation()}>
            <button 
              onClick={closeReservationModal}
              style={{
                position: 'absolute',
                top: '15px',
                right: '20px',
                background: 'none',
                border: 'none',
                fontSize: '28px',
                cursor: 'pointer',
                color: '#999'
              }}
            >
              ×
            </button>
            
            <h2 style={{ marginBottom: '20px', fontSize: '1.5rem' }}>Confirmer la réservation</h2>
            
            {reservationMessage && (
              <div style={{
                padding: '12px',
                backgroundColor: reservationMessage.includes('✅') ? '#d4edda' : '#f8d7da',
                color: reservationMessage.includes('✅') ? '#155724' : '#721c24',
                borderRadius: '6px',
                marginBottom: '20px',
                fontSize: '0.95rem'
              }}>
                {reservationMessage}
              </div>
            )}
            
            <div style={{ 
              background: '#f8f8f8', 
              padding: '15px', 
              borderRadius: '8px', 
              marginBottom: '20px' 
            }}>
              <p style={{ margin: '5px 0', fontSize: '1rem' }}>
                <strong>Offre:</strong> {selectedOffre.titre}
              </p>
              <p style={{ margin: '5px 0', fontSize: '1rem' }}>
                <strong>Date:</strong> {formatDate(selectedOffre.dateDepart)}
              </p>
              <p style={{ margin: '5px 0', fontSize: '1rem' }}>
                <strong>Prix:</strong> {formatPrice(selectedOffre.prix)} / personne
              </p>
            </div>
            
            <form onSubmit={handleReservationSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '0.95rem' }}>
                  Nombre de personnes:
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={nombrePersonnes}
                  onChange={(e) => setNombrePersonnes(parseInt(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                  required
                />
              </div>
              
              <div style={{ 
                textAlign: 'right', 
                fontSize: '1.3rem', 
                fontWeight: 'bold',
                marginBottom: '20px',
                padding: '10px',
                background: '#f0f0f0',
                borderRadius: '6px'
              }}>
                Total: {formatPrice(selectedOffre.prix * nombrePersonnes)}
              </div>
              
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  onClick={closeReservationModal}
                  style={{
                    padding: '10px 20px',
                    background: '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.95rem',
                    cursor: 'pointer'
                  }}
                >
                  Annuler
                </button>
                <button 
                  type="submit" 
                  disabled={reservationLoading}
                  style={{
                    padding: '10px 20px',
                    background: '#000',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.95rem',
                    cursor: reservationLoading ? 'not-allowed' : 'pointer',
                    opacity: reservationLoading ? 0.7 : 1
                  }}
                >
                  {reservationLoading ? 'Réservation...' : 'Confirmer la réservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default Randonnee;