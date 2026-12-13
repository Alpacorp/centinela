"use client";
// Inscripción del contratista, aparte y antes de sus facturas: 1 NIT y correo, 2 lo que dicen las fuentes,
// 3 confirmar el vínculo, 4 listo. Sigue los wireframes del equipo (Proveedor · 1 Vinculación): solo dos datos,
// el resto lo traen las fuentes; sin registro no hay acceso, y se dice cómo corregirlo.
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Copiable } from "./copiar";
import { Icono } from "./iconos";
import { Cop, Sem, palabraVisible } from "./ui";
import { nombreProveedor, semilla } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { useVinculo } from "@/lib/demo/vinculo";
import { NOMBRES_ALERTA_PROVEEDOR, type AlertasProveedor } from "@/lib/reglas";

const PASOS = [
  { titulo: "Tu NIT y un correo", que: "Solo dos datos: el resto lo traen las fuentes" },
  { titulo: "Lo que dicen las fuentes", que: "SECOP, RUES y su semáforo" },
  { titulo: "Confirma el vínculo", que: "Tu usuario queda a nombre de la empresa" },
  { titulo: "Listo", que: "Ya puedes ver tus asignaciones y facturar" },
];

const limpio = (nit: string) => nit.replace(/[\s.]/g, "").replace(/-\d$/, "").replace(/\D/g, "").slice(0, 15);
const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim());

type Resultado = { tipo: "suya" } | { tipo: "otra"; nombre: string } | { tipo: "no_existe" };

