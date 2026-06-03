import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dashboardAPI } from '../../utils/api';

const COLORS = ['#16a34a','#2563eb','#d97706','#d1d0c9'];

function Metric({ val, label, color }) {
  return (
    <div style={S.metric}>
      <div style={{ ...S.metricVal, color: color || '#1a1a18' }}>{val}</div>
      <div style={S.metricLbl}>{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get()
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={S.loading}>Chargement…</div>;
  if (!data) return <div style={S.loading}>Erreur de chargement</div>;

  const { go, problemes, activite_recente } = data;
  const pbTotaux = problemes.reduce((acc, p) => { acc[p.statut] = (acc[p.statut]||0)+parseInt(p.nb); return acc; }, {});
  const statusPie = [
    { name: 'Terminées ≥90%', value: go.terminees },
    { name: 'En cours', value: go.en_cours },
    { name: 'Démarrées', value: go.demarrees },
    { name: 'Non démarrées', value: go.non_demarrees },
  ];

  const villaChartData = go.villas.slice(0, 20).map(v => ({
    name: `V${v.numero}`, avg: parseFloat(v.avg)
  }));

  return (
    <div>
      {/* KPIs */}
      <div style={S.grid4}>
        <Metric val={`${go.global}%`} label="Avancement global G.O." />
        <Metric val={go.terminees} label="Villas terminées (≥90%)" color="#16a34a" />
        <Metric val={go.en_cours} label="En cours (50–89%)" color="#2563eb" />
        <Metric val={pbTotaux['ouvert']||0} label="Problèmes ouverts" color="#dc2626" />
      </div>

      {/* Charts row */}
      <div style={S.grid2}>
        <div style={S.card}>
          <div style={S.cardTitle}>Avancement G.O. par villa (20 premières)</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={villaChartData} margin={{ top:5, right:10, left:-20, bottom:5 }}>
              <XAxis dataKey="name" tick={{ fontSize:10 }}/>
              <YAxis domain={[0,100]} tick={{ fontSize:10 }}/>
              <Tooltip formatter={v => `${v}%`}/>
              <Bar dataKey="avg" radius={[3,3,0,0]}
                fill="#2563eb"
                label={false}
              >
                {villaChartData.map((d, i) => (
                  <Cell key={i} fill={d.avg >= 90 ? '#16a34a' : d.avg >= 50 ? '#2563eb' : d.avg > 0 ? '#d97706' : '#d1d0c9'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={S.card}>
          <div style={S.cardTitle}>Statut des villas</div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={statusPie} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                dataKey="value" nameKey="name">
                {statusPie.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div style={S.legend}>
            {statusPie.map((d, i) => (
              <div key={i} style={S.legendItem}>
                <span style={{ width:10, height:10, borderRadius:2, background:COLORS[i], display:'inline-block' }}/>
                <span>{d.name}: <strong>{d.value}</strong></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activité récente */}
      <div style={S.card}>
        <div style={S.cardTitle}>Activité récente</div>
        <table style={S.tbl}>
          <thead>
            <tr>
              {['Date & heure','Villa','Type','Pourcentage','Saisi par'].map(h => (
                <th key={h} style={S.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activite_recente.map((a, i) => (
              <tr key={i}>
                <td style={S.td}>{new Date(a.created_at).toLocaleString('fr-FR')}</td>
                <td style={S.td}>{a.villa_numero ? `V${a.villa_numero}` : '—'}</td>
                <td style={S.td}><span style={S.tag}>{a.table_cible.replace('avancement_','').toUpperCase()}</span></td>
                <td style={S.td}><strong>{a.nouvelles_valeurs?.pourcentage ?? '—'}%</strong></td>
                <td style={S.td}>{a.utilisateur}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const S = {
  loading: { padding:'2rem', textAlign:'center', color:'#6b6b67' },
  grid4: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:12, marginBottom:16 },
  grid2: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 },
  metric: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:10, padding:'1rem', textAlign:'center' },
  metricVal: { fontSize:26, fontWeight:700 },
  metricLbl: { fontSize:11, color:'#6b6b67', marginTop:4, fontWeight:500 },
  card: { background:'#fff', border:'1px solid #e0dfd8', borderRadius:12, padding:'1rem 1.25rem', marginBottom:16 },
  cardTitle: { fontSize:12, fontWeight:700, color:'#6b6b67', textTransform:'uppercase', letterSpacing:'.04em', marginBottom:12 },
  legend: { display:'flex', flexWrap:'wrap', gap:10, marginTop:8, justifyContent:'center' },
  legendItem: { display:'flex', alignItems:'center', gap:5, fontSize:12, color:'#6b6b67' },
  tbl: { width:'100%', borderCollapse:'collapse', fontSize:13 },
  th: { textAlign:'left', padding:'7px 10px', fontSize:11, fontWeight:700, color:'#6b6b67', borderBottom:'2px solid #e0dfd8', textTransform:'uppercase', letterSpacing:'.04em' },
  td: { padding:'8px 10px', borderBottom:'1px solid #f0efe8', verticalAlign:'middle' },
  tag: { background:'#e0dfd8', color:'#444', padding:'2px 7px', borderRadius:6, fontSize:11, fontWeight:600 },
};
