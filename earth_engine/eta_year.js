/**** Liwa Twin, Step 4: a year of water lost to the air, from Landsat heat (SSEBop method) ****

Paste into the Earth Engine Code Editor (code.earthengine.google.com) and press Run.

What it does, for the same box as Step 2:
  1. Takes every clear Landsat 8 and 9 picture of the year and turns surface heat into ETf,
     the share of the full evaporation rate each 30 m pixel reached that day:
     ETf = (hot end - surface temperature) / dT, kept between 0 and 1.05.
     The cool end is 0.978 x that day's top air temperature (ERA5-Land); dT comes from the
     day's net sunshine and air pressure. Hotter ground is drier ground.
  2. Averages ETf month by month, and multiplies it by FAO WaPOR's reference evaporation for
     that month (mm). Twelve months added up = water lost to the air in the year (mm).
  3. Prints a check against FAO WaPOR's own actual evaporation (300 m) for the same box.
  4. Exports a GeoTIFF to your Google Drive (Tasks tab, then Run).

Then:  python pipeline/farms.py --eta work/liwa_eta_2025.tif --eta-year 2025

Written without access to Earth Engine, so it has not been run yet. Run it as it is first and
read what it prints before you change anything.
*/

// ---------- settings ----------
var BOX = ee.Geometry.Rectangle([53.74, 23.09, 53.84, 23.16]);   // WEST, SOUTH, EAST, NORTH: the same box as Step 2
var YEAR = 2025;
var C_FACTOR = 0.978;            // SSEBop's cool-end factor outside the USA
var RAH = 110, CP = 1013;        // air resistance (s/m) and heat capacity of air, as in SSEBop
var DT_MIN = 6, DT_MAX = 25, ETF_MAX = 1.05;

var start = ee.Date.fromYMD(YEAR, 1, 1), end = start.advance(1, 'year');
Map.centerObject(BOX, 13);

// ---------- 1. Landsat surface temperature (kelvin), clouds removed ----------
function landsatHeat(img) {
  var qa = img.select('QA_PIXEL');
  var clear = qa.bitwiseAnd(1 << 1).eq(0)        // dilated cloud
    .and(qa.bitwiseAnd(1 << 3).eq(0))              // cloud
    .and(qa.bitwiseAnd(1 << 4).eq(0))              // cloud shadow
    .and(qa.bitwiseAnd(1 << 5).eq(0));             // snow
  var heat = img.select('ST_B10').multiply(0.00341802).add(149).rename('lst');
  return ee.Image(heat.updateMask(clear).copyProperties(img, ['system:time_start']));
}
var scenes = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
  .merge(ee.ImageCollection('LANDSAT/LC09/C02/T1_L2'))
  .filterBounds(BOX).filterDate(start, end)
  .filter(ee.Filter.lt('CLOUD_COVER', 40))
  .map(landsatHeat);
print('Landsat pictures this year (expect 30 to 45)', scenes.size());

// ---------- ETf for each picture, with that day's weather ----------
var weather = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR');
function toEtf(img) {
  var d = ee.Date(img.get('system:time_start'));
  var day = ee.Date.fromYMD(d.get('year'), d.get('month'), d.get('day'));
  var w = ee.Image(weather.filterDate(day, day.advance(1, 'day')).first());
  var tmax = w.select('temperature_2m_max').resample('bilinear');
  var rn = w.select('surface_net_solar_radiation_sum').add(w.select('surface_net_thermal_radiation_sum'))
    .divide(86400).resample('bilinear');                                  // W/m², the day's mean
  var rho = w.select('surface_pressure').resample('bilinear').divide(tmax.multiply(1.01).multiply(287));
  var dT = rn.multiply(RAH).divide(rho.multiply(CP)).max(DT_MIN).min(DT_MAX);
  var cool = tmax.multiply(C_FACTOR);
  var etf = cool.add(dT).subtract(img.select('lst')).divide(dT).max(0).min(ETF_MAX).rename('etf');
  return etf.set('system:time_start', img.get('system:time_start'));
}
var etf = scenes.map(toEtf);
var etfYear = etf.mean();

// ---------- 2. month by month: ETf x reference evaporation (FAO WaPOR, mm) ----------
var wapor = ee.ImageCollection('FAO/WAPOR/3/L1_RET_D').filterDate(start, end);
function dekadDays(img) {      // WaPOR dekads start on the 1st, 11th and 21st; the last one runs to the month's end
  var d = ee.Date(img.get('system:time_start'));
  var stop = ee.Date(ee.Algorithms.If(ee.Number(d.get('day')).eq(21), d.getRange('month').end(), d.advance(10, 'day')));
  return stop.difference(d, 'day');
}
var monthly = ee.ImageCollection.fromImages(ee.List.sequence(1, 12).map(function (m) {
  var inMonth = etf.filter(ee.Filter.calendarRange(m, m, 'month'));
  var etfMonth = ee.Image(ee.Algorithms.If(inMonth.size().gt(0), inMonth.mean(), etfYear));
  var ms = ee.Date.fromYMD(YEAR, m, 1);
  var ref = wapor.filterDate(ms, ms.advance(1, 'month')).map(function (img) {
    return img.select('L1-RET-D').multiply(0.1).multiply(dekadDays(img));    // stored as 0.1 mm a day
  }).sum().resample('bilinear');
  return etfMonth.multiply(ref).rename('eta');
}));
var etaYear = monthly.sum().rename('eta_mm').clip(BOX);

// ---------- 3. check against FAO WaPOR's actual evaporation for the same box ----------
var waporActual = ee.ImageCollection('FAO/WAPOR/3/L1_AETI_D').filterDate(start, end).map(function (img) {
  return img.select('L1-AETI-D').multiply(0.1).multiply(dekadDays(img));
}).sum();
var ours = etaYear.reduceRegion({reducer: ee.Reducer.mean(), geometry: BOX, scale: 30, maxPixels: 1e9});
var theirs = waporActual.reduceRegion({reducer: ee.Reducer.mean(), geometry: BOX, scale: 300, maxPixels: 1e9});
print('Box average, mm a year. Ours (30 m):', ours.get('eta_mm'), 'FAO WaPOR (300 m):', theirs.values().get(0));
print('Pictures per month (months with none use the year\'s average)',
  ee.List.sequence(1, 12).map(function (m) { return etf.filter(ee.Filter.calendarRange(m, m, 'month')).size(); }));

// ---------- 4. look, then export ----------
Map.addLayer(etaYear, {min: 0, max: 2200, palette: ['f3e3c3', 'e9b36b', '7fb86a', '2e8b6e', '0f4c6e']}, 'Water lost to the air, mm a year');
Map.addLayer(ee.Image().paint(ee.FeatureCollection([ee.Feature(BOX)]), 0, 2), {palette: ['ffffff']}, 'Your box');
Export.image.toDrive({
  image: etaYear.unmask(-9999).toFloat(),
  description: 'liwa_eta_' + YEAR,
  region: BOX, scale: 30, crs: 'EPSG:4326', maxPixels: 1e9, fileFormat: 'GeoTIFF'
});
