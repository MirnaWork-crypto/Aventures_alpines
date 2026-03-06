import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    exploration: [
      { label: 'Randonnées', url: '/randonnees' },
      { label: 'Escalade', url: '/escalade' },
      { label: 'VTT', url: '/vtt' },
      { label: 'Ski', url: '/ski' }
    ],
    ressources: [
      { label: 'Articles', url: '/articles' },
      { label: 'Vidéos', url: '/videos' },
      { label: 'Guides', url: '/guides' },
      { label: 'Blog', url: '/blog' }
    ],
    legal: [
      { label: 'Mentions légales', url: '/mentions-legales' },
      { label: 'Politique de confidentialité', url: '/confidentialite' },
      { label: 'Conditions générales', url: '/conditions' },
      { label: 'Cookies', url: '/cookies' }
    ]
  };

  const socialLinks = [
    { name: 'Facebook', url: '#', icon: 'FB' },
    { name: 'Instagram', url: '#', icon: 'IG' },
    { name: 'YouTube', url: '#', icon: 'YT' },
    { name: 'Twitter', url: '#', icon: 'TW' }
  ];

  const contactInfo = [
    { type: 'Email', value: 'contact@montagne-aventure.com' },
  

  ];

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-grid">
          {/* Section Logo et Description */}
          <div className="footer-section">
            <div className="footer-logo">
            
              <span className="logo-text">Aventures Alpines</span>
            </div>
            <p className="footer-description">
              Découvrez l'essence des sports de montagne à travers nos guides, 
              articles et itinéraires sélectionnés. Explorez les sommets en toute sécurité.
            </p>

          </div>



        </div>

        {/* Section Juridique et Copyright */}
        <div className="footer-bottom">
          <div className="legal-links">
            {footerLinks.legal.map((link) => (
              <a key={link.label} href={link.url} className="legal-link">
                {link.label}
              </a>
            ))}
          </div>
          
          <div className="copyright">
            <p className="copyright-text">
              &copy; {currentYear} Aventures Alpines. Tous droits réservés.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;