"use client";
// Mapa dinámico de la emergencia: un marcador por municipio de la muestra del Reporte 054 y el epicentro simulado.
// Leaflet se carga en el navegador (no en el prerender). Si las teselas no llegan, los marcadores quedan sobre gris.
import { useEffect, useRef, useState } from "react";
import type { Map as MapaLeaflet, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { EPICENTRO, SIGNO_MUNICIPIO, TONO_MUNICIPIO, type ResumenMunicipio } from "@/lib/demo/geo";

export type FiltroMapa = "todos" | "reporte" | "retenidas" | "fuera";

export const pasaFiltro = (m: ResumenMunicipio, filtro: FiltroMapa) =>
  filtro === "todos" || (filtro === "reporte" && m.enReporte054) || (filtro === "retenidas" && m.retenidas > 0) || (filtro === "fuera" && !m.enReporte054);

const pesos = (v: number) => `COP ${v.toLocaleString("es-CO")}`;
/** Tres tamaños según lo comprometido: hasta 50 millones, hasta 150 millones y más. */
export const tamanoMarca = (comprometido: number): "p" | "m" | "g" => (comprometido > 150_000_000 ? "g" : comprometido > 50_000_000 ? "m" : "p");
const LADO = { p: 28, m: 36, g: 44 } as const;

/** El contenido del globo se arma con nodos y textContent: ningún dato entra como HTML. */
function globo(m: ResumenMunicipio): HTMLElement {
  const caja = document.createElement("div");
  caja.className = "mapa-globo";
  const titulo = document.createElement("strong");
  titulo.textContent = m.nombre;
  const sub = document.createElement("span");
  sub.className = "mapa-globo-sub";
  sub.textContent = `${m.departamento} · DIVIPOLA ${m.divipola}`;
  const estado = document.createElement("span");
  estado.className = `sem sem-${TONO_MUNICIPIO[m.estado]}`;
  estado.textContent = m.estado;
  const lista = document.createElement("dl");
  const filas: [string, string][] = [
    ["En el Reporte 054", m.enReporte054 ? "Sí" : "No"],
    ["Comprometido", pesos(m.comprometido)],
    ["Facturas", `${m.facturas} · ${pesos(m.facturado)}`],
    ["Retenido", m.retenidas ? `${pesos(m.retenido)} en ${m.retenidas}` : pesos(0)],
    ["Entregas confirmadas", `${m.entregasConfirmadas} de ${m.facturas}`],
  ];
  if (m.bloqueadas) filas.push(["Asignaciones bloqueadas", String(m.bloqueadas)]);
  for (const [k, v] of filas) {
    const fila = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v;
    fila.append(dt, dd);
    lista.append(fila);
  }
  caja.append(titulo, sub, estado, lista);
  return caja;
}

export function MapaEmergencia({ filas, filtro, seleccionado }: {
  filas: ResumenMunicipio[];
  filtro: FiltroMapa;
  /** Municipio al que hay que volar y abrirle el globo; `vez` cambia para repetir la misma selección. */
  seleccionado: { divipola: string; vez: number } | null;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLeaflet | null>(null);
  const marcas = useRef(new Map<string, Marker>());
  const [listo, setListo] = useState(false);
  const [sinTeselas, setSinTeselas] = useState(false);
  const fuera = filas.filter((m) => !m.enReporte054);

  // Sin animación: volver desde Leticia es un salto largo y un globo abierto a medio vuelo queda mal encuadrado.
  const zona = () => {
    const afectados = filas.filter((m) => m.enReporte054).map((m) => [m.lat, m.lon] as [number, number]);
    mapa.current?.closePopup();
    mapa.current?.fitBounds([...afectados, [EPICENTRO.lat, EPICENTRO.lon]], { padding: [22, 22], animate: false });
  };
  const volarA = (m: ResumenMunicipio) => {
    // Sin animación: así el globo se abre con el mapa quieto y Leaflet lo acomoda entero dentro del recuadro.
    mapa.current?.setView([m.lat, m.lon], m.enReporte054 ? 9 : 6, { animate: false });
    marcas.current.get(m.divipola)?.openPopup();
  };

  // El encuadre que toca según el filtro, para repetirlo cuando el recuadro cambia de tamaño.
  const reencuadrar = useRef(() => {});
  useEffect(() => {
    reencuadrar.current = () => {
      const lejos = filtro === "fuera" ? filas.find((m) => !m.enReporte054) : undefined;
      if (lejos) mapa.current?.setView([lejos.lat, lejos.lon], 6, { animate: false });
      else zona();
    };
  });

  // Crea el mapa una vez. Los marcadores van en un efecto aparte para que sigan a los datos de la demo.
  useEffect(() => {
    let cancelado = false;
    let creado: MapaLeaflet | null = null;
    let observador: ResizeObserver | null = null;
    const puestas = marcas.current;
    void import("leaflet").then((L) => {
      if (cancelado || !caja.current) return;
      creado = L.map(caja.current, { zoomControl: true, scrollWheelZoom: false, attributionControl: true, minZoom: 4, maxZoom: 13 });
      creado.attributionControl.setPrefix(false);
      const teselas = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      });
      teselas.on("tileerror", () => setSinTeselas(true));
      teselas.addTo(creado);
      const epicentro = L.marker([EPICENTRO.lat, EPICENTRO.lon], {
        keyboard: true, title: `${EPICENTRO.rotulo} · ${EPICENTRO.fecha}`, alt: `${EPICENTRO.rotulo} · ${EPICENTRO.fecha}`, zIndexOffset: -100,
        icon: L.divIcon({ className: "mapa-icono", html: '<span class="mapa-epicentro" aria-hidden="true"><span class="mapa-pulso"></span><span class="mapa-pulso mapa-pulso-2"></span><span class="mapa-foco"></span></span>', iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -12] }),
      });
      const nota = document.createElement("div");
      nota.className = "mapa-globo";
      const t = document.createElement("strong");
      t.textContent = EPICENTRO.rotulo;
      const s = document.createElement("span");
      s.className = "mapa-globo-sub";
      s.textContent = `${EPICENTRO.fecha}. Es ilustrativo: la demo no usa el registro de un sismo real.`;
      nota.append(t, s);
      epicentro.bindPopup(nota).addTo(creado);
      mapa.current = creado;
      // El recuadro cambia de tamaño cuando llegan los estilos, al girar el celular o al plegar el menú:
      // Leaflet tiene que volver a medirlo, o encuadra y acomoda los globos con medidas viejas.
      const mapaCreado = creado;
      observador = new ResizeObserver(() => {
        mapaCreado.invalidateSize({ animate: false });
        if (!caja.current?.querySelector(".leaflet-popup")) reencuadrar.current();
      });
      observador.observe(caja.current);
      setListo(true);
    });
    return () => {
      cancelado = true;
      observador?.disconnect();
      creado?.remove();
      mapa.current = null;
      puestas.clear();
      setListo(false);
    };
  }, []);

  // Marcadores: se rehacen cuando cambian los datos o el filtro.
  useEffect(() => {
    if (!listo || !mapa.current) return;
    let cancelado = false;
    const puestos: Marker[] = [];
    void import("leaflet").then((L) => {
      if (cancelado || !mapa.current) return;
      marcas.current.clear();
      for (const m of filas) {
        if (!pasaFiltro(m, filtro)) continue;
        const t = tamanoMarca(m.comprometido), lado = LADO[t];
        const signo = document.createElement("span");
        signo.className = `mapa-marca mapa-marca-${TONO_MUNICIPIO[m.estado]}${m.enReporte054 ? "" : " mapa-marca-fuera"}`;
        signo.textContent = SIGNO_MUNICIPIO[m.estado];
        signo.setAttribute("aria-hidden", "true");
        const marca = L.marker([m.lat, m.lon], {
          keyboard: true, title: `${m.nombre}: ${m.estado}`, alt: `${m.nombre}: ${m.estado}`,
          icon: L.divIcon({ className: "mapa-icono", html: signo, iconSize: [lado, lado], iconAnchor: [lado / 2, lado / 2], popupAnchor: [0, -lado / 2] }),
        });
        marca.bindPopup(globo(m), { maxWidth: 280, minWidth: 220 }).addTo(mapa.current);
        marcas.current.set(m.divipola, marca);
        puestos.push(marca);
      }
    });
    return () => {
      cancelado = true;
      puestos.forEach((p) => p.remove());
    };
  }, [listo, filas, filtro]);

  // Encuadre: la zona afectada al abrir; Leticia cuando el filtro es «Fuera del reporte».
  useEffect(() => {
    if (!listo) return;
    // Solo al quedar listo o al cambiar el filtro: los datos no mueven el encuadre.
    reencuadrar.current();
  }, [listo, filtro]);

  // Selección desde la tabla.
  useEffect(() => {
    if (!listo || !seleccionado) return;
    const m = filas.find((x) => x.divipola === seleccionado.divipola);
    // Espera a que el efecto de marcadores termine de ponerlos.
    const t = setTimeout(() => { if (m) volarA(m); }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, seleccionado]);

  return (
    <div className="mapa-caja">
      <div className="mapa-lienzo" id="mapa-emergencia" ref={caja} role="region" tabIndex={-1}
        aria-label="Mapa de la emergencia: municipios de la muestra del Reporte 054 y epicentro simulado. La tabla de abajo trae los mismos datos." />
      {!listo && <p className="mapa-cargando sec" role="status">Cargando el mapa…</p>}
      <div className="mapa-controles">
        {fuera.length > 0 && filtro !== "reporte" && filtro !== "retenidas" && (
          <button type="button" className="btn btn-sec" disabled={!listo} onClick={() => volarA(fuera[0])}>Ver {fuera[0].nombre} (fuera del reporte)</button>
        )}
        <button type="button" className="btn btn-sec" disabled={!listo} onClick={() => zona()}>Volver a la zona afectada</button>
        <span className="sec mapa-ayuda">Acerca con los botones + y −, arrastra para moverte y pulsa un marcador para ver su detalle.</span>
      </div>
      {sinTeselas && <p className="sec mapa-aviso" role="status">No se pudo cargar el mapa base. Los marcadores siguen en su lugar y la tabla trae los mismos datos.</p>}
    </div>
  );
}
