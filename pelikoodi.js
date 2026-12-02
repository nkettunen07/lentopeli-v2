import { LeafletMap, TileLayer, Marker, Icon, LayerGroup } from "leaflet";
const map = new LeafletMap("map").setView([0, 0], 2);
new TileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

// start menu events
const alotusnäyttö = document.getElementById("alotusnäyttö");
alotusnäyttö.style.display = "";
const asetukset = document.getElementById("Asetukset");
asetukset.style.display = "none";
const vaikeustasomenu = document.getElementById("Vaikeustaso");
vaikeustasomenu.style.display = "none";
const kysymyksetblokki = document.getElementById("kysymykset");
kysymyksetblokki.style.display = "none";
const valitsealoituslentokenttä = document.getElementById(
  "valitsealoituslentokenttä",
);
valitsealoituslentokenttä.style.display = "none";

async function alotuskenttä() {
  try {
    const kentät = document.getElementById("kentät");
    kentät.innerHTML = "Ladataan."; // tyhjennetään kenttälista
    const starter = await fetch("http://localhost:3000/starter").then((r) =>
      r.json(),
    );
    const airports = [];
    for await (let i of starter) {
      const data = await fetch("http://localhost:3000/airport/" + i).then((r) =>
        r.json(),
      );
      airports.push(data);
    }

    kentät.innerHTML = "";
    for (let i of airports) {
      const div = document.createElement("div");
      div.classList.add("clickable");
      div.addEventListener("click", () => aloitapeli(i));
      const h2 = document.createElement("h2");
      h2.textContent = i.name;

      div.appendChild(h2);
      kentät.appendChild(div);
    }
  } catch (e) {
    console.error(e);
    alert(e);
  }
}
let starterairport;
let playermarker;
let gamemarkers = new Map();

