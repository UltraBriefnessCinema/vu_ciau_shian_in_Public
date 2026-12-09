import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon';

const navItems = [
  { to: '/', label: '首页', end: true },
  { to: '/word', label: '字音' },
  { to: '/vocabulary', label: '词条' },
  { to: '/tools', label: '方言工具' },
  { to: '/about', label: '关于' },
];
const toolRoutes = ['/tools', '/tone', '/jielong', '/jindai'];
const bottomItems = [
  { to: '/', label: '首页', end: true, icon: 'home' },
  { to: '/word', label: '字音', icon: 'word' },
  { to: '/vocabulary', label: '词条', icon: 'vocabulary' },
  { to: '/tools', label: '工具', icon: 'tools' },
  { to: '/about', label: '关于', icon: 'about' },
];

function Header() {
  const { pathname } = useLocation();
  const toolsActive = toolRoutes.includes(pathname);
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="沪郊乡音辞典首页">
          <span className="brand-title">沪郊乡音辞典</span>
        </Link>
        <nav className="main-nav" aria-label="主导航">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${(isActive || (item.to === '/tools' && toolsActive)) ? ' is-active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="simple-footer">
      <div className="container simple-footer-inner">
        <span className="simple-footer-brand">沪郊乡音辞典</span>
        <nav aria-label="页脚导航">
          <Link to="/word">字音</Link>
          <Link to="/vocabulary">词条</Link>
          <Link to="/jindai">晚清</Link>
          <Link to="/tools">工具</Link>
          <Link to="/about">关于</Link>
        </nav>
        <div className="footer-meta">
          <span>© 2026 沪郊乡音辞典</span>
          <a
            className="footer-github"
            href="https://github.com/UltraBriefnessCinema"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub：mahiro"
          >
            <Icon name="github" size={18} />
            <span>mahiro</span>
          </a>
        </div>
      </div>
    </footer>
  );
}

function BottomNav() {
  const { pathname } = useLocation();
  const toolsActive = toolRoutes.includes(pathname);
  return (
    <nav className="bottom-nav" aria-label="移动端导航">
      {bottomItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `bottom-link${(isActive || (item.to === '/tools' && toolsActive)) ? ' is-active' : ''}`}
        >
          <Icon name={item.icon} size={20} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function ScrollTopButton() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <button
      type="button"
      className={`scroll-top${visible ? ' is-visible' : ''}`}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="回到顶部"
      tabIndex={visible ? 0 : -1}
    >
      <Icon name="up" size={18} />
    </button>
  );
}

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [location.pathname]);
  return null;
}

export default function Layout({ children }) {
  return (
    <>
      <a className="skip-link" href="#main">跳到正文</a>
      <ScrollToTop />
      <Header />
      <main id="main" className="site-main">{children}</main>
      <Footer />
      <BottomNav />
      <ScrollTopButton />
    </>
  );
}
