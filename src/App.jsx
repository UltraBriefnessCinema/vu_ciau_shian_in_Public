import { HashRouter, Route, Routes } from 'react-router-dom';
import { DataProvider, useData } from './context/DataContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Word from './pages/Word';
import Vocabulary from './pages/Vocabulary';
import Jindai from './pages/Jindai';
import Tone from './pages/Tone';
import Jielong from './pages/Jielong';
import Tools from './pages/Tools';
import About from './pages/About';
import NotFound from './pages/NotFound';

function BootError() {
  const { bootError } = useData();
  return (
    <div className="boot-error">
      <span className="eyebrow">数据载入失败</span>
      <h1>没能读到辞典索引</h1>
      <p>{bootError}</p>
      <p className="muted">请检查 data/meta.json 是否存在，或在本地运行 <code>npm run data</code> 重新生成数据。</p>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>重新载入</button>
    </div>
  );
}

function Application() {
  const { bootError } = useData();
  if (bootError) return <BootError />;
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/word" element={<Word />} />
        <Route path="/vocabulary" element={<Vocabulary />} />
        <Route path="/jindai" element={<Jindai />} />
        <Route path="/tone" element={<Tone />} />
        <Route path="/jielong" element={<Jielong />} />
        <Route path="/tools" element={<Tools />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <HashRouter>
      <DataProvider>
        <Application />
      </DataProvider>
    </HashRouter>
  );
}