//https://stackoverflow.com/questions/14560999/using-the-haversine-formula-in-javascript
const haversineDistance = ([lat1, lon1], [lat2, lon2]) => {
  const toRadian = (angle) => (Math.PI / 180) * angle;
  const distance = (a, b) => (Math.PI / 180) * (a - b);
  const RADIUS_OF_EARTH_IN_KM = 6371;

  const dLat = distance(lat2, lat1);
  const dLon = distance(lon2, lon1);

  lat1 = toRadian(lat1);
  lat2 = toRadian(lat2);

  // Haversine Formula
  const a =
    Math.pow(Math.sin(dLat / 2), 2) +
    Math.pow(Math.sin(dLon / 2), 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.asin(Math.sqrt(a));

  let finalDistance = RADIUS_OF_EARTH_IN_KM * c;
  return finalDistance;
};
async function mene(ident, points) {
  console.log(ident, points);
  if (userpoints < points) {
    alert(`tarvitset ${points - userpoints} pistettä. Aloitamme kysymykset!`);
    kysymyksetblokki.style.display = "";
    while (true) {
      const randomkysymys =
        window.questions[Math.floor(Math.random() * window.questions.length)];
      document.querySelector("#kysymykset h1").textContent =
        randomkysymys.kysymys;
      document.querySelector("#kysymykset #btn1").textContent =
        randomkysymys.vaihtoehdot[0];

      document.querySelector("#kysymykset #btn2").textContent =
        randomkysymys.vaihtoehdot[1];
      document.querySelector("#kysymykset #btn3").textContent =
        randomkysymys.vaihtoehdot[2];
      document.querySelector("#kysymykset #btn4").textContent =
        randomkysymys.vaihtoehdot[3];
      const clickka = (idx) => {
        window.validate(randomkysymys.vaihtoehdot[idx].toLowerCase());
      };
      const kasittelijat = [
        () => clickka(0),
        () => clickka(1),
        () => clickka(2),
        () => clickka(3),
      ];
      kasittelijat.forEach((fn, i) => {
        document
          .querySelector(`#kysymykset #btn${i + 1}`)
          .addEventListener("click", fn);
      });
      const oliko_oikein = await new Promise((res, rej) => {
        window.validate = (answer) => {
          if (answer == randomkysymys.vastaus) {
            res("ok");
          } else {
            res("ei");
          }
        };
      });
      kasittelijat.forEach((fn, i) => {
        document
          .querySelector(`#kysymykset #btn${i + 1}`)
          .removeEventListener("click", fn);
      });
      if (oliko_oikein == "ok") {
        userpoints += 25;
        if (userpoints >= points) {
          const jatka = confirm(
            "haluatko jatkaa kysymyksien kanssa? paina ok, jos et, paina cancel.",
          );
          if (!jatka) {
            userpoints -= points;
            break;
          }
        }
      } else {
        alert("väärin, vastaus oli " + randomkysymys.vastaus);
      }
    }
    moveto(ident);
  } else {
    moveto(ident);
  }
}
async function moveto(ident) {
  kysymyksetblokki.style.display = "none";
  const airport = await fetch("http://localhost:3000/airport/" + ident).then(
    (resp) => resp.json(),
  );
  aloitapeli(airport, true);
}
window.mene = mene;

let userpoints = 0;
var layerGrouppa;
let lentokentät = 0;
async function aloitapeli(airport, moved = false) {
  lentokentät++;
  alotusnäyttö.style.display = "none";
  asetukset.style.display = "none";
  vaikeustasomenu.style.display = "none";
  valitsealoituslentokenttä.style.display = "none";
  console.log(airport);
  if (!moved) starterairport = airport;
  const airports = await fetch("http://localhost:3000/airports").then((resp) =>
    resp.json(),
  );
  if (layerGrouppa) layerGrouppa.clearLayers();
  var greenIcon = new Icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
    iconSize: [25 * 2, 41 * 2],
    iconAnchor: [12 * 2, 41 * 2],
    popupAnchor: [1 * 2, -34 * 2],
    shadowSize: [41 * 2, 41 * 2], // iso marker, pelaaja.
  });
  var redIcon = new Icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
    iconSize: [25 / 2, 41 / 2],
    iconAnchor: [12 / 2, 41 / 2],
    popupAnchor: [1 / 2, -34 / 2],
    shadowSize: [41 / 2, 41 / 2], // pienemmät markerit
  });
  const l = new LayerGroup().addTo(map);
  for (let [
    id,
    ident,
    type,
    name,
    latitude_deg,
    longitude_deg,
    elevation_ft,
    continent,
    iso_country,
  ] of airports) {
    if (ident == airport.ident) continue; // skippaa oma
    if (type == "large_airport") {
      // vaan isot, jos on enemmän, sivu kaatuu
      // tekee markereita
      const marker = new Marker([latitude_deg, longitude_deg], {
        icon: redIcon,
      }).addTo(l);
      const dist = haversineDistance(
        [airport.latitude_deg, airport.longitude_deg],
        [latitude_deg, longitude_deg],
      );
      const points = Math.max(Math.round(dist / 100), 1);
      marker.bindPopup(`
        <h1>${name}</h1>
        <p>${dist.toFixed(0)}km</p>
        <button onClick="window.mene('${ident}', ${points})">Mene tänne. (Maksaa ${points} kun sulla on ${userpoints})</button>
        `);
      gamemarkers.set(ident, marker);
    }
  }

  playermarker = new Marker([airport.latitude_deg, airport.longitude_deg], {
    icon: greenIcon,
  }).addTo(l);
  playermarker
    .bindPopup(
      moved
        ? `Tämä on ${airport.name}. Tervetuloa. Sinulla on ${userpoints} pistettä ja tämä on sinun #${lentokentät} lentokenttä.`
        : "Tämä on sinä.<br>Kaikki punaisella markerilla olevat paikat ovat valittavissa.<br>Kun painat sitä, pääset valitsemaan haluatko lentää sinne.",
    )
    .openPopup();
  layerGrouppa = l;
}
document
  .querySelector("#alotusnäyttö #btn1")
  .addEventListener("mouseup", (e) => {
    //TODO: siirtyä peliin koodi
    alotusnäyttö.style.display = "none";
    asetukset.style.display = "none";
    vaikeustasomenu.style.display = "none";
    valitsealoituslentokenttä.style.display = "";
    alotuskenttä();
  });
document
  .querySelector("#alotusnäyttö #btn2")
  .addEventListener("mouseup", (e) => {
    //siirtyä vaikeustasomenuun
    alotusnäyttö.style.display = "none";
    asetukset.style.display = "none";
    vaikeustasomenu.style.display = "";
  });
document
  .querySelector("#alotusnäyttö #btn3")
  .addEventListener("mouseup", (e) => {
    //siirtyä asetuksiin
    alotusnäyttö.style.display = "none";
    asetukset.style.display = "";
    vaikeustasomenu.style.display = "none";
  });
