import { useState } from 'react';
import { CartProvider } from './context/CartContext';
import { MenuPage } from './pages/MenuPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { TrackingPage } from './pages/TrackingPage';

type Page = 'menu' | 'checkout' | 'confirmation' | 'tracking';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('menu');
  const [currentOrderId, setCurrentOrderId] = useState<string>('');
  const [currentOrderNumber, setCurrentOrderNumber] = useState<string>('');

  const handleCheckout = () => {
    setCurrentPage('checkout');
  };

  const handleConfirm = (orderId: string) => {
    setCurrentOrderId(orderId);
    const orderNumber = `FB${Date.now().toString().slice(-6)}`;
    setCurrentOrderNumber(orderNumber);
    setCurrentPage('confirmation');
  };

  const handleTrack = () => {
    setCurrentPage('tracking');
  };

  const handleNewOrder = () => {
    setCurrentOrderId('');
    setCurrentOrderNumber('');
    setCurrentPage('menu');
  };

  return (
    <CartProvider>
      {currentPage === 'menu' && <MenuPage onCheckout={handleCheckout} />}
      {currentPage === 'checkout' && (
        <CheckoutPage onBack={handleNewOrder} onConfirm={handleConfirm} />
      )}
      {currentPage === 'confirmation' && (
        <ConfirmationPage
          orderId={currentOrderId}
          orderNumber={currentOrderNumber}
          onTrack={handleTrack}
          onNewOrder={handleNewOrder}
        />
      )}
      {currentPage === 'tracking' && (
        <TrackingPage orderId={currentOrderId} onBack={handleNewOrder} />
      )}
    </CartProvider>
  );
}

export default App;
