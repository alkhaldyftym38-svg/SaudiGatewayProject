import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, X, Save, Loader2, ArrowLeft, Banknote, Layers, ListOrdered, Target, Link2,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useApp } from '../../context/AppContext';

const TABS = [
  { id: 'sectors', icon: Layers, en: 'Sectors', ar: 'القطاعات' },
  { id: 'steps', icon: ListOrdered, en: 'Steps', ar: 'الخطوات' },
  { id: 'vision', icon: Target, en: 'Vision 2030', ar: 'رؤية 2030' },
  { id: 'resources', icon: Link2, en: 'Resource links', ar: 'روابط الموارد' },
];

const emptySector = {
  id: '', icon: '📎', name_en: '', name_ar: '', desc_en: '', desc_ar: '', color: '#C9A84C',
  opportunities: 0, growth: '', sort_order: 0,
};
const emptyStep = {
  step: '', title_en: '', title_ar: '', desc_en: '', desc_ar: '', link: '', icon: '📋', duration: '',
};
const emptyVision = {
  id: null, value: '', label_en: '', label_ar: '', sort_order: 0,
};
const emptyResource = {
  id: '', title_en: '', title_ar: '', desc_en: '', desc_ar: '', url: '', icon: '📎', color: '#006C35', sort_order: 0,
};

