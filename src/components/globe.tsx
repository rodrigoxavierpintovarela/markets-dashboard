import { useEffect, useMemo, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import Globe, { type GlobeMethods } from "react-globe.gl"
import { MeshBasicMaterial } from "three"
import { feature } from "topojson-client"
import type { Feature, FeatureCollection, Geometry } from "geojson"
import type { GeometryCollection } from "topojson-specification"
import atlas from "world-atlas/countries-110m.json"
import { Button } from "@/components/ui/button"
import { percent } from "@/lib/format"
import { heat } from "@/lib/heat"
import { useMedia } from "@/lib/hooks"
import { useTheme } from "@/lib/theme"
import type { Period } from "@/lib/types"
import { COUNTRIES, type Country } from "@/lib/universe"

type Land = Feature<Geometry, { name: string }>
const LAND = (feature(atlas, atlas.objects.countries as GeometryCollection<{ name: string }>) as FeatureCollection<Geometry, { name: string }>).features as Land[]
const TRACKED = new Map(COUNTRIES.map((c) => [c.iso, c]))
/** A shape with under five points cannot be cut into dots, so those specks of land are left out. */
const solid = (f: Land): Land =>
  f.geometry.type === "MultiPolygon" ? { ...f, geometry: { ...f.geometry, coordinates: f.geometry.coordinates.filter((p) => p[0].length > 4) } } : f
const OTHERS = LAND.filter((f) => !TRACKED.has(String(f.id)) && f.properties.name !== "Antarctica").map(solid)
const SHOWN = LAND.filter((f) => TRACKED.has(String(f.id)))
const countryOf = (o: object) => TRACKED.get(String((o as Land).id))

type Props = { changes: Map<string, number | null>; period: Period; selected: string | null; onSelect: (id: string) => void }

/** The world as a heat map: each tracked country takes the colour of its index. */
export default function MarketGlobe({ changes, period, selected, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const globe = useRef<GlobeMethods>(undefined)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const dark = useTheme() === "dark"
  const calm = useMedia("(prefers-reduced-motion: reduce)")
  const [turning, setTurning] = useState(!calm)
  const spin = turning && !selected

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSize({ width: Math.round(e.contentRect.width), height: Math.round(e.contentRect.height) }))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])

  // Flat colour without lighting, so a country's shade means only its return.
  const sea = useMemo(() => new MeshBasicMaterial({ color: dark ? "#1a1d22" : "#f3f4f6" }), [dark])

  const distance = size.width < 420 ? 1.75 : 1.6
  useEffect(() => {
    const controls = globe.current?.controls()
    if (!controls) return
    controls.autoRotate = spin
    controls.autoRotateSpeed = 0.5
    controls.enableZoom = false
  }, [spin, size.width])
  const placed = useRef(false)
  useEffect(() => {
    if (!globe.current || !size.width) return
    const c = COUNTRIES.find((x) => x.id === selected)
    if (c) globe.current.pointOfView({ lat: c.lat * 0.8, lng: c.lng, altitude: distance }, calm ? 0 : 700)
    else if (!placed.current) globe.current.pointOfView({ lat: 22, lng: -48, altitude: distance }, 0)
    placed.current = true
  }, [selected, size.width, distance, calm])

  const labels = useMemo(() => COUNTRIES.map((c) => ({ ...c, change: changes.get(c.id) ?? null })), [changes])
  const select = useRef(onSelect)
  select.current = onSelect

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      {/* The list beside the globe has the same figures and works with a keyboard and a screen reader. */}
      <div aria-hidden="true">
      {size.width > 0 && (
        <Globe
          ref={globe}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          globeMaterial={sea}
          showAtmosphere={false}
          animateIn={false}
          hexPolygonsData={OTHERS}
          hexPolygonResolution={3}
          hexPolygonMargin={0.45}
          hexPolygonUseDots
          hexPolygonAltitude={0.002}
          hexPolygonColor={() => (dark ? "#5a616d" : "#a9afb9")}
          polygonsData={SHOWN}
          polygonCapColor={(o) => heat(changes.get(countryOf(o)!.id) ?? null, period, dark).color.replaceAll(" ", ",")}
          polygonSideColor={() => (dark ? "#0e1013" : "#c9cdd4")}
          polygonStrokeColor={(o) => (countryOf(o)!.id === selected ? (dark ? "#f2f3f5" : "#0e1013") : dark ? "#1a1d22" : "#ffffff")}
          polygonAltitude={(o) => (countryOf(o)!.id === selected ? 0.05 : 0.012)}
          polygonsTransitionDuration={calm ? 0 : 300}
          polygonLabel={() => ""}
          onPolygonClick={(o) => onSelect(countryOf(o)!.id)}
          htmlElementsData={labels}
          htmlAltitude={0.06}
          htmlTransitionDuration={0}
          htmlElement={(o) => {
            const c = o as Country & { change: number | null }
            const spot = document.createElement("div")
            const el = document.createElement("span")
            el.className = "bg-card block cursor-pointer text-foreground rounded-sm border px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap"
            el.style.pointerEvents = "auto"
            el.textContent = `${c.id === "GB" ? "UK" : c.id} ${c.change === null ? "" : percent(c.change)}`.trim()
            el.onclick = () => select.current(c.id)
            // Britain and Germany sit close together, so their labels step apart.
            if (c.id === "GB") el.style.transform = "translate(-35%, -70%)"
            if (c.id === "DE") el.style.transform = "translate(35%, 70%)"
            spot.append(el)
            return spot
          }}
        />
      )}
      </div>
      {!selected && (
        <Button variant="ghost" size="icon" className="absolute right-0 bottom-0" onClick={() => setTurning(!turning)} aria-label={turning ? "Stop the globe turning" : "Let the globe turn"}>
          {turning ? <Pause /> : <Play />}
        </Button>
      )}
    </div>
  )
}
