<script setup lang="ts">
interface Country {
  code: string;
  name: string;
  capital: string;
  languages: string[];
  continent: string;
  population: number;
  area: number;
  currency: string;
  flag: string;
  discoveredAt?: Date;
}

const props = defineProps<{
  discoveredCountries: Country[];
}>();

const emit = defineEmits<{
  countryClick: [country: Country];
  zoomComplete: [];
}>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapRef = ref<any>(null);
const geoJsonData = ref<GeoJSON.FeatureCollection | null>(null);
const isMapReady = ref(false);
const leafletLoaded = ref(false);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const geoJsonLayerRef = ref<any>(null);

// Map bounds to prevent infinite scrolling
const maxBounds: [[number, number], [number, number]] = [
  [-85, -180], // Southwest corner
  [85, 180], // Northeast corner
];

// Country code to coordinates mapping for zooming
const countryCoordinates: Record<
  string,
  { lat: number; lng: number; zoom: number }
> = {
  // Africa
  DZ: { lat: 28.0339, lng: 1.6596, zoom: 5 },
  AO: { lat: -11.2027, lng: 17.8739, zoom: 5 },
  BJ: { lat: 9.3077, lng: 2.3158, zoom: 6 },
  BW: { lat: -22.3285, lng: 24.6849, zoom: 5 },
  BF: { lat: 12.2383, lng: -1.5616, zoom: 6 },
  BI: { lat: -3.3731, lng: 29.9189, zoom: 7 },
  CV: { lat: 16.5388, lng: -23.0418, zoom: 8 },
  CM: { lat: 7.3697, lng: 12.3547, zoom: 5 },
  CF: { lat: 6.6111, lng: 20.9394, zoom: 5 },
  TD: { lat: 15.4542, lng: 18.7322, zoom: 5 },
  KM: { lat: -11.6455, lng: 43.3333, zoom: 8 },
  CG: { lat: -0.228, lng: 15.8277, zoom: 5 },
  CD: { lat: -4.0383, lng: 21.7587, zoom: 4 },
  DJ: { lat: 11.8251, lng: 42.5903, zoom: 7 },
  EG: { lat: 26.8206, lng: 30.8025, zoom: 5 },
  GQ: { lat: 1.6508, lng: 10.2679, zoom: 7 },
  ER: { lat: 15.1794, lng: 39.7823, zoom: 6 },
  SZ: { lat: -26.5225, lng: 31.4659, zoom: 8 },
  ET: { lat: 9.145, lng: 40.4897, zoom: 5 },
  GA: { lat: -0.8037, lng: 11.6094, zoom: 6 },
  GM: { lat: 13.4432, lng: -15.3101, zoom: 7 },
  GH: { lat: 7.9465, lng: -1.0232, zoom: 6 },
  GN: { lat: 9.9456, lng: -9.6966, zoom: 6 },
  GW: { lat: 11.8037, lng: -15.1804, zoom: 7 },
  CI: { lat: 7.54, lng: -5.5471, zoom: 6 },
  KE: { lat: -0.0236, lng: 37.9062, zoom: 5 },
  LS: { lat: -29.61, lng: 28.2336, zoom: 7 },
  LR: { lat: 6.4281, lng: -9.4295, zoom: 6 },
  LY: { lat: 26.3351, lng: 17.2283, zoom: 5 },
  MG: { lat: -18.7669, lng: 46.8691, zoom: 5 },
  MW: { lat: -13.2543, lng: 34.3015, zoom: 6 },
  ML: { lat: 17.5707, lng: -3.9962, zoom: 5 },
  MR: { lat: 21.0079, lng: -10.9408, zoom: 5 },
  MU: { lat: -20.3484, lng: 57.5522, zoom: 8 },
  MA: { lat: 31.7917, lng: -7.0926, zoom: 5 },
  MZ: { lat: -18.6657, lng: 35.5296, zoom: 5 },
  NA: { lat: -22.9576, lng: 18.4904, zoom: 5 },
  NE: { lat: 17.6078, lng: 8.0817, zoom: 5 },
  NG: { lat: 9.082, lng: 8.6753, zoom: 5 },
  RW: { lat: -1.9403, lng: 29.8739, zoom: 8 },
  ST: { lat: 0.1864, lng: 6.6131, zoom: 8 },
  SN: { lat: 14.4974, lng: -14.4524, zoom: 6 },
  SC: { lat: -4.6796, lng: 55.492, zoom: 8 },
  SL: { lat: 8.4606, lng: -11.7799, zoom: 7 },
  SO: { lat: 5.1521, lng: 46.1996, zoom: 5 },
  ZA: { lat: -30.5595, lng: 22.9375, zoom: 5 },
  SS: { lat: 6.877, lng: 31.307, zoom: 5 },
  SD: { lat: 12.8628, lng: 30.2176, zoom: 5 },
  TZ: { lat: -6.369, lng: 34.8888, zoom: 5 },
  TG: { lat: 8.6195, lng: 0.8248, zoom: 7 },
  TN: { lat: 33.8869, lng: 9.5375, zoom: 6 },
  UG: { lat: 1.3733, lng: 32.2903, zoom: 6 },
  ZM: { lat: -13.1339, lng: 27.8493, zoom: 5 },
  ZW: { lat: -19.0154, lng: 29.1549, zoom: 6 },
  // Asia
  AF: { lat: 33.9391, lng: 67.71, zoom: 5 },
  AM: { lat: 40.0691, lng: 45.0382, zoom: 7 },
  AZ: { lat: 40.1431, lng: 47.5769, zoom: 6 },
  BH: { lat: 26.0667, lng: 50.5577, zoom: 9 },
  BD: { lat: 23.685, lng: 90.3563, zoom: 6 },
  BT: { lat: 27.5142, lng: 90.4336, zoom: 7 },
  BN: { lat: 4.5353, lng: 114.7277, zoom: 8 },
  KH: { lat: 12.5657, lng: 104.991, zoom: 6 },
  CN: { lat: 35.8617, lng: 104.1954, zoom: 3 },
  CY: { lat: 35.1264, lng: 33.4299, zoom: 8 },
  GE: { lat: 42.3154, lng: 43.3569, zoom: 7 },
  IN: { lat: 20.5937, lng: 78.9629, zoom: 4 },
  ID: { lat: -0.7893, lng: 113.9213, zoom: 4 },
  IR: { lat: 32.4279, lng: 53.688, zoom: 5 },
  IQ: { lat: 33.2232, lng: 43.6793, zoom: 5 },
  IL: { lat: 31.0461, lng: 34.8516, zoom: 7 },
  JP: { lat: 36.2048, lng: 138.2529, zoom: 5 },
  JO: { lat: 30.5852, lng: 36.2384, zoom: 6 },
  KZ: { lat: 48.0196, lng: 66.9237, zoom: 4 },
  KW: { lat: 29.3117, lng: 47.4818, zoom: 8 },
  KG: { lat: 41.2044, lng: 74.7661, zoom: 6 },
  LA: { lat: 19.8563, lng: 102.4955, zoom: 6 },
  LB: { lat: 33.8547, lng: 35.8623, zoom: 8 },
  MY: { lat: 4.2105, lng: 101.9758, zoom: 5 },
  MV: { lat: 3.2028, lng: 73.2207, zoom: 6 },
  MN: { lat: 46.8625, lng: 103.8467, zoom: 4 },
  MM: { lat: 21.9162, lng: 95.956, zoom: 5 },
  NP: { lat: 28.3949, lng: 84.124, zoom: 6 },
  KP: { lat: 40.3399, lng: 127.5101, zoom: 6 },
  OM: { lat: 21.4735, lng: 55.9754, zoom: 5 },
  PK: { lat: 30.3753, lng: 69.3451, zoom: 5 },
  PS: { lat: 31.9522, lng: 35.2332, zoom: 8 },
  PH: { lat: 12.8797, lng: 121.774, zoom: 5 },
  QA: { lat: 25.3548, lng: 51.1839, zoom: 8 },
  SA: { lat: 23.8859, lng: 45.0792, zoom: 5 },
  SG: { lat: 1.3521, lng: 103.8198, zoom: 10 },
  KR: { lat: 35.9078, lng: 127.7669, zoom: 6 },
  LK: { lat: 7.8731, lng: 80.7718, zoom: 6 },
  SY: { lat: 34.8021, lng: 38.9968, zoom: 6 },
  TW: { lat: 23.6978, lng: 120.9605, zoom: 7 },
  TJ: { lat: 38.861, lng: 71.2761, zoom: 6 },
  TH: { lat: 15.87, lng: 100.9925, zoom: 5 },
  TL: { lat: -8.8742, lng: 125.7275, zoom: 8 },
  TR: { lat: 38.9637, lng: 35.2433, zoom: 5 },
  TM: { lat: 38.9697, lng: 59.5563, zoom: 5 },
  AE: { lat: 23.4241, lng: 53.8478, zoom: 6 },
  UZ: { lat: 41.3775, lng: 64.5853, zoom: 5 },
  VN: { lat: 14.0583, lng: 108.2772, zoom: 5 },
  YE: { lat: 15.5527, lng: 48.5164, zoom: 5 },
  // Europe
  AL: { lat: 41.1533, lng: 20.1683, zoom: 7 },
  AD: { lat: 42.5063, lng: 1.5218, zoom: 10 },
  AT: { lat: 47.5162, lng: 14.5501, zoom: 6 },
  BY: { lat: 53.7098, lng: 27.9534, zoom: 5 },
  BE: { lat: 50.5039, lng: 4.4699, zoom: 7 },
  BA: { lat: 43.9159, lng: 17.6791, zoom: 7 },
  BG: { lat: 42.7339, lng: 25.4858, zoom: 6 },
  HR: { lat: 45.1, lng: 15.2, zoom: 6 },
  CZ: { lat: 49.8175, lng: 15.473, zoom: 6 },
  DK: { lat: 56.2639, lng: 9.5018, zoom: 6 },
  EE: { lat: 58.5953, lng: 25.0136, zoom: 6 },
  FI: { lat: 61.9241, lng: 25.7482, zoom: 4 },
  FR: { lat: 46.6034, lng: 1.8883, zoom: 5 },
  DE: { lat: 51.1657, lng: 10.4515, zoom: 5 },
  GR: { lat: 39.0742, lng: 21.8243, zoom: 6 },
  HU: { lat: 47.1625, lng: 19.5033, zoom: 6 },
  IS: { lat: 64.9631, lng: -19.0208, zoom: 5 },
  IE: { lat: 53.4129, lng: -8.2439, zoom: 6 },
  IT: { lat: 41.8719, lng: 12.5674, zoom: 5 },
  XK: { lat: 42.6026, lng: 20.903, zoom: 8 },
  LV: { lat: 56.8796, lng: 24.6032, zoom: 6 },
  LI: { lat: 47.166, lng: 9.5554, zoom: 10 },
  LT: { lat: 55.1694, lng: 23.8813, zoom: 6 },
  LU: { lat: 49.8153, lng: 6.1296, zoom: 9 },
  MT: { lat: 35.9375, lng: 14.3754, zoom: 10 },
  MD: { lat: 47.4116, lng: 28.3699, zoom: 7 },
  MC: { lat: 43.7384, lng: 7.4246, zoom: 12 },
  ME: { lat: 42.7087, lng: 19.3744, zoom: 8 },
  NL: { lat: 52.1326, lng: 5.2913, zoom: 7 },
  MK: { lat: 41.5124, lng: 21.7453, zoom: 8 },
  NO: { lat: 60.472, lng: 8.4689, zoom: 4 },
  PL: { lat: 51.9194, lng: 19.1451, zoom: 5 },
  PT: { lat: 39.3999, lng: -8.2245, zoom: 6 },
  RO: { lat: 45.9432, lng: 24.9668, zoom: 6 },
  RU: { lat: 61.524, lng: 105.3188, zoom: 2 },
  SM: { lat: 43.9424, lng: 12.4578, zoom: 11 },
  RS: { lat: 44.0165, lng: 21.0059, zoom: 6 },
  SK: { lat: 48.669, lng: 19.699, zoom: 7 },
  SI: { lat: 46.1512, lng: 14.9955, zoom: 7 },
  ES: { lat: 40.4637, lng: -3.7492, zoom: 5 },
  SE: { lat: 60.1282, lng: 18.6435, zoom: 4 },
  CH: { lat: 46.8182, lng: 8.2275, zoom: 7 },
  UA: { lat: 48.3794, lng: 31.1656, zoom: 5 },
  GB: { lat: 55.3781, lng: -3.436, zoom: 5 },
  VA: { lat: 41.9029, lng: 12.4534, zoom: 14 },
  // North America
  AG: { lat: 17.0608, lng: -61.7964, zoom: 9 },
  BS: { lat: 25.0343, lng: -77.3963, zoom: 6 },
  BB: { lat: 13.1939, lng: -59.5432, zoom: 10 },
  BZ: { lat: 17.1899, lng: -88.4976, zoom: 7 },
  CA: { lat: 56.1304, lng: -106.3468, zoom: 3 },
  CR: { lat: 9.7489, lng: -83.7534, zoom: 7 },
  CU: { lat: 21.5218, lng: -77.7812, zoom: 6 },
  DM: { lat: 15.415, lng: -61.371, zoom: 9 },
  DO: { lat: 18.7357, lng: -70.1627, zoom: 7 },
  SV: { lat: 13.7942, lng: -88.8965, zoom: 8 },
  GD: { lat: 12.1165, lng: -61.679, zoom: 9 },
  GT: { lat: 15.7835, lng: -90.2308, zoom: 6 },
  HT: { lat: 18.9712, lng: -72.2852, zoom: 7 },
  HN: { lat: 15.1999, lng: -86.2419, zoom: 6 },
  JM: { lat: 18.1096, lng: -77.2975, zoom: 8 },
  MX: { lat: 23.6345, lng: -102.5528, zoom: 4 },
  NI: { lat: 12.8654, lng: -85.2072, zoom: 6 },
  PA: { lat: 8.538, lng: -80.7821, zoom: 7 },
  KN: { lat: 17.3578, lng: -62.783, zoom: 10 },
  LC: { lat: 13.9094, lng: -60.9789, zoom: 9 },
  VC: { lat: 12.9843, lng: -61.2872, zoom: 9 },
  TT: { lat: 10.6918, lng: -61.2225, zoom: 8 },
  US: { lat: 37.0902, lng: -95.7129, zoom: 3 },
  // South America
  AR: { lat: -38.4161, lng: -63.6167, zoom: 4 },
  BO: { lat: -16.2902, lng: -63.5887, zoom: 5 },
  BR: { lat: -14.235, lng: -51.9253, zoom: 3 },
  CL: { lat: -35.6751, lng: -71.543, zoom: 4 },
  CO: { lat: 4.5709, lng: -74.2973, zoom: 5 },
  EC: { lat: -1.8312, lng: -78.1834, zoom: 6 },
  GY: { lat: 4.8604, lng: -58.9302, zoom: 6 },
  PY: { lat: -23.4425, lng: -58.4438, zoom: 5 },
  PE: { lat: -9.19, lng: -75.0152, zoom: 5 },
  SR: { lat: 3.9193, lng: -56.0278, zoom: 6 },
  UY: { lat: -32.5228, lng: -55.7658, zoom: 6 },
  VE: { lat: 6.4238, lng: -66.5897, zoom: 5 },
  // Oceania
  AU: { lat: -25.2744, lng: 133.7751, zoom: 3 },
  FJ: { lat: -17.7134, lng: 178.065, zoom: 7 },
  KI: { lat: -3.3704, lng: -168.734, zoom: 6 },
  MH: { lat: 7.1315, lng: 171.1845, zoom: 7 },
  FM: { lat: 7.4256, lng: 150.5508, zoom: 6 },
  NR: { lat: -0.5228, lng: 166.9315, zoom: 12 },
  NZ: { lat: -40.9006, lng: 174.886, zoom: 5 },
  PW: { lat: 7.515, lng: 134.5825, zoom: 9 },
  PG: { lat: -6.3149, lng: 143.9556, zoom: 5 },
  WS: { lat: -13.759, lng: -172.1046, zoom: 8 },
  SB: { lat: -9.6457, lng: 160.1562, zoom: 6 },
  TO: { lat: -21.179, lng: -175.1982, zoom: 8 },
  TV: { lat: -7.1095, lng: 177.6493, zoom: 9 },
  VU: { lat: -15.3767, lng: 166.9592, zoom: 6 },
};

