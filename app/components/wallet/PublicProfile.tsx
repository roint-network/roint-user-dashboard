"use client";

import { ProfileView } from "@/app/components/wallet/ProfileView";
import { useWallet } from "@/app/providers/Web3Providers";

/** Anyone's profile; shows owner extras when the connected wallet is this one. */
export function PublicProfile({ address }: { address: string }) {
  const { address: connected } = useWallet();
  return <ProfileView address={address} isOwner={connected?.toLowerCase() === address.toLowerCase()} />;
}
