import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {useState} from 'react'
import {ActionMenu} from './ActionMenu'
import {Button} from './Button'
afterEach(cleanup)
function StatefulAction(){const [count,setCount]=useState(0);return <Button onClick={()=>setCount(count+1)}>Thực hiện {count}</Button>}
it('preserves child state and feedback when a row disclosure closes and reopens',()=>{
 render(<ActionMenu label="Thao tác học sinh"><StatefulAction/></ActionMenu>);const trigger=screen.getByRole('button',{name:'Thao tác học sinh'});expect(screen.queryByRole('button',{name:'Thực hiện 0'})).not.toBeInTheDocument();fireEvent.click(trigger);fireEvent.click(screen.getByRole('button',{name:'Thực hiện 0'}));fireEvent.click(trigger);expect(screen.queryByRole('button',{name:'Thực hiện 1'})).not.toBeInTheDocument();fireEvent.click(trigger);expect(screen.getByRole('button',{name:'Thực hiện 1'})).toBeVisible();fireEvent.keyDown(screen.getByRole('button',{name:'Thực hiện 1'}),{key:'Escape'});expect(trigger).toHaveFocus();expect(trigger).toHaveAttribute('aria-expanded','false')
})
it('loading button prevents repeat actions and re-enables after completion',()=>{const run=vi.fn();const view=render(<Button size="sm" loading onClick={run}>Lưu</Button>);fireEvent.click(screen.getByRole('button',{name:'Lưu'}));expect(run).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Lưu'})).toHaveAttribute('aria-busy','true');view.rerender(<Button size="sm" onClick={run}>Lưu</Button>);fireEvent.click(screen.getByRole('button',{name:'Lưu'}));expect(run).toHaveBeenCalledTimes(1)})
