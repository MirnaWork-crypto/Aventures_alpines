import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);

  // États pour les réservations
  const [reservations, setReservations] = useState([]);
  const [filteredReservations, setFilteredReservations] = useState([]);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // États pour le forum
  const [mesMessages, setMesMessages] = useState([]);
  const [loadingForum, setLoadingForum] = useState(false);

  // États pour les filtres
  const [filterType, setFilterType] = useState('tous');
  const [filterYear, setFilterYear] = useState('tous');
  const [sortOrder, setSortOrder] = useState('recent');

  // États pour l'édition du profil
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    bio: '',
    location: '',
    experienceLevel: 'beginner',
    interests: []
  });

  const interestOptions = [
    'Randonnée', 'Escalade', 'VTT', 'Ski', 'Snowboard',
    'Trail running', 'Alpinisme', 'Canyoning', 'Parapente'
  ];

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');

      if (!token || !userData) {
        navigate('/login');
        return;
      }

      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);

        setEditForm({
          firstName: parsedUser.firstName || '',
          lastName: parsedUser.lastName || '',
          email: parsedUser.email || '',
          phone: parsedUser.phone || '',
          bio: parsedUser.bio || '',
          location: parsedUser.location || '',
          experienceLevel: parsedUser.experienceLevel || 'beginner',
          interests: parsedUser.interests || []
        });

        fetchReservations(token);
        fetchMesMessages(token);

      } catch (error) {
        console.error('Erreur parsing user:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [navigate]);

  // Appliquer les filtres quand les réservations changent
  useEffect(() => {
    let filtered = [...reservations];

    if (filterType !== 'tous') {
      filtered = filtered.filter(r => r.type === filterType);
    }

    if (filterYear !== 'tous') {
      filtered = filtered.filter(r => {
        const year = new Date(r.dateReservation).getFullYear();
        return year.toString() === filterYear;
      });
    }

    filtered.sort((a, b) => {
      if (sortOrder === 'recent') return new Date(b.dateReservation) - new Date(a.dateReservation);
      if (sortOrder === 'ancien') return new Date(a.dateReservation) - new Date(b.dateReservation);
      if (sortOrder === 'prix-croissant') return (a.prix_total || 0) - (b.prix_total || 0);
      if (sortOrder === 'prix-decroissant') return (b.prix_total || 0) - (a.prix_total || 0);
      return 0;
    });

    setFilteredReservations(filtered);
  }, [reservations, filterType, filterYear, sortOrder]);

  const fetchReservations = async (token) => {
    setLoadingReservations(true);
    try {
      const response = await fetch('http://localhost:5000/api/reservations/mes-reservations', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success && data.data) setReservations(data.data);
    } catch (error) {
      console.error('❌ Erreur chargement réservations:', error);
    } finally {
      setLoadingReservations(false);
    }
  };

  // ── Forum ────────────────────────────────────────────────────────────────────
  const fetchMesMessages = async (token) => {
    setLoadingForum(true);
    try {
      const response = await fetch('http://localhost:5000/api/forum/mes-messages', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success && data.data) setMesMessages(data.data);
    } catch (error) {
      console.error('❌ Erreur chargement messages forum:', error);
    } finally {
      setLoadingForum(false);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!window.confirm('Supprimer ce message ?')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/forum/messages/${messageId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setMesMessages(prev => prev.filter(m => m.id !== messageId));
      }
    } catch (error) {
      console.error('❌ Erreur suppression message:', error);
    }
  };

  const handleCancelReservation = async (reservationId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir annuler cette réservation ?')) return;
    setCancellingId(reservationId);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/reservations/${reservationId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Erreur annulation');
      setReservations(prev => prev.filter(r => r.id !== reservationId));
      alert('✅ Réservation annulée avec succès');
    } catch (error) {
      alert(error.message);
    } finally {
      setCancellingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('userLoggedOut'));
    navigate('/login');
  };

  const handleEditToggle = () => setIsEditing(!isEditing);

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox' && name === 'interests') {
      const updatedInterests = checked
        ? [...editForm.interests, value]
        : editForm.interests.filter(i => i !== value);
      setEditForm(prev => ({ ...prev, interests: updatedInterests }));
    } else {
      setEditForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editForm)
      });
      const result = await response.json();
      if (response.ok) {
        localStorage.setItem('user', JSON.stringify({ ...user, ...editForm }));
        setUser(prev => ({ ...prev, ...editForm }));
        setIsEditing(false);
        alert('Profil mis à jour avec succès !');
      } else {
        throw new Error(result.error || 'Erreur lors de la mise à jour');
      }
    } catch (error) {
      alert('Erreur lors de la mise à jour du profil');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date non disponible';
    return new Date(dateString).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const formatPrice = (price) => {
    if (!price) return 'Prix non disponible';
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(price);
  };

  const getAvailableYears = () => {
    const years = reservations.map(r => new Date(r.dateReservation).getFullYear());
    return ['tous', ...new Set(years)].sort((a, b) => b - a);
  };

  const showField = (value) => value && value.trim() !== '';

  const getTypeIcon = (type) => ({ randonnee: '🥾', escalade: '🧗', ski: '⛷️' }[type] || '📅');
  const getTypeLabel = (type) => ({ randonnee: 'Randonnée', escalade: 'Escalade', ski: 'Ski' }[type] || type);

  const getCategorieLabel = (cat) => ({
    general: 'Général', conseils: 'Conseils', recherche: 'Recherche compagnon',
    equipement: 'Équipement', hebergement: 'Hébergement', questions: 'Questions'
  }[cat] || cat);

  const getReservationImage = (reservation) => {
    if (reservation.image) return reservation.image;
    return {
      randonnee: 'https://images.unsplash.com/photo-1551632811-561732d1e306',
      escalade: 'https://images.unsplash.com/photo-1522163182402-834f871fd851',
      ski: 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256'
    }[reservation.type] || 'https://images.unsplash.com/photo-1551632811-561732d1e306';
  };

  if (loading) {
    return (
      <div className="profile-page">
        <Header />
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <div className="spinner"></div>
          <p>Chargement du profil...</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="profile-page">
      <Header />

      <main className="profile-main">
        <div className="profile-container">

          {/* Header du profil */}
          <div className="profile-header">
            <div className="profile-avatar-section">
              <div className="profile-avatar-large">
                {user?.firstName
                  ? `${user.firstName.charAt(0)}${user?.lastName?.charAt(0) || ''}`
                  : (user?.username || user?.email || '?').charAt(0).toUpperCase()}
              </div>
              <div className="profile-info">
                <h1 className="profile-name">
                  {user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : user?.username || user?.email}
                </h1>
                <p className="profile-email">{user?.email}</p>
                <p className="profile-member-since">Membre depuis {formatDate(user?.created_at || user?.createdAt)}</p>
              </div>
            </div>
            <div className="profile-actions">
              <button className="edit-profile-btn" onClick={handleEditToggle}>
                {isEditing ? 'Annuler' : 'Modifier le profil'}
              </button>
              <button className="logout-btn" onClick={handleLogout}>Déconnexion</button>
            </div>
          </div>

          {/* Onglets */}
          <div className="profile-tabs">
            <button className={`profile-tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
              <span className="tab-text">Profil</span>
            </button>
            <button className={`profile-tab ${activeTab === 'activity' ? 'active' : ''}`} onClick={() => setActiveTab('activity')}>
              <span className="tab-text">Activité {reservations.length > 0 && `(${reservations.length})`}</span>
            </button>
            {/* ── NOUVEL ONGLET FORUM ── */}
            <button className={`profile-tab ${activeTab === 'forum' ? 'active' : ''}`} onClick={() => setActiveTab('forum')}>
              <span className="tab-text">💬 Forum {mesMessages.length > 0 && `(${mesMessages.length})`}</span>
            </button>
            <button className={`profile-tab ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
              <span className="tab-text">Paramètres</span>
            </button>
          </div>

          {/* Contenu */}
          <div className="profile-content">
            {isEditing ? (
              <div className="edit-profile-form">
                <h2>Modifier mon profil</h2>
                <form onSubmit={handleProfileUpdate}>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Prénom *</label>
                      <input type="text" name="firstName" value={editForm.firstName} onChange={handleEditChange} required />
                    </div>
                    <div className="form-group">
                      <label>Nom *</label>
                      <input type="text" name="lastName" value={editForm.lastName} onChange={handleEditChange} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Email *</label>
                    <input type="email" name="email" value={editForm.email} onChange={handleEditChange} required />
                  </div>
                  <div className="form-group">
                    <label>Téléphone</label>
                    <input type="tel" name="phone" value={editForm.phone} onChange={handleEditChange} placeholder="+33 1 23 45 67 89" />
                  </div>
                  <div className="form-group">
                    <label>Localisation</label>
                    <input type="text" name="location" value={editForm.location} onChange={handleEditChange} placeholder="Ville, Région" />
                  </div>
                  <div className="form-group">
                    <label>Bio</label>
                    <textarea name="bio" value={editForm.bio} onChange={handleEditChange} placeholder="Parlez-nous de vous..." rows="4" />
                  </div>
                  <div className="form-group">
                    <label>Niveau d'expérience</label>
                    <select name="experienceLevel" value={editForm.experienceLevel} onChange={handleEditChange}>
                      <option value="beginner">Débutant</option>
                      <option value="intermediate">Intermédiaire</option>
                      <option value="advanced">Avancé</option>
                      <option value="expert">Expert</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Centres d'intérêt</label>
                    <div className="interests-grid">
                      {interestOptions.map(interest => (
                        <label key={interest} className="interest-checkbox">
                          <input type="checkbox" name="interests" value={interest} checked={editForm.interests.includes(interest)} onChange={handleEditChange} />
                          <span className="interest-label">{interest}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="save-btn">Enregistrer les modifications</button>
                    <button type="button" className="cancel-btn" onClick={handleEditToggle}>Annuler</button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                {/* ── Profil ── */}
                {activeTab === 'profile' && (
                  <div className="profile-info-section">
                    <div className="info-grid">
                      <div className="info-card">
                        <h3>Informations personnelles</h3>
                        <div className="info-item">
                          <span className="info-label">Nom complet</span>
                          <span className="info-value">{user?.firstName} {user?.lastName}</span>
                        </div>
                        <div className="info-item">
                          <span className="info-label">Email</span>
                          <span className="info-value">{user?.email}</span>
                        </div>
                        {showField(user?.phone) && (
                          <div className="info-item">
                            <span className="info-label">Téléphone</span>
                            <span className="info-value">{user?.phone}</span>
                          </div>
                        )}
                        {showField(user?.location) && (
                          <div className="info-item">
                            <span className="info-label">Localisation</span>
                            <span className="info-value">{user?.location}</span>
                          </div>
                        )}
                      </div>

                      <div className="info-card">
                        <h3>Statistiques</h3>
                        <div className="stats-grid">
                          <div className="stat-item">
                            <span className="stat-number">{reservations.length}</span>
                            <span className="stat-label">Réservations</span>
                          </div>
                          <div className="stat-item">
                            <span className="stat-number">{mesMessages.length}</span>
                            <span className="stat-label">Messages forum</span>
                          </div>
                          <div className="stat-item">
                            <span className="stat-number">0</span>
                            <span className="stat-label">Badges</span>
                          </div>
                          <div className="stat-item">
                            <span className="stat-number">1</span>
                            <span className="stat-label">Membre depuis</span>
                          </div>
                        </div>
                      </div>

                      <div className="info-card">
                        <h3>À propos</h3>
                        {showField(user?.bio) && (
                          <div className="info-item">
                            <span className="info-label">Bio</span>
                            <p className="info-value bio">{user?.bio}</p>
                          </div>
                        )}
                        <div className="info-item">
                          <span className="info-label">Niveau</span>
                          <span className="info-value level-badge">
                            {editForm.experienceLevel === 'beginner' && 'Débutant'}
                            {editForm.experienceLevel === 'intermediate' && 'Intermédiaire'}
                            {editForm.experienceLevel === 'advanced' && 'Avancé'}
                            {editForm.experienceLevel === 'expert' && 'Expert'}
                          </span>
                        </div>
                        {editForm.interests.length > 0 && (
                          <div className="info-item">
                            <span className="info-label">Centres d'intérêt</span>
                            <div className="interests-tags">
                              {editForm.interests.map(interest => (
                                <span key={interest} className="interest-tag">{interest}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Activité / Réservations ── */}
                {activeTab === 'activity' && (
                  <div className="activity-section">
                    <div className="activity-header">
                      <h2>Mes réservations</h2>
                      {reservations.length > 0 && (
                        <div className="filters-bar">
                          <div className="filter-group">
                            <label>Filtrer par type :</label>
                            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="filter-select">
                              <option value="tous">Tous les types</option>
                              <option value="randonnee">🥾 Randonnée</option>
                              <option value="escalade">🧗 Escalade</option>
                              <option value="ski">⛷️ Ski</option>
                            </select>
                          </div>
                          <div className="filter-group">
                            <label>Année :</label>
                            <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="filter-select">
                              {getAvailableYears().map(year => (
                                <option key={year} value={year}>{year === 'tous' ? 'Toutes les années' : year}</option>
                              ))}
                            </select>
                          </div>
                          <div className="filter-group">
                            <label>Trier par :</label>
                            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="filter-select">
                              <option value="recent">Plus récent</option>
                              <option value="ancien">Plus ancien</option>
                              <option value="prix-croissant">Prix croissant</option>
                              <option value="prix-decroissant">Prix décroissant</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {loadingReservations ? (
                      <div className="loading-spinner">
                        <div className="spinner"></div>
                        <p>Chargement des réservations...</p>
                      </div>
                    ) : filteredReservations.length > 0 ? (
                      <div className="reservations-list">
                        {filteredReservations.map(reservation => (
                          <div key={reservation.id} className="reservation-card">
                            <div className="reservation-header">
                              <img
                                src={getReservationImage(reservation)}
                                alt={reservation.titre || 'Réservation'}
                                className="reservation-image"
                                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1551632811-561732d1e306'; }}
                              />
                              <div className="reservation-title">
                                <div className="title-row">
                                  <h3>{reservation.titre || 'Réservation'}</h3>
                                  <span className="activity-type-badge">
                                    {getTypeIcon(reservation.type)} {getTypeLabel(reservation.type)}
                                  </span>
                                </div>
                                <p className="randonnee-name">{reservation.region || 'Montagne'}</p>
                              </div>
                            </div>
                            <div className="reservation-details">
                              <div className="detail-row">
                                <span className="detail-label">Date :</span>
                                <span>{formatDate(reservation.dateReservation)}</span>
                              </div>
                              {reservation.type === 'ski' && (
                                <div className="detail-row">
                                  <span className="detail-label">Personnes :</span>
                                  <span>{reservation.nombre_personnes || 1}</span>
                                </div>
                              )}
                              {reservation.type === 'randonnee' && (
                                <div className="detail-row">
                                  <span className="detail-label">Heure :</span>
                                  <span>{reservation.heureDebut} - {reservation.heureFin}</span>
                                </div>
                              )}
                              <div className="detail-row">
                                <span className="detail-label">Prix :</span>
                                <span className="price">{formatPrice(reservation.prix_total)}</span>
                              </div>
                            </div>
                            <div className="reservation-actions">
                              <button
                                className="cancel-reservation-btn"
                                onClick={() => handleCancelReservation(reservation.id)}
                                disabled={cancellingId === reservation.id}
                              >
                                {cancellingId === reservation.id ? 'Annulation...' : 'Annuler la réservation'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="activity-empty">
                        <h3>Aucune réservation pour le moment</h3>
                        <p>Parcourez nos offres et réservez votre prochaine aventure !</p>
                        <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', marginTop: '20px', flexWrap: 'wrap' }}>
                          <button className="explore-btn" onClick={() => navigate('/randonnee')}>🥾 Randonnée</button>
                          <button className="explore-btn" onClick={() => navigate('/escalade')} style={{ background: '#333' }}>🧗 Escalade</button>
                          <button className="explore-btn" onClick={() => navigate('/ski')} style={{ background: '#666' }}>⛷️ Ski</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Forum ── */}
                {activeTab === 'forum' && (
                  <div className="activity-section">
                    <div className="activity-header">
                      <h2>Mes messages du forum</h2>
                      <button
                        onClick={() => navigate('/itineraire')}
                        style={{
                          padding: '10px 20px', background: '#000', color: 'white',
                          border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer'
                        }}
                      >
                        + Nouvelle discussion
                      </button>
                    </div>

                    {loadingForum ? (
                      <div className="loading-spinner">
                        <div className="spinner"></div>
                        <p>Chargement des messages...</p>
                      </div>
                    ) : mesMessages.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {mesMessages.map(msg => (
                          <div key={msg.id} style={{
                            border: '1px solid #e0e0e0', borderRadius: '12px',
                            padding: '20px', background: 'white',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{msg.titre}</h3>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0, marginLeft: '10px' }}>
                                <span style={{
                                  background: '#e3f2fd', color: '#1976d2',
                                  padding: '2px 10px', borderRadius: '4px', fontSize: '0.8rem'
                                }}>
                                  {getCategorieLabel(msg.categorie)}
                                </span>
                                <span style={{
                                  background: '#f0f0f0', color: '#666',
                                  padding: '2px 10px', borderRadius: '4px', fontSize: '0.8rem'
                                }}>
                                  👁 {msg.vues || 0}
                                </span>
                                <span style={{
                                  background: msg.statut === 'actif' ? '#e8f5e9' : '#f5f5f5',
                                  color: msg.statut === 'actif' ? '#2e7d32' : '#666',
                                  padding: '2px 10px', borderRadius: '4px', fontSize: '0.8rem'
                                }}>
                                  {msg.statut === 'actif' ? 'Actif' : msg.statut}
                                </span>
                              </div>
                            </div>

                            <p style={{ color: '#555', lineHeight: '1.6', marginBottom: '15px', fontSize: '0.95rem' }}>
                              {msg.message}
                            </p>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ color: '#999', fontSize: '0.85rem' }}>
                                📅 {formatDate(msg.created_at)}
                              </span>
                              <button
                                onClick={() => handleDeleteMessage(msg.id)}
                                style={{
                                  padding: '6px 14px', background: 'white',
                                  color: '#e53935', border: '1px solid #e53935',
                                  borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem'
                                }}
                              >
                                Supprimer
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="activity-empty">
                        <h3>Aucun message pour le moment</h3>
                        <p>Rejoignez les discussions sur notre forum de randonnée !</p>
                        <button
                          className="explore-btn"
                          onClick={() => navigate('/itineraire')}
                          style={{ marginTop: '15px' }}
                        >
                          💬 Aller au forum
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Paramètres ── */}
                {activeTab === 'settings' && (
                  <div className="settings-section">
                    <h2>Paramètres du compte</h2>
                    <div className="settings-grid">
                      <div className="settings-card">
                        <h3>Notifications</h3>
                        <div className="setting-item">
                          <label className="setting-label">
                            <input type="checkbox" defaultChecked />
                            <span>Newsletter</span>
                          </label>
                          <p className="setting-description">Recevoir les actualités et promotions</p>
                        </div>
                        <div className="setting-item">
                          <label className="setting-label">
                            <input type="checkbox" defaultChecked />
                            <span>Notifications par email</span>
                          </label>
                          <p className="setting-description">Recevoir des emails pour les nouvelles fonctionnalités</p>
                        </div>
                      </div>
                      <div className="settings-card">
                        <h3>Sécurité</h3>
                        <div className="setting-item">
                          <button className="security-btn">Changer le mot de passe</button>
                        </div>
                      </div>
                      <div className="settings-card danger-zone">
                        <h3>Zone de danger</h3>
                        <div className="setting-item">
                          <button className="delete-account-btn">Supprimer mon compte</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Profile;