import Link from 'next/link';
export default function SetupPage() {
  return <div className="mx-auto max-w-lg px-4 py-12"><h1 className="text-2xl font-bold">Owner setup</h1><p className="mt-4 text-sm leading-6">Owner access is assigned by the site operator. Sign in with Google, then ask the operator to activate your account.</p><Link href="/login?next=/profile" className="mt-6 inline-flex rounded-xl bg-saffron-600 px-5 py-3 font-semibold text-white">Sign in</Link></div>;
}
