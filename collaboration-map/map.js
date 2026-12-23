async function renderMap() {
  const response = await fetch("institutions.json");
  if (!response.ok) throw new Error("Missing institution data");
  const institutions = new Map();
  for (const { location } of Object.values(await response.json())) {
    institutions.set(location.ror, location);
  }
  if (!institutions.size) throw new Error("No institutions to display");

  const places = [...institutions.values()];
  const map = L.map("map", { scrollWheelZoom: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(map);
  const markers = L.markerClusterGroup({ maxClusterRadius: 36, showCoverageOnHover: false });

  // Keep East Asia and North America together across the date line.
  const span = xs => Math.max(...xs) - Math.min(...xs);
  const east = x => x < 0 ? x + 360 : x;
  const longitudes = places.map(p => p.lng);
  const pacific = span(longitudes.map(east)) < span(longitudes);
  for (const place of places) {
    const point = [place.lat, pacific ? east(place.lng) : place.lng];
    const popup = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = place.institution;
    popup.append(title, document.createElement("br"), place.city);
    markers.addLayer(L.marker(point, { title: place.institution, alt: place.institution }).bindPopup(popup));
  }
  map.fitBounds(markers.getBounds(), { padding: [32, 32], maxZoom: 11 });
  map.addLayer(markers);
}

renderMap().catch(error => {
  document.querySelector("#map").textContent = "Could not load the collaboration map.";
  console.error(error);
});
