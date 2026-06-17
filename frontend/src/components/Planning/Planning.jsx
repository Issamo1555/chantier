import React, { useEffect, useState } from 'react';
import { planningAPI, typesTravauxAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const STATUT_CFG = {
  a_faire:   { label: 'À faire',   bg: '#f4f3ee', color: '#6b6b67' },
  en_cours:  { label: 'En cours',  bg: '#dbeafe', color: '#1d4ed8' },
  termine:   { label: 'Terminé',   bg: '#dcfce7', color: '#166534' },
  en_retard: { label: 'En retard', bg: '#fee2e2', color: '#991b1b' },
};

const CATEGORIES = [
  'Gros Oeuvre + Étanchéité',
  'Lot Secondaire',
  'Finitions',
  'Ameublement',
  'Espaces extérieurs',
  'Piscine',
  'Mur de clôture',
  'Autre',
];

const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function diffDays(start, end) {
  return Math.ceil((end - start) / DAY_MS);
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatShortDate(date) {
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function formatBytes(bytes) {
  if (!bytes) return '0 Ko';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function Pill({ s }) {
  const c = STATUT_CFG[s] || STATUT_CFG.a_faire;
  return <span style={{ background: c.bg, color: c.color, padding: '2px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{c.label}</span>;
}

function TypeBadge({ nom, types }) {
  const t = types.find(x => x.nom === nom);
  const color = t?.couleur || '#6b6b67';
  if (!nom) return null;
  return (
    <span style={{ background: `${color}22`, color, padding: '1px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: `1px solid ${color}40` }}>
      {t?.icone || '🔧'} {nom}
    </span>
  );
}

function GanttView({ items, types, onEdit, canEdit }) {
  const tasks = items
    .map(item => ({ ...item, start: toDate(item.date_debut), end: toDate(item.date_fin) }))
    .filter(item => item.start && item.end)
    .sort((a, b) => a.start - b.start);

  if (!tasks.length) {
    return (
      <div style={S.ganttCard}>
        <div style={S.ganttHead}>
          <div>
            <div style={S.ganttTitle}>Vue Gantt</div>
            <div style={S.ganttSub}>Aucune tâche avec dates à afficher</div>
          </div>
        </div>
        <div style={S.ganttEmpty}>Créez une tâche avec une date de début et une date de fin pour l'afficher dans le planning.</div>
      </div>
    );
  }

  const firstDate = tasks.reduce((min, item) => item.start < min ? item.start : min, tasks[0].start);
  const lastDate = tasks.reduce((max, item) => item.end > max ? item.end : max, tasks[0].end);
  const rangeStart = addDays(firstDate, -2);
  const rangeEnd = addDays(lastDate, 2);
  const totalDays = Math.max(1, diffDays(rangeStart, rangeEnd) + 1);
  const pxPerDay = totalDays <= 45 ? 24 : totalDays <= 120 ? 12 : 7;
  const chartWidth = Math.max(760, totalDays * pxPerDay);
  const tickStep = totalDays <= 45 ? 7 : totalDays <= 120 ? 14 : 30;
  const ticks = [];

  for (let day = 0; day <= totalDays; day += tickStep) {
    ticks.push({ day, date: addDays(rangeStart, day) });
  }
  if (ticks[ticks.length - 1]?.day !== totalDays) {
    ticks.push({ day: totalDays, date: rangeEnd });
  }

  const today = new Date();
  const showToday = today >= rangeStart && today <= rangeEnd;
  const todayLeft = showToday ? `${(diffDays(rangeStart, today) / totalDays) * 100}%` : null;

  return (
    <div style={S.ganttCard}>
      <div style={S.ganttHead}>
        <div>
          <div style={S.ganttTitle}>Vue Gantt</div>
          <div style={S.ganttSub}>{formatShortDate(rangeStart)} - {formatShortDate(rangeEnd)} · {tasks.length} tâche{tasks.length > 1 ? 's' : ''}</div>
        </div>
        <div style={S.ganttLegend}>
          {Object.entries(STATUT_CFG).map(([key, cfg]) => (
            <span key={key} style={S.ganttLegendItem}>
              <span style={{ ...S.ganttLegendDot, background: cfg.color }} />
              {cfg.label}
            </span>
          ))}
        </div>
      </div>

      <div style={S.ganttScroll}>
        <div style={{ ...S.ganttGrid, width: chartWidth }}>
          <div style={S.ganttTaskHeader}>Tâche</div>
          <div style={S.ganttTimelineHeader}>
            {ticks.map(tick => (
              <div key={tick.day} style={{ ...S.ganttTick, left: `${(tick.day / totalDays) * 100}%` }}>
                {formatShortDate(tick.date)}
              </div>
            ))}
            {showToday && <div style={{ ...S.ganttToday, left: todayLeft }}><span>Aujourd'hui</span></div>}
          </div>

          {tasks.map((item, index) => {
            const status = STATUT_CFG[item.statut] || STATUT_CFG.a_faire;
            const type = types.find(t => t.nom === item.type_travaux);
            const startOffset = Math.max(0, diffDays(rangeStart, item.start));
            const taskDays = Math.max(1, diffDays(item.start, item.end) + 1);
            const left = `${(startOffset / totalDays) * 100}%`;
            const width = `${Math.max(1.2, (taskDays / totalDays) * 100)}%`;
            const progress = Math.min(100, Math.max(0, item.avancement_pct || 0));

            return (
              <React.Fragment key={item.id}>
                <div style={{ ...S.ganttTaskCell, background: index % 2 === 0 ? '#fff' : '#fafaf7' }}>
                  <div style={S.ganttTaskTitle}>{item.titre}</div>
                  <div style={S.ganttTaskMeta}>
                    {item.categorie || 'Autre'}
                    {item.type_travaux ? ` · ${item.type_travaux}` : ''}
                    {item.lot ? ` · Lot ${item.lot}` : ''}
                  </div>
                </div>
                <div style={{ ...S.ganttRow, background: index % 2 === 0 ? '#fff' : '#fafaf7' }}>
                  {ticks.map(tick => (
                    <div key={tick.day} style={{ ...S.ganttColumnLine, left: `${(tick.day / totalDays) * 100}%` }} />
                  ))}
                  {showToday && <div style={{ ...S.ganttTodayLine, left: todayLeft }} />}
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => canEdit && onEdit(item)}
                    title={`${item.titre} · ${formatShortDate(item.start)} - ${formatShortDate(item.end)}`}
                    style={{
                      ...S.ganttBar,
                      left,
                      width,
                      background: status.color,
                      cursor: canEdit ? 'pointer' : 'default',
                      boxShadow: `0 0 0 1px ${(type?.couleur || status.color)}33`
                    }}
                  >
                    <span style={{ ...S.ganttProgress, width: `${progress}%` }} />
                    <span style={S.ganttBarText}>{progress}%</span>
                  </button>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DocumentsPanel({ task, canEdit, uploading, onUpload, onDownload, onView, onDelete }) {
  const docs = task.documents || [];

  return (
    <div style={S.docsBox}>
      <div style={S.docsHeader}>
        <div>
          <div style={S.docsTitle}>Documents chantier</div>
          <div style={S.docsSub}>{docs.length} pièce{docs.length > 1 ? 's' : ''} jointe{docs.length > 1 ? 's' : ''}</div>
        </div>
        {canEdit && (
          <label style={{ ...S.secBtn, margin: 0, opacity: uploading ? .65 : 1 }}>
            {uploading ? 'Upload...' : '+ Ajouter fichier'}
            <input
              type="file"
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              disabled={uploading}
              onChange={e => onUpload(task.id, e)}
              style={{ display: 'none' }}
            />
          </label>
        )}
      </div>

      {docs.length > 0 ? (
        <div style={S.docsList}>
          {docs.map(doc => (
            <div key={doc.id} style={S.docItem}>
              <div style={S.docIcon}>{doc.type_document === 'image' ? '🖼️' : '📄'}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={S.docName}>{doc.nom_fichier}</div>
                <div style={S.docMeta}>
                  {doc.type_document === 'image' ? 'Photo réalisation' : 'Document'} · {formatBytes(doc.taille_octets)}
                  {doc.created_at ? ` · ${new Date(doc.created_at).toLocaleDateString('fr-FR')}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => onDownload(doc)} style={S.docBtn}>Télécharger</button>
              {doc.type_document === 'image' && (
                <button type="button" onClick={() => onView(doc)} style={S.docBtn}>Voir</button>
              )}
              {canEdit && <button type="button" onClick={() => onDelete(doc.id)} style={{ ...S.docBtn, color: '#dc2626' }}>Supprimer</button>}
            </div>
          ))}
        </div>
      ) : (
        <div style={S.docsEmpty}>Aucune photo ou pièce jointe pour cette tâche.</div>
      )}
    </div>
  );
}

export default function Planning() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [types, setTypes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showTypesManager, setShowTypesManager] = useState(false);
  const [editId, setEditId] = useState(null);
  const [expandedTask, setExpandedTask] = useState(null);
  const [filterType, setFilterType] = useState('');
  const [uploadingDocId, setUploadingDocId] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [newType, setNewType] = useState({ nom: '', icone: '🔧', couleur: '#6b6b67', description: '' });
  
  const COLORS = ['#7c3aed','#0369a1','#be185d','#15803d','#b45309','#dc2626','#0891b2','#374151'];
  const emptyForm = { titre: '', description: '', date_debut: '', date_fin: '', statut: 'a_faire', avancement_pct: 0, categorie: CATEGORIES[0], type_travaux: '', lot: '', villa_id: '', articles: [] };
  const [form, setForm] = useState(emptyForm);
  
  const canEdit = ['admin', 'conducteur', 'chef_chantier'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  const loadItems = () => planningAPI.liste(filterType ? { type_travaux: filterType } : {}).then(r => setItems(r.data));
  const loadTypes = () => typesTravauxAPI.liste().then(r => setTypes(r.data));
  useEffect(() => { loadItems(); loadTypes(); }, [filterType]);

  const handleSubmit = async e => {
    e.preventDefault();
    const payload = { ...form };
    if (!payload.villa_id) delete payload.villa_id;
    if (!payload.lot) delete payload.lot;
    if (!payload.type_travaux) delete payload.type_travaux;
    
    let savedTask;
    if (editId) {
      savedTask = await planningAPI.modifier(editId, payload);
    } else {
      savedTask = (await planningAPI.creer(payload)).data;
    }
    
    const taskId = editId || savedTask.id;
    await planningAPI.syncArticles(taskId, payload.articles);
    
    setShowForm(false); setEditId(null); setForm(emptyForm); loadItems();
  };

  const startEdit = p => {
    setForm({ 
      titre: p.titre, 
      description: p.description || '', 
      date_debut: p.date_debut.split('T')[0], 
      date_fin: p.date_fin.split('T')[0], 
      statut: p.statut, 
      avancement_pct: p.avancement_pct || 0, 
      categorie: p.categorie || CATEGORIES[0], 
      type_travaux: p.type_travaux || '', 
      lot: p.lot || '', 
      villa_id: p.villa_id || '',
      articles: p.articles || []
    });
    setEditId(p.id); setShowForm(true);
  };

  const handleDelete = async id => { if (window.confirm('Supprimer ?')) { await planningAPI.supprimer(id); loadItems(); } };

  const handleUploadDocument = async (taskId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      window.alert('Fichier trop volumineux (20 Mo max).');
      return;
    }

    try {
      setUploadingDocId(taskId);
      const data = await readFileAsDataUrl(file);
      await planningAPI.uploadDocument(taskId, {
        nom_fichier: file.name,
        mime_type: file.type || 'application/octet-stream',
        data,
      });
      await loadItems();
    } catch (err) {
      window.alert(err.response?.data?.erreur || "Erreur pendant l'upload du fichier");
    } finally {
      setUploadingDocId(null);
    }
  };

  const handleDownloadDocument = async doc => {
    const res = await planningAPI.downloadDocument(doc.id);
    const url = window.URL.createObjectURL(new Blob([res.data], { type: doc.mime_type || 'application/octet-stream' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.nom_fichier || 'document';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleViewDocument = async doc => {
    try {
      const res = await planningAPI.downloadDocument(doc.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: doc.mime_type || 'image/jpeg' }));
      setPreviewUrl(url);
    } catch (err) {
      window.alert("Impossible de charger l'image.");
    }
  };

  const handleDeleteDocument = async docId => {
    if (!window.confirm('Supprimer ce document ?')) return;
    await planningAPI.supprimerDocument(docId);
    loadItems();
  };

  const handleAddType = async e => {
    e.preventDefault();
    await typesTravauxAPI.creer(newType);
    setNewType({ nom: '', icone: '🔧', couleur: '#6b6b67', description: '' });
    loadTypes();
  };
  const handleDeleteType = async id => { await typesTravauxAPI.supprimer(id); loadTypes(); };

  // Helper pour les articles du form
  const addArticle = () => setForm(f => ({ ...f, articles: [...f.articles, { designation:'', unite:'', quantite:'', prix_unitaire:'', avancement_pct:0 }] }));
  const updateArticle = (index, field, value) => {
    const newArt = [...form.articles];
    newArt[index][field] = value;
    setForm(f => ({ ...f, articles: newArt }));
  };
  const removeArticle = index => {
    const newArt = [...form.articles];
    newArt.splice(index, 1);
    setForm(f => ({ ...f, articles: newArt }));
  };

  // Grouping
  const grouped = {};
  items.forEach(i => { const k = i.categorie || 'Autre'; if (!grouped[k]) grouped[k] = []; grouped[k].push(i); });

  const total = items.length;
  const termines = items.filter(i => i.statut === 'termine').length;
  const pct = total ? Math.round((termines / total) * 100) : 0;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, color: '#1a1a18' }}>📅 Planning & Finitions JP3</div>
          <div style={{ fontSize: 12, color: '#6b6b67' }}>{total} tâches · {termines} terminées</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin && <button onClick={() => setShowTypesManager(m => !m)} style={{ ...S.secBtn, background: showTypesManager ? '#7c3aed' : '#fff', color: showTypesManager ? '#fff' : '#7c3aed' }}>⚙️ Types de travaux</button>}
          {canEdit && <button style={S.addBtn} onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); }}>+ Nouvelle tâche</button>}
        </div>
      </div>

      {/* Filtre par type */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button onClick={() => setFilterType('')} style={{ ...S.filterBtn, ...(filterType === '' ? S.filterActive : {}) }}>Tous</button>
        {types.map(t => (
          <button key={t.id} onClick={() => setFilterType(filterType === t.nom ? '' : t.nom)}
            style={{ ...S.filterBtn, ...(filterType === t.nom ? { background: t.couleur, color: '#fff', borderColor: t.couleur } : {}) }}>
            {t.icone} {t.nom}
          </button>
        ))}
      </div>

      {/* Gestionnaire de types (admin) */}
      {showTypesManager && (
        <div style={{ background: '#fff', border: '1.5px solid #7c3aed', borderRadius: 12, padding: '1.25rem', marginBottom: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#7c3aed', marginBottom: 12 }}>⚙️ Gestion des types de travaux</div>
          <form onSubmit={handleAddType} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <input required style={{ ...S.inp, maxWidth: 200 }} placeholder="Nom du type *" value={newType.nom} onChange={e => setNewType(f => ({ ...f, nom: e.target.value }))} />
            <input style={{ ...S.inp, maxWidth: 60 }} placeholder="🔧" value={newType.icone} onChange={e => setNewType(f => ({ ...f, icone: e.target.value }))} />
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              {COLORS.map(c => (
                <div key={c} onClick={() => setNewType(f => ({ ...f, couleur: c }))}
                  style={{ width: 20, height: 20, borderRadius: '50%', background: c, cursor: 'pointer', border: newType.couleur === c ? '2px solid #1a1a18' : '2px solid transparent' }} />
              ))}
            </div>
            <button type="submit" style={{ ...S.saveBtn, padding: '8px 16px' }}>+ Ajouter</button>
          </form>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {types.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 6, background: t.couleur + '15', border: `1px solid ${t.couleur}40`, borderRadius: 20, padding: '4px 12px' }}>
                <span style={{ color: t.couleur, fontSize: 12, fontWeight: 600 }}>{t.icone} {t.nom}</span>
                {isAdmin && <button onClick={() => handleDeleteType(t.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 13, padding: 0, lineHeight: 1 }}>×</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulaire */}
      {showForm && (
        <div style={S.formCard}>
          <div style={S.formTitle}>{editId ? 'Modifier la tâche' : 'Nouvelle tâche'}</div>
          <form onSubmit={handleSubmit}>
            <div style={S.formGrid}>
              <div>
                <label style={S.lbl}>Catégorie *</label>
                <select style={S.inp} value={form.categorie} onChange={e => setForm(f => ({ ...f, categorie: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={S.lbl}>Type de travaux</label>
                <select style={S.inp} value={form.type_travaux} onChange={e => setForm(f => ({ ...f, type_travaux: e.target.value }))}>
                  <option value="">— Non spécifié —</option>
                  {types.map(t => <option key={t.id} value={t.nom}>{t.icone} {t.nom}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={S.lbl}>Titre *</label>
                <input required style={S.inp} value={form.titre} onChange={e => setForm(f => ({ ...f, titre: e.target.value }))} placeholder="Titre de la tâche" />
              </div>
              <div>
                <label style={S.lbl}>Date début *</label>
                <input required style={S.inp} type="date" value={form.date_debut} onChange={e => setForm(f => ({ ...f, date_debut: e.target.value }))} />
              </div>
              <div>
                <label style={S.lbl}>Date fin *</label>
                <input required style={S.inp} type="date" value={form.date_fin} onChange={e => setForm(f => ({ ...f, date_fin: e.target.value }))} />
              </div>
              <div>
                <label style={S.lbl}>Statut</label>
                <select style={S.inp} value={form.statut} onChange={e => setForm(f => ({ ...f, statut: e.target.value }))}>
                  {Object.entries(STATUT_CFG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label style={S.lbl}>Avancement %</label>
                <input style={S.inp} type="number" min="0" max="100" value={form.avancement_pct} onChange={e => setForm(f => ({ ...f, avancement_pct: parseInt(e.target.value) || 0 }))} />
              </div>
              <div>
                <label style={S.lbl}>Lot</label>
                <select style={S.inp} value={form.lot} onChange={e => setForm(f => ({ ...f, lot: e.target.value }))}>
                  <option value="">Général</option>
                  <option value="29">Lot 29</option>
                  <option value="21">Lot 21</option>
                </select>
              </div>
              <div>
                <label style={S.lbl}>Villa n°</label>
                <input style={S.inp} type="number" value={form.villa_id} onChange={e => setForm(f => ({ ...f, villa_id: e.target.value }))} placeholder="Optionnel" />
              </div>
            </div>
            
            <div style={{ marginTop: 20, marginBottom: 16, borderTop: '1px solid #e0dfd8', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <label style={{ ...S.lbl, marginBottom: 0 }}>Sous-détails / Articles (Optionnel)</label>
                <button type="button" onClick={addArticle} style={{ ...S.secBtn, padding: '4px 10px', fontSize: 12 }}>+ Ajouter Article</button>
              </div>
              
              {form.articles.map((art, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center', background: '#fafaf7', padding: 8, borderRadius: 8, border: '1px solid #e0dfd8' }}>
                  <input style={{ ...S.inp, flex: 2 }} placeholder="Désignation" value={art.designation} onChange={e => updateArticle(idx, 'designation', e.target.value)} required />
                  <input style={{ ...S.inp, width: 60 }} placeholder="Unité" value={art.unite} onChange={e => updateArticle(idx, 'unite', e.target.value)} />
                  <input style={{ ...S.inp, width: 80 }} type="number" step="0.01" placeholder="Qté" value={art.quantite} onChange={e => updateArticle(idx, 'quantite', e.target.value)} />
                  <input style={{ ...S.inp, width: 90 }} type="number" step="0.01" placeholder="Prix Unitaire" value={art.prix_unitaire} onChange={e => updateArticle(idx, 'prix_unitaire', e.target.value)} />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 60 }}>
                    <span style={{ fontSize: 10, color: '#6b6b67' }}>Avanc.%</span>
                    <input style={{ ...S.inp, padding: '4px' }} type="number" min="0" max="100" value={art.avancement_pct} onChange={e => updateArticle(idx, 'avancement_pct', parseInt(e.target.value)||0)} />
                  </div>
                  <button type="button" onClick={() => removeArticle(idx)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 16 }}>×</button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" style={S.saveBtn}>Enregistrer</button>
              <button type="button" onClick={() => setShowForm(false)} style={S.cancelBtn}>Annuler</button>
            </div>
          </form>
        </div>
      )}

      <GanttView items={items} types={types} onEdit={startEdit} canEdit={canEdit} />

      {/* Tâches groupées par catégorie */}
      {Object.entries(grouped).map(([cat, tasks]) => (
        <div key={cat} style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#1a1a18', borderRadius: '10px 10px 0 0' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{cat}</span>
            <span style={{ fontSize: 11, color: '#aaa' }}>{tasks.filter(t => t.statut === 'termine').length}/{tasks.length} terminées</span>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e0dfd8', borderTop: 'none', borderRadius: '0 0 10px 10px', overflow: 'hidden' }}>
            {tasks.map((p, idx) => {
              const avan = p.avancement_pct || 0;
              const hasArticles = p.articles && p.articles.length > 0;
              const hasDocuments = p.documents && p.documents.length > 0;
              const isExpanded = expandedTask === p.id;
              const isAnnexeDecomposition = hasArticles && p.articles.some(a => a.unite === '%');
              
              return (
                <div key={p.id} style={{ borderBottom: idx < tasks.length - 1 ? '1px solid #f0efe8' : 'none' }}>
                  <div style={{ padding: '12px 16px', background: idx % 2 === 0 ? '#fff' : '#fafaf7' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#1a1a18' }}>{p.titre}</span>
                          <Pill s={p.statut} />
                          {p.type_travaux && <TypeBadge nom={p.type_travaux} types={types} />}
                          {hasArticles && (
                            <button onClick={() => setExpandedTask(isExpanded ? null : p.id)} style={{ background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 4, padding: '2px 6px', fontSize: 11, cursor: 'pointer', fontWeight: 600, color: '#374151' }}>
                              {isExpanded ? '▼ Masquer détails' : `▶ ${p.articles.length} articles`}
                            </button>
                          )}
                          <button onClick={() => setExpandedTask(isExpanded ? null : p.id)} style={{ background: hasDocuments ? '#e0f2fe' : '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 4, padding: '2px 6px', fontSize: 11, cursor: 'pointer', fontWeight: 600, color: hasDocuments ? '#0369a1' : '#374151' }}>
                            {isExpanded ? '▼ Docs' : `📎 ${p.documents?.length || 0} doc`}
                          </button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ fontSize: 11, color: '#6b6b67' }}>
                            {new Date(p.date_debut).toLocaleDateString('fr-FR')} → {new Date(p.date_fin).toLocaleDateString('fr-FR')}
                          </div>
                          {avan > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, maxWidth: 200 }}>
                              <div style={{ flex: 1, height: 5, background: '#e0dfd8', borderRadius: 10, overflow: 'hidden' }}>
                                <div style={{ width: `${avan}%`, height: '100%', background: avan === 100 ? '#16a34a' : '#2563eb', borderRadius: 10 }} />
                              </div>
                              <span style={{ fontSize: 11, fontWeight: 700, color: avan === 100 ? '#16a34a' : '#2563eb' }}>{avan}%</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {canEdit && (
                        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                          <button onClick={() => startEdit(p)} style={S.editBtn}>✏️</button>
                          <button onClick={() => handleDelete(p.id)} style={{ ...S.editBtn, color: '#dc2626' }}>🗑️</button>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {isExpanded && (
                    <div style={{ padding: '0 16px 16px 16px', background: '#f8fafc', borderTop: '1px dashed #e2e8f0' }}>
                      <DocumentsPanel
                        task={p}
                        canEdit={canEdit}
                        uploading={uploadingDocId === p.id}
                        onUpload={handleUploadDocument}
                        onDownload={handleDownloadDocument}
                        onView={handleViewDocument}
                        onDelete={handleDeleteDocument}
                      />

                      {hasArticles && (
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12, fontSize: 12 }}>
                          <thead>
                            <tr>
                              <th style={{ textAlign: 'left', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Désignation</th>
                              {isAnnexeDecomposition ? (
                                <>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>% Partiaux</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Valeur 10.000ème</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Montant HT</th>
                                </>
                              ) : (
                                <>
                                  <th style={{ textAlign: 'center', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Unité</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Qté</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Prix U.</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Total Est.</th>
                                  <th style={{ textAlign: 'right', padding: '6px 8px', color: '#64748b', borderBottom: '1px solid #cbd5e1' }}>Avancement</th>
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {p.articles.map(a => {
                              const totalEst = (a.quantite && a.prix_unitaire) ? (a.quantite * a.prix_unitaire).toLocaleString('fr-FR') : '-';
                              return (
                                <tr key={a.id}>
                                  <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', fontWeight: 500 }}>{a.designation}</td>
                                  {isAnnexeDecomposition ? (
                                    <>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', textAlign: 'right', fontWeight: 700 }}>{a.avancement_pct || 0}%</td>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', textAlign: 'right' }}>{a.quantite || '-'}</td>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', textAlign: 'right', fontWeight: 600 }}>{a.prix_unitaire ? `${a.prix_unitaire} MAD` : '-'}</td>
                                    </>
                                  ) : (
                                    <>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'center' }}>{a.unite || '-'}</td>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', textAlign: 'right' }}>{a.quantite || '-'}</td>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', textAlign: 'right' }}>{a.prix_unitaire ? `${a.prix_unitaire} MAD` : '-'}</td>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#334155', textAlign: 'right', fontWeight: 600 }}>{totalEst !== '-' ? `${totalEst} MAD` : '-'}</td>
                                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0', textAlign: 'right' }}>
                                        <span style={{ background: a.avancement_pct === 100 ? '#dcfce7' : '#f1f5f9', color: a.avancement_pct === 100 ? '#166534' : '#475569', padding: '2px 6px', borderRadius: 10, fontWeight: 700 }}>
                                          {a.avancement_pct || 0}%
                                        </span>
                                      </td>
                                    </>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {!items.length && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b6b67', background: '#fff', borderRadius: 12, border: '1px solid #e0dfd8' }}>
          Aucune tâche planifiée
        </div>
      )}

      {/* Image Preview Modal */}
      {previewUrl && (
        <div style={S.modalOverlay} onClick={() => setPreviewUrl(null)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <button onClick={() => setPreviewUrl(null)} style={S.closeModalBtn}>✕</button>
            <img src={previewUrl} alt="Preview" style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8 }} />
          </div>
        </div>
      )}
    </div>
  );
}

const S = {
  addBtn: { padding: '8px 16px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  secBtn: { padding: '6px 12px', border: '1px solid #7c3aed', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: '#fff', color: '#7c3aed' },
  filterBtn: { padding: '5px 12px', border: '1px solid #e0dfd8', borderRadius: 20, background: '#f4f3ee', cursor: 'pointer', fontSize: 12, fontWeight: 500 },
  filterActive: { background: '#1a1a18', color: '#fff', borderColor: '#1a1a18' },
  ganttCard: { background: '#fff', border: '1px solid #e0dfd8', borderRadius: 10, marginBottom: 18, overflow: 'hidden' },
  ganttHead: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderBottom: '1px solid #e0dfd8', flexWrap: 'wrap' },
  ganttTitle: { fontSize: 14, fontWeight: 700, color: '#1a1a18' },
  ganttSub: { fontSize: 11, color: '#6b6b67', marginTop: 2 },
  ganttLegend: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end' },
  ganttLegendItem: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#6b6b67', fontWeight: 600 },
  ganttLegendDot: { width: 8, height: 8, borderRadius: 2, display: 'inline-block' },
  ganttScroll: { overflowX: 'auto', width: '100%', WebkitOverflowScrolling: 'touch' },
  ganttGrid: { display: 'grid', gridTemplateColumns: '230px 1fr', minWidth: 760 },
  ganttTaskHeader: { position: 'sticky', left: 0, zIndex: 4, background: '#f4f3ee', borderRight: '1px solid #e0dfd8', borderBottom: '1px solid #e0dfd8', padding: '9px 12px', fontSize: 11, fontWeight: 800, color: '#6b6b67', textTransform: 'uppercase' },
  ganttTimelineHeader: { position: 'relative', minHeight: 36, background: '#f4f3ee', borderBottom: '1px solid #e0dfd8' },
  ganttTick: { position: 'absolute', top: 9, transform: 'translateX(-50%)', fontSize: 10, color: '#6b6b67', whiteSpace: 'nowrap', fontWeight: 700 },
  ganttToday: { position: 'absolute', top: 0, bottom: 0, borderLeft: '2px solid #dc2626', zIndex: 3 },
  ganttTaskCell: { position: 'sticky', left: 0, zIndex: 2, minHeight: 48, borderRight: '1px solid #e0dfd8', borderBottom: '1px solid #f0efe8', padding: '8px 12px', boxSizing: 'border-box' },
  ganttTaskTitle: { color: '#1a1a18', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  ganttTaskMeta: { color: '#6b6b67', fontSize: 10, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  ganttRow: { position: 'relative', minHeight: 48, borderBottom: '1px solid #f0efe8' },
  ganttColumnLine: { position: 'absolute', top: 0, bottom: 0, borderLeft: '1px solid #ecebe4' },
  ganttTodayLine: { position: 'absolute', top: 0, bottom: 0, borderLeft: '2px solid #dc2626', zIndex: 2 },
  ganttBar: { position: 'absolute', top: 13, height: 22, border: 'none', borderRadius: 6, overflow: 'hidden', minWidth: 24, padding: 0 },
  ganttProgress: { position: 'absolute', top: 0, left: 0, bottom: 0, background: 'rgba(255,255,255,.28)' },
  ganttBarText: { position: 'relative', zIndex: 1, display: 'block', color: '#fff', fontSize: 10, lineHeight: '22px', fontWeight: 800, textAlign: 'center', textShadow: '0 1px 1px rgba(0,0,0,.25)' },
  ganttEmpty: { padding: '22px 16px', color: '#6b6b67', fontSize: 13, textAlign: 'center', background: '#fafaf7' },
  docsBox: { background: '#fff', border: '1px solid #dbe3ef', borderRadius: 8, marginTop: 12, overflow: 'hidden' },
  docsHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 12px', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap' },
  docsTitle: { color: '#1f2937', fontSize: 13, fontWeight: 800 },
  docsSub: { color: '#64748b', fontSize: 11, marginTop: 2 },
  docsList: { display: 'grid', gap: 0 },
  docsEmpty: { color: '#64748b', fontSize: 12, padding: '12px', background: '#f8fafc' },
  docItem: { display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' },
  docIcon: { width: 26, height: 26, borderRadius: 6, background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 },
  docName: { color: '#1f2937', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  docMeta: { color: '#64748b', fontSize: 10, marginTop: 2 },
  docBtn: { border: '1px solid #cbd5e1', background: '#fff', color: '#334155', borderRadius: 6, padding: '5px 9px', fontSize: 11, fontWeight: 700, cursor: 'pointer' },
  formCard: { background: '#fff', border: '1.5px solid #e0dfd8', borderRadius: 12, padding: '1.25rem', marginBottom: 16 },
  formTitle: { fontSize: 14, fontWeight: 700, marginBottom: 14 },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 10 },
  lbl: { display: 'block', fontSize: 12, fontWeight: 600, color: '#444', marginBottom: 4 },
  inp: { width: '100%', padding: '8px 10px', border: '1px solid #d0cfca', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' },
  saveBtn: { padding: '9px 18px', background: '#1a1a18', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  cancelBtn: { padding: '9px 18px', background: '#f4f3ee', color: '#333', border: '1px solid #e0dfd8', borderRadius: 8, fontSize: 13, cursor: 'pointer' },
  editBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, padding: '4px' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.7)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  modalContent: { position: 'relative', background: '#fff', padding: 10, borderRadius: 12, maxWidth: '90%', maxHeight: '90%', display: 'flex', flexDirection: 'column' },
  closeModalBtn: { position: 'absolute', top: -15, right: -15, background: '#fff', border: 'none', borderRadius: '50%', width: 30, height: 30, fontSize: 16, cursor: 'pointer', boxShadow: '0 2px 5px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
};
