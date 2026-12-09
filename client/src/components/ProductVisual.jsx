import { LiveTub } from './tiramisu/Tub.jsx';
import { ChouxBox } from './choux/Choux.jsx';
import { productPhoto } from '../lib/media.js';

// Visuel d'un produit : la photo si l'atelier en a fourni une,
// sinon la barquette (s'ouvre au survol) ou la boîte, dessinés en SVG.
export default function ProductVisual({ product, preferArt = false }) {
  const photo = productPhoto(product);
  if (photo && !preferArt) {
    return <img className="product-photo" src={photo} alt={product.name} loading="lazy" draggable={false} />;
  }
  if (product.category === 'CHOUX') {
    return (
      <div className="product-art product-art--choux">
        <ChouxBox fillings={product.layers?.fillings} interactive={false} />
      </div>
    );
  }
  return (
    <div className="product-art">
      <LiveTub steps={product.layers?.steps || []} />
    </div>
  );
}
