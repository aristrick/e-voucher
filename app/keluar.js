'use client';
import { SignOutButton } from '@clerk/nextjs';
export default function KeluarBtn() {
  return <SignOutButton><button className="btn btn-ghost">Keluar</button></SignOutButton>;
}
