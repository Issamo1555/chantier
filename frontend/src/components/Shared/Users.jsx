import React, { useEffect, useState } from 'react';
import { usersAPI } from '../../utils/api';

const ROLES = { admin:'Administrateur', conducteur:'Conducteur de travaux', chef_chantier:'Chef de chantier', sous_traitant:'Sous-traitant', direction:'Direction' };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ nom:'', prenom:'', email:'', mot_de_passe:'', role:'chef_chantier', actif:true });
  const [msg, setMsg] = useState('');

  const load = () => usersAPI.liste().then(r => setUsers(r.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      if (editId) await usersAPI.modifier(editId, form);
      else await usersAPI.creer(form);
      setMsg('✅ Utilisateur enregistré'); setShowForm(false); setEditId(null);
      setForm({ nom:'', prenom:'', email:'', mot_de_passe:'', role:'chef_chantier', actif:true });
      load(); setTimeout(() => setMsg(''), 3000);
    } catch (e) {
      setMsg('❌ ' + (e.response?.data?.erreur || 'Erreur'));
    }
  };

  const startEdit = u => {
    setForm({ nom:u.nom, prenom:u.prenom, email:u.email, mot_de_passe:'', role:u.role, actif:u.actif });
    setEditId(u.id); setShowForm(true);
  };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:16 }}>
        {msg && <div style={{ padding:'9px 14px', borderRadius:8, background: msg.startsWith('✅') ? '#dcfce7':'#fee2e2', color: msg.startsWith('✅') ? '#166534':'#991b1b', fontSize:13, fontWeight:600 }}>{msg}</div>}
        <button style={S.addBtn} onClick={() => { setShowForm(true); setEditId(null); }}>+ Ajouter un utilisateur</button>
      </div>

      {showForm && (
        <div style={S.formCard}>
          <div style={S.formTitle}>{editId ? 'Modifier' : 'Nouvel utilisateur'}</div>
          <form onSubmit={handleSubmit}>
            <div style={S.grid}>
              {[['Nom','nom','text'],['Prénom','prenom','text'],['Email','email','email']].map(([lbl,field,type]) => (
                <div key={field}>
                  <label style={S.lbl}>{lbl} *</label>
                  <input required style={S.inp} type={type} value={form[field]}
                    onChange={e => setForm(f=>({...f,[field]:e.target.value}))} />
                </div>
              ))}
              <div>
                <label style={S.lbl}>Mot de passe {editId ? '(laisser vide)' : '*'}</label>
                <input style={S.inp} type="password" value={form.mot_de_passe} required={!editId}
                  onChange={e => setForm(f=>({...f,mot_de_passe:e.target.value}))} />
              </div>
              <div>
                <label style={S.lbl}>Rôle *</label>
                <select style={S.inp} value={form.role} onChange={e => setForm(f=>({...f,role:e.target.value}))}>
                  {Object.entries(ROLES).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              {editId && (
                <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:20 }}>
                  <input type="checkbox" checked={form.actif} id="actif"
                    onChange={e => setForm(f=>({...f,actif:e.target.checked}))} />
                  <label htmlFor="actif" style={{ fontSize:13 }}>Compte actif</label>
                </div>
              )}
            </div>
            <div style={{ display:'flex', gap:8, marginTop:12 }}>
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
              <tr>{['Nom complet','Email','Rôle','Statut','Date création',''].map(h=><th key={h} style={S.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td style={{ ...S.td, fontWeight:600 }}>{u.prenom} {u.nom}</td>
                  <td style={{ ...S.td, color:'#6b6b67' }}>{u.email}</td>
                  <td style={S.td}><span style={S.role}>{ROLES[u.role]}</span></td>
                  <td style={S.td}><span style={{ color: u.actif ? '#16a34a' : '#dc2626', fontWeight:700, fontSize:12 }}>{u.actif ? '✓ Actif' : '✗ Inactif'}</span></td>
                  <td style={{ ...S.td, color:'#6b6b67', fontSize:12 }}>{new Date(u.created_at).toLocaleDateString('fr-FR')}</td>
                  <td style={S.td}><button onClick={() => startEdit(u)} style={S.editBtn}>✏️ Modifier</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const S = {
  addBtn: { padding:'9px 16px', background:'#1a1a18', color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer' },
  formCard: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:12, padding:'1.25rem', marginBottom:16 },
  formTitle: { fontSize:14, fontWeight:700, marginBottom:14 },
  grid: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12 },
  lbl: { display:'block', fontSize:12, fontWeight:600, color:'#444', marginBottom:4 },
  inp: { width:'100%', padding:'8px 10px', border:'1px solid #d0cfca', borderRadius:8, fontSize:13, boxSizing:'border-box' },
  saveBtn: { padding:'9px 18px', background:'#1a1a18', color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer' },
  cancelBtn: { padding:'9px 18px', background:'#f4f3ee', color:'#333', border:'1px solid #e0dfd8', borderRadius:8, fontSize:13, cursor:'pointer' },
  card: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:12, padding:'0.5rem' },
  tbl: { width:'100%', borderCollapse:'collapse', fontSize:13 },
  th: { textAlign:'left', padding:'7px 10px', fontSize:10, fontWeight:700, color:'#6b6b67', borderBottom:'2px solid #e0dfd8', textTransform:'uppercase', letterSpacing:'.04em', background:'#fafaf7' },
  td: { padding:'8px 10px', borderBottom:'1px solid #f0efe8', verticalAlign:'middle' },
  role: { background:'#e0dfd8', color:'#444', padding:'2px 8px', borderRadius:6, fontSize:11, fontWeight:600 },
  editBtn: { background:'none', border:'1px solid #e0dfd8', borderRadius:6, padding:'4px 10px', cursor:'pointer', fontSize:12 },
};
