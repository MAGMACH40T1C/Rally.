// MapPanel.js — a map of trusted places and sponsor posts near you.
// Uses Leaflet (built into the app: src/vendor/leaflet.js) + OpenStreetMap map
// tiles inside a WebView (phones) or an iframe (web).
// Tapping a pin shows its name; "Open" goes to that place's page in Rally.
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { C } from './ui';
import { t } from './i18n';
import { LEAFLET_CSS, LEAFLET_JS } from './vendor/leaflet';

// Map pictures (tiles). OpenStreetMap's free tiles are fine for light use; for a
// big launch, set EXPO_PUBLIC_MAP_TILES to a tile service made for apps, e.g.
// https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=YOUR_KEY
const TILE_URL = process.env.EXPO_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

let WebView = null;
if (Platform.OS !== 'web') WebView = require('react-native-webview').WebView;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// pins: [{ id, kind: 'place'|'post', lat, lon, title, sub }]
function mapHtml(pins, center, colors) {
  const data = JSON.stringify(pins.map((p) => ({ ...p, title: esc(p.title), sub: esc(p.sub) })));
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>${LEAFLET_CSS}</style><script>${LEAFLET_JS.replace(/<\/script/gi, '<\\/script')}</script>
<style>html,body,#m{margin:0;height:100%;font-family:-apple-system,Segoe UI,Arial,sans-serif}
.pin{width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}
.pin span{transform:rotate(45deg);color:#fff;font-weight:900;font-size:13px}
.leaflet-popup-content{margin:10px 12px;font-size:14px}.leaflet-popup-content b{font-size:15px}
button{margin-top:8px;background:${colors.brand};color:#fff;border:0;border-radius:999px;padding:7px 14px;font-weight:700;font-size:14px}
.you{width:16px;height:16px;border-radius:50%;background:#1F5FD1;border:3px solid #fff;box-shadow:0 0 0 6px rgba(31,95,209,.25)}</style></head>
<body><div id="m"></div><script>
var pins=${data};var center=${JSON.stringify(center)};
var map=L.map('m',{zoomControl:true}).setView([center.lat,center.lon],13);
L.tileLayer(${JSON.stringify(TILE_URL)},{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
L.marker([center.lat,center.lon],{icon:L.divIcon({className:'',html:'<div class="you"></div>',iconSize:[16,16]})}).addTo(map).bindPopup('${esc(t('Your area'))}');
function send(m){var s=JSON.stringify(m);if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(s)}else{window.parent.postMessage(s,'*')}}
var bounds=[[center.lat,center.lon]];
pins.forEach(function(p){var col=p.kind==='post'?'${colors.post}':'${colors.place}';
 var m=L.marker([p.lat,p.lon],{icon:L.divIcon({className:'',html:'<div class="pin" style="background:'+col+'"><span>'+(p.kind==='post'?'★':'')+'</span></div>',iconSize:[30,30],iconAnchor:[15,30],popupAnchor:[0,-28]})}).addTo(map);
 m.bindPopup('<b>'+p.title+'</b><br>'+p.sub+'<br><button onclick="send({open:\\''+p.id+'\\'})">${esc(t('Open'))}</button>');bounds.push([p.lat,p.lon]);});
if(bounds.length>1)map.fitBounds(bounds,{padding:[30,30],maxZoom:15});
</script></body></html>`;
}

export default function MapPanel({ pins, center, onOpen, height = 420 }) {
  const frame = useRef(null);
  const colors = { brand: C.brand, place: C.brand, post: C.green };
  const html = mapHtml(pins, center, colors);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onMsg = (e) => {
      try {
        const m = JSON.parse(e.data);
        if (m.open && frame.current && e.source === frame.current.contentWindow) onOpen(m.open);
      } catch {
        // not ours
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [onOpen]);

  return (
    <View style={{ height, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.card }} accessibilityLabel={t('Map of places near you')}>
      {Platform.OS === 'web' ? (
        <iframe ref={frame} title={t('Map of places near you')} srcDoc={html} style={{ border: 0, width: '100%', height: '100%' }} />
      ) : (
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          onMessage={(e) => {
            try {
              const m = JSON.parse(e.nativeEvent.data);
              if (m.open) onOpen(m.open);
            } catch {
              // ignore
            }
          }}
          style={{ flex: 1 }}
        />
      )}
    </View>
  );
}