// Fetch GeoJSON data
onMounted(async () => {
  // Wait for next tick to ensure client-side hydration is complete
  await nextTick();

  // Small delay to ensure Leaflet is fully initialized
  setTimeout(async () => {
    leafletLoaded.value = true;

    try {
      const response = await fetch(
        "https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson",
      );
      geoJsonData.value = await response.json();
    } catch (error) {
      console.error("Failed to load GeoJSON:", error);
    }
  }, 100);
});

// Get discovered country codes as a Set for quick lookup
const discoveredCodes = computed(() => {
  return new Set(props.discoveredCountries.map((c) => c.code));
});

// Style function for GeoJSON features - Clean, minimal look
function getStyle(feature: GeoJSON.Feature) {
  const countryCode = feature.properties?.ISO_A2;
  const isDiscovered = discoveredCodes.value.has(countryCode);

  return {
    fillColor: isDiscovered ? "#10b981" : "#f1f5f9",
    weight: isDiscovered ? 1 : 0.3,
    opacity: 1,
    color: isDiscovered ? "#059669" : "#94a3b8",
    fillOpacity: isDiscovered ? 0.7 : 0.5,
  };
}

// Handle feature events
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function onEachFeature(feature: GeoJSON.Feature, layer: any) {
  const countryCode = feature.properties?.ISO_A2;
  const isDiscovered = discoveredCodes.value.has(countryCode);

  if (isDiscovered) {
    const country = props.discoveredCountries.find(
      (c) => c.code === countryCode,
    );

    // Add permanent label for discovered countries
    if (feature.properties?.ADMIN) {
      layer.bindTooltip(feature.properties.ADMIN, {
        permanent: true,
        direction: "center",
        className: "country-label",
      });
    }

    // Click handler
    layer.on("click", () => {
      if (country) {
        emit("countryClick", country);
      }
    });

    // Hover handlers
    layer.on("mouseover", () => {
      layer.setStyle({
        fillOpacity: 0.9,
        weight: 2,
      });
    });

    layer.on("mouseout", () => {
      layer.setStyle({
        fillOpacity: 0.7,
        weight: 1,
      });
    });
  } else {
    // For undiscovered countries, show tooltip on hover only
    if (feature.properties?.ADMIN) {
      layer.bindTooltip("???", {
        permanent: false,
        direction: "center",
        className: "country-tooltip-unknown",
      });
    }
  }
}

