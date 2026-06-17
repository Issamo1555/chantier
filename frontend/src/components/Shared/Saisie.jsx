import React, { useEffect, useState } from 'react';
import { villasAPI, avanAPI } from '../../utils/api';

const CORPS = [
  { id:'go',         label:'Gros œuvre + Étanchéité', icon:'🏗️' },
  { id:'fluides',    label:'Fluides',                  icon:'💧' },
  { id:'elec',       label:'Électricité',             icon:'⚡' },
  { id:'secondaire', label:'Lot Secondaire',           icon:'🔨' },
  { id:'exterieurs', label:'Extérieurs',               icon:'🌿' },
];

const TACHES = {
  go: [
    {code:'DALLAGE',nom:'Dallage'},{code:'PT_RDC',nom:'Poteaux RDC'},{code:'PH_RDC',nom:'Plancher RDC'},
    {code:'PT_1ER',nom:'Poteaux 1er'},{code:'PH_1ER',nom:'Plancher 1er'},
    {code:'MAC_RDC',nom:'Maçonnerie RDC'},{code:'MAC_1ER',nom:'Maçonnerie 1er'},{code:'ACROTERE',nom:'Acrotère'},
    {code:'FAUX_CAD',nom:'Faux cadres ALU et Bois'},
    {code:'FORME_PENTE',nom:'Forme de pente'},{code:'ECRAN_VAPEUR',nom:'Écran pare-vapeur'},
    {code:'MEMBRANE_2C',nom:'Membrane 2 couches Py 2.5+2.5'},
    {code:'ESSAIS_ETANCH',nom:'Essais étanchéité'},{code:'PROTEC_MECA',nom:'Protection mécanique'},
  ],
  fluides: [
    {code:'F29_EVAC',nom:'Évacuation PVC (lot 29)'},{code:'F29_ALIM',nom:'Alimentation PPR (lot 29)'},
    {code:'F29_FLEX',nom:'Flexibles (lot 29)'},{code:'F29_VMC',nom:'VMC (lot 29)'},{code:'F29_APP',nom:'Appareils (lot 29)'},
    {code:'F21_EVAC',nom:'Évacuation PVC (lot 21)'},{code:'F21_ALIM',nom:'Alimentation PPR (lot 21)'},
    {code:'F21_FLEX',nom:'Flexibles (lot 21)'},{code:'F21_VMC',nom:'VMC (lot 21)'},{code:'F21_APP',nom:'Appareils (lot 21)'},
  ],
  elec: [
    {code:'TUBAGE',nom:'Tubage'},{code:'TABLEAU',nom:'Pose tableau électrique'},
    {code:'FILERIE',nom:'Filerie'},{code:'REMPL_TAB',nom:'Remplissage tableaux'},
    {code:'POSE_APP',nom:'Pose appareillage'},{code:'ESSAIS_ELEC',nom:'Essais électriques'},
  ],
  secondaire: [
    {code:'ENDUIT_PROJ',nom:'Enduit projeté'},
    {code:'REV_SOL',nom:'Revêtement sol'},{code:'REV_MUR',nom:'Revêtement murale'},
    {code:'FAUX_PLAF',nom:'Faux plafond'},{code:'PEINTURE',nom:'Peinture'},
    {code:'MENU_ALU',nom:'Menuiserie Alu'},{code:'MENU_BOIS',nom:'Menuiserie Bois'},
  ],
  exterieurs: [
    {code:'PISCINE',nom:'Équipement piscine'},{code:'ESP_VERTS',nom:'Espaces verts'},
    {code:'MUR_CLOT',nom:'Mur clôture'},
  ],
};

function Slider({ label, code, value, onChange }) {
  const color = value >= 90 ? '#16a34a' : value >= 50 ? '#2563eb' : value > 0 ? '#d97706' : '#aaa';
  return (
    <div style={S.sliderRow}>
      <div style={S.sliderLabel}>{label}</div>
      <input type="range" min={0} max={100} step={5} value={value}
        onChange={e => onChange(code, parseInt(e.target.value))}
        style={{ flex:1, accentColor: color }} />
      <div style={{ ...S.sliderVal, color }}>{value}%</div>
    </div>
  );
}

