/**** Liwa Twin, Step 4: a year of water lost to the air, from Landsat surface heat ****

Paste into the Earth Engine Code Editor (code.earthengine.google.com) and press Run.

How it works, for the original scan or its extension:
  1. Every clear Landsat 8 and 9 picture of the year gives the ground's temperature (thermal band,
     100 m, delivered by USGS at 30 m) and its greenness (NDVI, 30 m). Cloud, cloud shadow, cirrus,
     missing heat readings and ground colder than 285 K are removed, and a picture is used only if
     at least half of the box is clear.
  2. In each picture the scale is pinned by two references read from the box itself (the hot and
     cold pixels of SEBAL and METRIC, in the simple linear form of SSEBop):
       cold end: median temperature of the greenest 2% of the box, the best-watered farms, which
                 lose water at the full reference rate (ETf = 1);
       hot end:  median temperature of the least green 40% of the box, dry sand (ETf = 0).
     ETf = (hot end - ground temperature) / (hot end - cold end), kept between 0 and 1.2: well-watered
     fields and open water in a desert can lose more than the reference. Bare ground (NDVI from 0 to
     0.15) is set to 0, so the sand's own temperature differences are not counted as water.
  3. Each month: the median ETf of that month's pictures (a month without one uses the year's
     median) times FAO WaPOR's reference evaporation for that month, in mm. The twelve months
     added up = water lost to the air in the year, in mm.
  4. Checks in the Console, then two exports to Google Drive (Tasks tab, Run on each):
     liwa_eta_YEAR (ours, 30 m: the one the site needs) and liwa_wapor_aeti_YEAR (FAO WaPOR's own
     estimate, 300 m, kept for comparison).

Then:  python pipeline/farms.py --eta work/liwa_eta_2025.tif --eta-year 2025

Units, checked with this box on 13 December 2026: WaPOR's reference evaporation (L1-RET-D) is
stored in tenths of a mm a day, so it is multiplied by 0.1 (2,573 mm for 2025); WaPOR's actual
evaporation (L1-AETI-D) is stored in mm a day. The Console checks both on every run.
*/

// ---------- settings ----------
// Keep the published reference area as the default. Recheck both comparison
// values and the correlation after changing the region or year.
var WIDE = false;
var BOX = ee.Geometry.Rectangle(WIDE ? [53.735, 23.085, 53.845, 23.165] : [53.74, 23.09, 53.84, 23.16]);
var SUFFIX = WIDE ? '_wide' : '';
var YEAR = 2025;                 // if the Console says WaPOR has fewer than 36 dekads for it, set 2024
var MAX_CLOUD = 40;              // % cloud over the whole Landsat scene; the box itself is checked below
var MIN_CLEAR = 0.5;             // share of the box that must be clear for a picture to count
var LST_MIN = 285;               // kelvin (12 °C): colder ground in Liwa by day is a bad reading
var GREEN_PCT = 98;              // the greenest 2% of the box = the cold end
var SAND_PCT = 40;               // the least green 40% of the box = the hot end ...
var SAND_NDVI_MAX = 0.2;         // ... but never greener than this
var BARE_NDVI = 0.15;            // NDVI from 0 up to this = bare ground, set to 0 (open water, below 0, is kept)
var ETF_COLD = 1.0;              // water lost at the cold end, as a share of the reference
var ETF_MAX = 1.2;               // upper limit for any pixel
var MIN_DT = 3;                  // kelvin: a picture where farms and sand differ by less is skipped
var STAT_SCALE = 90;             // metres: the heat band is 100 m, so the two ends are read at 90 m
var RET_K = 0.1, AETI_K = 1;     // WaPOR units, see the note at the top

var start = ee.Date.fromYMD(YEAR, 1, 1), end = start.advance(1, 'year');
var BOX_AREA = BOX.area(1);      // m²
Map.centerObject(BOX, 13);

// One number from a one-band image over the box, or -1 when there is none.
function boxStat(image, reducer) {
  var v = image.reduceRegion({reducer: reducer, geometry: BOX, scale: STAT_SCALE, maxPixels: 1e9}).values().get(0);
  return ee.Number(ee.Algorithms.If(v, v, -1));
}

// ---------- 1. Landsat: ground temperature (kelvin) and greenness, bad readings removed ----------
function prep(img) {
  var qa = img.select('QA_PIXEL');
  var st = img.select('ST_B10');
  var lst = st.multiply(0.00341802).add(149);
  var ndvi = img.select(['SR_B5', 'SR_B4']).multiply(0.0000275).add(-0.2).normalizedDifference(['SR_B5', 'SR_B4']);
  var ok = qa.bitwiseAnd(1 << 0).eq(0)             // fill
    .and(qa.bitwiseAnd(1 << 1).eq(0))               // dilated cloud
    .and(qa.bitwiseAnd(1 << 2).eq(0))               // cirrus
    .and(qa.bitwiseAnd(1 << 3).eq(0))               // cloud
    .and(qa.bitwiseAnd(1 << 4).eq(0))               // cloud shadow
    .and(qa.bitwiseAnd(1 << 5).eq(0))               // snow
    .and(st.neq(0))                                 // no heat reading (it would read as 149 K)
    .and(lst.gte(LST_MIN));
  var out = lst.rename('lst').addBands(ndvi.rename('ndvi')).updateMask(ok).toFloat();
  return ee.Image(out.copyProperties(img, ['system:time_start']));
}

