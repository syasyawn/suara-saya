import {useRef,useEffect} from 'react'

export default function TeacherDialog({title,children,onClose,locked=false}) {
  const ref = useRef(null)
  useEffect(() => {
    const modal = ref.current
    modal.showModal()
    modal.querySelector('[data-focus]')?.focus()
    return () => modal.close()
  },[])
  return <dialog className="teacher-dialog" ref={ref} aria-labelledby="dialog-heading"
    onCancel={event => {event.preventDefault(); if (!locked) onClose()}}>
    <h2 id="dialog-heading">{title}</h2>
    {children}
  </dialog>
}
