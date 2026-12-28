"use client";
import { NoticeEditorEntry } from '@/components/staff/NoticeEditorEntry';
import { useParams } from 'next/navigation';
export default function EditNoticePage() {
  const {id}=useParams<{id:string}>();
  return <NoticeEditorEntry editId={id} />;
}
