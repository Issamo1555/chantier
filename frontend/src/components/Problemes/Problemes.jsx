import React, { useEffect, useState } from 'react';
import { problemesAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const STATUT_COLORS = { ouvert:'#fee2e2|#991b1b', en_cours:'#fef3c7|#92400e', resolu:'#dcfce7|#166534', annule:'#f4f3ee|#6b6b67' };
const PRIORITE_COLORS = { critique:'#dc2626', haute:'#d97706', normale:'#2563eb', faible:'#6b6b67' };
const CORPS_LABELS = { go:'Gros œuvre', fluides:'Fluides', electricite:'Électricité', architecture:'Architecture', autre:'Autre' };

function PillStatut({ s }) {
  const [bg,col] = (STATUT_COLORS[s]||'#f4f3ee|#6b6b67').split('|');
  return <span style={{ background:bg, color:col, padding:'2px 9px', borderRadius:20, fontSize:11, fontWeight:700 }}>{s.replace('_',' ')}</span>;
}

export default function Problemes() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ villa_numero:'', corps_etat:'go', titre:'', description:'', solution:'', priorite:'normale' });
  const [filterStatut, setFilterStatut] = useState('');
  const canEdit = ['admin','conducteur'].includes(user?.role);

  const load = () => problemesAPI.liste(filterStatut ? { statut: filterStatut } : {}).then(r => setItems(r.data));
  useEffect(() => { load(); }, [filterStatut]);

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      if (editId) await problemesAPI.modifier(editId, { ...form });
      else await problemesAPI.creer(form);
      setShowForm(false); setEditId(null);
      setForm({ villa_numero:'', corps_etat:'go', titre:'', description:'', solution:'', priorite:'normale' });
      load();
    } catch {}
  };

  const startEdit = (p) => {
    setForm({ villa_numero: p.villa_numero||'', corps_etat: p.corps_etat, titre: p.titre,
      description: p.description||'', solution: p.solution||'', decision: p.decision||'',
      statut: p.statut, priorite: p.priorite });
    setEditId(p.id); setShowForm(true);
  };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div style={{ display:'flex', gap:8 }}>
          {['','ouvert','en_cours','resolu'].map(s => (
            <button key={s} style={{ ...S.filterBtn, ...(filterStatut===s?S.filterActive:{}) }}
              onClick={() => setFilterStatut(s)}>
              {s || 'Tous'}
            </button>
          ))}
        </div>
        <button style={S.addBtn} onClick={() => { setShowForm(true); setEditId(null); }}>+ Signaler un problème</button>
      </div>

      {showForm && (
        <div style={S.formCard}>
          <div style={S.formTitle}>{editId ? 'Modifier le problème' : 'Signaler un problème'}</div>
          <form onSubmit={handleSubmit}>
            <div style={S.formGrid}>
              <div>
                <label style={S.lbl}>Villa n°</label>
                <input style={S.inp} type="number" value={form.villa_numero} onChange={e => setForm(f=>({...f,villa_numero:e.target.value}))} placeholder="Ex: 9" />
              </div>
              <div>
                <label style={S.lbl}>Corps d'état</label>
                <select style={S.inp} value={form.corps_etat} onChange={e => setForm(f=>({...f,corps_etat:e.target.value}))}>
                  {Object.entries(CORPS_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={S.lbl}>Priorité</label>
                <select style={S.inp} value={form.priorite} onChange={e => setForm(f=>({...f,priorite:e.target.value}))}>
                  {['faible','normale','haute','critique'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              {editId && (
                <div>
                  <label style={S.lbl}>Statut</label>
                  <select style={S.inp} value={form.statut} onChange={e => setForm(f=>({...f,statut:e.target.value}))}>
                    {['ouvert','en_cours','resolu','annule'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
                  </select>
                </div>
              )}
            </div>
            <label style={S.lbl}>Titre du problème *</label>
            <input style={{ ...S.inp, marginBottom:10 }} required value={form.titre} onChange={e => setForm(f=>({...f,titre:e.target.value}))} placeholder="Description courte du problème" />
            <label style={S.lbl}>Description détaillée</label>
            <textarea style={{ ...S.inp, marginBottom:10 }} rows={3} value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} placeholder="Détails, contexte, impact…" />
            <label style={S.lbl}>Solution proposée</label>
            <textarea style={{ ...S.inp, marginBottom:10 }} rows={2} value={form.solution} onChange={e => setForm(f=>({...f,solution:e.target.value}))} />
            {editId && (<><label style={S.lbl}>Décision prise</label>
            <textarea style={{ ...S.inp, marginBottom:10 }} rows={2} value={form.decision||''} onChange={e => setForm(f=>({...f,decision:e.target.value}))} /></>)}
            <div style={{ display:'flex', gap:8, marginTop:4 }}>
              <button type="submit" style={S.saveBtn}>Enregistrer</button>
              <button type="button" onClick={() => setShowForm(false)} style={S.cancelBtn}>Annuler</button>
            </div>
          </form>
        </div>
      )}

      <div style={S.card}>
        <div className="table-responsive-container">
          <table style={S.tbl}>
            <thead>
              <tr>{['Villa','Corps','Priorité','Problème','Solution','Décision','Statut','Signalé par','Date',''].map(h=><th key={h} style={S.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {items.map(p => (
                <tr key={p.id}>
                  <td style={S.td}><strong>{p.villa_numero ? `V${p.villa_numero}` : '—'}</strong></td>
                  <td style={S.td}>{CORPS_LABELS[p.corps_etat]}</td>
                  <td style={S.td}><span style={{ color: PRIORITE_COLORS[p.priorite], fontWeight:700, fontSize:12 }}>⬤ {p.priorite}</span></td>
                  <td style={{ ...S.td, maxWidth:200 }}>{p.titre}</td>
                  <td style={{ ...S.td, maxWidth:160, color:'#6b6b67', fontSize:12 }}>{p.solution||'—'}</td>
                  <td style={{ ...S.td, maxWidth:160, color:'#6b6b67', fontSize:12 }}>{p.decision||'—'}</td>
                  <td style={S.td}><PillStatut s={p.statut} /></td>
                  <td style={{ ...S.td, color:'#6b6b67', fontSize:12 }}>{p.signale_par_nom}</td>
                  <td style={{ ...S.td, color:'#6b6b67', fontSize:11 }}>{new Date(p.created_at).toLocaleDateString('fr-FR')}</td>
                  <td style={S.td}>
                    {canEdit && <button onClick={() => startEdit(p)} style={S.editBtn}>✏️</button>}
                  </td>
                </tr>
              ))}
              {!items.length && <tr><td colSpan={10} style={{ textAlign:'center', padding:'2rem', color:'#6b6b67' }}>Aucun problème signalé</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const S = {
  filterBtn: { padding:'6px 14px', border:'1px solid #e0dfd8', borderRadius:20, background:'#f4f3ee', cursor:'pointer', fontSize:12, fontWeight:500 },
  filterActive: { background:'#1a1a18', color:'#fff', borderColor:'#1a1a18' },
  addBtn: { padding:'8px 16px', background:'#dc2626', color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer' },
  formCard: { background:'#fff', border:'1.5px solid #e0dfd8', borderRadius:12, padding:'1.25rem', marginBottom:16 },
  formTitle: { fontSize:14, fontWeight:700, marginBottom:14 },
  formGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:10, marginBottom:10 },
  lbl: { display:'block', fontSize:12, fontWeight:600, color:'#444', marginBottom:4 },
  inp: { width:'100%', padding:'8px 10px', border:'1px solid #d0cfca', borderRadius:8, fontSize:13, boxSizing:'border-box' },
  saveBtn: { padding:'9px 18px', background:'#1a1a18', color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer' },
  cancelBtn: { padding:'9px 18px', background:'#f4f3ee', color:'#333', border:'1px solid #e0dfd8', borderRadius:8, fontSize:13, cursor:'pointer' },
  card: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:12, padding:'1rem 1.25rem' },
  tbl: { width:'100%', borderCollapse:'collapse', fontSize:13 },
  th: { textAlign:'left', padding:'7px 10px', fontSize:10, fontWeight:700, color:'#6b6b67', borderBottom:'2px solid #e0dfd8', textTransform:'uppercase', letterSpacing:'.04em', whiteSpace:'nowrap' },
  td: { padding:'8px 10px', borderBottom:'1px solid #f0efe8', verticalAlign:'middle' },
  editBtn: { background:'none', border:'none', cursor:'pointer', fontSize:14 },
};
