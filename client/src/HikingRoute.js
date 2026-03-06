import React from 'react';

const HikingRoute = ({ route }) => {
  // Fonction pour déterminer la classe de difficulté
  const getDifficultyStyle = (difficulty) => {
    const diff = difficulty.toLowerCase().replace(' ', '-').replace('é', 'e');
    return {
      backgroundColor: 
        diff.includes('facile') ? '#27ae60' :
        diff.includes('moyen') ? '#f39c12' :
        diff.includes('difficile') ? '#e74c3c' : '#8e44ad',
      color: 'white',
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '0.85rem',
      fontWeight: 'bold',
      textTransform: 'uppercase'
    };
  };

  return (
    <div style={styles.routeCard}>
      <div style={styles.routeHeader}>
        <h3 style={styles.routeTitle}>{route.name}</h3>
        <span style={getDifficultyStyle(route.difficulty)}>
          {route.difficulty}
        </span>
      </div>
      <div style={styles.routeDetails}>
        <div style={styles.routeInfo}>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Distance:</span>
            <span style={styles.infoValue}>{route.distance} km</span>
          </div>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Durée:</span>
            <span style={styles.infoValue}>{route.duration}</span>
          </div>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Dénivelé:</span>
            <span style={styles.infoValue}>+{route.elevationGain} m</span>
          </div>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Altitude max:</span>
            <span style={styles.infoValue}>{route.maxAltitude} m</span>
          </div>
        </div>
        <p style={styles.routeDescription}>{route.description}</p>
        <div style={styles.routeTags}>
          {route.tags.map((tag, index) => (
            <span key={index} style={styles.routeTag}>{tag}</span>
          ))}
        </div>
        <button style={styles.routeButton}>Voir les détails</button>
      </div>
    </div>
  );
};

const styles = {
  routeCard: {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '20px',
    backgroundColor: 'white',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease'
  },
  routeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px'
  },
  routeTitle: {
    fontSize: '1.3rem',
    color: '#2c3e50',
    margin: 0
  },
  routeDetails: {
    marginTop: '16px'
  },
  routeInfo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '12px',
    marginBottom: '16px'
  },
  infoItem: {
    display: 'flex',
    justifyContent: 'space-between',
    borderBottom: '1px solid #ecf0f1',
    paddingBottom: '4px'
  },
  infoLabel: {
    color: '#7f8c8d',
    fontWeight: 500
  },
  infoValue: {
    color: '#2c3e50',
    fontWeight: 'bold'
  },
  routeDescription: {
    color: '#666',
    lineHeight: '1.5',
    marginBottom: '16px'
  },
  routeTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '16px'
  },
  routeTag: {
    backgroundColor: '#ecf0f1',
    color: '#2c3e50',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '0.85rem'
  },
  routeButton: {
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
    width: '100%',
    transition: 'background-color 0.3s'
  }
};

export default HikingRoute;