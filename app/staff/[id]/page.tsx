"use client";
import { NoticeEditor } from '@/components/staff/NoticeEditor';
import { useParams } from 'next/navigation';
export default function EditNoticePage() {
  const {id}=useParams<{id:string}>();
  return <NoticeEditor editId={id} />;
}