// Map ready handler
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function onMapReady(map: any) {
  mapRef.value = map;
  isMapReady.value = true;

  // Set max bounds to prevent infinite scrolling
  map.setMaxBounds(maxBounds);
  map.on("drag", () => {
    map.panInsideBounds(maxBounds, { animate: false });
  });
}

// Zoom to country with promise for animation sequencing
function zoomToCountry(countryCode: string): Promise<void> {
  return new Promise((resolve) => {
    if (!mapRef.value) {
      resolve();
      return;
    }

    const coords = countryCoordinates[countryCode];
    if (coords) {
      mapRef.value.flyTo([coords.lat, coords.lng], coords.zoom, {
        duration: 1.5,
      });

      // Wait for the fly animation to complete
      setTimeout(() => {
        emit("zoomComplete");
        resolve();
      }, 1600);
    } else {
      resolve();
    }
  });
}

// Highlight a newly discovered country with animation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function highlightCountry(countryCode: string): Promise<any> {
  return new Promise((resolve) => {
    if (!geoJsonLayerRef.value) {
      resolve(null);
      return;
    }

    // Force re-render of GeoJSON layer to update styles
    const layers = geoJsonLayerRef.value.leafletObject?.getLayers() || [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let targetLayer: any = null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    layers.forEach((layer: any) => {
      const feature = layer.feature;
      if (feature?.properties?.ISO_A2 === countryCode) {
        targetLayer = layer;
        // Animate the highlight
        layer.setStyle({
          fillColor: "#fbbf24",
          fillOpacity: 1,
          weight: 3,
          color: "#f59e0b",
        });

        // Flash effect
        setTimeout(() => {
          layer.setStyle({
            fillColor: "#10b981",
            fillOpacity: 0.7,
            weight: 1,
            color: "#059669",
          });
        }, 500);

        setTimeout(() => {
          layer.setStyle({
            fillColor: "#fbbf24",
            fillOpacity: 1,
            weight: 3,
            color: "#f59e0b",
          });
        }, 700);

        setTimeout(() => {
          layer.setStyle({
            fillColor: "#10b981",
            fillOpacity: 0.7,
            weight: 1,
            color: "#059669",
          });
        }, 900);
      }
    });

    setTimeout(() => {
      resolve(targetLayer);
    }, 1000);
  });
}

