'use client';
import { useShop } from './Shop';
import { onMap, place } from '@/lib/map';
import { tel } from '@/lib/shop';

export default function Agencies() {
  const { site, agencies, agencyIndex, chooseAgency } = useShop();
  return (
    <div className="map-card">
      <div id="map" hidden={!agencies.some(onMap)}><img src="/img/carte.svg" alt={`Carte des agences ${site.brand}`} width="910" height="727" loading="lazy" />
        {/* Labels go left where the right side is crowded or is the map's edge. */}
        {agencies.map((a, i) => onMap(a) && <button key={a.name} className={`pin ${(a.lng > -12 && a.lng < 3) || a.lng > 30 ? 'left' : ''}`} style={place(a)} aria-pressed={i === agencyIndex} onClick={() => chooseAgency(i)}><span>{a.name}</span></button>)}
      </div>
      <div id="agencies">{agencies.map((a, i) => {
        const phone = a.phone || site.phone;
        const on = i === agencyIndex;
        return <div className={`agency ${on ? 'on' : ''}`} key={a.name}><button aria-expanded={on} onClick={() => chooseAgency(i)}><strong>{a.name}</strong><span>{phone}</span></button>
          <div hidden={!on}>{a.address && <p>{a.address}</p>}{phone && <a href={tel(phone)}>Appeler</a>}{a.email && <a href={`mailto:${a.email}`}>Écrire</a>}{a.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.address}, ${a.name}`)}`} target="_blank" rel="noopener">Itinéraire</a>}</div></div>;
      })}</div>
    </div>
  );
}
