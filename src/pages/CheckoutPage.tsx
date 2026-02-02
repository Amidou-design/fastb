import { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Clock, CreditCard } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { supabase } from '../lib/supabase';
import { DeliveryZone, DeliveryMode } from '../types';

interface CheckoutPageProps {
  onBack: () => void;
  onConfirm: (orderId: string) => void;
}

export function CheckoutPage({ onBack, onConfirm }: CheckoutPageProps) {
  const { items, getCartTotal, clearCart } = useCart();
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('NOW');
  const [selectedZone, setSelectedZone] = useState<string>('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('orange_money');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const subtotal = getCartTotal();

  useEffect(() => {
    loadZones();
  }, []);

  async function loadZones() {
    const { data } = await supabase
      .from('delivery_zones')
      .select('*')
      .eq('active', true);
    if (data) setZones(data);
  }

  const calculateDeliveryFee = () => {
    if (deliveryMode !== 'DELIVERY') return 0;

    const zone = zones.find((z) => z.id === selectedZone);
    if (!zone) return 0;

    if (zone.is_campus && subtotal >= zone.free_delivery_threshold) {
      return 0;
    }

    return zone.base_fee;
  };

  const deliveryFee = calculateDeliveryFee();
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!phone || !name) {
        throw new Error('Veuillez remplir tous les champs obligatoires');
      }

      if (deliveryMode === 'DELIVERY' && !selectedZone) {
        throw new Error('Veuillez sélectionner une zone de livraison');
      }

      const orderNumber = `FB${Date.now().toString().slice(-6)}`;

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_phone: phone,
          customer_name: name,
          customer_address: deliveryMode === 'DELIVERY' ? address : null,
          delivery_mode: deliveryMode,
          delivery_zone_id: deliveryMode === 'DELIVERY' ? selectedZone : null,
          subtotal,
          delivery_fee: deliveryFee,
          total,
          payment_method: paymentMethod,
          payment_status: 'COMPLETED',
          status: 'RECEIVED',
          scheduled_time: deliveryMode === 'SCHEDULED' ? scheduledTime : null,
          notes: notes || null,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.price,
        subtotal: item.product.price * item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      const { error: historyError } = await supabase
        .from('order_status_history')
        .insert({
          order_id: order.id,
          status: 'RECEIVED',
          notes: 'Commande créée et payée',
        });

      if (historyError) throw historyError;

      clearCart();
      onConfirm(order.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const selectedZoneData = zones.find((z) => z.id === selectedZone);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Retour au menu</span>
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Finaliser la commande</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Récapitulatif</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.product.id} className="flex justify-between">
                  <span className="text-gray-700">
                    {item.product.name} x{item.quantity}
                  </span>
                  <span className="font-medium">
                    {item.product.price * item.quantity} F
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Mode de commande
            </h2>
            <div className="space-y-3">
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="mode"
                  value="NOW"
                  checked={deliveryMode === 'NOW'}
                  onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                  className="w-4 h-4 text-orange-500"
                />
                <span className="font-medium">Maintenant</span>
              </label>
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="mode"
                  value="SCHEDULED"
                  checked={deliveryMode === 'SCHEDULED'}
                  onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                  className="w-4 h-4 text-orange-500"
                />
                <span className="font-medium">Commander pour plus tard</span>
              </label>
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="mode"
                  value="DELIVERY"
                  checked={deliveryMode === 'DELIVERY'}
                  onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                  className="w-4 h-4 text-orange-500"
                />
                <span className="font-medium">Livraison</span>
              </label>
            </div>

            {deliveryMode === 'SCHEDULED' && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Heure souhaitée
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
              </div>
            )}

            {deliveryMode === 'DELIVERY' && (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 inline mr-1" />
                    Zone de livraison
                  </label>
                  <select
                    value={selectedZone}
                    onChange={(e) => setSelectedZone(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    required
                  >
                    <option value="">Sélectionner une zone</option>
                    {zones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedZoneData && selectedZoneData.is_campus && subtotal >= selectedZoneData.free_delivery_threshold && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
                    Livraison gratuite pour {selectedZoneData.name} dès {selectedZoneData.free_delivery_threshold} F !
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adresse de livraison
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Précisez le lieu exact"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Vos informations</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom complet *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro de téléphone *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+226 XX XX XX XX"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Remarques (optionnel)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  maxLength={250}
                  placeholder="Précisions pour la commande"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <CreditCard className="w-5 h-5 mr-2" />
              Paiement
            </h2>
            <div className="space-y-3 mb-4">
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="payment"
                  value="orange_money"
                  checked={paymentMethod === 'orange_money'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-4 h-4 text-orange-500"
                />
                <span className="font-medium">Orange Money</span>
              </label>
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="payment"
                  value="moov_money"
                  checked={paymentMethod === 'moov_money'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-4 h-4 text-orange-500"
                />
                <span className="font-medium">Moov Money</span>
              </label>
            </div>

            <div className="space-y-2 border-t pt-4">
              <div className="flex justify-between text-gray-700">
                <span>Sous-total</span>
                <span>{subtotal} F</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Frais de livraison</span>
                <span>{deliveryFee} F</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t">
                <span>Total</span>
                <span>{total} F</span>
              </div>
            </div>

            <p className="text-xs text-gray-500 mt-4">
              Paiement sécurisé. Annulation possible avant préparation, remboursement sous 24h.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white py-4 rounded-lg font-bold text-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Traitement...' : `Payer ${total} F`}
          </button>
        </form>
      </div>
    </div>
  );
}
