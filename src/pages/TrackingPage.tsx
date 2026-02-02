import { useState, useEffect } from 'react';
import { ArrowLeft, Phone, Clock, MapPin, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order, OrderItem, OrderStatus } from '../types';

interface TrackingPageProps {
  orderId: string;
  onBack: () => void;
}

const statusSteps: { status: OrderStatus; label: string }[] = [
  { status: 'RECEIVED', label: 'Reçue' },
  { status: 'EN_PREPARATION', label: 'En préparation' },
  { status: 'READY', label: 'Prête' },
  { status: 'EN_ROUTE', label: 'En route' },
  { status: 'DELIVERED', label: 'Livrée' },
];

export function TrackingPage({ orderId, onBack }: TrackingPageProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();

    const subscription = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder(payload.new as Order);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [orderId]);

  async function loadOrder() {
    try {
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (orderError) throw orderError;
      setOrder(orderData);

      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId);

      if (itemsError) throw itemsError;
      setItems(itemsData || []);
    } catch (error) {
      console.error('Error loading order:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Commande introuvable</p>
          <button
            onClick={onBack}
            className="text-orange-500 hover:text-orange-600 font-medium"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  const currentStepIndex = statusSteps.findIndex((s) => s.status === order.status);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Retour</span>
        </button>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Commande {order.order_number}
              </h1>
              <p className="text-gray-600 text-sm mt-1">
                {new Date(order.created_at).toLocaleString('fr-FR')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-orange-600">{order.total} F</p>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {statusSteps
              .filter((step) => {
                if (order.delivery_mode === 'DELIVERY') return true;
                return step.status !== 'EN_ROUTE';
              })
              .map((step, index) => {
                const isActive = index <= currentStepIndex;
                const isCurrent = step.status === order.status;

                return (
                  <div key={step.status} className="flex items-center space-x-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isActive
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-200 text-gray-500'
                      }`}
                    >
                      {isActive ? <Check className="w-5 h-5" /> : index + 1}
                    </div>
                    <div className="flex-1">
                      <p
                        className={`font-medium ${
                          isCurrent ? 'text-orange-600' : isActive ? 'text-gray-900' : 'text-gray-500'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>

          {order.status === 'CANCELLED' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="font-semibold text-red-800 mb-1">Commande annulée</p>
              {order.cancellation_reason && (
                <p className="text-sm text-red-700">{order.cancellation_reason}</p>
              )}
              <p className="text-sm text-red-700 mt-2">
                Le remboursement sera effectué sous 24h.
              </p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Détails de la commande</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span className="text-gray-700">
                  {item.product_name} x{item.quantity}
                </span>
                <span className="font-medium">{item.subtotal} F</span>
              </div>
            ))}
            {order.delivery_fee > 0 && (
              <div className="flex justify-between text-gray-700 pt-3 border-t">
                <span>Frais de livraison</span>
                <span>{order.delivery_fee} F</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg pt-3 border-t">
              <span>Total</span>
              <span>{order.total} F</span>
            </div>
          </div>
        </div>

        {order.delivery_mode === 'DELIVERY' && order.customer_address && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <MapPin className="w-5 h-5 mr-2" />
              Adresse de livraison
            </h2>
            <p className="text-gray-700">{order.customer_address}</p>
          </div>
        )}

        {order.scheduled_time && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Heure programmée
            </h2>
            <p className="text-gray-700">
              {new Date(order.scheduled_time).toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <Phone className="w-5 h-5 mr-2" />
            Contact
          </h2>
          <a
            href={`https://wa.me/22670000000?text=Bonjour, j'ai une question sur ma commande ${order.order_number}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-orange-500 hover:text-orange-600 font-medium"
          >
            Contacter le restaurant
          </a>
        </div>
      </div>
    </div>
  );
}
