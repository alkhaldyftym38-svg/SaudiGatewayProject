import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, X, Save, MapPin, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useApp } from '../../context/AppContext';
import ImageUploader from '../../components/ui/ImageUploader';

const empty = {
  id: '', name_en: '', name_ar: '', category: 'UNESCO',
  location_en: '', location_ar: '', desc_en: '', desc_ar: '',
  image: '', visit_hours_en: '', visit_hours_ar: '',
  permit_required: false, tags: '', color: '#C9A84C',
};

const categories = ['UNESCO', 'historical', 'natural', 'cultural'];

export default function AdminHeritage() {
  const { language } = useApp();
  const ar = language === 'ar';
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('heritage_sites').select('*').order('id');
    if (data) setSites(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setError(''); setModal('add'); };
  const openEdit = (site) => {
    setForm({ ...site, tags: site.tags?.join(', ') ?? '' });
    setError('');
    setModal('edit');
  };

  const handleSave = async () => {
    if (!form.id.trim() || !form.name_en.trim() || !form.name_ar.trim()) {
      setError(ar ? 'المعرّف والاسمان مطلوبان' : 'ID and both names are required');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      permit_required: Boolean(form.permit_required),
    };
    const { error: err } = modal === 'add'
      ? await supabase.from('heritage_sites').insert(payload)
      : await supabase.from('heritage_sites').update(payload).eq('id', form.id);
    setSaving(false);
    if (err) { setError(err.message); return; }
    setModal(null);
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm(ar ? `حذف الموقع "${id}"؟` : `Delete site "${id}"?`)) return;
    await supabase.from('heritage_sites').delete().eq('id', id);
    load();
  };

  const field = (key, label, type = 'text', opts = {}) => (
    <div>
      <label className="block text-xs font-semibold text-on-surface-variant mb-1">{label}</label>
      {type === 'textarea' ? (
        <textarea
          rows={3}
          value={form[key] ?? ''}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none resize-none"
          {...opts}
        />
      ) : type === 'checkbox' ? (
        <input
          type="checkbox"
          checked={Boolean(form[key])}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.checked }))}
          className="w-4 h-4 accent-primary"
        />
      ) : type === 'select' ? (
        <select
          value={form[key] ?? ''}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none"
        >
          {opts.options?.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input
          type={type}
          value={form[key] ?? ''}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none"
          {...opts}
        />
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-surface pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <MapPin className="w-6 h-6 text-gold" />
            <h1 className="text-2xl font-bold text-on-surface">
              {ar ? 'إدارة مواقع التراث' : 'Manage Heritage Sites'}
            </h1>
          </div>
          <button onClick={openAdd} className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            {ar ? 'إضافة موقع' : 'Add Site'}
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold" /></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnimatePresence>
              {sites.map(site => (
                <motion.div
                  key={site.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 shadow-card overflow-hidden"
                >
                  <div className="h-36 overflow-hidden relative">
                    <img src={site.image} alt={site.name_en} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute bottom-2 left-3 text-white text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{ background: site.color }}>{site.category}</span>
                  </div>
                  <div className="p-4">
                    <p className="font-bold text-on-surface text-sm mb-0.5">{site.name_en}</p>
                    <p className="text-on-surface-variant text-xs mb-3">{site.name_ar}</p>
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(site)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-outline-variant/30 text-xs font-semibold text-on-surface hover:border-primary hover:text-primary transition-colors">
                        <Pencil className="w-3.5 h-3.5" /> {ar ? 'تعديل' : 'Edit'}
                      </button>
                      <button onClick={() => handleDelete(site.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-red-200 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" /> {ar ? 'حذف' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={e => e.target === e.currentTarget && setModal(null)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-on-surface">
                  {modal === 'add' ? (ar ? 'إضافة موقع تراثي' : 'Add Heritage Site') : (ar ? 'تعديل الموقع' : 'Edit Site')}
                </h2>
                <button onClick={() => setModal(null)} className="p-2 rounded-xl hover:bg-surface-container transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-4">{error}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('id', ar ? 'المعرّف (ID)' : 'ID', 'text', { disabled: modal === 'edit', placeholder: 'h7' })}
                {field('category', ar ? 'التصنيف' : 'Category', 'select', { options: categories })}
                {field('name_en', ar ? 'الاسم (EN)' : 'Name (EN)')}
                {field('name_ar', ar ? 'الاسم (AR)' : 'Name (AR)')}
                {field('location_en', ar ? 'الموقع (EN)' : 'Location (EN)')}
                {field('location_ar', ar ? 'الموقع (AR)' : 'Location (AR)')}
                <div className="sm:col-span-2">{field('desc_en', ar ? 'الوصف (EN)' : 'Description (EN)', 'textarea')}</div>
                <div className="sm:col-span-2">{field('desc_ar', ar ? 'الوصف (AR)' : 'Description (AR)', 'textarea')}</div>
                <div className="sm:col-span-2">
                  <ImageUploader
                    value={form.image ?? ''}
                    onChange={url => setForm(p => ({ ...p, image: url }))}
                    label={ar ? 'الصورة' : 'Image'}
                    ar={ar}
                  />
                </div>
                {field('visit_hours_en', ar ? 'ساعات الزيارة (EN)' : 'Visit Hours (EN)')}
                {field('visit_hours_ar', ar ? 'ساعات الزيارة (AR)' : 'Visit Hours (AR)')}
                {field('color', ar ? 'اللون' : 'Color', 'color')}
                <div className="sm:col-span-2">{field('tags', ar ? 'التاقات (مفصولة بفاصلة)' : 'Tags (comma separated)')}</div>
                <div className="flex items-center gap-3">
                  {field('permit_required', ar ? 'يتطلب تصريح' : 'Permit Required', 'checkbox')}
                  <label className="text-sm text-on-surface">{ar ? 'يتطلب تصريح' : 'Permit Required'}</label>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={handleSave} disabled={saving}
                  className="btn-primary flex-1 justify-center disabled:opacity-60">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {ar ? 'حفظ' : 'Save'}
                </button>
                <button onClick={() => setModal(null)} className="btn-outline flex-1 justify-center">
                  {ar ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
