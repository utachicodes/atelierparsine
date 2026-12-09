// Vignette de la liste admin : la photo du produit, sinon les couleurs de ses couches
// (le même ordre que dans le pot), pour reconnaître le produit d'un coup d'œil.
export function ProductVisualMini({ product, photo }) {
  if (photo) return <img className="admin-thumb" src={photo} alt="" loading="lazy" />;
  const colors = product.layers?.steps?.map((s) => s.color)
    || product.layers?.fillings?.map((f) => f.color)
    || ['#e8dccb'];
  return (
    <span className="admin-thumb admin-thumb--drawn" aria-hidden="true">
      {[...colors].reverse().map((c, i) => <i key={i} style={{ background: c }} />)}
    </span>
  );
}
