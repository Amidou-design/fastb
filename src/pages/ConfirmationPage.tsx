import { CheckCircle, Package } from 'lucide-react';

interface ConfirmationPageProps {
  orderId: string;
  orderNumber: string;
  onTrack: () => void;
  onNewOrder: () => void;
}

export function ConfirmationPage({
  orderId,
  orderNumber,
  onTrack,
  onNewOrder,
}: ConfirmationPageProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-12 h-12 text-green-600" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Commande confirmée !
        </h1>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-gray-600 mb-1">Numéro de commande</p>
          <p className="text-2xl font-bold text-orange-600">{orderNumber}</p>
        </div>

        <p className="text-gray-600 mb-8">
          Vous recevrez des notifications sur WhatsApp pour suivre votre commande.
        </p>

        <div className="space-y-3">
          <button
            onClick={onTrack}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
          >
            <Package className="w-5 h-5" />
            <span>Suivre ma commande</span>
          </button>

          <button
            onClick={onNewOrder}
            className="w-full bg-white hover:bg-gray-50 text-gray-700 py-3 rounded-lg font-semibold transition-colors border border-gray-300"
          >
            Nouvelle commande
          </button>
        </div>

        <p className="text-xs text-gray-500 mt-6">
          Merci d'avoir commandé avec fastB 🍔
        </p>
      </div>
    </div>
  );
}
