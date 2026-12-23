async function renderMap() {
  const response = await fetch("institutions.json");
  if (!response.ok) throw new Error("Missing institution data");
  const people = Object.entries(await response.json());
  const groups = new Map();
  for (const [id, { name, location }] of people) {
    if (!groups.has(location.ror)) groups.set(location.ror, { ...location, authors: [] });
    groups.get(location.ror).authors.push({ id, name });
  }
  const status = document.querySelector("#status");
  status.textContent = people.length + " co-authors · " + groups.size + " institutions";
  if (!groups.size) return;

  const places = [...groups.values()].sort((a, b) => a.institution.localeCompare(b.institution));
  const container = document.querySelector("#map");
  let map, markers;
  if (window.L && L.markerClusterGroup) {
    container.hidden = false;
    map = L.map(container, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
    markers = L.markerClusterGroup({ maxClusterRadius: 36, showCoverageOnHover: false });
  } else {
    status.textContent += " · Interactive map unavailable";
  }

  // Keep East Asia and North America together across the date line.
  const span = xs => Math.max(...xs) - Math.min(...xs);
  const east = x => x < 0 ? x + 360 : x;
  const longitudes = places.map(p => p.lng);
  const pacific = span(longitudes.map(east)) < span(longitudes);
  for (const place of places) {
    const row = document.createElement("li");
    const title = document.createElement(map ? "button" : "strong");
    title.textContent = place.institution;
    const city = document.createElement("span");
    city.className = "place";
    city.textContent = " · " + place.city;
    const names = document.createElement("div");
    place.authors.forEach(({ id, name }, index) => {
      const link = document.createElement("a");
      link.href = "https://scholar.google.com/citations?user=" + encodeURIComponent(id);
      link.textContent = name;
      if (index) names.append(", ");
      names.append(link);
    });
    row.append(title, city, names);
    document.querySelector("#institutions").append(row);
    if (map) {
      const point = [place.lat, pacific ? east(place.lng) : place.lng];
      const popup = document.createElement("div");
      popup.append(place.institution, names.cloneNode(true));
      const marker = L.marker(point, { title: place.institution }).bindPopup(popup);
      markers.addLayer(marker);
      title.onclick = () => {
        container.scrollIntoView({ block: "center" });
        markers.zoomToShowLayer(marker, () => marker.openPopup());
      };
    }
  }
  if (map) {
    map.fitBounds(markers.getBounds(), { padding: [32, 32], maxZoom: 11 });
    map.addLayer(markers);
  }
}

renderMap().catch(error => {
  document.querySelector("#status").textContent = "Could not load the collaboration map.";
  console.error(error);
});
