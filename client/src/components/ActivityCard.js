import React from 'react';

function ActivityCard({ activity }) {
  // ✅ PROTECTION - Si activité n'existe pas
  if (!activity) {
    return null;
  }

  // ✅ DÉBOGAGE - À GARDER TEMPORAIREMENT
  console.log('🎴 ActivityCard reçoit:', {
    id: activity.id,
    nom: activity.nom,
    image_url: activity.image_url,
    type: activity.type
  });

  // ✅ BONNE URL DU BACKEND - CORRIGÉE !!!
  const BACKEND_URL = 'http://localhost:5000'; // ✅ Changé de 3001 à 5000
  
  // ✅ Construction de l'URL complète de l'image
  const getFullImageUrl = (url) => {
    if (!url) return null;
    
    // Si c'est déjà une URL complète
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    
    // Nettoyer l'URL
    let cleanUrl = url;
    if (cleanUrl.startsWith('/')) {
      cleanUrl = cleanUrl.substring(1);
    }
    
    // Essayer différents chemins possibles
    const possiblePaths = [
      `${BACKEND_URL}/${cleanUrl}`,           // /randonnee1.jpg
      `${BACKEND_URL}/uploads/${cleanUrl}`,   // /uploads/randonnee1.jpg
      `${BACKEND_URL}/images/${cleanUrl}`,    // /images/randonnee1.jpg
      `${BACKEND_URL}/public/${cleanUrl}`     // /public/randonnee1.jpg
    ];
    
    // Retourner le premier chemin (le plus probable)
    return possiblePaths[1]; // Par défaut /uploads/
  };

  // ✅ Extraire les propriétés
  const {
    id,
    nom,
    description,
    difficulte,
    duree,
    distance,
    elevation,
    type,
    image_url  // ✅ Nom exact de votre BDD
  } = activity;

  // ✅ Générer l'URL de l'image
  const imageUrl = getFullImageUrl(image_url);
  
  console.log(`🖼️ Activité ${id} - ${nom}:`, {
    original: image_url,
    full: imageUrl
  });

  // ✅ Couleur selon difficulté
  const getDifficultyColor = (difficulte) => {
    const diff = (difficulte || '').toLowerCase();
    if (diff.includes('facile')) return '#4caf50';
    if (diff.includes('moyen')) return '#ff9800';
    if (diff.includes('difficile')) return '#f44336';
    if (diff.includes('intermédiaire')) return '#ff9800';
    return '#9e9e9e';
  };

  return (
    <div style={{
      width: '320px',
      backgroundColor: 'white',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      transition: 'transform 0.2s, box-shadow 0.2s',
      cursor: 'pointer'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-4px)';
      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'translateY(0)';
      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
    }}>
      
      {/* Image */}
      <div style={{ 
        position: 'relative', 
        height: '180px', 
        backgroundColor: '#f5f5f5'
      }}>
        {imageUrl ? (
          <img 
            src={imageUrl}
            alt={nom || 'Activité'}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
            onError={(e) => {
              console.error(`❌ Erreur chargement: ${imageUrl}`);
              // Essayer le chemin alternatif
              const altUrl = `${BACKEND_URL}/images/${image_url}`;
              if (e.target.src !== altUrl) {
                console.log(`🔄 Tentative avec: ${altUrl}`);
                e.target.src = altUrl;
              } else {
                // Afficher placeholder
                e.target.style.display = 'none';
                e.target.parentElement.innerHTML = `
                  <div style="display:flex; align-items:center; justify-content:center; height:100%; background:#eee;">
                    <span style="font-size:48px;">🏔️</span>
                  </div>
                `;
              }
            }}
          />
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            backgroundColor: '#e0e0e0',
            fontSize: '48px'
          }}>
            🏔️
          </div>
        )}
        
        {/* Badge difficulté */}
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          backgroundColor: getDifficultyColor(difficulte),
          color: 'white',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
        }}>
          {difficulte || 'Non spécifié'}
        </div>
      </div>

      {/* Contenu */}
      <div style={{ padding: '20px' }}>
        <h3 style={{
          margin: '0 0 10px 0',
          fontSize: '1.2rem',
          fontWeight: '600',
          color: '#2c3e50'
        }}>
          {nom || 'Activité sans nom'}
        </h3>

        <p style={{
          margin: '0 0 15px 0',
          color: '#666',
          fontSize: '0.9rem',
          lineHeight: '1.5'
        }}>
          {description || 'Aucune description disponible'}
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
          marginBottom: '15px'
        }}>
          {duree && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '1.1rem' }}>⏱️</span>
              <span style={{ fontSize: '0.85rem', color: '#666' }}>{duree}</span>
            </div>
          )}
          
          {distance && distance !== 'N/A' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '1.1rem' }}>📏</span>
              <span style={{ fontSize: '0.85rem', color: '#666' }}>{distance}</span>
            </div>
          )}
          
          {elevation && elevation !== 'N/A' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '1.1rem' }}>⛰️</span>
              <span style={{ fontSize: '0.85rem', color: '#666' }}>{elevation}</span>
            </div>
          )}
          
          {type && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '1.1rem' }}>🏷️</span>
              <span style={{
                fontSize: '0.85rem',
                color: '#666',
                textTransform: 'capitalize'
              }}>
                {type}
              </span>
            </div>
          )}
        </div>

        <button style={{
          width: '100%',
          padding: '10px',
          backgroundColor: '#3498db',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          fontSize: '0.9rem',
          fontWeight: '500',
          cursor: 'pointer',
          transition: 'background-color 0.2s'
        }}
        onMouseEnter={(e) => e.target.style.backgroundColor = '#2980b9'}
        onMouseLeave={(e) => e.target.style.backgroundColor = '#3498db'}>
          Voir les détails
        </button>
      </div>
    </div>
  );
}

export default ActivityCard;