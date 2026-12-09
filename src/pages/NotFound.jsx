import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../lib/hooks';
import Icon from '../components/Icon';

export default function NotFound() {
  useDocumentTitle('页面不存在');
  return (
    <div className="page notfound-page">
      <div className="container notfound">
        <span className="notfound-mark">冇</span>
        <p className="eyebrow">404 · NOT FOUND</p>
        <h1>这一页，词库里没有。</h1>
        <p>可能是链接写错了，也可能是这一页还没有整理出来。</p>
        <Link to="/" className="btn btn-primary">
          回首页 <Icon name="arrow" size={16} />
        </Link>
      </div>
    </div>
  );
}
