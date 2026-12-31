/* ================= v213: dil altyapısı ================= */
const DILLER={tr:'Türkçe'};
const dilSec=()=>{const v=setsGet().dil;return DILLER[v]?v:'tr';};
function dilDegis(v){const s=setsGet();s.dil=v;setsPut(s);}
