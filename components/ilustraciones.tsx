// Ilustraciones de la guía en pantalla completa: un esquema plano de cada tipo de vista, con los colores de la
// plataforma (docs/06-diseno.md, «Guía de cada vista»). Sin degradados ni sombras; el semáforo siempre en sus tres
// colores, y el texto de la guía al lado dice lo que el dibujo muestra, así que nada depende solo del color.
import type { TipoIlustracion } from "@/lib/demo/guias";

const C = {
  marino: "#0A2240", fondo: "#F3F5F8", blanco: "#FFFFFF", linea: "#DDE2EA", texto: "#C5CCD8", texto2: "#9AA3B2",
  acento: "#0B55B8", tinteAzul: "#E3EBF8", senal: "#FFD100", tinteAmarillo: "#FFF3C2",
  rojo: "#C8102E", rojoT: "#FFE1E4", ambar: "#EBC65A", ambarT: "#FFE7A3", verde: "#086B35", verdeT: "#D5F2DF", turquesa: "#0E8C8C",
};

const Barra = ({ x, y, w, h = 8, c = C.texto }: { x: number; y: number; w: number; h?: number; c?: string }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={c} />;
const Pildora = ({ x, y, tono }: { x: number; y: number; tono: "rojo" | "ambar" | "verde" }) => (
  <rect x={x} y={y} width={46} height={14} rx={7} fill={tono === "rojo" ? C.rojo : tono === "ambar" ? C.ambar : C.verde} />
);
const Tarjeta = ({ x, y, w, h, fill = C.blanco }: { x: number; y: number; w: number; h: number; fill?: string }) => <rect x={x} y={y} width={w} height={h} rx={10} fill={fill} stroke={C.linea} />;

/** La ventana de la plataforma: menú lateral marino con la franja tricolor y el área de trabajo gris. */
function Ventana({ children, sinMenu }: { children: React.ReactNode; sinMenu?: boolean }) {
  return (
    <>
      <rect x={0} y={0} width={480} height={320} rx={16} fill={C.fondo} />
      {!sinMenu && (
        <>
          <path d="M16 0h76v320H16a16 16 0 0 1-16-16V16A16 16 0 0 1 16 0z" fill={C.marino} />
          <rect x={6} y={0} width={28} height={4} fill={C.senal} /><rect x={34} y={0} width={14} height={4} fill="#0B55B8" /><rect x={48} y={0} width={14} height={4} fill={C.rojo} />
          <circle cx={22} cy={24} r={8} fill={C.senal} /><Barra x={34} y={20} w={44} c="#3A4D6B" />
          {[60, 80, 100, 128, 148, 168, 188].map((y, i) => <Barra key={y} x={14} y={y} w={i === 2 ? 64 : 52} h={10} c={i === 2 ? C.acento : "#2C4263"} />)}
        </>
      )}
      {children}
    </>
  );
}

const Kpis = ({ x, y, w }: { x: number; y: number; w: number }) => {
  const cw = (w - 24) / 4;
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Tarjeta x={x + i * (cw + 8)} y={y} w={cw} h={52} fill={i === 3 ? C.tinteAmarillo : C.blanco} />
          <Barra x={x + i * (cw + 8) + 10} y={y + 12} w={cw * 0.5} h={6} />
          <Barra x={x + i * (cw + 8) + 10} y={y + 26} w={cw * 0.75} h={12} c={C.marino} />
        </g>
      ))}
    </>
  );
};

