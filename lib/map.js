// The window drawn in img/carte.svg, in degrees. Web Mercator, so latitudes are stretched.
const MAP = { west: -27, east: 64, south: -3, north: 57 };
const mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const [TOP, BOTTOM] = [mercator(MAP.north), mercator(MAP.south)];

export const onMap = (a) => a.lat != null && a.lng != null && a.lng > MAP.west && a.lng < MAP.east && a.lat > MAP.south && a.lat < MAP.north;
export const place = (a) => ({ left: `${(((a.lng - MAP.west) / (MAP.east - MAP.west)) * 100).toFixed(3)}%`, top: `${(((TOP - mercator(a.lat)) / (TOP - BOTTOM)) * 100).toFixed(3)}%` });
// The other way round: x and y from 0 to 1 on the picture.
export const locate = (x, y) => ({
  lng: Number((MAP.west + x * (MAP.east - MAP.west)).toFixed(2)),
  lat: Number((((Math.atan(Math.exp(TOP - y * (TOP - BOTTOM))) - Math.PI / 4) * 360) / Math.PI).toFixed(2)),
});