function Field({ label, value, onChange, type = 'text', disabled, placeholder, rows, className = '' }) {
  const common = `w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2 text-sm text-on-surface focus:ring-2 focus:ring-primary/40 outline-none ${className}`;
  return (
    <div>
      <label className="block text-xs font-semibold text-on-surface-variant mb-1">{label}</label>
      {type === 'textarea' ? (
        <textarea rows={rows || 3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={placeholder} className={`${common} resize-none`} />
      ) : type === 'number' ? (
        <input type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} disabled={disabled} className={common} />
      ) : (
        <input type={type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={placeholder} className={common} />
      )}
    </div>
  );
}

export default function AdminInvestment() {
  const { language } = useApp();
  const ar = language === 'ar';
  const [tab, setTab] = useState('sectors');
  const [sectors, setSectors] = useState([]);
  const [steps, setSteps] = useState([]);
  const [visions, setVisions] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [a, b, c, d] = await Promise.all([
      supabase.from('investment_sectors').select('*').order('sort_order'),
      supabase.from('investment_steps').select('*').order('step'),
      supabase.from('vision_goals').select('*').order('sort_order'),
      supabase.from('investment_resource_links').select('*').order('sort_order'),
    ]);
    if (!a.error && a.data) setSectors(a.data);
    if (!b.error && b.data) setSteps(b.data);
    if (!c.error && c.data) setVisions(c.data);
    if (!d.error && d.data) setResources(d.data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const closeModal = () => { setModal(null); setError(''); };

  const saveSector = async () => {
    const id = String(form.id || '').trim();
    if (!id || !form.name_en?.trim() || !form.name_ar?.trim()) {
      setError(ar ? 'المعرّف والاسمان مطلوبان' : 'ID and both names are required');
      return;
    }
    setSaving(true);
    const payload = {
      id,
      icon: form.icon || '📎',
      name_en: form.name_en.trim(),
      name_ar: form.name_ar.trim(),
      desc_en: form.desc_en || '',
      desc_ar: form.desc_ar || '',
      color: form.color || '#C9A84C',
      opportunities: Number(form.opportunities) || 0,
      growth: form.growth || '',
      sort_order: Number(form.sort_order) || 0,
    };
    const { error: err } = modal.mode === 'add'
      ? await supabase.from('investment_sectors').insert(payload)
      : await supabase.from('investment_sectors').update(payload).eq('id', modal.originalId || id);
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal();
    load();
  };

  const saveStep = async () => {
    const stepNum = Number(form.step);
    if (!Number.isInteger(stepNum) || stepNum < 1) {
      setError(ar ? 'رقم الخطوة يجب أن يكون عدداً صحيحاً ≥ 1' : 'Step must be an integer ≥ 1');
      return;
    }
    if (!form.title_en?.trim() || !form.title_ar?.trim()) {
      setError(ar ? 'عناوين EN/AR مطلوبة' : 'EN/AR titles are required');
      return;
    }
    setSaving(true);
    const payload = {
      step: stepNum,
      title_en: form.title_en.trim(),
      title_ar: form.title_ar.trim(),
      desc_en: form.desc_en || '',
      desc_ar: form.desc_ar || '',
      link: form.link || '#',
      icon: form.icon || '📋',
      duration: form.duration || '',
    };
    let err;
    if (modal.mode === 'add') {
      ({ error: err } = await supabase.from('investment_steps').insert(payload));
    } else {
      ({ error: err } = await supabase.from('investment_steps').update(payload).eq('step', modal.originalStep));
    }
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal();
    load();
  };

  const saveVision = async () => {
    if (!form.value?.trim() || !form.label_en?.trim() || !form.label_ar?.trim()) {
      setError(ar ? 'القيمة والوسوم مطلوبة' : 'Value and both labels are required');
      return;
    }
    setSaving(true);
    const payload = {
      value: form.value.trim(),
      label_en: form.label_en.trim(),
      label_ar: form.label_ar.trim(),
      sort_order: Number(form.sort_order) || 0,
    };
    let err;
    if (modal.mode === 'add') {
      ({ error: err } = await supabase.from('vision_goals').insert(payload));
    } else {
      ({ error: err } = await supabase.from('vision_goals').update(payload).eq('id', form.id));
    }
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal();
    load();
  };

  const saveResource = async () => {
    const id = String(form.id || '').trim();
    if (!id || !form.title_en?.trim() || !form.title_ar?.trim() || !form.url?.trim()) {
      setError(ar ? 'المعرّف والعنوانان والرابط مطلوبة' : 'ID, titles, and URL are required');
      return;
    }
    setSaving(true);
    const payload = {
      id,
      title_en: form.title_en.trim(),
      title_ar: form.title_ar.trim(),
      desc_en: form.desc_en || '',
      desc_ar: form.desc_ar || '',
      url: form.url.trim(),
      icon: form.icon || '📎',
      color: form.color || '#006C35',
      sort_order: Number(form.sort_order) || 0,
    };
    const { error: err } = modal.mode === 'add'
      ? await supabase.from('investment_resource_links').insert(payload)
      : await supabase.from('investment_resource_links').update(payload).eq('id', modal.originalId || id);
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal();
    load();
  };

  const handleSave = () => {
    if (modal?.type === 'sector') return saveSector();
    if (modal?.type === 'step') return saveStep();
    if (modal?.type === 'vision') return saveVision();
    if (modal?.type === 'resource') return saveResource();
  };

  const handleDelete = async (type, key) => {
    const msg = ar ? 'تأكيد الحذف؟' : 'Confirm delete?';
    if (!confirm(msg)) return;
    if (type === 'sector') await supabase.from('investment_sectors').delete().eq('id', key);
    if (type === 'step') await supabase.from('investment_steps').delete().eq('step', key);
    if (type === 'vision') await supabase.from('vision_goals').delete().eq('id', key);
    if (type === 'resource') await supabase.from('investment_resource_links').delete().eq('id', key);
    load();
  };

  const openAdd = (type) => {
    setError('');
    if (type === 'sector') setForm({ ...emptySector });
    if (type === 'step') setForm({ ...emptyStep });
    if (type === 'vision') setForm({ ...emptyVision });
    if (type === 'resource') setForm({ ...emptyResource });
    setModal({ type, mode: 'add' });
  };

  const openEdit = (type, row) => {
    setError('');
    if (type === 'sector') {
      setForm({ ...row, opportunities: row.opportunities ?? 0 });
      setModal({ type: 'sector', mode: 'edit', originalId: row.id });
      return;
    }
    if (type === 'step') {
      setForm({ ...row, step: row.step });
      setModal({ type: 'step', mode: 'edit', originalStep: row.step });
      return;
    }
    if (type === 'vision') {
      setForm({ ...row });
      setModal({ type: 'vision', mode: 'edit' });
      return;
    }
    if (type === 'resource') {
      setForm({ ...row });
      setModal({ type: 'resource', mode: 'edit', originalId: row.id });
    }
  };

  const renderModal = () => {
    if (!modal) return null;
    const f = (k, label, opts = {}) => (
      <Field
        key={k}
        label={label}
        value={form[k]}
        onChange={(v) => setForm((p) => ({ ...p, [k]: v }))}
        {...opts}
      />
    );

    if (modal.type === 'sector') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {f('id', ar ? 'المعرّف' : 'ID', { disabled: modal.mode === 'edit' })}
          {f('icon', ar ? 'أيقونة (emoji)' : 'Icon (emoji)')}
          {f('name_en', 'Name EN')}
          {f('name_ar', 'Name AR')}
          <div className="sm:col-span-2">{f('desc_en', 'Description EN', { type: 'textarea' })}</div>
          <div className="sm:col-span-2">{f('desc_ar', 'Description AR', { type: 'textarea' })}</div>
          {f('color', ar ? 'اللون (hex)' : 'Color (hex)')}
          {f('opportunities', ar ? 'الفرص' : 'Opportunities', { type: 'number' })}
          {f('growth', ar ? 'النمو %' : 'Growth %')}
          {f('sort_order', ar ? 'ترتيب العرض' : 'Sort order', { type: 'number' })}
        </div>
      );
    }
    if (modal.type === 'step') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {f('step', ar ? 'رقم الخطوة' : 'Step #', { type: 'number', disabled: modal.mode === 'edit' })}
          {f('icon', ar ? 'أيقونة' : 'Icon')}
          {f('title_en', 'Title EN')}
          {f('title_ar', 'Title AR')}
          <div className="sm:col-span-2">{f('desc_en', 'Description EN', { type: 'textarea' })}</div>
          <div className="sm:col-span-2">{f('desc_ar', 'Description AR', { type: 'textarea' })}</div>
          {f('link', 'URL')}
          {f('duration', ar ? 'المدة' : 'Duration')}
        </div>
      );
    }
    if (modal.type === 'vision') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {modal.mode === 'edit' && f('id', 'ID', { type: 'text', disabled: true })}
          {f('value', ar ? 'القيمة المعروضة' : 'Display value')}
          {f('label_en', 'Label EN')}
          {f('label_ar', 'Label AR')}
          {f('sort_order', ar ? 'ترتيب' : 'Sort', { type: 'number' })}
        </div>
      );
    }
    if (modal.type === 'resource') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {f('id', ar ? 'المعرّف' : 'ID', { disabled: modal.mode === 'edit' })}
          {f('icon', 'Icon')}
          {f('title_en', 'Title EN')}
          {f('title_ar', 'Title AR')}
          <div className="sm:col-span-2">{f('desc_en', 'Description EN', { type: 'textarea' })}</div>
          <div className="sm:col-span-2">{f('desc_ar', 'Description AR', { type: 'textarea' })}</div>
          <div className="sm:col-span-2">{f('url', 'URL')}</div>
          {f('color', 'Color')}
          {f('sort_order', ar ? 'ترتيب' : 'Sort', { type: 'number' })}
        </div>
      );
    }
    return null;
  };

  const modalTitle = () => {
    if (!modal) return '';
    const act = modal.mode === 'add' ? (ar ? 'إضافة' : 'Add') : (ar ? 'تعديل' : 'Edit');
    const names = { sector: ar ? 'قطاع' : 'Sector', step: ar ? 'خطوة' : 'Step', vision: ar ? 'هدف' : 'Goal', resource: ar ? 'رابط' : 'Link' };
    return `${act} ${names[modal.type]}`;
  };

  return (
    <div className="min-h-screen bg-surface pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <Link to="/admin" className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary mb-6">
          <ArrowLeft className="w-4 h-4" />
          {ar ? 'العودة للوحة' : 'Back to dashboard'}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Banknote className="w-7 h-7 text-gold" />
            <h1 className="text-2xl font-bold text-on-surface">
              {ar ? 'إدارة محتوى الاستثمار' : 'Investment content'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                tab === t.id ? 'bg-primary-container text-on-primary shadow-md' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {ar ? t.ar : t.en}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold" /></div>
        ) : (
          <>
            {tab === 'sectors' && (
              <div>
                <div className="flex justify-end mb-4">
                  <button type="button" onClick={() => openAdd('sector')} className="btn-primary gap-2">
                    <Plus className="w-4 h-4" /> {ar ? 'قطاع' : 'Sector'}
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sectors.map((row) => (
                    <div key={row.id} className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 p-4 shadow-card">
                      <div className="text-2xl mb-2">{row.icon}</div>
                      <p className="font-bold text-sm text-on-surface">{row.name_en}</p>
                      <p className="text-xs text-on-surface-variant mb-3">{row.name_ar}</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEdit('sector', row)} className="flex-1 py-2 rounded-xl border text-xs font-semibold hover:border-primary">{ar ? 'تعديل' : 'Edit'}</button>
                        <button type="button" onClick={() => handleDelete('sector', row.id)} className="flex-1 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">{ar ? 'حذف' : 'Delete'}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'steps' && (
              <div>
                <div className="flex justify-end mb-4">
                  <button type="button" onClick={() => openAdd('step')} className="btn-primary gap-2">
                    <Plus className="w-4 h-4" /> {ar ? 'خطوة' : 'Step'}
                  </button>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-outline-variant/10">
                  <table className="w-full text-sm">
                    <thead className="bg-surface-container text-on-surface-variant text-left">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">EN</th>
                        <th className="p-3">AR</th>
                        <th className="p-3 w-32" />
                      </tr>
                    </thead>
                    <tbody>
                      {steps.map((row) => (
                        <tr key={row.step} className="border-t border-outline-variant/10">
                          <td className="p-3 font-bold">{row.step}</td>
                          <td className="p-3">{row.title_en}</td>
                          <td className="p-3">{row.title_ar}</td>
                          <td className="p-3 flex gap-2">
                            <button type="button" onClick={() => openEdit('step', row)} className="text-primary text-xs font-semibold">{ar ? 'تعديل' : 'Edit'}</button>
                            <button type="button" onClick={() => handleDelete('step', row.step)} className="text-red-600 text-xs font-semibold">{ar ? 'حذف' : 'Del'}</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'vision' && (
              <div>
                <div className="flex justify-end mb-4">
                  <button type="button" onClick={() => openAdd('vision')} className="btn-primary gap-2">
                    <Plus className="w-4 h-4" /> {ar ? 'هدف' : 'Goal'}
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {visions.map((row) => (
                    <div key={row.id} className="bg-surface-container-lowest rounded-2xl border p-4 text-center shadow-card">
                      <div className="text-2xl font-black text-gold mb-1">{row.value}</div>
                      <p className="text-xs text-on-surface-variant mb-3">{row.label_en}</p>
                      <div className="flex gap-2 justify-center">
                        <button type="button" onClick={() => openEdit('vision', row)} className="text-xs font-semibold text-primary">{ar ? 'تعديل' : 'Edit'}</button>
                        <button type="button" onClick={() => handleDelete('vision', row.id)} className="text-xs font-semibold text-red-600">{ar ? 'حذف' : 'Delete'}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'resources' && (
              <div>
                <div className="flex justify-end mb-4">
                  <button type="button" onClick={() => openAdd('resource')} className="btn-primary gap-2">
                    <Plus className="w-4 h-4" /> {ar ? 'رابط' : 'Link'}
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {resources.map((row) => (
                    <div key={row.id} className="bg-surface-container-lowest rounded-2xl border p-4 shadow-card">
                      <p className="font-bold text-sm">{row.title_en}</p>
                      <p className="text-xs text-primary truncate mb-2">{row.url}</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEdit('resource', row)} className="flex-1 py-2 rounded-xl border text-xs font-semibold">{ar ? 'تعديل' : 'Edit'}</button>
                        <button type="button" onClick={() => handleDelete('resource', row.id)} className="flex-1 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">{ar ? 'حذف' : 'Delete'}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && closeModal()}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-on-surface">{modalTitle()}</h2>
                <button type="button" onClick={closeModal} className="p-2 rounded-xl hover:bg-surface-container">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-4">{error}</p>}
              {renderModal()}
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center disabled:opacity-60">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {ar ? 'حفظ' : 'Save'}
                </button>
                <button type="button" onClick={closeModal} className="btn-outline flex-1 justify-center">{ar ? 'إلغاء' : 'Cancel'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
