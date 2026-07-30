/** Tokens y estilos como objetos JS (camelCase). */

export const tokens = {
  ink: '#14221c',
  inkSoft: '#3d4f45',
  paper: '#f6f3ec',
  paperDeep: '#ebe4d6',
  sage: '#5f7a68',
  sageDeep: '#3e5a4a',
  moss: '#1e3a2f',
  coral: '#c45c4a',
  gold: '#c4a35a',
  white: '#ffffff',
  line: 'rgba(20, 34, 28, 0.12)',
  fontDisplay: '"Fraunces", "Georgia", serif',
  fontBody: '"Sora", "Helvetica Neue", sans-serif',
  max: '1100px',
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
};

export const styles = {
  root: {
    margin: 0,
    padding: 0,
    fontFamily: tokens.fontBody,
    color: tokens.ink,
    background: tokens.paper,
    lineHeight: 1.6,
    WebkitFontSmoothing: 'antialiased',
  },

  skipLink: {
    position: 'absolute',
    left: '-9999px',
    top: 0,
    background: tokens.moss,
    color: tokens.white,
    padding: '0.75rem 1rem',
    zIndex: 1000,
  },

  nav: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.5rem',
    transition: `background 0.4s ${tokens.ease}, backdrop-filter 0.4s ${tokens.ease}`,
  },

  navScrolled: {
    background: 'rgba(246, 243, 236, 0.88)',
    backdropFilter: 'blur(12px)',
    borderBottom: `1px solid ${tokens.line}`,
  },

  navBrand: {
    fontFamily: tokens.fontDisplay,
    fontSize: '1.15rem',
    fontWeight: 500,
    letterSpacing: '0.02em',
    color: tokens.white,
    textDecoration: 'none',
  },

  navBrandScrolled: {
    color: tokens.ink,
  },

  navLinks: {
    display: 'flex',
    gap: '1.25rem',
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },

  navLink: {
    color: 'rgba(255,255,255,0.9)',
    textDecoration: 'none',
    fontSize: '0.8rem',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    fontWeight: 500,
  },

  navLinkScrolled: {
    color: tokens.inkSoft,
  },

  hero: {
    position: 'relative',
    minHeight: '100dvh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    padding: '0 1.5rem 4.5rem',
    overflow: 'hidden',
    color: tokens.white,
  },

  heroBg: {
    position: 'absolute',
    inset: 0,
    backgroundImage: `
      linear-gradient(165deg, rgba(20,34,28,0.25) 0%, rgba(30,58,47,0.75) 55%, rgba(20,34,28,0.92) 100%),
      radial-gradient(ellipse 80% 60% at 70% 20%, rgba(196,163,90,0.35), transparent 55%),
      linear-gradient(120deg, #3e5a4a 0%, #1e3a2f 40%, #0f241c 100%)
    `,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    zIndex: 0,
  },

  heroGrain: {
    position: 'absolute',
    inset: 0,
    opacity: 0.18,
    zIndex: 1,
    pointerEvents: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`,
  },

  heroContent: {
    position: 'relative',
    zIndex: 2,
    maxWidth: '42rem',
  },

  heroTag: {
    fontFamily: tokens.fontBody,
    fontSize: '0.85rem',
    letterSpacing: '0.22em',
    textTransform: 'uppercase',
    opacity: 0.85,
    marginBottom: '1rem',
    fontWeight: 400,
  },

  heroTitle: {
    fontFamily: tokens.fontDisplay,
    fontSize: 'clamp(3.2rem, 12vw, 6.5rem)',
    fontWeight: 400,
    lineHeight: 0.95,
    letterSpacing: '-0.02em',
    margin: '0 0 1.25rem',
    fontOpticalSizing: 'auto',
  },

  heroSub: {
    fontSize: 'clamp(1rem, 2.5vw, 1.2rem)',
    maxWidth: '28rem',
    opacity: 0.92,
    margin: '0 0 0.75rem',
    fontWeight: 300,
  },

  heroDate: {
    fontFamily: tokens.fontDisplay,
    fontSize: '1.15rem',
    fontStyle: 'italic',
    opacity: 0.9,
    marginBottom: '2rem',
  },

  ctaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },

  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.95rem 1.6rem',
    background: tokens.coral,
    color: tokens.white,
    textDecoration: 'none',
    border: 'none',
    fontFamily: tokens.fontBody,
    fontSize: '0.9rem',
    fontWeight: 600,
    letterSpacing: '0.04em',
    cursor: 'pointer',
    transition: `transform 0.25s ${tokens.ease}, background 0.25s ${tokens.ease}`,
  },

  btnGhost: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.95rem 1.6rem',
    background: 'transparent',
    color: tokens.white,
    textDecoration: 'none',
    border: '1px solid rgba(255,255,255,0.45)',
    fontFamily: tokens.fontBody,
    fontSize: '0.9rem',
    fontWeight: 500,
    letterSpacing: '0.04em',
    cursor: 'pointer',
  },

  section: {
    padding: '5rem 1.5rem',
    maxWidth: tokens.max,
    margin: '0 auto',
  },

  sectionAlt: {
    background: tokens.paperDeep,
  },

  sectionWide: {
    padding: '5rem 0',
  },

  sectionLabel: {
    fontSize: '0.75rem',
    letterSpacing: '0.2em',
    textTransform: 'uppercase',
    color: tokens.sage,
    marginBottom: '0.75rem',
    fontWeight: 600,
  },

  sectionTitle: {
    fontFamily: tokens.fontDisplay,
    fontSize: 'clamp(2rem, 5vw, 3rem)',
    fontWeight: 400,
    lineHeight: 1.15,
    margin: '0 0 1.5rem',
    color: tokens.moss,
  },

  lead: {
    fontSize: '1.1rem',
    color: tokens.inkSoft,
    maxWidth: '36rem',
    margin: '0 0 1.25rem',
  },

  countdownWrap: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: '0.75rem',
    maxWidth: '32rem',
    margin: '0 auto',
    textAlign: 'center',
  },

  countdownCell: {
    padding: '1.25rem 0.5rem',
    background: tokens.white,
    borderBottom: `3px solid ${tokens.sage}`,
  },

  countdownNum: {
    fontFamily: tokens.fontDisplay,
    fontSize: 'clamp(1.8rem, 5vw, 2.6rem)',
    color: tokens.moss,
    lineHeight: 1,
    display: 'block',
  },

  countdownLabel: {
    fontSize: '0.7rem',
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: tokens.inkSoft,
    marginTop: '0.5rem',
    display: 'block',
  },

  venueGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '2.5rem',
    marginTop: '2rem',
  },

  venueBlock: {
    borderTop: `1px solid ${tokens.line}`,
    paddingTop: '1.5rem',
  },

  venueTime: {
    fontFamily: tokens.fontDisplay,
    fontSize: '2rem',
    color: tokens.coral,
    margin: '0 0 0.5rem',
  },

  venuePlace: {
    fontSize: '1.2rem',
    fontWeight: 600,
    margin: '0 0 0.35rem',
  },

  venueAddress: {
    color: tokens.inkSoft,
    margin: '0 0 1rem',
  },

  mapLink: {
    color: tokens.sageDeep,
    fontWeight: 600,
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
  },

  dressCode: {
    marginTop: '2.5rem',
    padding: '1.25rem 0',
    borderTop: `1px solid ${tokens.line}`,
    fontFamily: tokens.fontDisplay,
    fontSize: '1.25rem',
    fontStyle: 'italic',
    color: tokens.moss,
  },

  form: {
    display: 'grid',
    gap: '1.1rem',
    maxWidth: '32rem',
  },

  label: {
    display: 'block',
    fontSize: '0.8rem',
    fontWeight: 600,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    marginBottom: '0.4rem',
    color: tokens.inkSoft,
  },

  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '0.85rem 1rem',
    border: `1px solid ${tokens.line}`,
    background: tokens.white,
    fontFamily: tokens.fontBody,
    fontSize: '1rem',
    color: tokens.ink,
    outline: 'none',
  },

  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '0.85rem 1rem',
    border: `1px solid ${tokens.line}`,
    background: tokens.white,
    fontFamily: tokens.fontBody,
    fontSize: '1rem',
    color: tokens.ink,
    minHeight: '6rem',
    resize: 'vertical',
    outline: 'none',
  },

  radioRow: {
    display: 'flex',
    gap: '1.5rem',
    flexWrap: 'wrap',
  },

  radioLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    fontSize: '1rem',
  },

  honeypot: {
    position: 'absolute',
    left: '-10000px',
    opacity: 0,
    height: 0,
    width: 0,
    overflow: 'hidden',
  },

  formMsg: {
    padding: '0.85rem 1rem',
    fontSize: '0.95rem',
  },

  formOk: {
    background: 'rgba(62, 90, 74, 0.12)',
    color: tokens.moss,
  },

  formErr: {
    background: 'rgba(196, 92, 74, 0.12)',
    color: tokens.coral,
  },

  ibanBox: {
    marginTop: '1.5rem',
    padding: '1.25rem 0',
    borderTop: `1px solid ${tokens.line}`,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 'clamp(0.85rem, 2.5vw, 1rem)',
    letterSpacing: '0.04em',
    wordBreak: 'break-all',
  },

  galleryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.75rem',
    padding: '0 1.5rem',
    maxWidth: tokens.max,
    margin: '0 auto',
  },

  galleryItem: {
    position: 'relative',
    aspectRatio: '4 / 5',
    overflow: 'hidden',
    background: tokens.sageDeep,
  },

  galleryImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
    transition: `transform 0.6s ${tokens.ease}`,
  },

  galleryPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'flex-end',
    padding: '1rem',
    background: `
      linear-gradient(160deg, #5f7a68 0%, #1e3a2f 100%)
    `,
    color: 'rgba(255,255,255,0.85)',
    fontFamily: tokens.fontDisplay,
    fontSize: '1.1rem',
    fontStyle: 'italic',
  },

  faqList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    maxWidth: '40rem',
  },

  faqItem: {
    borderTop: `1px solid ${tokens.line}`,
    padding: '1.25rem 0',
  },

  faqQ: {
    fontWeight: 600,
    margin: '0 0 0.5rem',
    fontSize: '1.05rem',
  },

  faqA: {
    margin: 0,
    color: tokens.inkSoft,
  },

  footer: {
    padding: '3rem 1.5rem',
    background: tokens.moss,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },

  footerBrand: {
    fontFamily: tokens.fontDisplay,
    fontSize: '1.75rem',
    color: tokens.white,
    margin: '0 0 0.5rem',
  },

  footerNote: {
    margin: 0,
    fontSize: '0.9rem',
    opacity: 0.8,
  },

  reveal: {
    opacity: 0,
    transform: 'translateY(1.25rem)',
    transition: `opacity 0.8s ${tokens.ease}, transform 0.8s ${tokens.ease}`,
  },

  revealIn: {
    opacity: 1,
    transform: 'translateY(0)',
  },
};

/** Media helpers applied via classes in base CSS */
export const mq = {
  md: 720,
  lg: 960,
};
