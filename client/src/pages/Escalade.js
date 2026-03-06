import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Escalade = () => {
  const navigate = useNavigate();
  const [selectedDifficulty, setSelectedDifficulty] = useState('tous');
  const [selectedRegion, setSelectedRegion] = useState('toutes');
  const [searchTerm, setSearchTerm] = useState('');
  
  // États pour l'authentification
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  
  // États pour la réservation
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedSite, setSelectedSite] = useState(null);
  const [reservationDate, setReservationDate] = useState('');
  const [nombrePersonnes, setNombrePersonnes] = useState(1);
  const [guide, setGuide] = useState(false);
  const [materiel, setMateriel] = useState(false);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [reservationMessage, setReservationMessage] = useState('');
  
  // États pour les données BDD
  const [sitesEscalade, setSitesEscalade] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Vérifier l'authentification
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setIsAuthenticated(true);
        setUser(parsedUser);
      } catch (error) {
        console.error('Erreur parsing user:', error);
      }
    }
  }, []);

  // Charger les données depuis la BDD
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        console.log('📡 Chargement des sites escalade depuis la BDD...');
        const sitesRes = await fetch('http://localhost:5000/api/offres-escalade');
        
        if (!sitesRes.ok) {
          throw new Error(`Erreur HTTP ${sitesRes.status}`);
        }
        
        const sitesData = await sitesRes.json();
        console.log('✅ Sites escalade chargés:', sitesData.length);
        setSitesEscalade(sitesData);
        
      } catch (err) {
        console.error('❌ Erreur chargement:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filtrer les sites d'escalade
  const filteredSites = sitesEscalade.filter(site => {
    const matchesDifficulty = selectedDifficulty === 'tous' || 
      (site.niveau && site.niveau.includes(selectedDifficulty));
    const matchesRegion = selectedRegion === 'toutes' || site.region === selectedRegion;
    const matchesSearch = searchTerm === '' || 
      site.nom_site?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      site.region?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      site.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesDifficulty && matchesRegion && matchesSearch;
  });

  // Obtenir les régions uniques
  const regions = ['toutes', ...new Set(sitesEscalade.map(s => s.region).filter(Boolean))];
  
  // Options de difficulté
  const difficultes = ['tous', 'debutant', 'intermediaire', 'expert'];

  // Labels pour les niveaux
  const getNiveauLabel = (niveau) => {
    const labels = {
      'debutant': 'Débutant',
      'intermediaire': 'Intermédiaire',
      'expert': 'Expert',
      'tous': 'Tous niveaux'
    };
    return labels[niveau] || niveau;
  };

  // Couleurs pour les badges
  const getNiveauColor = (niveau) => {
    const colors = {
      'debutant': '#4caf50',
      'intermediaire': '#ff9800',
      'expert': '#f44336',
      'tous': '#2196f3'
    };
    return colors[niveau] || '#999';
  };

  // Prix par personne
  const getPrix = (site) => {
    const prixParSite = {
      1: 45, // Calanques
      2: 65, // Verdon
      3: 55, // Ailefroide
      4: 35, // Fontainebleau
      5: 40, // Saussois
      6: 70, // Buoux
      7: 60, // Céüse
      8: 55, // Presles
      9: 45, // Sainte-Victoire
      10: 38 // Freiburger
    };
    return prixParSite[site.id] || 50;
  };

  // Ouvrir le modal de réservation
  const openReservationModal = (site, e) => {
    e.stopPropagation();
    
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    // Date par défaut = demain
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const formattedDate = tomorrow.toISOString().split('T')[0];
    
    setSelectedSite(site);
    setReservationDate(formattedDate);
    setNombrePersonnes(1);
    setGuide(false);
    setMateriel(false);
    setReservationMessage('');
    setShowReservationModal(true);
  };

  // Fermer le modal
  const closeReservationModal = () => {
    setShowReservationModal(false);
    setSelectedSite(null);
    setReservationMessage('');
  };

  // Calculer le prix total
  const calculerPrixTotal = () => {
    if (!selectedSite) return 0;
    const prixBase = getPrix(selectedSite) * nombrePersonnes;
    const guidePrice = guide ? 30 * nombrePersonnes : 0;
    const materielPrice = materiel ? 15 * nombrePersonnes : 0;
    return prixBase + guidePrice + materielPrice;
  };

  // ✅ Soumettre la réservation (VERSION CORRIGÉE)
  const handleReservationSubmit = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }
    
    if (!selectedSite) {
      setReservationMessage('❌ Erreur: site non sélectionné');
      return;
    }
    
    setReservationLoading(true);
    setReservationMessage('');
    
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token non trouvé');
      }
      
      // ✅ CORRECTION: Utiliser la route /api/reservations (pas reservations-escalade)
      const reservationData = {
        membre_id: user.id,
        activite_id: selectedSite.id,
        type: 'escalade',
        date_reservation: reservationDate,
        heure_debut: '09:00:00',
        heure_fin: '17:00:00',
        nombre_personnes: nombrePersonnes,
        prix_total: calculerPrixTotal()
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
      
      // Lire la réponse texte d'abord pour déboguer
      const responseText = await response.text();
      console.log('📥 Réponse brute:', responseText);
      
      // Essayer de parser en JSON
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error('❌ Réponse non-JSON:', responseText);
        throw new Error('Réponse du serveur invalide');
      }
      
      if (!response.ok) {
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

  if (loading) {
    return (
      <div className="escalade-page">
        <Header />
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <div className="spinner" style={{
            width: '40px',
            height: '40px',
            border: '2px solid #f0f0f0',
            borderTopColor: '#000',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 15px'
          }}></div>
          <p>Chargement des sites d'escalade...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="escalade-page">
        <Header />
        <div style={{ textAlign: 'center', padding: '50px', color: 'red' }}>
          <h3>❌ Erreur de chargement</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Réessayer</button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="escalade-page">
      <Header />
      
      {/* Hero Section */}
      <section style={{
        background: 'linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(https://images.unsplash.com/photo-1522163182402-834f871fd851)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        color: 'white',
        padding: '80px 20px',
        textAlign: 'center'
      }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>Escalade en Montagne</h1>
        <p style={{ fontSize: '1.2rem', maxWidth: '800px', margin: '0 auto', opacity: 0.9 }}>
          Découvrez les plus beaux sites d'escalade de France, des falaises calcaires du Verdon 
          aux blocs de grès de Fontainebleau.
        </p>
        <p style={{ fontSize: '1rem', marginTop: '20px', opacity: 0.7 }}>
          {sitesEscalade.length} sites disponibles • {filteredSites.length} après filtrage
        </p>
      </section>

      {/* Introduction et conseils */}
      <section style={{ padding: '60px 20px', background: '#f8f9fa' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '30px', textAlign: 'center' }}>
            Bien débuter en escalade
          </h2>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '30px'
          }}>
            <div style={{
              background: 'white',
              padding: '30px',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ marginBottom: '20px', color: '#333' }}>🪢 Équipement essentiel</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                <li style={{ marginBottom: '10px' }}>• Baudrier confortable</li>
                <li style={{ marginBottom: '10px' }}>• Chaussons d'escalade</li>
                <li style={{ marginBottom: '10px' }}>• Casque de protection</li>
                <li style={{ marginBottom: '10px' }}>• Système d'assurage (Grigri, reverso)</li>
                <li style={{ marginBottom: '10px' }}>• Mousquetons à vis</li>
                <li style={{ marginBottom: '10px' }}>• Magnésie et sac</li>
              </ul>
            </div>

            <div style={{
              background: 'white',
              padding: '30px',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ marginBottom: '20px', color: '#333' }}>⚠️ Règles de sécurité</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                <li style={{ marginBottom: '10px' }}>• Vérifier son matériel avant chaque sortie</li>
                <li style={{ marginBottom: '10px' }}>• Ne jamais escalader seul</li>
                <li style={{ marginBottom: '10px' }}>• Vérifier la météo</li>
                <li style={{ marginBottom: '10px' }}>• Bien communiquer avec son assureur</li>
                <li style={{ marginBottom: '10px' }}>• Connaître ses limites</li>
                <li style={{ marginBottom: '10px' }}>• Suivre une formation</li>
              </ul>
            </div>

            <div style={{
              background: 'white',
              padding: '30px',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ marginBottom: '20px', color: '#333' }}>💰 Tarifs</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                <li style={{ marginBottom: '10px' }}>• À partir de 35€ / personne</li>
                <li style={{ marginBottom: '10px' }}>• Guide professionnel: +30€</li>
                <li style={{ marginBottom: '10px' }}>• Location matériel: +15€</li>
                <li style={{ marginBottom: '10px' }}>• Tarifs dégressifs pour groupes</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Filtres */}
      <section style={{ padding: '20px', background: 'white', borderBottom: '1px solid #eee' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <input
            type="text"
            placeholder="Rechercher un site..."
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
              value={selectedDifficulty} 
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              style={{ flex: 1, padding: '10px', minWidth: '150px', border: '1px solid #ddd', borderRadius: '4px' }}
            >
              {difficultes.map(diff => (
                <option key={diff} value={diff}>
                  {getNiveauLabel(diff)}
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
          </div>
        </div>
      </section>

      {/* Liste des sites d'escalade */}
      <section style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '1.8rem', marginBottom: '30px' }}>Sites d'escalade</h2>
        
        {filteredSites.length > 0 ? (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', 
            gap: '30px' 
          }}>
            {filteredSites.map(site => (
              <div key={site.id} style={{
                border: '1px solid #eee',
                borderRadius: '12px',
                overflow: 'hidden',
                background: 'white',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                transition: 'transform 0.2s'
              }}>
                <div style={{ position: 'relative', height: '200px' }}>
                  {/* Badge niveau */}
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    padding: '4px 12px',
                    background: getNiveauColor(site.niveau?.split(',')[0]),
                    color: 'white',
                    borderRadius: '20px',
                    fontSize: '0.85rem',
                    zIndex: 1
                  }}>
                    {getNiveauLabel(site.niveau?.split(',')[0])}
                  </div>
                  
                  {/* Badge prix */}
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
                    À partir de {getPrix(site)}€
                  </div>
                  
                  <img 
                    src={site.image_url || 'https://images.unsplash.com/photo-1522163182402-834f871fd851'} 
                    alt={site.nom_site}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1522163182402-834f871fd851';
                    }}
                  />
                </div>
                
                <div style={{ padding: '20px' }}>
                  <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem' }}>{site.nom_site}</h3>
                  <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '10px' }}>
                    {site.region}
                  </p>
                  
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    marginBottom: '10px'
                  }}>
                    <span style={{ background: '#f0f0f0', padding: '4px 10px', borderRadius: '4px', fontSize: '0.9rem' }}>
                      ⏱️ {site.temps_ascension}
                    </span>
                    <span style={{ background: '#f0f0f0', padding: '4px 10px', borderRadius: '4px', fontSize: '0.9rem' }}>
                      📏 {site.hauteur}
                    </span>
                  </div>
                  
                  <p style={{ color: '#555', fontSize: '0.95rem', marginBottom: '15px', lineHeight: '1.5' }}>
                    {site.description}
                  </p>
                  
                  <div style={{ marginBottom: '15px' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#333' }}>Sites remarquables:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '5px' }}>
                      {site.spots?.split(',').map((spot, idx) => (
                        <span key={idx} style={{
                          background: '#f0f0f0',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '0.8rem'
                        }}>
                          {spot.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '15px' }}>
                    <strong>Meilleure saison:</strong> {site.meilleure_saison}
                  </div>

                  {/* BOUTON DE RÉSERVATION */}
                  <button
                    onClick={(e) => openReservationModal(site, e)}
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
                    {isAuthenticated ? 'Réserver ce site' : 'Se connecter pour réserver'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px', background: '#fafafa', borderRadius: '8px' }}>
            <p style={{ fontSize: '1.2rem', color: '#666' }}>
              Aucun site ne correspond à vos critères.
            </p>
          </div>
        )}
      </section>

      {/* MODAL DE RÉSERVATION */}
      {showReservationModal && selectedSite && (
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
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
            maxHeight: '90vh',
            overflowY: 'auto'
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
            
            <h2 style={{ marginBottom: '20px', fontSize: '1.5rem' }}>Réserver ce site</h2>
            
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
              <p style={{ margin: '5px 0', fontSize: '1rem', fontWeight: 'bold' }}>
                {selectedSite.nom_site}
              </p>
              <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#666' }}>
                {selectedSite.region} • {getNiveauLabel(selectedSite.niveau?.split(',')[0])}
              </p>
              <p style={{ margin: '5px 0', fontSize: '0.9rem' }}>
                ⏱️ {selectedSite.temps_ascension} • 📏 {selectedSite.hauteur}
              </p>
            </div>
            
            <form onSubmit={handleReservationSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Date de réservation *
                </label>
                <input
                  type="date"
                  value={reservationDate}
                  onChange={(e) => setReservationDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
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
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Nombre de personnes *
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
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={guide}
                    onChange={(e) => setGuide(e.target.checked)}
                  />
                  <span>Guide professionnel (+30€ / personne)</span>
                </label>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={materiel}
                    onChange={(e) => setMateriel(e.target.checked)}
                  />
                  <span>Location matériel (+15€ / personne)</span>
                </label>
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
                Total: {calculerPrixTotal()}€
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

export default Escalade;