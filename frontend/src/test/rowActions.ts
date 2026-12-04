import {fireEvent,screen} from '@testing-library/react'
/** Reveal an action through its disclosure, then assert/click the visible control. */
export function openRowAction(name:string) {
 if(screen.queryByRole('button',{name}))return
 const target=screen.getByRole('button',{name,hidden:true})
 const trigger=document.querySelector(`button[aria-controls="${target.closest('.row-action-panel')?.id}"]`)
 if(!trigger)throw new Error('Missing row action disclosure: '+name)
 fireEvent.click(trigger)
}