function Contenido({ tipo }: { tipo: TipoIlustracion }) {
  switch (tipo) {
    case "portada":
      return (
        <Ventana sinMenu>
          <rect x={0} y={0} width={480} height={150} rx={16} fill={C.marino} /><rect x={0} y={134} width={480} height={16} fill={C.marino} />
          <Barra x={28} y={30} w={90} c="#3A4D6B" /><Barra x={28} y={62} w={220} h={18} c={C.blanco} /><Barra x={28} y={88} w={170} h={18} c={C.blanco} />
          <rect x={28} y={116} width={120} height={22} rx={11} fill={C.blanco} />
          <Tarjeta x={28} y={168} w={130} h={132} fill={C.tinteAmarillo} />
          <rect x={50} y={180} width={40} height={112} rx={20} fill={C.marino} />
          <circle cx={70} cy={202} r={13} fill={C.rojo} /><circle cx={70} cy={236} r={13} fill={C.ambar} /><circle cx={70} cy={270} r={13} fill={C.verde} />
          <Barra x={100} y={198} w={46} h={7} /><Barra x={100} y={232} w={46} h={7} /><Barra x={100} y={266} w={46} h={7} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <Tarjeta x={170 + (i % 2) * 148} y={168 + Math.floor(i / 2) * 46} w={140} h={38} />
              <circle cx={186 + (i % 2) * 148} cy={187 + Math.floor(i / 2) * 46} r={8} fill={C.marino} />
              <Barra x={200 + (i % 2) * 148} y={183 + Math.floor(i / 2) * 46} w={90} h={7} />
            </g>
          ))}
        </Ventana>
      );
    case "simulacion":
      return (
        <Ventana>
          <Tarjeta x={108} y={20} w={356} h={46} fill={C.verdeT} />
          <Barra x={122} y={32} w={140} /><Barra x={122} y={48} w={326} h={8} c={C.blanco} /><Barra x={122} y={48} w={326} h={8} c={C.verde} />
          <Kpis x={108} y={78} w={356} />
          <Tarjeta x={108} y={142} w={356} h={160} />
          <polyline points="126,280 170,250 214,238 258,212 302,196 346,180 390,170 446,160" fill="none" stroke={C.marino} strokeWidth={3} />
          <polyline points="126,286 170,268 214,258 258,240 302,230 346,214 390,206 446,196" fill="none" stroke={C.acento} strokeWidth={3} />
          <polyline points="126,290 170,284 214,278 258,268 302,262 346,252 390,246 446,240" fill="none" stroke={C.rojo} strokeWidth={3} />
          <Barra x={126} y={156} w={120} />
        </Ventana>
      );
    case "mapa":
      return (
        <Ventana>
          <Tarjeta x={108} y={20} w={356} h={170} fill="#E6ECE3" />
          <path d="M120 120 C170 80 210 150 260 110 S360 60 452 100" fill="none" stroke={C.blanco} strokeWidth={6} />
          <path d="M180 30 C200 90 230 120 220 188" fill="none" stroke="#C9D8E8" strokeWidth={8} />
          {[[170, 90, C.rojo], [250, 130, C.ambar], [330, 80, C.verde], [400, 140, C.rojo], [300, 160, C.verde]].map(([x, y, c], i) => (
            <g key={i}><circle cx={x as number} cy={y as number} r={12} fill={c as string} stroke={C.blanco} strokeWidth={3} /></g>
          ))}
          <Tarjeta x={108} y={200} w={356} h={102} />
          <rect x={109} y={201} width={354} height={20} rx={9} fill="#F7F8FA" />
          {[0, 1, 2].map((i) => (
            <g key={i}><Barra x={122} y={232 + i * 24} w={110} /><Pildora x={300} y={229 + i * 24} tono={(["rojo", "ambar", "verde"] as const)[i]} /><Barra x={380} y={232 + i * 24} w={70} c={C.texto2} /></g>
          ))}
        </Ventana>
      );
    case "bandeja":
      return (
        <Ventana>
          <Barra x={108} y={24} w={200} h={16} c={C.marino} /><Barra x={108} y={48} w={140} />
          <Kpis x={108} y={66} w={356} />
          <Tarjeta x={108} y={130} w={356} h={172} />
          {(["rojo", "rojo", "ambar", "ambar", "verde"] as const).map((t, i) => (
            <g key={i}>
              <rect x={109} y={140 + i * 32} width={354} height={28} fill={t === "rojo" ? "#FFF4F5" : t === "ambar" ? "#FFF8E5" : C.blanco} />
              <Pildora x={120} y={147 + i * 32} tono={t} /><Barra x={178} y={150 + i * 32} w={150} /><Barra x={340} y={150 + i * 32} w={50} c={C.texto2} />
              <rect x={402} y={146 + i * 32} width={50} height={16} rx={8} fill={C.acento} />
            </g>
          ))}
        </Ventana>
      );
    case "tablero":
      return (
        <Ventana>
          <Barra x={108} y={24} w={180} h={16} c={C.marino} />
          <Kpis x={108} y={52} w={356} />
          <Tarjeta x={108} y={116} w={220} h={186} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <Barra x={122} y={138 + i * 32} w={50} c={C.texto2} />
              <rect x={180} y={134 + i * 32} width={134} height={14} rx={7} fill={C.fondo} />
              <rect x={180} y={134 + i * 32} width={[110, 70, 128, 50, 90][i]} height={14} rx={7} fill={[C.ambar, C.verde, C.rojo, C.verde, C.verde][i]} />
              <rect x={180} y={134 + i * 32} width={[60, 40, 70, 30, 50][i]} height={14} rx={7} fill={C.turquesa} />
              <rect x={180} y={134 + i * 32} width={[30, 20, 40, 14, 26][i]} height={14} rx={7} fill={C.acento} />
            </g>
          ))}
          <Tarjeta x={338} y={116} w={126} h={186} />
          <circle cx={401} cy={190} r={44} fill="none" stroke={C.tinteAzul} strokeWidth={18} />
          <circle cx={401} cy={190} r={44} fill="none" stroke={C.acento} strokeWidth={18} strokeDasharray="190 400" transform="rotate(-90 401 190)" />
          <Barra x={360} y={256} w={82} /><Barra x={360} y={274} w={60} c={C.texto2} />
        </Ventana>
      );
    case "reparto":
      return (
        <Ventana>
          <Barra x={108} y={24} w={200} h={16} c={C.marino} />
          <Tarjeta x={108} y={52} w={356} h={250} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <Barra x={126} y={78 + i * 52} w={80} />
              <rect x={126} y={94 + i * 52} width={320} height={10} rx={5} fill={C.tinteAzul} />
              <rect x={126} y={94 + i * 52} width={[200, 120, 260, 90][i]} height={10} rx={5} fill={C.acento} />
              <circle cx={126 + [200, 120, 260, 90][i]} cy={99 + i * 52} r={10} fill={C.blanco} stroke={C.acento} strokeWidth={3} />
            </g>
          ))}
          <rect x={344} y={272} width={102} height={20} rx={10} fill={C.acento} />
        </Ventana>
      );
    case "tabla":
      return (
        <Ventana>
          <Barra x={108} y={24} w={160} h={16} c={C.marino} />
          <rect x={108} y={52} width={200} height={22} rx={11} fill={C.blanco} stroke={C.linea} />
          {[0, 1, 2].map((i) => <rect key={i} x={318 + i * 50} y={52} width={44} height={22} rx={11} fill={i === 0 ? C.acento : C.blanco} stroke={C.linea} />)}
          <Tarjeta x={108} y={86} w={356} h={216} />
          <rect x={109} y={87} width={354} height={26} rx={9} fill="#F7F8FA" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={122} y={124 + i * 29} width={40} height={14} rx={7} fill={C.tinteAzul} />
              <Barra x={172} y={127 + i * 29} w={110} /><Pildora x={300} y={124 + i * 29} tono={(["rojo", "verde", "ambar", "verde", "verde", "rojo"] as const)[i]} />
              <Barra x={370} y={127 + i * 29} w={80} c={C.marino} />
            </g>
          ))}
        </Ventana>
      );
    case "detalle":
      return (
        <Ventana>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              {i < 4 && <rect x={128 + i * 78} y={33} width={78} height={3} fill={i < 2 ? C.verde : C.linea} />}
              <circle cx={128 + i * 78} cy={34} r={11} fill={i < 2 ? C.verde : i === 2 ? C.acento : C.blanco} stroke={i > 2 ? C.linea : "none"} strokeWidth={2} />
            </g>
          ))}
          <Tarjeta x={108} y={58} w={356} h={66} fill={C.tinteAzul} />
          <Barra x={122} y={70} w={100} c={C.marino} />
          <rect x={122} y={86} width={328} height={28} rx={8} fill={C.rojoT} /><Barra x={132} y={96} w={180} />
          <Tarjeta x={108} y={134} w={210} h={168} />
          <Barra x={122} y={150} w={160} h={12} c={C.marino} />
          {[0, 1, 2, 3].map((i) => <g key={i}><Barra x={122} y={178 + i * 26} w={60} c={C.texto2} /><Barra x={200} y={178 + i * 26} w={100} /></g>)}
          <Tarjeta x={328} y={134} w={136} h={168} />
          {(["verde", "verde", "rojo", "ambar", "verde"] as const).map((t, i) => (
            <g key={i}><circle cx={344} cy={156 + i * 28} r={7} fill={C.tinteAzul} /><Barra x={358} y={152 + i * 28} w={48} /><Pildora x={410} y={149 + i * 28} tono={t} /></g>
          ))}
        </Ventana>
      );
    case "roles":
      return (
        <Ventana>
          <Barra x={108} y={24} w={180} h={16} c={C.marino} /><Barra x={108} y={48} w={240} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <Tarjeta x={108 + (i % 3) * 120} y={72 + Math.floor(i / 3) * 116} w={110} h={106} />
              <circle cx={132 + (i % 3) * 120} cy={98 + Math.floor(i / 3) * 116} r={13} fill={C.tinteAzul} />
              <Barra x={122 + (i % 3) * 120} y={122 + Math.floor(i / 3) * 116} w={70} c={C.marino} />
              <Barra x={122 + (i % 3) * 120} y={138 + Math.floor(i / 3) * 116} w={84} h={6} />
              <rect x={122 + (i % 3) * 120} y={152 + Math.floor(i / 3) * 116} width={60} height={16} rx={8} fill={C.acento} />
            </g>
          ))}
        </Ventana>
      );
    case "celular":
      return (
        <Ventana>
          <rect x={196} y={14} width={180} height={292} rx={26} fill={C.marino} />
          <rect x={206} y={30} width={160} height={262} rx={16} fill="#EDE6DC" />
          <rect x={216} y={44} width={110} height={36} rx={10} fill={C.blanco} />
          <rect x={246} y={92} width={110} height={52} rx={10} fill="#D9F2D0" />
          <rect x={216} y={156} width={120} height={70} rx={10} fill={C.blanco} />
          <Barra x={226} y={170} w={90} /><Pildora x={226} y={190} tono="ambar" />
          <rect x={216} y={256} width={140} height={24} rx={12} fill={C.blanco} />
          <circle cx={132} cy={90} r={22} fill={C.tinteAzul} /><Barra x={110} y={124} w={50} c={C.marino} />
          <Tarjeta x={396} y={70} w={70} h={120} />
          {[0, 1, 2].map((i) => <circle key={i} cx={431} cy={96 + i * 34} r={9} fill={[C.verde, C.ambar, C.verde][i]} />)}
        </Ventana>
      );
  }
}

/** Ilustración de un tipo de vista. Es decorativa: la guía dice en texto lo que muestra. */
export function IlustracionVista({ tipo, className }: { tipo: TipoIlustracion; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 480 320" role="presentation" aria-hidden="true" focusable="false">
      <Contenido tipo={tipo} />
    </svg>
  );
}
