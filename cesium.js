// Project 6 - Flight Tracker
// Based on https://cesium.com/learn/cesiumjs-learn/cesiumjs-flight-tracker/
// FlightRadar24 flight SK936: San Francisco to Copenhagen.


const backupData = [
  [0,-122.39053,37.61779,-27.32],
  [4,-122.38985,37.61864,-27.32],
  [14,-122.39253,37.62005,-27.32],
  [23,-122.3895,37.62267,-27.31],
  [34,-122.38512,37.62098,-27.31],
  [44,-122.38191,37.61962,-27.3],
  [54,-122.37617,37.61753,-27.29],
  [64,-122.37235,37.61604,-27.29],
  [74,-122.3655,37.61269,-27.28],
  [83,-122.35989,37.61048,-27.27],
  [88,-122.35865,37.61171,-27.26],
  [93,-122.36184,37.61317,-27.27],
  [98,-122.3905,37.6252,10.79],
  [103,-122.42428,37.64062,384.12],
  [114,-122.51083,37.67647,1024.08],
  [121,-122.52634,37.71574,1161.25],
  [129,-122.42878,37.80263,1893.01],
  [139,-122.2672,37.9221,3142.9],
  [163,-120.67163,39.33836,9376.26],
  [179,-118.72528,40.95625,10042.26],
  [199,-116.78223,42.73691,10047.44],
  [218,-114.72199,44.79744,10049.89],
  [247,-110.9972,47.81413,10049.38],
  [269,-107.82331,50.20291,10045.33],
  [289,-104.83852,52.47313,10040.27],
  [309,-101.63161,54.61276,10032.22],
  [324,-92.14444,59.53107,10623.76],
  [338,-87.30364,61.97255,10628.64],
  [339,-59.43304,68.13538,10694.36],
  [349,-55.70435,68.54182,10699.41],
  [368,-48.29727,69.02459,10706.04],
  [369,-29.1449,67.84658,11341.65],
  [379,-25.7552,67.24829,11342.39],
  [408,-16.68549,65.42427,11348.86],
  [419,-13.33048,64.75685,11345.94],
  [429,-9.80299,63.93689,11342.26],
  [449,-4.32555,62.55266,11336.15],
  [469,1.05645,60.81812,11330.09],
  [488,5.58712,58.89445,11326.64],
  [499,7.96483,57.72258,11323.05],
  [509,10.01519,56.83041,8555.11],
  [519,11.51525,56.27714,5200.91],
  [529,12.09844,56.05261,3120.1],
  [539,12.35754,55.95117,2472.19],
  [549,12.58939,55.85938,1351.85],
  [559,12.74526,55.79728,871.63],
  [566,12.82013,55.76074,642.94],
  [574,12.75097,55.67903,429.52],
  [577,12.64044,55.60784,40.93],
  [582,12.63595,55.6083,40.94],
  [594,12.64535,55.61645,40.93],
  [602,12.6457,55.62033,40.94],
  [612,12.64774,55.62442,40.94],
  [622,12.64936,55.6247,40.94]
];

async function init() {

  const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6IkhLb1JPdmdsN1EwSWRFRXMiLCJqdGkiOiI0MWQ1YzQwNC05NDVmLTQwZDgtOGZkZC00YmYwZDBlNThmZjYiLCJpZCI6NTU3MDU3LCJpc3MiOiJodHRwczovL2FwaS5jZXNpdW0uY29tIiwiYXVkIjoidW5kZWZpbmVkX2RlZmF1bHQiLCJpYXQiOjE3OTU2NDc1ODV9.NP50HZTcGW49CrbjZUeyIrQGEmSSHUetVg7pFjnXi48";
  if (token) Cesium.Ion.defaultAccessToken = token;

 const viewer = new Cesium.Viewer('cesiumContainer', {
    terrainProvider: new Cesium.EllipsoidTerrainProvider(),
    baseLayerPicker: false,
    baseLayer: Cesium.ImageryLayer.fromProviderAsync(
        Cesium.ArcGisMapServerImageryProvider.fromUrl(
            "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer"
        )
    )
});

Cesium.createWorldTerrainAsync().then(terrain => {
    viewer.terrainProvider = terrain;
}).catch(console.error);
  Cesium.createOsmBuildingsAsync().then(buildings => {
    viewer.scene.primitives.add(buildings);
  }).catch(console.error);

  // Load the tutorial's full radar data from its public mirror.
  let flightData = backupData;
  try {
    const response = await fetch('https://raw.githubusercontent.com/Ice-and-Rock/Nick_Learns_CesiumJS/main/flightDataRaw.js');
    if (!response.ok) throw new Error('Radar data unavailable');
    const text = await response.text();
    const matches = [...text.matchAll(/longitude:\s*(-?[\d.]+),\s*latitude:\s*(-?[\d.]+),\s*height:\s*(-?[\d.]+)/g)];
    if (matches.length !== 623) throw new Error('Incomplete radar data');
    flightData = matches.map((m, i) => [i, Number(m[1]), Number(m[2]), Number(m[3])]);
  } catch (error) {
    console.warn('Using saved radar samples:', error);
  }

  // Set the clock and timeline to replay the flight at 50x speed.
  const start = Cesium.JulianDate.fromIso8601('2020-03-09T23:10:00Z');
  const stop = Cesium.JulianDate.addSeconds(start, 622 * 30, new Cesium.JulianDate());
  viewer.clock.startTime = start.clone();
  viewer.clock.stopTime = stop.clone();
  viewer.clock.currentTime = start.clone();
  viewer.clock.clockRange = Cesium.ClockRange.CLAMPED;
  viewer.clock.multiplier = 50;
  viewer.timeline.zoomTo(start, stop);

  const positionProperty = new Cesium.SampledPositionProperty();

  // Add a red point for each radar sample and store its time and position.
  for (const [index, longitude, latitude, height] of flightData) {
    const time = Cesium.JulianDate.addSeconds(start, index * 30, new Cesium.JulianDate());
    const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    positionProperty.addSample(time, position);
    viewer.entities.add({
      position: position,
      description: `Location: (${longitude}, ${latitude}, ${height})`,
      point: { pixelSize: 5, color: Cesium.Color.RED }
    });
  }

  // Animate the airplane model and display its path.
  const airplane = viewer.entities.add({
    name: 'Flight SK936 - San Francisco to Copenhagen',
    availability: new Cesium.TimeIntervalCollection([
      new Cesium.TimeInterval({ start: start, stop: stop })
    ]),
    position: positionProperty,
    orientation: new Cesium.VelocityOrientationProperty(positionProperty),
    model: {
      uri: 'https://cesium.cdn.prismic.io/cesium/Zv2eybVsGrYSwUFj_Cesium_Air.glb',
      minimumPixelSize: 64
    },
    point: { pixelSize: 8, color: Cesium.Color.GREEN },
    path: { width: 3, material: Cesium.Color.WHITE }
  });
  viewer.trackedEntity = airplane;
  viewer.clock.shouldAnimate = true;
}

init();