export function Vinculacion({ proveedor }: { proveedor: string }) {
  const { datos } = useDemo();
  const { vinculo, vincular } = useVinculo();
  const propia = semilla.proveedores.find((p) => p.id === proveedor)!;
  const evaluado = datos.proveedores.find((p) => p.id === proveedor);
  const [nit, setNit] = useState("");
  const [correo, setCorreo] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [declaro, setDeclaro] = useState(false);

  const consultar = (e: FormEvent) => {
    e.preventDefault();
    if (nit.length < 6 || !correoValido(correo)) return;
    setDeclaro(false);
    const otra = datos.padron.find((p) => p.nit === nit && p.id !== proveedor);
    setResultado(nit === propia.nit ? { tipo: "suya" } : otra ? { tipo: "otra", nombre: nombreProveedor(otra.id) } : { tipo: "no_existe" });
  };

  if (vinculo === undefined) return null;
  const paso = vinculo ? 4 : resultado?.tipo === "suya" ? (declaro ? 3 : 2) : resultado ? 2 : 1;
  const alertas = evaluado ? (Object.keys(NOMBRES_ALERTA_PROVEEDOR) as (keyof AlertasProveedor)[]).filter((k) => evaluado.alertas[k]) : [];

  return (
    <div className="pila" style={{ gap: 16 }}>
      <ol className="insc-pasos insc-pasos-4" aria-label="Cómo se inscribe tu empresa">
        {PASOS.map((x, i) => (
          <li key={x.titulo} data-estado={paso > i + 1 || (paso === 4 && i === 3) ? "hecho" : paso === i + 1 ? "actual" : undefined} aria-current={paso === i + 1 ? "step" : undefined}>
            <span className="insc-num mono" aria-hidden="true">{paso > i + 1 || (paso === 4 && i === 3) ? <Icono nombre="listo" tam={14} /> : i + 1}</span>
            <span><strong>{x.titulo}</strong><span className="sec">{x.que}</span></span>
          </li>
        ))}
      </ol>

      {vinculo ? (
        <section className="panel vinc-listo" aria-labelledby="vinc-listo">
          <span className="vinc-icono" aria-hidden="true"><Icono nombre="listo" tam={28} /></span>
          <div className="pila" style={{ gap: 8 }}>
            <h2 id="vinc-listo" style={{ margin: 0 }}>Tu usuario quedó vinculado a {nombreProveedor(proveedor)}</h2>
            <p className="sec" style={{ margin: 0 }}>NIT <Copiable valor={vinculo.nit} de="NIT" /> · los avisos llegan a <strong>{vinculo.correo}</strong>.</p>
            <p style={{ margin: 0 }}>Lo que sigue: mira tus asignaciones, entrega lo pactado y carga la factura con su número y su CUFE. Centinela la revisa antes del pago.</p>
            <div className="fila" style={{ flexWrap: "wrap" }}>
              <Link className="btn btn-grande" href="/contratista">Ir a mis facturas<Icono nombre="flecha" tam={18} /></Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="panel pila" style={{ gap: 14 }} aria-labelledby="vinc-datos">
          <div className="panel-cabeza">
            <h2 id="vinc-datos" style={{ margin: 0 }}>Vincula tu empresa</h2>
            <p className="sec" style={{ margin: 0 }}>Antes de ver tus facturas: escribe el NIT de tu empresa y un correo. Centinela consulta el SECOP y el RUES; no hay formularios que llenar.</p>
          </div>
          <form className="vinc-forma" onSubmit={consultar}>
            <label className="campo">NIT sin dígito de verificación
              <input className="mono" inputMode="numeric" value={nit} onChange={(e) => { setNit(limpio(e.target.value)); setResultado(null); }} placeholder="Ej. 999100006" />
            </label>
            <label className="campo">Correo para los avisos
              <input type="email" autoComplete="email" value={correo} onChange={(e) => { setCorreo(e.target.value); setResultado(null); }} placeholder="compras@empresa.co" />
            </label>
            <button className="btn" type="submit" disabled={nit.length < 6 || !correoValido(correo)}><Icono nombre="buscar" tam={16} />Consultar</button>
          </form>
          <p className="sec" style={{ margin: 0, fontSize: 13 }}>
            En la demo, tu empresa es {nombreProveedor(proveedor)}.{" "}
            <button type="button" className="enlace" onClick={() => { setNit(propia.nit); setCorreo((c) => c || "compras@empresa-demo.co"); setResultado(null); }}>Usar su NIT de ejemplo</button>
            {" "}o prueba otro NIT para ver qué pasa si no aparece.
          </p>

          {resultado?.tipo === "no_existe" && (
            <div className="veredicto veredicto-rojo" role="alert">
              <div className="veredicto-texto">
                <div className="veredicto-cabeza"><span className="sem sem-rojo">No se puede vincular</span></div>
                <strong style={{ fontSize: 17 }}>El NIT <span className="mono">{nit}</span> no aparece como proveedor</strong>
                <span>Sin matrícula vigente en el RUES y registro en el SECOP no hay acceso. Cómo corregirlo: renueva o crea la matrícula en tu cámara de comercio, regístrate como proveedor en el SECOP y vuelve con el mismo NIT.</span>
              </div>
            </div>
          )}
          {resultado?.tipo === "otra" && (
            <div className="veredicto veredicto-ambar" role="alert">
              <div className="veredicto-texto">
                <div className="veredicto-cabeza"><span className="sem sem-ambar">Revisar</span></div>
                <strong style={{ fontSize: 17 }}>Ese NIT es de {resultado.nombre}</strong>
                <span>Tu usuario no representa a esa empresa. Revisa el NIT o pide a esa empresa que se vincule con su propio usuario.</span>
              </div>
            </div>
          )}
          {resultado?.tipo === "suya" && evaluado && (
            <div className="pila" style={{ gap: 12 }} aria-live="polite">
              <div className={`veredicto veredicto-${evaluado.semaforo === "Rojo" ? "rojo" : evaluado.semaforo === "Verde" ? "verde" : "ambar"}`}>
                <div className="veredicto-texto">
                  <div className="veredicto-cabeza"><Sem palabra={evaluado.semaforo} /><span className="sec">Datos de ejemplo de la demo</span></div>
                  <strong style={{ fontSize: 17 }}>{nombreProveedor(proveedor)}</strong>
                  <span>NIT <Copiable valor={propia.nit} de="NIT" /> · actividad CIIU <span className="mono">{propia.ciiu}</span> · matrícula desde <span className="mono">{propia.fechaMatricula}</span></span>
                </div>
                <div className="veredicto-cifra"><Cop v={evaluado.limite} /><span className="sec">límite de contratación</span></div>
              </div>
              <ul className="vinc-fuentes">
                <li><span className="ficha">SECOP</span><span>Registrada como proveedor</span><Sem palabra="Cumple" /></li>
                <li><span className="ficha">RUES</span><span>Matrícula mercantil, último año renovado <span className="mono">{propia.ultimoAnoRenovado}</span></span>{alertas.includes("sinRenovar") ? <Sem palabra="Revisar" /> : <Sem palabra="Cumple" />}</li>
                <li><span className="ficha">Centinela</span><span>{alertas.length === 0 ? "Ninguna regla se disparó" : `Para revisar: ${alertas.map((k) => NOMBRES_ALERTA_PROVEEDOR[k].toLowerCase()).join(" y ")}`}</span><Sem palabra={palabraVisible(evaluado.semaforo)} /></li>
              </ul>
              {alertas.length > 0 && <p className="sec" style={{ margin: 0, fontSize: 13 }}>Las alertas no impiden vincularte: cada asignación que recibas pasa por revisión según tu semáforo.</p>}
              <label className="vinc-declaro">
                <input type="checkbox" checked={declaro} onChange={(e) => setDeclaro(e.target.checked)} />
                <span>Represento a {nombreProveedor(proveedor)} y los avisos pueden llegar a <strong>{correo.trim()}</strong>.</span>
              </label>
              <div className="fila" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <button className="btn" disabled={!declaro} onClick={() => vincular(propia.nit, correo.trim())}>Vincular mi usuario a la empresa</button>
                {!declaro && <span className="sec" style={{ fontSize: 13 }}>Para seguir: marca la casilla.</span>}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Lo que ve el contratista en «Mis facturas» si todavía no se inscribió. */
export function FaltaVincular() {
  return (
    <section className="panel vinc-listo" aria-labelledby="vinc-falta">
      <span className="vinc-icono vinc-icono-falta" aria-hidden="true"><Icono nombre="inscripcion" tam={28} /></span>
      <div className="pila" style={{ gap: 8 }}>
        <h2 id="vinc-falta" style={{ margin: 0 }}>Primero inscribe tu empresa</h2>
        <p style={{ margin: 0 }}>Para ver tus asignaciones y cargar facturas, vincula tu usuario a tu empresa con su NIT y un correo. Toma menos de un minuto.</p>
        <div><Link className="btn btn-grande" href="/inscripcion">Inscribir mi empresa<Icono nombre="flecha" tam={18} /></Link></div>
      </div>
    </section>
  );
}