export default function Saisie() {
  const [villas, setVillas] = useState([]);
  const [corps, setCorps] = useState('go');
  const [villa, setVilla] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({});
  const [obs, setObs] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    villasAPI.liste().then(r => setVillas(r.data));
  }, []);

  const chargerVilla = async (v) => {
    setVilla(v);
    setMsg('');
    try {
      const r = await villasAPI.detail(v.id);
      setDetail(r.data);
      // Initialiser le formulaire avec les valeurs actuelles
      const init = {};
      const src = corps === 'go' ? r.data.go : corps === 'fluides' ? r.data.fluides : corps === 'elec' ? r.data.elec : corps === 'secondaire' ? r.data.secondaire : r.data.exterieurs;
      src.forEach(t => { init[t.code] = parseFloat(t.pourcentage) || 0; });
      setForm(init);
    } catch {}
  };

  const handleChange = (code, val) => setForm(f => ({ ...f, [code]: val }));

  const handleSave = async () => {
    if (!villa) return;
    setSaving(true); setMsg('');
    try {
      const taches = Object.entries(form).map(([tache_code, pourcentage]) => ({
        tache_code, pourcentage, observation: obs || undefined
      }));
      await avanAPI.bulk(corps, { villa_numero: villa.numero, taches });
      setMsg('✅ Avancement enregistré avec succès !');
      setTimeout(() => setMsg(''), 3000);
    } catch (e) {
      setMsg('❌ Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const tachesCorps = TACHES[corps] || [];
  const avgCorps = Object.values(form).length
    ? Math.round(Object.values(form).reduce((a,b)=>a+b,0) / Object.values(form).length)
    : 0;

  return (
    <div style={S.root}>
      {/* Sélection corps d'état */}
      <div style={S.card}>
        <div style={S.cardTitle}>Corps d'état</div>
        <div style={S.corpsBtns}>
          {CORPS.map(c => (
            <button key={c.id} style={{ ...S.corpsBtn, ...(corps === c.id ? S.corpsBtnActive : {}) }}
              onClick={() => { setCorps(c.id); setVilla(null); setDetail(null); setForm({}); }}>
              {c.icon} {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sélection villa */}
      <div style={S.card}>
        <div style={S.cardTitle}>Sélectionner une villa</div>
        <div style={S.villaGrid}>
          {villas.map(v => {
            const avg = corps === 'go' ? v.avg_go : corps === 'fluides' ? v.avg_fluides : corps === 'elec' ? v.avg_elec : corps === 'secondaire' ? v.avg_secondaire : v.avg_exterieurs;
            const sel = villa?.id === v.id;
            const c = avg >= 90 ? '#16a34a' : avg >= 50 ? '#2563eb' : avg > 0 ? '#d97706' : '#aaa';
            return (
              <button key={v.id} onClick={() => chargerVilla(v)}
                style={{ ...S.villaBtn, ...(sel ? S.villaBtnSel : {}), borderColor: sel ? '#1a1a18' : c+'50', background: c+'12' }}>
                <div style={{ fontSize:10, fontWeight:700, color:c }}>{v.numero === 999 ? 'Maison' : 'V' + v.numero}</div>
                <div style={{ fontSize:13, fontWeight:700, color:c }}>{parseFloat(avg||0).toFixed(0)}%</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Formulaire de saisie */}
      {villa && (
        <div style={S.card}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
            <div>
              <div style={S.cardTitle}>{villa.numero === 999 ? 'Maison' : 'Villa ' + villa.numero} — Type {villa.type_villa}</div>
              <div style={{ fontSize:12, color:'#6b6b67' }}>Avancement moyen : <strong style={{ color: avgCorps >= 90 ? '#16a34a' : avgCorps >= 50 ? '#2563eb' : '#d97706' }}>{avgCorps}%</strong></div>
            </div>
            <button onClick={handleSave} disabled={saving} style={S.saveBtn}>
              {saving ? 'Enregistrement…' : '💾 Enregistrer'}
            </button>
          </div>

          {tachesCorps.map(t => (
            <Slider key={t.code} label={t.nom} code={t.code}
              value={form[t.code] ?? 0} onChange={handleChange} />
          ))}

          <div style={{ marginTop:16 }}>
            <label style={S.obsLabel}>Observation générale</label>
            <textarea style={S.obs} rows={3} value={obs}
              onChange={e => setObs(e.target.value)}
              placeholder="Problèmes rencontrés, remarques…" />
          </div>

          {msg && <div style={{ marginTop:12, padding:'10px 14px', borderRadius:8,
            background: msg.startsWith('✅') ? '#dcfce7' : '#fee2e2',
            color: msg.startsWith('✅') ? '#166534' : '#991b1b', fontSize:13, fontWeight:600 }}>{msg}</div>}
        </div>
      )}
    </div>
  );
}

const S = {
  root: { maxWidth:860, margin:'0 auto' },
  card: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:12, padding:'1rem 1.25rem', marginBottom:16 },
  cardTitle: { fontSize:12, fontWeight:700, color:'#6b6b67', textTransform:'uppercase', letterSpacing:'.04em', marginBottom:12 },
  corpsBtns: { display:'flex', gap:8, flexWrap:'wrap' },
  corpsBtn: { padding:'8px 16px', borderRadius:8, border:'1px solid #e0dfd8', background:'#f4f3ee', cursor:'pointer', fontSize:13, fontWeight:500 },
  corpsBtnActive: { background:'#1a1a18', color:'#fff', borderColor:'#1a1a18' },
  villaGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(64px,1fr))', gap:6 },
  villaBtn: { padding:'7px 4px', borderRadius:8, border:'1.5px solid', cursor:'pointer', textAlign:'center', transition:'all .1s' },
  villaBtnSel: { borderColor:'#1a1a18 !important', boxShadow:'0 0 0 2px #1a1a18' },
  sliderRow: { display:'flex', alignItems:'center', gap:12, padding:'8px 0', borderBottom:'1px solid #f0efe8' },
  sliderLabel: { fontSize:13, color:'#1a1a18', width:200, flexShrink:0 },
  sliderVal: { fontSize:13, fontWeight:700, width:36, textAlign:'right' },
  obsLabel: { display:'block', fontSize:12, fontWeight:600, color:'#444', marginBottom:6 },
  obs: { width:'100%', padding:'10px 12px', border:'1px solid #d0cfca', borderRadius:8, fontSize:13, resize:'vertical', boxSizing:'border-box' },
  saveBtn: { padding:'9px 18px', background:'#1a1a18', color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer' },
};
