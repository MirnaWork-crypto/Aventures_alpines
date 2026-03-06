import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Ski = () => {
  const navigate = useNavigate();
  const [selectedRegion, setSelectedRegion] = useState('toutes');
  const [selectedTypeOffre, setSelectedTypeOffre] = useState('tous');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('stations');

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  const [stations, setStations] = useState([]);
  const [offres, setOffres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedOffre, setSelectedOffre] = useState(null);
  const [reservationDate, setReservationDate] = useState('');
  const [nombrePersonnes, setNombrePersonnes] = useState(1);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [reservationMessage, setReservationMessage] = useState('');

  const defaultImage = 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=800&auto=format&fit=crop';

  // ─── Auth ────────────────────────────────────────────────────────────────────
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

  // ─── Fetch ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [stationsRes, offresRes] = await Promise.all([
          fetch('http://localhost:5000/api/stations-ski'),
          fetch('http://localhost:5000/api/offres-ski'),
        ]);

        if (stationsRes.ok) {
          const data = await stationsRes.json();
          setStations(data);
        } else {
          console.error('Erreur stations:', stationsRes.status);
        }

        if (offresRes.ok) {
          const data = await offresRes.json();
          setOffres(data);
        } else {
          console.error('Erreur offres:', offresRes.status);
        }
      } catch (err) {
        console.error('Erreur fetch:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  // FIX PRINCIPAL : comparaison en String pour éviter le mismatch number/string
  const getStation = (stationId) =>
    stations.find((s) => String(s.id) === String(stationId));

  const getStationName = (stationId) =>
    getStation(stationId)?.nom || 'Station inconnue';

  const getOffreImage = (offre) => {
    const station = getStation(offre.station_id);
    return station?.photo_url || offre.image_url || defaultImage;
  };

  const formatPrice = (price) => {
    if (!price) return 'Prix non disponible';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  // FIX : libellés avec accents pour correspondre exactement à la BDD
  const typeOffreLabel = (type) => {
    switch (type) {
      case 'forfait':      return '🎫 Forfait';
      case 'hébergement':  return '🏨 Hébergement';
      case 'pack':         return '🎁 Pack';
      case 'matériel':     return '⛷️ Matériel';
      case 'cours':        return '📚 Cours';
      default:             return type;
    }
  };

  const typeOffreSelectLabel = (type) => {
    switch (type) {
      case 'tous':         return 'Tous les types';
      case 'forfait':      return 'Forfaits';
      case 'hébergement':  return 'Hébergements';
      case 'pack':         return 'Packs';
      case 'matériel':     return 'Matériel';
      case 'cours':        return 'Cours';
      default:             return type;
    }
  };

  // ─── Filtres ─────────────────────────────────────────────────────────────────
  const regions = ['toutes', ...new Set(stations.map((s) => s.region).filter(Boolean))];
  const typesOffres = ['tous', ...new Set(offres.map((o) => o.type_offre).filter(Boolean))];

  const filteredStations = stations.filter((s) => {
    const matchRegion = selectedRegion === 'toutes' || s.region === selectedRegion;
    const matchSearch =
      searchTerm === '' ||
      s.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchRegion && matchSearch;
  });

  const filteredOffres = offres.filter((o) => {
    const matchType = selectedTypeOffre === 'tous' || o.type_offre === selectedTypeOffre;
    const matchSearch =
      searchTerm === '' ||
      o.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getStationName(o.station_id).toLowerCase().includes(searchTerm.toLowerCase());
    return matchType && matchSearch;
  });

  // ─── Réservation ─────────────────────────────────────────────────────────────
  const openReservationModal = (offre, e) => {
    e.stopPropagation();
    if (!isAuthenticated) { navigate('/login'); return; }
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setSelectedOffre(offre);
    setReservationDate(tomorrow.toISOString().split('T')[0]);
    setNombrePersonnes(1);
    setReservationMessage('');
    setShowReservationModal(true);
  };

  const closeReservationModal = () => {
    setShowReservationModal(false);
    setSelectedOffre(null);
    setReservationMessage('');
  };

  const handleReservationSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !user) { navigate('/login'); return; }
    if (!selectedOffre) { setReservationMessage('Erreur : offre non sélectionnée'); return; }

    setReservationLoading(true);
    setReservationMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          membre_id: user.id,
          activite_id: selectedOffre.id,
          type: 'ski',
          date_reservation: reservationDate,
          heure_debut: '09:00:00',
          heure_fin: '17:00:00',
          nombre_personnes: nombrePersonnes,
          prix_total: parseFloat(selectedOffre.prix) * nombrePersonnes,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Erreur ${response.status}`);

      setReservationMessage('Réservation effectuée avec succès !');
      setTimeout(closeReservationModal, 2000);
    } catch (err) {
      setReservationMessage(`Erreur : ${err.message}`);
    } finally {
      setReservationLoading(false);
    }
  };

  // ─── États de chargement ─────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="ski-page">
        <Header />
        <div style={{ textAlign: 'center', padding: '80px' }}>
          <div style={{
            width: '40px', height: '40px',
            border: '3px solid #f3f3f3', borderTopColor: '#000',
            borderRadius: '50%', animation: 'spin 1s linear infinite',
            margin: '0 auto 15px',
          }} />
          <p>Chargement des stations de ski...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="ski-page">
        <Header />
        <div style={{ textAlign: 'center', padding: '80px', color: 'red' }}>
          <h3>Erreur de chargement</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Réessayer</button>
        </div>
        <Footer />
      </div>
    );
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="ski-page">
      <Header />

      {/* Hero */}
      <section style={{
        background: 'linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5)), url(https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=1200&auto=format&fit=crop)',
        backgroundSize: 'cover', backgroundPosition: 'center',
        color: 'white', padding: '80px 20px', textAlign: 'center',
      }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '15px' }}>Ski et Sports de Montagne</h1>
        <p style={{ fontSize: '1.2rem', maxWidth: '800px', margin: '0 auto', opacity: 0.9 }}>
          Découvrez nos stations de ski et nos offres pour des vacances inoubliables
        </p>
      </section>

      {/* Onglets */}
      <section style={{ background: 'white', borderBottom: '1px solid #eee' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '20px', padding: '0 20px' }}>
          {[
            { key: 'stations', label: `Stations de ski (${stations.length})` },
            { key: 'offres',   label: `Offres de ski (${offres.length})` },
          ].map(({ key, label }) => (
            <button key={key} onClick={() => setActiveTab(key)} style={{
              padding: '15px 25px', background: 'none', border: 'none',
              borderBottom: activeTab === key ? '2px solid #000' : '2px solid transparent',
              fontWeight: '600', cursor: 'pointer',
              color: activeTab === key ? '#000' : '#666', fontSize: '1rem',
            }}>
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Filtres */}
      <section style={{ padding: '20px', background: '#f8f9fa', borderBottom: '1px solid #eee' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%', padding: '12px', marginBottom: '15px',
              border: '1px solid #ddd', borderRadius: '4px', fontSize: '1rem',
            }}
          />
          {activeTab === 'stations' && regions.length > 1 && (
            <select value={selectedRegion} onChange={(e) => setSelectedRegion(e.target.value)}
              style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '4px' }}>
              {regions.map((r) => (
                <option key={r} value={r}>{r === 'toutes' ? 'Toutes les régions' : r}</option>
              ))}
            </select>
          )}
          {activeTab === 'offres' && typesOffres.length > 1 && (
            <select value={selectedTypeOffre} onChange={(e) => setSelectedTypeOffre(e.target.value)}
              style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '4px' }}>
              {typesOffres.map((t) => (
                <option key={t} value={t}>{typeOffreSelectLabel(t)}</option>
              ))}
            </select>
          )}
        </div>
      </section>

      {/* Contenu */}
      <section style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>

        {/* ── Stations ── */}
        {activeTab === 'stations' && (
          <>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '30px' }}>Nos stations de ski</h2>
            {filteredStations.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '25px' }}>
                {filteredStations.map((station) => (
                  <div key={station.id} style={{
                    border: '1px solid #eee', borderRadius: '12px', overflow: 'hidden',
                    background: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', transition: 'transform 0.2s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}>
                    <div style={{ height: '200px', overflow: 'hidden' }}>
                      <img
                        src={station.photo_url || defaultImage}
                        alt={station.nom}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { e.target.onerror = null; e.target.src = defaultImage; }}
                      />
                    </div>
                    <div style={{ padding: '20px' }}>
                      <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem' }}>{station.nom}</h3>
                      <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '15px' }}>
                        {station.description?.substring(0, 100)}...
                      </p>
                      <div style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        paddingTop: '15px', borderTop: '1px solid #f0f0f0',
                      }}>
                        <span>⛰️ {station.altitude_min}m – {station.altitude_max}m</span>
                        <span>🎿 {station.nb_pistes} pistes</span>
                      </div>
                      <div style={{ marginTop: '10px', color: '#666', fontSize: '0.9rem' }}>
                        {station.km_pistes} km de pistes
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px', background: '#fafafa', borderRadius: '8px' }}>
                <p>Aucune station trouvée.</p>
              </div>
            )}
          </>
        )}

        {/* ── Offres ── */}
        {activeTab === 'offres' && (
          <>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '30px' }}>Nos offres de ski</h2>
            {offres.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px', background: '#fafafa', borderRadius: '8px' }}>
                <p style={{ fontSize: '1.2rem', color: '#666' }}>Aucune offre disponible pour le moment.</p>
              </div>
            ) : filteredOffres.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '25px' }}>
                {filteredOffres.map((offre) => (
                  <div key={offre.id} style={{
                    border: '1px solid #eee', borderRadius: '12px', overflow: 'hidden',
                    background: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', transition: 'transform 0.2s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}>
                    <div style={{ position: 'relative', height: '200px' }}>
                      {/* Badge type offre */}
                      <div style={{
                        position: 'absolute', top: '10px', right: '10px', zIndex: 1,
                        padding: '6px 12px', background: '#0066cc', color: 'white',
                        borderRadius: '20px', fontSize: '0.8rem', fontWeight: '600',
                      }}>
                        {typeOffreLabel(offre.type_offre)}
                      </div>
                      {/* Image : utilise la photo_url de la station associée */}
                      <img
                        src={getOffreImage(offre)}
                        alt={offre.titre}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { e.target.onerror = null; e.target.src = defaultImage; }}
                      />
                    </div>

                    <div style={{ padding: '20px' }}>
                      <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem' }}>{offre.titre}</h3>
                      <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '10px' }}>
                        📍 {getStationName(offre.station_id)}
                      </p>
                      <p style={{ color: '#555', fontSize: '0.95rem', marginBottom: '15px', lineHeight: '1.5' }}>
                        {offre.description}
                      </p>

                      <div style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        marginBottom: '15px', padding: '10px', background: '#f8f9fa', borderRadius: '8px',
                      }}>
                        <span style={{ fontSize: '1.3rem', fontWeight: '700', color: '#000' }}>
                          {formatPrice(offre.prix)}
                        </span>
                        {offre.reduction && (
                          <span style={{
                            background: '#4caf50', color: 'white',
                            padding: '4px 10px', borderRadius: '20px',
                            fontSize: '0.9rem', fontWeight: '600',
                          }}>
                            {offre.reduction}
                          </span>
                        )}
                      </div>

                      {offre.date_debut && offre.date_fin && (
                        <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '15px' }}>
                          📅 Du {new Date(offre.date_debut).toLocaleDateString('fr-FR')} au {new Date(offre.date_fin).toLocaleDateString('fr-FR')}
                        </div>
                      )}

                      <button
                        onClick={(e) => openReservationModal(offre, e)}
                        style={{
                          width: '100%', padding: '12px', background: '#000', color: 'white',
                          border: 'none', borderRadius: '6px', fontSize: '1rem',
                          fontWeight: '600', cursor: 'pointer', transition: 'background 0.2s',
                        }}
                        onMouseEnter={(e) => (e.target.style.background = '#333')}
                        onMouseLeave={(e) => (e.target.style.background = '#000')}
                      >
                        {isAuthenticated ? 'Réserver cette offre' : 'Se connecter pour réserver'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px', background: '#fafafa', borderRadius: '8px' }}>
                <p>Aucune offre ne correspond à vos critères.</p>
              </div>
            )}
          </>
        )}
      </section>

      {/* ── Modal réservation ── */}
      {showReservationModal && selectedOffre && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
        }} onClick={closeReservationModal}>
          <div style={{
            background: 'white', padding: '30px', borderRadius: '12px',
            maxWidth: '450px', width: '90%', position: 'relative',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          }} onClick={(e) => e.stopPropagation()}>

            <button onClick={closeReservationModal} style={{
              position: 'absolute', top: '15px', right: '20px',
              background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#666',
            }}>×</button>

            <h2 style={{ marginBottom: '20px', fontSize: '1.5rem' }}>Confirmer la réservation</h2>

            {reservationMessage && (
              <div style={{
                padding: '12px', borderRadius: '6px', marginBottom: '20px',
                backgroundColor: reservationMessage.includes('succès') ? '#d4edda' : '#f8d7da',
                color: reservationMessage.includes('succès') ? '#155724' : '#721c24',
              }}>
                {reservationMessage}
              </div>
            )}

            <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
              <p style={{ margin: '5px 0' }}><strong>Offre :</strong> {selectedOffre.titre}</p>
              <p style={{ margin: '5px 0' }}><strong>Station :</strong> {getStationName(selectedOffre.station_id)}</p>
              <p style={{ margin: '5px 0' }}><strong>Prix unitaire :</strong> {formatPrice(selectedOffre.prix)}</p>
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
                  required
                  style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '1rem' }}
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Nombre de personnes *
                </label>
                <input
                  type="number" min="1" max="10"
                  value={nombrePersonnes}
                  onChange={(e) => setNombrePersonnes(parseInt(e.target.value))}
                  required
                  style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '1rem' }}
                />
              </div>

              <div style={{
                textAlign: 'right', fontSize: '1.3rem', fontWeight: 'bold',
                marginBottom: '20px', padding: '10px', background: '#f0f0f0', borderRadius: '6px',
              }}>
                Total : {formatPrice(selectedOffre.prix * nombrePersonnes)}
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={closeReservationModal} style={{
                  padding: '10px 20px', background: '#6c757d', color: 'white',
                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                }}>
                  Annuler
                </button>
                <button type="submit" disabled={reservationLoading} style={{
                  padding: '10px 20px', background: '#000', color: 'white',
                  border: 'none', borderRadius: '4px', cursor: reservationLoading ? 'not-allowed' : 'pointer',
                  opacity: reservationLoading ? 0.7 : 1,
                }}>
                  {reservationLoading ? 'Réservation...' : 'Confirmer'}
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

export default Ski;