// Expose methods to parent
defineExpose({
  zoomToCountry,
  highlightCountry,
});
</script>

<template>
  <div class="relative w-full h-full min-h-[500px] bg-slate-100">
    <ClientOnly>
      <LMap
        v-if="leafletLoaded"
        ref="map"
        :zoom="2"
        :center="[20, 0]"
        :min-zoom="2"
        :max-zoom="18"
        :max-bounds="maxBounds"
        :max-bounds-viscosity="1.0"
        :options="{
          zoomControl: true,
          attributionControl: false,
          preferCanvas: true,
          worldCopyJump: false,
        }"
        class="w-full h-full"
        style="min-height: 500px"
        @ready="onMapReady"
      >
        <!-- Light, clean tile layer -->
        <LTileLayer
          url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
          :options="{
            maxZoom: 19,
            subdomains: 'abcd',
            noWrap: true,
            bounds: maxBounds,
          }"
        />

        <!-- GeoJSON layer for countries -->
        <LGeoJson
          v-if="geoJsonData"
          ref="geoJsonLayerRef"
          :key="discoveredCodes.size"
          :geojson="geoJsonData"
          :options="{
            style: getStyle,
            onEachFeature,
          }"
        />
      </LMap>

      <template #fallback>
        <div
          class="w-full h-full min-h-[500px] flex items-center justify-center bg-slate-100"
        >
          <div class="text-center">
            <div
              class="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4 mx-auto"
            />
            <p class="text-slate-500">Loading map...</p>
          </div>
        </div>
      </template>
    </ClientOnly>

    <!-- Map Legend -->
    <div
      class="absolute bottom-6 right-6 z-1000 bg-white/90 backdrop-blur-sm rounded-xl p-4 border border-slate-200 shadow-lg"
    >
      <h4
        class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3"
      >
        Legend
      </h4>
      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <div class="w-4 h-4 rounded bg-emerald-500" />
          <span class="text-sm text-slate-600">Discovered</span>
        </div>
        <div class="flex items-center gap-2">
          <div class="w-4 h-4 rounded bg-slate-200 border border-slate-300" />
          <span class="text-sm text-slate-600">Undiscovered</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
