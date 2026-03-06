import React from 'react';

const Article = ({ article }) => {
  return (
    <div style={styles.articleCard}>
      <img 
        src={article.image} 
        alt={article.title} 
        style={styles.articleImage}
      />
      <div style={styles.articleContent}>
        <h3 style={styles.articleTitle}>{article.title}</h3>
        <p style={styles.articleCategory}>{article.category}</p>
        <p style={styles.articleExcerpt}>{article.excerpt}</p>
        <div style={styles.articleMeta}>
          <span style={styles.articleDate}>{article.date}</span>
          <span style={styles.articleReadTime}>{article.readTime} min de lecture</span>
        </div>
        <button style={styles.articleButton}>Lire la suite</button>
      </div>
    </div>
  );
};

const styles = {
  articleCard: {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    overflow: 'hidden',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease',
    backgroundColor: 'white',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  articleImage: {
    width: '100%',
    height: '200px',
    objectFit: 'cover'
  },
  articleContent: {
    padding: '16px'
  },
  articleTitle: {
    fontSize: '1.25rem',
    marginBottom: '8px',
    color: '#2c3e50'
  },
  articleCategory: {
    display: 'inline-block',
    backgroundColor: '#3498db',
    color: 'white',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '0.85rem',
    marginBottom: '12px'
  },
  articleExcerpt: {
    color: '#666',
    marginBottom: '16px',
    lineHeight: '1.5'
  },
  articleMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.9rem',
    color: '#7f8c8d',
    marginBottom: '16px'
  },
  articleDate: {},
  articleReadTime: {},
  articleButton: {
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'background-color 0.3s',
    width: '100%'
  }
};

export default Article;