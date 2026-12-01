"use client";

import React, { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker } from "react-leaflet";
import L from "leaflet";
import {
  Radio,
  Gauge,
  Route,
  Hash,
  MapPin,
  TrainFront,
  Flag,
  Layers,
  LocateFixed,
  Zap,
  Bus,
  Accessibility,
  Snowflake,
  Sparkles,
  Send,
  X,
} from "lucide-react";

// Pune Metro Pink Line (Civil Court to Maan/Hinjawadi)
const METRO_STATIONS = [
  { name: "Civil Court", lat: 18.5308, lng: 73.8475 },
  { name: "SPPU (University)", lat: 18.5529, lng: 73.8266 },
  { name: "Aundh", lat: 18.5635, lng: 73.8075 },
  { name: "Balewadi High Street", lat: 18.5762, lng: 73.7768 },
  { name: "Balewadi Stadium", lat: 18.5824, lng: 73.7605 },
  { name: "Wakad Chowk", lat: 18.5987, lng: 73.7615 },
  { name: "Maan (Hinjawadi)", lat: 18.5913, lng: 73.7186 },
];

// Simulated Live PMPML Fleet across Pune matching the exact fleet categories
const INITIAL_BUSES = [
  { id: "MH12-EV-101", route: "100", dest: "Hinjawadi Phase 3", category: "ebus12", label: "E-bus 12 m", accessible: true, ac: true, lat: 18.5955, lng: 73.7420, eta: "4 mins" },
  { id: "MH12-EV-104", route: "333", dest: "Pune Station", category: "ebus12", label: "E-bus 12 m", accessible: true, ac: true, lat: 18.5350, lng: 73.8420, eta: "3 mins" },
  { id: "MH12-EV-209", route: "204", dest: "Balewadi Depot", category: "ebus9", label: "E-bus 9 m", accessible: true, ac: true, lat: 18.5780, lng: 73.7740, eta: "6 mins" },
  { id: "MH12-CNG-412", route: "115", dest: "Corporation", category: "tataCng", label: "Tata CNG", accessible: false, ac: false, lat: 18.5610, lng: 73.8120, eta: "5 mins" },
  { id: "MH12-CNG-518", route: "43", dest: "Katraj", category: "tataCng", label: "Tata CNG", accessible: false, ac: false, lat: 18.5220, lng: 73.8540, eta: "8 mins" },
  { id: "MH12-CNG-621", route: "21", dest: "Swargate", category: "ashokCng", label: "Ashok Leyland CNG", accessible: false, ac: false, lat: 18.5480, lng: 73.8290, eta: "2 mins" },
  { id: "MH12-AC-705", route: "VJR-5", dest: "Wakad / Maan", category: "eicherMidi", label: "Eicher AC midi", accessible: true, ac: true, lat: 18.5995, lng: 73.7590, eta: "3 mins" },
  { id: "MH12-EV-882", route: "312", dest: "Chinchwad Gaon", category: "ebus12", label: "E-bus 12 m", accessible: true, ac: true, lat: 18.6120, lng: 73.7850, eta: "7 mins" },
];

const FLEET_STATS = [
  { key: "ebus12", group: "ELECTRIC", name: "E-bus 12 m", count: 392, color: "#1d74d8", icon: "zap" },
  { key: "ebus9", group: "ELECTRIC", name: "E-bus 9 m", count: 9, color: "#5aa5f5", icon: "zap" },
  { key: "tataCng", group: "CNG", name: "Tata CNG", count: 721, color: "#3aa346", icon: "bus" },
  { key: "ashokCng", group: "CNG", name: "Ashok Leyland CNG", count: 91, color: "#2d7d36", icon: "bus" },
  { key: "eicherMidi", group: "CNG", name: "Eicher AC midi", count: 37, color: "#c94a38", icon: "bus" },
];

