import { isValidElement, type ReactNode } from 'react'
import { ActionMenu } from './ActionMenu'
import { EmptyState } from '@/components/feedback/EmptyState'
import {useMobile} from './useMobile'

export interface TableColumn<T> { key: string; header: ReactNode; render: (row: T) => ReactNode; className?: string; mobile?: 'primary'|'secondary'|'detail'|'hidden' }
const isSelection=(key:string)=>/select|check/.test(key)
const isAction=(key:string)=>/action/.test(key)
/** One mounted representation, same rows and parent-owned selection; no extra requests. */
export function DataTable<T>({ rows, columns, getRowKey, emptyTitle = 'Chưa có dữ liệu', emptyDescription = 'Dữ liệu sẽ xuất hiện tại đây khi có sẵn.', matrix=false }: { rows: T[]; columns: TableColumn<T>[]; getRowKey: (row: T) => string; emptyTitle?: string; emptyDescription?: string; matrix?:boolean }) {
  const mobile=useMobile('(max-width: 1023px)')
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />
  if(mobile&&!matrix)return <MobileRecordList rows={rows} columns={columns} getRowKey={getRowKey}/>
  return <div data-records="table" role="region" aria-label="Bảng dữ liệu cuộn ngang" tabIndex={0} className="data-table"><table><thead><tr>{columns.map(column=><th key={column.key} scope="col" className={column.className}>{column.header}</th>)}</tr></thead><tbody>{rows.map(row=><tr data-record-row key={getRowKey(row)}>{columns.map(column=><td key={column.key} data-column={column.key} className={column.className}>{isAction(column.key)?<RowActions label={`Thao tác bản ghi ${recordLabel(row,getRowKey(row))}`}>{column.render(row)}</RowActions>:column.render(row)}</td>)}</tr>)}</tbody></table></div>
}
export function MobileRecordList<T>({rows,columns,getRowKey}:{rows:T[];columns:TableColumn<T>[];getRowKey:(row:T)=>string}){
 const selections=columns.filter(c=>isSelection(c.key))
 return <div data-records="cards" className="record-list">{selections.length>0&&<div className="record-selection">{selections.map(c=><span key={c.key}>{c.header}</span>)}<span>Chọn trên trang này</span></div>}<ul aria-label="Danh sách bản ghi" className="space-y-3">{rows.map(row=><MobileRecordCard key={getRowKey(row)} row={row} columns={columns} id={recordLabel(row,getRowKey(row))}/>)}</ul></div>
}
function MobileRecordCard<T>({row,columns,id}:{row:T;columns:TableColumn<T>[];id:string}){
 const data=columns.filter(c=>!isSelection(c.key)&&!isAction(c.key)&&c.mobile!=='hidden')
 const primary=data.find(c=>c.mobile==='primary')??data.find(c=>/^(name|fullName|content|title|student|chapter|exam)$/.test(c.key))??data[0]
 const identifier=data.find(c=>c!==primary&&c.key==='username')
 const order=['status','count','score','grade','year']
 const secondary=data.filter(c=>c!==primary&&c!==identifier&&c.mobile!=='detail'&&!/^(date|created|updated|contact|email)$/.test(c.key)).sort((a,b)=>(order.includes(a.key)?order.indexOf(a.key):99)-(order.includes(b.key)?order.indexOf(b.key):99)).slice(0,3)
 const rest=data.filter(c=>c!==primary&&c!==identifier&&!secondary.includes(c))
 return <li data-record-row className="record-card"><div className="record-heading">{columns.filter(c=>isSelection(c.key)).map(c=><div key={c.key}>{c.render(row)}</div>)}<div className="record-title"><div className="record-title-text">{primary?.render(row)}</div>{identifier&&<div className="record-identifier">{identifier.render(row)}</div>}</div></div><dl className="record-meta">{secondary.map(c=><div key={c.key}><dt>{c.header}</dt><dd>{c.render(row)}</dd></div>)}</dl>{rest.length>0&&<details className="record-details"><summary>Thông tin thêm</summary><dl className="record-meta">{rest.map(c=><div key={c.key}><dt>{c.header}</dt><dd>{c.render(row)}</dd></div>)}</dl></details>}{columns.filter(c=>isAction(c.key)).map(c=><RowActions key={c.key} label={`Thao tác bản ghi ${id}`}>{c.render(row)}</RowActions>)}</li>
}

function RowActions({children,label}:{children:ReactNode;label:string}) {
 if(!children||typeof children==='string')return children
 if(isValidElement<{to?:string;href?:string}>(children)&&(children.props.to||children.props.href))return <div className="record-link">{children}</div>
 return <ActionMenu label={label}>{children}</ActionMenu>
}

function recordLabel(row:unknown,fallback:string) {
 if(typeof row!=="object"||row===null)return fallback
 const data=row as Record<string,unknown>
 return String(data.fullName??data.name??data.username??data.content??fallback).slice(0,120)
}