// share of the box that is clear in this picture
function addClear(img) {
  var clearArea = boxStat(img.select('lst').gt(0).multiply(ee.Image.pixelArea()), ee.Reducer.sum());
  return img.set('clear', clearArea.divide(BOX_AREA));
}

// the two ends of the scale, read from this picture
function addEnds(img) {
  var lst = img.select('lst'), ndvi = img.select('ndvi');
  var greenFrom = boxStat(ndvi, ee.Reducer.percentile([GREEN_PCT]));
  var sandUpTo = boxStat(ndvi, ee.Reducer.percentile([SAND_PCT])).min(SAND_NDVI_MAX);
  var tCold = boxStat(lst.updateMask(ndvi.gte(greenFrom)), ee.Reducer.median());
  var tHot = boxStat(lst.updateMask(ndvi.gte(0).and(ndvi.lte(sandUpTo))), ee.Reducer.median());
  return img.set({green_from: greenFrom, sand_up_to: sandUpTo, t_cold: tCold, t_hot: tHot, dt: tHot.subtract(tCold)});
}

var found = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
  .merge(ee.ImageCollection('LANDSAT/LC09/C02/T1_L2'))
  .filterBounds(BOX).filterDate(start, end)
  .filter(ee.Filter.lt('CLOUD_COVER', MAX_CLOUD))
  .map(prep).map(addClear);
var clearEnough = found.filter(ee.Filter.gte('clear', MIN_CLEAR));
var scenes = clearEnough.map(addEnds)
  .filter(ee.Filter.gt('t_cold', 0)).filter(ee.Filter.gt('t_hot', 0))
  .filter(ee.Filter.gte('dt', MIN_DT));

// ---------- 2. ETf for each picture ----------
function toEtf(img) {
  var tCold = ee.Number(img.get('t_cold')), tHot = ee.Number(img.get('t_hot'));
  var ndvi = img.select('ndvi');
  var etf = img.select('lst').subtract(tHot).divide(tCold.subtract(tHot)).multiply(ETF_COLD)
    .max(0).min(ETF_MAX)
    .where(ndvi.gte(0).and(ndvi.lt(BARE_NDVI)), 0)
    .toFloat().rename('etf');
  return ee.Image(etf.copyProperties(img, ['system:time_start']));
}
var etf = scenes.map(toEtf);
var etfYear = etf.median();

// ---------- 3. month by month: ETf x FAO WaPOR reference evaporation (mm) ----------
function dekadDays(img) {      // WaPOR dekads start on the 1st, 11th and 21st; the last one runs to the month's end
  var d = ee.Date(img.get('system:time_start'));
  var stop = ee.Date(ee.Algorithms.If(ee.Number(d.get('day')).eq(21), d.getRange('month').end(), d.advance(10, 'day')));
  return stop.difference(d, 'day');
}
// A dekad's daily average times its days = the dekad's total in mm. toFloat() after select and at the
// end: the dekads are stored in mixed number types, and .sum() refuses a mixed collection.
function dekadTotal(band, k) {
  return function (img) {
    return ee.Image(img.select(band).toFloat().multiply(k).multiply(dekadDays(img)).toFloat()
      .copyProperties(img, ['system:time_start']));
  };
}
var ret = ee.ImageCollection('FAO/WAPOR/3/L1_RET_D').filterDate(start, end);
var aeti = ee.ImageCollection('FAO/WAPOR/3/L1_AETI_D').filterDate(start, end);
var monthly = ee.ImageCollection.fromImages(ee.List.sequence(1, 12).map(function (m) {
  var inMonth = etf.filter(ee.Filter.calendarRange(m, m, 'month'));
  var etfMonth = ee.Image(ee.Algorithms.If(inMonth.size().gt(0), inMonth.median().unmask(etfYear), etfYear));
  var ms = ee.Date.fromYMD(YEAR, m, 1);
  var refMonth = ret.filterDate(ms, ms.advance(1, 'month')).map(dekadTotal('L1-RET-D', RET_K)).sum();
  return etfMonth.multiply(refMonth).toFloat().rename('eta');
}));
var etaYear = monthly.sum().rename('eta_mm').clip(BOX);

// ---------- 4. checks ----------
var refYear = ret.map(dekadTotal('L1-RET-D', RET_K)).sum();
var waporActual = aeti.map(dekadTotal('L1-AETI-D', AETI_K)).sum().rename('aeti_mm');
var refBox = ee.Number(refYear.reduceRegion({reducer: ee.Reducer.mean(), geometry: BOX, scale: 1000, maxPixels: 1e9}).values().get(0));
var green = scenes.select('ndvi').median().gte(0.3);     // green ground: the year's median NDVI is 0.3 or more

