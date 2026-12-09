import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Cursor from './components/fx/Cursor.jsx';
import { IntroProvider } from './components/fx/Preloader.jsx';
import { SmoothScroll } from './components/fx/fx.jsx';
import { scrollToTop } from './lib/lenis.js';

import Welcome from './pages/Welcome.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Catalogue from './pages/Catalogue.jsx';
import Cart from './pages/Cart.jsx';
import Orders from './pages/Orders.jsx';
import Admin from './pages/Admin.jsx';
import Atelier from './pages/Atelier.jsx';

// Authentification et atelier : mises en page plein écran, sans barre ni pied de page.
const bare = ['/login', '/register', '/forgot-password', '/reset-password', '/atelier'];

function AnimatedRoutes() {
  const location = useLocation();
  const isBare = bare.includes(location.pathname);

  return (
    <>
      {!isBare && <Navbar />}
      <main className="main-content">
        {/* mode="wait" : l'ancienne page sort (rideau) avant que la nouvelle n'entre. */}
        <AnimatePresence mode="wait" initial={false} onExitComplete={scrollToTop}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Welcome />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/catalogue" element={<Catalogue />} />
            <Route path="/atelier" element={<Atelier />} />
            <Route path="/panier" element={<Cart />} />
            <Route path="/commandes" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>
      {!isBare && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <IntroProvider>
              <SmoothScroll />
              <Cursor />
              <div className="grain" aria-hidden="true" />
              <div className="app-shell">
                <AnimatedRoutes />
              </div>
            </IntroProvider>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
