"use client";
// Tabla de datos: orden por columna y paginación con TanStack Table; el marcado y el estilo son de Centinela.
import { useMemo, useState, type ReactNode } from "react";
import {
  createPaginatedRowModel, createSortedRowModel, rowPaginationFeature, rowSortingFeature, tableFeatures, useTable,
  type PaginationState, type Row, type RowData, type SortingState,
} from "@tanstack/react-table";
import { Icono } from "./iconos";
import { Ayuda } from "./ayuda";
import { AYUDA_POR_TITULO } from "@/lib/demo/glosario";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

export interface Columna<T> {
  id: string;
  titulo: ReactNode;
  /** Frase de ayuda del encabezado. Si falta, se busca el título en el glosario; `false` la quita. */
  ayuda?: string | false;
  celda: (fila: T) => ReactNode;
  /** Valor por el que se ordena. Sin él, la columna no se ordena. */
  orden?: (fila: T) => string | number;
  num?: boolean;
  ancho?: number | string;
  /** En celular: "titulo" encabeza la ficha, "accion" va al pie sin rótulo, "oculta" no se muestra. */
  movil?: "titulo" | "accion" | "oculta";
}

const comparar = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a ?? "").localeCompare(String(b ?? ""), "es", { numeric: true });

export function TablaDatos<T extends RowData>({ filas, columnas, clave, vacio = "Nada que mostrar.", porPagina = 12, rotulo }: {
  filas: T[]; columnas: Columna<T>[]; clave: (fila: T) => string; vacio?: ReactNode; porPagina?: number; rotulo?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pag, setPag] = useState<PaginationState>({ pageIndex: 0, pageSize: porPagina > 0 ? porPagina : 100_000 });
  // Si un filtro deja menos páginas, se vuelve a la última que existe.
  const ultima = Math.max(0, Math.ceil(filas.length / pag.pageSize) - 1);
  const pagination = pag.pageIndex > ultima ? { ...pag, pageIndex: ultima } : pag;

  const defs = useMemo(() => columnas.map((c) => ({
    id: c.id,
    accessorFn: (fila: T) => (c.orden ? c.orden(fila) : ""),
    enableSorting: !!c.orden,
    sortFn: (a: Row<typeof features, T>, b: Row<typeof features, T>, id: string) => comparar(a.getValue(id), b.getValue(id)),
  })), [columnas]);

  const tabla = useTable({
    features, columns: defs, data: filas,
    state: { sorting, pagination },
    onSortingChange: setSorting, onPaginationChange: setPag,
    autoResetPageIndex: false,
    getRowId: (fila) => clave(fila),
  });

  const col = Object.fromEntries(columnas.map((c) => [c.id, c]));
  const filasVisibles = tabla.getRowModel().rows;
  const desde = filas.length === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const hasta = Math.min(filas.length, (pagination.pageIndex + 1) * pagination.pageSize);

  return (
    <div className="tabla-caja">
      <div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe">
        <table className="tabla tabla-apilable" aria-label={rotulo}>
          <thead>
            <tr>
              {tabla.getHeaderGroups()[0]?.headers.map((h) => {
                const c = col[h.column.id];
                const dir = h.column.getIsSorted();
                return (
                  <th key={h.id} className={c.num ? "num" : undefined} style={c.ancho ? { width: c.ancho } : undefined}
                    aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}>
                    {h.column.getCanSort() ? (
                      <button type="button" className="orden" data-activo={dir ? "" : undefined} onClick={h.column.getToggleSortingHandler()}>
                        {c.titulo}<Icono nombre={dir === "asc" ? "arriba" : dir === "desc" ? "abajo" : "orden"} tam={13} />
                      </button>
                    ) : c.titulo}
                    {c.ayuda !== false && typeof c.titulo === "string" && (c.ayuda || AYUDA_POR_TITULO[c.titulo]) && (
                      <Ayuda de={c.titulo} texto={c.ayuda || undefined} termino={c.ayuda ? undefined : AYUDA_POR_TITULO[c.titulo]} />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filasVisibles.map((fila) => (
              <tr key={fila.id}>
                {columnas.map((c) => (
                  <td key={c.id} className={[c.num ? "num" : "", c.movil ? `celda-${c.movil}` : ""].join(" ").trim() || undefined}
                    data-titulo={typeof c.titulo === "string" && c.titulo ? c.titulo : undefined}>{c.celda(fila.original)}</td>
                ))}
              </tr>
            ))}
            {filas.length === 0 && <tr><td colSpan={columnas.length} className="tabla-vacia">{vacio}</td></tr>}
          </tbody>
        </table>
      </div>
      {filas.length > pagination.pageSize && (
        <div className="tabla-pie">
          <span role="status"><span className="solo-lector">Filas </span><span className="mono">{desde}–{hasta}</span> de <span className="mono">{filas.length}</span></span>
          <div className="tabla-paginas">
            <button type="button" className="btn btn-sec btn-chico" disabled={!tabla.getCanPreviousPage()} onClick={() => tabla.previousPage()}>Anterior</button>
            <span className="sec">Página <span className="mono">{pagination.pageIndex + 1}</span> de <span className="mono">{ultima + 1}</span></span>
            <button type="button" className="btn btn-sec btn-chico" disabled={!tabla.getCanNextPage()} onClick={() => tabla.nextPage()}>Siguiente</button>
          </div>
        </div>
      )}
    </div>
  );
}
