import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import api from '../../api.js';
import { errorMessage, labels } from '../../utils/format.js';
import { resolveImage } from '../../lib/media.js';
import { lockScroll } from '../../lib/lenis.js';
import { ease } from '../../lib/motion.js';

const EMPTY = {
  name: '', slug: '', category: 'TIRAMISU', format: 'POT_380ML',
  price: 2000, stock: 10, description: '', imageUrl: null,
};

// « Tiramisu Oreo, 380 ml » → « tiramisu-oreo-380-ml »
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

// Réduit la photo dans le navigateur (1600 px max, JPEG) avant l'envoi :
// une photo de téléphone de 5 Mo devient ~300 Ko.
function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      reject(new Error('Choisissez une image JPEG, PNG ou WebP.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible.')); };
    img.src = url;
  });
}

// Panneau d'édition d'un produit (ou de création si `product` est null).
export default function ProductEditor({ product, onClose, onSaved, onRemoved }) {
  const creating = !product;
  const [form, setForm] = useState(() => (product ? { ...EMPTY, ...product } : EMPTY));
  const [slugTouched, setSlugTouched] = useState(!creating);
  const [newImage, setNewImage] = useState(null);       // data URL à envoyer
  const [imageRemoved, setImageRemoved] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    lockScroll(true);
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => { lockScroll(false); window.removeEventListener('keydown', onKey); };
  }, [busy, onClose]);

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'name' && !slugTouched) next.slug = slugify(value);
      return next;
    });
  };

  const preview = newImage || (imageRemoved ? null : resolveImage(form.imageUrl));

  async function pickFile(file) {
    if (!file) return;
    setError('');
    try {
      setNewImage(await compressImage(file));
      setImageRemoved(false);
      setLinkMode(false);
    } catch (err) {
      setError(err.message);
    }
  }

  function removeImage() {
    setNewImage(null);
    setImageRemoved(true);
    setForm((f) => ({ ...f, imageUrl: null }));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        category: form.category,
        format: form.format,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description.trim(),
      };
      // Lien collé à la main (pas une photo envoyée) : on l'enregistre tel quel.
      const typedLink = !newImage && !imageRemoved && form.imageUrl && !form.imageUrl.startsWith('/api/');
      if (typedLink) body.imageUrl = form.imageUrl.trim();
      if (imageRemoved && !newImage) body.imageUrl = null;

      let saved = creating
        ? (await api.post('/admin/products', body)).data
        : (await api.patch(`/admin/products/${product.id}`, body)).data;

      if (newImage) {
        saved = (await api.put(`/admin/products/${saved.id}/image`, { dataUrl: newImage })).data;
      } else if (imageRemoved && product?.imageUrl?.startsWith('/api/')) {
        saved = (await api.delete(`/admin/products/${saved.id}/image`)).data;
      }
      onSaved(saved, creating);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.delete(`/admin/products/${product.id}`);
      onRemoved(product, data);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const ordered = product?.orderCount > 0;

  return (
    <motion.div
      className="editor-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !busy && onClose()}
    >
      <motion.form
        className="editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.55, ease: ease.out }}
      >
        <header className="editor-head">
          <h2 id="editor-title">{creating ? 'Nouveau produit' : 'Modifier le produit'}</h2>
          <button type="button" className="editor-close" onClick={onClose} disabled={busy} aria-label="Fermer sans enregistrer">×</button>
        </header>

        <div className="editor-body">
          {/* ----- Photo ----- */}
          <section className="editor-section">
            <span className="editor-label">Photo</span>
            <div
              className={`photo-drop ${dragging ? 'is-dragging' : ''} ${preview ? 'has-photo' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files[0]); }}
            >
              {preview ? (
                <img src={preview} alt="Aperçu de la photo du produit" />
              ) : (
                <div className="photo-empty">
                  <strong>Glissez une photo ici</strong>
                  <span>ou utilisez le bouton ci-dessous. Sans photo, le produit est dessiné automatiquement.</span>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pickFile(e.target.files[0])} />
            <div className="photo-actions">
              <button type="button" className="btn btn-outline btn-small" onClick={() => fileRef.current.click()}>
                {preview ? 'Changer la photo' : 'Choisir une photo'}
              </button>
              {preview && <button type="button" className="btn-link" onClick={removeImage}>Retirer la photo</button>}
              {!linkMode && <button type="button" className="btn-link" onClick={() => setLinkMode(true)}>Utiliser un lien</button>}
            </div>
            {linkMode && (
              <label className="editor-field">
                <span>Lien de l’image</span>
                <input
                  type="text"
                  inputMode="url"
                  placeholder="https://… ou /images/…"
                  value={form.imageUrl && !form.imageUrl.startsWith('/api/') ? form.imageUrl : ''}
                  onChange={(e) => { setNewImage(null); setImageRemoved(false); setForm((f) => ({ ...f, imageUrl: e.target.value || null })); }}
                />
              </label>
            )}
          </section>

          {/* ----- Informations ----- */}
          <section className="editor-section">
            <label className="editor-field">
              <span>Nom</span>
              <input required minLength={2} maxLength={150} value={form.name} onChange={set('name')} placeholder="Tiramisu Oreo, 380 ml" />
            </label>
            <label className="editor-field">
              <span>Description</span>
              <textarea required minLength={5} rows={3} value={form.description} onChange={set('description')} placeholder="Ce que contient le dessert." />
            </label>
            <div className="editor-row">
              <label className="editor-field">
                <span>Catégorie</span>
                <select value={form.category} onChange={set('category')}>
                  <option value="TIRAMISU">Tiramisu</option>
                  <option value="CHOUX">Choux à la crème</option>
                </select>
              </label>
              <label className="editor-field">
                <span>Format</span>
                <select value={form.format} onChange={set('format')}>
                  {['POT_380ML', 'POT_200ML', 'BOX_6'].map((f) => <option key={f} value={f}>{labels[f]}</option>)}
                </select>
              </label>
            </div>
            <div className="editor-row">
              <label className="editor-field">
                <span>Prix (FCFA)</span>
                <input required type="number" min="1" value={form.price} onChange={set('price')} />
              </label>
              <label className="editor-field">
                <span>Stock</span>
                <input required type="number" min="0" value={form.stock} onChange={set('stock')} />
                <small>0 = affiché « Rupture de stock ».</small>
              </label>
            </div>
            <details className="editor-advanced">
              <summary>Adresse du produit (avancé)</summary>
              <label className="editor-field">
                <span>Identifiant dans l’adresse</span>
                <input
                  required
                  pattern="[a-z0-9\-]+"
                  value={form.slug}
                  onChange={(e) => { setSlugTouched(true); set('slug')(e); }}
                />
                <small>Lettres minuscules, chiffres et tirets. Rempli automatiquement depuis le nom.</small>
              </label>
            </details>
          </section>

          {/* ----- Suppression ----- */}
          {!creating && (
            <section className="editor-section editor-danger">
              <span className="editor-label">{ordered ? 'Retirer de la carte' : 'Supprimer'}</span>
              <p>
                {ordered
                  ? `Ce produit apparaît dans ${product.orderCount} commande(s) : il sera archivé (retiré de la carte, gardé dans l’historique). Vous pourrez le remettre en vente.`
                  : 'Ce produit n’a jamais été commandé : il sera supprimé définitivement.'}
              </p>
              <AnimatePresence mode="wait" initial={false}>
                {confirmDelete ? (
                  <motion.div key="confirm" className="danger-confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button type="button" className="btn btn-danger btn-small" onClick={remove} disabled={busy}>
                      {ordered ? 'Oui, retirer de la carte' : 'Oui, supprimer'}
                    </button>
                    <button type="button" className="btn-link" onClick={() => setConfirmDelete(false)} disabled={busy}>Annuler</button>
                  </motion.div>
                ) : (
                  <motion.button key="ask" type="button" className="btn btn-outline-danger btn-small" onClick={() => setConfirmDelete(true)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {ordered ? 'Retirer de la carte' : 'Supprimer le produit'}
                  </motion.button>
                )}
              </AnimatePresence>
            </section>
          )}
        </div>

        <footer className="editor-foot">
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="editor-foot-actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Annuler</button>
            <button type="submit" className="btn btn-dark" disabled={busy}>
              {busy ? 'Enregistrement…' : creating ? 'Ajouter à la carte' : 'Enregistrer'}
            </button>
          </div>
        </footer>
      </motion.form>
    </motion.div>
  );
}
