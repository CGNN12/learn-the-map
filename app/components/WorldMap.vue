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

interface GeoJSONFeature {
  type: string;
  properties: {
    ISO_A2?: string;
    ADMIN?: string;
    NAME?: string;
    name?: string;
    iso_a2?: string;
  };
  geometry: {
    type: string;
    coordinates: number[][][] | number[][][][];
  };
}

interface GeoJSONCollection {
  type: string;
  features: GeoJSONFeature[];
}

const props = defineProps<{
  discoveredCountries: Country[];
}>();

const emit = defineEmits<{
  countryClick: [country: Country];
  zoomComplete: [];
}>();

// Default (fully zoomed-out) viewBox
const DEFAULT_VIEWBOX = { x: 0, y: 0, width: 2000, height: 1000 };

// Map state
const svgRef = ref<SVGSVGElement | null>(null);
const containerRef = ref<HTMLDivElement | null>(null);
const geoJsonData = ref<GeoJSONCollection | null>(null);
const isLoading = ref(true);
const viewBox = ref({ ...DEFAULT_VIEWBOX });
const highlightedCountry = ref<string | null>(null);
const hoveredCountry = ref<string | null>(null);

// Pan state
const isPanning = ref(false);
const panStart = ref({ x: 0, y: 0 });

// ─── Performance: debounce/throttle helpers ───
let animFrameId: number | null = null;

// Check if fully zoomed out (disable panning when at default level)
const isFullyZoomedOut = computed(() => {
  return viewBox.value.width >= 1990 && viewBox.value.height >= 990;
});

// Get discovered country codes
const discoveredCodes = computed(() => {
  return new Set(props.discoveredCountries.map((c) => c.code));
});

// ─── Precompute path data and metrics for performance ───
interface ProcessedFeature {
  path: string;
  code: string;
  name: string;
  metrics: { cx: number; cy: number; width: number; height: number };
  feature: GeoJSONFeature;
}

const processedFeatures = computed<ProcessedFeature[]>(() => {
  if (!geoJsonData.value) return [];
  return geoJsonData.value.features
    .map((feature) => {
      const path = getPathData(feature);
      if (!path) return null;
      const code = getCountryCode(feature);
      return {
        path,
        code,
        name: getCountryName(feature),
        metrics: getFeatureMetrics(feature),
        feature,
      };
    })
    .filter(Boolean) as ProcessedFeature[];
});

// ─── Turkish country name from our discovery data (server already Turkish) ───
function getTurkishName(code: string): string {
  const country = props.discoveredCountries.find((c) => c.code === code);
  return country?.name ?? "";
}

// ─── ISO_A2 to internal code mapping (GeoJSON quirks) ───
// Some GeoJSON features use "-99" or non-standard ISO_A2 codes
const CODE_REMAPPING: Record<string, string> = {
  // France is "-99" in Natural Earth for mainland
  "-99": "",
};

function getCountryCode(feature: GeoJSONFeature): string {
  const raw = feature.properties?.ISO_A2 || feature.properties?.iso_a2 || "";
  if (CODE_REMAPPING[raw] !== undefined) {
    // Try to infer from name
    const name = (
      feature.properties?.ADMIN ||
      feature.properties?.NAME ||
      ""
    ).toLowerCase();
    if (name === "france") return "FR";
    if (name === "norway") return "NO";
    if (name === "northern cyprus") return "CY";
    if (name === "somaliland") return "SO";
    if (name === "kosovo") return "XK";
    return "";
  }
  return raw;
}

// Load simplified GeoJSON data
onMounted(async () => {
  try {
    const response = await fetch(
      "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson",
    );
    const data = await response.json();
    geoJsonData.value = data;
  } catch (error) {
    console.error("Failed to load map data:", error);
  } finally {
    isLoading.value = false;
  }
});