/* Country label for discovered countries */
.country-label {
  background: rgba(16, 185, 129, 0.95) !important;
  border: none !important;
  border-radius: 6px !important;
  padding: 4px 8px !important;
  color: #fff !important;
  font-weight: 600 !important;
  font-size: 11px !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
  white-space: nowrap !important;
}

.country-label::before {
  display: none !important;
}

/* Tooltip for unknown countries */
.country-tooltip-unknown {
  background: rgba(100, 116, 139, 0.9) !important;
  border: none !important;
  border-radius: 6px !important;
  padding: 4px 8px !important;
  color: #fff !important;
  font-weight: 500 !important;
  font-size: 12px !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
}

.country-tooltip-unknown::before {
  display: none !important;
}

.leaflet-container {
  background: #f1f5f9 !important;
  font-family: "Inter", system-ui, sans-serif !important;
}

.leaflet-control-zoom {
  border: none !important;
  border-radius: 12px !important;
  overflow: hidden !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;
}

.leaflet-control-zoom a {
  background: rgba(255, 255, 255, 0.95) !important;
  color: #475569 !important;
  border: none !important;
  width: 36px !important;
  height: 36px !important;
  line-height: 36px !important;
  font-size: 18px !important;
}

.leaflet-control-zoom a:hover {
  background: rgba(241, 245, 249, 1) !important;
  color: #1e293b !important;
}
</style>
