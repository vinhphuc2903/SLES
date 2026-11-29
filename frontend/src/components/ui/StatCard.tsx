import type {ReactNode} from 'react'
export function StatCard({label,value}:{label:string;value:ReactNode}){return <section className="stat-card"><h2>{label}</h2><p>{value}</p></section>}