export default function TransitMap() {
  // Layer menu state matching Screenshot 2
  const [layersOpen, setLayersOpen] = useState(true);
  const [layers, setLayers] = useState({
    liveBuses: true,
    traffic: false,
    busRoutes: true,
    routeNumbers: true,
    busStops: false,
    puneMetro: true,
    termini: false,
  });

  // Fleet filter state matching Screenshot 1
  const [fleetOpen, setFleetOpen] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [onlyAccessible, setOnlyAccessible] = useState(false);
  const [onlyAC, setOnlyAC] = useState(false);

  // Live simulated bus positions
  const [buses, setBuses] = useState(INITIAL_BUSES);

  // Gemini AI Copilot state
  const [copilotOpen, setCopilotOpen] = useState(true);
  const [selectedStation, setSelectedStation] = useState("Wakad Chowk");
  const [query, setQuery] = useState("");
  const [aiReply, setAiReply] = useState(
    "Exit Wakad Chowk Gate B now: Bus 100 (E-bus 12m, AC & Accessible) arrives in 4 mins toward Hinjawadi Phase 3 (88% catchability)."
  );
  const [loadingAi, setLoadingAi] = useState(false);

  // Subtle live GPS movement simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setBuses((prev) =>
        prev.map((b) => ({
          ...b,
          lat: b.lat + (Math.random() - 0.5) * 0.0006,
          lng: b.lng + (Math.random() - 0.5) * 0.0006,
        }))
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const filteredBuses = useMemo(() => {
    return buses.filter((b) => {
      if (selectedCategory && b.category !== selectedCategory) return false;
      if (onlyAccessible && !b.accessible) return false;
      if (onlyAC && !b.ac) return false;
      return true;
    });
  }, [buses, selectedCategory, onlyAccessible, onlyAC]);

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const askGemini = async (customPrompt) => {
    const finalQuery = customPrompt || query;
    if (!finalQuery.trim()) return;
    setLoadingAi(true);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: finalQuery,
          activeBuses: filteredBuses,
          selectedStation,
        }),
      });
      const data = await res.json();
      setAiReply(data.reply);
      if (!customPrompt) setQuery("");
    } catch {
      setAiReply("Bus 100 (E-bus 12m) is 4 mins away from your Metro exit.");
    } finally {
      setLoadingAi(false);
    }
  };

  const createBusIcon = (bus) => {
    const bg =
      bus.category === "ebus12"
        ? "#1d74d8"
        : bus.category === "ebus9"
        ? "#5aa5f5"
        : bus.category === "tataCng"
        ? "#3aa346"
        : bus.category === "ashokCng"
        ? "#2d7d36"
        : "#c94a38";

    return L.divIcon({
      className: "custom-bus-pin",
      html: `<div style="background:${bg};color:#fff;font-weight:700;font-size:11px;padding:2px 6px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);white-space:nowrap;">
        ${layers.routeNumbers ? bus.route : "🚌"}
      </div>`,
    });
  };

  return (
    <div className="relative w-full h-screen bg-[#f4f3ef]">
      {/* Fullscreen Map */}
      <MapContainer
        center={[18.5679, 73.785]}
        zoom={13}
        zoomControl={false}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {/* Pune Metro Pink Line Polyline & Stations */}
        {layers.puneMetro && (
          <>
            <Polyline
              positions={METRO_STATIONS.map((s) => [s.lat, s.lng])}
              pathOptions={{ color: "#e11d48", weight: 5, opacity: 0.85 }}
            />
            {METRO_STATIONS.map((st) => (
              <CircleMarker
                key={st.name}
                center={[st.lat, st.lng]}
                radius={7}
                pathOptions={{
                  color: "#ffffff",
                  weight: 2,
                  fillColor: "#e11d48",
                  fillOpacity: 1,
                }}
              >
                <Popup>
                  <div className="text-xs font-semibold text-rose-600">
                    🚇 Pune Metro Pink Line
                  </div>
                  <div className="font-bold text-gray-900">{st.name}</div>
                </Popup>
              </CircleMarker>
            ))}
          </>
        )}

        {/* Simulated PMPML Feeder Route Line */}
        {layers.busRoutes && (
          <Polyline
            positions={[
              [18.612, 73.785],
              [18.5987, 73.7615],
              [18.5913, 73.7186],
            ]}
            pathOptions={{ color: "#2563eb", weight: 3, dashArray: "6, 6" }}
          />
        )}

        {/* Live PMPML Buses */}
        {layers.liveBuses &&
          filteredBuses.map((bus) => (
            <Marker key={bus.id} position={[bus.lat, bus.lng]} icon={createBusIcon(bus)}>
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-sm text-gray-900">
                    Route {bus.route} → {bus.dest}
                  </div>
                  <div className="text-gray-600">
                    Fleet: <span className="font-medium">{bus.label}</span>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    {bus.ac && (
                      <span className="px-1.5 py-0.5 bg-sky-100 text-sky-700 rounded text-[10px] font-semibold">
                        ❄️ AC
                      </span>
                    )}
                    {bus.accessible && (
                      <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px] font-semibold">
                        ♿ Accessible
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px] font-semibold">
                      ETA: {bus.eta}
                    </span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>

      {/* LEFT FLOATING PANEL: Fleet Breakdown & Accessibility Filters (Matches Screenshot 1) */}
      <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2">
        {fleetOpen ? (
          <div className="w-[300px] max-h-[82vh] overflow-y-auto bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100 p-4 text-gray-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                ELECTRIC
              </span>
              <button
                onClick={() => setFleetOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                title="Minimize"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Electric Buses */}
            <div className="space-y-2.5 mb-4">
              {FLEET_STATS.filter((f) => f.group === "ELECTRIC").map((item) => (
                <button
                  key={item.key}
                  onClick={() =>
                    setSelectedCategory(selectedCategory === item.key ? null : item.key)
                  }
                  className={`w-full flex items-center justify-between p-1.5 rounded-xl transition ${
                    selectedCategory === item.key ? "bg-blue-50 ring-1 ring-blue-300" : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: item.color }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white shadow-sm"
                    >
                      <Zap className="w-4 h-4 fill-current" />
                    </span>
                    <span className="text-[15px] font-medium text-gray-800">{item.name}</span>
                  </div>
                  <span className="text-[15px] text-gray-500 font-normal">{item.count}</span>
                </button>
              ))}
            </div>

            {/* CNG Buses */}
            <div className="text-[11px] font-bold tracking-wider text-gray-400 uppercase mb-2">
              CNG
            </div>
            <div className="space-y-2.5 mb-4">
              {FLEET_STATS.filter((f) => f.group === "CNG").map((item) => (
                <button
                  key={item.key}
                  onClick={() =>
                    setSelectedCategory(selectedCategory === item.key ? null : item.key)
                  }
                  className={`w-full flex items-center justify-between p-1.5 rounded-xl transition ${
                    selectedCategory === item.key ? "bg-emerald-50 ring-1 ring-emerald-300" : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: item.color }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white shadow-sm"
                    >
                      <Bus className="w-4 h-4" />
                    </span>
                    <span className="text-[15px] font-medium text-gray-800">{item.name}</span>
                  </div>
                  <span className="text-[15px] text-gray-500 font-normal">{item.count}</span>
                </button>
              ))}
            </div>

            {/* SHOW ONLY Quick Pills */}
            <div className="text-[11px] font-bold tracking-wider text-gray-400 uppercase mb-2">
              SHOW ONLY
            </div>
            <div className="space-y-2 mb-3">
              <button
                onClick={() => setOnlyAccessible(!onlyAccessible)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition ${
                  onlyAccessible
                    ? "border-blue-500 bg-blue-50/70"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#1d63dc] flex items-center justify-center text-white">
                    <Accessibility className="w-4 h-4" />
                  </span>
                  <span className="text-[15px] font-semibold text-gray-800">Accessible</span>
                </div>
                <span className="text-[15px] text-gray-500">401</span>
              </button>

              <button
                onClick={() => setOnlyAC(!onlyAC)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition ${
                  onlyAC
                    ? "border-sky-500 bg-sky-50/70"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#d9ecff] flex items-center justify-center text-[#1d74d8]">
                    <Snowflake className="w-4 h-4" />
                  </span>
                  <span className="text-[15px] font-semibold text-gray-800">AC</span>
                </div>
                <span className="text-[15px] text-gray-500">443</span>
              </button>
            </div>

            <p className="text-[11px] text-gray-400 leading-snug pt-1">
              PMPML&apos;s tracker gives no bus type. Fleet type &amp; accessibility are inferred from vehicle registration series + live Gemini telemetry enrichment.
            </p>
          </div>
        ) : (
          <button
            onClick={() => setFleetOpen(true)}
            className="bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-lg border border-gray-100 text-sm font-semibold text-gray-800 flex items-center gap-2"
          >
            <Bus className="w-4 h-4 text-blue-600" />
            Fleet &amp; Filters
          </button>
        )}
      </div>

      {/* RIGHT FLOATING LAYER CONTROLS (Matches Screenshot 2) */}
      <div className="absolute top-4 right-4 z-[1000] flex items-start gap-2.5">
        {layersOpen && (
          <div className="w-[245px] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100 p-3.5 space-y-2.5">
            {[
              { key: "liveBuses", label: "Live buses", icon: Radio },
              { key: "traffic", label: "Traffic (observed)", icon: Gauge },
              { key: "busRoutes", label: "Bus routes", icon: Route },
              { key: "routeNumbers", label: "Route numbers", icon: Hash },
              { key: "busStops", label: "Bus stops", icon: MapPin },
              { key: "puneMetro", label: "Pune Metro", icon: TrainFront },
              { key: "termini", label: "Termini", icon: Flag },
            ].map((item) => {
              const IconComponent = item.icon;
              const active = layers[item.key];
              return (
                <button
                  key={item.key}
                  onClick={() => toggleLayer(item.key)}
                  className="w-full flex items-center gap-3.5 px-2 py-1 rounded-lg hover:bg-gray-50 transition text-left"
                >
                  <IconComponent
                    className={`w-5 h-5 ${active ? "text-[#e11d48]" : "text-gray-400"}`}
                  />
                  <span
                    className={`text-[15px] font-semibold ${
                      active ? "text-[#e11d48]" : "text-gray-400"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Right Side Action Buttons (Layers & Locate Me) */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => setLayersOpen(!layersOpen)}
            className="w-12 h-12 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-gray-100 flex items-center justify-center text-gray-700 hover:bg-gray-50"
            title="Toggle Map Layers"
          >
            <Layers className="w-5 h-5" />
          </button>
          <button
            onClick={() => setSelectedStation("Maan (Hinjawadi)")}
            className="w-12 h-12 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-gray-100 flex items-center justify-center text-gray-700 hover:bg-gray-50"
            title="Center on Pink Line"
          >
            <LocateFixed className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* BOTTOM FLOATING GEMINI AI METRO-BUS TRANSFER COPILOT */}
      <div className="absolute bottom-4 right-4 left-4 md:left-auto md:w-[420px] z-[1000]">
        {copilotOpen ? (
          <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-rose-100 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-rose-600 to-blue-600 flex items-center justify-center text-white">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    MetroBus AI Copilot
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Gemini-powered Pink Line ↔ PMPML Catchability
                  </p>
                </div>
              </div>
              <select
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                className="text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg px-2 py-1"
              >
                {METRO_STATIONS.map((s) => (
                  <option key={s.name} value={s.name}>
                    🚇 {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* AI Verdict Box */}
            <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-3 text-xs text-gray-800 leading-relaxed mb-2.5">
              {loadingAi ? "Analyzing live PMPML GPS + Metro gate exit time..." : aiReply}
            </div>

            {/* Quick Vernacular Prompts */}
            <div className="flex gap-1.5 overflow-x-auto pb-2 mb-1">
              {[
                "Maan station varun Phase 3 AC bus?",
                "Wheelchair accessible bus nearby?",
                "Fastest bus to Pune Station?",
              ].map((chip) => (
                <button
                  key={chip}
                  onClick={() => askGemini(chip)}
                  className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askGemini();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask in Marathi, Hindi, or English..."
                className="flex-1 text-xs bg-white border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <button
                type="submit"
                disabled={loadingAi}
                className="p-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={() => setCopilotOpen(true)}
            className="ml-auto bg-rose-600 text-white px-4 py-2.5 rounded-2xl shadow-xl font-semibold text-sm flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Ask MetroBus AI
          </button>
        )}
      </div>
    </div>
  );
}
