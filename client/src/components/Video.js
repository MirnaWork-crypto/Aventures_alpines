import React from 'react';

const Video = ({ video }) => {
  return (
    <div style={styles.videoCard}>
      <div style={styles.videoContainer}>
        <iframe
          src={video.url}
          title={video.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={styles.videoIframe}
        ></iframe>
      </div>
      <div style={styles.videoInfo}>
        <h3 style={styles.videoTitle}>{video.title}</h3>
        <p style={styles.videoDescription}>{video.description}</p>
        <div style={styles.videoMeta}>
          <span style={styles.videoDuration}>Durée: {video.duration}</span>
          <span style={styles.videoViews}>{video.views} vues</span>
        </div>
        <p style={styles.videoAuthor}>Par: {video.author}</p>
      </div>
    </div>
  );
};

const styles = {
  videoCard: {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    overflow: 'hidden',
    backgroundColor: 'white',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  videoContainer: {
    position: 'relative',
    paddingBottom: '56.25%',
    height: 0,
    overflow: 'hidden'
  },
  videoIframe: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    border: 0
  },
  videoInfo: {
    padding: '16px'
  },
  videoTitle: {
    fontSize: '1.2rem',
    marginBottom: '8px',
    color: '#2c3e50'
  },
  videoDescription: {
    color: '#666',
    marginBottom: '12px',
    lineHeight: '1.4'
  },
  videoMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.9rem',
    color: '#7f8c8d',
    marginBottom: '8px'
  },
  videoDuration: {},
  videoViews: {},
  videoAuthor: {
    fontSize: '0.9rem',
    color: '#3498db'
  }
};

export default Video;