import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, X, Save, Calendar, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useApp } from '../../context/AppContext';
import ImageUploader from '../../components/ui/ImageUploader';

const empty = {
  id: '', title_en: '', title_ar: '', status: 'upcoming', category: 'entertainment',
  location_en: '', location_ar: '', date: '', end_date: '',
  desc_en: '', desc_ar: '', image: '', is_free: false,
  price: '', tags: '', color: '#C9A84C', organizer: '', website: '',
};

const statuses = ['upcoming', 'ongoing', 'past'];
const categories = ['entertainment', 'cultural', 'food', 'environment', 'sports'];

export default function AdminEvents() {
  const { language } = useApp();
  const ar = language === 'ar';
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('events').select('*').order('date');
    if (data) setEvents(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setError(''); setModal('add'); };
  const openEdit = (ev) => {
    setForm({ ...ev, tags: ev.tags?.join(', ') ?? '', date: ev.date ?? '', end_date: ev.end_date ?? '' });
    setError('');
    setModal('edit');
  };

  const handleSave = async () => {
    if (!form.id.trim() || !form.title_en.trim() || !form.title_ar.trim()) {
      setError(ar ? 'المعرّف والعنوانان مطلوبان' : 'ID and both titles are required');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      is_free: Boolean(form.is_free),
      date: form.date || null,
      end_date: form.end_date || null,
    };
    const { error: err } = modal === 'add'
      ? await supabase.from('events').insert(payload)
      : await supabase.from('events').update(payload).eq('id', form.id);
    setSaving(false);
    if (err) { setError(err.message); return; }
    setModal(null);
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm(ar ? `حذف الفعالية "${id}"؟` : `Delete event "${id}"?`)) return;
    await supabase.from('events').delete().eq('id', id);
    load();
  };

  const statusBadge = { ongoing: 'bg-green-100 text-green-700', upcoming: 'bg-blue-100 text-blue-700', past: 'bg-gray-100 text-gray-600' };

  const field = (key, label, type = 'text', opts = {}) => (
    <div>
      <label className="block text-xs font-semibold text-on-surface-variant mb-1">{label}</label>
      {type === 'textarea' ? (
        <textarea rows={3} value={form[key] ?? ''} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none resize-none" />
      ) : type === 'checkbox' ? (
        <input type="checkbox" checked={Boolean(form[key])} onChange={e => setForm(p => ({ ...p, [key]: e.target.checked }))} className="w-4 h-4 accent-primary" />
      ) : type === 'select' ? (
        <select value={form[key] ?? ''} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none">
          {opts.options?.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input type={type} value={form[key] ?? ''} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none" {...opts} />
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-surface pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Calendar className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold text-on-surface">
              {ar ? 'إدارة الفعاليات' : 'Manage Events'}
            </h1>
          </div>
          <button onClick={openAdd} className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            {ar ? 'إضافة فعالية' : 'Add Event'}
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold" /></div>
        ) : (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 shadow-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-outline-variant/15 bg-surface-container-low">
                  <th className="text-start px-5 py-3 text-on-surface-variant font-semibold">{ar ? 'العنوان' : 'Title'}</th>
                  <th className="text-start px-4 py-3 text-on-surface-variant font-semibold hidden sm:table-cell">{ar ? 'التصنيف' : 'Category'}</th>
                  <th className="text-start px-4 py-3 text-on-surface-variant font-semibold hidden md:table-cell">{ar ? 'التاريخ' : 'Date'}</th>
                  <th className="text-start px-4 py-3 text-on-surface-variant font-semibold">{ar ? 'الحالة' : 'Status'}</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {events.map(ev => (
                    <motion.tr key={ev.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="border-b border-outline-variant/10 hover:bg-surface-container transition-colors last:border-0">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-on-surface">{ev.title_en}</p>
                        <p className="text-xs text-on-surface-variant">{ev.title_ar}</p>
                      </td>
                      <td className="px-4 py-3 text-on-surface-variant hidden sm:table-cell">{ev.category}</td>
                      <td className="px-4 py-3 text-on-surface-variant hidden md:table-cell">{ev.date ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusBadge[ev.status]}`}>{ev.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 justify-end">
                          <button onClick={() => openEdit(ev)} className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-primary transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(ev.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-on-surface-variant hover:text-red-500 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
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
                  {modal === 'add' ? (ar ? 'إضافة فعالية' : 'Add Event') : (ar ? 'تعديل الفعالية' : 'Edit Event')}
                </h2>
                <button onClick={() => setModal(null)} className="p-2 rounded-xl hover:bg-surface-container transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-4">{error}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('id', ar ? 'المعرّف (ID)' : 'ID', 'text', { disabled: modal === 'edit', placeholder: 'e7' })}
                {field('status', ar ? 'الحالة' : 'Status', 'select', { options: statuses })}
                {field('title_en', ar ? 'العنوان (EN)' : 'Title (EN)')}
                {field('title_ar', ar ? 'العنوان (AR)' : 'Title (AR)')}
                {field('category', ar ? 'التصنيف' : 'Category', 'select', { options: categories })}
                {field('organizer', ar ? 'الجهة المنظمة' : 'Organizer')}
                {field('location_en', ar ? 'المكان (EN)' : 'Location (EN)')}
                {field('location_ar', ar ? 'المكان (AR)' : 'Location (AR)')}
                {field('date', ar ? 'تاريخ البداية' : 'Start Date', 'date')}
                {field('end_date', ar ? 'تاريخ النهاية' : 'End Date', 'date')}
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
                {field('website', ar ? 'الموقع الإلكتروني' : 'Website URL')}
                {field('price', ar ? 'السعر' : 'Price')}
                {field('color', ar ? 'اللون' : 'Color', 'color')}
                <div className="sm:col-span-2">{field('tags', ar ? 'التاقات (مفصولة بفاصلة)' : 'Tags (comma separated)')}</div>
                <div className="flex items-center gap-3">
                  {field('is_free', '', 'checkbox')}
                  <label className="text-sm text-on-surface">{ar ? 'مجاني' : 'Free Entry'}</label>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center disabled:opacity-60">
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
