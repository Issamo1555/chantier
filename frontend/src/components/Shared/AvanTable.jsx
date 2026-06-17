import React, { useEffect, useState } from 'react';
import { avanAPI } from '../../utils/api';

function pill(v) {
  const n = parseFloat(v);
  if (n >= 90) return { bg:'#dcfce7', col:'#166534' };
  if (n >= 50) return { bg:'#dbeafe', col:'#1d4ed8' };
  if (n > 0)   return { bg:'#fef3c7', col:'#92400e' };
  return { bg:'#f4f3ee', col:'#9b9b95' };
}

export default function AvanTable({ corps, titre }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortDir, setSortDir] = useState(null);

  useEffect(() => {
    setLoading(true);
    avanAPI.get(corps).then(r => { setRows(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, [corps]);

  if (loading) return <div style={{ padding:'2rem', textAlign:'center', color:'#6b6b67' }}>Chargement…</div>;

  // Regrouper par villa
  const byVilla = {};
  rows.forEach(r => {
    if (!byVilla[r.villa]) byVilla[r.villa] = { villa: r.villa, type: r.type_villa, lot: r.lot, taches: {} };
    byVilla[r.villa].taches[r.tache_code] = { pct: parseFloat(r.pourcentage)||0, nom: r.tache_nom, obs: r.observation };
  });

  const tachesList = [...new Set(rows.map(r => r.tache_code))].map(code => {
    const r = rows.find(x => x.tache_code === code);
    return { code, nom: r.tache_nom, ordre: r.ordre };
  }).sort((a,b) => a.ordre - b.ordre);

  let villas = Object.values(byVilla).filter(v =>
    !search || String(v.villa).includes(search)
  );
  villas.forEach(v => {
    v.avg = Object.values(v.taches).length
      ? Object.values(v.taches).reduce((a,t)=>a+t.pct,0)/Object.values(v.taches).length
      : 0;
  });
  if (sortDir === 'desc') villas.sort((a,b) => b.avg - a.avg);
  if (sortDir === 'asc')  villas.sort((a,b) => a.avg - b.avg);

  return (
    <div>
      <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap', alignItems:'center' }}>
        <input style={S.search} placeholder="Filtrer par villa…" value={search}
          onChange={e => setSearch(e.target.value)} />
        <button style={{ ...S.sortBtn, ...(sortDir==='desc'?S.sortActive:{}) }} onClick={() => setSortDir(d => d==='desc'?null:'desc')}>
          Avancement ↓
        </button>
        <button style={{ ...S.sortBtn, ...(sortDir==='asc'?S.sortActive:{}) }} onClick={() => setSortDir(d => d==='asc'?null:'asc')}>
          Avancement ↑
        </button>
        <span style={{ marginLeft:'auto', fontSize:12, color:'#6b6b67' }}>{villas.length} villas</span>
      </div>
      <div style={S.card}>
        <div className="table-responsive-container">
          <table style={S.tbl}>
            <thead>
              <tr>
                <th style={S.th}>Villa</th>
                <th style={S.th}>Type</th>
                {tachesList.map(t => <th key={t.code} style={S.th}>{t.nom}</th>)}
                <th style={{ ...S.th, background:'#f0efe8' }}>Moyenne</th>
              </tr>
            </thead>
            <tbody>
              {villas.map(v => {
                const { bg, col } = pill(v.avg);
                return (
                  <tr key={v.villa}>
                    <td style={{ ...S.td, fontWeight:700 }}>{v.villa === 999 ? 'Maison' : 'V' + v.villa}</td>
                    <td style={{ ...S.td, color:'#6b6b67' }}>T{v.type}</td>
                    {tachesList.map(t => {
                      const val = v.taches[t.code]?.pct ?? null;
                      if (val === null) return <td key={t.code} style={S.td}><span style={S.none}>—</span></td>;
                      const p = pill(val);
                      return (
                        <td key={t.code} style={S.td} title={v.taches[t.code]?.obs || ''}>
                          <span style={{ background:p.bg, color:p.col, padding:'2px 9px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                            {val.toFixed(0)}%
                          </span>
                        </td>
                      );
                    })}
                    <td style={{ ...S.td, background:'#fafaf7' }}>
                      <strong style={{ color:col }}>{v.avg.toFixed(0)}%</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const S = {
  search: { padding:'8px 12px', border:'1px solid #d0cfca', borderRadius:8, fontSize:13, minWidth:180 },
  sortBtn: { padding:'7px 14px', border:'1px solid #e0dfd8', borderRadius:20, background:'#f4f3ee', cursor:'pointer', fontSize:12, fontWeight:500 },
  sortActive: { background:'#1a1a18', color:'#fff', borderColor:'#1a1a18' },
  card: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:12, padding:'0.5rem' },
  tbl: { width:'100%', borderCollapse:'collapse', fontSize:12 },
  th: { textAlign:'left', padding:'7px 10px', fontSize:10, fontWeight:700, color:'#6b6b67', borderBottom:'2px solid #e0dfd8', textTransform:'uppercase', letterSpacing:'.04em', whiteSpace:'nowrap', background:'#fafaf7' },
  td: { padding:'7px 10px', borderBottom:'1px solid #f0efe8', verticalAlign:'middle' },
  none: { color:'#aaa', fontSize:11 },
};