print('1. Landsat pictures: found, clear enough, used (expect about 25 to 45 used)',
  found.size(), clearEnough.size(), scenes.size());

function f(x, digits) { return ee.Number(x).format('%.' + digits + 'f'); }
print('2. Each picture used: date, clear share of the box, greenest 2% from NDVI, cold end (farms), hot end (sand). Farms must be colder than sand.',
  scenes.map(function (img) {
    return ee.Feature(null, {line: ee.String(ee.Date(img.get('system:time_start')).format('YYYY-MM-dd'))
      .cat('  clear ').cat(f(ee.Number(img.get('clear')).multiply(100), 0)).cat('%')
      .cat('  greenest from NDVI ').cat(f(img.get('green_from'), 2))
      .cat('  farms ').cat(f(img.get('t_cold'), 1)).cat(' K')
      .cat('  sand ').cat(f(img.get('t_hot'), 1)).cat(' K')});
  }).aggregate_array('line'));

print('3. Pictures per month (a month with none uses the year\'s median)',
  ee.List.sequence(1, 12).map(function (m) { return etf.filter(ee.Filter.calendarRange(m, m, 'month')).size(); }));

print('4. WaPOR dekads in ' + YEAR + ', reference and actual (both must be 36; if not, set YEAR = ' + (YEAR - 1) + ')',
  ret.size(), aeti.size());

print('5. Reference evaporation, box average for the year, mm (expect about 2,300 to 2,800)', refBox);

var aetiMax = waporActual.reduceRegion({reducer: ee.Reducer.max(), geometry: BOX, scale: 300, maxPixels: 1e9}).get('aeti_mm');
print('6. FAO WaPOR, wettest 300 m square as a share of the reference (expect 0.5 to 1.1; under 0.2 means set AETI_K = 0.1)',
  ee.Number(aetiMax).divide(refBox));

print('7. Ours on green ground, mm a year: 10th, 50th and 90th percentile (expect the 50th at about 1,000 to 2,800)',
  etaYear.updateMask(green).reduceRegion({reducer: ee.Reducer.percentile([10, 50, 90]), geometry: BOX, scale: 30, maxPixels: 1e9}).values());

print('8. Box average, mm a year (mostly sand, which is 0 in ours). Ours:',
  etaYear.reduceRegion({reducer: ee.Reducer.mean(), geometry: BOX, scale: 30, maxPixels: 1e9}).get('eta_mm'),
  'FAO WaPOR:', waporActual.reduceRegion({reducer: ee.Reducer.mean(), geometry: BOX, scale: 300, maxPixels: 1e9}).get('aeti_mm'));

// Fair comparison at WaPOR's own 300 m squares: ours averaged over each square.
var wpProj = aeti.first().projection();
function to300(image) {
  return image.reproject({crs: 'EPSG:4326', scale: 30})
    .reduceResolution({reducer: ee.Reducer.mean(), maxPixels: 1024})
    .reproject({crs: wpProj});
}
var ours300 = to300(etaYear.unmask(0)).rename('ours');
var green300 = to300(green.unmask(0)).rename('green');
var pair = ours300.addBands(waporActual.rename('wapor'));
var farmSquares = pair.updateMask(green300.gte(0.5))
  .reduceRegion({reducer: ee.Reducer.mean(), geometry: BOX, crs: wpProj, maxPixels: 1e9});
print('9. 300 m squares at least half green, mm a year (the fair comparison: write both down). Ours:',
  farmSquares.get('ours'), 'FAO WaPOR:', farmSquares.get('wapor'));
print('10. Agreement with FAO WaPOR over the box, 300 m squares (correlation r; 1 = perfect)',
  pair.reduceRegion({reducer: ee.Reducer.pearsonsCorrelation(), geometry: BOX, crs: wpProj, maxPixels: 1e9}).get('correlation'));

// ---------- 5. look, then export ----------
var PALETTE = ['f3e3c3', 'e9b36b', '7fb86a', '2e8b6e', '0f4c6e'];
Map.addLayer(etaYear, {min: 0, max: 2500, palette: PALETTE}, 'Water lost to the air, mm a year (ours)');
Map.addLayer(waporActual.clip(BOX), {min: 0, max: 2500, palette: PALETTE}, 'FAO WaPOR actual, mm a year', false);
Map.addLayer(ee.Image().paint(ee.FeatureCollection([ee.Feature(BOX)]), 0, 2), {palette: ['ffffff']}, 'Your box');
Export.image.toDrive({
  image: etaYear.unmask(-9999).toFloat(),
  description: 'liwa_eta_' + YEAR + SUFFIX,
  region: BOX, scale: 30, crs: 'EPSG:4326', maxPixels: 1e9, fileFormat: 'GeoTIFF'
});
Export.image.toDrive({
  image: waporActual.clip(BOX).unmask(-9999).toFloat(),
  description: 'liwa_wapor_aeti_' + YEAR + SUFFIX,
  region: BOX, scale: 300, crs: 'EPSG:4326', maxPixels: 1e9, fileFormat: 'GeoTIFF'
});
