import { useState, useEffect } from 'react';
import { Clock, CheckCircle, Truck, Package, XCircle, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order, OrderStatus, OrderItem } from '../types';

export function OperatorDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();

    const subscription = supabase
      .channel('orders-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        () => {
          loadOrders();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [statusFilter]);

  async function loadOrders() {
    try {
      let query = supabase
        .from('orders')
        .select('*')
        .neq('status', 'PENDING_PAYMENT')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error loading orders:', error);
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

  async function updateOrderStatus(orderId: string, newStatus: OrderStatus) {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (error) throw error;

      await supabase.from('order_status_history').insert({
        order_id: orderId,
        status: newStatus,
        notes: `Statut changé à ${newStatus}`,
      });

      loadOrders();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  }

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
    loadOrderItems(order.id);
  };

  const getStatusColor = (status: OrderStatus) => {
    const colors: Record<OrderStatus, string> = {
      PENDING_PAYMENT: 'bg-gray-100 text-gray-800',
      PAID: 'bg-blue-100 text-blue-800',
      RECEIVED: 'bg-yellow-100 text-yellow-800',
      EN_PREPARATION: 'bg-orange-100 text-orange-800',
      READY: 'bg-green-100 text-green-800',
      READY_FOR_DELIVERY: 'bg-purple-100 text-purple-800',
      EN_ROUTE: 'bg-indigo-100 text-indigo-800',
      DELIVERED: 'bg-green-100 text-green-800',
      CANCELLED: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: OrderStatus) => {
    const labels: Record<OrderStatus, string> = {
      PENDING_PAYMENT: 'En attente',
      PAID: 'Payée',
      RECEIVED: 'Reçue',
      EN_PREPARATION: 'En préparation',
      READY: 'Prête',
      READY_FOR_DELIVERY: 'Prête pour livraison',
      EN_ROUTE: 'En route',
      DELIVERED: 'Livrée',
      CANCELLED: 'Annulée',
    };
    return labels[status];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Opérateur fastB</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center space-x-2">
          <Filter className="w-5 h-5 text-gray-600" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'ALL')}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          >
            <option value="ALL">Toutes les commandes</option>
            <option value="RECEIVED">Reçues</option>
            <option value="EN_PREPARATION">En préparation</option>
            <option value="READY">Prêtes</option>
            <option value="READY_FOR_DELIVERY">Prêtes pour livraison</option>
            <option value="EN_ROUTE">En route</option>
            <option value="DELIVERED">Livrées</option>
            <option value="CANCELLED">Annulées</option>
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm">
            <div className="p-4 border-b">
              <h2 className="text-xl font-semibold">Commandes ({orders.length})</h2>
            </div>
            <div className="divide-y max-h-[calc(100vh-250px)] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                </div>
              ) : orders.length === 0 ? (
                <div className="p-8 text-center text-gray-500">Aucune commande</div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => handleSelectOrder(order)}
                    className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedOrder?.id === order.id ? 'bg-orange-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-lg">{order.order_number}</span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          order.status
                        )}`}
                      >
                        {getStatusLabel(order.status)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>Client: {order.customer_name || order.customer_phone}</p>
                      <p>Total: {order.total} F</p>
                      <p className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {new Date(order.created_at).toLocaleString('fr-FR')}
                      </p>
                      {order.delivery_mode === 'DELIVERY' && (
                        <p className="flex items-center text-orange-600">
                          <Truck className="w-3 h-3 mr-1" />
                          Livraison
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm">
            <div className="p-4 border-b">
              <h2 className="text-xl font-semibold">Détails de la commande</h2>
            </div>
            {selectedOrder ? (
              <div className="p-6 space-y-6">
                <div>
                  <h3 className="font-semibold text-lg mb-2">
                    Commande {selectedOrder.order_number}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p>
                      <span className="font-medium">Client:</span>{' '}
                      {selectedOrder.customer_name}
                    </p>
                    <p>
                      <span className="font-medium">Téléphone:</span>{' '}
                      {selectedOrder.customer_phone}
                    </p>
                    {selectedOrder.customer_address && (
                      <p>
                        <span className="font-medium">Adresse:</span>{' '}
                        {selectedOrder.customer_address}
                      </p>
                    )}
                    {selectedOrder.notes && (
                      <p>
                        <span className="font-medium">Notes:</span> {selectedOrder.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Articles</h4>
                  <div className="space-y-2">
                    {orderItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm bg-gray-50 p-2 rounded"
                      >
                        <span>
                          {item.product_name} x{item.quantity}
                        </span>
                        <span className="font-medium">{item.subtotal} F</span>
                      </div>
                    ))}
                    {selectedOrder.delivery_fee > 0 && (
                      <div className="flex justify-between text-sm pt-2 border-t">
                        <span>Frais de livraison</span>
                        <span>{selectedOrder.delivery_fee} F</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold pt-2 border-t">
                      <span>Total</span>
                      <span>{selectedOrder.total} F</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold">Actions</h4>

                  {selectedOrder.status === 'RECEIVED' && (
                    <button
                      onClick={() =>
                        updateOrderStatus(selectedOrder.id, 'EN_PREPARATION')
                      }
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
                    >
                      <Package className="w-4 h-4" />
                      <span>Marquer en préparation</span>
                    </button>
                  )}

                  {selectedOrder.status === 'EN_PREPARATION' && (
                    <button
                      onClick={() =>
                        updateOrderStatus(
                          selectedOrder.id,
                          selectedOrder.delivery_mode === 'DELIVERY'
                            ? 'READY_FOR_DELIVERY'
                            : 'READY'
                        )
                      }
                      className="w-full bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Marquer prête</span>
                    </button>
                  )}

                  {selectedOrder.status === 'READY' && (
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-green-800 font-medium">
                        Commande prête pour retrait
                      </p>
                    </div>
                  )}

                  {selectedOrder.status === 'READY_FOR_DELIVERY' && (
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <Truck className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-purple-800 font-medium">
                        En attente du livreur
                      </p>
                    </div>
                  )}

                  {selectedOrder.status === 'DELIVERED' && (
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-green-800 font-medium">Commande livrée</p>
                    </div>
                  )}

                  {selectedOrder.status === 'CANCELLED' && (
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <XCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                      <p className="text-red-800 font-medium">Commande annulée</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                Sélectionnez une commande pour voir les détails
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
