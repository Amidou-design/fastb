import { Plus } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product) => void;
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-4 border border-gray-100">
      <div className="flex flex-col h-full">
        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-32 object-cover rounded-md mb-3"
          />
        )}

        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-1">{product.name}</h3>
          {product.description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between mt-auto pt-3">
          <span className="text-lg font-bold text-gray-900">
            {product.price} F
          </span>
          <button
            onClick={() => onAdd(product)}
            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center space-x-1 transition-colors font-medium"
            aria-label={`Ajouter ${product.name}`}
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </div>
      </div>
    </div>
  );
}
