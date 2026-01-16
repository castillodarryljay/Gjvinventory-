
import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { Home } from './components/Home';
import { setShopId } from './services/storageService';
import { setFirebaseShopId } from './services/firebaseService';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const Root = () => {
  const [currentView, setCurrentView] = useState<'home' | 'meat' | 'burger'>('home');
  const [isPosMode, setIsPosMode] = useState(false);

  const handleSelectShop = (shopId: 'meat' | 'burger', posMode: boolean = false) => {
    // Set global context for services BEFORE rendering the app
    setShopId(shopId);
    setFirebaseShopId(shopId);
    setIsPosMode(posMode);
    setCurrentView(shopId);
  };

  const handleExit = () => {
    setCurrentView('home');
    setIsPosMode(false);
  };

  if (currentView === 'home') {
    return <Home onSelectShop={handleSelectShop} />;
  }

  return (
    <React.StrictMode>
      <App 
        key={`${currentView}-${isPosMode}`} // Force remount when view/mode changes
        shopName={currentView === 'meat' ? 'Meat Shop' : 'Burger Shop'} 
        onExit={handleExit}
        initialPosMode={isPosMode}
      />
    </React.StrictMode>
  );
};

const root = ReactDOM.createRoot(rootElement);
root.render(<Root />);
