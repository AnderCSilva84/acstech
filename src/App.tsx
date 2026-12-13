import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';

const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const Solutions = lazy(() => import('./pages/Solutions'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminSite = lazy(() => import('./pages/AdminSite'));
const ClientPortal = lazy(() => import('./pages/ClientPortal'));
const AdminClients = lazy(() => import('./pages/AdminClients'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return <Layout><Suspense fallback={<div className="page-loader" role="status"><span/>Carregando experiência…</div>}><Routes>
    <Route path="/admin/site" element={<AdminSite/>}/>
    <Route path="/admin/projetos" element={<Admin projectsOnly/>}/>
    <Route path="/admin/carteira" element={<Admin module="clients"/>}/>
    <Route path="/admin/contratos" element={<Admin module="contracts"/>}/>
    <Route path="/admin/financeiro" element={<Admin module="finance"/>}/>
    <Route path="/admin/atendimento" element={<Admin module="support"/>}/>
    <Route path="/admin/configuracoes" element={<Admin module="settings"/>}/>
    <Route path="/" element={<Home/>}/><Route path="/projetos" element={<Projects/>}/><Route path="/projetos/:slug" element={<ProjectDetail/>}/><Route path="/solucoes" element={<Solutions/>}/><Route path="/sobre" element={<About/>}/><Route path="/contato" element={<Contact/>}/><Route path="/cliente" element={<ClientPortal/>}/><Route path="/admin" element={<Admin/>}/><Route path="/admin/clientes" element={<AdminClients/>}/><Route path="*" element={<NotFound/>}/>
  </Routes></Suspense></Layout>;
}
