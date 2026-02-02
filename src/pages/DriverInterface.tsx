import { useState, useEffect } from 'react';
import { MapPin, Phone, CheckCircle, Navigation } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order, OrderItem } from '../types';

export function DriverInterface() {
  const [deliveries, setDeliveries] = useState<Order[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeliveries();

    const subscription = supabase
      .channel('deliveries-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        () => {
          loadDeliveries();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function loadDeliveries() {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .in('status', ['READY_FOR_DELIVERY', 'EN_ROUTE'])
        .eq('delivery_mode', 'DELIVERY')
        .order('created_at', { ascending: true });

      if (error) throw error;
      setDeliveries(data || []);
    } catch (error) {
      console.error('Error loading deliveries:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadOrderItems(orderId: string) {
    const { data } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);
    setOrderItems(data || []);
  }

  async function updateDeliveryStatus(orderId: string, status: 'EN_ROUTE' | 'DELIVERED') {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (error) throw error;

      await supabase.from('order_status_history').insert({
        order_id: orderId,
        status,
        notes: status === 'EN_ROUTE' ? 'Livraison en cours' : 'Commande livrée',
      });

      loadDeliveries();
      if (status === 'DELIVERED') {
        setSelectedDelivery(null);
        setOrderItems([]);
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  }

  const handleSelectDelivery = (order: Order) => {
    setSelectedDelivery(order);
    loadOrderItems(order.id);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-orange-500 text-white">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold">Livraisons fastB</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
          </div>
        ) : deliveries.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Aucune livraison en attente
            </h2>
            <p className="text-gray-600">Toutes les livraisons sont terminées !</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-semibold">
                  Livraisons en attente ({deliveries.length})
                </h2>
              </div>
            </div>

            {deliveries.map((delivery) => (
              <div
                key={delivery.id}
                className={`bg-white rounded-lg shadow-sm p-5 ${
                  selectedDelivery?.id === delivery.id ? 'ring-2 ring-orange-500' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {delivery.order_number}
                    </h3>
                    <p className="text-gray-600">{delivery.customer_name}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      delivery.status === 'EN_ROUTE'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    {delivery.status === 'EN_ROUTE' ? 'En cours' : 'À livrer'}
                  </span>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-600">Adresse</p>
                      <p className="font-medium">{delivery.customer_address}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Phone className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-600">Téléphone</p>
                      <a
                        href={`tel:${delivery.customer_phone}`}
                        className="font-medium text-orange-600 hover:text-orange-700"
                      >
                        {delivery.customer_phone}
                      </a>
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <button
                      onClick={() => handleSelectDelivery(delivery)}
                      className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                    >
                      {selectedDelivery?.id === delivery.id
                        ? 'Masquer les détails'
                        : 'Voir les articles'}
                    </button>
                  </div>

                  {selectedDelivery?.id === delivery.id && (
                    <div className="mt-4 space-y-2 bg-gray-50 p-4 rounded-lg">
                      {orderItems.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span>
                            {item.product_name} x{item.quantity}
                          </span>
                          <span className="font-medium">{item.subtotal} F</span>
                        </div>
                      ))}
                      <div className="flex justify-between font-bold pt-2 border-t">
                        <span>Total</span>
                        <span>{delivery.total} F</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  {delivery.status === 'READY_FOR_DELIVERY' && (
                    <button
                      onClick={() => updateDeliveryStatus(delivery.id, 'EN_ROUTE')}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
                    >
                      <Navigation className="w-5 h-5" />
                      <span>Démarrer la livraison</span>
                    </button>
                  )}

                  {delivery.status === 'EN_ROUTE' && (
                    <button
                      onClick={() => updateDeliveryStatus(delivery.id, 'DELIVERED')}
                      className="w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
                    >
                      <CheckCircle className="w-5 h-5" />
                      <span>Marquer comme livrée</span>
                    </button>
                  )}

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      delivery.customer_address || ''
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-white hover:bg-gray-50 text-gray-700 py-3 rounded-lg font-semibold transition-colors border border-gray-300 flex items-center justify-center space-x-2"
                  >
                    <MapPin className="w-5 h-5" />
                    <span>Ouvrir dans Maps</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