// Convert GeoJSON coordinates to SVG path
function coordsToPath(coords: number[][][]): string {
  let path = "";
  for (const ring of coords) {
    if (!ring) continue;
    for (let i = 0; i < ring.length; i++) {
      const point = ring[i];
      if (!point || point.length < 2) continue;
      const lng = point[0] ?? 0;
      const lat = point[1] ?? 0;
      const x = (lng + 180) * (2000 / 360);
      const y = (90 - lat) * (1000 / 180);
      path +=
        i === 0
          ? `M${x.toFixed(1)},${y.toFixed(1)}`
          : `L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    path += "Z";
  }
  return path;
}

// Generate path for a feature
function getPathData(feature: GeoJSONFeature): string {
  const geometry = feature.geometry;
  if (geometry.type === "Polygon") {
    return coordsToPath(geometry.coordinates as number[][][]);
  } else if (geometry.type === "MultiPolygon") {
    return (geometry.coordinates as number[][][][])
      .map((poly) => coordsToPath(poly))
      .join(" ");
  }
  return "";
}

// Get country name from feature
function getCountryName(feature: GeoJSONFeature): string {
  return (
    feature.properties?.ADMIN ||
    feature.properties?.NAME ||
    feature.properties?.name ||
    "Bilinmiyor"
  );
}

// Get feature bounding box metrics in SVG coordinates
function getFeatureMetrics(feature: GeoJSONFeature): {
  cx: number;
  cy: number;
  width: number;
  height: number;
} {
  let minLng = Infinity,
    maxLng = -Infinity;
  let minLat = Infinity,
    maxLat = -Infinity;

  function processCoordsArray(coords: number[][]) {
    for (const point of coords) {
      if (!point || point.length < 2) continue;
      const lng = point[0] ?? 0;
      const lat = point[1] ?? 0;
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    }
  }

  if (feature.geometry.type === "Polygon") {
    for (const ring of feature.geometry.coordinates as number[][][]) {
      processCoordsArray(ring);
    }
  } else if (feature.geometry.type === "MultiPolygon") {
    for (const poly of feature.geometry.coordinates as number[][][][]) {
      for (const ring of poly) {
        processCoordsArray(ring);
      }
    }
  }

  const x1 = (minLng + 180) * (2000 / 360);
  const x2 = (maxLng + 180) * (2000 / 360);
  const y1 = (90 - maxLat) * (1000 / 180);
  const y2 = (90 - minLat) * (1000 / 180);

  return {
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    width: x2 - x1,
    height: y2 - y1,
  };
}

// ─── Smart label placement with collision avoidance ───
interface LabelData {
  x: number;
  y: number;
  name: string;
  fontSize: number;
  code: string;
  visible: boolean;
}

const countryLabels = computed<LabelData[]>(() => {
  if (!processedFeatures.value.length) return [];

  const labels: LabelData[] = [];
  const occupiedRects: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }> = [];

  // Minimum area to render a label (in SVG units²)
  const MIN_LABEL_AREA = 400;

  const discoveredFeatures = processedFeatures.value
    .filter((pf) => isDiscovered(pf.code))
    .sort((a, b) => {
      // Bigger countries get labels first
      const areaA = a.metrics.width * a.metrics.height;
      const areaB = b.metrics.width * b.metrics.height;
      return areaB - areaA;
    });

  for (const pf of discoveredFeatures) {
    const m = pf.metrics;
    const area = m.width * m.height;

    // Skip very small countries — no room for a label
    if (area < MIN_LABEL_AREA) continue;

    // Use Turkish name from server data
    const trName = getTurkishName(pf.code);
    if (!trName) continue;

    // Font size proportional to country visual area
    const fontSize = Math.max(
      4,
      Math.min(14, Math.min(m.width, m.height) * 0.2),
    );

    // Approximate text bounds
    const textWidth = trName.length * fontSize * 0.55;
    const textHeight = fontSize * 1.2;

    const rect = {
      x1: m.cx - textWidth / 2,
      y1: m.cy - textHeight / 2,
      x2: m.cx + textWidth / 2,
      y2: m.cy + textHeight / 2,
    };

    // Check collision with existing labels
    const collides = occupiedRects.some(
      (r) =>
        rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1,
    );

    if (!collides) {
      labels.push({
        x: m.cx,
        y: m.cy,
        name: trName,
        fontSize,
        code: pf.code,
        visible: true,
      });
      occupiedRects.push(rect);
    }
  }

  return labels;
});

// Check if country is discovered
function isDiscovered(code: string): boolean {
  return discoveredCodes.value.has(code);
}

// Get tooltip text for hovered country
const tooltipText = computed(() => {
  if (!hoveredCountry.value) return "";
  // If discovered, show Turkish name
  const country = props.discoveredCountries.find(
    (c) => c.code === hoveredCountry.value,
  );
  if (country) return country.name;
  // Undiscovered — show "???"
  return "???";
});

const tooltipPosition = ref({ x: 0, y: 0 });

// Handle country click
function handleCountryClick(pf: ProcessedFeature) {
  if (isDiscovered(pf.code)) {
    const country = props.discoveredCountries.find((c) => c.code === pf.code);
    if (country) {
      emit("countryClick", country);
    }
  }
}

// Clamp viewBox so user cannot scroll past map edges
function clampViewBox(vb: {
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  const w = Math.max(200, Math.min(2000, vb.width));
  const h = Math.max(100, Math.min(1000, vb.height));
  const x = Math.max(0, Math.min(2000 - w, vb.x));
  const y = Math.max(0, Math.min(1000 - h, vb.y));
  return { x, y, width: w, height: h };
}

// Animate viewBox smoothly
function animateViewBox(
  target: { x: number; y: number; width: number; height: number },
  duration: number,
): Promise<void> {
  return new Promise((resolve) => {
    // Cancel any previous animation
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }

    const start = { ...viewBox.value };
    const clamped = clampViewBox(target);
    const startTime = performance.now();

    function animate(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);

      viewBox.value = {
        x: start.x + (clamped.x - start.x) * eased,
        y: start.y + (clamped.y - start.y) * eased,
        width: start.width + (clamped.width - start.width) * eased,
        height: start.height + (clamped.height - start.height) * eased,
      };

      if (progress < 1) {
        animFrameId = requestAnimationFrame(animate);
      } else {
        animFrameId = null;
        resolve();
      }
    }

    animFrameId = requestAnimationFrame(animate);
  });
}

// Zoom to country — gentler zoom (2x padding)
function zoomToCountry(countryCode: string): Promise<void> {
  return new Promise((resolve) => {
    if (!processedFeatures.value.length) {
      resolve();
      return;
    }

    const pf = processedFeatures.value.find((f) => f.code === countryCode);

    if (!pf) {
      console.warn(`[WorldMap] Country not found in GeoJSON: ${countryCode}`);
      resolve();
      return;
    }

    const metrics = pf.metrics;

    // Generous padding → comfortable, not aggressive zoom
    const padding = Math.max(metrics.width, metrics.height) * 2.0;
    const targetWidth = Math.max(300, metrics.width + padding * 2);
    const targetHeight = Math.max(150, metrics.height + padding * 2);
    const newViewBox = {
      x: metrics.cx - targetWidth / 2,
      y: metrics.cy - targetHeight / 2,
      width: targetWidth,
      height: targetHeight,
    };

    animateViewBox(newViewBox, 1400).then(() => {
      emit("zoomComplete");
      resolve();
    });
  });
}

// Highlight country with flash animation
function highlightCountry(countryCode: string): Promise<void> {
  return new Promise((resolve) => {
    highlightedCountry.value = countryCode;
    setTimeout(() => {
      highlightedCountry.value = null;
    }, 250);
    setTimeout(() => {
      highlightedCountry.value = countryCode;
    }, 400);
    setTimeout(() => {
      highlightedCountry.value = null;
    }, 550);
    setTimeout(() => {
      highlightedCountry.value = countryCode;
    }, 700);
    setTimeout(() => {
      highlightedCountry.value = null;
      resolve();
    }, 900);
  });
}

// Reset zoom — returns Promise
function resetZoom(): Promise<void> {
  return animateViewBox({ ...DEFAULT_VIEWBOX }, 600);
}

// Check if a country exists in the loaded GeoJSON
function hasCountry(countryCode: string): boolean {
  return processedFeatures.value.some((f) => f.code === countryCode);
}

// ─── Performance: throttled zoom ───
let lastZoomTime = 0;
function zoom(factor: number) {
  const now = performance.now();
  if (now - lastZoomTime < 50) return; // throttle at 20fps for button clicks
  lastZoomTime = now;

  // Block further zoom-out when already at full view
  if (factor < 1 && isFullyZoomedOut.value) return;

  const centerX = viewBox.value.x + viewBox.value.width / 2;
  const centerY = viewBox.value.y + viewBox.value.height / 2;
  const newWidth = Math.max(200, Math.min(2000, viewBox.value.width / factor));
  const newHeight = Math.max(
    100,
    Math.min(1000, viewBox.value.height / factor),
  );

  viewBox.value = clampViewBox({
    x: centerX - newWidth / 2,
    y: centerY - newHeight / 2,
    width: newWidth,
    height: newHeight,
  });
}

// Pan handlers — disabled when fully zoomed out
function startPan(e: MouseEvent) {
  if (isFullyZoomedOut.value) return;
  isPanning.value = true;
  panStart.value = { x: e.clientX, y: e.clientY };
}

function doPan(e: MouseEvent) {
  if (!isPanning.value || !containerRef.value || isFullyZoomedOut.value) return;

  const dx = e.clientX - panStart.value.x;
  const dy = e.clientY - panStart.value.y;

  const rect = containerRef.value.getBoundingClientRect();
  const scaleX = viewBox.value.width / rect.width;
  const scaleY = viewBox.value.height / rect.height;

  viewBox.value = clampViewBox({
    ...viewBox.value,
    x: viewBox.value.x - dx * scaleX,
    y: viewBox.value.y - dy * scaleY,
  });

  panStart.value = { x: e.clientX, y: e.clientY };
}

function endPan() {
  isPanning.value = false;
}

// ─── Performance: throttled wheel zoom ───
let lastWheelTime = 0;
function handleWheel(e: WheelEvent) {
  e.preventDefault();
  const now = performance.now();
  if (now - lastWheelTime < 32) return; // ~30fps throttle for wheel
  lastWheelTime = now;

  const factor = e.deltaY > 0 ? 0.9 : 1.1;

  // Zoom centered on cursor position for natural feel
  if (containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / rect.width;
    const mouseY = (e.clientY - rect.top) / rect.height;

    const cursorSvgX = viewBox.value.x + mouseX * viewBox.value.width;
    const cursorSvgY = viewBox.value.y + mouseY * viewBox.value.height;

    const newWidth = Math.max(
      200,
      Math.min(2000, viewBox.value.width / factor),
    );
    const newHeight = Math.max(
      100,
      Math.min(1000, viewBox.value.height / factor),
    );

    // Prevent zoom-out past default
    if (factor < 1 && isFullyZoomedOut.value) return;

    viewBox.value = clampViewBox({
      x: cursorSvgX - mouseX * newWidth,
      y: cursorSvgY - mouseY * newHeight,
      width: newWidth,
      height: newHeight,
    });
  } else {
    zoom(factor);
  }
}

// Tooltip tracking
function handleMouseMove(e: MouseEvent) {
  tooltipPosition.value = { x: e.clientX, y: e.clientY };
}

function handleHover(code: string) {
  hoveredCountry.value = code;
}

function handleHoverEnd() {
  hoveredCountry.value = null;
}

// Cleanup on unmount
onUnmounted(() => {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
});

// Expose methods to parent
defineExpose({
  zoomToCountry,
  highlightCountry,
  resetZoom,
  hasCountry,
});
</script>

<template>
  <div
    class="relative w-full h-full min-h-[500px] overflow-hidden map-container"
    @mousemove="handleMouseMove"
  >
    <!-- Loading state -->
    <div
      v-if="isLoading"
      class="absolute inset-0 flex items-center justify-center z-50 map-loading"
    >
      <div class="text-center">
        <div
          class="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4 mx-auto"
        />
        <p class="text-slate-500">Harita yükleniyor...</p>
      </div>
    </div>

    <!-- SVG Map Container -->
    <div
      v-else
      ref="containerRef"
      class="w-full h-full select-none"
      :class="
        isFullyZoomedOut
          ? 'cursor-default'
          : 'cursor-grab active:cursor-grabbing'
      "
      @mousedown="startPan"
      @mousemove="doPan"
      @mouseup="endPan"
      @mouseleave="endPan"
      @wheel.prevent="handleWheel"
    >
      <svg
        ref="svgRef"
        :viewBox="`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`"
        class="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <!-- Ocean gradient -->
          <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#e0f2fe" />
            <stop offset="50%" stop-color="#dbeafe" />
            <stop offset="100%" stop-color="#e0e7ff" />
          </linearGradient>
          <!-- Discovered country gradient -->
          <linearGradient id="discoveredGrad" x1="0%" y1="0%" x2="1" y2="1">
            <stop offset="0%" stop-color="#34d399" />
            <stop offset="100%" stop-color="#10b981" />
          </linearGradient>
          <!-- Highlight glow filter -->
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <!-- Ocean background -->
        <rect x="0" y="0" width="2000" height="1000" fill="url(#oceanGrad)" />

        <!-- Subtle grid lines for visual depth -->
        <g class="grid-lines" opacity="0.08">
          <line
            v-for="i in 9"
            :key="'h' + i"
            x1="0"
            :y1="i * 100"
            x2="2000"
            :y2="i * 100"
            stroke="#64748b"
            stroke-width="0.5"
          />
          <line
            v-for="i in 19"
            :key="'v' + i"
            :x1="i * 100"
            y1="0"
            :x2="i * 100"
            y2="1000"
            stroke="#64748b"
            stroke-width="0.5"
          />
        </g>

        <!-- Country paths (precomputed) -->
        <g v-if="processedFeatures.length">
          <path
            v-for="pf in processedFeatures"
            :key="pf.code || pf.name"
            :d="pf.path"
            :class="[
              'country-path',
              isDiscovered(pf.code) ? 'discovered' : 'undiscovered',
              highlightedCountry === pf.code ? 'highlighted' : '',
              isDiscovered(pf.code) ? 'cursor-pointer' : '',
            ]"
            :filter="highlightedCountry === pf.code ? 'url(#glow)' : undefined"
            @click="handleCountryClick(pf)"
            @mouseenter="handleHover(pf.code)"
            @mouseleave="handleHoverEnd"
          />
        </g>

        <!-- Country name labels with collision avoidance -->
        <g v-if="countryLabels.length" class="country-labels-group">
          <text
            v-for="label in countryLabels"
            :key="'label-' + label.code"
            :x="label.x"
            :y="label.y"
            :font-size="label.fontSize"
            class="country-label"
          >
            {{ label.name }}
          </text>
        </g>
      </svg>
    </div>

    <!-- Hover tooltip -->
    <div
      v-if="hoveredCountry && tooltipText"
      class="fixed z-50 pointer-events-none px-3 py-1.5 rounded-lg text-sm font-medium shadow-lg"
      :class="
        isDiscovered(hoveredCountry)
          ? 'bg-emerald-600 text-white'
          : 'bg-slate-700 text-slate-200'
      "
      :style="{
        left: tooltipPosition.x + 16 + 'px',
        top: tooltipPosition.y - 12 + 'px',
      }"
    >
      {{ tooltipText }}
    </div>

    <!-- Zoom Controls -->
    <div
      class="absolute top-4 left-4 z-20 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg overflow-hidden border border-slate-200/50"
    >
      <button
        class="w-10 h-10 flex items-center justify-center hover:bg-emerald-50 transition-colors text-slate-600 hover:text-emerald-600"
        @click="zoom(1.3)"
      >
        <span class="text-xl font-medium">+</span>
      </button>
      <div class="h-px bg-slate-200" />
      <button
        class="w-10 h-10 flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-600"
        :class="isFullyZoomedOut ? 'opacity-40 cursor-not-allowed' : ''"
        @click="zoom(0.7)"
      >
        <span class="text-xl font-medium">−</span>
      </button>
    </div>

    <!-- Reset zoom button -->
    <button
      v-if="!isFullyZoomedOut"
      class="absolute top-4 left-16 z-20 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg px-3 py-2 text-sm text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 transition-colors flex items-center gap-2 border border-slate-200/50"
      @click="resetZoom"
    >
      <UIcon name="i-lucide-maximize-2" class="w-4 h-4" />
      Sıfırla
    </button>

    <!-- Legend -->
    <div
      class="absolute bottom-6 right-6 z-20 bg-white/90 backdrop-blur-sm rounded-xl p-4 border border-slate-200/50 shadow-lg"
    >
      <h4
        class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3"
      >
        Gösterge
      </h4>
      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <div
            class="w-4 h-4 rounded bg-gradient-to-br from-emerald-400 to-emerald-600"
          />
          <span class="text-sm text-slate-600">Keşfedildi</span>
        </div>
        <div class="flex items-center gap-2">
          <div class="w-4 h-4 rounded bg-slate-200 border border-slate-300" />
          <span class="text-sm text-slate-600">Keşfedilmedi</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.map-container {
  background: linear-gradient(135deg, #e0f2fe 0%, #dbeafe 50%, #e0e7ff 100%);
}

.map-loading {
  background: linear-gradient(135deg, #e0f2fe 0%, #dbeafe 50%, #e0e7ff 100%);
}

.country-path {
  stroke-linejoin: round;
  stroke-linecap: round;
  /* Use GPU compositing for smoother pan/zoom */
  will-change: fill, stroke;
}

.country-path.undiscovered {
  fill: #e2e8f0;
  stroke: #94a3b8;
  stroke-width: 0.5;
  fill-opacity: 0.85;
  transition: fill 0.15s ease;
}

.country-path.undiscovered:hover {
  fill: #cbd5e1;
  stroke: #64748b;
}

.country-path.discovered {
  fill: url(#discoveredGrad);
  stroke: #059669;
  stroke-width: 0.8;
  fill-opacity: 0.8;
  transition: fill-opacity 0.2s ease;
}

.country-path.discovered:hover {
  fill-opacity: 0.95;
  stroke-width: 1.2;
  stroke: #047857;
}

.country-path.highlighted {
  fill: #fbbf24 !important;
  stroke: #f59e0b !important;
  stroke-width: 2.5 !important;
  fill-opacity: 1 !important;
}

.country-label {
  font-family: "Inter", system-ui, sans-serif;
  font-weight: 700;
  fill: #065f46;
  text-anchor: middle;
  dominant-baseline: central;
  pointer-events: none;
  paint-order: stroke;
  stroke: rgba(255, 255, 255, 0.9);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  user-select: none;
}

.grid-lines line {
  pointer-events: none;
}
</style>
